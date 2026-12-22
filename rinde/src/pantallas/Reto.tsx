import { Check } from "lucide-react";
import { hoyEs, useApp } from "../contexto";
import { hechaHoy, racha, TAREAS } from "../logica/reto";
import { Boton, Titulo } from "../ui/piezas";

export function Reto() {
  const { estado, hoy, guardar } = useApp();
  const { reto } = estado;
  const hecha = hechaHoy(reto, hoy);
  const completo = reto.hechas.length >= TAREAS.length;
  const n = hecha ? reto.hechas.length - 1 : reto.hechas.length;
  const seguidos = racha(reto, hoy);
  const tarea = TAREAS[Math.min(n, TAREAS.length - 1)];

  const marcar = () => {
    const dia = hoyEs();
    void guardar((e) => (hechaHoy(e.reto, dia) || e.reto.hechas.length >= TAREAS.length ? e : { ...e, reto: { hechas: [...e.reto.hechas, dia] } }));
  };

  return (
    <main className="mx-auto grid max-w-md gap-7 px-5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-8">
      <header>
        <Titulo>Reto de 15 días</Titulo>
        <p className="mt-1 text-suave">Una tarea corta cada día, a tu ritmo.</p>
      </header>

      <div>
        <ol aria-label={`${reto.hechas.length} de ${TAREAS.length} tareas hechas`} className="grid grid-cols-5 gap-2">
          {TAREAS.map((t, i) => {
            const lista = i < reto.hechas.length;
            const actual = i === n && !completo && !hecha;
            return (
              <li key={t.titulo} aria-label={`Día ${i + 1}${lista ? ", hecho" : ""}`} className={`grid h-12 place-items-center rounded-2xl text-lg font-bold ${lista ? "bg-verde text-white" : actual ? "border-2 border-verde bg-brote" : "bg-masa text-suave"}`}>
                {lista ? <Check aria-hidden strokeWidth={3} /> : i + 1}
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-lg font-semibold" data-prueba="racha">
          {seguidos > 0 ? `Racha: ${seguidos} ${seguidos === 1 ? "día" : "días seguidos"}` : reto.hechas.length ? "Sigue donde te quedaste. Tu avance está guardado." : "Tu racha empieza con la primera tarea."}
        </p>
      </div>

      {completo && !hecha ? (
        <section className="grid gap-4">
          <h2 className="text-2xl font-bold">Completaste las 15 tareas</h2>
          <p>Buen trabajo. Si quieres, puedes hacer el reto otra vez.</p>
          <Boton onClick={() => guardar((e) => ({ ...e, reto: { hechas: [] } }))}>Empezar otra vez</Boton>
        </section>
      ) : (
        <section className="grid gap-3 rounded-3xl bg-brote p-5 text-hondo">
          <p className="font-semibold">Día {n + 1}</p>
          <h2 className="text-balance text-2xl font-bold leading-tight">{tarea.titulo}</h2>
          <p className="text-lg leading-snug">{tarea.detalle}</p>
          {hecha ? (
            <p className="mt-1 flex min-h-14 items-center gap-2 font-semibold"><Check aria-hidden strokeWidth={3} /> {completo ? "Hecha. Completaste las 15 tareas." : "Hecha. Mañana te espera otra."}</p>
          ) : (
            <Boton className="mt-1" onClick={marcar}>Ya la hice</Boton>
          )}
        </section>
      )}
    </main>
  );
}
