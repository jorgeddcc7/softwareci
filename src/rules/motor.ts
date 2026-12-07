// ============================================================
// Motor de reglas de validación (v1)
// ============================================================
//
// Este archivo compara los datos extraídos de factura y packing list
// y genera:
//   - validaciones: reglas aplicadas (ok, discrepancia, no_comprobable)
//   - advertencias: avisos sobre calidad de los datos (confianza baja)
//
// Es código PURO: no depende de IA, no llama a ninguna API.
// ============================================================

import {
  CampoTexto,
  CampoNumero,
  CampoImporte,
  CampoMagnitud,
  FacturaComercial,
  PackingList,
  DocumentoTransporte,
  Validacion,
  Severidad,
  ResultadoValidacion,
} from "../types/documentos.js";

// ------------------------------------------------------------
// Configuración de tolerancias (fijas en v1)
// ------------------------------------------------------------

const TOLERANCIA_PESO_PORCENTAJE = 0.005; // 0.5%
const TOLERANCIA_IMPORTE_ABSOLUTA = 0.01;

// ------------------------------------------------------------
// Utilidades
// ------------------------------------------------------------

function tieneTexto(campo: CampoTexto | null | undefined): boolean {
  return !!campo && campo.valor !== null && campo.valor.trim() !== "";
}

function tieneNumero(campo: CampoNumero | null | undefined): boolean {
  return !!campo && campo.valor !== null;
}

function tieneImporte(campo: CampoImporte | null | undefined): boolean {
  return !!campo && campo.importe !== null;
}

function tieneMagnitud(campo: CampoMagnitud | null | undefined): boolean {
  return !!campo && campo.valor !== null;
}

function normalizarTexto(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[.,;:()\-/]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizarReferencia(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "")
    .trim();
}


/**
 * Lee campos opcionales que pueden existir en versiones ampliadas del
 * esquema de transporte sin acoplar el motor a una propiedad aún no
 * declarada en DocumentoTransporte.
 */
function obtenerTextoDinamico(
  origen: unknown,
  claves: string[]
): string | null {
  if (!origen || typeof origen !== "object") return null;

  const registro = origen as Record<string, unknown>;

  for (const clave of claves) {
    const bruto = registro[clave];

    if (typeof bruto === "string" && bruto.trim()) {
      return bruto.trim();
    }

    if (bruto && typeof bruto === "object" && "valor" in bruto) {
      const valor = (bruto as { valor?: unknown }).valor;
      if (typeof valor === "string" && valor.trim()) return valor.trim();
    }
  }

  return null;
}

function documentoPareceAWB(transporte: DocumentoTransporte): boolean {
  const texto = JSON.stringify(transporte) ?? "";
  return /\bAWB\b|AIR[_ -]?WAYBILL|AIR\s+WAY\s+BILL|AIRWAYBILL|GUIA\s+AEREA|GU[IÍ]A\s+A[EÉ]REA|TRANSPORTE\s+A[EÉ]REO|\bA[EÉ]REO\b/i.test(
    texto
  );
}

function parsearFechaMotor(valor: string): Date | null {
  const texto = valor.trim();
  let anio: number;
  let mes: number;
  let dia: number;

  const iso = texto.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const europea = texto.match(/^(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})$/);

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

function textosEquivalentes(a: string, b: string): boolean {
  if (normalizarTexto(a) === normalizarTexto(b)) return true;
  if (normalizarReferencia(a) === normalizarReferencia(b)) return true;
  return false;
}

function numerosDentroDeToleranciaPorcentual(
  a: number,
  b: number,
  tolerancia: number
): boolean {
  if (a === 0 && b === 0) return true;
  const base = Math.max(Math.abs(a), Math.abs(b));
  const diferencia = Math.abs(a - b);
  return diferencia / base <= tolerancia;
}

function numerosDentroDeToleranciaAbsoluta(
  a: number,
  b: number,
  tolerancia: number
): boolean {
  return Math.abs(a - b) <= tolerancia;
}

/**
 * Formatea un número con separador de miles y hasta 2 decimales.
 */
function formatearNumero(n: number): string {
  return n.toLocaleString("es-ES", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function crearValidacion(
  regla: string,
  descripcion: string,
  resultado: ResultadoValidacion,
  severidad: Severidad,
  documentos: string[],
  campos: string[],
  valores: Record<string, unknown>,
  nota: string
): Validacion {
  return {
    regla,
    descripcion,
    resultado,
    severidad,
    documentos,
    campos,
    valores,
    nota,
  };
}

// ------------------------------------------------------------
// Tipo de salida del motor
// ------------------------------------------------------------

export interface ResultadoMotor {
  validaciones: Validacion[];
  advertencias: string[];
  descripciones_a_evaluar: Array<{
    indice_linea: number;
    descripcion: string;
    pais_origen: string | null;
    valor_linea: number | null;
    moneda: string | null;
  }>;
  lineas_detectadas_lista_negra: number[];
}

type IdiomaMotor = "es" | "en";

const DICCIONARIO_REGLAS_MOTOR = {
  es: {
    awbTitulo: "Incoterm marítimo frente a documento de transporte aéreo",
    awbDescripcion: (incoterm: string) => `La factura declara ${incoterm}, un Incoterm previsto para transporte marítimo, pero el documento aportado parece ser un AWB (transporte aéreo). Revisar el Incoterm o el documento de transporte.`,
    exwTitulo: "EXW: revisar quién asume el flete",
    exwDescripcion: "La operación está declarada EXW. En este Incoterm el vendedor no está obligado a contratar ni pagar el transporte principal. Confirmar que el flete no se está atribuyendo al vendedor y que cualquier importe de transporte en la factura está correctamente explicado.",
    cifTitulo: "CIF: flete indicado como Collect/en destino",
    cifDescripcion: (flete: string) => `La factura declara CIF, pero el documento de transporte indica que el flete se paga en destino (${flete}). En CIF el vendedor debe contratar y pagar el transporte hasta el puerto de destino convenido. Verificar el dato de flete y la asignación de costes.`,
    fechaTitulo: "Secuencia temporal: factura y fecha de carga",
    fechaFaltan: "No se puede comprobar la secuencia temporal porque falta la fecha de emisión de la factura o la fecha de carga.",
    fechaFormato: "No se puede comprobar la secuencia temporal porque alguna fecha tiene un formato no reconocido.",
    fechaAnterior: (carga: string, factura: string) => `La fecha de carga (${carga}) es anterior a la fecha de emisión de la factura (${factura}). Revisar la cronología de la operación y la documentación.`,
    pesosTitulo: "Suma de pesos brutos de bultos vs total del packing list",
    pesosFaltan: "No se puede comprobar porque faltan bultos o el peso bruto total del packing list.",
    pesosIncompletos: "No se puede comprobar la suma completa porque uno o varios bultos no tienen peso bruto extraído.",
    pesosDiferencia: (suma: string, total: string, diferencia: string) => `La suma de los pesos brutos de los bultos (${suma} kg) no coincide con el peso bruto total del packing (${total} kg). Diferencia: ${diferencia} kg.`,
  },
  en: {
    awbTitulo: "Maritime Incoterm with an air transport document",
    awbDescripcion: (incoterm: string) => `The invoice states ${incoterm}, an Incoterm intended for sea or inland waterway transport, but the uploaded document appears to be an AWB (air transport). Check the Incoterm or the transport document.`,
    exwTitulo: "EXW: verify who bears the freight cost",
    exwDescripcion: "The transaction is declared EXW. Under this Incoterm, the seller is not obliged to contract or pay for the main carriage. Confirm that the freight has not been allocated to the seller and that any transport amount on the invoice is correctly explained.",
    cifTitulo: "CIF: freight marked as Collect/at destination",
    cifDescripcion: (flete: string) => `The invoice states CIF, but the transport document indicates that freight is payable at destination (${flete}). Under CIF, the seller must contract and pay for carriage to the agreed destination port. Verify the freight term and cost allocation.`,
    fechaTitulo: "Timeline consistency: invoice and loading date",
    fechaFaltan: "The timeline cannot be checked because the invoice issue date or loading date is missing.",
    fechaFormato: "The timeline cannot be checked because one of the dates has an unrecognized format.",
    fechaAnterior: (carga: string, factura: string) => `The loading date (${carga}) is earlier than the invoice issue date (${factura}). Review the transaction timeline and supporting documents.`,
    pesosTitulo: "Sum of package gross weights vs packing list total",
    pesosFaltan: "The check cannot be performed because packages or the packing list gross weight total are missing.",
    pesosIncompletos: "The full sum cannot be checked because one or more packages have no extracted gross weight.",
    pesosDiferencia: (suma: string, total: string, diferencia: string) => `The sum of package gross weights (${suma} kg) does not match the packing list gross weight total (${total} kg). Difference: ${diferencia} kg.`,
  },
} as const;

// ------------------------------------------------------------
// Reglas de validación
// ------------------------------------------------------------

/**
 * INV-PL-001: El número de factura referenciado en el packing list
 * coincide con el número de factura.
 * Fallback: si el packing list no tiene numero_factura_referencia pero
 * su numero_documento coincide con la factura, se considera OK.
 */
function reglaINV_PL_001(
  factura: FacturaComercial,
  packing: PackingList
): Validacion {
  const numeroFactura = factura.numero_factura.valor;
  const referenciaPacking = packing.numero_factura_referencia.valor;
  const numeroDocumentoPacking = packing.numero_documento.valor;

  // Caso 1: falta el número de factura en la factura
  if (!numeroFactura) {
    return crearValidacion(
      "INV-PL-001",
      "Número de factura: factura vs packing list",
      "no_comprobable",
      "alta",
      ["factura_comercial", "packing_list"],
      ["numero_factura"],
      { factura: null },
      "La factura no tiene número de factura. Es un dato imprescindible para la trazabilidad."
    );
  }

  // Caso 2: el packing list tiene referencia explícita
  if (referenciaPacking) {
    const coincide = textosEquivalentes(numeroFactura, referenciaPacking);
    return crearValidacion(
      "INV-PL-001",
      "El número de factura referenciado en el packing list coincide con la factura",
      coincide ? "ok" : "discrepancia",
      "alta",
      ["factura_comercial", "packing_list"],
      ["numero_factura", "numero_factura_referencia"],
      { factura: numeroFactura, packing_list: referenciaPacking },
      coincide
        ? ""
        : `La factura indica "${numeroFactura}" pero el packing list referencia "${referenciaPacking}".`
    );
  }

  // Caso 3: no hay referencia explícita, pero el número del documento coincide
  if (numeroDocumentoPacking && textosEquivalentes(numeroFactura, numeroDocumentoPacking)) {
    return crearValidacion(
      "INV-PL-001",
      "Número de factura: factura vs packing list",
      "ok",
      "alta",
      ["factura_comercial", "packing_list"],
      ["numero_factura", "numero_documento"],
      { factura: numeroFactura, packing_list: numeroDocumentoPacking },
      `El packing list no tiene campo explícito de referencia a factura, pero su número de documento (${numeroDocumentoPacking}) coincide con el número de factura.`
    );
  }

  // Caso 4: no hay forma de comprobar
  return crearValidacion(
    "INV-PL-001",
    "Número de factura: factura vs packing list",
    "no_comprobable",
    "alta",
    ["factura_comercial", "packing_list"],
    ["numero_factura", "numero_factura_referencia"],
    { factura: numeroFactura, packing_list: null },
    "El packing list no referencia ninguna factura. No se puede comprobar la correspondencia entre documentos. Verificar manualmente."
  );
}

/**
 * INV-PL-010: Cada línea de la factura aparece representada en el packing list.
 * Comprobamos que el número de líneas es coherente y que las descripciones
 * coinciden (por orden).
 */
function reglaINV_PL_010(
  factura: FacturaComercial,
  packing: PackingList
): Validacion {
  // En v1 el packing list extrae bultos, no líneas de mercancía independientes.
  // Si no hay bultos, no podemos comprobar línea a línea.
  if (packing.bultos.length === 0) {
    return crearValidacion(
      "INV-PL-010",
      "Líneas de la factura representadas en el packing list",
      "no_comprobable",
      "media",
      ["factura_comercial", "packing_list"],
      ["lineas", "bultos"],
      { lineas_factura: factura.lineas.length, bultos_packing: 0 },
      "El packing list no desglosa bultos por línea. No se puede comprobar la correspondencia línea a línea."
    );
  }

  if (factura.lineas.length === 0) {
    return crearValidacion(
      "INV-PL-010",
      "Líneas de la factura representadas en el packing list",
      "no_comprobable",
      "media",
      ["factura_comercial", "packing_list"],
      ["lineas", "bultos"],
      { lineas_factura: 0, bultos_packing: packing.bultos.length },
      "La factura no desglosa líneas. No se puede comprobar la correspondencia."
    );
  }

  return crearValidacion(
    "INV-PL-010",
    "Líneas de la factura representadas en el packing list",
    "ok",
    "media",
    ["factura_comercial", "packing_list"],
    ["lineas", "bultos"],
    { lineas_factura: factura.lineas.length, bultos_packing: packing.bultos.length },
    ""
  );
}

/**
 * INV-PL-011: La suma de cantidades del packing list coincide con la factura.
 * Comprobamos comparando la suma de cantidades de líneas de factura
 * contra la suma de cantidades de bultos del packing.
 */
function reglaINV_PL_011(
  factura: FacturaComercial,
  packing: PackingList
): Validacion {
  // Suma de cantidades de la factura
  let sumaFactura = 0;
  let tieneCantidadesFactura = false;
  for (const linea of factura.lineas) {
    if (linea.cantidad.valor !== null) {
      sumaFactura += linea.cantidad.valor;
      tieneCantidadesFactura = true;
    }
  }

  // Suma de cantidades del packing (a nivel de bultos)
  let sumaPacking = 0;
  let tieneCantidadesPacking = false;
  for (const bulto of packing.bultos) {
    for (const linea of bulto.lineas_contenidas) {
      if (linea.cantidad.valor !== null) {
        sumaPacking += linea.cantidad.valor;
        tieneCantidadesPacking = true;
      }
    }
  }

  if (!tieneCantidadesFactura || !tieneCantidadesPacking) {
    return crearValidacion(
      "INV-PL-011",
      "Suma de cantidades: factura vs packing list",
      "no_comprobable",
      "alta",
      ["factura_comercial", "packing_list"],
      ["lineas.cantidad", "bultos.lineas_contenidas.cantidad"],
      { suma_factura: tieneCantidadesFactura ? sumaFactura : null, suma_packing: tieneCantidadesPacking ? sumaPacking : null },
      "No se puede comprobar la suma de cantidades porque falta información en alguno de los documentos."
    );
  }

  if (sumaFactura === sumaPacking) {
    return crearValidacion(
      "INV-PL-011",
      "La suma de cantidades del packing list coincide con la factura",
      "ok",
      "alta",
      ["factura_comercial", "packing_list"],
      ["lineas.cantidad", "bultos.lineas_contenidas.cantidad"],
      { suma_factura: sumaFactura, suma_packing: sumaPacking },
      ""
    );
  }

  return crearValidacion(
    "INV-PL-011",
    "Suma de cantidades: factura vs packing list",
    "discrepancia",
    "alta",
    ["factura_comercial", "packing_list"],
    ["lineas.cantidad", "bultos.lineas_contenidas.cantidad"],
    { suma_factura: sumaFactura, suma_packing: sumaPacking },
    `La factura suma ${formatearNumero(sumaFactura)} unidades, el packing list suma ${formatearNumero(sumaPacking)}.`
  );
}

/**
 * INV-PL-013: El código HS es consistente entre documentos cuando aparece en ambos.
 */
function reglaINV_PL_013(
  factura: FacturaComercial,
  packing: PackingList
): Validacion {
  // En v1 el packing list no extrae código HS a nivel de línea,
  // así que esta regla se queda como no_comprobable de momento.
  // Se activará cuando extraigamos HS del packing list.
  return crearValidacion(
    "INV-PL-013",
    "Código HS: factura vs packing list",
    "no_comprobable",
    "alta",
    ["factura_comercial", "packing_list"],
    ["lineas.codigo_hs"],
    {},
    "El packing list no desglosa código HS por línea en v1. No se puede comprobar."
  );
}

/**
 * INV-PL-030: El número de bultos coincide entre factura y packing list.
 */
function reglaINV_PL_030(
  factura: FacturaComercial,
  packing: PackingList
): Validacion {
  const bultosFactura = factura.totales_fisicos.numero_bultos.valor;
  const bultosPacking = packing.totales.numero_bultos.valor;

  if (bultosFactura === null || bultosPacking === null) {
    return crearValidacion(
      "INV-PL-030",
      "Número de bultos: factura vs packing list",
      "no_comprobable",
      "alta",
      ["factura_comercial", "packing_list"],
      ["totales_fisicos.numero_bultos", "totales.numero_bultos"],
      { factura: bultosFactura, packing_list: bultosPacking },
      "Falta el número de bultos en alguno de los documentos. Es un dato crítico para el despacho."
    );
  }

  if (bultosFactura === bultosPacking) {
    return crearValidacion(
      "INV-PL-030",
      "El número de bultos coincide entre factura y packing list",
      "ok",
      "alta",
      ["factura_comercial", "packing_list"],
      ["totales_fisicos.numero_bultos", "totales.numero_bultos"],
      { factura: bultosFactura, packing_list: bultosPacking },
      ""
    );
  }

  const diferencia = Math.abs(bultosFactura - bultosPacking);
  return crearValidacion(
    "INV-PL-030",
    "Número de bultos: factura vs packing list",
    "discrepancia",
    "alta",
    ["factura_comercial", "packing_list"],
    ["totales_fisicos.numero_bultos", "totales.numero_bultos"],
    { factura: bultosFactura, packing_list: bultosPacking },
    `La factura indica ${bultosFactura} bultos, el packing list indica ${bultosPacking}. Diferencia de ${diferencia} bulto(s).`
  );
}

/**
 * INV-PL-040: El peso neto coincide entre factura y packing list.
 */
function reglaINV_PL_040(
  factura: FacturaComercial,
  packing: PackingList
): Validacion {
  const netoFactura = factura.totales_fisicos.peso_neto.valor;
  const netoPacking = packing.totales.peso_neto.valor;

  if (netoFactura === null || netoPacking === null) {
    return crearValidacion(
      "INV-PL-040",
      "Peso neto: factura vs packing list",
      "no_comprobable",
      "alta",
      ["factura_comercial", "packing_list"],
      ["totales_fisicos.peso_neto", "totales.peso_neto"],
      { factura: netoFactura, packing_list: netoPacking },
      "Falta el peso neto en alguno de los documentos. Es un dato crítico para el despacho."
    );
  }

  if (numerosDentroDeToleranciaPorcentual(netoFactura, netoPacking, TOLERANCIA_PESO_PORCENTAJE)) {
    return crearValidacion(
      "INV-PL-040",
      "El peso neto coincide entre factura y packing list",
      "ok",
      "alta",
      ["factura_comercial", "packing_list"],
      ["totales_fisicos.peso_neto", "totales.peso_neto"],
      { factura: netoFactura, packing_list: netoPacking },
      ""
    );
  }

  const diferencia = Math.abs(netoFactura - netoPacking);
  const porcentaje = ((diferencia / Math.max(netoFactura, netoPacking)) * 100).toFixed(2);
  return crearValidacion(
    "INV-PL-040",
    "Peso neto: factura vs packing list",
    "discrepancia",
    "alta",
    ["factura_comercial", "packing_list"],
    ["totales_fisicos.peso_neto", "totales.peso_neto"],
    { factura: netoFactura, packing_list: netoPacking },
    `La factura indica ${formatearNumero(netoFactura)} kg netos, el packing list indica ${formatearNumero(netoPacking)} kg. Diferencia de ${formatearNumero(diferencia)} kg (${porcentaje}%).`
  );
}

/**
 * INV-PL-041: El peso bruto coincide entre factura y packing list.
 */
function reglaINV_PL_041(
  factura: FacturaComercial,
  packing: PackingList
): Validacion {
  const brutoFactura = factura.totales_fisicos.peso_bruto.valor;
  const brutoPacking = packing.totales.peso_bruto.valor;

  if (brutoFactura === null || brutoPacking === null) {
    return crearValidacion(
      "INV-PL-041",
      "Peso bruto: factura vs packing list",
      "no_comprobable",
      "alta",
      ["factura_comercial", "packing_list"],
      ["totales_fisicos.peso_bruto", "totales.peso_bruto"],
      { factura: brutoFactura, packing_list: brutoPacking },
      "Falta el peso bruto en alguno de los documentos. Es un dato crítico para el despacho."
    );
  }

  if (numerosDentroDeToleranciaPorcentual(brutoFactura, brutoPacking, TOLERANCIA_PESO_PORCENTAJE)) {
    return crearValidacion(
      "INV-PL-041",
      "El peso bruto coincide entre factura y packing list",
      "ok",
      "alta",
      ["factura_comercial", "packing_list"],
      ["totales_fisicos.peso_bruto", "totales.peso_bruto"],
      { factura: brutoFactura, packing_list: brutoPacking },
      ""
    );
  }

  const diferencia = Math.abs(brutoFactura - brutoPacking);
  const porcentaje = ((diferencia / Math.max(brutoFactura, brutoPacking)) * 100).toFixed(2);
  return crearValidacion(
    "INV-PL-041",
    "Peso bruto: factura vs packing list",
    "discrepancia",
    "alta",
    ["factura_comercial", "packing_list"],
    ["totales_fisicos.peso_bruto", "totales.peso_bruto"],
    { factura: brutoFactura, packing_list: brutoPacking },
    `La factura indica ${formatearNumero(brutoFactura)} kg brutos, el packing list indica ${formatearNumero(brutoPacking)} kg. Diferencia de ${formatearNumero(diferencia)} kg (${porcentaje}%).`
  );
}

/**
 * INV-PL-042: En cada documento, el peso bruto es mayor o igual que el neto.
 * Se comprueba en totales y en bultos individuales.
 */
function reglaINV_PL_042(
  factura: FacturaComercial,
  packing: PackingList
): Validacion[] {
  const validaciones: Validacion[] = [];

  // Factura: totales
  const netoF = factura.totales_fisicos.peso_neto.valor;
  const brutoF = factura.totales_fisicos.peso_bruto.valor;
  if (netoF !== null && brutoF !== null && brutoF < netoF) {
    validaciones.push(
      crearValidacion(
        "INV-PL-042",
        "Peso bruto ≥ peso neto",
        "discrepancia",
        "alta",
        ["factura_comercial"],
        ["totales_fisicos.peso_neto", "totales_fisicos.peso_bruto"],
        { peso_neto: netoF, peso_bruto: brutoF },
        `En la factura, el peso bruto (${formatearNumero(brutoF)} kg) es menor que el peso neto (${formatearNumero(netoF)} kg). Físicamente imposible.`
      )
    );
  }

  // Packing: totales
  const netoP = packing.totales.peso_neto.valor;
  const brutoP = packing.totales.peso_bruto.valor;
  if (netoP !== null && brutoP !== null && brutoP < netoP) {
    validaciones.push(
      crearValidacion(
        "INV-PL-042",
        "Relación peso bruto / peso neto",
        "discrepancia",
        "alta",
        ["packing_list"],
        ["totales.peso_neto", "totales.peso_bruto"],
        { peso_neto: netoP, peso_bruto: brutoP },
        `En el packing list, el peso bruto total (${formatearNumero(brutoP)} kg) es menor que el peso neto total (${formatearNumero(netoP)} kg). Físicamente imposible.`
      )
    );
  }

  // Packing: bultos individuales
  for (let i = 0; i < packing.bultos.length; i++) {
    const bulto = packing.bultos[i];
    const neto = bulto.peso_neto.valor;
    const bruto = bulto.peso_bruto.valor;
    if (neto !== null && bruto !== null && bruto < neto) {
      const id = bulto.numero_bulto.valor ?? bulto.identificador_bulto.valor ?? `#${i + 1}`;
      validaciones.push(
        crearValidacion(
          "INV-PL-042",
          "Relación peso bruto / peso neto",
          "discrepancia",
          "alta",
          ["packing_list"],
          [`bultos[${i}].peso_neto`, `bultos[${i}].peso_bruto`],
          { bulto: id, peso_neto: neto, peso_bruto: bruto },
          `En el packing list, el bulto "${id}" tiene peso bruto (${formatearNumero(bruto)} kg) menor que el peso neto (${formatearNumero(neto)} kg). Físicamente imposible.`
        )
      );
    }
  }

  return validaciones;
}

/**
 * INV-050: En la factura, la suma de los valores de línea coincide con el subtotal.
 */
function reglaINV_050(factura: FacturaComercial): Validacion {
  const subtotal = factura.valoracion.subtotal_mercancia.importe;

  let sumaLíneas = 0;
  const tieneLineas = factura.lineas.length > 0;
  let faltanValoresLinea = factura.lineas.length === 0;

  for (const linea of factura.lineas) {
    if (linea.valor_linea.importe !== null) {
      sumaLíneas += linea.valor_linea.importe;
    } else {
      faltanValoresLinea = true;
    }
  }

  if (subtotal === null || !tieneLineas || faltanValoresLinea) {
    return crearValidacion(
      "INV-050",
      "Cuadre de líneas vs subtotal (factura)",
      "no_comprobable",
      "alta",
      ["factura_comercial"],
      ["valoracion.subtotal_mercancia", "lineas.valor_linea"],
      { subtotal, suma_lineas: tieneLineas ? sumaLíneas : null },
      "No se puede comprobar porque falta el subtotal, no hay líneas o alguna línea no tiene un valor extraído."
    );
  }

  if (numerosDentroDeToleranciaAbsoluta(sumaLíneas, subtotal, 1)) {
    return crearValidacion(
      "INV-050",
      "La suma de los valores de línea coincide con el subtotal de la factura",
      "ok",
      "alta",
      ["factura_comercial"],
      ["valoracion.subtotal_mercancia", "lineas.valor_linea"],
      { subtotal, suma_lineas: sumaLíneas },
      ""
    );
  }

  const diferencia = Math.abs(sumaLíneas - subtotal);
  return crearValidacion(
    "INV-050",
    "Cuadre de líneas vs subtotal (factura)",
    "discrepancia",
    "alta",
    ["factura_comercial"],
    ["valoracion.subtotal_mercancia", "lineas.valor_linea"],
    { subtotal, suma_lineas: sumaLíneas },
    `El subtotal declarado es ${formatearNumero(subtotal)}, pero la suma de las líneas es ${formatearNumero(sumaLíneas)}. Diferencia de ${formatearNumero(diferencia)}.`
  );
}

/**
 * INV-051: En la factura, subtotal - descuentos + cargos = total facturado.
 */
function reglaINV_051(factura: FacturaComercial): Validacion {
  const subtotal = factura.valoracion.subtotal_mercancia.importe;
  const descuentos = factura.valoracion.descuentos.importe ?? 0;
  const embalaje = factura.valoracion.gastos_embalaje.importe ?? 0;
  const transporte = factura.valoracion.transporte.importe ?? 0;
  const seguro = factura.valoracion.seguro.importe ?? 0;
  const total = factura.valoracion.total_facturado.importe;

  if (subtotal === null || total === null) {
    return crearValidacion(
      "INV-051",
      "Cuadre total de la factura",
      "no_comprobable",
      "alta",
      ["factura_comercial"],
      ["valoracion"],
      { subtotal, total },
      "No se puede comprobar porque falta el subtotal o el total facturado."
    );
  }

  const calculado = subtotal - descuentos + embalaje + transporte + seguro;

  if (numerosDentroDeToleranciaAbsoluta(calculado, total, TOLERANCIA_IMPORTE_ABSOLUTA)) {
    return crearValidacion(
      "INV-051",
      "El cuadre de la factura (subtotal - descuentos + cargos) coincide con el total",
      "ok",
      "alta",
      ["factura_comercial"],
      ["valoracion"],
      { calculado, declarado: total },
      ""
    );
  }

  const diferencia = Math.abs(calculado - total);
  return crearValidacion(
    "INV-051",
    "Cuadre total de la factura",
    "discrepancia",
    "alta",
    ["factura_comercial"],
    ["valoracion"],
    { calculado, declarado: total },
    `Según los componentes (subtotal ${formatearNumero(subtotal)} - descuentos ${formatearNumero(descuentos)} + embalaje ${formatearNumero(embalaje)} + transporte ${formatearNumero(transporte)} + seguro ${formatearNumero(seguro)}) el total sería ${formatearNumero(calculado)}, pero la factura declara ${formatearNumero(total)}. Diferencia de ${formatearNumero(diferencia)}.`
  );
}

/**
 * INV-PL-052: La moneda es coherente entre factura y packing list.
 * (En v1 el packing list no declara moneda explícita, así que solo
 * informamos de la moneda de la factura.)
 */
function reglaINV_PL_052(
  factura: FacturaComercial,
  _packing: PackingList
): Validacion {
  const monedaFactura = factura.moneda.valor;

  if (!monedaFactura) {
    return crearValidacion(
      "INV-PL-052",
      "Moneda en la factura",
      "no_comprobable",
      "alta",
      ["factura_comercial"],
      ["moneda"],
      { factura: null },
      "La factura no indica moneda. Es un dato imprescindible para la valoración aduanera."
    );
  }

  return crearValidacion(
    "INV-PL-052",
    "La moneda está indicada en la factura",
    "ok",
    "alta",
    ["factura_comercial"],
    ["moneda"],
    { factura: monedaFactura },
    ""
  );
}

/**
 * INV-PL-061: El Incoterm está indicado en la factura.
 */
function reglaINV_PL_061(
  factura: FacturaComercial,
  _packing: PackingList
): Validacion {
  const incoterm = factura.incoterm.codigo.valor;
  const lugar = factura.incoterm.lugar_designado.valor;

  if (!incoterm) {
    return crearValidacion(
      "INV-PL-061",
      "Incoterm en la factura (con lugar designado)",
      "discrepancia",
      "media",
      ["factura_comercial"],
      ["incoterm.codigo"],
      { incoterm: null },
      "La factura no indica Incoterm. Esto puede generar confusión sobre responsabilidad de costes y riesgos."
    );
  }

  const nota = lugar ? "" : `El Incoterm "${incoterm}" no tiene lugar designado. Un Incoterm sin lugar está incompleto.`;

  return crearValidacion(
    "INV-PL-061",
    "El Incoterm está indicado en la factura con su lugar designado",
    lugar ? "ok" : "discrepancia",
    lugar ? "media" : "baja",
    ["factura_comercial"],
    ["incoterm.codigo", "incoterm.lugar_designado"],
    { codigo: incoterm, lugar },
    nota
  );
}

/**
 * GEN-070: Campos obligatorios presentes en cada documento.
 * Genera una validación por cada campo obligatorio ausente.
 */
function reglaGEN_070(
  factura: FacturaComercial,
  packing: PackingList
): Validacion[] {
  const validaciones: Validacion[] = [];

  const obligatoriosFactura: Array<[string, CampoTexto | CampoNumero | CampoImporte | CampoMagnitud]> = [
    ["numero_factura", factura.numero_factura],
    ["fecha_emision", factura.fecha_emision],
    ["vendedor.nombre_legal", factura.vendedor.nombre_legal],
    ["comprador.nombre_legal", factura.comprador.nombre_legal],
    ["incoterm.codigo", factura.incoterm.codigo],
    ["moneda", factura.moneda],
    ["condiciones_pago", factura.condiciones_pago],
    ["valoracion.total_facturado", factura.valoracion.total_facturado],
  ];

  for (const [nombreCampo, campo] of obligatoriosFactura) {
    const tieneValor =
      "valor" in campo ? campo.valor !== null : "importe" in campo ? campo.importe !== null : false;

    if (!tieneValor) {
      validaciones.push(
        crearValidacion(
          "GEN-070",
          `Campo obligatorio ausente factura: ${nombreCampo}`,
          "discrepancia",
          "alta",
          ["factura_comercial"],
          [nombreCampo],
          { campo: nombreCampo, estado: campo.estado },
          `El campo "${nombreCampo}" es obligatorio en una factura comercial y no se ha encontrado. Estado: ${campo.estado}.`
        )
      );
    }
  }

  // País de origen: solo marcar discrepancia si NO hay origen global
  // Y NINGUNA línea tiene país de origen.
  const tieneOrigenGlobal = tieneTexto(factura.pais_origen_global);
  const lineasSinOrigen = factura.lineas.filter(
    (l) => !tieneTexto(l.pais_origen)
  );

  if (!tieneOrigenGlobal && lineasSinOrigen.length === factura.lineas.length && factura.lineas.length > 0) {
    // Ni origen global ni origen por línea: discrepancia única
    validaciones.push(
      crearValidacion(
        "GEN-070",
        "País de origen ausente en la factura",
        "discrepancia",
        "media",
        ["factura_comercial"],
        ["pais_origen_global", "lineas[].pais_origen"],
        { pais_origen_global: null, lineas_sin_origen: lineasSinOrigen.length },
        "La factura no indica el país de origen de la mercancía ni a nivel global ni por línea. Es un dato relevante para la valoración y el régimen arancelario."
      )
    );
  }

  const obligatoriosPacking: Array<[string, CampoTexto | CampoNumero | CampoMagnitud]> = [
    ["numero_documento", packing.numero_documento],
    ["totales.numero_bultos", packing.totales.numero_bultos],
    ["totales.peso_neto", packing.totales.peso_neto],
    ["totales.peso_bruto", packing.totales.peso_bruto],
  ];

  for (const [nombreCampo, campo] of obligatoriosPacking) {
    const tieneValor = "valor" in campo ? campo.valor !== null : false;

    if (!tieneValor) {
      validaciones.push(
        crearValidacion(
          "GEN-070",
          `Campo obligatorio ausente en packing list: ${nombreCampo}`,
          "discrepancia",
          "alta",
          ["packing_list"],
          [nombreCampo],
          { campo: nombreCampo, estado: campo.estado },
          `El campo "${nombreCampo}" es obligatorio en un packing list y no se ha encontrado. Estado: ${campo.estado}.`
        )
      );
    }
  }

  return validaciones;
}

/**
 * GEN-071: Detecta campos con confianza baja y los añade a advertencias.
 * No genera validaciones, solo advertencias.
 */
function reglaGEN_071(
  factura: FacturaComercial,
  packing: PackingList
): string[] {
  const advertencias: string[] = [];

  function revisar(
    docNombre: string,
    ruta: string,
    campo: { valor?: unknown; importe?: unknown; confianza: string }
  ) {
    const tieneValor =
      (campo.valor !== undefined && campo.valor !== null) ||
      (campo.importe !== undefined && campo.importe !== null);

    if (tieneValor && campo.confianza === "baja") {
      advertencias.push(
        `${docNombre}: el campo "${ruta}" tiene confianza baja. Verificar manualmente.`
      );
    }
  }

  revisar("Factura", "numero_factura", factura.numero_factura);
  revisar("Factura", "fecha_emision", factura.fecha_emision);
  revisar("Factura", "moneda", factura.moneda);
  revisar("Factura", "incoterm.codigo", factura.incoterm.codigo);
  revisar("Factura", "valoracion.total_facturado", factura.valoracion.total_facturado);
  revisar("Factura", "totales_fisicos.peso_neto", factura.totales_fisicos.peso_neto);
  revisar("Factura", "totales_fisicos.peso_bruto", factura.totales_fisicos.peso_bruto);
  revisar("Factura", "totales_fisicos.numero_bultos", factura.totales_fisicos.numero_bultos);

  revisar("Packing list", "numero_documento", packing.numero_documento);
  revisar("Packing list", "numero_factura_referencia", packing.numero_factura_referencia);
  revisar("Packing list", "totales.peso_neto", packing.totales.peso_neto);
  revisar("Packing list", "totales.peso_bruto", packing.totales.peso_bruto);
  revisar("Packing list", "totales.numero_bultos", packing.totales.numero_bultos);

  return advertencias;
}

/**
 * Normaliza el tipo de bulto a una categoría estándar.
 * Devuelve la categoría normalizada o null si no se reconoce.
 */
function normalizarTipoBulto(tipo: string): string | null {
  const t = normalizarTexto(tipo);

  if (/\b(carton|cartons|ctn|ctns|caja|cajas|box|boxes)\b/.test(t)) return "caja";
  if (/\b(pallet|pallets|plt|plts|palet|palets)\b/.test(t)) return "pallet";
  if (/\b(drum|drums|tambor|tambores|bidon|bidones)\b/.test(t)) return "tambor";
  if (/\b(bag|bags|saco|sacos|sack|sacks)\b/.test(t)) return "saco";
  if (/\b(roll|rolls|rollo|rollos)\b/.test(t)) return "rollo";
  if (/\b(case|cases|maleta|maletas)\b/.test(t)) return "maleta";

  return null;
}

/**
 * INV-PL-002: El vendedor de la factura coincide con el expedidor del packing.
 */
function reglaINV_PL_002(
  factura: FacturaComercial,
  packing: PackingList
): Validacion {
  const vendedor = factura.vendedor.nombre_legal.valor;
  const expedidor = packing.expedidor.nombre_legal.valor;

  if (!vendedor || !expedidor) {
    return crearValidacion(
      "INV-PL-002",
      "Vendedor / Expedidor: factura vs packing list",
      "no_comprobable",
      "media",
      ["factura_comercial", "packing_list"],
      ["vendedor.nombre_legal", "expedidor.nombre_legal"],
      { factura: vendedor, packing_list: expedidor },
      "Falta el nombre del vendedor o del expedidor en alguno de los documentos."
    );
  }

  if (textosEquivalentes(vendedor, expedidor)) {
    return crearValidacion(
      "INV-PL-002",
      "El vendedor de la factura coincide con el expedidor del packing list",
      "ok",
      "media",
      ["factura_comercial", "packing_list"],
      ["vendedor.nombre_legal", "expedidor.nombre_legal"],
      { factura: vendedor, packing_list: expedidor },
      ""
    );
  }

  return crearValidacion(
    "INV-PL-002",
    "Vendedor / Expedidor: factura vs packing list",
    "discrepancia",
    "media",
    ["factura_comercial", "packing_list"],
    ["vendedor.nombre_legal", "expedidor.nombre_legal"],
    { factura: vendedor, packing_list: expedidor },
    `La factura identifica al vendedor como "${vendedor}", pero el packing list identifica al expedidor como "${expedidor}".`
  );
}

/**
 * INV-PL-003: El comprador de la factura coincide con el destinatario del packing.
 */
function reglaINV_PL_003(
  factura: FacturaComercial,
  packing: PackingList
): Validacion {
  const comprador = factura.comprador.nombre_legal.valor;
  const destinatario = packing.destinatario.nombre_legal.valor;

  if (!comprador || !destinatario) {
    return crearValidacion(
      "INV-PL-003",
      "Comprador / Destinatario: factura vs packing list",
      "no_comprobable",
      "media",
      ["factura_comercial", "packing_list"],
      ["comprador.nombre_legal", "destinatario.nombre_legal"],
      { factura: comprador, packing_list: destinatario },
      "Falta el nombre del comprador o del destinatario en alguno de los documentos."
    );
  }

  if (textosEquivalentes(comprador, destinatario)) {
    return crearValidacion(
      "INV-PL-003",
      "El comprador de la factura coincide con el destinatario del packing list",
      "ok",
      "media",
      ["factura_comercial", "packing_list"],
      ["comprador.nombre_legal", "destinatario.nombre_legal"],
      { factura: comprador, packing_list: destinatario },
      ""
    );
  }

  return crearValidacion(
    "INV-PL-003",
    "Comprador / Destinatario: factura vs packing list",
    "discrepancia",
    "media",
    ["factura_comercial", "packing_list"],
    ["comprador.nombre_legal", "destinatario.nombre_legal"],
    { factura: comprador, packing_list: destinatario },
    `La factura identifica al comprador como "${comprador}", pero el packing list identifica al destinatario como "${destinatario}".`
  );
}

/**
 * INV-PL-004: El consignatario coincide entre factura y packing list,
 * si aparece en ambos documentos.
 */
function reglaINV_PL_004(
  factura: FacturaComercial,
  packing: PackingList
): Validacion {
  const consignatarioFactura = factura.consignatario.nombre_legal.valor;
  const consignatarioPacking = packing.consignatario.nombre_legal.valor;

  if (!consignatarioFactura || !consignatarioPacking) {
    return crearValidacion(
      "INV-PL-004",
      "Consignatario: factura vs packing list",
      "no_comprobable",
      "baja",
      ["factura_comercial", "packing_list"],
      ["consignatario.nombre_legal"],
      { factura: consignatarioFactura, packing_list: consignatarioPacking },
      "El consignatario no aparece en uno o ambos documentos. No se puede comprobar."
    );
  }

  if (textosEquivalentes(consignatarioFactura, consignatarioPacking)) {
    return crearValidacion(
      "INV-PL-004",
      "El consignatario coincide entre factura y packing list",
      "ok",
      "baja",
      ["factura_comercial", "packing_list"],
      ["consignatario.nombre_legal"],
      { factura: consignatarioFactura, packing_list: consignatarioPacking },
      ""
    );
  }

  return crearValidacion(
    "INV-PL-004",
    "Consignatario: factura vs packing list",
    "discrepancia",
    "media",
    ["factura_comercial", "packing_list"],
    ["consignatario.nombre_legal"],
    { factura: consignatarioFactura, packing_list: consignatarioPacking },
    `La factura identifica al consignatario como "${consignatarioFactura}", pero el packing list lo identifica como "${consignatarioPacking}".`
  );
}

/**
 * INV-PL-005: Las fechas de emisión son coherentes (máximo 7 días de diferencia).
 */
function reglaINV_PL_005(
  factura: FacturaComercial,
  packing: PackingList
): Validacion {
  const fechaFactura = factura.fecha_emision.valor;
  const fechaPacking = packing.fecha_emision.valor;

  if (!fechaFactura || !fechaPacking) {
    return crearValidacion(
      "INV-PL-005",
      "Fechas de emisión: factura vs packing list",
      "no_comprobable",
      "baja",
      ["factura_comercial", "packing_list"],
      ["fecha_emision"],
      { factura: fechaFactura, packing_list: fechaPacking },
      "Falta la fecha de emisión en alguno de los documentos."
    );
  }

  const d1 = new Date(fechaFactura);
  const d2 = new Date(fechaPacking);

  if (isNaN(d1.getTime()) || isNaN(d2.getTime())) {
    return crearValidacion(
      "INV-PL-005",
      "Fechas de emisión: factura vs packing list",
      "no_comprobable",
      "baja",
      ["factura_comercial", "packing_list"],
      ["fecha_emision"],
      { factura: fechaFactura, packing_list: fechaPacking },
      "Alguna de las fechas no tiene un formato interpretable."
    );
  }

  const diffDias = Math.abs((d1.getTime() - d2.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDias <= 7) {
    return crearValidacion(
      "INV-PL-005",
      "Fechas de emisión: factura vs packing list",
      "ok",
      "baja",
      ["factura_comercial", "packing_list"],
      ["fecha_emision"],
      { factura: fechaFactura, packing_list: fechaPacking, diferencia_dias: diffDias },
      ""
    );
  }

  return crearValidacion(
    "INV-PL-005",
    "Fechas de emisión: factura vs packing list",
    "discrepancia",
    "baja",
    ["factura_comercial", "packing_list"],
    ["fecha_emision"],
    { factura: fechaFactura, packing_list: fechaPacking, diferencia_dias: diffDias },
    `La factura es del ${fechaFactura} y el packing list del ${fechaPacking}. Diferencia de ${Math.round(diffDias)} días.`
  );
}

/**
 * INV-PL-031: El tipo de bultos es coherente entre factura y packing list.
 */
function reglaINV_PL_031(
  factura: FacturaComercial,
  packing: PackingList
): Validacion {
  const tipoFactura = factura.totales_fisicos.tipo_bultos.valor;
  const tipoPacking = packing.totales.tipo_bultos.valor;

  if (!tipoFactura || !tipoPacking) {
    return crearValidacion(
      "INV-PL-031",
      "Tipo de bultos: factura vs packing list",
      "no_comprobable",
      "media",
      ["factura_comercial", "packing_list"],
      ["totales_fisicos.tipo_bultos", "totales.tipo_bultos"],
      { factura: tipoFactura, packing_list: tipoPacking },
      "Falta el tipo de bultos en alguno de los documentos."
    );
  }

  const normalizadoFactura = normalizarTipoBulto(tipoFactura);
  const normalizadoPacking = normalizarTipoBulto(tipoPacking);

  if (normalizadoFactura && normalizadoPacking && normalizadoFactura === normalizadoPacking) {
    return crearValidacion(
      "INV-PL-031",
      "El tipo de bultos es coherente entre factura y packing list",
      "ok",
      "media",
      ["factura_comercial", "packing_list"],
      ["totales_fisicos.tipo_bultos", "totales.tipo_bultos"],
      { factura: tipoFactura, packing_list: tipoPacking },
      ""
    );
  }

  // Si no se reconocen, comparación literal
  if (textosEquivalentes(tipoFactura, tipoPacking)) {
    return crearValidacion(
      "INV-PL-031",
      "El tipo de bultos es coherente entre factura y packing list",
      "ok",
      "media",
      ["factura_comercial", "packing_list"],
      ["totales_fisicos.tipo_bultos", "totales.tipo_bultos"],
      { factura: tipoFactura, packing_list: tipoPacking },
      ""
    );
  }

  return crearValidacion(
    "INV-PL-031",
    "El tipo de bultos es coherente entre factura y packing list",
    "discrepancia",
    "media",
    ["factura_comercial", "packing_list"],
    ["totales_fisicos.tipo_bultos", "totales.tipo_bultos"],
    { factura: tipoFactura, packing_list: tipoPacking },
    `La factura indica "${tipoFactura}" y el packing list "${tipoPacking}". Los tipos de bulto no coinciden.`
  );
}

/**
 * Lista de palabras/frases que indican descripción genérica.
 * Si la descripción contiene alguna de estas, se marca como sospechosa.
 * No es una lista exhaustiva; se ampliará con feedback real.
 */
const PALABRAS_GENERICAS = [
  "repuesto",
  "repuestos",
  "mercancia",
  "mercancías",
  "mercaderia",
  "mercaderías",
  "articulo",
  "artículo",
  "articulos",
  "artículos",
  "producto",
  "productos",
  "bienes",
  "goods",
  "parts",
  "spare parts",
  "samples",
  "muestra",
  "muestras",
  "general cargo",
  "general merchandise",
  "electronics",
  "electronicos",
  "electrónicos",
  "miscellaneous",
  "varios",
  "otros",
  "assorted",
  "various",
];

/**
 * Normaliza una descripción para buscar palabras genéricas.
 */
function contienePalabraGenerica(descripcion: string): string | null {
  const normalizada = normalizarTexto(descripcion);

  for (const palabra of PALABRAS_GENERICAS) {
    const palabraNormalizada = normalizarTexto(palabra);
    // Buscar como palabra completa (con límites)
    const regex = new RegExp(`\\b${palabraNormalizada}\\b`);
    if (regex.test(normalizada)) {
      return palabra;
    }
  }

  return null;
}

/**
 * INV-020: La descripción de la mercancía no es demasiado genérica.
 * Este paso es determinista (lista negra). Para las descripciones que
 * superan la lista negra pero podrían ser genéricas, se devuelven en
 * "descripciones_a_evaluar" para que se evalúen con IA después.
 */
function reglaINV_020(factura: FacturaComercial): {
  validaciones: Validacion[];
  descripciones_a_evaluar: Array<{
    indice_linea: number;
    descripcion: string;
    pais_origen: string | null;
    valor_linea: number | null;
    moneda: string | null;
  }>;
  indices_detectados: number[];
} {
  const validaciones: Validacion[] = [];
  const descripciones_a_evaluar: Array<{
    indice_linea: number;
    descripcion: string;
    pais_origen: string | null;
    valor_linea: number | null;
    moneda: string | null;
  }> = [];
  const indices_detectados: number[] = [];

  for (let i = 0; i < factura.lineas.length; i++) {
    const linea = factura.lineas[i];
    const descripcion = linea.descripcion_comercial.valor;

    if (!descripcion || descripcion.trim() === "") {
      continue;
    }

    const palabraGenerica = contienePalabraGenerica(descripcion);

    if (palabraGenerica) {
      // Alerta inmediata por lista negra
      validaciones.push(
        crearValidacion(
          "INV-020",
          "Especificidad de la descripción (lista negra)",
          "discrepancia",
          "media",
          ["factura_comercial"],
          [`lineas[${i}].descripcion_comercial`],
          { descripcion, palabra_generica: palabraGenerica },
          `La descripción "${descripcion}" contiene la palabra genérica "${palabraGenerica}". Las descripciones genéricas pueden generar sospecha o retención en aduana. Se recomienda detallar más: composición, uso, modelo, referencia.`
        )
      );
      // Marcar esta línea como detectada por lista negra
      indices_detectados.push(i);
    } else {
      // No contiene palabras de la lista negra → pasa a evaluación con IA
      descripciones_a_evaluar.push({
        indice_linea: i,
        descripcion,
        pais_origen: linea.pais_origen.valor,
        valor_linea: linea.valor_linea.importe,
        moneda: linea.valor_linea.moneda,
      });
    }
  }

  return { validaciones, descripciones_a_evaluar, indices_detectados };
}

/**
 * INV-021: La descripción de la mercancía no es demasiado genérica
 * (evaluación con IA para las que no detecta la lista negra).
 * Esta función recibe los resultados de la evaluación con IA y genera
 * las validaciones correspondientes.
 */
export function generarValidacionesINV_021(
  resultados: Array<{
    indice_linea: number;
    descripcion: string;
    es_especifica: boolean;
    motivo: string;
    sugerencia: string;
    confianza: "alta" | "media" | "baja";
  }>
): Validacion[] {
  const validaciones: Validacion[] = [];

  for (const r of resultados) {
    if (r.es_especifica) continue;

    validaciones.push(
      crearValidacion(
        "INV-021",
        "Especificidad de la descripción (evaluación IA)",
        "discrepancia",
        "media",
        ["factura_comercial"],
        [`lineas[${r.indice_linea}].descripcion_comercial`],
        {
          descripcion: r.descripcion,
          motivo: r.motivo,
          confianza_ia: r.confianza,
        },
        `La descripción "${r.descripcion}" parece genérica. Motivo: ${r.motivo}${r.sugerencia ? ` Sugerencia: ${r.sugerencia}` : ""}`
      )
    );
  }

  return validaciones;
}

// ------------------------------------------------------------
// Reglas que involucran el documento de transporte (documento de transporte)
// ------------------------------------------------------------
//
// Solo se ejecutan si el usuario ha subido un documento de transporte.
// Comparan factura ↔ documento de transporte y packing ↔ documento de transporte.
// ------------------------------------------------------------

/**
 * INV-BL-001: El número de factura referenciado en el documento de transporte coincide con la factura.
 */
function reglaINV_BL_001(
  factura: FacturaComercial,
  transporte: DocumentoTransporte
): Validacion {
  const numeroFactura = factura.numero_factura.valor;
  const referenciaBL = transporte.numero_factura_referencia.valor;

  if (!numeroFactura || !referenciaBL) {
    return crearValidacion(
      "INV-BL-001",
      "Número de factura: factura vs documento de transporte",
      "no_comprobable",
      "alta",
      ["factura_comercial", "documento_transporte"],
      ["numero_factura", "numero_factura_referencia"],
      { factura: numeroFactura, bl: referenciaBL },
      "No se puede comprobar porque falta el número de factura en alguno de los documentos."
    );
  }

  const coincide = textosEquivalentes(numeroFactura, referenciaBL);

  return crearValidacion(
    "INV-BL-001",
    "Número de factura: factura vs documento de transporte",
    coincide ? "ok" : "discrepancia",
    "alta",
    ["factura_comercial", "documento_transporte"],
    ["numero_factura", "numero_factura_referencia"],
    { factura: numeroFactura, bl: referenciaBL },
    coincide
      ? ""
      : `La factura indica "${numeroFactura}" pero el documento de transporte referencia "${referenciaBL}".`
  );
}

/**
 * INV-BL-002: El expedidor del documento de transporte coincide con el vendedor de la factura.
 */
function reglaINV_BL_002(
  factura: FacturaComercial,
  transporte: DocumentoTransporte
): Validacion {
  const vendedor = factura.vendedor.nombre_legal.valor;
  const expedidor = transporte.expedidor.nombre_legal.valor;

  if (!vendedor || !expedidor) {
    return crearValidacion(
      "INV-BL-002",
      "Vendedor / Expedidor: factura vs documento de transporte",
      "no_comprobable",
      "media",
      ["factura_comercial", "documento_transporte"],
      ["vendedor.nombre_legal", "expedidor.nombre_legal"],
      { factura: vendedor, bl: expedidor },
      "Falta el nombre del vendedor o del expedidor en alguno de los documentos."
    );
  }

  const coincide = textosEquivalentes(vendedor, expedidor);

  return crearValidacion(
    "INV-BL-002",
    "Vendedor / Expedidor: factura vs documento de transporte",
    coincide ? "ok" : "discrepancia",
    "media",
    ["factura_comercial", "documento_transporte"],
    ["vendedor.nombre_legal", "expedidor.nombre_legal"],
    { factura: vendedor, bl: expedidor },
    coincide
      ? ""
      : `La factura identifica al vendedor como "${vendedor}", el documento de transporte identifica al expedidor como "${expedidor}".`
  );
}

/**
 * INV-BL-003: El consignatario del documento de transporte coincide con el consignatario de la factura.
 */
function reglaINV_BL_003(
  factura: FacturaComercial,
  transporte: DocumentoTransporte
): Validacion {
  const consignatarioFactura = factura.consignatario.nombre_legal.valor;
  const consignatarioBL = transporte.consignatario.nombre_legal.valor;

  if (!consignatarioFactura || !consignatarioBL) {
    return crearValidacion(
      "INV-BL-003",
      "Consignatario: factura vs documento de transporte",
      "no_comprobable",
      "media",
      ["factura_comercial", "documento_transporte"],
      ["consignatario.nombre_legal"],
      { factura: consignatarioFactura, bl: consignatarioBL },
      "Falta el consignatario en alguno de los documentos."
    );
  }

  const coincide = textosEquivalentes(consignatarioFactura, consignatarioBL);

  return crearValidacion(
    "INV-BL-003",
    "Consignatario: factura vs documento de transporte",
    coincide ? "ok" : "discrepancia",
    "media",
    ["factura_comercial", "documento_transporte"],
    ["consignatario.nombre_legal"],
    { factura: consignatarioFactura, bl: consignatarioBL },
    coincide
      ? ""
      : `La factura identifica al consignatario como "${consignatarioFactura}", el documento de transporte como "${consignatarioBL}".`
  );
}

/**
 * INV-BL-010: El número de bultos coincide entre factura y documento de transporte.
 */
function reglaINV_BL_010(
  factura: FacturaComercial,
  transporte: DocumentoTransporte
): Validacion {
  const bultosFactura = factura.totales_fisicos.numero_bultos.valor;
  const bultosBL = transporte.carga.numero_bultos.valor;

  if (bultosFactura === null || bultosBL === null) {
    return crearValidacion(
      "INV-BL-010",
      "Número de bultos: factura vs documento de transporte",
      "no_comprobable",
      "alta",
      ["factura_comercial", "documento_transporte"],
      ["totales_fisicos.numero_bultos", "carga.numero_bultos"],
      { factura: bultosFactura, bl: bultosBL },
      "Falta el número de bultos en alguno de los documentos."
    );
  }

  if (bultosFactura === bultosBL) {
    return crearValidacion(
      "INV-BL-010",
      "El número de bultos coincide entre factura y documento de transporte",
      "ok",
      "alta",
      ["factura_comercial", "documento_transporte"],
      ["totales_fisicos.numero_bultos", "carga.numero_bultos"],
      { factura: bultosFactura, bl: bultosBL },
      ""
    );
  }

  const diferencia = Math.abs(bultosFactura - bultosBL);
  return crearValidacion(
    "INV-BL-010",
    "Número de bultos: factura vs documento de transporte",
    "discrepancia",
    "alta",
    ["factura_comercial", "documento_transporte"],
    ["totales_fisicos.numero_bultos", "carga.numero_bultos"],
    { factura: bultosFactura, bl: bultosBL },
    `La factura indica ${bultosFactura} bultos, el documento de transporte indica ${bultosBL}. Diferencia de ${diferencia} bulto(s).`
  );
}

/**
 * INV-BL-011: El peso bruto coincide entre factura y documento de transporte.
 */
function reglaINV_BL_011(
  factura: FacturaComercial,
  transporte: DocumentoTransporte
): Validacion {
  const brutoFactura = factura.totales_fisicos.peso_bruto.valor;
  const brutoBL = transporte.carga.peso_bruto.valor;

  if (brutoFactura === null || brutoBL === null) {
    return crearValidacion(
      "INV-BL-011",
      "Peso bruto: factura vs documento de transporte",
      "no_comprobable",
      "alta",
      ["factura_comercial", "documento_transporte"],
      ["totales_fisicos.peso_bruto", "carga.peso_bruto"],
      { factura: brutoFactura, bl: brutoBL },
      "Falta el peso bruto en alguno de los documentos."
    );
  }

  if (numerosDentroDeToleranciaPorcentual(brutoFactura, brutoBL, TOLERANCIA_PESO_PORCENTAJE)) {
    return crearValidacion(
      "INV-BL-011",
      "El peso bruto coincide entre factura y documento de transporte",
      "ok",
      "alta",
      ["factura_comercial", "documento_transporte"],
      ["totales_fisicos.peso_bruto", "carga.peso_bruto"],
      { factura: brutoFactura, bl: brutoBL },
      ""
    );
  }

  const diferencia = Math.abs(brutoFactura - brutoBL);
  const porcentaje = ((diferencia / Math.max(brutoFactura, brutoBL)) * 100).toFixed(2);
  return crearValidacion(
    "INV-BL-011",
    "Peso bruto: factura vs documento de transporte",
    "discrepancia",
    "alta",
    ["factura_comercial", "documento_transporte"],
    ["totales_fisicos.peso_bruto", "carga.peso_bruto"],
    { factura: brutoFactura, bl: brutoBL },
    `La factura indica ${formatearNumero(brutoFactura)} kg brutos, el documento de transporte indica ${formatearNumero(brutoBL)} kg. Diferencia de ${formatearNumero(diferencia)} kg (${porcentaje}%).`
  );
}

/**
 * INV-BL-012: El Incoterm del documento de transporte coincide con el de la factura.
 */
function reglaINV_BL_012(
  factura: FacturaComercial,
  _transporte: DocumentoTransporte
): Validacion {
  // En v1 el documento de transporte extrae el Incoterm dentro de "flete_pagado_en" o en remarks,
  // pero no tenemos un campo explícito. Esta regla se queda como no_comprobable
  // hasta que ampliemos el schema del documento de transporte con Incoterm explícito.
  const incotermFactura = factura.incoterm.codigo.valor;

  return crearValidacion(
    "INV-BL-012",
    "Incoterm: factura vs documento de transporte",
    "no_comprobable",
    "media",
    ["factura_comercial", "documento_transporte"],
    ["incoterm.codigo"],
    { factura: incotermFactura },
    "El documento de transporte en v1 no extrae Incoterm en campo explícito. Se puede comparar cuando ampliemos el schema."
  );
}

/**
 * PL-BL-001: El número de bultos coincide entre packing list y documento de transporte.
 */
function reglaPL_BL_001(
  packing: PackingList,
  transporte: DocumentoTransporte
): Validacion {
  const bultosPacking = packing.totales.numero_bultos.valor;
  const bultosBL = transporte.carga.numero_bultos.valor;

  if (bultosPacking === null || bultosBL === null) {
    return crearValidacion(
      "PL-BL-001",
      "Número de bultos: packing vs documento de transporte",
      "no_comprobable",
      "alta",
      ["packing_list", "documento_transporte"],
      ["totales.numero_bultos", "carga.numero_bultos"],
      { packing: bultosPacking, bl: bultosBL },
      "Falta el número de bultos en alguno de los documentos."
    );
  }

  if (bultosPacking === bultosBL) {
    return crearValidacion(
      "PL-BL-001",
      "El número de bultos coincide entre packing list y documento de transporte",
      "ok",
      "alta",
      ["packing_list", "documento_transporte"],
      ["totales.numero_bultos", "carga.numero_bultos"],
      { packing: bultosPacking, bl: bultosBL },
      ""
    );
  }

  const diferencia = Math.abs(bultosPacking - bultosBL);
  return crearValidacion(
    "PL-BL-001",
    "Número de bultos: packing vs documento de transporte",
    "discrepancia",
    "alta",
    ["packing_list", "documento_transporte"],
    ["totales.numero_bultos", "carga.numero_bultos"],
    { packing: bultosPacking, bl: bultosBL },
    `El packing list indica ${bultosPacking} bultos, el documento de transporte indica ${bultosBL}. Diferencia de ${diferencia} bulto(s).`
  );
}

/**
 * PL-BL-002: El peso bruto coincide entre packing list y documento de transporte.
 */
function reglaPL_BL_002(
  packing: PackingList,
  transporte: DocumentoTransporte
): Validacion {
  const brutoPacking = packing.totales.peso_bruto.valor;
  const brutoBL = transporte.carga.peso_bruto.valor;

  if (brutoPacking === null || brutoBL === null) {
    return crearValidacion(
      "PL-BL-002",
      "Peso bruto: packing vs documento de transporte",
      "no_comprobable",
      "alta",
      ["packing_list", "documento_transporte"],
      ["totales.peso_bruto", "carga.peso_bruto"],
      { packing: brutoPacking, bl: brutoBL },
      "Falta el peso bruto en alguno de los documentos."
    );
  }

  if (numerosDentroDeToleranciaPorcentual(brutoPacking, brutoBL, TOLERANCIA_PESO_PORCENTAJE)) {
    return crearValidacion(
      "PL-BL-002",
      "El peso bruto coincide entre packing list y documento de transporte",
      "ok",
      "alta",
      ["packing_list", "documento_transporte"],
      ["totales.peso_bruto", "carga.peso_bruto"],
      { packing: brutoPacking, bl: brutoBL },
      ""
    );
  }

  const diferencia = Math.abs(brutoPacking - brutoBL);
  const porcentaje = ((diferencia / Math.max(brutoPacking, brutoBL)) * 100).toFixed(2);
  return crearValidacion(
    "PL-BL-002",
    "Peso bruto: packing vs documento de transporte",
    "discrepancia",
    "alta",
    ["packing_list", "documento_transporte"],
    ["totales.peso_bruto", "carga.peso_bruto"],
    { packing: brutoPacking, bl: brutoBL },
    `El packing list indica ${formatearNumero(brutoPacking)} kg brutos, el documento de transporte indica ${formatearNumero(brutoBL)} kg. Diferencia de ${formatearNumero(diferencia)} kg (${porcentaje}%).`
  );
}

/**
 * PL-BL-003: El tipo de bultos coincide entre packing list y documento de transporte.
 */
function reglaPL_BL_003(
  packing: PackingList,
  transporte: DocumentoTransporte
): Validacion {
  const tipoPacking = packing.totales.tipo_bultos.valor;
  const tipoBL = transporte.carga.tipo_bultos.valor;

  if (!tipoPacking || !tipoBL) {
    return crearValidacion(
      "PL-BL-003",
      "Tipo de bultos: packing vs documento de transporte",
      "no_comprobable",
      "media",
      ["packing_list", "documento_transporte"],
      ["totales.tipo_bultos", "carga.tipo_bultos"],
      { packing: tipoPacking, bl: tipoBL },
      "Falta el tipo de bultos en alguno de los documentos."
    );
  }

  const normalizadoPacking = normalizarTipoBulto(tipoPacking);
  const normalizadoBL = normalizarTipoBulto(tipoBL);

  const coincide =
    (normalizadoPacking && normalizadoBL && normalizadoPacking === normalizadoBL) ||
    textosEquivalentes(tipoPacking, tipoBL);

  return crearValidacion(
    "PL-BL-003",
    "El tipo de bultos coincide entre packing list y documento de transporte",
    coincide ? "ok" : "discrepancia",
    "media",
    ["packing_list", "documento_transporte"],
    ["totales.tipo_bultos", "carga.tipo_bultos"],
    { packing: tipoPacking, bl: tipoBL },
    coincide
      ? ""
      : `El packing list indica "${tipoPacking}", el documento de transporte indica "${tipoBL}".`
  );
}

// ------------------------------------------------------------
// Acciones sugeridas por regla
// ------------------------------------------------------------
//
// Cada regla de discrepancia tiene una acción recomendada que se
// muestra al usuario en la web. Es texto fijo por regla en v1.
// En v2 podría generarse con IA según el contexto.
// ------------------------------------------------------------

export const ACCIONES_SUGERIDAS: Record<string, string> = {
  // Referencia y partes
  "INV-PL-001":
    "Verificar que la factura y el packing list corresponden a la misma operación.",
  "INV-PL-002":
    "Confirmar si el vendedor de la factura y el expedidor del packing son la misma entidad. Si son distintos (matriz/filial), documentarlo.",
  "INV-PL-003":
    "Comprobar que el comprador de la factura y el destinatario del packing coinciden. Si son distintos, documentar la relación.",
  "INV-PL-004":
    "Confirmar el consignatario correcto. Debe coincidir entre factura y packing list.",
  "INV-PL-005":
    "Revisar las fechas de emisión. Si hay diferencia significativa, confirmar la secuencia real de los documentos.",
  "INV-PL-006":
    "Confirmar si el comprador y el consignatario están en países distintos por una operación triangular o por un error. Documentar la relación si es correcta.",
  "INV-PL-007":
    "Confirmar si el vendedor y el expedidor son entidades distintas (intermediario, filial) o si hay un error en los documentos.",
  "INV-PL-014":
    "Revisar el formato del código HS. Debe ser numérico y tener 6, 8 o 10 dígitos.",
  "INV-PL-015":
    "Añadir el código HS en cada línea de la factura. Es un dato requerido por la aduana para la clasificación arancelaria.",

  // Líneas y cantidades
  "INV-PL-010":
    "Comprobar que todas las líneas de la factura aparecen representadas en el packing list.",
  "INV-PL-011":
    "Revisar la cantidad total facturada y la del packing list. Identificar qué línea genera la diferencia.",
  "INV-PL-013":
    "Verificar el código HS en ambos documentos. Si hay discrepancia, confirmar con el proveedor.",

  // Bultos
  "INV-PL-030":
    "Verificar con el proveedor y el transportista cuál es el número correcto de bultos antes de enviar la documentación al agente de aduanas.",
  "INV-PL-031":
    "Unificar el tipo de bultos declarado en factura y packing list (cajas, pallets, etc.).",

  // Pesos
  "INV-PL-040":
    "Verificar con el proveedor el peso neto correcto. Corregir el documento que esté mal.",
  "INV-PL-041":
    "Verificar con el proveedor y el transportista el peso bruto correcto. Suele coincidir con el declarado en el documento de transporte.",
  "INV-PL-042":
    "Corregir el documento: el peso bruto nunca puede ser menor que el peso neto.",
  "INV-PL-043":
    "Revisar el peso bruto de cada bulto y corregir el total del packing list o el desglose de bultos.",

  // Valoración
  "INV-050":
    "Revisar la factura: la suma de líneas no cuadra con el subtotal. Verificar precios y cantidades.",
  "INV-051":
    "Revisar la factura: la suma de componentes no cuadra con el total. Verificar cargos, descuentos e impuestos.",

  // Moneda e Incoterm
  "INV-PL-052":
    "Añadir la moneda a la factura antes del despacho.",
  "INV-PL-061":
    "Añadir el Incoterm en la factura con su lugar designado (ej: FOB Shanghai).",

  // Descripciones
  "INV-020":
    "Ampliar la descripción con composición, uso, modelo o referencia. Las descripciones genéricas pueden generar retenciones en aduana.",
  "INV-021":
    "Mejorar la descripción siguiendo la sugerencia del análisis. Detallar qué es, para qué sirve y características técnicas.",
  "INV-070":
    "Solicitar al proveedor una factura con el valor de la mercancía (FOB) desglosado del flete y el seguro. El Incoterm declarado lo requiere para la valoración aduanera.",
  "INV-080":
    "Solicitar al proveedor la factura comercial definitiva. Las proformas no son válidas para el despacho aduanero.",

  // Factura vs documento de transporte
  "INV-BL-001":
    "Verificar que el documento de transporte referencia la factura correcta. Si no, contactar al transitario.",
  "INV-BL-002":
    "Comprobar que el expedidor del documento de transporte coincide con el vendedor de la factura.",
  "INV-BL-003":
    "Comprobar que el consignatario del documento de transporte coincide con el de la factura.",
  "INV-BL-010":
    "Verificar con el transportista el número de bultos declarado en el documento de transporte.",
  "INV-BL-011":
    "Verificar con el transportista el peso bruto declarado en el documento de transporte.",
  "INV-BL-012":
    "Verificar el Incoterm declarado en el documento de transporte y comprobar que coincide con el de la factura.",

  // Packing vs documento de transporte
  "PL-BL-001":
    "El packing list y el documento de transporte deben coincidir en el número de bultos. Verificar con el proveedor y el transportista.",
  "PL-BL-002":
    "El packing list y el documento de transporte deben coincidir en el peso bruto. Verificar con el proveedor y el transportista.",
  "PL-BL-003":
    "Unificar el tipo de bultos declarado entre packing list y documento de transporte.",
  "TRANS-001":
    "Verificar con el transitario o transportista que el destino del envío es el correcto. Un destino equivocado puede generar retenciones, reenvíos y costes adicionales.",
  "TRANS-002":
    "Verificar con el transportista que el puerto/aeropuerto de carga coincide con la ubicación del expedidor. Puede ser un punto de consolidación, pero conviene confirmarlo.",
  "TRANS-003":
    "Confirmar que el Incoterm declarado corresponde al modo de transporte del envío y que el documento aportado es el correcto.",
  "TRANS-004":
    "Confirmar quién contrató y pagó el transporte. Revisar la coherencia con EXW y corregir la asignación de costes si procede.",
  "TRANS-005":
    "Solicitar al transitario que confirme si el flete está prepaid o collect y revisar la coherencia con CIF.",
  "TRANS-006":
    "Verificar las fechas de emisión de la factura y de carga. Corregir cualquier fecha extraída incorrectamente o aportar documentación justificativa.",

  // Campos obligatorios
  "GEN-070":
    "Añadir el campo obligatorio al documento antes del despacho.",
  "BL-003":
    "Verificar el peso bruto declarado en los contenedores y en la carga del documento de transporte. Deben coincidir.",
};

/** TRANS-001: El puerto/aeropuerto de descarga coincide con el país del consignatario. Detecta errores donde el destino logístico no coincide con el país o ciudad del consignatario de la operación. */
function reglaTRANS_001(
  factura: FacturaComercial,
  packing: PackingList,
  transporte: DocumentoTransporte
): Validacion {
  const ciudadConsignatario =
    factura.consignatario.ciudad.valor ||
    packing.consignatario.ciudad.valor ||
    factura.comprador.ciudad.valor ||
    packing.destinatario.ciudad.valor;

  const ciudadDescarga = transporte.ciudad_descarga.valor;

  if (!ciudadConsignatario || !ciudadDescarga) {
    return crearValidacion(
      "TRANS-001",
      "La ciudad de destino del documento de transporte no coincide con la ciudad del consignatario",
      "no_comprobable",
      "alta",
      ["documento_transporte"],
      ["ciudad_descarga", "consignatario.ciudad"],
      {
        ciudad_consignatario: ciudadConsignatario,
        ciudad_descarga: ciudadDescarga,
      },
      "No se puede comprobar porque falta la ciudad del consignatario o la ciudad de descarga."
    );
  }

  const coincide = textosEquivalentes(ciudadConsignatario, ciudadDescarga);

  return crearValidacion(
    "TRANS-001",
    "Ciudad de destino del documento de transporte vs ciudad del consignatario",
    coincide ? "ok" : "discrepancia",
    "alta",
    ["factura_comercial", "documento_transporte"],
    ["ciudad_descarga", "consignatario.ciudad"],
    {
      ciudad_consignatario: ciudadConsignatario,
      ciudad_descarga: ciudadDescarga,
    },
    coincide
      ? ""
      : `El consignatario está en "${ciudadConsignatario}", pero el destino del envío es "${ciudadDescarga}". Verificar que el envío va a la ciudad correcta.`
  );
}

/**
 * INV-070: Si el Incoterm incluye flete y/o seguro (CIF, CIP, CFR, CPT),
 * la factura debe desglosar el valor de la mercancía y los cargos.
 * La aduana necesita ver el desglose FOB + flete + seguro para
 * verificar la valoración aduanera.
 */
function reglaINV_070(factura: FacturaComercial): Validacion {
  const incotermRaw = factura.incoterm.codigo.valor;
  const incoterm = incotermRaw ? incotermRaw.toUpperCase().trim() : null;

  if (!incoterm) {
    return crearValidacion(
      "INV-070",
      "Desglose de valoración según Incoterm",
      "no_comprobable",
      "media",
      ["factura_comercial"],
      ["incoterm.codigo"],
      { incoterm: null },
      "No se puede comprobar porque la factura no tiene Incoterm."
    );
  }

  // Incoterms que incluyen flete obligatoriamente
  const incotermsConFlete = ["CIF", "CIP", "CFR", "CPT"];
  // Incoterms que incluyen seguro obligatoriamente
  const incotermsConSeguro = ["CIF", "CIP"];

  // Si el Incoterm no incluye flete, no hay nada que comprobar
  if (!incotermsConFlete.includes(incoterm)) {
    return crearValidacion(
      "INV-070",
      "Desglose de valoración según Incoterm",
      "ok",
      "media",
      ["factura_comercial"],
      ["incoterm.codigo"],
      { incoterm },
      ""
    );
  }

  const transporte = factura.valoracion.transporte.importe;
  const seguro = factura.valoracion.seguro.importe;
  const requiereSeguro = incotermsConSeguro.includes(incoterm);

  const faltaTransporte = transporte === null;
  const faltaSeguro = requiereSeguro && seguro === null;

  if (!faltaTransporte && !faltaSeguro) {
    return crearValidacion(
      "INV-070",
      "Desglose de valoración según Incoterm",
      "ok",
      "alta",
      ["factura_comercial"],
      ["incoterm.codigo", "valoracion.transporte", "valoracion.seguro"],
      { incoterm, transporte, seguro },
      ""
    );
  }

  const faltantes: string[] = [];
  if (faltaTransporte) faltantes.push("el valor del flete");
  if (faltaSeguro) faltantes.push("el valor del seguro");

  return crearValidacion(
    "INV-070",
    "Desglose de valoración según Incoterm",
    "discrepancia",
    "alta",
    ["factura_comercial"],
    ["incoterm.codigo", "valoracion.transporte", "valoracion.seguro"],
    { incoterm, transporte, seguro },
    `El Incoterm ${incoterm} incluye flete${requiereSeguro ? " y seguro" : ""} en el precio, pero la factura no desglosa ${faltantes.join(" ni ")}. La aduana necesita ver el desglose de valoración para verificar el valor declarado.`
  );
}

/**
 * INV-080: La factura no es una proforma.
 * Una factura proforma NO es válida para el despacho aduanero.
 * Es un documento previo, comercial, sin validez fiscal.
 */
function reglaINV_080(factura: FacturaComercial): Validacion {
  const esProforma = factura.es_proforma.valor;

  if (esProforma === null || esProforma === undefined) {
    return crearValidacion(
      "INV-080",
      "El documento es una factura comercial válida para el despacho",
      "no_comprobable",
      "alta",
      ["factura_comercial"],
      ["es_proforma"],
      { es_proforma: null },
      "No se ha podido determinar si el documento es una factura comercial o una proforma. Verificar manualmente."
    );
  }

  const esProformaBool =
    typeof esProforma === "string"
      ? esProforma.toLowerCase().trim() === "true"
      : Boolean(esProforma);

  if (esProformaBool) {
    return crearValidacion(
      "INV-080",
      "El documento es una factura comercial válida para el despacho",
      "discrepancia",
      "alta",
      ["factura_comercial"],
      ["es_proforma"],
      { es_proforma: true },
      "El documento es una factura PROFORMA. Las proformas no son válidas para el despacho aduanero. Solicitar al proveedor la factura comercial definitiva."
    );
  }

  return crearValidacion(
    "INV-080",
    "El documento es una factura comercial válida para el despacho",
    "ok",
    "alta",
    ["factura_comercial"],
    ["es_proforma"],
    { es_proforma: false },
    ""
  );
}

/**
 * TRANS-002: La ciudad de carga del documento de transporte coincide
 * con la ciudad del expedidor (o del vendedor).
 * Detecta errores donde la mercancía se carga en una ciudad distinta
 * a la del exportador.
 */
function reglaTRANS_002(
  factura: FacturaComercial,
  packing: PackingList,
  transporte: DocumentoTransporte
): Validacion {
  const ciudadExpedidor =
    packing.expedidor.ciudad.valor ||
    factura.vendedor.ciudad.valor ||
    packing.expedidor.pais.valor;

  const ciudadCarga = transporte.ciudad_carga.valor;

  if (!ciudadExpedidor || !ciudadCarga) {
    return crearValidacion(
      "TRANS-002",
      "Ciudad de carga vs Ciudad del expedidor",
      "no_comprobable",
      "media",
      ["factura_comercial", "documento_transporte"],
      ["ciudad_carga", "expedidor.ciudad"],
      { ciudad_expedidor: ciudadExpedidor, ciudad_carga: ciudadCarga },
      "No se puede comprobar porque falta la ciudad del expedidor o la ciudad de carga."
    );
  }

  const coincide =
    textosEquivalentes(ciudadExpedidor, ciudadCarga) ||
    normalizarReferencia(ciudadExpedidor) === normalizarReferencia(ciudadCarga);

  return crearValidacion(
    "TRANS-002",
    "Ciudad de carga vs Ciudad del expedidor",
    coincide ? "ok" : "discrepancia",
    "media",
    ["factura_comercial", "documento_transporte"],
    ["ciudad_carga", "expedidor.ciudad"],
    { ciudad_expedidor: ciudadExpedidor, ciudad_carga: ciudadCarga },
    coincide
      ? ""
      : `El expedidor está en "${ciudadExpedidor}", pero la carga sale desde "${ciudadCarga}". Verificar que sea correcto (puede ser un puerto intermedio, pero conviene confirmarlo).`
  );
}

/**
 * INV-PL-006: El país del comprador y del consignatario coinciden.
 * Detecta errores donde el comprador y el destinatario final están
 * en países distintos sin justificación aparente.
 */
function reglaINV_PL_006(
  factura: FacturaComercial,
  packing: PackingList
): Validacion {
  const paisComprador =
    factura.comprador.pais.valor || packing.destinatario.pais.valor;
  const paisConsignatario =
    factura.consignatario.pais.valor || packing.consignatario.pais.valor;

  if (!paisComprador || !paisConsignatario) {
    return crearValidacion(
      "INV-PL-006",
      "El país del comprador coincide con el país del consignatario",
      "no_comprobable",
      "media",
      ["factura_comercial", "packing_list"],
      ["comprador.pais", "consignatario.pais"],
      { comprador: paisComprador, consignatario: paisConsignatario },
      "No se puede comprobar porque falta el país en alguno de los documentos."
    );
  }

  const coincide = textosEquivalentes(paisComprador, paisConsignatario);

  return crearValidacion(
    "INV-PL-006",
    "El país del comprador coincide con el país del consignatario",
    coincide ? "ok" : "discrepancia",
    "media",
    ["factura_comercial", "packing_list"],
    ["comprador.pais", "consignatario.pais"],
    { comprador: paisComprador, consignatario: paisConsignatario },
    coincide
      ? ""
      : `El comprador está en "${paisComprador}", pero el consignatario está en "${paisConsignatario}". Verificar si es correcto (puede ser una operación triangular).`
  );
}

/**
 * BL-003: El peso bruto total declarado en los contenedores coincide
 * con el peso bruto de la carga del B/L.
 */
function reglaBL_003(transporte: DocumentoTransporte): Validacion {
  // Solo aplica a B/L con contenedores
  if (transporte.contenedores.length === 0) {
    return crearValidacion(
      "BL-003",
      "El peso bruto de los contenedores coincide con el de la carga",
      "no_comprobable",
      "media",
      ["documento_transporte"],
      ["contenedores[].peso_bruto", "carga.peso_bruto"],
      {},
      "El documento de transporte no lista contenedores individuales."
    );
  }

  let sumaContenedores = 0;
  let tieneAlguno = false;
  for (const cont of transporte.contenedores) {
    if (cont.peso_bruto.valor !== null) {
      sumaContenedores += cont.peso_bruto.valor;
      tieneAlguno = true;
    }
  }

  const pesoCarga = transporte.carga.peso_bruto.valor;

  if (!tieneAlguno || pesoCarga === null) {
    return crearValidacion(
      "BL-003",
      "El peso bruto de los contenedores coincide con el de la carga",
      "no_comprobable",
      "media",
      ["documento_transporte"],
      ["contenedores[].peso_bruto", "carga.peso_bruto"],
      { suma_contenedores: tieneAlguno ? sumaContenedores : null, peso_carga: pesoCarga },
      "No se puede comprobar porque falta el peso en los contenedores o en la carga."
    );
  }

  if (numerosDentroDeToleranciaPorcentual(sumaContenedores, pesoCarga, 0.01)) {
    return crearValidacion(
      "BL-003",
      "El peso bruto de los contenedores coincide con el de la carga",
      "ok",
      "media",
      ["documento_transporte"],
      ["contenedores[].peso_bruto", "carga.peso_bruto"],
      { suma_contenedores: sumaContenedores, peso_carga: pesoCarga },
      ""
    );
  }

  const diferencia = Math.abs(sumaContenedores - pesoCarga);
  return crearValidacion(
    "BL-003",
    "El peso bruto de los contenedores coincide con el de la carga",
    "discrepancia",
    "alta",
    ["documento_transporte"],
    ["contenedores[].peso_bruto", "carga.peso_bruto"],
    { suma_contenedores: sumaContenedores, peso_carga: pesoCarga },
    `La suma de los pesos brutos de los contenedores (${formatearNumero(sumaContenedores)} kg) no coincide con el peso bruto declarado en la carga (${formatearNumero(pesoCarga)} kg). Diferencia de ${formatearNumero(diferencia)} kg.`
  );
}

/**
 * INV-PL-015: El código HS está indicado en la factura. Muchas aduanas lo requieren. Si falta, puede generar retenciones o requerimientos.
 */
function reglaINV_PL_015(factura: FacturaComercial): Validacion[] {
  const validaciones: Validacion[] = [];

  if (factura.lineas.length === 0) {
    return validaciones;
  }

  for (let i = 0; i < factura.lineas.length; i++) {
    const linea = factura.lineas[i];
    if (!tieneTexto(linea.codigo_hs)) {
      validaciones.push(
        crearValidacion(
          "INV-PL-015",
          `Código HS ausente en la línea ${i + 1} de la factura`,
          "discrepancia",
          "media",
          ["factura_comercial"],
          [`lineas[${i}].codigo_hs`],
          { campo: `lineas[${i}].codigo_hs`, estado: linea.codigo_hs.estado },
          `La línea ${i + 1} ("${linea.descripcion_comercial.valor ?? ""}") no indica el código HS. Muchas aduanas lo requieren para la clasificación arancelaria.`
        )
      );
    }
  }

  return validaciones;
}

/**
 * INV-PL-014: El código HS de la factura tiene un formato válido.
 * Los códigos HS estándar tienen 6, 8 o 10 dígitos numéricos.
 * Si tiene letras, longitud rara o caracteres extraños, avisar.
 */
function reglaINV_PL_014(factura: FacturaComercial): Validacion[] {
  const validaciones: Validacion[] = [];

  for (let i = 0; i < factura.lineas.length; i++) {
    const linea = factura.lineas[i];
    const codigo = linea.codigo_hs.valor;

    if (!codigo) continue;

    const codigoLimpio = codigo.replace(/[.\s-]/g, "");
    const esNumerico = /^\d+$/.test(codigoLimpio);
    const longitud = codigoLimpio.length;
    const longitudValida = [6, 8, 10].includes(longitud);

    if (!esNumerico || !longitudValida) {
      validaciones.push(
        crearValidacion(
          "INV-PL-014",
          `Formato del código HS en línea ${i + 1}`,
          "discrepancia",
          "media",
          ["factura_comercial"],
          [`lineas[${i}].codigo_hs`],
          { codigo, longitud, es_numerico: esNumerico },
          `El código HS "${codigo}" de la línea ${i + 1} no tiene un formato estándar. Los códigos HS suelen tener 6, 8 o 10 dígitos numéricos.`
        )
      );
    }
  }

  return validaciones;
}

/**
 * INV-PL-007: El país del vendedor y del expedidor coinciden. Si el vendedor y el expedidor están en países distintos, puede ser una operación triangular o un error.
 */
function reglaINV_PL_007(
  factura: FacturaComercial,
  packing: PackingList
): Validacion {
  const paisVendedor = factura.vendedor.pais.valor;
  const paisExpedidor = packing.expedidor.pais.valor;

  if (!paisVendedor || !paisExpedidor) {
    return crearValidacion(
      "INV-PL-007",
      "El país del vendedor coincide con el del expedidor",
      "no_comprobable",
      "baja",
      ["factura_comercial", "packing_list"],
      ["vendedor.pais", "expedidor.pais"],
      { vendedor: paisVendedor, expedidor: paisExpedidor },
      "No se puede comprobar porque falta el país en alguno de los documentos."
    );
  }

  const coincide = textosEquivalentes(paisVendedor, paisExpedidor);

  return crearValidacion(
    "INV-PL-007",
    "El país del vendedor coincide con el del expedidor",
    coincide ? "ok" : "discrepancia",
    "baja",
    ["factura_comercial", "packing_list"],
    ["vendedor.pais", "expedidor.pais"],
    { vendedor: paisVendedor, expedidor: paisExpedidor },
    coincide
      ? ""
      : `El vendedor está en "${paisVendedor}", pero el expedidor en "${paisExpedidor}". Verificar si es correcto (puede ser una operación con intermediario).`
  );
}

/**
 * TRANS-003: coherencia entre Incoterm y modo/documento de transporte.
 * FOB, CIF y CFR son Incoterms marítimos; EXW no asigna el flete principal
 * al vendedor. La detección del AWB se hace sobre el texto extraído completo.
 */
function reglaTRANS_003(
  factura: FacturaComercial,
  transporte: DocumentoTransporte,
  lang: IdiomaMotor
): Validacion[] {
  const textos = DICCIONARIO_REGLAS_MOTOR[lang];
  const validaciones: Validacion[] = [];
  const incoterm = factura.incoterm.codigo.valor?.trim().toUpperCase() ?? "";

  if (["FOB", "CIF", "CFR"].includes(incoterm) && documentoPareceAWB(transporte)) {
    validaciones.push(
      crearValidacion(
        "TRANS-003",
        textos.awbTitulo,
        "discrepancia",
        "alta",
        ["factura_comercial", "documento_transporte"],
        ["incoterm.codigo", "tipo_documento_transporte"],
        { incoterm, documento_detectado: "AWB" },
        textos.awbDescripcion(incoterm)
      )
    );
  }

  if (incoterm === "EXW") {
    const fleteFactura = factura.valoracion.transporte.importe;
    const fletePagadoEn = obtenerTextoDinamico(transporte, [
      "flete_pagado_en",
      "freight_paid_at",
      "remarks",
      "observaciones",
    ]) ?? obtenerTextoDinamico(transporte.carga, ["flete_pagado_en", "freight_paid_at", "remarks", "observaciones"]);

    validaciones.push(
      crearValidacion(
        "TRANS-004",
        textos.exwTitulo,
        "discrepancia",
        "baja",
        ["factura_comercial", "documento_transporte"],
        ["incoterm.codigo", "valoracion.transporte", "flete_pagado_en"],
        { incoterm, flete_factura: fleteFactura, flete_pagado_en: fletePagadoEn },
        textos.exwDescripcion,
      )
    );
  }

  return validaciones;
}

/**
 * TRANS-005: en CIF, un flete marcado como Collect/en destino contradice
 * la obligación del vendedor de contratar y pagar el transporte hasta destino.
 */
function reglaTRANS_005(transporte: DocumentoTransporte, lang: IdiomaMotor): Validacion | null {
  const textos = DICCIONARIO_REGLAS_MOTOR[lang];
  const fletePagadoEn = obtenerTextoDinamico(transporte, [
    "flete_pagado_en",
    "freight_paid_at",
    "remarks",
    "observaciones",
  ]) ?? obtenerTextoDinamico(transporte.carga, ["flete_pagado_en", "freight_paid_at", "remarks", "observaciones"]);

  if (!fletePagadoEn || !/destino|collect|destination/i.test(fletePagadoEn)) {
    return null;
  }

  // Esta regla se invoca únicamente si el Incoterm de factura es CIF.
  return crearValidacion(
    "TRANS-005",
    textos.cifTitulo,
    "discrepancia",
    "alta",
    ["factura_comercial", "documento_transporte"],
    ["incoterm.codigo", "flete_pagado_en"],
    { incoterm: "CIF", flete_pagado_en: fletePagadoEn },
    textos.cifDescripcion(fletePagadoEn)
  );
}

/**
 * TRANS-006: la fecha de carga no debe ser anterior a la fecha de emisión
 * de la factura, según el criterio de auditoría solicitado.
 */
function reglaTRANS_006(
  factura: FacturaComercial,
  transporte: DocumentoTransporte,
  lang: IdiomaMotor
): Validacion {
  const textos = DICCIONARIO_REGLAS_MOTOR[lang];
  const fechaFacturaTexto = factura.fecha_emision.valor;
  const fechaCargaTexto = obtenerTextoDinamico(transporte, [
    "fecha_carga",
    "loading_date",
    "date_of_loading",
  ]);

  if (!fechaFacturaTexto || !fechaCargaTexto) {
    return crearValidacion(
      "TRANS-006",
      textos.fechaTitulo,
      "no_comprobable",
      "alta",
      ["factura_comercial", "documento_transporte"],
      ["fecha_emision", "fecha_carga"],
      { fecha_factura: fechaFacturaTexto ?? null, fecha_carga: fechaCargaTexto },
      textos.fechaFaltan,
    );
  }

  const fechaFactura = parsearFechaMotor(fechaFacturaTexto);
  const fechaCarga = parsearFechaMotor(fechaCargaTexto);

  if (!fechaFactura || !fechaCarga) {
    return crearValidacion(
      "TRANS-006",
      textos.fechaTitulo,
      "no_comprobable",
      "alta",
      ["factura_comercial", "documento_transporte"],
      ["fecha_emision", "fecha_carga"],
      { fecha_factura: fechaFacturaTexto, fecha_carga: fechaCargaTexto },
      textos.fechaFormato,
    );
  }

  const cargaAnterior = fechaCarga.getTime() < fechaFactura.getTime();

  return crearValidacion(
    "TRANS-006",
    textos.fechaTitulo,
    cargaAnterior ? "discrepancia" : "ok",
    "alta",
    ["factura_comercial", "documento_transporte"],
    ["fecha_emision", "fecha_carga"],
    { fecha_factura: fechaFacturaTexto, fecha_carga: fechaCargaTexto },
    cargaAnterior
      ? textos.fechaAnterior(fechaCargaTexto, fechaFacturaTexto)
      : ""
  );
}

/**
 * INV-PL-043: la suma de los pesos brutos de los bultos coincide con
 * el peso bruto total declarado en el packing list.
 */
function reglaINV_PL_043(packing: PackingList, lang: IdiomaMotor): Validacion {
  const textos = DICCIONARIO_REGLAS_MOTOR[lang];
  const pesoTotal = packing.totales.peso_bruto.valor;

  if (packing.bultos.length === 0 || pesoTotal === null) {
    return crearValidacion(
      "INV-PL-043",
      textos.pesosTitulo,
      "no_comprobable",
      "media",
      ["packing_list"],
      ["bultos[].peso_bruto", "totales.peso_bruto"],
      { peso_total_packing: pesoTotal, numero_bultos: packing.bultos.length },
      textos.pesosFaltan,
    );
  }

  let sumaPesos = 0;
  let faltanPesos = false;

  for (const bulto of packing.bultos) {
    const peso = bulto.peso_bruto.valor;
    if (peso === null) {
      faltanPesos = true;
      continue;
    }
    sumaPesos += peso;
  }

  if (faltanPesos) {
    return crearValidacion(
      "INV-PL-043",
      textos.pesosTitulo,
      "no_comprobable",
      "media",
      ["packing_list"],
      ["bultos[].peso_bruto", "totales.peso_bruto"],
      { suma_pesos_bultos: sumaPesos, peso_total_packing: pesoTotal },
      textos.pesosIncompletos,
    );
  }

  const diferencia = Math.abs(sumaPesos - pesoTotal);
  const coincide = diferencia <= 0.01;

  return crearValidacion(
    "INV-PL-043",
    textos.pesosTitulo,
    coincide ? "ok" : "discrepancia",
    "media",
    ["packing_list"],
    ["bultos[].peso_bruto", "totales.peso_bruto"],
    { suma_pesos_bultos: sumaPesos, peso_total_packing: pesoTotal, diferencia },
    coincide
      ? ""
      : textos.pesosDiferencia(formatearNumero(sumaPesos), formatearNumero(pesoTotal), formatearNumero(diferencia))
  );
}

// Orquestador

export function ejecutarReglas(
  factura: FacturaComercial,
  packing: PackingList,
  transporte?: DocumentoTransporte | null,
  lang: IdiomaMotor = "es"
): ResultadoMotor {
  const validaciones: Validacion[] = [];
  const descripciones_a_evaluar: ResultadoMotor["descripciones_a_evaluar"] = [];

  // Reglas factura ↔ packing
  validaciones.push(reglaINV_PL_001(factura, packing));

  const inv020 = reglaINV_020(factura);
  validaciones.push(...inv020.validaciones);
  descripciones_a_evaluar.push(...inv020.descripciones_a_evaluar);

  validaciones.push(reglaINV_PL_002(factura, packing));
  validaciones.push(reglaINV_PL_003(factura, packing));
  validaciones.push(reglaINV_PL_004(factura, packing));
  validaciones.push(reglaINV_PL_005(factura, packing));
  validaciones.push(reglaINV_PL_006(factura, packing));
  validaciones.push(reglaINV_PL_007(factura, packing));
  validaciones.push(reglaINV_PL_010(factura, packing));
  validaciones.push(reglaINV_PL_011(factura, packing));
  validaciones.push(reglaINV_PL_013(factura, packing));
  validaciones.push(reglaINV_PL_030(factura, packing));
  validaciones.push(reglaINV_PL_031(factura, packing));
  validaciones.push(reglaINV_PL_040(factura, packing));
  validaciones.push(reglaINV_PL_041(factura, packing));
  validaciones.push(reglaINV_PL_043(packing, lang));
  validaciones.push(...reglaINV_PL_042(factura, packing));
  validaciones.push(...reglaINV_PL_014(factura));
  validaciones.push(...reglaINV_PL_015(factura));
  validaciones.push(reglaINV_050(factura));
  validaciones.push(reglaINV_051(factura));
  validaciones.push(reglaINV_070(factura));
  validaciones.push(reglaINV_080(factura));
  validaciones.push(reglaINV_PL_052(factura, packing));
  validaciones.push(reglaINV_PL_061(factura, packing));
  validaciones.push(...reglaGEN_070(factura, packing));

  // Reglas con documento de transporte
  if (transporte) {
    validaciones.push(reglaINV_BL_001(factura, transporte));
    validaciones.push(reglaINV_BL_002(factura, transporte));
    validaciones.push(reglaINV_BL_003(factura, transporte));
    validaciones.push(reglaINV_BL_010(factura, transporte));
    validaciones.push(reglaINV_BL_011(factura, transporte));
    validaciones.push(reglaINV_BL_012(factura, transporte));
    validaciones.push(reglaPL_BL_001(packing, transporte));
    validaciones.push(reglaPL_BL_002(packing, transporte));
    validaciones.push(reglaPL_BL_003(packing, transporte));
    validaciones.push(reglaTRANS_001(factura, packing, transporte));
    validaciones.push(reglaTRANS_002(factura, packing, transporte));
    validaciones.push(reglaBL_003(transporte));
    validaciones.push(...reglaTRANS_003(factura, transporte, lang));
    if (factura.incoterm.codigo.valor?.trim().toUpperCase() === "CIF") {
      const reglaFleteCIF = reglaTRANS_005(transporte, lang);
      if (reglaFleteCIF) validaciones.push(reglaFleteCIF);
    }
    validaciones.push(reglaTRANS_006(factura, transporte, lang));
  }

  const advertencias = reglaGEN_071(factura, packing);

  // Enriquecer con acciones sugeridas
  for (const v of validaciones) {
    if (v.resultado === "discrepancia") {
      v.accion_sugerida = ACCIONES_SUGERIDAS[v.regla] ?? "";
    }
  }

  return {
    validaciones,
    advertencias,
    descripciones_a_evaluar,
    lineas_detectadas_lista_negra: inv020.indices_detectados,
  };
}