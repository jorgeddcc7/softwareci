import Link from "next/link";

export const metadata = {
  title: "Documentación de la API | Controlador de Documentos",
  description: "Aprende a integrar nuestra suite de análisis de comercio exterior en tu ERP o TMS.",
};

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-slate-900 mb-4 tracking-tight">API de Comercio Exterior</h1>
          <p className="text-lg text-slate-600 leading-relaxed">
            Integra nuestras herramientas de Inteligencia Artificial en tu TMS o ERP. Automatiza la validación documental, la auditoría de costes y la verificación de seguros sin salir de tu sistema.
          </p>
        </div>

        <div className="space-y-16">
          {/* SECCIÓN DE AUTENTICACIÓN GLOBAL */}
          <section className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-900 mb-4 border-b border-slate-200 pb-2">Autenticación y Límites</h2>
            <p className="text-slate-600 mb-4">
              Todas las peticiones a los endpoints requieren tu clave secreta en la cabecera <code className="bg-slate-100 px-1.5 py-0.5 rounded text-sm text-slate-800">Authorization</code>.
            </p>
            <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto mb-4">
              <pre className="text-sm text-slate-300 font-mono">
                <code>Authorization: Bearer sk_live_tu_clave_secreta_aqui</code>
              </pre>
            </div>
            <ul className="list-disc pl-5 text-sm text-slate-600 space-y-2">
              <li>Puedes generar y revocar tus claves desde tu <Link href="/cuenta/api" className="text-blue-600 underline">panel de desarrollador</Link>.</li>
              <li>El plan Pro incluye <strong>100 peticiones al mes</strong> (compartidas entre todos los endpoints).</li>
              <li>Los límites se aplican por clave de API, no por usuario.</li>
            </ul>
          </section>

          {/* ENDPOINT 1: ADUANAS */}
          <section>
            <div className="flex items-center gap-3 mb-4">
              <span className="bg-primary text-white text-xs font-bold px-2 py-1 rounded">POST</span>
              <h2 className="text-2xl font-bold text-slate-900 font-mono">/api/v1/analyze</h2>
            </div>
            <p className="text-slate-600 mb-6">
              Analiza la documentación de una operación aduanera y detecta incoherencias entre factura, packing list y transporte.
            </p>
            
            <h3 className="font-semibold text-slate-900 mb-2">Parámetros (FormData)</h3>
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden mb-6">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Campo</th>
                    <th className="px-6 py-3 font-semibold">Requerido</th>
                    <th className="px-6 py-3 font-semibold">Descripción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="px-6 py-3 font-mono text-blue-600">factura</td>
                    <td className="px-6 py-3 text-green-600 font-bold">Sí</td>
                    <td className="px-6 py-3">PDF de la factura comercial.</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 font-mono text-blue-600">packing</td>
                    <td className="px-6 py-3 text-green-600 font-bold">Sí</td>
                    <td className="px-6 py-3">PDF del packing list.</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 font-mono text-blue-600">transporte</td>
                    <td className="px-6 py-3 text-slate-400">No</td>
                    <td className="px-6 py-3">PDF del B/L, AWB o CMR.</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h3 className="font-semibold text-slate-900 mb-2">Ejemplo cURL</h3>
            <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto">
              <pre className="text-sm text-slate-300 font-mono">
{`curl -X POST "https://www.controladordocumentos.com/api/v1/analyze" \\
  -H "Authorization: Bearer sk_live_tu_clave" \\
  -F "factura=@/ruta/factura.pdf" \\
  -F "packing=@/ruta/packing.pdf"`}
              </pre>
            </div>
          </section>

          {/* ENDPOINT 2: COSTES */}
          <section>
            <div className="flex items-center gap-3 mb-4">
              <span className="bg-emerald-600 text-white text-xs font-bold px-2 py-1 rounded">POST</span>
              <h2 className="text-2xl font-bold text-slate-900 font-mono">/api/v1/audit-costs</h2>
            </div>
            <p className="text-slate-600 mb-6">
              Compara el presupuesto de un transitario con su factura final para detectar sobrecostes y cargos no pactados.
            </p>
            
            <h3 className="font-semibold text-slate-900 mb-2">Parámetros (FormData)</h3>
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden mb-6">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Campo</th>
                    <th className="px-6 py-3 font-semibold">Requerido</th>
                    <th className="px-6 py-3 font-semibold">Descripción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="px-6 py-3 font-mono text-emerald-600">presupuesto</td>
                    <td className="px-6 py-3 text-green-600 font-bold">Sí</td>
                    <td className="px-6 py-3">PDF de la cotización inicial.</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 font-mono text-emerald-600">factura</td>
                    <td className="px-6 py-3 text-green-600 font-bold">Sí</td>
                    <td className="px-6 py-3">PDF de la factura logística final.</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h3 className="font-semibold text-slate-900 mb-2">Ejemplo cURL</h3>
            <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto">
              <pre className="text-sm text-slate-300 font-mono">
{`curl -X POST "https://www.controladordocumentos.com/api/v1/audit-costs" \\
  -H "Authorization: Bearer sk_live_tu_clave" \\
  -F "presupuesto=@/ruta/presupuesto.pdf" \\
  -F "factura=@/ruta/factura.pdf"`}
              </pre>
            </div>
          </section>

          {/* ENDPOINT 3: SEGUROS */}
          <section>
            <div className="flex items-center gap-3 mb-4">
              <span className="bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded">POST</span>
              <h2 className="text-2xl font-bold text-slate-900 font-mono">/api/v1/verify-insurance</h2>
            </div>
            <p className="text-slate-600 mb-6">
              Verifica que el certificado de seguro cubre el valor real de la factura (regla del 110%) y que las cláusulas son las correctas.
            </p>
            
            <h3 className="font-semibold text-slate-900 mb-2">Parámetros (FormData)</h3>
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden mb-6">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Campo</th>
                    <th className="px-6 py-3 font-semibold">Requerido</th>
                    <th className="px-6 py-3 font-semibold">Descripción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="px-6 py-3 font-mono text-blue-600">factura</td>
                    <td className="px-6 py-3 text-green-600 font-bold">Sí</td>
                    <td className="px-6 py-3">PDF de la factura comercial.</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 font-mono text-blue-600">seguro</td>
                    <td className="px-6 py-3 text-green-600 font-bold">Sí</td>
                    <td className="px-6 py-3">PDF del certificado o póliza de seguro.</td>
                  </tr>
                </tbody>
              </table>
            </div>

          {/* ENDPOINT 4: CERTIFICADOS DE ORIGEN */}
          <section>
            <div className="flex items-center gap-3 mb-4">
              <span className="bg-amber-600 text-white text-xs font-bold px-2 py-1 rounded">POST</span>
              <h2 className="text-2xl font-bold text-slate-900 font-mono">/api/v1/verify-origin</h2>
            </div>
            <p className="text-slate-600 mb-6">
              Audita un certificado de origen de forma interna o compáralo con la factura comercial para validar referencias, exportadores y países de origen.
            </p>
            
            <h3 className="font-semibold text-slate-900 mb-2">Parámetros (FormData)</h3>
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden mb-6">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Campo</th>
                    <th className="px-6 py-3 font-semibold">Requerido</th>
                    <th className="px-6 py-3 font-semibold">Descripción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="px-6 py-3 font-mono text-amber-600">certificado</td>
                    <td className="px-6 py-3 text-green-600 font-bold">Sí</td>
                    <td className="px-6 py-3">PDF del certificado de origen (EUR.1, ATR, Form A).</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 font-mono text-amber-600">factura</td>
                    <td className="px-6 py-3 text-slate-400">No</td>
                    <td className="px-6 py-3">PDF de la factura comercial (activa la comparación).</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h3 className="font-semibold text-slate-900 mb-2">Ejemplo cURL</h3>
            <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto">
              <pre className="text-sm text-slate-300 font-mono">
{`curl -X POST "https://www.controladordocumentos.com/api/v1/verify-origin" \\
  -H "Authorization: Bearer sk_live_tu_clave" \\
  -F "certificado=@/ruta/certificado.pdf" \\
  -F "factura=@/ruta/factura.pdf"`}
              </pre>
            </div>
          </section>

            <h3 className="font-semibold text-slate-900 mb-2">Ejemplo cURL</h3>
            <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto">
              <pre className="text-sm text-slate-300 font-mono">
{`curl -X POST "https://www.controladordocumentos.com/api/v1/verify-insurance" \\
  -H "Authorization: Bearer sk_live_tu_clave" \\
  -F "factura=@/ruta/factura.pdf" \\
  -F "seguro=@/ruta/seguro.pdf"`}
              </pre>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}