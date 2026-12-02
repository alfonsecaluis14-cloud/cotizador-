import { Droplets, Hammer, Snowflake, Wrench, Zap, type LucideProps } from "lucide-react";

const ICONOS = { snowflake: Snowflake, droplets: Droplets, zap: Zap, hammer: Hammer } as const;

/** El ícono se guarda por nombre en categories.icon (ej. "snowflake"). */
export function IconoCategoria({ nombre, ...props }: { nombre: string | null } & LucideProps) {
  const Icono = ICONOS[(nombre ?? "") as keyof typeof ICONOS] ?? Wrench;
  return <Icono aria-hidden="true" {...props} />;
}
