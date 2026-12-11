"use client";

import { usePathname, useRouter } from "next/navigation";

const ROUTE_MAP: Record<string, string> = {
  "/": "/en",
  "/en": "/",
  "/precios": "/en/pricing",
  "/en/pricing": "/precios",
  "/seguridad": "/en/security",
  "/en/security": "/seguridad",
  "/analizar": "/en/analizar",
  "/en/analizar": "/analizar",
  "/auditor-logistico": "/en/auditor-logistico",
  "/en/auditor-logistico": "/auditor-logistico",
  "/verificador-seguro": "/en/verificador-seguro",
  "/en/verificador-seguro": "/verificador-seguro",
  "/verificador-origen": "/en/verificador-origen",
  "/en/verificador-origen": "/verificador-origen",
};

function getSwitchTarget(pathname: string): { target: string; label: string } {
  if (ROUTE_MAP[pathname]) {
    const isEn = pathname.startsWith("/en");
    return { target: ROUTE_MAP[pathname], label: isEn ? "ES" : "EN" };
  }
  if (pathname.startsWith("/en/")) {
    return { target: pathname.replace("/en", ""), label: "ES" };
  }
  return { target: `/en${pathname}`, label: "EN" };
}

export function LanguageSwitcher() {
  const pathname = usePathname();
  const router = useRouter();
  const { target, label } = getSwitchTarget(pathname);
  const currentLang = label === "EN" ? "ES" : "EN";

  function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    document.cookie = `locale=${label.toLowerCase()}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    router.push(target);
  }

  return (
    <button
      onClick={handleClick}
      className="text-sm text-muted hover:text-foreground transition-colors"
    >
      <span className="font-semibold text-foreground">{currentLang}</span>
      <span className="mx-1 text-border">·</span>
      <span>{label}</span>
    </button>
  );
}