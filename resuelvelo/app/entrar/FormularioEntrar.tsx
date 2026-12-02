"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { MessageCircle, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { formatearMientrasEscribe, formatearTelefono, normalizarTelefonoRD } from "@/lib/telefono";
import { mensajeErrorEntrar } from "@/lib/errores";

type Canal = "sms" | "whatsapp";
const ESPERA_REENVIO_S = 60;

export function FormularioEntrar({ whatsapp }: { whatsapp: boolean }) {
  const [paso, setPaso] = useState<"telefono" | "codigo">("telefono");
  const [numero, setNumero] = useState("");
  const [telefono, setTelefono] = useState(""); // +1XXXXXXXXXX ya validado
  const [canal, setCanal] = useState<Canal>("sms");
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [espera, setEspera] = useState(0);
  const campoCodigo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  useEffect(() => {
    if (paso === "codigo") campoCodigo.current?.focus();
  }, [paso]);

  async function enviarCodigo(canalElegido: Canal, tel = telefono) {
    setError("");
    setEnviando(true);
    try {
      const { error } = await crearClienteNavegador().auth.signInWithOtp({
        phone: tel,
        options: { channel: canalElegido },
      });
      if (error) {
        setError(mensajeErrorEntrar(error));
        return false;
      }
      setCanal(canalElegido);
      setEspera(ESPERA_REENVIO_S);
      return true;
    } catch (e) {
      setError(mensajeErrorEntrar(e as Error));
      return false;
    } finally {
      setEnviando(false);
    }
  }

  async function pedirCodigo(canalElegido: Canal) {
    const tel = normalizarTelefonoRD(numero);
    if (!tel) {
      setError("Escribe tu celular de 10 dígitos, por ejemplo 809 555 1234.");
      return;
    }
    setTelefono(tel);
    if (await enviarCodigo(canalElegido, tel)) {
      setCodigo("");
      setPaso("codigo");
    }
  }

  async function confirmarCodigo(e: FormEvent) {
    e.preventDefault();
    const token = codigo.replace(/\D/g, "");
    if (token.length < 6) {
      setError("Escribe el código completo de 6 dígitos.");
      return;
    }
    setError("");
    setEnviando(true);
    try {
      const { error } = await crearClienteNavegador().auth.verifyOtp({ phone: telefono, token, type: "sms" });
      if (error) {
        setError(mensajeErrorEntrar(error));
        setEnviando(false);
        return;
      }
      const siguiente = new URLSearchParams(window.location.search).get("siguiente");
      // Carga completa (no router.push): la sesión cambió y así no queda ninguna pantalla vieja en memoria.
      window.location.replace(siguiente ? `/inicio?siguiente=${encodeURIComponent(siguiente)}` : "/inicio");
    } catch (e) {
      setError(mensajeErrorEntrar(e as Error));
      setEnviando(false);
    }
  }

  if (paso === "telefono") {
    return (
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          pedirCodigo("sms");
        }}
        noValidate
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor="telefono">Tu número de celular</Label>
          <div className="flex items-stretch gap-2">
            <span className="flex items-center rounded-lg border-2 border-input bg-muted px-3 text-base font-semibold text-muted-foreground">
              +1
            </span>
            <Input
              id="telefono"
              name="telefono"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="809 555 1234"
              value={numero}
              onChange={(e) => setNumero(formatearMientrasEscribe(e.target.value))}
              aria-invalid={Boolean(error) || undefined}
              aria-describedby={error ? "error-entrar" : undefined}
              autoFocus
              required
            />
          </div>
        </div>

        {error ? <MensajeError id="error-entrar" texto={error} /> : null}

        <Button type="submit" size="lg" disabled={enviando}>
          <Smartphone aria-hidden="true" />
          {enviando && canal === "sms" ? "Enviando…" : "Recibir código por SMS"}
        </Button>
        {whatsapp ? (
          <Button type="button" variant="outline" size="lg" disabled={enviando} onClick={() => pedirCodigo("whatsapp")}>
            <MessageCircle aria-hidden="true" />
            Recibir por WhatsApp
          </Button>
        ) : null}
        <p className="text-center text-xs text-muted-foreground">
          Usamos tu número solo para tu cuenta y para avisarte de tus trabajos.
        </p>
      </form>
    );
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={confirmarCodigo} noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="codigo">Código de 6 dígitos</Label>
        <p className="text-sm text-muted-foreground">
          Lo enviamos por {canal === "whatsapp" ? "WhatsApp" : "SMS"} al{" "}
          <strong className="text-foreground">{formatearTelefono(telefono)}</strong>.
        </p>
        <Input
          ref={campoCodigo}
          id="codigo"
          name="codigo"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={10}
          placeholder="••••••"
          className="h-14 text-center text-2xl font-bold tracking-[0.4em]"
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? "error-entrar" : undefined}
          required
        />
      </div>

      {error ? <MensajeError id="error-entrar" texto={error} /> : null}

      <Button type="submit" size="lg" disabled={enviando}>
        {enviando ? "Confirmando…" : "Entrar"}
      </Button>

      <div className="flex items-center justify-between gap-2 text-sm">
        <Button
          type="button"
          variant="link"
          className="h-auto px-0"
          onClick={() => {
            setPaso("telefono");
            setError("");
          }}
        >
          Cambiar número
        </Button>
        <Button
          type="button"
          variant="link"
          className="h-auto px-0"
          disabled={espera > 0 || enviando}
          onClick={() => enviarCodigo(canal)}
        >
          {espera > 0 ? `Reenviar en ${espera} s` : "Reenviar código"}
        </Button>
      </div>
    </form>
  );
}

function MensajeError({ id, texto }: { id: string; texto: string }) {
  return (
    <p id={id} role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-medium text-destructive">
      {texto}
    </p>
  );
}
