import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { getLocale } from "@/i18n/get-locale";
import { getDictionary } from "@/i18n/dictionaries";

import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: {
    canonical: "https://www.controladordocumentos.com/en",
    languages: {
      es: "https://www.controladordocumentos.com/",
      en: "https://www.controladordocumentos.com/en",
    },
  },
};

export default async function HomePageEn() {
  const locale = await getLocale();
  const t = getDictionary(locale);

  return (
    <div className="min-h-screen flex flex-col bg-background selection:bg-primary/20">
      
      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-6 pt-24 pb-20 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold tracking-wide uppercase mb-8 border border-slate-200">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
          The ultimate international trade suite
        </div>
        <h1 className="text-4xl md:text-6xl font-bold text-foreground max-w-4xl mx-auto leading-[1.1] tracking-tight">
          Control your documents. <br className="hidden md:block" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-500">
            Protect your margin.
          </span>
        </h1>
        <p className="mt-6 text-lg md:text-xl text-muted max-w-3xl mx-auto leading-relaxed">
          Avoid customs holds, detect overcharges in logistics invoices, validate that your insurance actually covers the cargo, and secure your certificates of origin. All in one AI-powered platform.
        </p>
        <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Link
            href="/analizar"
            className="inline-flex items-center justify-center px-8 py-3.5 bg-foreground text-background font-semibold rounded-xl hover:bg-foreground/90 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 w-full sm:w-auto text-base"
          >
            Start for free
          </Link>
          <Link
            href="/en/pricing"
            className="inline-flex items-center justify-center px-8 py-3.5 bg-white border border-border text-foreground font-medium rounded-xl hover:bg-slate-50 transition-all w-full sm:w-auto text-base"
          >
            View plans
          </Link>
        </div>
        
        <div className="mt-6 flex justify-center">
          <Link href="/por-que" className="text-sm font-medium text-muted hover:text-foreground transition-colors flex items-center gap-1 group">
            Why is it different? 
            <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
          </Link>
        </div>
        <p className="mt-6 text-sm text-muted flex items-center justify-center gap-2">
          <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          No credit card · 3 free analyses · Data deleted after analysis
        </p>
      </section>

      {/* Bento Box: 4 Tools (2x2 Grid) */}
      <section className="max-w-6xl mx-auto px-6 py-12 w-full">
        <div className="grid md:grid-cols-2 gap-6">
          
          {/* Tool 1: Customs */}
          <Link href="/en/analizar" className="group relative overflow-hidden rounded-3xl bg-slate-900 border border-slate-800 p-8 md:p-10 shadow-xl hover:shadow-2xl transition-all flex flex-col justify-between min-h-[280px]">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/20 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none group-hover:bg-primary/30 transition-colors"></div>
            <div className="relative z-10">
              <div className="w-12 h-12 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center mb-6 border border-white/10 text-white">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              </div>
              <h2 className="text-2xl font-bold text-white mb-3">Customs Analysis</h2>
              <p className="text-slate-400 text-sm leading-relaxed">
                Cross-check the invoice, packing list, and transport document to detect inconsistencies that cause holds and fines.
              </p>
            </div>
            <div className="relative z-10 mt-6 flex items-center text-sm font-semibold text-primary">
              Analyze documents
              <svg className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
            </div>
          </Link>

          {/* Tool 2: Costs */}
          <Link href="/en/auditor-logistico" className="group relative overflow-hidden rounded-3xl bg-white border border-border p-8 md:p-10 shadow-sm hover:shadow-xl transition-all flex flex-col justify-between min-h-[280px]">
            <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/5 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none group-hover:bg-emerald-500/10 transition-colors"></div>
            <div className="relative z-10">
              <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center mb-6 border border-emerald-100 text-emerald-600">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <h2 className="text-2xl font-bold text-foreground mb-3">Cost Audit</h2>
              <p className="text-muted text-sm leading-relaxed">
                Compare the freight forwarder's quote with their final invoice. Detect unbilled charges and price differences before paying.
              </p>
            </div>
            <div className="relative z-10 mt-6 flex items-center text-sm font-semibold text-emerald-600">
              Audit invoices
              <svg className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
            </div>
          </Link>

          {/* Tool 3: Insurance */}
          <Link href="/en/verificador-seguro" className="group relative overflow-hidden rounded-3xl bg-blue-50 border border-blue-100 p-8 md:p-10 shadow-sm hover:shadow-xl transition-all flex flex-col justify-between min-h-[280px]">
            <div className="relative z-10">
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center border border-blue-200 text-blue-600 shadow-sm mb-6">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" /></svg>
              </div>
              <h2 className="text-2xl font-bold text-blue-950 mb-3">Insurance Verifier</h2>
              <p className="text-blue-800/80 text-sm leading-relaxed">
                Verify that your policy covers 110% of the invoice value (CIF rule) and that the clauses are correct.
              </p>
            </div>
            <div className="relative z-10 mt-6 flex items-center text-sm font-semibold text-blue-700">
              Validate policy
              <svg className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
            </div>
          </Link>

          {/* Tool 4: Origin */}
          <Link href="/en/verificador-origin" className="group relative overflow-hidden rounded-3xl bg-amber-50 border border-amber-100 p-8 md:p-10 shadow-sm hover:shadow-xl transition-all flex flex-col justify-between min-h-[280px]">
            <div className="relative z-10">
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center border border-amber-200 text-amber-600 shadow-sm mb-6">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              </div>
              <h2 className="text-2xl font-bold text-amber-950 mb-3">Certificates of Origin</h2>
              <p className="text-amber-800/80 text-sm leading-relaxed">
                Ensure your EUR.1 or Form A is valid on its own, or compare it with the invoice to avoid losing tariff benefits.
              </p>
            </div>
            <div className="relative z-10 mt-6 flex items-center text-sm font-semibold text-amber-700">
              Audit certificate
              <svg className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
            </div>
          </Link>

        </div>
      </section>

      {/* Sección de Valor */}
      <section className="bg-surface border-y border-border mt-12">
        <div className="max-w-6xl mx-auto px-6 py-24">
          <div className="text-center mb-16 max-w-3xl mx-auto">
            <h2 className="text-3xl font-bold text-foreground mb-4">
              The difference between "reviewing" and "having control"
            </h2>
            <p className="text-lg text-muted">
              International trade is full of fine print. Our AI doesn't just read documents; it understands the operation and warns you where you wouldn't arrive in time.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-12">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto bg-slate-100 rounded-2xl flex items-center justify-center mb-6">
                <svg className="w-8 h-8 text-slate-800" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">Seconds, not hours</h3>
              <p className="text-sm text-muted leading-relaxed">What takes your team 30 minutes of cross-checking (and a headache), our AI does in 15 seconds.</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 mx-auto bg-slate-100 rounded-2xl flex items-center justify-center mb-6">
                <svg className="w-8 h-8 text-slate-800" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">Real protection</h3>
              <p className="text-sm text-muted leading-relaxed">It's not about finding an error; it's about avoiding a €600 fine or losing €20,000 in cargo because the insurance was wrong.</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 mx-auto bg-slate-100 rounded-2xl flex items-center justify-center mb-6">
                <svg className="w-8 h-8 text-slate-800" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">Privacy by design</h3>
              <p className="text-sm text-muted leading-relaxed">Your commercial PDFs are processed in memory and immediately deleted. We don't store your documents, only the results.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="max-w-4xl mx-auto px-6 py-24 text-center">
        <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">
          Ready to stop getting surprises?
        </h2>
        <p className="text-lg text-muted mb-10 max-w-xl mx-auto">
          Join the professionals who are already protecting their commercial margin with our suite.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/analizar"
            className="inline-flex items-center justify-center px-8 py-4 bg-primary text-white font-semibold rounded-xl hover:bg-primary-hover transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 text-base"
          >
            Try the suite for free
          </Link>
          <Link
            href="/en/pricing"
            className="inline-flex items-center justify-center px-8 py-4 bg-white border border-border text-foreground font-medium rounded-xl hover:bg-slate-50 transition-all text-base"
          >
            View pricing
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border mt-auto bg-surface">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted">
          <p>{t.footerCopyright}</p>
          <div className="flex flex-wrap gap-6 items-center justify-center">
            <Link href="/por-que" className="hover:text-foreground transition-colors">{t.footerWhy}</Link>
            <Link href="/faq" className="hover:text-foreground transition-colors">{t.footerFaq}</Link>
            <a href="mailto:hola@controladordocumentos.com" className="hover:text-foreground transition-colors">{t.footerContact}</a>
            <Link href="/seguridad" className="hover:text-foreground transition-colors">{t.footerSecurity}</Link>
            <Link href="/privacidad" className="hover:text-foreground transition-colors">{t.footerPrivacy}</Link>
            <Link href="/aviso-legal" className="hover:text-foreground transition-colors">{t.footerLegal}</Link>
            <Link href="/terminos" className="hover:text-foreground transition-colors">{t.footerTerms}</Link>
          </div>
        </div>
      </footer>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "Trade Document Controller",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          url: "https://www.controladordocumentos.com/en",
          description:
            "AI suite for international trade: customs document analysis, logistics cost auditing, transport insurance verification, and certificate of origin validation.",
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "EUR",
            description: "Free trial with 3 analyses included",
          },
          provider: {
            "@type": "Organization",
            name: "Trade Document Controller",
            url: "https://www.controladordocumentos.com",
          },
        }}
      />
    </div>
  );
}