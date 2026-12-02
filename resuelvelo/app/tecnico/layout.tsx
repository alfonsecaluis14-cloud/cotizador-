import { AreaPrivada } from "@/components/AreaPrivada";

export default function LayoutTecnico({ children }: LayoutProps<"/tecnico">) {
  return (
    <AreaPrivada rol="tech" etiqueta="Técnico">
      {children}
    </AreaPrivada>
  );
}
