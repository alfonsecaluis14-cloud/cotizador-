import type { Metadata } from "next";
import { ClipboardList, Clock, UserCheck, Users } from "lucide-react";
import { crearClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin" };

export default async function InicioAdmin() {
  const supabase = await crearClienteServidor();
  const contar = (tabla: string, columna?: string, valor?: string) => {
    let consulta = supabase.from(tabla).select("*", { count: "exact", head: true });
    if (columna && valor) consulta = consulta.eq(columna, valor);
    return consulta.then(({ count }) => count ?? 0);
  };
  const [pendientes, tecnicos, clientes, trabajos] = await Promise.all([
    contar("tech_profiles", "status", "pending"),
    contar("profiles", "role", "tech"),
    contar("profiles", "role", "client"),
    contar("jobs"),
  ]);

  const tarjetas = [
    { titulo: "Técnicos por aprobar", valor: pendientes, Icono: Clock, destacado: pendientes > 0 },
    { titulo: "Técnicos registrados", valor: tecnicos, Icono: UserCheck },
    { titulo: "Clientes registrados", valor: clientes, Icono: Users },
    { titulo: "Trabajos", valor: trabajos, Icono: ClipboardList },
  ];

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Panel de administración</h1>
      <ul className="grid grid-cols-2 gap-3">
        {tarjetas.map(({ titulo, valor, Icono, destacado }) => (
          <li
            key={titulo}
            className={`rounded-xl border p-4 shadow-sm ${destacado ? "border-warning/50 bg-amber-50" : "bg-card"}`}
          >
            <Icono className="size-5 text-primary" aria-hidden="true" />
            <p className="mt-2 text-3xl font-extrabold">{valor}</p>
            <p className="text-sm text-muted-foreground">{titulo}</p>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">
        La aprobación de técnicos, el catálogo, las recargas y la configuración llegan en las próximas etapas.
      </p>
    </div>
  );
}
