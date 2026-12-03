import type { CampoLogistico } from "@/types/auditoria-logistica";

export interface ParteCertificadoOrigen {
  nombre: CampoLogistico<string>;
  direccion: CampoLogistico<string>;
}

export interface DocumentoCertificadoOrigen {
  tipo_certificado: CampoLogistico<string>;
  numero_certificado: CampoLogistico<string>;
  fecha_emision: CampoLogistico<string>;

  pais_exportador: CampoLogistico<string>;
  pais_destinatario: CampoLogistico<string>;
  pais_origen_mercancia: CampoLogistico<string>;

  exportador: ParteCertificadoOrigen;
  destinatario: ParteCertificadoOrigen;

  referencia_factura: CampoLogistico<string>;
  descripcion_mercancia: CampoLogistico<string>;

  // Nuevos campos para auditoría del origen preferencial
  criterio_origen: CampoLogistico<string>;
  codigo_hs: CampoLogistico<string>;

  peso_bruto: CampoLogistico<string>;
  peso_neto: CampoLogistico<string>;
  observaciones: CampoLogistico<string>;
}