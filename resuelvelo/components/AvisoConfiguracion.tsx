import { TriangleAlert } from "lucide-react";

/** Se muestra mientras falten las variables de Supabase en Vercel (o en .env.local). */
export function AvisoConfiguracion() {
  return (
    <div role="alert" className="flex gap-3 rounded-xl border-2 border-warning/40 bg-amber-50 p-4 text-sm text-amber-950">
      <TriangleAlert className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
      <div className="space-y-1">
        <p className="font-bold">Falta conectar Supabase</p>
        <p>
          Agrega <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> y{" "}
          <code className="font-mono">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> en Vercel (o en{" "}
          <code className="font-mono">.env.local</code>) y vuelve a publicar. Los pasos están en el README.
        </p>
      </div>
    </div>
  );
}
