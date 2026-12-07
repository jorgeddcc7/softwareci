
import type { DocumentoCertificadoOrigen } from "@/types/certificado-origen";
import type { FacturaComercial } from "@/types/documentos";
import type { Lang } from "@/lib/language";

export type EstadoHallazgoOrigen =
  | "error_critico"
  | "advertencia"
  | "discrepancia";

export interface HallazgoOrigen {
  id: string;
  estado: EstadoHallazgoOrigen;
  titulo: string;
  descripcion: string;
}

type TextosOrigen = {
  camposCriticos: {
    numeroCertificado: string;
    paisOrigen: string;
    exportador: string;
    destinatario: string;
  };
  paisesIguales: { titulo: string; descripcion: string };
  fechaAusente: { titulo: string; descripcion: string };
  fechaInvalida: { titulo: string; descripcion: string };
  fechaFutura: { titulo: string; descripcion: string };
  fechaAnteriorFactura: { titulo: string; descripcion: string };
  acuerdoNoDisponible: { titulo: string; descripcion: (pais: string) => string };
  criterioWO: { titulo: string; descripcion: string };
  hsAusente: { titulo: string; descripcion: string };
  hsFactura: { titulo: string; noCoincide: string };
  firmaSelloAusente: { titulo: string; descripcion: string };
  referenciaFactura: { titulo: string; noCoincide: string };
  exportadorVendedor: { titulo: string; noCoincide: string };
  destinatarioComprador: { titulo: string; noCoincide: string };
  paisOrigenFactura: { titulo: string; noCoincide: string };
};

const DICCIONARIO: Record<Lang, TextosOrigen> = {
  es: {
    camposCriticos: {
      numeroCertificado: "Falta el número del certificado.",
      paisOrigen: "Falta el país de origen de la mercancía.",
      exportador: "No se ha podido identificar al exportador.",
      destinatario: "No se ha podido identificar al destinatario.",
    },
    paisesIguales: {
      titulo: "País exportador y país de origen coincidentes",
      descripcion:
        "El país del exportador coincide con el país de origen de la mercancía. Puede ser correcto, pero conviene comprobar que el origen declarado corresponde al país donde la mercancía obtuvo su origen.",
    },
    fechaAusente: {
      titulo: "Fecha de emisión no localizada",
      descripcion: "No se ha podido localizar la fecha de emisión del certificado.",
    },
    fechaInvalida: {
      titulo: "Fecha de emisión inválida",
      descripcion:
        "La fecha de emisión no tiene un formato reconocido o representa una fecha inexistente.",
    },
    fechaFutura: {
      titulo: "Fecha de emisión futura",
      descripcion:
        "La fecha de emisión del certificado es posterior a la fecha actual.",
    },
    fechaAnteriorFactura: {
      titulo: "Certificado emitido antes de la factura",
      descripcion:
        "La fecha de emisión del certificado es anterior a la fecha de emisión de la factura. Comprueba las fechas y la documentación de la operación.",
    },
    acuerdoNoDisponible: {
      titulo: "País sin acuerdo preferencial identificado para EUR.1",
      descripcion: (pais) =>
        `El certificado EUR.1 no es válido porque el país de origen (${pais}) no figura en la lista de países con un acuerdo o régimen preferencial identificado para este tipo de prueba con la UE. Verifica el acuerdo aplicable y el protocolo de origen.`,
    },
    criterioWO: {
      titulo: "Criterio WO incompatible con producto manufacturado",
      descripcion:
        "El criterio WO (Wholly Obtained) se utiliza para productos obtenidos íntegramente en un país. La descripción o el código HS indican que se trata de un producto manufacturado. Comprueba el criterio declarado: podría corresponder otro criterio de origen, como P o CTH, según el acuerdo aplicable.",
    },
    hsAusente: {
      titulo: "Código HS no localizado",
      descripcion:
        "No se ha podido localizar el código HS de la mercancía. Es recomendable identificarlo para comprobar las reglas de origen específicas del producto.",
    },
    hsFactura: {
      titulo: "Código HS del certificado y de la factura no coincidente",
      noCoincide:
        "Los primeros 6 dígitos del código HS del certificado de origen no coinciden con ninguno de los códigos HS identificados en las líneas de la factura. Revisar la clasificación y que ambos documentos describan la misma mercancía.",
    },
    firmaSelloAusente: {
      titulo: "No se detectan referencias a firma o sello",
      descripcion:
        "En el texto extraído no se han detectado referencias a Signature, Stamp, Chamber of Commerce, Firma o Sello. Comprueba visualmente el PDF para confirmar que contiene la firma y el sello requeridos; pueden estar en una imagen que el OCR no haya reconocido.",
    },
    referenciaFactura: {
      titulo: "Referencia de factura no coincidente",
      noCoincide:
        "La referencia de factura del certificado no coincide con el número de factura.",
    },
    exportadorVendedor: {
      titulo: "Exportador y vendedor no coincidentes",
      noCoincide:
        "El nombre del exportador del certificado no coincide con el vendedor indicado en la factura.",
    },
    destinatarioComprador: {
      titulo: "Destinatario y comprador no coincidentes",
      noCoincide:
        "El nombre del destinatario del certificado no coincide con el comprador indicado en la factura.",
    },
    paisOrigenFactura: {
      titulo: "País de origen no coincidente",
      noCoincide:
        "El país de origen global indicado en la factura no coincide con el país de origen del certificado.",
    },
  },

  en: {
    camposCriticos: {
      numeroCertificado: "The certificate number is missing.",
      paisOrigen: "The country of origin of the goods is missing.",
      exportador: "The exporter could not be identified.",
      destinatario: "The consignee could not be identified.",
    },
    paisesIguales: {
      titulo: "Exporter country and country of origin match",
      descripcion:
        "The exporter's country matches the country of origin of the goods. This may be correct, but the declared origin should be checked.",
    },
    fechaAusente: {
      titulo: "Issue date not found",
      descripcion: "The certificate issue date could not be located.",
    },
    fechaInvalida: {
      titulo: "Invalid issue date",
      descripcion:
        "The issue date has an unrecognized format or represents a non-existent date.",
    },
    fechaFutura: {
      titulo: "Future issue date",
      descripcion: "The certificate issue date is later than today's date.",
    },
    fechaAnteriorFactura: {
      titulo: "Certificate issued before invoice",
      descripcion:
        "The certificate issue date is earlier than the invoice issue date. Check both dates and the supporting transaction documents.",
    },
    acuerdoNoDisponible: {
      titulo: "No preferential agreement identified for EUR.1",
      descripcion: (pais) =>
        `The EUR.1 certificate is not valid because the country of origin (${pais}) is not included in the list of countries with an identified preferential agreement or arrangement for this type of proof with the EU. Verify the applicable agreement and origin protocol.`,
    },
    criterioWO: {
      titulo: "WO criterion inconsistent with a manufactured product",
      descripcion:
        "The WO (Wholly Obtained) criterion applies to goods wholly obtained in a country. The goods description or HS code indicates a manufactured product. Check the declared criterion: another origin criterion, such as P or CTH, may apply depending on the relevant agreement.",
    },
    hsAusente: {
      titulo: "HS code not found",
      descripcion:
        "The goods HS code could not be located. Identifying it is recommended to check the product-specific rules of origin.",
    },
    hsFactura: {
      titulo: "Certificate and invoice HS codes do not match",
      noCoincide:
        "The first 6 digits of the certificate HS code do not match any HS code identified in the invoice lines. Check the classification and confirm that both documents describe the same goods.",
    },
    firmaSelloAusente: {
      titulo: "No signature or stamp reference detected",
      descripcion:
        "The extracted text contains no reference to Signature, Stamp, Chamber of Commerce, Firma or Sello. Visually inspect the PDF to confirm that it contains the required signature and stamp; they may be embedded in an image that OCR did not recognize.",
    },
    referenciaFactura: {
      titulo: "Invoice reference mismatch",
      noCoincide:
        "The invoice reference on the certificate does not match the invoice number.",
    },
    exportadorVendedor: {
      titulo: "Exporter and seller do not match",
      noCoincide:
        "The exporter name on the certificate does not match the seller named on the invoice.",
    },
    destinatarioComprador: {
      titulo: "Consignee and buyer do not match",
      noCoincide:
        "The consignee name on the certificate does not match the buyer named on the invoice.",
    },
    paisOrigenFactura: {
      titulo: "Country of origin mismatch",
      noCoincide:
        "The global country of origin on the invoice does not match the country of origin on the certificate.",
    },
  },
};

/**
 * Países y territorios con acuerdos o regímenes preferenciales
 * relevantes para pruebas de origen EUR.1 / EUR-MED.
 *
 * IMPORTANTE:
 * Esta lista es un filtro inicial, NO una confirmación jurídica
 * de que EUR.1 sea el documento correcto para cualquier producto.
 *
 * La prueba admisible depende del acuerdo bilateral, protocolo,
 * fecha, producto y reglas específicas de origen.
 *
 * Turquía se incluye por sus relaciones preferenciales con la UE,
 * pero en muchos supuestos de unión aduanera el documento correcto
 * es A.TR, no EUR.1.
 *
 * Mantener esta lista revisada conforme a los acuerdos vigentes.
 */
const PAISES_CON_REGIMEN_PREFERENCIAL = new Set(
  [
    // PEM / EFTA / Mediterráneo / Balcanes
    "albania",
    "argelia",
    "bosnia y herzegovina",
    "egipto",
    "islandia",
    "israel",
    "jordania",
    "kosovo",
    "libano",
    "liechtenstein",
    "marruecos",
    "moldavia",
    "montenegro",
    "macedonia del norte",
    "noruega",
    "palestina",
    "serbia",
    "suiza",
    "siria",
    "tunez",
    "turquia",
    "ucrania",
    "georgia",
    "islas feroe",

    // Otros acuerdos preferenciales de la UE en los que
    // puede existir prueba de origen EUR.1 según el acuerdo.
    "chile",
    "mexico",
    "colombia",
    "peru",
    "ecuador",
    "costa rica",
    "el salvador",
    "guatemala",
    "honduras",
    "nicaragua",
    "panama",
    "camerun",
    "ghana",
    "costa de marfil",
    "cote d ivoire",
    "botsuana",
    "lesoto",
    "mozambique",
    "namibia",
    "sudafrica",
    "esuatini",
    "zimbabue",
    "kenia",
    "mauricio",
    "seychelles",
    "madagascar",
    "zambia",
    "zimbabue",
    "papua nueva guinea",
    "fiyi",
    "islas salomon",
    "samoa",
    "tonga",
    "tuvalu",
    "micronesia",
    "kiribati",
    "haiti",
    "república dominicana",
    "republica dominicana",
  ].map(normalizarTexto)
);

function obtenerValor(campo: unknown): string | null {
  if (!campo || typeof campo !== "object") return null;

  const valor = (campo as { valor?: unknown }).valor;

  if (typeof valor !== "string") return null;

  const limpio = valor.trim();
  return limpio.length > 0 ? limpio : null;
}

function normalizarTexto(valor: string | null): string {
  if (!valor) return "";

  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function normalizarReferencia(valor: string | null): string {
  return (valor ?? "").trim().toUpperCase();
}


/** Devuelve los primeros seis dígitos HS, ignorando puntos, espacios y guiones. */
function obtenerHS6(valor: string | null): string | null {
  if (!valor) return null;
  const digitos = valor.replace(/\D/g, "");
  return digitos.length >= 6 ? digitos.slice(0, 6) : null;
}

/**
 * Recupera los fragmentos de texto originales conservados en los campos
 * extraídos (texto_original/valor). El parámetro textoExtraido permite
 * proporcionar el OCR íntegro cuando la capa de extracción lo conserva.
 */
function extraerTextoCertificado(
  documento: unknown,
  textoExtraido?: string
): string {
  if (textoExtraido?.trim()) return textoExtraido;

  const fragmentos: string[] = [];
  const visitados = new Set<object>();

  function recorrer(valor: unknown): void {
    if (!valor || typeof valor !== "object") return;
    if (visitados.has(valor as object)) return;
    visitados.add(valor as object);

    if (Array.isArray(valor)) {
      for (const elemento of valor) recorrer(elemento);
      return;
    }

    const registro = valor as Record<string, unknown>;

    if (typeof registro.texto_original === "string") {
      fragmentos.push(registro.texto_original);
    }
    if (typeof registro.valor === "string") {
      fragmentos.push(registro.valor);
    }

    for (const [clave, contenido] of Object.entries(registro)) {
      if (clave === "texto_original" || clave === "valor") continue;
      recorrer(contenido);
    }
  }

  recorrer(documento);
  return fragmentos.join("\\n");
}

function contieneReferenciaFirmaOSello(texto: string): boolean {
  const normalizado = normalizarTexto(texto);
  return /\b(signature|stamp|firma|sello)\b|chamber of commerce|camara de comercio/.test(
    normalizado
  );
}

/**
 * Convierte fechas habituales en una fecha local.
 * Formatos admitidos:
 * YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY.
 */
function parsearFecha(valor: string): Date | null {
  const texto = valor.trim();

  let anio: number;
  let mes: number;
  let dia: number;

  const iso = texto.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const europea = texto.match(
    /^(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})$/
  );

  if (iso) {
    anio = Number(iso[1]);
    mes = Number(iso[2]);
    dia = Number(iso[3]);
  } else if (europea) {
    dia = Number(europea[1]);
    mes = Number(europea[2]);
    anio = Number(europea[3]);
  } else {
    return null;
  }

  const fecha = new Date(anio, mes - 1, dia);

  if (
    fecha.getFullYear() !== anio ||
    fecha.getMonth() !== mes - 1 ||
    fecha.getDate() !== dia
  ) {
    return null;
  }

  return fecha;
}

function esFechaFutura(fecha: Date): boolean {
  const hoy = new Date();

  const fechaComparar = new Date(
    fecha.getFullYear(),
    fecha.getMonth(),
    fecha.getDate()
  );

  const hoyComparar = new Date(
    hoy.getFullYear(),
    hoy.getMonth(),
    hoy.getDate()
  );

  return fechaComparar.getTime() > hoyComparar.getTime();
}

function esFechaAnterior(fechaA: Date, fechaB: Date): boolean {
  const a = new Date(
    fechaA.getFullYear(),
    fechaA.getMonth(),
    fechaA.getDate()
  );

  const b = new Date(
    fechaB.getFullYear(),
    fechaB.getMonth(),
    fechaB.getDate()
  );

  return a.getTime() < b.getTime();
}

function agregarHallazgo(
  hallazgos: HallazgoOrigen[],
  id: string,
  estado: EstadoHallazgoOrigen,
  titulo: string,
  descripcion: string
): void {
  hallazgos.push({ id, estado, titulo, descripcion });
}

/**
 * Identifica si el código HS pertenece a capítulos que normalmente
 * incluyen productos manufacturados: 84 a 89.
 *
 * Se eliminan puntos y espacios para admitir formatos como
 * 8413.70, 84 13 70 o 841370.
 */
function hsSugiereManufactura(codigoHS: string | null): boolean {
  if (!codigoHS) return false;

  const digitos = codigoHS.replace(/\D/g, "");

  if (digitos.length < 2) return false;

  const capitulo = Number(digitos.substring(0, 2));

  return capitulo >= 84 && capitulo <= 89;
}

function descripcionSugiereManufactura(
  descripcion: string | null
): boolean {
  if (!descripcion) return false;

  const texto = normalizarTexto(descripcion);

  const palabrasManufactura = [
    "maquina",
    "maquinaria",
    "motor",
    "bomba",
    "bombas",
    "pump",
    "pumps",
    "industrial pump",
    "industrial machinery",
    "machine",
    "machinery",
    "engine",
    "generator",
    "alternator",
    "transformador",
    "transformer",
    "valvula",
    "valve",
    "compresor",
    "compressor",
    "equipo electrico",
    "electrical equipment",
    "vehiculo",
    "vehicle",
    "automovil",
    "aircraft",
    "aeronave",
    "buque",
    "ship",
  ];

  return palabrasManufactura.some((palabra) =>
    texto.includes(normalizarTexto(palabra))
  );
}

function esCriterioWO(criterio: string | null): boolean {
  if (!criterio) return false;

  const normalizado = criterio
    .trim()
    .toUpperCase()
    .replace(/[().]/g, "")
    .replace(/\s+/g, " ");

  return (
    normalizado === "WO" ||
    normalizado === "WHOLLY OBTAINED" ||
    normalizado.includes("WHOLLY OBTAINED")
  );
}

function esEUR1(tipo: string | null): boolean {
  if (!tipo) return false;

  const normalizado = tipo
    .toUpperCase()
    .replace(/\s/g, "")
    .replace(/-/g, "");

  return normalizado === "EUR1" || normalizado.includes("EUR1");
}

export function analizarCertificadoOrigen(
  certificado: DocumentoCertificadoOrigen,
  factura: FacturaComercial | null,
  lang: Lang = "es",
  textoExtraido?: string
): HallazgoOrigen[] {
  const textos = DICCIONARIO[lang] ?? DICCIONARIO.es;
  const hallazgos: HallazgoOrigen[] = [];

  // ==========================================================
  // 1. VALIDACIONES INTERNAS
  // ==========================================================

  const numeroCertificado = obtenerValor(certificado.numero_certificado);
  const paisOrigen = obtenerValor(certificado.pais_origen_mercancia);
  const paisExportador = obtenerValor(certificado.pais_exportador);
  const nombreExportador = obtenerValor(certificado.exportador?.nombre);
  const nombreDestinatario = obtenerValor(certificado.destinatario?.nombre);

  const tipoCertificado = obtenerValor(certificado.tipo_certificado);
  const criterioOrigen = obtenerValor(certificado.criterio_origen);
  const codigoHS = obtenerValor(certificado.codigo_hs);
  const descripcion = obtenerValor(certificado.descripcion_mercancia);

  if (!numeroCertificado) {
    agregarHallazgo(
      hallazgos,
      "origen_numero_certificado_ausente",
      "error_critico",
      textos.camposCriticos.numeroCertificado,
      textos.camposCriticos.numeroCertificado
    );
  }

  if (!paisOrigen) {
    agregarHallazgo(
      hallazgos,
      "origen_pais_origen_ausente",
      "error_critico",
      textos.camposCriticos.paisOrigen,
      textos.camposCriticos.paisOrigen
    );
  }

  if (!nombreExportador) {
    agregarHallazgo(
      hallazgos,
      "origen_exportador_ausente",
      "error_critico",
      textos.camposCriticos.exportador,
      textos.camposCriticos.exportador
    );
  }

  if (!nombreDestinatario) {
    agregarHallazgo(
      hallazgos,
      "origen_destinatario_ausente",
      "error_critico",
      textos.camposCriticos.destinatario,
      textos.camposCriticos.destinatario
    );
  }

  // País exportador y país de origen coincidentes.
  if (
    paisExportador &&
    paisOrigen &&
    normalizarTexto(paisExportador) === normalizarTexto(paisOrigen)
  ) {
    agregarHallazgo(
      hallazgos,
      "origen_paises_exportador_origen_iguales",
      "advertencia",
      textos.paisesIguales.titulo,
      textos.paisesIguales.descripcion
    );
  }

  // Fecha de emisión.
  const fechaEmisionTexto = obtenerValor(certificado.fecha_emision);
  const fechaEmision = fechaEmisionTexto
    ? parsearFecha(fechaEmisionTexto)
    : null;

  if (!fechaEmisionTexto) {
    agregarHallazgo(
      hallazgos,
      "origen_fecha_emision_ausente",
      "error_critico",
      textos.fechaAusente.titulo,
      textos.fechaAusente.descripcion
    );
  } else if (!fechaEmision) {
    agregarHallazgo(
      hallazgos,
      "origen_fecha_emision_invalida",
      "error_critico",
      textos.fechaInvalida.titulo,
      textos.fechaInvalida.descripcion
    );
  } else if (esFechaFutura(fechaEmision)) {
    agregarHallazgo(
      hallazgos,
      "origen_fecha_emision_futura",
      "error_critico",
      textos.fechaFutura.titulo,
      textos.fechaFutura.descripcion
    );
  }

  // Código HS ausente.
  if (!codigoHS) {
    agregarHallazgo(
      hallazgos,
      "origen_codigo_hs_ausente",
      "advertencia",
      textos.hsAusente.titulo,
      textos.hsAusente.descripcion
    );
  }

  // Firma/sello: el OCR puede no leer elementos gráficos, por lo que
  // este aviso solicita revisión visual y no afirma que el sello no exista.
  const textoParaRevisar = extraerTextoCertificado(certificado, textoExtraido);
  if (!contieneReferenciaFirmaOSello(textoParaRevisar)) {
    agregarHallazgo(
      hallazgos,
      "origen_firma_sello_no_detectado",
      "advertencia",
      textos.firmaSelloAusente.titulo,
      textos.firmaSelloAusente.descripcion
    );
  }

  // Acuerdo o régimen preferencial para EUR.1.
  if (esEUR1(tipoCertificado) && paisOrigen) {
    const paisNormalizado = normalizarTexto(paisOrigen);

    if (!PAISES_CON_REGIMEN_PREFERENCIAL.has(paisNormalizado)) {
      agregarHallazgo(
        hallazgos,
        "origen_eur1_pais_sin_acuerdo_preferencial",
        "error_critico",
        textos.acuerdoNoDisponible.titulo,
        textos.acuerdoNoDisponible.descripcion(paisOrigen)
      );
    }
  }

  // Criterio WO frente a productos manufacturados.
  if (esCriterioWO(criterioOrigen)) {
    const hsManufacturado = hsSugiereManufactura(codigoHS);
    const descripcionManufacturada =
      descripcionSugiereManufactura(descripcion);

    if (hsManufacturado || descripcionManufacturada) {
      agregarHallazgo(
        hallazgos,
        "origen_criterio_wo_producto_manufacturado",
        "error_critico",
        textos.criterioWO.titulo,
        textos.criterioWO.descripcion
      );
    }
  }

  // ==========================================================
  // 2. COMPARACIONES CON FACTURA (OPCIONALES)
  // ==========================================================

  if (!factura) {
    return hallazgos;
  }

  // Código HS del certificado vs códigos HS de las líneas de factura.
  const hsCertificado6 = obtenerHS6(codigoHS);
  const hsFacturaDisponibles = factura.lineas
    .map((linea) => obtenerHS6(obtenerValor(linea.codigo_hs)))
    .filter((codigo): codigo is string => codigo !== null);

  if (
    hsCertificado6 &&
    hsFacturaDisponibles.length > 0 &&
    !hsFacturaDisponibles.includes(hsCertificado6)
  ) {
    agregarHallazgo(
      hallazgos,
      "origen_codigo_hs_factura_no_coincide",
      "discrepancia",
      textos.hsFactura.titulo,
      textos.hsFactura.noCoincide
    );
  }

  // Fecha del certificado anterior a la fecha de factura.
  const fechaFacturaTexto = obtenerValor(factura.fecha_emision);
  const fechaFactura = fechaFacturaTexto
    ? parsearFecha(fechaFacturaTexto)
    : null;

  if (
    fechaEmision &&
    fechaFactura &&
    esFechaAnterior(fechaEmision, fechaFactura)
  ) {
    agregarHallazgo(
      hallazgos,
      "origen_certificado_anterior_factura",
      "error_critico",
      textos.fechaAnteriorFactura.titulo,
      textos.fechaAnteriorFactura.descripcion
    );
  }

  // Referencia del certificado vs número de factura.
  const referenciaCertificado = obtenerValor(
    certificado.referencia_factura
  );
  const numeroFactura = obtenerValor(factura.numero_factura);

  if (
    referenciaCertificado &&
    numeroFactura &&
    normalizarReferencia(referenciaCertificado) !==
      normalizarReferencia(numeroFactura)
  ) {
    agregarHallazgo(
      hallazgos,
      "origen_referencia_factura_no_coincide",
      "discrepancia",
      textos.referenciaFactura.titulo,
      textos.referenciaFactura.noCoincide
    );
  }

  // Exportador del certificado vs vendedor de la factura.
  const nombreVendedor = obtenerValor(
    factura.vendedor?.nombre_legal
  );

  if (
    nombreExportador &&
    nombreVendedor &&
    normalizarTexto(nombreExportador) !== normalizarTexto(nombreVendedor)
  ) {
    agregarHallazgo(
      hallazgos,
      "origen_exportador_vendedor_no_coincide",
      "discrepancia",
      textos.exportadorVendedor.titulo,
      textos.exportadorVendedor.noCoincide
    );
  }

  // Destinatario del certificado vs comprador de la factura.
  const nombreComprador = obtenerValor(
    factura.comprador?.nombre_legal
  );

  if (
    nombreDestinatario &&
    nombreComprador &&
    normalizarTexto(nombreDestinatario) !== normalizarTexto(nombreComprador)
  ) {
    agregarHallazgo(
      hallazgos,
      "origen_destinatario_comprador_no_coincide",
      "discrepancia",
      textos.destinatarioComprador.titulo,
      textos.destinatarioComprador.noCoincide
    );
  }

  // País de origen del certificado vs país global de la factura.
  const paisOrigenFactura = obtenerValor(factura.pais_origen_global);

  if (
    paisOrigen &&
    paisOrigenFactura &&
    normalizarTexto(paisOrigen) !== normalizarTexto(paisOrigenFactura)
  ) {
    agregarHallazgo(
      hallazgos,
      "origen_pais_factura_no_coincide",
      "discrepancia",
      textos.paisOrigenFactura.titulo,
      textos.paisOrigenFactura.noCoincide
    );
  }

  return hallazgos;
}
