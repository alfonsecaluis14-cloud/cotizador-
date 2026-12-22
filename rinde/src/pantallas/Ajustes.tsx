import { ChevronRight } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Config, Frecuencia, PagoFijo, TipoPago } from "../tipos";
import { useQuincena } from "../contexto";
import { estadoVacio } from "../datos/estado";
import { fechaLarga, nombreCobro } from "../logica/fechas";
import { aCentavos, aCrudo, paisDe } from "../logica/moneda";
import { cambiarFechas, sincronizar } from "../logica/quincena";
import { ir, reemplazar, volver } from "../ruta";
import { BotonImportar, useExportar } from "../ui/copia";
import { EditarPagos, ElegirFechas, ElegirPais } from "../ui/formularios";
import { useInstalar } from "../ui/instalar";
import { Atras, Boton, CampoMonto, Dialogo, Titulo } from "../ui/piezas";
import { TEXTO_INSTALAR } from "./Hoy";

function Fila({ nombre, valor, a }: { nombre: string; valor: string; a: string }) {
  return (
    <button type="button" onClick={() => ir(`/ajustes/${a}`)} className="flex min-h-16 w-full items-center gap-2 py-2 text-left leading-tight active:bg-masa">
      <span className="min-w-0 flex-1"><span className="block font-semibold">{nombre}</span><span className="text-suave">{valor}</span></span>
      <ChevronRight aria-hidden className="text-suave" />
    </button>
  );
}

export function Ajustes() {
  const { config, q, hoy, pais, $, estado, guardar, avisar } = useQuincena();
  const { forma, instalar } = useInstalar();
  const exportar = useExportar();
  const [borrando, setBorrando] = useState(false);
  const suma = (t: TipoPago) => {
    const n = config.pagos.filter((p) => p.tipo === t).length;
    return n === 0 ? "Ninguno" : n === 1 ? "1 en tu lista" : `${n} en tu lista`;
  };
  const f = config.frecuencia;

  return (
    <main className="mx-auto grid max-w-md gap-9 px-5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-8">
      <Titulo>Ajustes</Titulo>

      <section>
        <h2 className="text-xl font-bold">Tus datos</h2>
        <div className="mt-1 divide-y divide-linea">
          <Fila a="pais" nombre="País y moneda" valor={`${pais.nombre} (${pais.simbolo})`} />
          <Fila a="fechas" nombre="Fechas de cobro" valor={f.tipo === "catorce" ? "Cada 14 días" : `${nombreCobro(f, 1, hoy).replace("Cobro del", "El")} y ${nombreCobro(f, 2, hoy).replace("Cobro del", "el")}`} />
          <Fila a="cobro" nombre="Lo que cobras cada quincena" valor={$(config.ingreso)} />
          <Fila a="inicio" nombre="Dinero con el que empezó esta quincena" valor={$(q.ingreso)} />
          <Fila a="fijos" nombre="Gastos fijos" valor={suma("fijo")} />
          <Fila a="deudas" nombre="Deudas" valor={suma("deuda")} />
          <Fila a="ahorro" nombre="Lo que quieres apartar" valor={config.ahorro ? $(config.ahorro) : "Nada por ahora"} />
        </div>
      </section>

      <section className="grid gap-3">
        <h2 className="text-xl font-bold">Copia de seguridad</h2>
        <p>Tus datos viven solo en este teléfono. Nadie más los ve, pero si lo pierdes, lo cambias o borras los datos del navegador, se van con él. Guarda una copia de vez en cuando y envíatela.</p>
        <p className="text-suave">{estado.avisos.ultimaCopia ? `Última copia: ${fechaLarga(estado.avisos.ultimaCopia)}` : "Todavía no has guardado una copia."}</p>
        <Boton onClick={exportar}>Guardar copia</Boton>
        <BotonImportar>Recuperar una copia</BotonImportar>
      </section>

      {forma !== "instalada" && (
        <section className="grid gap-3">
          <h2 className="text-xl font-bold">Instalar Rinde</h2>
          <p>{TEXTO_INSTALAR[forma]}</p>
          {forma === "boton" && <Boton tono="claro" onClick={instalar}>Instalar Rinde</Boton>}
        </section>
      )}

      <section className="grid gap-3">
        <h2 className="text-xl font-bold">Borrar todo</h2>
        <p>Quita todos tus datos de este teléfono y empieza de cero.</p>
        <Boton tono="claro" onClick={() => setBorrando(true)}>Borrar todo</Boton>
      </section>

      <p className="text-[0.9rem] text-suave">Rinde te ayuda a organizar tu quincena con los datos que tú escribes. No da consejos financieros.</p>

      <Dialogo titulo="¿Borrar todos tus datos?" abierto={borrando} onCerrar={() => setBorrando(false)}>
        <p>Se borran tus quincenas, gastos, deudas y el reto. No se puede deshacer. Si quizás los necesites, guarda una copia antes.</p>
        <Boton
          tono="alerta"
          onClick={async () => {
            if (!(await guardar(estadoVacio))) return;
            avisar("Listo. Borramos todo de este teléfono.");
            reemplazar("/");
          }}
        >
          Sí, borrar todo
        </Boton>
        <Boton tono="claro" onClick={() => setBorrando(false)}>No, conservar mis datos</Boton>
      </Dialogo>
    </main>
  );
}

const TITULOS: Record<string, [string, string?]> = {
  pais: ["País y moneda", "Cambia el símbolo. Los montos no se convierten."],
  fechas: ["Fechas de cobro", "También cambia tu próximo cobro en esta quincena."],
  cobro: ["Lo que cobras cada quincena"],
  inicio: ["Dinero con el que empezó esta quincena", "Corrígelo aquí si cobraste otra cantidad o si te equivocaste al escribirlo."],
  fijos: ["Gastos fijos", "Los cambios se ven también en esta quincena, menos en lo que ya marcaste como pagado."],
  deudas: ["Deudas", "Los cambios se ven también en esta quincena, menos en lo que ya marcaste como pagado."],
  ahorro: ["Lo que quieres apartar", "Escribe 0 si no quieres apartar por ahora."],
};

export function AjusteDetalle({ cual }: { cual: string }) {
  const { config, q, hoy, pais, guardar, guardarQuincena, avisar } = useQuincena();
  const [idPais, setIdPais] = useState(config.pais);
  const [frecuencia, setFrecuencia] = useState<Frecuencia | null>(config.frecuencia);
  const [monto, setMonto] = useState(() => {
    const c = cual === "cobro" ? config.ingreso : cual === "ahorro" ? config.ahorro : q.ingreso;
    return aCrudo(c) || "0";
  });
  const [pagos, setPagos] = useState<PagoFijo[]>(config.pagos);
  const [error, setError] = useState("");

  const listo = (ok: boolean) => {
    if (!ok) return;
    avisar("Cambio guardado.");
    volver("/ajustes");
  };

  const guardarConfig = (cambio: Partial<Config>) =>
    guardar((e) => {
      const antes = e.config!;
      const ahora = { ...antes, ...cambio };
      let actual = e.quincenas.at(-1)!;
      // Una quincena que ya terminó no se toca: solo cambia lo que viene.
      if (hoy < actual.proximoCobro) {
        if (cambio.frecuencia) actual = cambiarFechas(actual, cambio.frecuencia, hoy);
        if (!cambio.pais) actual = sincronizar(actual, antes, ahora);
      }
      return { ...e, config: ahora, quincenas: [...e.quincenas.slice(0, -1), actual] };
    }).then(listo);

  const [titulo, ayuda] = TITULOS[cual] ?? TITULOS.pais;
  let cuerpo: ReactNode;
  if (cual === "fechas")
    cuerpo = (
      <>
        <ElegirFechas inicial={config.frecuencia} hoy={hoy} onCambio={setFrecuencia} />
        <Boton disabled={!frecuencia} onClick={() => guardarConfig({ frecuencia: frecuencia! })}>Guardar</Boton>
      </>
    );
  else if (cual === "fijos" || cual === "deudas")
    cuerpo = (
      <EditarPagos
        tipo={cual === "fijos" ? "fijo" : "deuda"}
        pagos={pagos}
        frecuencia={config.frecuencia}
        pais={pais}
        hoy={hoy}
        onCambio={setPagos}
        pie={(terminar) => (
          <Boton
            onClick={() => {
              const lista = terminar();
              if (lista) void guardarConfig({ pagos: lista });
            }}
          >
            Guardar
          </Boton>
        )}
      />
    );
  else if (cual === "cobro" || cual === "ahorro" || cual === "inicio")
    cuerpo = (
      <form
        className="grid gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          const c = aCentavos(monto);
          if (!monto || (!c && cual === "cobro")) return setError("Escribe el monto para continuar.");
          if (cual === "inicio") void guardarQuincena((x) => ({ ...x, ingreso: c })).then(listo);
          else void guardarConfig(cual === "cobro" ? { ingreso: c } : { ahorro: c });
        }}
      >
        <CampoMonto grande etiqueta="Monto" valor={monto} onCambio={(v) => { setMonto(v); setError(""); }} pais={pais} error={error} />
        {cual === "cobro" && q.ingreso !== config.ingreso && <p className="text-suave">Se usará desde tu próximo cobro. Esta quincena empezó con otra cantidad.</p>}
        <Boton type="submit">Guardar</Boton>
      </form>
    );
  else
    cuerpo = (
      <>
        <ElegirPais valor={idPais} onCambio={setIdPais} />
        <div className="sticky bottom-0 -mx-5 bg-crema px-5 py-3"><Boton onClick={() => guardarConfig({ pais: paisDe(idPais).id })}>Guardar</Boton></div>
      </>
    );

  return (
    <main className="mx-auto max-w-md px-5 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-8">
      <Atras onClick={() => volver("/ajustes")} />
      <Titulo className="mt-3">{titulo}</Titulo>
      {ayuda && <p className="mt-2 text-suave">{ayuda}</p>}
      <div className="mt-6 grid gap-5">{cuerpo}</div>
    </main>
  );
}
