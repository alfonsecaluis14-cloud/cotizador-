import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { IconoCategoria } from "@/components/IconoCategoria";
import { obtenerUsuario } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { formatearPesos, primerNombre } from "@/lib/formato";

export const metadata: Metadata = { title: "Inicio" };

type Categoria = {
  id: string;
  name: string;
  icon: string | null;
  services: { pricing_type: "fixed" | "quote" | "diagnosis"; base_price: number | null }[];
};

export default async function InicioCliente() {
  const usuario = await obtenerUsuario();
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, icon, services(pricing_type, base_price)")
    .eq("active", true)
    .eq("services.active", true)
    .order("sort_order")
    .returns<Categoria[]>();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-muted-foreground">Hola{usuario?.nombre ? `, ${primerNombre(usuario.nombre)}` : ""} 👋</p>
        <h1 className="text-3xl font-extrabold tracking-tight">¿Qué necesitas?</h1>
      </div>

      <p className="flex items-start gap-2 rounded-xl bg-secondary p-4 text-sm text-secondary-foreground">
        <Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        Muy pronto podrás pedir tu servicio desde aquí, con el precio claro antes de confirmar.
      </p>

      {error ? (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-destructive">
          No pudimos cargar los servicios. Revisa que las migraciones y los datos iniciales estén en Supabase.
        </p>
      ) : (
        <ul className="grid gap-3">
          {(data ?? []).map((categoria) => {
            const precios = categoria.services
              .filter((s) => s.pricing_type !== "quote" && s.base_price != null)
              .map((s) => Number(s.base_price));
            const desde = precios.length ? Math.min(...precios) : null;
            return (
              <li key={categoria.id} className="flex items-center gap-4 rounded-xl border bg-card p-4 shadow-sm">
                <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  <IconoCategoria nombre={categoria.icon} className="size-7" />
                </span>
                <span>
                  <span className="block text-lg font-bold">{categoria.name}</span>
                  <span className="block text-sm text-muted-foreground">
                    {categoria.services.length} servicios{desde != null ? ` · desde ${formatearPesos(desde)}` : ""}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
