import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import os from "node:os";
import path from "node:path";
import {
  mkdtemp,
  writeFile,
  rm,
} from "node:fs/promises";
import { obtenerIdioma } from "@/lib/language";
import { validarAPIKey } from "@/lib/api-keys";
import { createAdminClient } from "@/utils/supabase/admin";

import {
  subirPdf,
  analizarPdf,
  eliminarPdfRemoto,
} from "@/extraction/gemini";

import { extraerDocumentoLogistico } from "@/extraction/extraer-documento-logistico";
import { compararDocumentosLogisticos } from "@/rules/comparador-logistico";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILE_SIZE = 15 * 1024 * 1024;
const MONTHLY_API_LIMIT = 100;

type TipoDocumentoLogistico =
  | "presupuesto"
  | "factura_logistica";

type ArchivoValidado = {
  file: File;
  buffer: Buffer;
};

function respuestaError(
  mensaje: string,
  status: number,
  code?: string
) {
  return NextResponse.json(
    {
      success: false,
      error: mensaje,
      ...(code ? { code } : {}),
    },
    { status }
  );
}

/**
 * Valida que el archivo sea un PDF:
 * - Debe ser un File.
 * - No puede estar vacío.
 * - Máximo 15 MB.
 * - MIME application/pdf o application/octet-stream.
 * - Firma mágica %PDF-.
 */
async function validarArchivoPDF(
  value: FormDataEntryValue | null,
  nombreCampo: string
): Promise<ArchivoValidado | null> {
  if (!(value instanceof File)) {
    return null;
  }

  if (value.size === 0) {
    throw new Error(
      `El archivo "${nombreCampo}" está vacío.`
    );
  }

  if (value.size > MAX_FILE_SIZE) {
    throw new Error(
      `El archivo "${nombreCampo}" supera el límite de 15 MB.`
    );
  }

  const mimeValido =
    value.type === "application/pdf" ||
    value.type === "application/octet-stream";

  if (!mimeValido) {
    throw new Error(
      `El archivo "${nombreCampo}" debe ser un PDF.`
    );
  }

  const arrayBuffer = await value.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const firmaPDF = buffer.subarray(0, 5).toString("ascii");

  if (firmaPDF !== "%PDF-") {
    throw new Error(
      `El archivo "${nombreCampo}" no tiene una firma PDF válida.`
    );
  }

  return {
    file: value,
    buffer,
  };
}

/**
 * Adaptador para el extractor logístico.
 *
 * Sube el PDF a Gemini, analiza el documento y elimina
 * el archivo remoto en finally, incluso si falla el análisis.
 */
async function analizarPDF(
  rutaPDF: string,
  prompt: string
): Promise<string> {
  let nombreArchivoRemoto: string | null = null;

  try {
    const uriPDF = await subirPdf(
      rutaPDF,
      (nombreArchivo) => {
        nombreArchivoRemoto = nombreArchivo;
      }
    );

    return await analizarPdf(
      uriPDF,
      prompt,
      rutaPDF
    );
  } finally {
    if (nombreArchivoRemoto) {
      try {
        await eliminarPdfRemoto(nombreArchivoRemoto);
      } catch (error) {
        console.error(
          "Error eliminando PDF remoto de Gemini:",
          error
        );
      }
    }
  }
}

/**
 * POST /api/v1/audit-costs
 *
 * FormData:
 * - presupuesto: PDF obligatorio
 * - factura: PDF obligatorio
 *
 * Devuelve los documentos extraídos y la conciliación.
 */
export async function POST(request: Request) {
  // --------------------------------------------------
  // 1. Autenticación mediante API Key
  // --------------------------------------------------

  const authorization =
    request.headers.get("authorization");

  const match = authorization?.match(
    /^Bearer\s+(sk_live_[A-Za-z0-9_-]+)$/i
  );

  if (!match) {
    return respuestaError(
      "Debes proporcionar una API Key válida.",
      401,
      "UNAUTHORIZED"
    );
  }

  let apiKeyData: Awaited<
    ReturnType<typeof validarAPIKey>
  >;

  try {
    apiKeyData = await validarAPIKey(match[1]);
  } catch (error) {
    console.error(
      "Error validando API Key en audit-costs:",
      error
    );

    return respuestaError(
      "No se ha podido validar la API Key.",
      500,
      "INTERNAL_ERROR"
    );
  }

  if (!apiKeyData) {
    return respuestaError(
      "La API Key no es válida o ha sido revocada.",
      401,
      "UNAUTHORIZED"
    );
  }

  // --------------------------------------------------
  // 2. Comprobar que el usuario tiene Pro activo
  // --------------------------------------------------

  const admin = createAdminClient();

  const {
    data: profile,
    error: profileError,
  } = await admin
    .from("profiles")
    .select(
      "subscription_status, subscription_tier"
    )
    .eq("id", apiKeyData.userId)
    .maybeSingle();

  if (profileError) {
    console.error(
      "Error consultando perfil en audit-costs:",
      profileError
    );

    return respuestaError(
      "No se ha podido comprobar tu suscripción.",
      500,
      "INTERNAL_ERROR"
    );
  }

  const esPro =
    profile?.subscription_status === "active" &&
    profile?.subscription_tier === "pro";

  if (!esPro) {
    return respuestaError(
      "La API pública está disponible únicamente para el plan Pro.",
      403,
      "PRO_REQUIRED"
    );
  }

  // --------------------------------------------------
  // 3. Leer y validar FormData
  // --------------------------------------------------

  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return respuestaError(
      "El cuerpo de la solicitud debe ser multipart/form-data válido.",
      400,
      "INVALID_FORM_DATA"
    );
  }
  
  const lang = obtenerIdioma(formData, request.headers.get("accept-language"));
  let presupuestoValidado: ArchivoValidado | null;
  let facturaValidada: ArchivoValidado | null;

  try {
    presupuestoValidado = await validarArchivoPDF(
      formData.get("presupuesto"),
      "presupuesto"
    );

    facturaValidada = await validarArchivoPDF(
      formData.get("factura"),
      "factura"
    );
  } catch (error) {
    return respuestaError(
      error instanceof Error
        ? error.message
        : "Uno de los archivos no es válido.",
      400,
      "INVALID_FILE"
    );
  }

  if (!presupuestoValidado) {
    return respuestaError(
      'El campo "presupuesto" es obligatorio y debe ser un PDF.',
      400,
      "MISSING_PRESUPUESTO"
    );
  }

  if (!facturaValidada) {
    return respuestaError(
      'El campo "factura" es obligatorio y debe ser un PDF.',
      400,
      "MISSING_FACTURA"
    );
  }

  // --------------------------------------------------
  // 4. Rate Limiting atómico
  // --------------------------------------------------
  // Se reserva la petición después de validar los archivos,
  // pero antes de subirlos a Gemini o iniciar la extracción.

  const {
    data: requestsThisMonth,
    error: rateLimitError,
  } = await admin.rpc(
    "reservar_peticion_api",
    {
      p_api_key_id: apiKeyData.id,
      p_monthly_limit: MONTHLY_API_LIMIT,
    }
  );

  if (rateLimitError) {
    console.error(
      "Error comprobando rate limit audit-costs:",
      rateLimitError
    );

    return respuestaError(
      "No se ha podido comprobar el consumo de la API.",
      500,
      "RATE_LIMIT_ERROR"
    );
  }

  if (requestsThisMonth === null) {
    const now = new Date();

    const nextMonthUTC = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth() + 1,
        1,
        0,
        0,
        0
      )
    );

    const retryAfterSeconds = Math.max(
      1,
      Math.ceil(
        (nextMonthUTC.getTime() - now.getTime()) /
          1000
      )
    );

    return NextResponse.json(
      {
        success: false,
        error:
          "Has alcanzado el límite mensual de peticiones.",
        code: "MONTHLY_LIMIT_EXCEEDED",
        limit: MONTHLY_API_LIMIT,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSeconds),
          "X-RateLimit-Limit": String(
            MONTHLY_API_LIMIT
          ),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  // --------------------------------------------------
  // 5. Guardar PDFs temporalmente y procesar
  // --------------------------------------------------

  let tempDir: string | null = null;

  try {
    tempDir = await mkdtemp(
      path.join(
        os.tmpdir(),
        "api-v1-audit-costs-"
      )
    );

    const rutaPresupuesto = path.join(
      tempDir,
      `${randomUUID()}.pdf`
    );

    const rutaFactura = path.join(
      tempDir,
      `${randomUUID()}.pdf`
    );

    await Promise.all([
      writeFile(
        rutaPresupuesto,
        presupuestoValidado.buffer,
        {
          flag: "wx",
          mode: 0o600,
        }
      ),

      writeFile(
        rutaFactura,
        facturaValidada.buffer,
        {
          flag: "wx",
          mode: 0o600,
        }
      ),
    ]);

    // --------------------------------------------------
    // 6. Extraer ambos documentos
    // --------------------------------------------------
    // allSettled garantiza que ambas tareas terminen antes
    // de borrar los archivos locales, incluso si una falla.

    const extracciones = await Promise.allSettled([
      extraerDocumentoLogistico(
        rutaPresupuesto,
        "presupuesto",
        analizarPDF,
        lang
      ),

      extraerDocumentoLogistico(
        rutaFactura,
        "factura_logistica",
        analizarPDF,
        lang
      ),
    ]);

    if (extracciones[0].status === "rejected") {
      throw extracciones[0].reason;
    }

    if (extracciones[1].status === "rejected") {
      throw extracciones[1].reason;
    }

    const presupuesto = extracciones[0].value;
    const factura = extracciones[1].value;

    // --------------------------------------------------
    // 7. Comparar documentos
    // --------------------------------------------------

    const conciliacion =
      await compararDocumentosLogisticos(
        presupuesto,
        factura
      );

    // --------------------------------------------------
    // 8. Respuesta para ERP / TMS
    // --------------------------------------------------

    return NextResponse.json(
      {
        success: true,
        presupuesto,
        factura,
        conciliacion,
      },
      {
        status: 200,
        headers: {
          "X-RateLimit-Limit": String(
            MONTHLY_API_LIMIT
          ),
          "X-RateLimit-Remaining": String(
            Math.max(
              0,
              MONTHLY_API_LIMIT -
                Number(requestsThisMonth)
            )
          ),
        },
      }
    );
  } catch (error) {
    console.error(
      "Error procesando auditoría logística API:",
      error
    );

    return respuestaError(
      "Ha ocurrido un error al procesar los documentos logísticos.",
      500,
      "AUDIT_COSTS_ERROR"
    );
  } finally {
    // --------------------------------------------------
    // 9. Limpieza de archivos locales
    // --------------------------------------------------

    if (tempDir) {
      try {
        await rm(tempDir, {
          recursive: true,
          force: true,
        });
      } catch (error) {
        console.error(
          "Error limpiando archivos temporales audit-costs:",
          error
        );
      }
    }
  }
}