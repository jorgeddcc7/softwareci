export type Lang = "es" | "en";

export function normalizarIdioma(value: unknown): Lang | null {
  if (typeof value !== "string") return null;
  const idioma = value.trim().toLowerCase();
  if (idioma === "es" || idioma.startsWith("es-")) return "es";
  if (idioma === "en" || idioma.startsWith("en-")) return "en";
  return null;
}

export function obtenerIdioma(formData: FormData, acceptLanguage: string | null): Lang {
  const idiomaForm = normalizarIdioma(formData.get("lang"));
  if (idiomaForm) return idiomaForm;

  if (acceptLanguage) {
    const idiomas = acceptLanguage.split(",").map((item) => item.split(";")[0].trim());
    for (const idioma of idiomas) {
      const normalizado = normalizarIdioma(idioma);
      if (normalizado) return normalizado;
    }
  }
  return "es";
}