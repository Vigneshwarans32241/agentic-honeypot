import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { Masthead, Wire } from "@/components/shell/Masthead";
import { Toaster } from "@/components/shell/Toaster";
import { SimEngine } from "@/components/shell/SimEngine";
import { Boot } from "@/components/ui/Boot";

export const metadata: Metadata = {
  title: "HONEYNET/OPS — Agentic Honeypot Attribution Grid",
  description:
    "Agentic AI-powered interactive honeypot network for cybercrime suspect identification and behavioural profiling.",
  applicationName: "HONEYNET/OPS",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfbf9" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0d0c" },
  ],
};

/** Applies the stored/preferred register before first paint (no flash). */
const THEME_INIT = `(function(){try{var s=localStorage.getItem('hno-theme');var d=s||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=d;}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body>
        <SimEngine />
        <Masthead />
        <Wire />
        <main className="scroll-thin relative mx-auto max-w-[1560px] overflow-x-hidden pb-16">
          <Boot>{children}</Boot>
        </main>
        <Toaster />
      </body>
    </html>
  );
}
