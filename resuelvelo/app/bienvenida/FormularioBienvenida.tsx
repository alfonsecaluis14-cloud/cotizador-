"use client";

import { useState, type FormEvent } from "react";
import { House, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { mensajeErrorDatos } from "@/lib/errores";
import { cn } from "@/lib/utils";

const OPCIONES = [
  {
    rol: "client",
    titulo: "Necesito un técnico",
    texto: "Pide servicios para tu casa o negocio.",
    Icono: House,
  },
  {
    rol: "tech",
    titulo: "Soy técnico",
    texto: "Recibe trabajos cerca de ti. Luego te pediremos cédula y selfie.",
    Icono: Wrench,
  },
] as const;

type RolElegible = (typeof OPCIONES)[number]["rol"];

export function FormularioBienvenida() {
  const [nombre, setNombre] = useState("");
  const [rol, setRol] = useState<RolElegible | null>(null);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function continuar(e: FormEvent) {
    e.preventDefault();
    if (nombre.trim().length < 2) {
      setError("Escribe tu nombre.");
      return;
    }
    if (!rol) {
      setError("Elige cómo vas a usar Resuélvelo.");
      return;
    }
    setError("");
    setGuardando(true);
    try {
      const { error } = await crearClienteNavegador().rpc("set_my_role", { p_role: rol, p_full_name: nombre });
      if (error) {
        setError(mensajeErrorDatos(error));
        setGuardando(false);
        return;
      }
      // Carga completa (no router.push): la sesión cambió y así no queda ninguna pantalla vieja en memoria.
      window.location.replace("/inicio");
    } catch (e) {
      setError(mensajeErrorDatos(e as Error));
      setGuardando(false);
    }
  }

  return (
    <form className="flex flex-col gap-6" onSubmit={continuar} noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="nombre">¿Cómo te llamas?</Label>
        <Input
          id="nombre"
          name="nombre"
          autoComplete="name"
          autoCapitalize="words"
          placeholder="Nombre y apellido"
          maxLength={80}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          required
        />
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-semibold">¿Cómo vas a usar Resuélvelo?</legend>
        {OPCIONES.map(({ rol: valor, titulo, texto, Icono }) => {
          const elegido = rol === valor;
          return (
            <label
              key={valor}
              className={cn(
                "flex cursor-pointer items-center gap-4 rounded-xl border-2 p-4 transition-colors has-focus-visible:ring-[3px] has-focus-visible:ring-ring/40",
                elegido ? "border-primary bg-secondary" : "border-border hover:border-primary/50",
              )}
            >
              <input
                type="radio"
                name="rol"
                value={valor}
                checked={elegido}
                onChange={() => setRol(valor)}
                className="sr-only"
              />
              <span
                className={cn(
                  "grid size-12 shrink-0 place-items-center rounded-lg",
                  elegido ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                )}
              >
                <Icono className="size-6" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-lg font-bold">{titulo}</span>
                <span className="block text-sm text-muted-foreground">{texto}</span>
              </span>
            </label>
          );
        })}
      </fieldset>

      {error ? (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}

      <Button type="submit" size="lg" disabled={guardando}>
        {guardando ? "Guardando…" : "Continuar"}
      </Button>
    </form>
  );
}
