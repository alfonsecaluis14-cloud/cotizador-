import { CalendarCheck, ListChecks, Settings, Sun } from "lucide-react";
import { useApp } from "./contexto";
import { Ajustes, AjusteDetalle } from "./pantallas/Ajustes";
import { Anotar } from "./pantallas/Anotar";
import { Empezar, NuevaQuincena } from "./pantallas/Empezar";
import { Hoy } from "./pantallas/Hoy";
import { MiQuincena } from "./pantallas/MiQuincena";
import { Resumen } from "./pantallas/Resumen";
import { Reto } from "./pantallas/Reto";
import { useRuta } from "./ruta";

const MENU = [
  { ruta: "/", texto: "Hoy", Icono: Sun },
  { ruta: "/quincena", texto: "Mi quincena", Icono: ListChecks },
  { ruta: "/reto", texto: "Reto", Icono: CalendarCheck },
  { ruta: "/ajustes", texto: "Ajustes", Icono: Settings },
];

export function App() {
  const { estado, hoy } = useApp();
  const ruta = useRuta();

  const q = estado.quincenas.at(-1);
  if (!estado.config || !q) return <Empezar />;

  const terminada = hoy >= q.proximoCobro;
  if (ruta === "/anotar") return <Anotar />;
  if (ruta.startsWith("/gasto/") && q.gastos.some((g) => g.id === ruta.slice(7))) return <Anotar key={ruta} id={ruta.slice(7)} />;
  if (ruta.startsWith("/ajustes/")) return <AjusteDetalle key={ruta} cual={ruta.slice(9)} />;
  if (terminada && ruta.startsWith("/nueva")) return <NuevaQuincena />;

  const pantalla =
    ruta === "/quincena" ? <MiQuincena /> : ruta === "/reto" ? <Reto /> : ruta === "/ajustes" ? <Ajustes /> : terminada ? <Resumen /> : <Hoy />;
  const activa = MENU.some((m) => m.ruta === ruta) ? ruta : "/";

  return (
    <>
      <div className="pb-[calc(env(safe-area-inset-bottom)+4.5rem)]">{pantalla}</div>
      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-10 border-t border-linea bg-crema pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto grid max-w-md grid-cols-4">
          {MENU.map(({ ruta: r, texto, Icono }) => (
            <li key={r}>
              <a href={`#${r}`} aria-current={activa === r ? "page" : undefined} className="group flex h-[4.25rem] flex-col items-center justify-center gap-0.5 text-[0.8rem] font-semibold text-suave aria-[current=page]:text-hondo">
                <span className="grid h-8 w-14 place-items-center rounded-full group-aria-[current=page]:bg-hoja"><Icono aria-hidden size={23} /></span>
                {texto}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
