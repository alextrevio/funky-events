import type { Metadata } from "next";
import { QueryProvider } from "@/lib/query-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Funky Spot - Tu Asistente IA para Eventos",
  description:
    "Encuentra los mejores venues y proveedores para tu evento. Recomendaciones personalizadas por IA, sin sesgos, basadas en calidad real.",
  keywords: ["eventos", "bodas", "venues", "proveedores", "México", "IA"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
