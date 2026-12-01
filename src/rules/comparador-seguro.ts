import type { DocumentoSeguroTransporte } from "@/types/seguro-transporte";
import type { FacturaComercial } from "@/types/documentos";
import type { Lang } from "@/lib/language";
import { normalizarImporteACentimos } from "./comparador-logistico";

export type HallazgoSeguro = {
  id: string;
  estado: "correcto" | "error_critico" | "advertencia" | "pendiente";
  titulo: string;
  descripcion: string;
};

// Diccionario de traducciones para los hallazgos
const TEXTOS = {
  es: {
    moneda_ok: "Moneda coincidente",
    moneda_ok_desc: (m: string) => `Ambos documentos están en ${m}.`,
    moneda_err: "Discrepancia de moneda",
    moneda_err_desc: (s: string, f: string) => `El seguro está en ${s} pero la factura en ${f}.`,
    incoterm_falta_factura: "Incoterm ausente en la factura",
    incoterm_falta_factura_desc: "No se ha podido detectar el Incoterm en la factura comercial. Esto impide validar si la cobertura del seguro es la correcta y calcular la base del 110%.",
    incoterm_falta_seguro: "Incoterm no indicado en el seguro",
    incoterm_falta_seguro_desc: (f: string) => `La factura indica ${f}, pero el certificado de seguro no especifica el Incoterm.`,
    incoterm_ok: "Incoterm coincidente",
    incoterm_ok_desc: (i: string) => `El Incoterm de la operación es ${i}.`,
    incoterm_diff: "Incoterm diferente",
    incoterm_diff_desc: (s: string, f: string) => `El seguro indica ${s} pero la factura indica ${f}.`,
    valor_insuficiente: "Valor asegurado insuficiente (Regla 110%)",
    valor_insuficiente_desc: (v: string, min: string, inc: string) => `El valor asegurado (${v}€) es inferior al mínimo recomendado del 110% sobre el total de la factura (${min}€) para Incoterm ${inc}.`,
    valor_ok: "Valor asegurado suficiente",
    valor_ok_desc: (v: string) => `El valor asegurado (${v}€) cubre el mínimo del 110% requerido.`,
    valor_pendiente: "Verificación de valor asegurado",
    valor_pendiente_desc: (inc: string, v: string) => `El Incoterm es ${inc || "desconocido"}. Revisa manualmente si el valor asegurado (${v}€) cubre la operación.`,
    clausula_falta: "Cláusula de cobertura no identificada",
    clausula_falta_desc: "Es un transporte marítimo pero no se ha podido identificar la Cláusula A, B o C de las Institute Cargo Clauses.",
    clausula_ok: (c: string) => `Cobertura Cláusula ${c}`,
    clausula_ok_desc: "Se ha identificado la cláusula de cobertura en el certificado.",
  },
  en: {
    moneda_ok: "Currency match",
    moneda_ok_desc: (m: string) => `Both documents are in ${m}.`,
    moneda_err: "Currency discrepancy",
    moneda_err_desc: (s: string, f: string) => `The insurance is in ${s} but the invoice is in ${f}.`,
    incoterm_falta_factura: "Missing Incoterm in invoice",
    incoterm_falta_factura_desc: "Could not detect the Incoterm in the commercial invoice. This prevents validating if the insurance coverage is correct and calculating the 110% base.",
    incoterm_falta_seguro: "Incoterm not indicated in insurance",
    incoterm_falta_seguro_desc: (f: string) => `The invoice indicates ${f}, but the insurance certificate does not specify the Incoterm.`,
    incoterm_ok: "Matching Incoterm",
    incoterm_ok_desc: (i: string) => `The operation's Incoterm is ${i}.`,
    incoterm_diff: "Different Incoterm",
    incoterm_diff_desc: (s: string, f: string) => `The insurance indicates ${s} but the invoice indicates ${f}.`,
    valor_insuficiente: "Insufficient insured value (110% Rule)",
    valor_insuficiente_desc: (v: string, min: string, inc: string) => `The insured value (${v}€) is lower than the recommended minimum of 110% of the invoice total (${min}€) for Incoterm ${inc}.`,
    valor_ok: "Sufficient insured value",
    valor_ok_desc: (v: string) => `The insured value (${v}€) covers the required minimum of 110%.`,
    valor_pendiente: "Insured value verification",
    valor_pendiente_desc: (inc: string, v: string) => `The Incoterm is ${inc || "unknown"}. Manually check if the insured value (${v}€) covers the operation.`,
    clausula_falta: "Coverage clause not identified",
    clausula_falta_desc: "It's a sea transport but Clause A, B, or C of the Institute Cargo Clauses could not be identified.",
    clausula_ok: (c: string) => `Clause ${c} coverage`,
    clausula_ok_desc: "The coverage clause has been identified in the certificate.",
  }
};

export function compararSeguroConFactura(
  seguro: DocumentoSeguroTransporte,
  factura: FacturaComercial,
  lang: Lang = "es"
): HallazgoSeguro[] {
  const hallazgos: HallazgoSeguro[] = [];
  const t = TEXTOS[lang];

  // 1. Moneda
  const monedaSeguro = seguro.moneda.valor;
  const monedaFactura = (factura as any).moneda?.valor || (factura as any).moneda;
  
  if (monedaSeguro && monedaFactura) {
    if (monedaSeguro === monedaFactura) {
      hallazgos.push({ id: "moneda", estado: "correcto", titulo: t.moneda_ok, descripcion: t.moneda_ok_desc(monedaSeguro) });
    } else {
      hallazgos.push({ id: "moneda", estado: "error_critico", titulo: t.moneda_err, descripcion: t.moneda_err_desc(monedaSeguro, monedaFactura) });
    }
  }

  // 2. Incoterm (LECTURA BLINDADA)
  const incotermSeguro = seguro.incoterm?.valor;
  const rawIncoterm = (factura as any).incoterm;
  const incotermFactura = rawIncoterm?.codigo?.valor || (typeof rawIncoterm === "string" ? rawIncoterm : null);

  if (!incotermFactura) {
    hallazgos.push({ id: "incoterm_factura_ausente", estado: "advertencia", titulo: t.incoterm_falta_factura, descripcion: t.incoterm_falta_factura_desc });
  } else if (!incotermSeguro) {
    hallazgos.push({ id: "incoterm_seguro_ausente", estado: "pendiente", titulo: t.incoterm_falta_seguro, descripcion: t.incoterm_falta_seguro_desc(incotermFactura) });
  } else if (incotermSeguro === incotermFactura) {
    hallazgos.push({ id: "incoterm", estado: "correcto", titulo: t.incoterm_ok, descripcion: t.incoterm_ok_desc(incotermSeguro) });
  } else {
    hallazgos.push({ id: "incoterm", estado: "advertencia", titulo: t.incoterm_diff, descripcion: t.incoterm_diff_desc(incotermSeguro, incotermFactura) });
  }

  // 3. Valor Asegurado
  const valorAseguradoNorm = normalizarImporteACentimos(seguro.valor_asegurado.valor);
  const totalFacturaNorm = normalizarImporteACentimos((factura as any).valoracion?.total_facturado?.importe?.toString() || (factura as any).total?.valor);

  if (valorAseguradoNorm.centimos !== null && totalFacturaNorm.centimos !== null) {
    const valorAsegurado = Number(valorAseguradoNorm.centimos) / 100;
    const totalFactura = Number(totalFacturaNorm.centimos) / 100;

    if (incotermFactura === "CIF" || incotermFactura === "CIP") {
      const minimoRequerido = totalFactura * 1.1;
      if (valorAsegurado < minimoRequerido) {
        hallazgos.push({
          id: "valor_asegurado", estado: "error_critico", titulo: t.valor_insuficiente,
          descripcion: t.valor_insuficiente_desc(valorAsegurado.toString(), minimoRequerido.toFixed(2), incotermFactura)
        });
      } else {
        hallazgos.push({ id: "valor_asegurado", estado: "correcto", titulo: t.valor_ok, descripcion: t.valor_ok_desc(valorAsegurado.toString()) });
      }
    } else {
      hallazgos.push({ id: "valor_asegurado", estado: "pendiente", titulo: t.valor_pendiente, descripcion: t.valor_pendiente_desc(incotermFactura || "", valorAsegurado.toString()) });
    }
  }

  // 4. Cláusula
  if (seguro.tipo_transporte.valor === "maritimo") {
    if (seguro.clausula.valor === "no_identificada") {
      hallazgos.push({ id: "clausula", estado: "advertencia", titulo: t.clausula_falta, descripcion: t.clausula_falta_desc });
    } else {
      hallazgos.push({ id: "clausula", estado: "correcto", titulo: t.clausula_ok(seguro.clausula.valor || ""), descripcion: t.clausula_ok_desc });
    }
  }

  return hallazgos;
}