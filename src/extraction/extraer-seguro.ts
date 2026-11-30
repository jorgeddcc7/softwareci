
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { Lang } from "@/lib/language";
import type { DocumentoSeguroTransporte } from "@/types/seguro-transporte";

import { promptCertificadoSeguroTransporte } from "@/extraction/prompt-seguro";
import { validarDocumentoSeguro } from "@/extraction/validar-seguro";

// -----------------------------------------------------------------------------
// Tipos
// -----------------------------------------------------------------------------

export type AnalizarPDFGemini = (
  rutaPDF: string,
  prompt: string
) => Promise<string>;

export interface OpcionesExtraccionSeguro {
  usarCache?: boolean;
}

export class ErrorExtraccionSeguro extends Error {
  constructor(
    message: string,
    public readonly erroresValidacion: string[] = []
  ) {
    super(message);
    this.name = "ErrorExtraccionSeguro";
  }
}

// -----------------------------------------------------------------------------
// Caché local por hash del PDF
// -----------------------------------------------------------------------------

const cacheRespuestas = new Map<string, string>();

async function obtenerHashPDF(rutaPDF: string): Promise<string> {
  const contenido = await readFile(rutaPDF);

  return createHash("sha256")
    .update(contenido)
    .digest("hex");
}

// -----------------------------------------------------------------------------
// Extracción
// -----------------------------------------------------------------------------

export async function extraerDocumentoSeguro(
  rutaPDF: string,
  analizarPDF: AnalizarPDFGemini,
  lang: Lang = "es",
  opciones: OpcionesExtraccionSeguro = {}
): Promise<DocumentoSeguroTransporte> {
  const usarCache = opciones.usarCache !== false;

  const hashPDF = await obtenerHashPDF(rutaPDF);

  const cacheKey = `${hashPDF}-${lang}`;
  let textoGemini: string | undefined;

  if (usarCache) {
    textoGemini = cacheRespuestas.get(cacheKey);
  }

  if (textoGemini === undefined) {
    const prompt = promptCertificadoSeguroTransporte(lang);
    textoGemini = await analizarPDF(rutaPDF, prompt);

    if (usarCache) {
      cacheRespuestas.set(cacheKey, textoGemini);
    }
  }

  const resultado = validarDocumentoSeguro(textoGemini);

  if (!resultado.valido || !resultado.documento) {
    throw new ErrorExtraccionSeguro(
      "Gemini devolvió una respuesta que no supera la validación del certificado.",
      resultado.errores
    );
  }

  return resultado.documento;
}

// Utilidad para pruebas locales.
export function limpiarCacheSeguro(): void {
  cacheRespuestas.clear();
}
