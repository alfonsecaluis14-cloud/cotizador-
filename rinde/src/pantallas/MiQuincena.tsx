import { ChevronRight, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { Gasto, TipoPago } from "../tipos";
import { hoyEs, useQuincena } from "../contexto";
import { fechaLarga, fechaRelativa } from "../logica/fechas";
import { aCentavos } from "../logica/moneda";
import { nuevoId } from "../logica/quincena";
import { ir } from "../ruta";
import { categoria } from "../ui/categorias";
import { Boton, CampoMonto, Casilla, Dialogo, Titulo } from "../ui/piezas";

export function MiQuincena() {
  const { q, hoy, $, pais, guardarQuincena, avisar } = useQuincena();
  const [pidiendo, setPidiendo] = useState(false);
  const [monto, setMonto] = useState("");
  const [error, setError] = useState("");

  const porDia = new Map<string, Gasto[]>();
  // Lo último anotado va primero.
  for (const g of [...q.gastos].reverse()) porDia.set(g.fecha, [...(porDia.get(g.fecha) ?? []), g]);
  const dias = [...porDia].sort(([a], [b]) => (a < b ? 1 : -1));

  const marcar = (id: string, pagado: boolean) =>
    guardarQuincena((x) => ({ ...x, pagos: x.pagos.map((p) => (p.id === id ? { ...p, pagado } : p)) }), true);

  const lista = (tipo: TipoPago, titulo: string) => {
    const pagos = q.pagos.filter((p) => p.tipo === tipo);
    if (!pagos.length) return null;
    return (
      <section>
        <h2 className="text-xl font-bold">{titulo}</h2>
        <div className="mt-1 divide-y divide-linea">
          {pagos.map((p) => <Casilla key={p.id} tachar titulo={p.nombre} monto={$(p.monto)} marcada={p.pagado} onCambio={(v) => marcar(p.id, v)} />)}
        </div>
      </section>
    );
  };

  return (
    <main className="mx-auto grid max-w-md gap-8 px-5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-8">
      <header>
        <Titulo>Mi quincena</Titulo>
        <p className="mt-1 text-suave">Del {fechaLarga(q.inicio)} hasta tu cobro del {fechaLarga(q.proximoCobro)}</p>
      </header>

      {q.pagos.length > 0 ? (
        <div className="grid gap-6">
          <p className="border-l-4 border-hoja pl-4 text-suave">Marca lo que ya pagaste. Este dinero ya está separado, así que tu número de hoy no cambia.</p>
          {lista("fijo", "Gastos fijos")}
          {lista("deuda", "Deudas")}
        </div>
      ) : (
        <p className="text-suave">No tienes pagos fijos ni deudas en esta quincena. Puedes agregarlos en Ajustes.</p>
      )}

      <section>
        <h2 className="text-xl font-bold">Dinero extra</h2>
        {q.extras.length > 0 && (
          <ul className="mt-1 divide-y divide-linea">
            {q.extras.map((x) => (
              <li key={x.id} className="flex min-h-14 items-center gap-2">
                <span className="flex-1 first-letter:uppercase">{fechaRelativa(x.fecha, hoy)}</span>
                <span className="cifra font-semibold">+{$(x.monto)}</span>
                <button
                  type="button"
                  aria-label={`Quitar extra de ${$(x.monto)}`}
                  className="grid size-12 place-items-center rounded-full active:bg-masa"
                  onClick={async () => {
                    if (await guardarQuincena((y) => ({ ...y, extras: y.extras.filter((e) => e.id !== x.id) }))) avisar("Quitaste el dinero extra.");
                  }}
                >
                  <Trash2 aria-hidden size={20} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <Boton tono="claro" className="mt-3" onClick={() => { setMonto(""); setError(""); setPidiendo(true); }}><Plus aria-hidden /> Me entró dinero extra</Boton>
      </section>

      <section>
        <h2 className="text-xl font-bold">Lo que has gastado</h2>
        {dias.length === 0 && <p className="mt-2 text-suave">Aún no has anotado gastos. Cuando anotes uno, lo verás aquí.</p>}
        {dias.map(([fecha, gastos]) => (
          <div key={fecha} className="mt-4">
            <h3 className="font-semibold text-suave first-letter:uppercase">{fechaRelativa(fecha, hoy)}</h3>
            <ul className="divide-y divide-linea">
              {gastos.map((g) => {
                const { Icono, nombre } = categoria(g.categoria);
                return (
                  <li key={g.id}>
                    <button type="button" aria-label={`Editar ${nombre}, ${$(g.monto)}`} onClick={() => ir(`/gasto/${g.id}`)} className="flex min-h-14 w-full items-center gap-3 text-left active:bg-masa">
                      <span className="grid size-10 place-items-center rounded-xl bg-masa"><Icono aria-hidden size={21} /></span>
                      <span className="flex-1">{nombre}</span>
                      <span className="cifra font-semibold">{$(g.monto)}</span>
                      <ChevronRight aria-hidden size={20} className="text-suave" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>

      <Dialogo titulo="¿Cuánto te entró?" abierto={pidiendo} onCerrar={() => setPidiendo(false)}>
        <form
          className="grid gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const c = aCentavos(monto);
            if (!c) return setError("Escribe el monto para continuar.");
            const ok = await guardarQuincena((x) => ({ ...x, extras: [...x.extras, { id: nuevoId(), monto: c, fecha: hoyEs() }] }));
            if (!ok) return;
            setPidiendo(false);
            avisar(`Sumamos ${$(c)} a tu quincena.`);
          }}
        >
          <CampoMonto autoFocus grande etiqueta="Dinero extra" valor={monto} onCambio={(v) => { setMonto(v); setError(""); }} pais={pais} error={error} />
          <Boton type="submit">Sumar a mi quincena</Boton>
          <Boton tono="texto" onClick={() => setPidiendo(false)}>Cancelar</Boton>
        </form>
      </Dialogo>
    </main>
  );
}
