import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { useQuincena } from "../contexto";
import { animo, calcular, type Animo, type Calculo } from "../logica/calculo";
import { diasEntre, fechaLarga, sumarDias } from "../logica/fechas";
import { ir } from "../ruta";
import { useExportar } from "../ui/copia";
import { useInstalar } from "../ui/instalar";
import { Boton } from "../ui/piezas";

export function mensaje(c: Calculo, a: Animo, $: (n: number) => string): string {
  const manana =
    c.limiteManana === null ? "Mañana cobras." : c.limiteManana > 0 ? `Mañana tu límite es ${$(c.limiteManana)}.` : "";
  const sinDinero = c.libre < 0 ? `Te faltan ${$(-c.libre)} para llegar a tu cobro.` : "Ya usaste el dinero libre de esta quincena.";
  if (a === "falta") return "Tus pagos y gastos suman más de lo que tienes hasta tu cobro.";
  if (a === "pasado") return `Hoy te pasaste un poco. ${c.libre < 0 ? sinDinero : manana || sinDinero}`;
  if (c.limiteHoy === 0) return "Ya usaste el dinero libre de esta quincena.";
  if (c.teQuedaHoy === 0) return `Llegaste a tu límite de hoy. ${manana || sinDinero}`;
  if (a === "cerca") return "Ya casi llegas a tu límite de hoy.";
  if (c.gastadoHoy > 0) return `Llevas ${$(c.gastadoHoy)} de ${$(c.limiteHoy)}.`;
  return c.limiteManana === null ? "Es para hoy completo. Mañana cobras." : "Es para todo el día de hoy.";
}

/** El número ocupa el ancho disponible sin partirse, desde 360 px. El símbolo va más chico. */
function tamano(cifra: string, simbolo: string): string {
  const ancho = (cifra.length - simbolo.length) * 0.58 + simbolo.length * 0.27;
  return `min(${(84 / ancho).toFixed(1)}vw, ${(20.5 / ancho).toFixed(2)}rem, 6.6rem)`;
}

export function Hoy() {
  const { q, hoy, pais, $ } = useQuincena();
  const c = calcular(q, hoy, pais.paso);
  const a = animo(c);
  const calido = a !== "bien";
  const cifra = $(a === "falta" ? c.falta : c.teQuedaHoy);
  // El panel se vacía a medida que se gasta el límite del día.
  const lleno = c.limiteHoy > 0 && a !== "falta" ? (c.teQuedaHoy / c.limiteHoy) * 100 : 0;

  return (
    <main className="mx-auto max-w-md">
      <section
        className={`relative isolate flex min-h-[43dvh] flex-col overflow-hidden rounded-b-[2.5rem] px-5 pt-[calc(env(safe-area-inset-top)+1.1rem)] pb-7 ${calido ? "bg-miel text-tostado" : "bg-brote text-hondo"}`}
      >
        <div aria-hidden className={`absolute inset-x-0 bottom-0 -z-10 transition-[height] duration-700 ${calido ? "bg-ambar" : "bg-hoja"}`} style={{ height: `${lleno}%` }} />
        <p className="text-lg font-semibold">
          {c.dias === 1 ? "Mañana cobras" : `Faltan ${c.dias} días para cobrar`}
        </p>
        <div className="my-auto py-3">
          <h1 className="text-2xl font-semibold">{a === "falta" ? "Te faltan" : "Te queda hoy"}</h1>
          <p className="cifra -ml-0.5 whitespace-nowrap font-extrabold leading-none tracking-[-0.04em]" style={{ fontSize: tamano(cifra, pais.simbolo) }} data-prueba="cifra">
            <span className="text-[0.42em] tracking-normal">{pais.simbolo}</span>{cifra.slice(pais.simbolo.length)}
          </p>
        </div>
        <p className="text-xl leading-snug" data-prueba="mensaje">{mensaje(c, a, $)}</p>
      </section>

      <div className="grid gap-6 px-5 pt-5 pb-8">
        <Boton className="min-h-[4.25rem] text-xl" onClick={() => ir("/anotar")}><Plus aria-hidden strokeWidth={2.75} /> Anotar gasto</Boton>
        <Barra inicio={q.inicio} fin={q.proximoCobro} hoy={hoy}>
          {c.libre >= 0 ? <>Tienes <strong className="cifra">{$(c.libre)}</strong> para gastar hasta el {fechaLarga(q.proximoCobro)}</> : <>Tu próximo cobro es el {fechaLarga(q.proximoCobro)}</>}
        </Barra>
        {a === "falta" && <Boton tono="claro" onClick={() => ir("/quincena")}>Revisar mis pagos</Boton>}
        <Sugerencia />
      </div>
    </main>
  );
}

function Barra({ inicio, fin, hoy, children }: { inicio: string; fin: string; hoy: string; children: ReactNode }) {
  const total = diasEntre(inicio, fin);
  const van = diasEntre(inicio, hoy);
  return (
    <section aria-label="Tu quincena">
      <p className="flex justify-between font-semibold"><span>Tu quincena</span><span>Día {van + 1} de {total}</span></p>
      <div aria-hidden className="mt-2.5 flex h-9 items-end gap-[3px]">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} title={fechaLarga(sumarDias(inicio, i))} className={`flex-1 rounded-[5px] ${i < van ? "h-6 bg-hoja" : i === van ? "h-9 bg-verde" : "h-6 bg-masa ring-1 ring-inset ring-linea"}`} />
        ))}
      </div>
      <p className="mt-2.5 text-suave">{children}</p>
    </section>
  );
}

/** Una sola sugerencia a la vez, y solo después de que la persona ya usó la app. */
function Sugerencia() {
  const { estado, hoy, guardar } = useQuincena();
  const { forma, instalar } = useInstalar();
  const exportar = useExportar();
  const { avisos, quincenas } = estado;
  const gastos = quincenas.reduce((n, x) => n + x.gastos.length, 0);
  const anotar = (cambio: Partial<typeof avisos>) => guardar((e) => ({ ...e, avisos: { ...e.avisos, ...cambio } }));
  const hace = (f: string | null) => (f ? diasEntre(f, hoy) : Infinity);

  if (gastos >= 1 && !avisos.instalarOculto && forma !== "instalada")
    return (
      <Tarjeta titulo="Ten Rinde a la mano" cerrar={() => anotar({ instalarOculto: true })}>
        <p>{TEXTO_INSTALAR[forma]}</p>
        {forma === "boton" && <Boton tono="claro" onClick={instalar}>Instalar Rinde</Boton>}
      </Tarjeta>
    );
  if (gastos >= 5 && hace(avisos.ultimaCopia) >= 15 && hace(avisos.copiaPospuesta) >= 7)
    return (
      <Tarjeta titulo="Guarda una copia" cerrar={() => anotar({ copiaPospuesta: hoy })}>
        <p>Tus datos viven solo en este teléfono. Si lo pierdes o lo cambias, con una copia los recuperas.</p>
        <Boton tono="claro" onClick={exportar}>Guardar copia</Boton>
      </Tarjeta>
    );
  return null;
}

export const TEXTO_INSTALAR = {
  boton: "Instálala en tu teléfono y ábrela como cualquier app, incluso sin internet.",
  iphone: "En Safari, toca el botón Compartir y luego “Agregar a inicio”.",
  menu: "En el menú de tu navegador (los tres puntos), busca “Instalar app” o “Agregar a la pantalla principal”.",
  instalada: "Ya la tienes instalada.",
};

function Tarjeta({ titulo, cerrar, children }: { titulo: string; cerrar: () => void; children: ReactNode }) {
  return (
    <section className="grid gap-3 border-t border-linea pt-5">
      <h2 className="text-xl font-bold">{titulo}</h2>
      {children}
      <Boton tono="texto" className="min-h-12" onClick={cerrar}>Ahora no</Boton>
    </section>
  );
}
