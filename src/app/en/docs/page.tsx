import Link from "next/link";

export const metadata = {
  title: "API Documentation | Trade Document Controller",
  description: "Learn how to integrate our international trade analysis suite into your ERP or TMS.",
};

export default function DocsPageEn() {
  return (
    <div className="min-h-screen bg-slate-50">
      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-slate-900 mb-4 tracking-tight">International Trade API</h1>
          <p className="text-lg text-slate-600 leading-relaxed">
            Integrate our Artificial Intelligence tools into your TMS or ERP. Automate document validation, cost auditing, and insurance verification without leaving your system.
          </p>
        </div>

        <div className="space-y-16">
          {/* GLOBAL AUTHENTICATION SECTION */}
          <section className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-900 mb-4 border-b border-slate-200 pb-2">Authentication and Limits</h2>
            <p className="text-slate-600 mb-4">
              All requests to the endpoints require your secret key in the <code className="bg-slate-100 px-1.5 py-0.5 rounded text-sm text-slate-800">Authorization</code> header.
            </p>
            <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto mb-4">
              <pre className="text-sm text-slate-300 font-mono">
                <code>Authorization: Bearer sk_live_your_secret_key_here</code>
              </pre>
            </div>
            <ul className="list-disc pl-5 text-sm text-slate-600 space-y-2">
              <li>You can generate and revoke your keys from your <Link href="/cuenta/api" className="text-blue-600 underline">developer panel</Link>.</li>
              <li>The Pro plan includes <strong>100 requests per month</strong> (shared across all endpoints).</li>
              <li>Limits are applied per API key, not per user.</li>
            </ul>
          </section>

          {/* ENDPOINT 1: CUSTOMS */}
          <section>
            <div className="flex items-center gap-3 mb-4">
              <span className="bg-primary text-white text-xs font-bold px-2 py-1 rounded">POST</span>
              <h2 className="text-2xl font-bold text-slate-900 font-mono">/api/v1/analyze</h2>
            </div>
            <p className="text-slate-600 mb-6">
              Analyzes the documentation of a customs operation and detects inconsistencies between invoice, packing list, and transport document.
            </p>
            
            <h3 className="font-semibold text-slate-900 mb-2">Parameters (FormData)</h3>
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden mb-6">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Field</th>
                    <th className="px-6 py-3 font-semibold">Required</th>
                    <th className="px-6 py-3 font-semibold">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="px-6 py-3 font-mono text-blue-600">factura</td>
                    <td className="px-6 py-3 text-green-600 font-bold">Yes</td>
                    <td className="px-6 py-3">Commercial invoice PDF.</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 font-mono text-blue-600">packing</td>
                    <td className="px-6 py-3 text-green-600 font-bold">Yes</td>
                    <td className="px-6 py-3">Packing list PDF.</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 font-mono text-blue-600">transporte</td>
                    <td className="px-6 py-3 text-slate-400">No</td>
                    <td className="px-6 py-3">B/L, AWB or CMR PDF.</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h3 className="font-semibold text-slate-900 mb-2">cURL Example</h3>
            <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto">
              <pre className="text-sm text-slate-300 font-mono">
{`curl -X POST "https://www.controladordocumentos.com/api/v1/analyze" \\
  -H "Authorization: Bearer sk_live_your_key" \\
  -F "factura=@/path/invoice.pdf" \\
  -F "packing=@/path/packing.pdf"`}
              </pre>
            </div>
          </section>

          {/* ENDPOINT 2: COSTS */}
          <section>
            <div className="flex items-center gap-3 mb-4">
              <span className="bg-emerald-600 text-white text-xs font-bold px-2 py-1 rounded">POST</span>
              <h2 className="text-2xl font-bold text-slate-900 font-mono">/api/v1/audit-costs</h2>
            </div>
            <p className="text-slate-600 mb-6">
              Compares a freight forwarder's quote with their final invoice to detect overcharges and unbilled charges.
            </p>
            
            <h3 className="font-semibold text-slate-900 mb-2">Parameters (FormData)</h3>
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden mb-6">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Field</th>
                    <th className="px-6 py-3 font-semibold">Required</th>
                    <th className="px-6 py-3 font-semibold">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="px-6 py-3 font-mono text-emerald-600">presupuesto</td>
                    <td className="px-6 py-3 text-green-600 font-bold">Yes</td>
                    <td className="px-6 py-3">Initial quote PDF.</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 font-mono text-emerald-600">factura</td>
                    <td className="px-6 py-3 text-green-600 font-bold">Yes</td>
                    <td className="px-6 py-3">Final logistics invoice PDF.</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h3 className="font-semibold text-slate-900 mb-2">cURL Example</h3>
            <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto">
              <pre className="text-sm text-slate-300 font-mono">
{`curl -X POST "https://www.controladordocumentos.com/api/v1/audit-costs" \\
  -H "Authorization: Bearer sk_live_your_key" \\
  -F "presupuesto=@/path/quote.pdf" \\
  -F "factura=@/path/invoice.pdf"`}
              </pre>
            </div>
          </section>

          {/* ENDPOINT 3: INSURANCE */}
          <section>
            <div className="flex items-center gap-3 mb-4">
              <span className="bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded">POST</span>
              <h2 className="text-2xl font-bold text-slate-900 font-mono">/api/v1/verify-insurance</h2>
            </div>
            <p className="text-slate-600 mb-6">
              Verifies that the insurance certificate covers the actual invoice value (110% rule) and that the clauses are correct.
            </p>
            
            <h3 className="font-semibold text-slate-900 mb-2">Parameters (FormData)</h3>
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden mb-6">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Field</th>
                    <th className="px-6 py-3 font-semibold">Required</th>
                    <th className="px-6 py-3 font-semibold">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="px-6 py-3 font-mono text-blue-600">factura</td>
                    <td className="px-6 py-3 text-green-600 font-bold">Yes</td>
                    <td className="px-6 py-3">Commercial invoice PDF.</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 font-mono text-blue-600">seguro</td>
                    <td className="px-6 py-3 text-green-600 font-bold">Yes</td>
                    <td className="px-6 py-3">Insurance certificate or policy PDF.</td>
                  </tr>
                </tbody>
              </table>
            </div>

          {/* ENDPOINT 4: CERTIFICATE OF ORIGIN */}
          <section>
            <div className="flex items-center gap-3 mb-4">
              <span className="bg-amber-600 text-white text-xs font-bold px-2 py-1 rounded">POST</span>
              <h2 className="text-2xl font-bold text-slate-900 font-mono">/api/v1/verify-origin</h2>
            </div>
            <p className="text-slate-600 mb-6">
              Audit a certificate of origin internally or compare it with the commercial invoice to validate references, exporters, and countries of origin.
            </p>
            
            <h3 className="font-semibold text-slate-900 mb-2">Parameters (FormData)</h3>
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden mb-6">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Field</th>
                    <th className="px-6 py-3 font-semibold">Required</th>
                    <th className="px-6 py-3 font-semibold">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="px-6 py-3 font-mono text-amber-600">certificado</td>
                    <td className="px-6 py-3 text-green-600 font-bold">Yes</td>
                    <td className="px-6 py-3">Certificate of origin PDF (EUR.1, ATR, Form A).</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 font-mono text-amber-600">factura</td>
                    <td className="px-6 py-3 text-slate-400">No</td>
                    <td className="px-6 py-3">Commercial invoice PDF (activates comparison).</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h3 className="font-semibold text-slate-900 mb-2">cURL Example</h3>
            <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto">
              <pre className="text-sm text-slate-300 font-mono">
{`curl -X POST "https://www.controladordocumentos.com/api/v1/verify-origin" \\
  -H "Authorization: Bearer sk_live_your_key" \\
  -F "certificado=@/path/certificate.pdf" \\
  -F "factura=@/path/invoice.pdf"`}
              </pre>
            </div>
          </section>

            <h3 className="font-semibold text-slate-900 mb-2">cURL Example</h3>
            <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto">
              <pre className="text-sm text-slate-300 font-mono">
{`curl -X POST "https://www.controladordocumentos.com/api/v1/verify-insurance" \\
  -H "Authorization: Bearer sk_live_your_key" \\
  -F "factura=@/path/invoice.pdf" \\
  -F "seguro=@/path/insurance.pdf"`}
              </pre>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}