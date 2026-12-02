import { AreaPrivada } from "@/components/AreaPrivada";

export default function LayoutAdmin({ children }: LayoutProps<"/admin">) {
  return (
    <AreaPrivada rol="admin" etiqueta="Admin">
      {children}
    </AreaPrivada>
  );
}
