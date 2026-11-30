import type { Lang } from "@/lib/language";

export function instruccionIdiomaPrompt(lang: Lang): string {
  if (lang === "en") {
    return "CRITICAL INSTRUCTION: You MUST output ALL text, notes, and explanations in ENGLISH. DO NOT use Spanish for any reason, even if the rest of the instructions are in Spanish.";
  }
  return "INSTRUCCIÓN CRÍTICA: Debes extraer los datos y generar todos los textos, notas y explicaciones en ESPAÑOL.";
}