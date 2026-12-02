import type { Metadata, Viewport } from "next";
import "./globals.css";
import { RegistrarSW } from "@/components/RegistrarSW";

const URL_APP =
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(URL_APP),
  title: {
    default: "Resuélvelo · Técnicos verificados para tu casa",
    template: "%s · Resuélvelo",
  },
  description:
    "Aire acondicionado, plomería y electricidad en el Gran Santo Domingo. Precio claro antes de confirmar, técnicos verificados y seguimiento en vivo.",
  applicationName: "Resuélvelo",
  appleWebApp: { capable: true, title: "Resuélvelo", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0f766e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-DO" className="h-full">
      <body className="min-h-full flex flex-col">
        {children}
        <RegistrarSW />
      </body>
    </html>
  );
}
