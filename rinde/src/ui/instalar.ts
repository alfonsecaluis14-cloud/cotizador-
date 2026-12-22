import { useSyncExternalStore } from "react";

interface EventoInstalar extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let evento: EventoInstalar | null = null;
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  evento = e as EventoInstalar;
  avisar();
});
window.addEventListener("appinstalled", () => {
  evento = null;
  avisar();
});

const instalada = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
const esIphone = /iPhone|iPad|iPod/.test(navigator.userAgent);

export type FormaInstalar = "boton" | "iphone" | "menu" | "instalada";

export function useInstalar() {
  const hay = useSyncExternalStore((f) => (oyentes.add(f), () => oyentes.delete(f)), () => evento !== null);
  const forma: FormaInstalar = instalada() ? "instalada" : hay ? "boton" : esIphone ? "iphone" : "menu";
  const instalar = async () => {
    const e = evento;
    if (!e) return;
    await e.prompt();
    await e.userChoice;
    evento = null;
    avisar();
  };
  return { forma, instalar };
}
