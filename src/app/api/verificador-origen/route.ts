import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { obtenerIdioma } from "@/lib/language";

import { subirPdf, analizarPdf, eliminarPdfRemoto } from "@/extraction/gemini";
import { promptFactura } from "@/extraction/prompt";
import { promptCertificadoOrigen } from "@/extraction/prompt-origen";
import { validarDocumentoOrigen } from "@/extraction/validar-origen";
import { analizarCertificadoOrigen } from "@/rules/analizador-origen";
import type { FacturaComercial } from "@/types/documentos";
import type { DocumentoCertificadoOrigen } from "@/types/certificado-origen";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PDF_SIZE = 15 * 1024 * 1024;

async function verificarAcceso(): Promise<{ autorizado: boolean; userId?: string; status?: number; mensaje?: string }> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return { autorizado: false, status: 401, mensaje: "Debes iniciar sesión." };
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("subscription_status, subscription_tier")
    .eq("id", user.id)
    .maybeSingle();

  if (error || !profile) {
    return { autorizado: false, status: 500, mensaje: "No se pudo comprobar tu perfil." };
  }

  const esPro = profile.subscription_status === "active" && profile.subscription_tier === "pro";
  
  if (!esPro) {
    return { autorizado: false, status: 403, mensaje: "Esta función requiere el plan Pro activo." };
  }

  return { autorizado: true, userId: user.id };
}

async function analizarPDF(rutaPDF: string, prompt: string): Promise<string> {
  let nombreArchivoRemoto: string | null = null;
  try {
    const uriPDF = await subirPdf(rutaPDF, (nombre) => { nombreArchivoRemoto = nombre; });
    return await analizarPdf(uriPDF, prompt, rutaPDF);
  } finally {
    if (nombreArchivoRemoto) {
      try { await eliminarPdfRemoto(nombreArchivoRemoto); } catch (e) { console.error(e); }
    }
  }
}

function limpiarJson(texto: string): string {
  let limpio = texto.trim();
  if (limpio.startsWith("```")) {
    limpio = limpio.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  }
  return limpio;
}

export async function POST(request: NextRequest) {
  let directorioTemporal: string | null = null;

  try {
    const acceso = await verificarAcceso();
    if (!acceso.autorizado) {
      return NextResponse.json({ error: acceso.mensaje }, { status: acceso.status });
    }

    const formData = await request.formData();
    const lang = obtenerIdioma(formData, request.headers.get("accept-language"));
    
    const archivoCertificado = formData.get("certificado");
    const archivoFactura = formData.get("factura");

    if (!(archivoCertificado instanceof File)) {
      return NextResponse.json({ error: "Debes subir el certificado de origen en PDF." }, { status: 400 });
    }

    if (archivoCertificado.size > MAX_PDF_SIZE) {
      return NextResponse.json({ error: "El certificado supera el tamaño máximo (15MB)." }, { status: 413 });
    }

    let facturaFile: File | null = null;
    if (archivoFactura instanceof File) {
      if (archivoFactura.size > MAX_PDF_SIZE) {
        return NextResponse.json({ error: "La factura supera el tamaño máximo (15MB)." }, { status: 413 });
      }
      facturaFile = archivoFactura;
    }

    directorioTemporal = await mkdtemp(path.join(tmpdir(), "verif-origen-"));
    const rutaCertificado = path.join(directorioTemporal, `certificado-${randomUUID()}.pdf`);
    await writeFile(rutaCertificado, Buffer.from(await archivoCertificado.arrayBuffer()));

    let rutaFactura: string | null = null;
    if (facturaFile) {
      rutaFactura = path.join(directorioTemporal, `factura-${randomUUID()}.pdf`);
      await writeFile(rutaFactura, Buffer.from(await facturaFile.arrayBuffer()));
    }

    console.log("[VERIFICADOR ORIGEN] Extrayendo datos...");
    
    const [textoCertificado, textoFacturaRaw] = await Promise.all([
      analizarPDF(rutaCertificado, promptCertificadoOrigen(lang)),
      rutaFactura ? analizarPDF(rutaFactura, promptFactura(lang)) : Promise.resolve(null),
    ]);

    // Validar Certificado
    const resultadoValidacion = validarDocumentoOrigen(textoCertificado);
    if (!resultadoValidacion.valido || !resultadoValidacion.documento) {
      return NextResponse.json({ 
        error: "No se pudo validar el certificado de origen.", 
        details: resultadoValidacion.errores 
      }, { status: 422 });
    }
    const certificado = resultadoValidacion.documento;

    // Parsear Factura (si existe)
    let factura: FacturaComercial | null = null;
    if (textoFacturaRaw) {
      try {
        factura = JSON.parse(limpiarJson(textoFacturaRaw)) as FacturaComercial;
      } catch (e) {
        console.error("[VERIFICADOR ORIGEN] Error parseando factura:", e);
        return NextResponse.json({ error: "No se pudo interpretar la factura comercial." }, { status: 422 });
      }
    }

    // Analizar y Comparar
    console.log("[VERIFICADOR ORIGEN] Ejecutando analizador...");
    const hallazgos = analizarCertificadoOrigen(certificado, factura, lang);

    return NextResponse.json({
      success: true,
      certificado,
      factura,
      hallazgos
    });

  } catch (error) {
    console.error("[VERIFICADOR ORIGEN] Error:", error);
    return NextResponse.json({ error: "Error interno procesando la verificación." }, { status: 500 });
  } finally {
    if (directorioTemporal) {
      try { await rm(directorioTemporal, { recursive: true, force: true }); } catch (e) {}
    }
  }
}