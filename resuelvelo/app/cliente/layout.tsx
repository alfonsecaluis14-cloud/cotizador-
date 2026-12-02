import { AreaPrivada } from "@/components/AreaPrivada";

export default function LayoutCliente({ children }: LayoutProps<"/cliente">) {
  return <AreaPrivada rol="client">{children}</AreaPrivada>;
}
