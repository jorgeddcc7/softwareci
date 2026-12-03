"use client";

import { useState } from "react";
import type { FormEvent } from "react";

type EstadoHallazgo = "error_critico" | "advertencia" | "discrepancia";

type HallazgoOrigen = {
  id: string;
  estado: EstadoHallazgo;
  titulo: string;
  descripcion: string;
};

function formatoEstado(estado: EstadoHallazgo) {
  switch (estado) {
    case "error_critico":
      return { etiqueta: "Critical error", clase: "border-red-200 bg-red-50 text-red-900" };
    case "discrepancia":
      return { etiqueta: "Discrepancy", clase: "border-amber-200 bg-amber-50 text-amber-900" };
    case "advertencia":
      return { etiqueta: "Warning", clase: "border-yellow-200 bg-yellow-50 text-yellow-900" };
    default:
      return { etiqueta: "Review", clase: "border-slate-200 bg-slate-50 text-slate-900" };
  }
}

export function FormVerificadorOrigen() {
  const [certificado, setCertificado] = useState<File | null>(null);
  const [factura, setFactura] = useState<File | null>(null);
  
  const [resultado, setResultado] = useState<any | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!certificado) {
      setError("You must upload at least the certificate of origin.");
      return;
    }

    setCargando(true);
    setError(null);
    setResultado(null);

    const formData = new FormData();
    formData.append("certificado", certificado);
    if (factura) formData.append("factura", factura);
    formData.append("lang", "en"); // <-- AQUÍ LE DECIMOS QUE RESPONDA EN INGLÉS

    try {
      const response = await fetch("/api/verificador-origen", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Could not verify the documentation.");
      }

      setResultado(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      
      <div className="flex flex-col sm:flex-row justify-center items-center gap-4 mb-4">
        <div className={`px-6 py-3 rounded-full text-sm font-bold flex items-center gap-2 transition-all ${!factura ? "bg-primary text-white shadow-md" : "bg-slate-100 text-slate-400"}`}>
          <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs">1</span>
          Certificate Audit
        </div>
        <div className="hidden sm:block text-slate-300">or</div>
        <div className={`px-6 py-3 rounded-full text-sm font-bold flex items-center gap-2 transition-all ${factura ? "bg-blue-600 text-white shadow-md" : "bg-slate-100 text-slate-400"}`}>
          <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs">2</span>
          Invoice Comparison
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-surface p-8 border border-border rounded-2xl shadow-sm relative overflow-hidden">
        
        <div className="grid md:grid-cols-2 gap-8 mb-8 relative z-10">
          
          <div className="bg-white border border-border rounded-xl p-6 shadow-sm hover:shadow-md hover:border-slate-300 transition-all group">
            <div className="flex items-center gap-4 mb-5 border-b border-slate-100 pb-5">
              <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center group-hover:scale-105 transition-transform">
                <svg className="w-6 h-6 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">Certificate of Origin</h3>
                <p className="text-xs text-muted">Required</p>
              </div>
            </div>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => {
                setCertificado(e.target.files?.[0] ?? null);
                setResultado(null);
              }}
              className="w-full text-sm text-muted file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-slate-800 file:text-white hover:file:bg-slate-700 cursor-pointer transition-colors"
              required
            />
            {certificado && <span className="mt-3 block text-xs font-bold text-slate-800 truncate">{certificado.name}</span>}
          </div>

          <div className="bg-white border border-border rounded-xl p-6 shadow-sm hover:shadow-md hover:border-blue-300 transition-all group">
            <div className="flex items-center gap-4 mb-5 border-b border-slate-100 pb-5">
              <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center group-hover:scale-105 transition-transform">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">Commercial Invoice</h3>
                <p className="text-xs text-muted">Optional (activates comparison)</p>
              </div>
            </div>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => {
                setFactura(e.target.files?.[0] ?? null);
                setResultado(null);
              }}
              className="w-full text-sm text-muted file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-white hover:file:bg-primary-hover cursor-pointer transition-colors"
            />
            {factura && <span className="mt-3 block text-xs font-bold text-primary truncate">{factura.name}</span>}
          </div>
        </div>

        {error && (
          <div role="alert" className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm relative z-10">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={cargando || !certificado}
          className={`mx-auto w-full md:w-auto relative z-10 px-10 py-3 text-white font-semibold rounded-xl transition-all disabled:opacity-75 disabled:cursor-not-allowed shadow-md text-base flex items-center justify-center gap-3 ${factura ? "bg-blue-600 hover:bg-blue-700" : "bg-primary hover:bg-primary-hover"}`}
        >
          {cargando ? (
            <>
              <svg className="animate-spin -ml-1 mr-1 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              {factura ? "Comparing documents..." : "Auditing certificate..."}
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              {factura ? "Compare Certificate & Invoice" : "Audit Certificate Only"}
            </>
          )}
        </button>
      </form>

      {resultado && (
        <section className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-surface p-6 border border-border rounded-2xl shadow-sm">
            <h2 className="text-2xl font-bold text-foreground">Audit Report</h2>
            <p className="mt-1 text-sm text-muted">
              {resultado.factura 
                ? "Internal audit results and comparison with the invoice." 
                : "Internal audit results of the certificate."}
            </p>
          </div>

          <div>
            <h3 className="mb-4 text-xl font-bold text-foreground">Findings</h3>
            {resultado.hallazgos.length === 0 ? (
              <div className="rounded-xl border border-green-200 bg-green-50 p-6 text-sm text-green-800">
                All good! No errors or warnings detected.
              </div>
            ) : (
              <div className="space-y-4">
                {resultado.hallazgos.map((hallazgo: HallazgoOrigen) => {
                  const estilo = formatoEstado(hallazgo.estado);
                  return (
                    <article key={hallazgo.id} className={`rounded-xl border-l-4 border p-5 shadow-sm ${estilo.clase}`}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <h3 className="font-semibold text-base">{hallazgo.titulo}</h3>
                        <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white/50 px-3 py-1 text-xs font-bold uppercase tracking-wider backdrop-blur-sm">
                          {estilo.etiqueta}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed opacity-90">{hallazgo.descripcion}</p>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}