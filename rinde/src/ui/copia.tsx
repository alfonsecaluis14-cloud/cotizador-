import { useRef, useState, type ReactNode } from "react";
import type { Estado } from "../tipos";
import { useApp } from "../contexto";
import { crearCopia, leerCopia } from "../datos/estado";
import { reemplazar } from "../ruta";
import { Boton, Dialogo } from "./piezas";

export function useExportar() {
  const { estado, hoy, guardar, avisar } = useApp();
  return async () => {
    const url = URL.createObjectURL(new Blob([crearCopia(estado)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `rinde-copia-${hoy}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    if (await guardar((e) => ({ ...e, avisos: { ...e.avisos, ultimaCopia: hoy } })))
      avisar("La copia va a tus descargas. Envíatela por WhatsApp o correo para tenerla fuera del teléfono.");
  };
}

export function BotonImportar({ children, tono = "claro" }: { children: ReactNode; tono?: "claro" | "texto" }) {
  const { estado, guardar, avisar } = useApp();
  const campo = useRef<HTMLInputElement>(null);
  const [copia, setCopia] = useState<Estado | null>(null);
  const [error, setError] = useState(false);

  const aplicar = async (nueva: Estado) => {
    setCopia(null);
    if (!(await guardar(() => nueva))) return;
    avisar("Listo. Recuperaste tus datos.");
    reemplazar("/");
  };

  return (
    <>
      <input
        ref={campo}
        type="file"
        accept=".json,application/json"
        hidden
        aria-label="Archivo de copia"
        onChange={async (e) => {
          const archivo = e.target.files?.[0];
          e.target.value = "";
          if (!archivo) return;
          try {
            const nueva = leerCopia(await archivo.text());
            if (estado.config) setCopia(nueva);
            else await aplicar(nueva);
          } catch {
            setError(true);
          }
        }}
      />
      <Boton tono={tono} onClick={() => campo.current?.click()}>{children}</Boton>
      <Dialogo titulo="Ese archivo no funcionó" abierto={error} onCerrar={() => setError(false)}>
        <p>No es una copia de Rinde o está dañada. Busca un archivo que empiece con “rinde-copia”.{estado.config && " Tus datos de ahora siguen igual."}</p>
        <Boton onClick={() => setError(false)}>Entendido</Boton>
      </Dialogo>
      <Dialogo titulo="¿Cambiar tus datos por los de la copia?" abierto={!!copia} onCerrar={() => setCopia(null)}>
        <p>Lo que tienes ahora en este teléfono se reemplaza por lo que está en la copia.</p>
        <Boton onClick={() => copia && aplicar(copia)}>Sí, usar la copia</Boton>
        <Boton tono="claro" onClick={() => setCopia(null)}>No, dejar todo igual</Boton>
      </Dialogo>
    </>
  );
}
