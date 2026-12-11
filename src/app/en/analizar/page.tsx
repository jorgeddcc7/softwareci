"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";

import dynamic from "next/dynamic";
import { InformeDocumento } from "./informe-pdf";

import { trackEvent } from "@/utils/analytics";

const PDFDownloadLink = dynamic(
  () => import("@react-pdf/renderer").then((mod) => mod.PDFDownloadLink),
  { ssr: false }
);

interface Validacion {
  regla: string;
  descripcion: string;
  resultado: "ok" | "discrepancia" | "no_comprobable";
  severidad: "alta" | "media" | "baja";
  documentos: string[];
  campos: string[];
  valores: Record<string, unknown>;
  nota: string;
  accion_sugerida?: string;
}

interface ResultadoAnalisis {
  exito: boolean;
  factura: {
    numero: string | null;
    fecha: string | null;
    vendedor: string | null;
    comprador: string | null;
  };
  packing: {
    numero: string | null;
    referencia_factura: string | null;
  };
  transporte: {
    tipo: "bill_of_lading" | "air_waybill" | "cmr";
    numero: string | null;
    puerto_carga: string | null;
    puerto_descarga: string | null;
  } | null;
  resultado_global: "apto" | "revisar" | "no_apto";
  validaciones: Validacion[];
  advertencias: string[];
}

export default function AnalizarPageEn() {
  const [factura, setFactura] = useState<File | null>(null);
  const [packing, setPacking] = useState<File | null>(null);
  const [preparadoPor, setPreparadoPor] = useState("");
  const [transporte, setTransporte] = useState<File | null>(null);
  const [tipoTransporte, setTipoTransporte] = useState<
    "auto" | "bill_of_lading" | "air_waybill" | "cmr"
  >("auto");
  const [analizando, setAnalizando] = useState(false);
  const [companyName, setCompanyName] = useState<string | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoAnalisis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tieneSuscripcion, setTieneSuscripcion] = useState(false);
  const [cargandoPerfil, setCargandoPerfil] = useState(true);

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_AUTH_ENABLED !== "true") {
      setTieneSuscripcion(true);
      setCargandoPerfil(false);
      return;
    }

    const supabase = createClient();
    const cargarPerfil = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setCargandoPerfil(false);
        return;
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("subscription_status, subscription_tier, company_name, logo_url")
        .eq("id", user.id)
        .single();
      setTieneSuscripcion(profile?.subscription_status === "active");
      setCompanyName(profile?.company_name ?? null);
      setLogoUrl(
        profile?.subscription_tier === "pro"
          ? profile?.logo_url ?? null
          : null
      );
      setCargandoPerfil(false);
    };
    cargarPerfil();
  }, []);

  function resetearAnalisis() {
    setFactura(null);
    setPacking(null);
    setTransporte(null);
    setTipoTransporte("auto");
    setResultado(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleAnalizar() {
    if (!factura || !packing) {
      setError("Please select at least the invoice and the packing list.");
      return;
    }

    if (transporte && !tieneSuscripcion) {
      setError("Analysis with a transport document requires a paid plan.");
      return;
    }

    setAnalizando(true);
    setError(null);
    setResultado(null);

    try {
      const formData = new FormData();
      formData.append("factura", factura);
      formData.append("packing", packing);
      formData.append("lang", "en"); // <--- ENVIAMOS EL IDIOMA INGLÉS
      if (transporte) {
        formData.append("transporte", transporte);
        formData.append("tipo_transporte", tipoTransporte);
      }

      const respuesta = await fetch("/api/analizar", {
        method: "POST",
        body: formData,
      });

      const datos = await respuesta.json();

      if (respuesta.status === 402) {
        const code = datos.code;
        if (code === "MONTHLY_LIMIT_REACHED") {
          window.location.href = "/en/pricing?monthly_limit=true";
        } else {
          window.location.href = "/en/pricing?limit_reached=true";
        }
        return;
      }

      if (!respuesta.ok) {
        setError(datos.error || "Error processing documents.");
        return;
      }

      setResultado(datos as ResultadoAnalisis);
      trackEvent("analysis_completed", {
        resultado: datos.resultado_global,
        con_transporte: transporte ? "si" : "no",
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error while analyzing.");
    } finally {
      setAnalizando(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <main className="max-w-5xl mx-auto px-6 py-12 w-full">
        <Link 
          href="/en" 
          className="inline-flex items-center text-sm font-medium text-muted hover:text-foreground mb-8 transition-colors group"
        >
          <svg className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back to home
        </Link>
        <h1 className="text-3xl font-bold text-foreground mb-2">
          Analyze documents
        </h1>
        <p className="text-muted mb-4">
          Upload the commercial invoice, the packing list, and optionally the transport document.
        </p>

        {/* Privacy warning */}
        <div className="mb-8 p-3 bg-primary-light border border-blue-200 rounded-lg flex items-start gap-3">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#2563EB"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="flex-shrink-0 mt-0.5"
          >
            <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
          </svg>
          <p className="text-sm text-foreground leading-relaxed">
            <strong>Your documents are not saved.</strong> PDFs are processed and immediately deleted. They are not stored, shared, or used to train models.{" "}
            <Link href="/en/security" className="text-primary hover:text-primary-hover underline">
              More information
            </Link>
          </p>
        </div>

        {/* Upload zones */}
        <div className="grid md:grid-cols-3 gap-4 mb-6">
          <ZonaSubida
            etiqueta="Commercial Invoice"
            requerido={true}
            archivo={factura}
            onArchivo={setFactura}
          />
          <ZonaSubida
            etiqueta="Packing list"
            requerido={true}
            archivo={packing}
            onArchivo={setPacking}
          />
          {tieneSuscripcion ? (
            <ZonaSubida
              etiqueta="Transport document"
              subtitulo="Optional (B/L, AWB or CMR)"
              requerido={false}
              archivo={transporte}
              onArchivo={setTransporte}
            />
          ) : (
            !cargandoPerfil && (
              <div className="border-2 border-dashed border-border rounded-lg p-5 text-center bg-slate-50">
                <p className="font-semibold text-foreground text-sm mb-1">
                  Transport document
                </p>
                <p className="text-xs text-muted mb-3">
                  Paid plans only
                </p>
                <Link
                  href="/en/pricing"
                  className="text-xs text-primary font-medium hover:text-primary-hover"
                >
                  View plans →
                </Link>
              </div>
            )
          )}
        </div>

        {/* Transport type selector */}
        {transporte && tieneSuscripcion && (
          <div className="mb-6 p-4 bg-surface border border-border rounded-lg">
            <label className="block text-sm font-medium text-foreground mb-2">
              Transport document type
            </label>
            <div className="flex flex-wrap gap-3">
              <TipoOpcion valor="auto" etiqueta="Auto-detect" seleccionado={tipoTransporte === "auto"} onSeleccionar={setTipoTransporte} />
              <TipoOpcion valor="bill_of_lading" etiqueta="Bill of Lading (sea)" seleccionado={tipoTransporte === "bill_of_lading"} onSeleccionar={setTipoTransporte} />
              <TipoOpcion valor="air_waybill" etiqueta="Air Waybill (air)" seleccionado={tipoTransporte === "air_waybill"} onSeleccionar={setTipoTransporte} />
              <TipoOpcion valor="cmr" etiqueta="CMR (road)" seleccionado={tipoTransporte === "cmr"} onSeleccionar={setTipoTransporte} />
            </div>
          </div>
        )}

        <button
          onClick={handleAnalizar}
          disabled={analizando || !factura || !packing}
          className={`px-6 py-3 font-medium rounded-lg transition-colors ${
            analizando || !factura || !packing
              ? "bg-slate-200 text-slate-400 cursor-not-allowed"
              : "bg-primary text-white hover:bg-primary-hover shadow-sm"
          }`}
        >
          {analizando ? "Analyzing..." : "Analyze documents"}
        </button>

        {analizando && (
          <p className="mt-4 text-sm text-muted">
            Processing with AI. This may take 20-30 seconds.
          </p>
        )}

        {error && (
          <div className="mt-6 p-4 bg-high-bg border border-red-200 rounded-lg text-high-text text-sm">
            <p className="mb-3">{error}</p>
            <button
              onClick={handleAnalizar}
              className="px-4 py-2 bg-white border border-high-text text-high-text text-xs font-medium rounded-lg hover:bg-red-50 transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {resultado && (
          <>
            {tieneSuscripcion ? (
              <div className="mt-6 p-4 bg-surface border border-border rounded-lg">
                <label className="block text-sm font-medium text-foreground mb-2">
                  Prepared by (optional)
                </label>
                <input
                  type="text"
                  value={preparadoPor}
                  onChange={(e) => setPreparadoPor(e.target.value)}
                  placeholder="Your name or your company's name"
                  className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
                />
                <div className="mt-4">
                  <BotonDescargaInforme
                    resultado={resultado}
                    preparadoPor={preparadoPor}
                    companyName={companyName}
                    logoUrl={logoUrl}
                  />
                </div>
              </div>
            ) : (
              <div className="mt-6 p-4 bg-slate-50 border border-border rounded-lg">
                <p className="text-sm text-foreground mb-2">
                  <strong>Downloadable PDF report</strong>
                </p>
                <p className="text-sm text-muted mb-3">
                  The downloadable PDF report is available in paid plans.
                </p>
                <Link
                  href="/en/pricing"
                  className="inline-block px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-hover transition-colors"
                >
                  View plans
                </Link>
              </div>
            )}

            <MostrarResultado resultado={resultado} />

            {/* Analyze another operation */}
            <div className="mt-10 pt-8 border-t border-border">
              <div className="text-center">
                <p className="text-sm text-muted mb-4">
                  Want to review another operation?
                </p>
                <button
                  onClick={resetearAnalisis}
                  className="group inline-flex items-center gap-2 px-6 py-3 bg-primary text-white font-medium rounded-lg hover:bg-primary-hover transition-all shadow-sm hover:shadow-md"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:rotate-180 duration-500">
                    <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                    <path d="M3 3v5h5" />
                    <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                    <path d="M16 16h5v5" />
                  </svg>
                  Analyze another operation
                </button>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function ZonaSubida({ etiqueta, subtitulo, requerido, archivo, onArchivo }: { etiqueta: string; subtitulo?: string; requerido: boolean; archivo: File | null; onArchivo: (f: File | null) => void; }) {
  return (
    <label className={`block border-2 border-dashed rounded-lg p-5 text-center cursor-pointer transition-colors ${archivo ? "border-primary bg-primary-light" : "border-border bg-surface hover:border-primary"}`}>
      <p className="font-semibold text-foreground text-sm mb-1">{etiqueta}</p>
      <p className="text-xs text-muted mb-3">{subtitulo ?? (requerido ? "Required" : "")}</p>
      <input type="file" accept="application/pdf" onChange={(e) => onArchivo(e.target.files?.[0] ?? null)} className="hidden" />
      {archivo ? <p className="text-xs text-primary font-medium truncate">✓ {archivo.name}</p> : <p className="text-xs text-muted">Click or drag PDF</p>}
    </label>
  );
}

function TipoOpcion({ valor, etiqueta, seleccionado, onSeleccionar }: { valor: "auto" | "bill_of_lading" | "air_waybill" | "cmr"; etiqueta: string; seleccionado: boolean; onSeleccionar: (v: "auto" | "bill_of_lading" | "air_waybill" | "cmr") => void; }) {
  return (
    <button type="button" onClick={() => onSeleccionar(valor)} className={`px-4 py-2 text-sm rounded-lg border transition-colors ${seleccionado ? "bg-primary text-white border-primary" : "bg-white text-foreground border-border hover:border-primary"}`}>
      {etiqueta}
    </button>
  );
}

function MostrarResultado({ resultado }: { resultado: ResultadoAnalisis }) {
  const altas = resultado.validaciones.filter((v) => v.resultado === "discrepancia" && v.severidad === "alta");
  const medias = resultado.validaciones.filter((v) => v.resultado === "discrepancia" && v.severidad === "media");
  const bajas = resultado.validaciones.filter((v) => v.resultado === "discrepancia" && v.severidad === "baja");
  const noComprobables = resultado.validaciones.filter((v) => v.resultado === "no_comprobable");
  const oks = resultado.validaciones.filter((v) => v.resultado === "ok");

  const colorGlobal = resultado.resultado_global === "no_apto" ? "#991B1B" : resultado.resultado_global === "revisar" ? "#92400E" : "#065F46";
  const bgGlobal = resultado.resultado_global === "no_apto" ? "#FEE2E2" : resultado.resultado_global === "revisar" ? "#FEF3C7" : "#D1FAE5";
  const textoGlobal = resultado.resultado_global === "no_apto" ? "NOT APPROVED — Critical discrepancies found" : resultado.resultado_global === "revisar" ? "REVIEW — Items to check" : "APPROVED — No discrepancies detected";

  return (
    <div className="mt-10">
      <div className="p-5 rounded-lg mb-6 border-l-4" style={{ background: bgGlobal, borderLeftColor: colorGlobal }}>
        <p className="text-base font-semibold" style={{ color: colorGlobal }}>{textoGlobal}</p>
        <p className="text-sm text-slate-700 mt-2">
          Invoice: <strong>{resultado.factura.numero ?? "—"}</strong> · Packing: <strong>{resultado.packing.numero ?? "—"}</strong>
          {resultado.transporte && (
            <> · {resultado.transporte.tipo === "air_waybill" ? "AWB" : resultado.transporte.tipo === "cmr" ? "CMR" : "B/L"}: <strong>{resultado.transporte.numero ?? "—"}</strong></>
          )}
        </p>
        {resultado.transporte && (
          <p className="text-xs text-slate-600 mt-1">
            Route: {resultado.transporte.puerto_carga ?? "—"} → {resultado.transporte.puerto_descarga ?? "—"}
          </p>
        )}
      </div>

      {altas.length > 0 && <BloqueValidaciones titulo={`Critical discrepancies (${altas.length})`} color="#991B1B" bgColor="#FEE2E2" validaciones={altas} />}
      {medias.length > 0 && <BloqueValidaciones titulo={`Medium discrepancies (${medias.length})`} color="#92400E" bgColor="#FEF3C7" validaciones={medias} />}
      {bajas.length > 0 && <BloqueValidaciones titulo={`Minor discrepancies (${bajas.length})`} color="#065F46" bgColor="#D1FAE5" validaciones={bajas} />}
      {noComprobables.length > 0 && <BloqueNoComprobables validaciones={noComprobables} />}

      {resultado.advertencias.length > 0 && (
        <div className="p-5 bg-surface border border-border rounded-lg mb-4">
          <p className="font-semibold text-foreground mb-3 text-sm">Warnings</p>
          <ul className="list-disc pl-5 text-sm text-muted space-y-1">
            {resultado.advertencias.map((a, i) => <li key={i}>{a}</li>)}
          </ul>
        </div>
      )}

      <div className="mt-6 p-4 bg-slate-100 rounded-lg text-sm text-slate-600">
        <strong>Summary:</strong> {resultado.validaciones.length} rules executed · {altas.length + medias.length + bajas.length} discrepancies · {noComprobables.length} uncheckable · {oks.length} correct
      </div>
    </div>
  );
}

function BloqueValidaciones({ titulo, color, bgColor, validaciones }: { titulo: string; color: string; bgColor: string; validaciones: Validacion[]; }) {
  return (
    <div className="mb-4 bg-surface border border-border rounded-lg overflow-hidden">
      <div className="px-5 py-3 font-semibold text-sm" style={{ background: bgColor, color }}>{titulo}</div>
      <div className="divide-y divide-border">
        {validaciones.map((v, i) => (
          <div key={i} className="px-5 py-4">
            <p className="font-medium text-foreground text-sm">
              <span className="font-mono text-xs text-muted mr-2">[{v.regla}]</span>
              {v.descripcion}
            </p>
            {v.nota && <p className="text-sm text-muted mt-1.5 leading-relaxed">{v.nota}</p>}
            {v.accion_sugerida && (
              <p className="text-xs text-primary mt-2 leading-relaxed">
                <strong>Suggested action:</strong> {v.accion_sugerida}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function BloqueNoComprobables({ validaciones }: { validaciones: Validacion[] }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <div className="mb-4 bg-surface border border-border rounded-lg overflow-hidden">
      <button onClick={() => setAbierto(!abierto)} className="w-full px-5 py-3 flex items-center justify-between text-left hover:bg-slate-50 transition-colors">
        <div>
          <p className="font-semibold text-slate-600 text-sm">Uncheckable rules ({validaciones.length})</p>
          <p className="text-xs text-slate-400 mt-0.5">Not errors: checks that could not be performed due to missing information.</p>
        </div>
        <span className="text-slate-400 text-lg">{abierto ? "−" : "+"}</span>
      </button>
      {abierto && (
        <div className="divide-y divide-border border-t border-border">
          {validaciones.map((v, i) => (
            <div key={i} className="px-5 py-4">
              <p className="font-medium text-foreground text-sm">
                <span className="font-mono text-xs text-muted mr-2">[{v.regla}]</span>
                {v.descripcion}
              </p>
              {v.nota && <p className="text-sm text-muted mt-1.5 leading-relaxed">{v.nota}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function BotonDescargaInforme({ resultado, preparadoPor, companyName, logoUrl }: { resultado: ResultadoAnalisis; preparadoPor: string; companyName: string | null; logoUrl: string | null; }) {
  const datos = {
    numeroFactura: resultado.factura.numero ?? "—",
    numeroPacking: resultado.packing.numero ?? "—",
    numeroTransporte: resultado.transporte?.numero ?? null,
    tipoTransporte: resultado.transporte?.tipo === "air_waybill" ? "AWB" : resultado.transporte?.tipo === "cmr" ? "CMR" : resultado.transporte?.tipo === "bill_of_lading" ? "B/L" : null,
    ruta: resultado.transporte?.puerto_carga && resultado.transporte?.puerto_descarga ? `${resultado.transporte.puerto_carga} -> ${resultado.transporte.puerto_descarga}` : null,
    veredicto: resultado.resultado_global,
    validaciones: resultado.validaciones,
    preparadoPor: preparadoPor || undefined,
    companyName: companyName || undefined,
    logoUrl: logoUrl || undefined,
  };

  const nombreArchivo = `report-${resultado.factura.numero ?? "operation"}.pdf`;

  return (
    <PDFDownloadLink
      document={<InformeDocumento datos={datos} />}
      fileName={nombreArchivo}
      className="inline-block px-6 py-3 bg-primary text-white font-medium rounded-lg hover:bg-primary-hover transition-colors"
    >
      {({ loading }) => loading ? "Generating report..." : "Download PDF report"}
    </PDFDownloadLink>
  );
}