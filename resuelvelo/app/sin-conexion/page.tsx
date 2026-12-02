import type { Metadata } from "next";
import { WifiOff } from "lucide-react";
import { Marca } from "@/components/Marca";
import { BotonReintentar } from "./BotonReintentar";

export const metadata: Metadata = { title: "Sin conexión" };

/** La guarda el service worker: se muestra cuando no hay internet. */
export default function SinConexion() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-5 px-6 py-10 text-center">
      <Marca />
      <WifiOff className="size-14 text-muted-foreground" aria-hidden="true" />
      <h1 className="text-2xl font-bold">No hay conexión</h1>
      <p className="text-muted-foreground">
        Revisa tus datos o el WiFi. Cuando vuelva la señal, toca el botón para seguir donde ibas.
      </p>
      <BotonReintentar />
    </main>
  );
}
