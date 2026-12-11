import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["600", "700", "800"],
  display: "swap",
});
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", weight: ["400", "600", "800"], display: "swap" });

export const metadata: Metadata = {
  title: "Arena Live — Competencias en vivo con ranking oficial",
  description:
    "Configura tus criterios, los jurados votan en tiempo real y el sistema arma las llaves y actualiza el ranking global. Con Supabase Realtime.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${inter.variable} ${jakarta.variable} ${mono.variable}`}>
      <body className="min-h-screen bg-white font-sans text-zinc-950">
        <SiteHeader />
        <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8">{children}</main>
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
