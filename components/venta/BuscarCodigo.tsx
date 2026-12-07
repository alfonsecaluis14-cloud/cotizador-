"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { WHATSAPP_VENTAS } from "@/lib/config";
import { linkWhatsApp } from "@/lib/whatsapp";

type Encontrado = { codigo: string; nombre: string };

const ESPERAS_MS = [4000, 6000, 8000]; // por si el aviso de Hotmart llega unos segundos tarde

function parametro(p: URLSearchParams, ...nombres: string[]): string {
  for (const n of nombres) {
    const v = p.get(n);
    if (v) return v;
  }
  return "";
}

export function BuscarCodigo() {
  const params = useSearchParams();
  const [correo, setCorreo] = useState(() => parametro(params, "email", "buyer_email"));
  const [transaccion, setTransaccion] = useState(() => parametro(params, "transaction", "transaction_code", "hotmart_transaction"));
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState("");
  const [esperando, setEsperando] = useState(false);
  const [encontrado, setEncontrado] = useState<Encontrado | null>(null);
  const [copiado, setCopiado] = useState(false);
  const vivo = useRef(true);
  useEffect(() => () => void (vivo.current = false), []);

  const buscar = useCallback(async () => {
    setBuscando(true);
    setError("");
    try {
      for (let intento = 0; intento <= ESPERAS_MS.length; intento++) {
        const r = await fetch("/api/gracias", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ correo, transaccion }),
        });
        const j = (await r.json().catch(() => ({}))) as Partial<Encontrado> & { error?: string };
        if (!vivo.current) return;
        if (r.ok && j.codigo) {
          setEncontrado({ codigo: j.codigo, nombre: j.nombre ?? "" });
          return;
        }
        // 404: la compra puede no haber llegado todavía. Espera un poco y prueba otra vez.
        if (r.status === 404 && intento < ESPERAS_MS.length) {
          setEsperando(true);
          await new Promise((ok) => setTimeout(ok, ESPERAS_MS[intento]));
          continue;
        }
        setError(
          r.status === 404
            ? "No encontramos esa compra. Revisa que el correo sea el mismo que usaste en Hotmart y el código de compra (empieza con HP). Si acabas de pagar, espera un minuto y prueba otra vez."
            : j.error || "No se pudo buscar. Prueba otra vez.",
        );
        return;
      }
    } catch {
      if (vivo.current) setError("Sin conexión. Revisa tu internet y prueba otra vez.");
    } finally {
      if (vivo.current) {
        setBuscando(false);
        setEsperando(false);
      }
    }
  }, [correo, transaccion]);

  // Si Hotmart mandó el correo y la compra en el link, busca solo.
  const yaBusco = useRef(false);
  useEffect(() => {
    if (yaBusco.current || !correo.includes("@") || transaccion.length < 4) return;
    yaBusco.current = true;
    buscar();
  }, [buscar, correo, transaccion]);

  const copiar = async () => {
    if (!encontrado) return;
    try {
      await navigator.clipboard.writeText(encontrado.codigo);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      /* el código está a la vista para copiarlo a mano */
    }
  };

  const ayuda = linkWhatsApp(
    WHATSAPP_VENTAS,
    `Hola, compré Obrix en Hotmart y no me aparece el código.${transaccion ? ` Código de compra: ${transaccion}.` : ""}`,
  );

  if (encontrado) {
    return (
      <div className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
        <p className="text-sm font-bold uppercase tracking-[0.15em] text-green-600">¡Compra confirmada!</p>
        <h1 className="mt-2 text-2xl font-black">{encontrado.nombre ? `Gracias, ${encontrado.nombre.split(" ")[0]}` : "¡Gracias por tu compra!"}</h1>
        <p className="mt-4 text-[15px] text-slate-600">Este es tu código personal:</p>
        <p data-codigo className="mt-2 select-all rounded-xl bg-orange-50 px-3 py-4 font-mono text-2xl font-black tracking-widest text-slate-900 ring-1 ring-orange-200">
          {encontrado.codigo}
        </p>
        <button type="button" onClick={copiar} className="mt-3 min-h-12 w-full rounded-xl bg-slate-900 px-4 text-base font-bold text-white active:bg-slate-700">
          {copiado ? "¡Copiado!" : "Copiar código"}
        </button>
        <p className="mt-2 text-sm text-slate-500">Guárdalo: también te sirve si cambias de celular.</p>

        <div className="mt-6 rounded-xl bg-slate-50 p-4 text-left text-[15px] text-slate-700">
          <p className="mb-2 font-bold text-slate-900">Cómo empezar</p>
          <ol className="list-decimal space-y-1.5 pl-5">
            <li>Copia tu código.</li>
            <li>
              Abre <span className="font-semibold">obrixrd.vercel.app</span> y agrégala a tu pantalla de inicio (iPhone: Compartir → “Agregar a inicio”. Android: menú ⋮ → “Instalar app”).
            </li>
            <li>Abre Obrix desde el ícono y pega tu código.</li>
          </ol>
          <p className="mt-2 text-sm text-slate-500">En iPhone, activa desde el ícono, no desde Safari: cada uno cuenta como un celular.</p>
        </div>

        <a
          href={`/?codigo=${encodeURIComponent(encontrado.codigo)}`}
          className="mt-5 inline-flex min-h-14 w-full items-center justify-center rounded-xl bg-orange-500 px-4 text-lg font-extrabold text-white active:bg-orange-600"
        >
          Abrir Obrix
        </a>
        <a href={ayuda} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-[15px] font-semibold text-slate-600 underline underline-offset-4">
          ¿Necesitas ayuda? Escríbenos por WhatsApp
        </a>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!buscando) buscar();
      }}
      className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
    >
      <h1 className="text-center text-2xl font-black">¡Gracias por comprar Obrix!</h1>
      <p className="mt-2 text-center text-[15px] text-slate-600">Escribe el correo que usaste en Hotmart y tu código de compra para ver tu código de acceso.</p>

      <label htmlFor="correo" className="mt-6 block text-[15px] font-semibold text-slate-700">
        Correo de la compra
      </label>
      <input
        id="correo"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        value={correo}
        onChange={(e) => setCorreo(e.target.value)}
        className="mt-1 block h-12 w-full rounded-xl border border-slate-300 px-3 text-base focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
      />

      <label htmlFor="transaccion" className="mt-4 block text-[15px] font-semibold text-slate-700">
        Código de compra de Hotmart
      </label>
      <input
        id="transaccion"
        required
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        placeholder="HP00000000000"
        value={transaccion}
        onChange={(e) => setTransaccion(e.target.value)}
        className="mt-1 block h-12 w-full rounded-xl border border-slate-300 px-3 font-mono text-base uppercase tracking-wider focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
      />
      <p className="mt-1 text-sm text-slate-500">Está en el correo de confirmación que te manda Hotmart (empieza con HP).</p>

      {error && (
        <p role="alert" className="mt-3 text-[15px] text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={buscando}
        className="mt-5 min-h-14 w-full rounded-xl bg-orange-500 px-4 text-lg font-extrabold text-white active:bg-orange-600 disabled:opacity-60"
      >
        {esperando ? "Confirmando tu pago…" : buscando ? "Buscando…" : "Ver mi código"}
      </button>

      <a href={ayuda} target="_blank" rel="noopener noreferrer" className="mt-4 block text-center text-[15px] font-semibold text-slate-600 underline underline-offset-4">
        ¿Problemas? Escríbenos por WhatsApp
      </a>
    </form>
  );
}
