"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { crearClienteNavegador } from "@/lib/supabase/client";

export function BotonSalir() {
  const [saliendo, setSaliendo] = useState(false);

  async function salir() {
    setSaliendo(true);
    await crearClienteNavegador().auth.signOut();
    // Carga completa (no router.push): la sesión cambió y así no queda ninguna pantalla vieja en memoria.
    window.location.replace("/");
  }

  return (
    <Button variant="ghost" size="sm" onClick={salir} disabled={saliendo}>
      <LogOut aria-hidden="true" />
      {saliendo ? "Saliendo…" : "Salir"}
    </Button>
  );
}
