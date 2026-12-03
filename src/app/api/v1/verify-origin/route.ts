
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import os from "os";
import path from "path";
import { mkdtemp, writeFile, rm } from "fs/promises";

import type { FacturaComercial } from "@/types/documentos";
import type { DocumentoCertificadoOrigen } from "@/types/certificado-origen";

import { obtenerIdioma } from "@/lib/language";
import { validarAPIKey } from "@/lib/api-keys";
import { createAdminClient } from "@/utils/supabase/admin";

import {
  subirPdf,
  analizarPdf,
  eliminarPdfRemoto,
} from "@/extraction/gemini";

import { promptFactura } from "@/extraction/prompt";
import { promptCertificadoOrigen } from "@/extraction/prompt-origen";
import { validarDocumentoOrigen } from "@/extraction/validar-origen";

import { analizarCertificadoOrigen } from "@/rules/analizador-origen";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PDF_SIZE = 15 * 1024 * 1024;
const MONTHLY_LIMIT = 100;

function respuestaError(
  status: number,
  error: string,
  details?: unknown
) {
  return NextResponse.json(
    {
      success: false,
      error,
      ...(details !== undefined ? { details } : {}),
    },
    { status }
  );
}

/**
 * Comprueba que el archivo sea un PDF válido.
 */
async function validarArchivoPDF(
  archivo: FormDataEntryValue | null,
  nombreCampo: string
): Promise<File> {
  if (!(archivo instanceof File)) {
    throw new Error(`El campo "${nombreCampo}" debe contener un archivo PDF.`);
  }

  if (archivo.size === 0) {
    throw new Error(`El archivo "${nombreCampo}" está vacío.`);
  }

  if (archivo.size > MAX_PDF_SIZE) {
    throw new Error(
      `El archivo "${nombreCampo}" supera el límite de 15 MB.`
    );
  }

  if (
    archivo.type &&
    archivo.type !== "application/pdf" &&
    archivo.type !== "application/octet-stream"
  ) {
    throw new Error(`El archivo "${nombreCampo}" debe ser un PDF.`);
  }

  const buffer = Buffer.from(await archivo.arrayBuffer());
  const firmaPDF = buffer.subarray(0, 5).toString("ascii");

  if (firmaPDF !== "%PDF-") {
    throw new Error(
      `El archivo "${nombreCampo}" no contiene una firma PDF válida.`
    );
  }

  return archivo;
}

/**
 * Sube el PDF a Gemini, lo analiza y elimina el archivo remoto
 * incluso si la extracción falla.
 */
async function analizarPDF(
  rutaPDF: string,
  prompt: string
): Promise<string> {
  let nombreArchivoRemoto: string | null = null;

  try {
    const uriPDF = await subirPdf(rutaPDF, (nombre) => {
      nombreArchivoRemoto = nombre;
    });

    return await analizarPdf(uriPDF, prompt, rutaPDF);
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
 * Convierte la respuesta de Gemini en JSON.
 */
function parsearJSON<T>(texto: string, nombreDocumento: string): T {
  const textoLimpio = texto
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  try {
    return JSON.parse(textoLimpio) as T;
  } catch {
    throw new Error(
      `Gemini no devolvió un JSON válido para ${nombreDocumento}.`
    );
  }
}

export async function POST(request: NextRequest) {
  let directorioTemporal: string | null = null;

  try {
    // ==========================================================
    // 1. AUTENTICACIÓN API KEY
    // ==========================================================

    const authorization = request.headers.get("authorization");

    const match = authorization?.match(
      /^Bearer\s+(sk_live_[A-Za-z0-9_-]+)$/i
    );

    if (!match) {
      return respuestaError(401, "API Key ausente o inválida.");
    }

    const apiKeyData = await validarAPIKey(match[1]);

    if (!apiKeyData) {
      return respuestaError(401, "API Key inválida o desactivada.");
    }

    // ==========================================================
    // 2. VERIFICACIÓN DEL PLAN PRO
    // ==========================================================

    const admin = createAdminClient();

    const { data: perfil, error: errorPerfil } = await admin
      .from("profiles")
      .select("subscription_status, subscription_tier")
      .eq("id", apiKeyData.userId)
      .maybeSingle();

    if (errorPerfil) {
      console.error("Error consultando perfil:", errorPerfil);

      return respuestaError(
        500,
        "No se pudo verificar la suscripción."
      );
    }

    if (
      !perfil ||
      perfil.subscription_status !== "active" ||
      perfil.subscription_tier !== "pro"
    ) {
      return respuestaError(
        403,
        "Este endpoint requiere una suscripción Pro activa."
      );
    }

    // ==========================================================
    // 3. LECTURA Y VALIDACIÓN DEL FORMDATA
    // ==========================================================

    let formData: FormData;

    try {
      formData = await request.formData();
    } catch {
      return respuestaError(
        400,
        "La petición debe contener un FormData válido."
      );
    }

    const lang = obtenerIdioma(
      formData,
      request.headers.get("accept-language")
    );

    let archivoCertificado: File;
    let archivoFactura: File | null = null;

    try {
      // El certificado es obligatorio.
      archivoCertificado = await validarArchivoPDF(
        formData.get("certificado"),
        "certificado"
      );

      // La factura es opcional.
      const entradaFactura = formData.get("factura");

      if (entradaFactura !== null) {
        archivoFactura = await validarArchivoPDF(
          entradaFactura,
          "factura"
        );
      }
    } catch (error) {
      return respuestaError(
        400,
        error instanceof Error
          ? error.message
          : "Archivos no válidos."
      );
    }

    // ==========================================================
    // 4. RATE LIMIT
    // ==========================================================

    const { data: peticionesMes, error: errorRateLimit } =
      await admin.rpc("reservar_peticion_api", {
        p_api_key_id: apiKeyData.id,
        p_monthly_limit: MONTHLY_LIMIT,
      });

    if (errorRateLimit) {
      console.error(
        "Error aplicando rate limit:",
        errorRateLimit
      );

      return respuestaError(
        500,
        "No se pudo comprobar el límite de peticiones."
      );
    }

    if (peticionesMes === null) {
      return NextResponse.json(
        {
          success: false,
          error: "Has alcanzado el límite mensual de peticiones.",
          limit: MONTHLY_LIMIT,
        },
        {
          status: 429,
          headers: {
            "X-RateLimit-Limit": String(MONTHLY_LIMIT),
            "X-RateLimit-Remaining": "0",
          },
        }
      );
    }

    // ==========================================================
    // 5. CREACIÓN DEL DIRECTORIO TEMPORAL
    // ==========================================================

    directorioTemporal = await mkdtemp(
      path.join(os.tmpdir(), "api-v1-verify-origin-")
    );

    const rutaCertificado = path.join(
      directorioTemporal,
      `${randomUUID()}.pdf`
    );

    const rutaFactura = archivoFactura
      ? path.join(directorioTemporal, `${randomUUID()}.pdf`)
      : null;

    const bufferCertificado = Buffer.from(
      await archivoCertificado.arrayBuffer()
    );

    await writeFile(rutaCertificado, bufferCertificado, {
      flag: "wx",
      mode: 0o600,
    });

    if (archivoFactura && rutaFactura) {
      const bufferFactura = Buffer.from(
        await archivoFactura.arrayBuffer()
      );

      await writeFile(rutaFactura, bufferFactura, {
        flag: "wx",
        mode: 0o600,
      });
    }

    // ==========================================================
    // 6. EXTRACCIÓN CON GEMINI
    // ==========================================================

    const promesaCertificado = analizarPDF(
      rutaCertificado,
      promptCertificadoOrigen(lang)
    );

    const promesaFactura =
      archivoFactura && rutaFactura
        ? analizarPDF(rutaFactura, promptFactura(lang))
        : null;

    // Promise.allSettled permite esperar a que ambas extracciones
    // terminen antes de que el finally elimine el directorio.
    const resultados = await Promise.allSettled([
      promesaCertificado,
      ...(promesaFactura ? [promesaFactura] : []),
    ]);

    const resultadoCertificado = resultados[0];

    if (resultadoCertificado.status === "rejected") {
      throw resultadoCertificado.reason;
    }

    let factura: FacturaComercial | null = null;

    if (promesaFactura) {
      const resultadoFactura = resultados[1];

      if (!resultadoFactura || resultadoFactura.status === "rejected") {
        throw resultadoFactura?.reason ??
          new Error("No se pudo extraer la factura.");
      }

      factura = parsearJSON<FacturaComercial>(
        resultadoFactura.value,
        "la factura"
      );
    }

    // ==========================================================
    // 7. VALIDACIÓN DEL CERTIFICADO
    // ==========================================================

    const resultadoValidacion = validarDocumentoOrigen(
      resultadoCertificado.value
    );

    if (
      !resultadoValidacion.valido ||
      !resultadoValidacion.documento
    ) {
      return respuestaError(
        400,
        "No se pudo validar el certificado de origen.",
        resultadoValidacion.errores
      );
    }

    const certificado: DocumentoCertificadoOrigen =
      resultadoValidacion.documento;

    // ==========================================================
    // 8. ANÁLISIS INTERNO Y COMPARACIÓN OPCIONAL
    // ==========================================================

    const hallazgos = analizarCertificadoOrigen(
      certificado,
      factura,
      lang
    );

    // ==========================================================
    // 9. RESPUESTA
    // ==========================================================

    const restantes = Math.max(
      0,
      MONTHLY_LIMIT - Number(peticionesMes)
    );

    return NextResponse.json(
      {
        success: true,
        certificado,
        factura,
        hallazgos,
      },
      {
        status: 200,
        headers: {
          "X-RateLimit-Limit": String(MONTHLY_LIMIT),
          "X-RateLimit-Remaining": String(restantes),
        },
      }
    );
  } catch (error) {
    console.error(
      "Error en /api/v1/verify-origin:",
      error
    );

    return respuestaError(
      500,
      error instanceof Error
        ? error.message
        : "Error interno verificando el certificado de origen."
    );
  } finally {
    // ==========================================================
    // 10. LIMPIEZA DE ARCHIVOS TEMPORALES
    // ==========================================================

    if (directorioTemporal) {
      try {
        await rm(directorioTemporal, {
          recursive: true,
          force: true,
        });
      } catch (error) {
        console.error(
          "Error eliminando directorio temporal:",
          error
        );
      }
    }
  }
}
