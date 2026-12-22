import { useEffect, useState } from "react";

/** Rutas con # para que el botón "atrás" de Android funcione y no haga falta servidor. */
const actual = () => location.hash.replace(/^#/, "") || "/";
let internas = 0;

export function useRuta() {
  const [ruta, setRuta] = useState(actual);
  useEffect(() => {
    const f = () => {
      setRuta(actual());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  return ruta;
}

export function ir(ruta: string) {
  if (ruta === actual()) return;
  internas++;
  location.hash = ruta;
}

export function reemplazar(ruta: string) {
  if (ruta === actual()) return;
  location.replace(`#${ruta}`);
}

export function volver(siNo = "/") {
  if (internas > 0) {
    internas--;
    history.back();
  } else reemplazar(siNo);
}
