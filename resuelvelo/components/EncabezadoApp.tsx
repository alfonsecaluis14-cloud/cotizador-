import Link from "next/link";
import { Marca } from "@/components/Marca";
import { BotonSalir } from "@/components/BotonSalir";

/** Barra de arriba de las áreas Cliente, Técnico y Admin. */
export function EncabezadoApp({ inicio, etiqueta }: { inicio: string; etiqueta?: string }) {
  return (
    <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-16 max-w-2xl items-center justify-between gap-3 px-4">
        <Link href={inicio} className="flex items-center gap-2" aria-label="Ir al inicio">
          <Marca />
          {etiqueta ? (
            <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-bold text-secondary-foreground">
              {etiqueta}
            </span>
          ) : null}
        </Link>
        <BotonSalir />
      </div>
    </header>
  );
}
