import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Marca } from "@/components/Marca";
import { AvisoConfiguracion } from "@/components/AvisoConfiguracion";
import { otpPorWhatsApp, supabaseConfigurado } from "@/lib/supabase/config";
import { FormularioEntrar } from "./FormularioEntrar";

export const metadata: Metadata = { title: "Entrar" };

export default function Entrar() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-[calc(1rem+env(safe-area-inset-top))] pb-10">
      <div className="flex h-14 items-center justify-between">
        <Link href="/" className="-ml-2 inline-flex items-center gap-1 rounded-md p-2 text-sm font-semibold text-muted-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" /> Volver
        </Link>
      </div>
      <div className="mt-4 mb-8">
        <Marca />
        <h1 className="mt-6 text-3xl font-extrabold tracking-tight">Entra con tu celular</h1>
        <p className="mt-2 text-muted-foreground">
          Te enviamos un código para confirmar que el número es tuyo. Si es tu primera vez, se crea tu cuenta.
        </p>
      </div>
      {supabaseConfigurado ? <FormularioEntrar whatsapp={otpPorWhatsApp} /> : <AvisoConfiguracion />}
    </main>
  );
}
