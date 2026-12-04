import Link from "next/link";
import { FormVerificadorOrigen } from "./form";

export const metadata = {
  title: "Verificador de Certificados de Origen | Controlador de Documentos",
};

export default function VerificadorOrigenPage() {
  return (
    <div className="min-h-screen bg-background">
      <main className="max-w-6xl mx-auto px-6 py-12 w-full">
        <Link 
          href="/" 
          className="inline-flex items-center text-sm font-medium text-muted hover:text-foreground mb-8 transition-colors group"
        >
          <svg className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Volver al inicio
        </Link>

        <div className="text-center mb-12 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold tracking-wide uppercase mb-4">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" /></svg>
            Aduanas y Aranceles
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Verificador de Certificados de Origen
          </h1>
          <p className="text-lg text-muted">
            Tienes dos opciones: subir <strong>solo el certificado</strong> para hacer una auditoría interna, 
            o <strong>añadir la factura</strong> para cruzar los datos y evitar perder beneficios arancelarios.
          </p>
        </div>

        <FormVerificadorOrigen />
        <FormVerificadorOrigen />

        {/* Sección de Valor: ¿Por qué auditar el certificado de origen? */}
        <div className="mt-20 pt-12 border-t border-border max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold text-foreground">El documento que decide cuánto pagas en aduana</h2>
            <p className="text-muted mt-2 max-w-2xl mx-auto">
              El certificado de origen (EUR.1, ATR, Form A) es el pasaporte de tu mercancía. Si tiene un error, pierdes el beneficio arancelario y pagas el precio completo.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6 text-left">
            <div className="bg-surface p-6 rounded-xl border border-border shadow-sm">
              <div className="w-10 h-10 bg-amber-50 rounded-lg flex items-center justify-center mb-4">
                <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <h3 className="font-semibold text-foreground mb-2">Pérdida de preferencias</h3>
              <p className="text-sm text-muted leading-relaxed">Si el criterio de origen (WO, P, CTH) o el código HS no cuadran, la aduana rechaza el certificado. El importador tendrá que pagar el arancel completo (del 5% al 15% adicional).</p>
            </div>
            
            <div className="bg-surface p-6 rounded-xl border border-border shadow-sm">
              <div className="w-10 h-10 bg-amber-50 rounded-lg flex items-center justify-center mb-4">
                <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              </div>
              <h3 className="font-semibold text-foreground mb-2">Retenciones y bloqueos</h3>
              <p className="text-sm text-muted leading-relaxed">Un certificado que usa un acuerdo que no existe (ej. EUR.1 de China) o un criterio imposible (WO para maquinaria) levanta todas las alertas. La mercancía se retiene hasta aclarar el origen.</p>
            </div>
            
            <div className="bg-surface p-6 rounded-xl border border-border shadow-sm">
              <div className="w-10 h-10 bg-amber-50 rounded-lg flex items-center justify-center mb-4">
                <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              </div>
              <h3 className="font-semibold text-foreground mb-2">Riesgo en auditorías</h3>
              <p className="text-sm text-muted leading-relaxed">Usar un certificado incorrecto de forma reiterada puede considerarse fraude de origen en una inspección posterior, con sanciones graves y la pérdida del estatus de Operador Económico Autorizado (OEA).</p>
            </div>
          </div>
        </div>

      </main>
    </div>
  );
}