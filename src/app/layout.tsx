import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Smart-Leaf — Tu Guía Inteligente de Jardinería",
  description:
    "Guía personalizada de jardinería y huerto urbano según tu clima, vivienda y flora autóctona.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#2E7D32",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-[#F7FAF7] text-gray-800">{children}</body>
    </html>
  );
}
