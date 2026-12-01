import type { Metadata, Viewport } from "next";
import "./globals.css";
import { NOMBRE_APP } from "@/lib/config";
import { AppProvider } from "@/components/AppProvider";
import { AppShell } from "@/components/AppShell";
import { RegistrarSW } from "@/components/RegistrarSW";

const URL_APP =
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(URL_APP),
  title: `${NOMBRE_APP} · Cotiza, factura y cobra`,
  description: "Cotiza, factura y cobra tus trabajos de construcción desde el celular. PDF con tu logo por WhatsApp.",
  applicationName: NOMBRE_APP,
  appleWebApp: { capable: true, title: NOMBRE_APP, statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ea580c",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className="antialiased">
        <RegistrarSW />
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
