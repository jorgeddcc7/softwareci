"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tools = [
  { nameEs: "Análisis Aduanero", nameEn: "Customs Analysis", href: "/analizar" },
  { nameEs: "Auditor de Costes", nameEn: "Cost Audit", href: "/auditor-logistico" },
  { nameEs: "Verificador de Seguros", nameEn: "Insurance Verifier", href: "/verificador-seguro" },
  { nameEs: "Certificados de Origen", nameEn: "Certificates of Origin", href: "/verificador-origen" },
];

export function NavTools() {
  const pathname = usePathname();
  const isEnglish = pathname.startsWith("/en");

  return (
    <div className="border-t border-border bg-slate-50/50 w-full overflow-hidden">
      <div className="max-w-6xl mx-auto px-6 flex items-center md:justify-center overflow-x-auto no-scrollbar">
        {tools.map((tool) => {
          const fullHref = isEnglish ? `/en${tool.href}` : tool.href;
          const isActive = pathname === fullHref || pathname.startsWith(`${fullHref}/`);
          
          return (
            <Link
              key={tool.href}
              href={fullHref}
              className={`py-3.5 px-4 md:px-6 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                isActive
                  ? "border-primary text-primary bg-primary-light/30"
                  : "border-transparent text-muted hover:text-foreground hover:bg-slate-100/50"
              }`}
            >
              {isEnglish ? tool.nameEn : tool.nameEs}
            </Link>
          );
        })}
      </div>
    </div>
  );
}