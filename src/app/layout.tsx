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
    { media: "(prefers-color-scheme: light)", color: "#f8f6f3" },
    { media: "(prefers-color-scheme: dark)", color: "#191719" },
  ],
};

/** Applies the stored/preferred register before first paint (no flash). */
const THEME_INIT = `(function(){try{var s=localStorage.getItem('hno-theme');var d=s||'light';document.documentElement.dataset.theme=d;}catch(e){document.documentElement.dataset.theme='light';}})();`;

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
      <body className="flex h-dvh flex-col overflow-hidden">
        <SimEngine />
        {/* chrome is auto-height; main claims the rest, so pages can size
            themselves against a real viewport instead of a guessed number */}
        <div className="shrink-0">
          <Masthead />
          <Wire />
        </div>
        <main className="scroll-thin relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
          <div className="mx-auto h-full max-w-[1560px]">
            <Boot>{children}</Boot>
          </div>
        </main>
        <Toaster />
      </body>
    </html>
  );
}
