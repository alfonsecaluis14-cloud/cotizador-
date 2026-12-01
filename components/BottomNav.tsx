"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  {
    href: "/",
    texto: "Nueva",
    icono: <path d="M12 5v14M5 12h14" />,
  },
  {
    href: "/historial",
    texto: "Historial",
    icono: (
      <>
        <path d="M8 6h13M8 12h13M8 18h13" />
        <path d="M3 6h.01M3 12h.01M3 18h.01" />
      </>
    ),
  },
  {
    href: "/negocio",
    texto: "Mi negocio",
    icono: (
      <>
        <path d="M3 21h18M5 21V7l7-4 7 4v14" />
        <path d="M9 21v-6h6v6" />
      </>
    ),
  },
];

export function BottomNav({ bloqueada }: { bloqueada: boolean }) {
  const ruta = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-md">
        {TABS.map((t) => {
          const activa = t.href === "/" ? ruta === "/" : ruta.startsWith(t.href) || (t.href === "/historial" && ruta.startsWith("/cotizacion"));
          const deshabilitada = bloqueada && t.href !== "/negocio";
          return (
            <Link
              key={t.href}
              href={deshabilitada ? "/negocio" : t.href}
              aria-current={activa ? "page" : undefined}
              aria-disabled={deshabilitada}
              className={`flex h-16 flex-1 flex-col items-center justify-center gap-0.5 text-[13px] font-semibold ${
                activa ? "text-primario" : "text-slate-500"
              } ${deshabilitada ? "opacity-40" : ""}`}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                {t.icono}
              </svg>
              {t.texto}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
