import Link from "next/link";

export const metadata = {
  title: "Documentación de la API | Controlador de Documentos",
  description: "Aprende a integrar nuestra API de análisis aduanero en tu ERP o TMS.",
};

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-slate-900 mb-4 tracking-tight">API de Análisis Aduanero</h1>
          <p className="text-lg text-slate-600 leading-relaxed">
            Integra nuestra inteligencia artificial en tu TMS o ERP para automatizar la validación documental. 
            Envía la factura, el packing list y el documento de transporte (opcional) y recibe un JSON con todas las discrepancias detectadas.
          </p>
        </div>

        <div className="space-y-12">
          {/* Sección 1 */}
          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4 border-b border-slate-200 pb-2">1. Autenticación</h2>
            <p className="text-slate-600 mb-4">
              Todas las peticiones a la API deben incluir tu clave secreta en la cabecera <code className="bg-slate-200 px-1.5 py-0.5 rounded text-sm text-slate-800">Authorization</code>.
            </p>
            <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto">
              <pre className="text-sm text-slate-300 font-mono">
                <code>Authorization: Bearer sk_live_tu_clave_secreta_aqui</code>
              </pre>
            </div>
            <p className="text-sm text-slate-500 mt-2">
              * Puedes generar y revocar tus claves desde tu <Link href="/cuenta/api" className="text-blue-600 underline">panel de desarrollador</Link>. No compartas esta clave en el frontend de tu aplicación.
            </p>
          </section>

          {/* Sección 2 */}
          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4 border-b border-slate-200 pb-2">2. Endpoint</h2>
            <p className="text-slate-600 mb-4">
              Las peticiones deben ser de tipo <code className="bg-slate-200 px-1.5 py-0.5 rounded text-sm">POST</code> utilizando el formato <code className="bg-slate-200 px-1.5 py-0.5 rounded text-sm">multipart/form-data</code>.
            </p>
            <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto">
              <pre className="text-sm text-emerald-400 font-mono">
                <code>POST https://www.controladordocumentos.com/api/v1/analyze</code>
              </pre>
            </div>
          </section>

          {/* Sección 3 */}
          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4 border-b border-slate-200 pb-2">3. Parámetros de la petición</h2>
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Campo</th>
                    <th className="px-6 py-3 font-semibold">Tipo</th>
                    <th className="px-6 py-3 font-semibold">Requerido</th>
                    <th className="px-6 py-3 font-semibold">Descripción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="px-6 py-4 font-mono text-blue-600">factura</td>
                    <td className="px-6 py-4">File (PDF)</td>
                    <td className="px-6 py-4 text-green-600 font-bold">Sí</td>
                    <td className="px-6 py-4">El PDF de la factura comercial.</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-4 font-mono text-blue-600">packing</td>
                    <td className="px-6 py-4">File (PDF)</td>
                    <td className="px-6 py-4 text-green-600 font-bold">Sí</td>
                    <td className="px-6 py-4">El PDF del packing list.</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-4 font-mono text-blue-600">transporte</td>
                    <td className="px-6 py-4">File (PDF)</td>
                    <td className="px-6 py-4 text-slate-400">No</td>
                    <td className="px-6 py-4">B/L, AWB o CMR. Si no se envía, el análisis se hace sin él.</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-sm text-slate-500 mt-4">
              El tamaño máximo por archivo es de 15MB. La API solo acepta documentos en formato PDF.
            </p>
          </section>

          {/* Sección 4 */}
          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4 border-b border-slate-200 pb-2">4. Ejemplo de llamada (cURL)</h2>
            <p className="text-slate-600 mb-4">
              Si quieres probarlo desde tu terminal antes de programarlo, este es el comando:
            </p>
            <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto">
              <pre className="text-sm text-slate-300 font-mono">
{`curl -X POST "https://www.controladordocumentos.com/api/v1/analyze" \\
  -H "Authorization: Bearer sk_live_tu_clave" \\
  -F "factura=@/ruta/a/tu/factura.pdf" \\
  -F "packing=@/ruta/a/tu/packing.pdf"`}
              </pre>
            </div>
          </section>

          {/* Sección 5 */}
          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4 border-b border-slate-200 pb-2">5. Respuesta (JSON)</h2>
            <p className="text-slate-600 mb-4">
              La API devolverá un objeto JSON con el resultado global del análisis y un array detallado con cada una de las validaciones (errores y advertencias).
            </p>
            <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto">
              <pre className="text-sm text-slate-300 font-mono">
{`{
  "success": true,
  "resultado_global": "no_apto",
  "factura": { ... },
  "packing": { ... },
  "transporte": null,
  "validaciones": [
    {
      "regla": "INV-PL-030",
      "descripcion": "Número de bultos: factura vs packing list",
      "resultado": "discrepancia",
      "severidad": "alta",
      "nota": "La factura indica 25 bultos, el packing list indica 24.",
      "accion_sugerida": "Verificar con el proveedor el número correcto de bultos."
    }
  ]
}`}
              </pre>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}