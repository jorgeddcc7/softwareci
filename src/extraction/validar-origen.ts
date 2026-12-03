import type { DocumentoCertificadoOrigen } from "@/types/certificado-origen";
import type { CampoLogistico } from "@/types/auditoria-logistica";

export interface ResultadoValidacionOrigen {
  valido: boolean;
  documento: DocumentoCertificadoOrigen | null;
  errores: string[];
}

const CONFIANZAS = ["alta", "media", "baja"] as const;
const ESTADOS = ["extraido", "no_localizado", "ilegible", "ambiguo", "no_aplicable"] as const;

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function validarCampo(valor: unknown, ruta: string, errores: string[]): CampoLogistico<string> | null {
  if (!esObjeto(valor)) {
    errores.push(`${ruta}: debe ser un objeto.`);
    return null;
  }

  if (valor.valor !== null && typeof valor.valor !== "string") {
    errores.push(`${ruta}.valor: debe ser string o null.`);
  }
  if (typeof valor.texto_original !== "string") {
    errores.push(`${ruta}.texto_original: debe ser string.`);
  }
  if (valor.pagina !== null && (typeof valor.pagina !== "number" || valor.pagina < 1)) {
    errores.push(`${ruta}.pagina: debe ser número positivo o null.`);
  }
  if (typeof valor.ubicacion !== "string") {
    errores.push(`${ruta}.ubicacion: debe ser string.`);
  }
  if (!CONFIANZAS.includes(valor.confianza as any)) {
    errores.push(`${ruta}.confianza: inválida.`);
  }
  if (!ESTADOS.includes(valor.estado as any)) {
    errores.push(`${ruta}.estado: inválido.`);
  }
  if (typeof valor.nota !== "string") {
    errores.push(`${ruta}.nota: debe ser string.`);
  }

  if (valor.estado === "extraido" && (valor.valor === null || valor.valor === "")) {
    errores.push(`${ruta}: estado "extraido" requiere valor.`);
  }
  if (valor.estado === "no_localizado" && valor.valor !== null) {
    errores.push(`${ruta}: estado "no_localizado" debe tener valor null.`);
  }

  return valor as unknown as CampoLogistico<string>;
}

function validarParte(valor: unknown, ruta: string, errores: string[]) {
  if (!esObjeto(valor)) {
    errores.push(`${ruta}: debe ser un objeto.`);
    return;
  }
  validarCampo(valor.nombre, `${ruta}.nombre`, errores);
  validarCampo(valor.direccion, `${ruta}.direccion`, errores);
}

export function validarDocumentoOrigen(texto: string): ResultadoValidacionOrigen {
  const errores: string[] = [];
  let json: unknown;

  try {
    const limpio = texto.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
    json = JSON.parse(limpio);
  } catch {
    return { valido: false, documento: null, errores: ["JSON inválido."] };
  }

  if (!esObjeto(json)) {
    return { valido: false, documento: null, errores: ["El JSON debe ser un objeto."] };
  }

  const camposSimples = [
    "tipo_certificado", "numero_certificado", "fecha_emision",
    "pais_exportador", "pais_destinatario", "pais_origen_mercancia",
    "referencia_factura", "descripcion_mercancia", 
    "criterio_origen", "codigo_hs", // <-- NUEVOS CAMPOS AQUÍ
    "peso_bruto", "peso_neto", "observaciones"
  ];

  for (const campo of camposSimples) {
    if (!(campo in json)) {
      errores.push(`Falta el campo: ${campo}`);
    } else {
      validarCampo(json[campo], campo, errores);
    }
  }

  if (!("exportador" in json)) {
    errores.push("Falta el campo: exportador");
  } else {
    validarParte(json.exportador, "exportador", errores);
  }

  if (!("destinatario" in json)) {
    errores.push("Falta el campo: destinatario");
  } else {
    validarParte(json.destinatario, "destinatario", errores);
  }

  if (errores.length > 0) {
    return { valido: false, documento: null, errores };
  }

  return {
    valido: true,
    documento: json as unknown as DocumentoCertificadoOrigen,
    errores: [],
  };
}