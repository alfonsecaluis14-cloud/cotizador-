import { cn } from "@/lib/utils";

/** Ícono de Resuélvelo: casa con un check (trabajo resuelto). */
export function Icono({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" aria-hidden="true" className={cn("size-9 shrink-0", className)}>
      <rect width="512" height="512" rx="120" fill="#0f766e" />
      <path
        d="M256 112 400 228v156a24 24 0 0 1-24 24H136a24 24 0 0 1-24-24V228Z"
        fill="none"
        stroke="#fff"
        strokeWidth="36"
        strokeLinejoin="round"
      />
      <path
        d="m186 304 50 50 92-100"
        fill="none"
        stroke="#5eead4"
        strokeWidth="40"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Marca({ className, claro = false }: { className?: string; claro?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <Icono />
      <span className={cn("text-xl font-extrabold tracking-tight", claro ? "text-white" : "text-primary")}>
        Resuélvelo
      </span>
    </span>
  );
}
