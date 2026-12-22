import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { Config, Cuando, Fecha, Frecuencia, PagoFijo, TipoPago } from "../tipos";
import { diasValidos, diaSemana, fechaLarga, nombreCobro, periodoDe, sumarDias } from "../logica/fechas";
import { aCentavos, aCrudo, dinero, PAISES, type Pais } from "../logica/moneda";
import { nuevoId } from "../logica/quincena";
import { Boton, CampoMonto, CampoTexto, Opciones } from "./piezas";

/* Formularios que comparten la configuración inicial y Ajustes. */

export function ElegirPais({ valor, onCambio }: { valor: string | null; onCambio: (id: string) => void }) {
  return (
    <Opciones
      leyenda="País"
      valor={valor}
      onCambio={onCambio}
      opciones={PAISES.map((p) => ({ valor: p.id, texto: p.nombre, nota: `${p.moneda} (${p.simbolo})` }))}
    />
  );
}

type Modo = "1530" | "15fin" | "catorce" | "otra";

function modoDe(f: Frecuencia | null): Modo | null {
  if (!f) return null;
  if (f.tipo === "catorce") return "catorce";
  const [a, b] = f.dias;
  return a === 15 && b === 30 ? "1530" : a === 15 && b === 31 ? "15fin" : "otra";
}

const DIAS_MES = Array.from({ length: 31 }, (_, i) => i + 1);

/** `onCambio` recibe null mientras falte algún dato. */
export function ElegirFechas({ inicial, hoy, onCambio }: { inicial: Frecuencia | null; hoy: Fecha; onCambio: (f: Frecuencia | null) => void }) {
  const [modo, setModo] = useState<Modo | null>(modoDe(inicial));
  const [dias, setDias] = useState<[number, number]>(inicial?.tipo === "dias" ? inicial.dias : [5, 20]);
  const [ancla, setAncla] = useState<Fecha | null>(inicial?.tipo === "catorce" ? periodoDe(inicial, hoy).inicio : null);

  const cambiarDias = (d: [number, number]) => {
    setDias(d);
    onCambio(diasValidos(d) ? { tipo: "dias", dias: d } : null);
  };

  return (
    <div className="grid gap-5">
      <Opciones<Modo>
        leyenda="Fechas de cobro"
        valor={modo}
        onCambio={(m) => {
          setModo(m);
          if (m === "1530") onCambio({ tipo: "dias", dias: [15, 30] });
          if (m === "15fin") onCambio({ tipo: "dias", dias: [15, 31] });
          if (m === "otra") cambiarDias(dias);
          if (m === "catorce") onCambio(ancla ? { tipo: "catorce", ancla } : null);
        }}
        opciones={[
          { valor: "1530", texto: "El 15 y el 30", nota: "En febrero, el último día" },
          { valor: "15fin", texto: "El 15 y el último día del mes" },
          { valor: "catorce", texto: "Cada 14 días", nota: "Por ejemplo, un viernes sí y otro no" },
          { valor: "otra", texto: "Otros dos días del mes" },
        ]}
      />
      {modo === "otra" && (
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3">
            {([0, 1] as const).map((i) => (
              <label key={i} className="font-semibold">
                {i ? "Segundo cobro" : "Primer cobro"}
                <select
                  className="mt-1.5 min-h-14 w-full rounded-2xl border-2 border-linea bg-white px-3 text-xl font-normal"
                  value={dias[i]}
                  onChange={(e) => cambiarDias(i ? [dias[0], +e.target.value] : [+e.target.value, dias[1]])}
                >
                  {DIAS_MES.map((d) => <option key={d} value={d}>{d === 31 ? "Último día" : `Día ${d}`}</option>)}
                </select>
              </label>
            ))}
          </div>
          {!diasValidos(dias) && <p role="alert" className="font-semibold text-tostado">Esos días están muy juntos. Deja al menos 5 días entre un cobro y otro.</p>}
        </div>
      )}
      {modo === "catorce" && (
        <label className="font-semibold">
          ¿Cuándo cobraste la última vez?
          <select
            className="mt-1.5 min-h-14 w-full rounded-2xl border-2 border-linea bg-white px-3 text-xl font-normal"
            value={ancla ?? ""}
            onChange={(e) => {
              setAncla(e.target.value);
              onCambio({ tipo: "catorce", ancla: e.target.value });
            }}
          >
            <option value="" disabled>Elige el día</option>
            {Array.from({ length: 14 }, (_, i) => sumarDias(hoy, -i)).map((f, i) => (
              <option key={f} value={f}>{i === 0 ? "Hoy, " : i === 1 ? "Ayer, " : ""}{diaSemana(f)} {fechaLarga(f)}</option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}

const SUGERENCIAS: Record<TipoPago, string[]> = {
  fijo: ["Alquiler", "Luz", "Agua", "Internet", "Teléfono", "Escuela"],
  deuda: ["Tarjeta", "Préstamo", "Tienda a cuotas", "Un familiar"],
};

const ORDEN: Cuando[] = ["ambas", 1, 2];

/** Lista para agregar, editar y quitar. `pie` recibe una función que guarda lo que quedó escrito a medias. */
export function EditarPagos(p: {
  tipo: TipoPago;
  pagos: PagoFijo[];
  frecuencia: Config["frecuencia"];
  pais: Pais;
  hoy: Fecha;
  onCambio: (pagos: PagoFijo[]) => void;
  pie: (terminar: () => PagoFijo[] | null) => React.ReactNode;
}) {
  const mios = p.pagos.filter((x) => x.tipo === p.tipo);
  const [editando, setEditando] = useState<string | null>(null);
  const [abierto, setAbierto] = useState(mios.length === 0);
  const [nombre, setNombre] = useState("");
  const [monto, setMonto] = useState("");
  const [cuando, setCuando] = useState<Cuando>("ambas");
  const [error, setError] = useState("");

  const limpiarForma = (abrir: boolean) => {
    setNombre("");
    setMonto("");
    setCuando("ambas");
    setEditando(null);
    setError("");
    setAbierto(abrir);
  };

  /** Devuelve la lista final, o null si falta un dato. */
  const agregar = (): PagoFijo[] | null => {
    if (!nombre.trim() || !aCentavos(monto)) {
      setError(!nombre.trim() ? "Escribe un nombre para reconocerlo." : "Escribe cuánto pagas.");
      return null;
    }
    const pago: PagoFijo = { id: editando ?? nuevoId(), tipo: p.tipo, nombre: nombre.trim(), monto: aCentavos(monto), cuando };
    const lista = editando ? p.pagos.map((x) => (x.id === editando ? pago : x)) : [...p.pagos, pago];
    p.onCambio(lista);
    limpiarForma(false);
    return lista;
  };

  const terminar = () => (abierto && (nombre.trim() || monto) ? agregar() : p.pagos);
  const textoCuando = (c: Cuando) => (c === "ambas" ? "En los dos cobros" : nombreCobro(p.frecuencia, c, p.hoy));

  return (
    <div className="grid gap-5">
      {mios.length > 0 && (
        <ul className="divide-y divide-linea border-y border-linea">
          {mios.map((x) => (
            <li key={x.id} className="flex items-center gap-1 py-2">
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block break-words font-semibold">{x.nombre}</span>
                <span className="text-[0.9rem] text-suave">{dinero(x.monto, p.pais)} · {textoCuando(x.cuando)}</span>
              </span>
              <button
                type="button"
                aria-label={`Editar ${x.nombre}`}
                className="grid size-12 place-items-center rounded-full active:bg-masa"
                onClick={() => {
                  setNombre(x.nombre);
                  setMonto(aCrudo(x.monto));
                  setCuando(x.cuando);
                  setEditando(x.id);
                  setError("");
                  setAbierto(true);
                }}
              >
                <Pencil aria-hidden size={20} />
              </button>
              <button
                type="button"
                aria-label={`Quitar ${x.nombre}`}
                className="grid size-12 place-items-center rounded-full active:bg-masa"
                onClick={() => {
                  p.onCambio(p.pagos.filter((y) => y.id !== x.id));
                  if (editando === x.id) limpiarForma(false);
                }}
              >
                <Trash2 aria-hidden size={20} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {abierto ? (
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            agregar();
          }}
        >
          {!editando && (
            <div className="flex flex-wrap gap-2">
              {SUGERENCIAS[p.tipo].filter((s) => !mios.some((m) => m.nombre === s)).map((s) => (
                <button key={s} type="button" aria-pressed={nombre === s} onClick={() => setNombre(s)} className="min-h-12 rounded-full bg-masa px-4 aria-pressed:bg-hoja">
                  {s}
                </button>
              ))}
            </div>
          )}
          <CampoTexto etiqueta={p.tipo === "fijo" ? "¿Qué pagas?" : "¿A quién o qué le pagas?"} valor={nombre} onCambio={setNombre} placeholder="Escribe el nombre" />
          <CampoMonto etiqueta="¿Cuánto cada vez?" valor={monto} onCambio={setMonto} pais={p.pais} />
          <Opciones
            leyenda="¿De cuál cobro sale?"
            leyendaVisible
            valor={cuando}
            onCambio={setCuando}
            opciones={ORDEN.map((c) => ({ valor: c, texto: textoCuando(c) }))}
          />
          {error && <p role="alert" className="font-semibold text-tostado">{error}</p>}
          <Boton type="submit" tono="claro">{editando ? "Guardar cambio" : "Agregar a la lista"}</Boton>
          {(mios.length > 0 || editando) && <Boton tono="texto" onClick={() => limpiarForma(false)}>Cancelar</Boton>}
        </form>
      ) : (
        <Boton tono="claro" onClick={() => limpiarForma(true)}><Plus aria-hidden /> Agregar {mios.length ? "otro" : "uno"}</Boton>
      )}
      {p.pie(terminar)}
    </div>
  );
}
