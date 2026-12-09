import Link from "next/link";
import { GuiaSeguroForm } from "./form";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Guía: La Regla del 110% en Seguros de Transporte",
  description: "Descarga gratis la guía para evitar perder dinero en aduanas por un error de cálculo en tu seguro.",
  alternates: {
    canonical: "https://www.controladordocumentos.com/guia-seguro",
  },
  openGraph: {
    type: "website",
    locale: "es_ES",
    url: "https://www.controladordocumentos.com/guia-seguro",
    siteName: "Controlador de Documentos",
    title: "¿Tu seguro cubre el 110%? O estás perdiendo dinero.",
    description: "El 90% de los importadores están infraasegurados. Descarga la guía gratuita y aprende a calcular el valor CIF.",
    images: [
      {
        url: "https://www.controladordocumentos.com/og/guia-seguro.jpg",
        width: 1200,
        height: 630,
        alt: "Guía gratuita: La Regla del 110%",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "¿Tu seguro cubre el 110%? O estás perdiendo dinero.",
    description: "El 90% de los importadores están infraasegurados. Descarga la guía gratuita.",
    images: ["https://www.controladordocumentos.com/og/guia-seguro.jpg"],
  },
};

export default function GuiaSeguroPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <main className="max-w-3xl mx-auto px-6 py-16 w-full flex-1">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold uppercase tracking-wide mb-6">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            Guía Gratuita
          </div>
          <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-6 leading-tight">
            La Regla del 110%: <br/>
            <span className="text-amber-600">Por qué tu seguro podría no cubrir nada.</span>
          </h1>
          <p className="text-lg text-slate-600 mb-8 max-w-2xl mx-auto">
            El 90% de los importadores están infraasegurados y no lo saben hasta que ocurre el siniestro. Descarga la guía y aprende a calcular el valor CIF correcto para no perder tu margen.
          </p>
        </div>

        <GuiaSeguroForm />

        <div className="mt-12 pt-8 border-t border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">¿Qué aprenderás en esta guía?</h2>
          <ul className="space-y-3 text-sm text-slate-600">
            <li className="flex items-start gap-2">
              <span className="text-green-500 font-bold mt-0.5">✓</span>
              <span>Qué es exactamente el Valor CIF y por qué debes sumar flete y seguro a la factura.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-500 font-bold mt-0.5">✓</span>
              <span>El ejemplo práctico de cómo perder 2.000€ en una operación de 10.000€.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-500 font-bold mt-0.5">✓</span>
              <span>La diferencia entre las Cláusulas A, B y C del seguro marítimo.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-500 font-bold mt-0.5">✓</span>
              <span>Cómo revisar tu póliza en 10 segundos con nuestra IA (sin pagar nada).</span>
            </li>
          </ul>
        </div>
      </main>
    </div>
  );
}