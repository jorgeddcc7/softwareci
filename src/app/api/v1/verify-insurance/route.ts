import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import os from "os";
import path from "path";
import { mkdtemp, writeFile, rm } from "fs/promises";
import type { FacturaComercial } from "@/types/documentos";
import { obtenerIdioma } from "@/lib/language";
import { validarAPIKey } from "@/lib/api-keys";
import { createAdminClient } from "@/utils/supabase/admin";

import { subirPdf, analizarPdf, eliminarPdfRemoto } from "@/extraction/gemini";

// RUTA CORREGIDA AQUÍ:
import { promptFactura } from "@/extraction/prompt"; 
import { promptCertificadoSeguroTransporte } from "@/extraction/prompt-seguro";
import { validarDocumentoSeguro } from "@/extraction/validar-seguro";
import { compararSeguroConFactura } from "@/rules/comparador-seguro";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PDF_SIZE = 15 * 1024 * 1024;
const MONTHLY_LIMIT = 100;

function respuestaError(status: number, error: string, details?: unknown) {
  return NextResponse.json(
    { success: false, error, ...(details !== undefined ? { details } : {}) },
    { status }
  );
}

async function validarArchivoPDF(archivo: FormDataEntryValue | null, nombreCampo: string): Promise<File> {
  if (!(archivo instanceof File)) {
    throw new Error(`El campo "${nombreCampo}" es obligatorio.`);
  }
  if (archivo.size === 0) {
    throw new Error(`El archivo "${nombreCampo}" está vacío.`);
  }
  if (archivo.size > MAX_PDF_SIZE) {
    throw new Error(`El archivo "${nombreCampo}" supera el límite de 15 MB.`);
  }
  if (archivo.type && archivo.type !== "application/pdf" && archivo.type !== "application/octet-stream") {
    throw new Error(`El archivo "${nombreCampo}" debe ser un PDF.`);
  }

  const buffer = Buffer.from(await archivo.arrayBuffer());
  const firmaPDF = buffer.subarray(0, 5).toString("ascii");

  if (firmaPDF !== "%PDF-") {
    throw new Error(`El archivo "${nombreCampo}" no contiene una firma PDF válida.`);
  }

  return archivo;
}

async function analizarPDF(rutaPDF: string, prompt: string): Promise<string> {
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
        console.error("Error eliminando PDF remoto de Gemini:", error);
      }
    }
  }
}

function parsearJSON<T>(texto: string): T {
  const textoLimpio = texto.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  try {
    return JSON.parse(textoLimpio) as T;
  } catch {
    throw new Error("Gemini no devolvió un JSON válido para la factura.");
  }
}

export async function POST(request: NextRequest) {
  let directorioTemporal: string | null = null;

  try {
    // 1. Auth
    const authorization = request.headers.get("authorization");
    const match = authorization?.match(/^Bearer\s+(sk_live_[A-Za-z0-9_-]+)$/i);
    if (!match) return respuestaError(401, "API Key ausente o inválida.");

    const apiKeyData = await validarAPIKey(match[1]);
    if (!apiKeyData) return respuestaError(401, "API Key inválida o desactivada.");

    // 2. Pro Plan
    const admin = createAdminClient();
    const { data: perfil, error: errorPerfil } = await admin
      .from("profiles")
      .select("subscription_status, subscription_tier")
      .eq("id", apiKeyData.userId)
      .maybeSingle();

    if (errorPerfil) {
      console.error("Error consultando perfil:", errorPerfil);
      return respuestaError(500, "No se pudo verificar la suscripción.");
    }

    if (!perfil || perfil.subscription_status !== "active" || perfil.subscription_tier !== "pro") {
      return respuestaError(403, "Este endpoint requiere una suscripción Pro activa.");
    }

    // 3. FormData
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return respuestaError(400, "La petición debe contener un FormData válido.");
    }
    
    const lang = obtenerIdioma(formData, request.headers.get("accept-language"));
    let archivoFactura: File;
    let archivoSeguro: File;

    try {
      archivoFactura = await validarArchivoPDF(formData.get("factura"), "factura");
      archivoSeguro = await validarArchivoPDF(formData.get("seguro"), "seguro");
    } catch (error) {
      return respuestaError(400, error instanceof Error ? error.message : "Archivos no válidos.");
    }

    // 4. Rate limit
    const { data: peticionesMes, error: errorRateLimit } = await admin.rpc("reservar_peticion_api", {
      p_api_key_id: apiKeyData.id,
      p_monthly_limit: MONTHLY_LIMIT,
    });

    if (errorRateLimit) {
      console.error("Error aplicando rate limit:", errorRateLimit);
      return respuestaError(500, "No se pudo comprobar el límite de peticiones.");
    }

    if (peticionesMes === null) {
      return NextResponse.json(
        { success: false, error: "Has alcanzado el límite mensual de peticiones.", limit: MONTHLY_LIMIT },
        { status: 429, headers: { "X-RateLimit-Limit": String(MONTHLY_LIMIT), "X-RateLimit-Remaining": "0" } }
      );
    }

    // 5. Temp Dir
    directorioTemporal = await mkdtemp(path.join(os.tmpdir(), "api-v1-verify-insurance-"));
    const rutaFactura = path.join(directorioTemporal, `${randomUUID()}.pdf`);
    const rutaSeguro = path.join(directorioTemporal, `${randomUUID()}.pdf`);

    const [bufferFactura, bufferSeguro] = await Promise.all([
      archivoFactura.arrayBuffer(),
      archivoSeguro.arrayBuffer(),
    ]);

    await Promise.all([
      writeFile(rutaFactura, Buffer.from(bufferFactura), { flag: "wx", mode: 0o600 }),
      writeFile(rutaSeguro, Buffer.from(bufferSeguro), { flag: "wx", mode: 0o600 }),
    ]);

    // 6. Extract
    const [resultadoFactura, resultadoSeguro] = await Promise.allSettled([
      analizarPDF(rutaFactura, promptFactura(lang)),
      analizarPDF(rutaSeguro, promptCertificadoSeguroTransporte(lang)),
    ]);

    if (resultadoFactura.status === "rejected") throw resultadoFactura.reason;
    if (resultadoSeguro.status === "rejected") throw resultadoSeguro.reason;

    // 7. Parse Factura
    const factura = parsearJSON<FacturaComercial>(resultadoFactura.value);

    // 8. Validate Seguro
    const resultadoValidacionSeguro = validarDocumentoSeguro(resultadoSeguro.value);
    if (!resultadoValidacionSeguro.valido || !resultadoValidacionSeguro.documento) {
      return respuestaError(400, "No se pudo validar el certificado de seguro.", resultadoValidacionSeguro.errores);
    }

    const seguro = resultadoValidacionSeguro.documento;

    // 9. Compare
    const hallazgos = compararSeguroConFactura(seguro, factura, lang);

    // 10. Response
    const restantes = Math.max(0, MONTHLY_LIMIT - Number(peticionesMes));

    return NextResponse.json(
      { success: true, factura, seguro, hallazgos },
      { status: 200, headers: { "X-RateLimit-Limit": String(MONTHLY_LIMIT), "X-RateLimit-Remaining": String(restantes) } }
    );

  } catch (error) {
    console.error("Error en /api/v1/verify-insurance:", error);
    return respuestaError(500, error instanceof Error ? error.message : "Error interno verificando el seguro.");
  } finally {
    if (directorioTemporal) {
      try {
        await rm(directorioTemporal, { recursive: true, force: true });
      } catch (error) {
        console.error("Error eliminando directorio temporal:", error);
      }
    }
  }
}