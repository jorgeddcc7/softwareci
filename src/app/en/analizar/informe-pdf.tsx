"use client";

import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, color: "#0F172A", backgroundColor: "#FFFFFF" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: "#E2E8F0" },
  headerLeft: { flexDirection: "row", alignItems: "center" },
  logo: { width: 24, height: 24, backgroundColor: "#2563EB", borderRadius: 4, alignItems: "center", justifyContent: "center", marginRight: 8 },
  customLogo: { width: 40, height: 40, objectFit: "contain" },
  companyName: { fontSize: 9, fontWeight: 600, color: "#0F172A", marginBottom: 2 },
  logoText: { color: "#FFFFFF", fontSize: 10, fontWeight: 600 },
  headerTitle: { fontSize: 12, fontWeight: 600, color: "#0F172A" },
  headerRight: { fontSize: 8, color: "#64748B" },
  veredicto: { padding: 12, borderRadius: 4, marginBottom: 16, borderLeftWidth: 4 },
  veredictoTitle: { fontSize: 14, fontWeight: 600, marginBottom: 4 },
  veredictoSub: { fontSize: 9, color: "#64748B" },
  seccion: { marginBottom: 14 },
  seccionTitulo: { fontSize: 10, fontWeight: 600, color: "#0F172A", marginBottom: 6, paddingBottom: 4, borderBottomWidth: 1, borderBottomColor: "#F1F5F9" },
  alerta: { marginBottom: 8, paddingLeft: 10, borderLeftWidth: 2 },
  alertaTitulo: { fontSize: 9, fontWeight: 600, color: "#0F172A" },
  alertaCodigo: { fontSize: 7, color: "#94A3B8", marginRight: 4 },
  alertaNota: { fontSize: 8, color: "#475569", marginTop: 2, lineHeight: 1.4 },
  alertaAccion: { fontSize: 7, color: "#2563EB", marginTop: 2, lineHeight: 1.4 },
  footer: { position: "absolute", bottom: 30, left: 40, right: 40, paddingTop: 10, borderTopWidth: 1, borderTopColor: "#E2E8F0", flexDirection: "row", justifyContent: "space-between", fontSize: 7, color: "#94A3B8" },
});

const COLORES: Record<string, { bg: string; border: string; texto: string }> = {
  alta: { bg: "#FEF2F2", border: "#991B1B", texto: "#991B1B" },
  media: { bg: "#FFFBEB", border: "#92400E", texto: "#92400E" },
  baja: { bg: "#F0FDF4", border: "#065F46", texto: "#065F46" },
  no_comprobable: { bg: "#F8FAFC", border: "#475569", texto: "#475569" },
};

interface Validacion {
  regla: string;
  descripcion: string;
  resultado: "ok" | "discrepancia" | "no_comprobable";
  severidad: "alta" | "media" | "baja";
  nota: string;
  accion_sugerida?: string;
}

interface DatosInforme {
  numeroFactura: string;
  numeroPacking: string;
  numeroTransporte: string | null;
  tipoTransporte: string | null;
  ruta: string | null;
  veredicto: "apto" | "revisar" | "no_apto";
  validaciones: Validacion[];
  preparadoPor?: string;
  companyName?: string;
  logoUrl?: string;
}

export function InformeDocumento({ datos }: { datos: DatosInforme }) {
  const altas = datos.validaciones.filter((v) => v.resultado === "discrepancia" && v.severidad === "alta");
  const medias = datos.validaciones.filter((v) => v.resultado === "discrepancia" && v.severidad === "media");
  const bajas = datos.validaciones.filter((v) => v.resultado === "discrepancia" && v.severidad === "baja");
  const noComprobables = datos.validaciones.filter((v) => v.resultado === "no_comprobable");

  const colorVeredicto = datos.veredicto === "no_apto" ? COLORES.alta : datos.veredicto === "revisar" ? COLORES.media : COLORES.baja;

  const textoVeredicto = datos.veredicto === "no_apto" ? "NOT APPROVED - Critical discrepancies found" : datos.veredicto === "revisar" ? "REVIEW - Items to check" : "APPROVED - No discrepancies detected";

  const fecha = new Date().toLocaleDateString("en-US", { day: "2-digit", month: "2-digit", year: "numeric" });

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {datos.logoUrl ? (
              // eslint-disable-next-line jsx-a11y/alt-text
              <Image src={datos.logoUrl} style={styles.customLogo} />
            ) : (
              <View style={styles.logo}><Text style={styles.logoText}>CD</Text></View>
            )}
            <View style={{ marginLeft: 8 }}>
              {datos.companyName && <Text style={styles.companyName}>{datos.companyName}</Text>}
              <Text style={styles.headerTitle}>Document Review Report</Text>
            </View>
          </View>
          <Text style={styles.headerRight}>{fecha}</Text>
        </View>

        <View style={[styles.veredicto, { backgroundColor: colorVeredicto.bg, borderLeftColor: colorVeredicto.border }]}>
          <Text style={[styles.veredictoTitle, { color: colorVeredicto.texto }]}>{textoVeredicto}</Text>
          <Text style={styles.veredictoSub}>
            Invoice: {datos.numeroFactura} | Packing: {datos.numeroPacking}
            {datos.numeroTransporte && ` | ${datos.tipoTransporte}: ${datos.numeroTransporte}`}
          </Text>
          {datos.ruta && <Text style={[styles.veredictoSub, { marginTop: 2 }]}>Route: {datos.ruta}</Text>}
          {datos.preparadoPor && <Text style={[styles.veredictoSub, { marginTop: 4 }]}>Prepared by: {datos.preparadoPor}</Text>}
        </View>

        {altas.length > 0 && (
          <View style={styles.seccion}>
            <Text style={styles.seccionTitulo}>Critical Discrepancies ({altas.length})</Text>
            {altas.map((v, i) => (
              <View key={i} style={[styles.alerta, { borderLeftColor: COLORES.alta.border }]}>
                <Text style={styles.alertaTitulo}>
                  <Text style={styles.alertaCodigo}>[{v.regla}] </Text>
                  {v.descripcion}
                </Text>
                {v.nota && <Text style={styles.alertaNota}>{v.nota}</Text>}
                {v.accion_sugerida && <Text style={styles.alertaAccion}>Action: {v.accion_sugerida}</Text>}
              </View>
            ))}
          </View>
        )}

        {medias.length > 0 && (
          <View style={styles.seccion}>
            <Text style={styles.seccionTitulo}>Medium Discrepancies ({medias.length})</Text>
            {medias.map((v, i) => (
              <View key={i} style={[styles.alerta, { borderLeftColor: COLORES.media.border }]}>
                <Text style={styles.alertaTitulo}>
                  <Text style={styles.alertaCodigo}>[{v.regla}] </Text>
                  {v.descripcion}
                </Text>
                {v.nota && <Text style={styles.alertaNota}>{v.nota}</Text>}
              </View>
            ))}
          </View>
        )}

        {noComprobables.length > 0 && (
          <View style={styles.seccion}>
            <Text style={styles.seccionTitulo}>Uncheckable rules ({noComprobables.length})</Text>
            {noComprobables.map((v, i) => (
              <View key={i} style={[styles.alerta, { borderLeftColor: COLORES.no_comprobable.border }]}>
                <Text style={styles.alertaTitulo}>
                  <Text style={styles.alertaCodigo}>[{v.regla}] </Text>
                  {v.descripcion}
                </Text>
                {v.nota && <Text style={styles.alertaNota}>{v.nota}</Text>}
              </View>
            ))}
          </View>
        )}

        <View style={styles.footer} fixed>
          <Text>Report generated by Trade Document Controller</Text>
          <Text>controladordocumentos.com/en</Text>
        </View>
      </Page>
    </Document>
  );
}