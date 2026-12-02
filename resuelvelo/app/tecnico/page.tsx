import type { Metadata } from "next";
import { BadgeCheck, Ban, Clock, Wallet } from "lucide-react";
import { obtenerUsuario } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { formatearPesos, primerNombre } from "@/lib/formato";

export const metadata: Metadata = { title: "Inicio" };

type Estado = "pending" | "approved" | "rejected" | "suspended";

const ESTADOS: Record<Estado, { titulo: string; texto: string; Icono: typeof Clock; clase: string }> = {
  pending: {
    titulo: "Tu cuenta está pendiente de aprobación",
    texto:
      "Muy pronto podrás subir tu cédula (ambos lados), una selfie y elegir tus categorías y tu zona. Te avisamos cuando estés aprobado.",
    Icono: Clock,
    clase: "border-warning/40 bg-amber-50 text-amber-950",
  },
  approved: {
    titulo: "¡Estás aprobado!",
    texto: "Pronto podrás ponerte disponible y recibir trabajos cerca de ti.",
    Icono: BadgeCheck,
    clase: "border-success/40 bg-green-50 text-green-950",
  },
  rejected: {
    titulo: "Tu solicitud no fue aprobada",
    texto: "Escríbenos por WhatsApp si crees que es un error.",
    Icono: Ban,
    clase: "border-destructive/40 bg-red-50 text-red-950",
  },
  suspended: {
    titulo: "Tu cuenta está suspendida",
    texto: "Por ahora no recibes trabajos. Escríbenos por WhatsApp para más detalles.",
    Icono: Ban,
    clase: "border-destructive/40 bg-red-50 text-red-950",
  },
};

export default async function InicioTecnico() {
  const usuario = await obtenerUsuario();
  const supabase = await crearClienteServidor();
  const [{ data: ficha }, { data: monedero }] = await Promise.all([
    supabase.from("tech_profiles").select("status").maybeSingle<{ status: Estado }>(),
    supabase.from("wallets").select("balance").maybeSingle<{ balance: number }>(),
  ]);
  const estado = ESTADOS[ficha?.status ?? "pending"];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-muted-foreground">Hola{usuario?.nombre ? `, ${primerNombre(usuario.nombre)}` : ""} 👋</p>
        <h1 className="text-3xl font-extrabold tracking-tight">Tu panel de técnico</h1>
      </div>

      <section className={`flex gap-3 rounded-xl border-2 p-4 ${estado.clase}`}>
        <estado.Icono className="mt-0.5 size-6 shrink-0" aria-hidden="true" />
        <div>
          <h2 className="font-bold">{estado.titulo}</h2>
          <p className="mt-1 text-sm">{estado.texto}</p>
        </div>
      </section>

      <section className="flex items-center gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <Wallet className="size-6" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-sm text-muted-foreground">Saldo del monedero</h2>
          <p className="text-2xl font-extrabold">{formatearPesos(monedero?.balance ?? 0)}</p>
          <p className="text-xs text-muted-foreground">Necesitas al menos RD$500 para recibir trabajos.</p>
        </div>
      </section>
    </div>
  );
}
