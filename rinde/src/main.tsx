import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { fijarHoy, hoyEs, Proveedor } from "./contexto";
import "./estilos.css";
import "./ui/instalar";

async function iniciar() {
  // Revisión de pantallas, solo con `npm run dev`: /?ejemplo=normal&hoy=2026-03-20
  if (import.meta.env.DEV) {
    const url = new URLSearchParams(location.search);
    const escena = url.get("ejemplo");
    const hoy = url.get("hoy");
    if (hoy) fijarHoy(hoy);
    if (escena) {
      const [{ ejemplo }, { cambiar, usarBase }] = await Promise.all([import("./datos/ejemplo"), import("./datos/db")]);
      usarBase("rinde-ejemplo");
      await cambiar(() => ejemplo(escena as Parameters<typeof ejemplo>[0], hoyEs()));
    }
  }
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <Proveedor>
        <App />
      </Proveedor>
    </StrictMode>,
  );
}

void iniciar();
