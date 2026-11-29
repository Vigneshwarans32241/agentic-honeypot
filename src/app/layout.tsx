import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { Sidebar } from "@/components/shell/Sidebar";
import { Topbar } from "@/components/shell/Topbar";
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
  themeColor: "#05070c",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable}`}
      suppressHydrationWarning
    >
      <body>
        <div className="app-backdrop" />
        <div className="app-grid" />
        <SimEngine />
        <div className="relative z-10 flex h-dvh overflow-hidden">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <Topbar />
            <main className="scroll-thin relative flex-1 overflow-y-auto overflow-x-hidden">
              <Boot>{children}</Boot>
            </main>
          </div>
        </div>
        <Toaster />
      </body>
    </html>
  );
}
