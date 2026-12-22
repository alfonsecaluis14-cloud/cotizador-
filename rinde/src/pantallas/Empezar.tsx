import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Centavos, Config, Fecha, Frecuencia, PagoFijo } from "../tipos";
import { hoyEs, useApp } from "../contexto";
import { diasEntre, fechaLarga, periodoDe } from "../logica/fechas";
import { aCentavos, aCrudo, dinero, paisDe, type Pais } from "../logica/moneda";
import { abrirQuincena, aplica, type Mitad } from "../logica/quincena";
import { ir, reemplazar, useRuta, volver } from "../ruta";
import { BotonImportar } from "../ui/copia";
import { EditarPagos, ElegirFechas, ElegirPais } from "../ui/formularios";
import { Atras, Boton, CampoMonto, Casilla, Titulo } from "../ui/piezas";

function Paso({ titulo, ayuda, children, avance }: { titulo: string; ayuda?: string; children: ReactNode; avance?: number }) {
  return (
    <main className="mx-auto min-h-dvh max-w-md px-5 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-8">
      <div className="mb-5 flex h-12 items-center gap-3">
        <Atras onClick={() => volver()} />
        {avance !== undefined && (
          <div role="progressbar" aria-label="Avance" aria-valuenow={Math.round(avance * 100)} className="h-2.5 flex-1 overflow-hidden rounded-full bg-masa">
            <div className="h-full rounded-full bg-verde transition-[width]" style={{ width: `${avance * 100}%` }} />
          </div>
        )}
      </div>
      <Titulo>{titulo}</Titulo>
      {ayuda && <p className="mt-2 text-suave">{ayuda}</p>}
      <div className="mt-6 grid gap-5">{children}</div>
    </main>
  );
}

/** Pregunta un monto. Se usa para el ingreso, el ahorro y el dinero que queda. */
function PedirMonto(p: { etiqueta: string; inicial: Centavos | null; pais: Pais; boton: string; permitirCero?: boolean; onListo: (c: Centavos) => void }) {
  const [crudo, setCrudo] = useState(p.inicial ? aCrudo(p.inicial) : "");
  const [error, setError] = useState("");
  return (
    <form
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        const c = aCentavos(crudo);
        if (!c && !(p.permitirCero && crudo)) return setError("Escribe el monto para continuar.");
        p.onListo(c);
      }}
    >
      <CampoMonto autoFocus grande etiqueta={p.etiqueta} valor={crudo} onCambio={(v) => { setCrudo(v); setError(""); }} pais={p.pais} error={error} />
      <Boton type="submit">{p.boton}</Boton>
    </form>
  );
}

function Pendientes(p: { config: Config; pais: Pais; hoy: Fecha; onListo: (yaPagados: string[], ahorroYaApartado: boolean) => void }) {
  const numero = periodoDe(p.config.frecuencia, p.hoy).numero;
  const lista = p.config.pagos.filter((x) => aplica(x.cuando, numero));
  const [faltan, setFaltan] = useState<Record<string, boolean>>({});
  const falta = (id: string) => faltan[id] ?? true;
  return (
    <>
      <div className="divide-y divide-linea border-y border-linea">
        {lista.map((x) => (
          <Casilla key={x.id} titulo={x.nombre} monto={dinero(x.monto, p.pais)} marcada={falta(x.id)} onCambio={(v) => setFaltan({ ...faltan, [x.id]: v })} />
        ))}
        {p.config.ahorro > 0 && (
          <Casilla titulo="Lo que quieres apartar" monto={dinero(p.config.ahorro, p.pais)} marcada={falta("ahorro")} onCambio={(v) => setFaltan({ ...faltan, ahorro: v })} />
        )}
      </div>
      <Boton onClick={() => p.onListo(lista.filter((x) => !falta(x.id)).map((x) => x.id), !falta("ahorro"))}>Ver cuánto puedo gastar hoy</Boton>
    </>
  );
}

const hayPendientes = (c: Config, hoy: Fecha) =>
  c.ahorro > 0 || c.pagos.some((x) => aplica(x.cuando, periodoDe(c.frecuencia, hoy).numero));

const AYUDA_PENDIENTES = "Deja marcado lo que todavía no has pagado. Quita la marca a lo que ya pagaste.";

/* ---------- Primera vez ---------- */

export function Empezar() {
  const { hoy, guardar } = useApp();
  const ruta = useRuta();
  const [pais, setPais] = useState<string | null>(null);
  const [frecuencia, setFrecuencia] = useState<Frecuencia | null>(null);
  const [ingreso, setIngreso] = useState<Centavos | null>(null);
  const [pagos, setPagos] = useState<PagoFijo[]>([]);
  const [ahorro, setAhorro] = useState<Centavos>(0);
  const [queda, setQueda] = useState<Centavos | null>(null);

  const paso = Number(ruta.match(/^\/paso\/(\d)$/)?.[1] ?? 0);
  // Si se recarga a mitad, las respuestas ya no están: se vuelve al inicio.
  const falta = (paso > 1 && !pais) || (paso > 2 && !frecuencia) || (paso > 3 && !ingreso) || (paso > 7 && queda === null);
  const invalido = falta || (paso === 0 && ruta !== "/");
  useEffect(() => {
    if (invalido) reemplazar("/");
  }, [invalido]);
  if (invalido) return null;

  const p = paisDe(pais ?? "DO");
  const config = (): Config => ({ pais: pais!, frecuencia: frecuencia!, ingreso: ingreso!, pagos, ahorro });
  const seguir = (n: number) => ir(`/paso/${n}`);
  const enMitad = frecuencia ? periodoDe(frecuencia, hoy).inicio !== hoy : false;

  const terminar = async (c: Config, mitad?: Mitad) => {
    const ok = await guardar((e) => ({ ...e, config: c, quincenas: [abrirQuincena(c, hoyEs(), c.ingreso, mitad)] }));
    if (!ok) return;
    // Pide al navegador que no borre los datos si falta espacio.
    void navigator.storage?.persist?.();
    reemplazar("/");
  };
  const trasAhorro = (monto: Centavos) => {
    setAhorro(monto);
    if (enMitad) seguir(7);
    else void terminar({ ...config(), ahorro: monto });
  };

  if (paso === 0)
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[calc(env(safe-area-inset-top)+2rem)] pb-8">
        <p className="flex items-center gap-2.5 text-xl font-bold"><img src="/icono.svg" alt="" className="size-11" /> Rinde</p>
        <div className="my-auto py-8">
          <h1 className="text-balance text-[2.6rem] font-extrabold leading-[1.02] tracking-tight">¿Cuánto puedes gastar hoy?</h1>
          <p className="mt-4 text-xl leading-snug">Responde unas preguntas cortas y mira tu número. Así el dinero te acompaña hasta el próximo cobro.</p>
          <p className="mt-6 border-l-4 border-hoja pl-4 text-suave">Tus datos se guardan solo en este teléfono. Rinde no se conecta a tu banco ni te pide una cuenta.</p>
        </div>
        <div className="grid gap-2">
          <Boton onClick={() => seguir(1)}>Empezar</Boton>
          <BotonImportar tono="texto">Ya tengo una copia de seguridad</BotonImportar>
        </div>
      </main>
    );

  const avance = paso / (enMitad ? 8 : 6);
  switch (paso) {
    case 1:
      return (
        <Paso key={1} avance={avance} titulo="¿Dónde vives?" ayuda="Para usar tu moneda.">
          <ElegirPais valor={pais} onCambio={setPais} />
          <div className="sticky bottom-0 -mx-5 bg-crema px-5 py-3"><Boton disabled={!pais} onClick={() => seguir(2)}>Continuar</Boton></div>
        </Paso>
      );
    case 2:
      return (
        <Paso key={2} avance={avance} titulo="¿Qué días cobras?">
          <ElegirFechas inicial={frecuencia} hoy={hoy} onCambio={setFrecuencia} />
          <Boton disabled={!frecuencia} onClick={() => seguir(3)}>Continuar</Boton>
        </Paso>
      );
    case 3:
      return (
        <Paso key={3} avance={avance} titulo="¿Cuánto cobras cada quincena?" ayuda="Lo que recibes en la mano, ya con los descuentos.">
          <PedirMonto etiqueta="Tu cobro" inicial={ingreso} pais={p} boton="Continuar" onListo={(c) => { setIngreso(c); seguir(4); }} />
        </Paso>
      );
    case 4:
    case 5: {
      const tipo = paso === 4 ? "fijo" : "deuda";
      return (
        <Paso
          key={paso}
          avance={avance}
          titulo={paso === 4 ? "¿Qué gastos fijos tienes?" : "¿Estás pagando alguna deuda?"}
          ayuda={paso === 4 ? "Los que pagas siempre, como el alquiler o la luz. Agrégalos uno por uno." : "Agrega lo que pagas cada quincena. Si no tienes, sigue adelante."}
        >
          <EditarPagos
            tipo={tipo}
            pagos={pagos}
            frecuencia={frecuencia!}
            pais={p}
            hoy={hoy}
            onCambio={setPagos}
            pie={(guardarLoEscrito) => (
              <Boton onClick={() => guardarLoEscrito() && seguir(paso + 1)}>
                {pagos.some((x) => x.tipo === tipo) ? "Continuar" : "No tengo, continuar"}
              </Boton>
            )}
          />
        </Paso>
      );
    }
    case 6:
      return (
        <Paso key={6} avance={avance} titulo="¿Quieres apartar algo cada quincena?" ayuda="Es opcional. Ese dinero no se cuenta para gastar.">
          <PedirMonto etiqueta="Quiero apartar" inicial={ahorro || null} permitirCero pais={p} boton="Apartar esto" onListo={trasAhorro} />
          <Boton tono="claro" onClick={() => trasAhorro(0)}>Por ahora no</Boton>
        </Paso>
      );
    case 7:
      return (
        <Paso key={7} avance={avance} titulo="¿Cuánto dinero te queda ahora?" ayuda={`Tu próximo cobro es el ${fechaLarga(periodoDe(frecuencia!, hoy).proximoCobro)}. Suma lo que tienes en efectivo y en tu cuenta para llegar hasta ese día.`}>
          <PedirMonto
            etiqueta="Me queda"
            inicial={queda}
            permitirCero
            pais={p}
            boton={hayPendientes(config(), hoy) ? "Continuar" : "Ver cuánto puedo gastar hoy"}
            onListo={(c) => {
              setQueda(c);
              if (hayPendientes(config(), hoy)) seguir(8);
              else void terminar(config(), { dineroQueQueda: c, yaPagados: [], ahorroYaApartado: false });
            }}
          />
        </Paso>
      );
    default:
      return (
        <Paso key={8} avance={avance} titulo="¿Qué te falta por pagar?" ayuda={AYUDA_PENDIENTES}>
          <Pendientes config={config()} pais={p} hoy={hoy} onListo={(yaPagados, ahorroYaApartado) => terminar(config(), { dineroQueQueda: queda!, yaPagados, ahorroYaApartado })} />
        </Paso>
      );
  }
}

/* ---------- Quincena nueva ---------- */

export function NuevaQuincena() {
  const { estado, hoy, guardar, avisar } = useApp();
  const ruta = useRuta();
  const config = estado.config!;
  const pais = paisDe(config.pais);
  const inicio = periodoDe(config.frecuencia, hoy).inicio;
  const tarde = diasEntre(inicio, hoy);
  const [monto, setMonto] = useState<Centavos | null>(null);
  const guardando = useRef(false);
  const segundo = ruta === "/nueva/pagos" && monto !== null;

  const abrir = async (c: Centavos, mitad?: Mitad) => {
    if (guardando.current) return;
    guardando.current = true;
    const ok = await guardar((e) => ({ ...e, quincenas: [...e.quincenas, abrirQuincena(config, hoyEs(), c, mitad)] }));
    guardando.current = false;
    if (!ok) return;
    avisar("Listo. Empezó tu quincena nueva.");
    reemplazar("/");
  };

  if (segundo)
    return (
      <Paso key="b" titulo="¿Qué te falta por pagar?" ayuda={AYUDA_PENDIENTES}>
        <Pendientes config={config} pais={pais} hoy={hoy} onListo={(yaPagados, ahorroYaApartado) => abrir(0, { dineroQueQueda: monto, yaPagados, ahorroYaApartado })} />
      </Paso>
    );
  if (tarde > 0)
    return (
      <Paso key="a" titulo="¿Cuánto dinero te queda ahora?" ayuda={`Cobraste el ${fechaLarga(inicio)}. Como ya pasaron unos días, contamos desde lo que tienes hoy.`}>
        <PedirMonto
          etiqueta="Me queda"
          inicial={null}
          permitirCero
          pais={pais}
          boton="Continuar"
          onListo={(c) => {
            setMonto(c);
            if (hayPendientes(config, hoy)) ir("/nueva/pagos");
            else void abrir(0, { dineroQueQueda: c, yaPagados: [], ahorroYaApartado: false });
          }}
        />
      </Paso>
    );
  return (
    <Paso key="c" titulo="¿Cuánto cobraste esta vez?" ayuda="Si fue lo mismo de siempre, solo continúa.">
      <PedirMonto etiqueta="Tu cobro" inicial={config.ingreso} pais={pais} boton="Empezar la quincena" onListo={(c) => abrir(c)} />
    </Paso>
  );
}
