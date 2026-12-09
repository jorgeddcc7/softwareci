"use client";

import { useState } from "react";

export function GuiaSeguroForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/guia-seguro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Algo falló. Inténtalo de nuevo.");
        setLoading(false);
        return;
      }

      setSent(true);
    } catch {
      setError("Algo falló. Inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="p-8 bg-green-50 border border-green-200 rounded-2xl text-center shadow-sm">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 text-green-600">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
        </div>
        <p className="text-xl font-bold text-slate-900 mb-2">¡Listo! Revisa tu email</p>
        <p className="text-sm text-slate-600">
          Te hemos enviado la guía a <strong>{email}</strong>. Si no lo ves en unos minutos, mira en la carpeta de spam.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white p-8 border border-slate-200 rounded-2xl shadow-lg max-w-xl mx-auto">
      <div className="text-center mb-6">
        <h3 className="text-xl font-bold text-slate-900 mb-2">Descarga la guía en PDF</h3>
        <p className="text-sm text-slate-500">Sin registro. Solo dinos dónde enviártela.</p>
      </div>
      
      <div className="space-y-4">
        <div>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tu@empresa.com"
            disabled={loading}
            className="w-full px-4 py-3 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
          />
        </div>

        {error && <p className="text-sm text-red-600 text-center">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full px-6 py-3.5 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 transition-all disabled:opacity-50 text-base shadow-md"
        >
          {loading ? "Enviando..." : "Descargar guía gratuita →"}
        </button>
        <p className="text-xs text-slate-400 text-center">
          Odiamos el spam. Solo te enviaremos la guía y, si quieres, algún consejo útil sobre seguros.
        </p>
      </div>
    </form>
  );
}