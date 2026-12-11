import Link from "next/link";
import { AuditorForm } from "./auditor-form";

export const metadata = {
  title: "Freight Cost Auditor | Trade Document Controller",
};

export default function AuditorLogisticoPageEn() {
  return (
    <div className="min-h-screen bg-background">
      <main className="max-w-6xl mx-auto px-6 py-12 w-full">
        <Link 
          href="/en" 
          className="inline-flex items-center text-sm font-medium text-muted hover:text-foreground mb-8 transition-colors group"
        >
          <svg className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back to home
        </Link>

        <div className="text-center mb-12 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold tracking-wide uppercase mb-4">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            Freight Audit
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Stop paying hidden logistics costs
          </h1>
          <p className="text-lg text-muted leading-relaxed">
            Upload the forwarder's initial quote and the final invoice. 
            Our system will cross-reference both documents to detect unbilled charges and price discrepancies.
          </p>
        </div>

        <AuditorForm />
      </main>
    </div>
  );
}