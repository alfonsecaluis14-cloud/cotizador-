import Link from "next/link";
import { BadgeCheck, Droplets, MapPin, Receipt, Snowflake, Star, Zap } from "lucide-react";
import { Marca } from "@/components/Marca";
import { Button } from "@/components/ui/button";

const CATEGORIAS = [
  { nombre: "Aire acondicionado", detalle: "Mantenimiento, diagnóstico e instalación", Icono: Snowflake },
  { nombre: "Plomería", detalle: "Fugas, destapes, bombas, tinacos y cisternas", Icono: Droplets },
  { nombre: "Electricidad", detalle: "Breakers, tomas, lámparas, paneles e inversores", Icono: Zap },
];

const PASOS = [
  { titulo: "Pide en 3 toques", texto: "Elige el servicio, describe el problema y pon tu dirección." },
  { titulo: "Ve el precio antes", texto: "Precio fijo o cotizaciones de varios técnicos. Tú decides." },
  { titulo: "Síguelo en el mapa", texto: "Ve a tu técnico en camino, chatea y califica al terminar." },
];

const GARANTIAS = [
  { Icono: BadgeCheck, texto: "Técnicos verificados con cédula y selfie" },
  { Icono: Receipt, texto: "Precios claros, sin sorpresas" },
  { Icono: MapPin, texto: "Tu técnico en el mapa cuando va en camino" },
  { Icono: Star, texto: "Calificaciones reales de otros clientes" },
];

export default function Inicio() {
  return (
    <main className="flex flex-1 flex-col">
      <header className="mx-auto flex h-16 w-full max-w-2xl items-center justify-between px-4 pt-[env(safe-area-inset-top)]">
        <Marca />
        <Button asChild variant="outline" size="sm">
          <Link href="/entrar">Entrar</Link>
        </Button>
      </header>

      <section className="mx-auto w-full max-w-2xl px-4 pt-6 pb-10">
        <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-sm font-semibold text-secondary-foreground">
          <MapPin className="size-4" aria-hidden="true" /> Gran Santo Domingo
        </p>
        <h1 className="text-4xl leading-tight font-extrabold tracking-tight text-balance">
          Técnicos verificados para tu casa, con precio claro.
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Pide un técnico de aire acondicionado, plomería o electricidad. Sabes cuánto cuesta antes de confirmar y lo
          sigues en el mapa cuando va en camino.
        </p>
        <Button asChild size="lg" className="mt-7 w-full sm:w-auto">
          <Link href="/entrar">Pedir técnico</Link>
        </Button>
      </section>

      <section aria-labelledby="titulo-servicios" className="bg-secondary/60 py-10">
        <div className="mx-auto max-w-2xl px-4">
          <h2 id="titulo-servicios" className="text-2xl font-bold">
            ¿Qué necesitas resolver?
          </h2>
          <ul className="mt-5 grid gap-3">
            {CATEGORIAS.map(({ nombre, detalle, Icono }) => (
              <li key={nombre}>
                <Link
                  href="/entrar"
                  className="flex items-center gap-4 rounded-xl border bg-card p-4 shadow-sm transition-colors hover:border-primary"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Icono className="size-6" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-lg font-bold">{nombre}</span>
                    <span className="block text-sm text-muted-foreground">{detalle}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="titulo-como" className="mx-auto w-full max-w-2xl px-4 py-10">
        <h2 id="titulo-como" className="text-2xl font-bold">
          Cómo funciona
        </h2>
        <ol className="mt-5 grid gap-4">
          {PASOS.map((paso, i) => (
            <li key={paso.titulo} className="flex gap-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
                {i + 1}
              </span>
              <span>
                <span className="block text-lg font-bold">{paso.titulo}</span>
                <span className="block text-muted-foreground">{paso.texto}</span>
              </span>
            </li>
          ))}
        </ol>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2">
          {GARANTIAS.map(({ Icono, texto }) => (
            <li key={texto} className="flex items-center gap-3 rounded-lg border p-3">
              <Icono className="size-5 shrink-0 text-primary" aria-hidden="true" />
              <span className="text-sm font-medium">{texto}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-primary py-10 text-primary-foreground">
        <div className="mx-auto max-w-2xl px-4">
          <h2 className="text-2xl font-bold">¿Eres técnico?</h2>
          <p className="mt-2 text-primary-foreground/90">
            Recibe trabajos cerca de ti sin salir a buscar clientes. Tú eliges cuándo trabajar y solo pagas 12% por
            trabajo completado.
          </p>
          <Button asChild variant="secondary" size="lg" className="mt-5 w-full sm:w-auto">
            <Link href="/entrar">Registrarme como técnico</Link>
          </Button>
        </div>
      </section>

      <footer className="mx-auto w-full max-w-2xl px-4 py-8 pb-[calc(2rem+env(safe-area-inset-bottom))] text-sm text-muted-foreground">
        © 2026 Resuélvelo · Santo Domingo, República Dominicana
      </footer>
    </main>
  );
}
