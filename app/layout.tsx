import type { Metadata, Viewport } from "next";
import { Chakra_Petch, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { Toaster } from "sonner";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const grotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});
const chakra = Chakra_Petch({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["500", "600", "700"],
  display: "swap",
});
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", weight: ["500", "700"], display: "swap" });

const SITE_URL = "https://arena-live-ruddy.vercel.app";
const DESCRIPTION =
  "Plataforma para organizar competencias en vivo de cualquier disciplina: configura criterios, los jurados votan en tiempo real y las llaves y el ranking mundial se arman solos. Hecha con Next.js y Supabase Realtime.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "ARENA OS — Organiza cualquier competencia. En vivo.",
    template: "%s — ARENA OS",
  },
  description: DESCRIPTION,
  applicationName: "ARENA OS",
  keywords: [
    "ARENA OS",
    "Arena Live",
    "torneos en vivo",
    "votación de jurados en tiempo real",
    "marcador en vivo",
    "ranking de competencias",
    "llaves de torneo",
    "Supabase Realtime",
    "Supabase Builder Day",
    "Next.js",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "ARENA OS",
    locale: "es_CL",
    title: "ARENA OS — Organiza cualquier competencia. En vivo.",
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "ARENA OS — Organiza cualquier competencia. En vivo.",
    description: DESCRIPTION,
  },
  robots: { index: true, follow: true },
  // Código de Google Search Console: se define en Vercel como GOOGLE_SITE_VERIFICATION.
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#050608",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${grotesk.variable} ${chakra.variable} ${mono.variable}`}>
      <body className="relative min-h-screen bg-ink font-sans text-zinc-950">
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 -z-10 [background-image:linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] [background-size:48px_48px]"
        />
        <div aria-hidden className="pointer-events-none fixed -left-40 top-24 -z-10 h-[420px] w-[420px] rounded-full bg-[#3ECF8E]/15 blur-[120px]" />
        <div aria-hidden className="pointer-events-none fixed -right-40 top-40 -z-10 h-[420px] w-[420px] rounded-full bg-[#E5B84B]/15 blur-[120px]" />
        <SiteHeader />
        <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8">{children}</main>
        <Toaster position="top-center" richColors theme="dark" />
      </body>
    </html>
  );
}
