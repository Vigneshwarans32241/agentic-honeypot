import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { Masthead, Wire } from "@/components/shell/Masthead";
import { Sidebar } from "@/components/shell/Sidebar";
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
      <body>
        <SimEngine />
        <div className="flex items-start">
          <Sidebar />
          {/* content: the sidebar takes the left rail from lg up, and the
              mobile bar carries navigation below that */}
          <div className="min-w-0 flex-1">
            <Masthead />
            <Wire />
            <main className="scroll-thin relative mx-auto max-w-[1560px] overflow-x-hidden pb-16">
              <Boot>{children}</Boot>
            </main>
          </div>
        </div>
        <Toaster />
      </body>
    </html>
  );
}
