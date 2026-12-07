"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { guardarLicencia, leerLicencia, llamarLicencia, type LicenciaLocal } from "@/lib/licenciaCliente";
import { INCLUYE_TEXTO, LINK_HOTMART, MENSAJE_PEDIR_CODIGO, NOMBRE_APP, PRECIO_LINEA, PRECIO_TEXTO, WHATSAPP_VENTAS } from "@/lib/config";
import { Marca } from "./Marca";
import { codigoDelLink, estadoLocal, normalizarCodigo, type Motivo } from "@/lib/licencias";
import { linkWhatsApp } from "@/lib/whatsapp";
import { Boton, ICONOS, Icono } from "./ui";

type Estado =
  | { tipo: "cargando" }
  | { tipo: "activar"; aviso?: string }
  | { tipo: "ok" }
  | { tipo: "bloqueada"; motivo: "inactiva" | "vencida" }
  | { tipo: "sin_internet" };

const TEXTO_MOTIVO: Partial<Record<Motivo, string>> = {
  no_existe: "Ese código no existe. Revísalo bien, letra por letra.",
  inactiva: "Ese código está desactivado. Escríbenos por WhatsApp.",
  vencida: "Ese código ya venció. Escríbenos por WhatsApp para renovarlo.",
  max_dispositivos: "Este código ya está en uso en el máximo de celulares permitidos. Escríbenos para liberar uno.",
  demasiados_intentos: "Muchos intentos seguidos. Espera 15 minutos e intenta de nuevo.",
  datos_invalidos: "Escribe el código completo, por ejemplo OBX-ABCD-2345.",
};

function Pantalla({ children, lema = false }: { children: React.ReactNode; lema?: boolean }) {
  return (
    <main className="flex min-h-dvh flex-col justify-center px-6 py-10">
      <div className="mb-6">
        <Marca lema={lema} grande={lema} />
      </div>
      {children}
    </main>
  );
}

/** "US$47 · Pago único · Sin mensualidades" + lo que incluye. El precio sale de lib/config.ts. */
function Precio() {
  return (
    <div className="mb-3 rounded-xl bg-primario-claro px-4 py-3 text-center">
      <p className="text-[16px] font-extrabold text-slate-900">{PRECIO_LINEA}</p>
      <p className="mt-1 text-sm text-slate-600">{INCLUYE_TEXTO}</p>
    </div>
  );
}

function BotonWhatsApp({ mensaje, texto }: { mensaje: string; texto: string }) {
  return (
    <a
      href={linkWhatsApp(WHATSAPP_VENTAS, mensaje)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 text-base font-bold text-white active:bg-[#1da851]"
    >
      <Icono d={ICONOS.whatsapp} />
      {texto}
    </a>
  );
}

export function Activacion({ children }: { children: React.ReactNode }) {
  const [estado, setEstado] = useState<Estado>({ tipo: "cargando" });
  const [codigo, setCodigo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const licencia = useRef<LicenciaLocal | null>(null);
  const verificando = useRef(false);

  /** Verifica con el servidor. "obligatoria" = no se puede usar la app si no hay internet. */
  const verificar = useCallback(async (obligatoria: boolean) => {
    const l = licencia.current;
    if (!l || verificando.current) return;
    verificando.current = true;
    const r = await llamarLicencia("verificar", l.codigo);
    verificando.current = false;
    if (r === "red" || (!r.ok && r.motivo === "demasiados_intentos")) {
      if (obligatoria) setEstado({ tipo: "sin_internet" });
      return;
    }
    if (r.ok) {
      licencia.current = { codigo: r.codigo, nombre: r.nombre, verificadoEl: new Date().toISOString() };
      guardarLicencia(licencia.current);
      setEstado({ tipo: "ok" });
      return;
    }
    if (r.motivo === "inactiva" || r.motivo === "vencida") {
      setEstado({ tipo: "bloqueada", motivo: r.motivo });
      return;
    }
    // El código ya no existe o liberaron este celular: hay que activar de nuevo.
    licencia.current = { ...l, verificadoEl: null };
    guardarLicencia(licencia.current);
    setCodigo(l.codigo);
    setEstado({ tipo: "activar", aviso: "Hay que activar tu código de nuevo en este celular." });
  }, []);

  useEffect(() => {
    const l = leerLicencia();
    licencia.current = l;
    // Link personal: /?codigo=OBX-XXXX-XXXX (o CP- de los códigos viejos). Se quita de la barra para que no quede a la vista.
    const delLink = codigoDelLink(window.location.search);
    if (window.location.search.includes("codigo=")) {
      const u = new URL(window.location.href);
      u.searchParams.delete("codigo");
      window.history.replaceState(null, "", u.pathname + u.search + u.hash);
    }
    const e = estadoLocal(l?.verificadoEl ?? null);
    if (e === "activar") {
      if (delLink) {
        setCodigo(delLink);
        setEstado({ tipo: "activar", aviso: "Tu código ya está puesto. Toca “Activar”." });
        return;
      }
      if (l?.codigo) setCodigo(l.codigo);
      setEstado({ tipo: "activar" });
    } else if (e === "usar") {
      setEstado({ tipo: "ok" });
    } else if (e === "usar_y_verificar") {
      setEstado({ tipo: "ok" });
      verificar(false);
    } else {
      verificar(true);
    }
    // Cuando vuelve el internet, verifica si ya toca.
    const alVolver = () => {
      const s = estadoLocal(licencia.current?.verificadoEl ?? null);
      if (s === "usar_y_verificar" || s === "verificar_ya") verificar(s === "verificar_ya");
    };
    window.addEventListener("online", alVolver);
    return () => window.removeEventListener("online", alVolver);
  }, [verificar]);

  async function activar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const c = normalizarCodigo(codigo);
    if (!c) {
      setError(TEXTO_MOTIVO.datos_invalidos!);
      return;
    }
    setEnviando(true);
    const r = await llamarLicencia("activar", c);
    setEnviando(false);
    if (r === "red") {
      setError("No hay conexión. Para activar necesitas internet un momento.");
      return;
    }
    if (!r.ok) {
      setError(TEXTO_MOTIVO[r.motivo] ?? "No se pudo activar. Intenta de nuevo.");
      return;
    }
    licencia.current = { codigo: r.codigo, nombre: r.nombre, verificadoEl: new Date().toISOString() };
    guardarLicencia(licencia.current);
    setEstado({ tipo: "ok" });
  }

  if (estado.tipo === "ok") return <>{children}</>;

  if (estado.tipo === "cargando") {
    return <div className="flex min-h-dvh items-center justify-center text-slate-400">Verificando tu código…</div>;
  }

  if (estado.tipo === "sin_internet") {
    return (
      <Pantalla>
        <h1 className="text-center text-2xl font-extrabold">Conéctate a internet un momento</h1>
        <p className="mt-2 text-center text-[16px] text-slate-600">
          Hace más de 14 días que no verificamos tu código. Con internet unos segundos basta. Tus cotizaciones siguen guardadas.
        </p>
        <Boton className="mt-6 w-full" onClick={() => verificar(true)}>
          Intentar de nuevo
        </Boton>
      </Pantalla>
    );
  }

  if (estado.tipo === "bloqueada") {
    const cod = licencia.current?.codigo ?? "";
    return (
      <Pantalla>
        <h1 className="text-center text-2xl font-extrabold">{estado.motivo === "vencida" ? "Tu código venció" : "Tu código está pausado"}</h1>
        <p className="mt-2 text-center text-[16px] text-slate-600">
          Escríbenos por WhatsApp para renovarlo. <b>Tus cotizaciones, tu negocio y tus precios siguen guardados</b> en este celular.
        </p>
        <div className="mt-6">
          <Precio />
        </div>
        <div className="flex flex-col gap-2">
          <BotonWhatsApp mensaje={`Hola, quiero renovar ${NOMBRE_APP} (${PRECIO_TEXTO}, pago único). Mi código era ${cod}`} texto="Renovar por WhatsApp" />
          <Boton variante="secundario" onClick={() => verificar(true)}>
            Ya lo renové, volver a revisar
          </Boton>
          <button
            type="button"
            onClick={() => {
              setCodigo("");
              setEstado({ tipo: "activar" });
            }}
            className="min-h-12 text-[15px] font-semibold text-slate-500"
          >
            Tengo otro código
          </button>
        </div>
      </Pantalla>
    );
  }

  return (
    <Pantalla lema>
      <h1 className="text-center text-2xl font-extrabold">Activa tu cuenta</h1>
      <p className="mt-2 text-center text-[16px] text-slate-600">Escribe tu código de acceso.</p>
      {estado.aviso && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-center text-[15px] text-amber-900">{estado.aviso}</p>}
      <form onSubmit={activar} className="mt-6">
        <label htmlFor="codigo" className="mb-1 block text-[15px] font-semibold text-slate-700">
          Tu código
        </label>
        <input
          id="codigo"
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.toUpperCase())}
          placeholder="OBX-XXXX-XXXX"
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          className="block h-14 w-full rounded-xl border border-slate-300 px-3 text-center font-mono text-xl tracking-widest focus:border-primario focus:outline-none focus:ring-2 focus:ring-primario/30"
        />
        {error && (
          <p role="alert" className="mt-2 text-[15px] text-red-600">
            {error}
          </p>
        )}
        <Boton type="submit" className="mt-4 w-full" disabled={enviando}>
          {enviando ? "Activando…" : "Activar"}
        </Boton>
      </form>
      <div className="mt-8 border-t border-slate-200 pt-6 text-center">
        <p className="mb-3 text-[15px] text-slate-600">¿No tienes código?</p>
        <Precio />
        <a
          href={LINK_HOTMART}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-primario px-4 text-base font-bold text-white active:opacity-90"
        >
          Comprar con tarjeta
        </a>
        <a href="/gracias" className="mt-4 inline-block min-h-10 text-[15px] font-semibold text-primario underline underline-offset-4">
          ¿Ya compraste? Busca tu código
        </a>
        <p className="mt-2 text-sm text-slate-500">
          ¿Dudas?{" "}
          <a href={linkWhatsApp(WHATSAPP_VENTAS, MENSAJE_PEDIR_CODIGO)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
            Escríbenos por WhatsApp
          </a>
        </p>
      </div>
    </Pantalla>
  );
}
