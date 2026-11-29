"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useHoneypot } from "@/lib/store";
import { Dot } from "@/components/ui/primitives";

const NAV = [
  { href: "/", label: "Overview" },
  { href: "/honeypots", label: "Fleet" },
  { href: "/sessions", label: "Engagements" },
  { href: "/suspects", label: "Dossiers" },
  { href: "/agents", label: "Agents" },
  { href: "/campaigns", label: "Campaigns" },
  { href: "/cases", label: "Cases" },
  { href: "/intel", label: "Intel" },
  { href: "/audit", label: "Audit" },
  { href: "/settings", label: "Controls" },
];

function useTheme() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    const stored = window.localStorage.getItem("hno-theme") as "light" | "dark" | null;
    const initial =
      stored ?? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    setTheme(initial);
    document.documentElement.dataset.theme = initial;
  }, []);
  const toggle = () => {
    setTheme((t) => {
      const next = t === "light" ? "dark" : "light";
      document.documentElement.dataset.theme = next;
      window.localStorage.setItem("hno-theme", next);
      return next;
    });
  };
  return { theme, toggle };
}

export function Masthead() {
  const pathname = usePathname();
  const live = useHoneypot((s) => s.sessions.filter((x) => x.status === "live").length);
  const paused = useHoneypot((s) => s.settings.paused);
  const togglePause = useHoneypot((s) => s.togglePause);
  const { theme, toggle } = useTheme();

  return (
    <header className="sticky top-0 z-30 bg-paper/95 backdrop-blur-[3px]">
      {/* wordmark row */}
      <div className="flex items-center gap-4 px-6 py-3.5">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="text-[13px] font-medium tracking-[-0.01em]">
            Honeynet<span className="text-accent">/</span>Ops
          </span>
          <span className="hidden text-[11px] text-dim sm:block">Suspect attribution grid</span>
        </Link>

        <div className="ml-auto flex items-center gap-4">
          <span className="hidden items-center gap-1.5 sm:flex">
            <Dot tone={paused ? "med" : "ok"} pulse={!paused} />
            <span className="text-[11px] text-dim">
              {paused ? "Held" : "Live"} · {live}
            </span>
          </span>
          <button
            onClick={togglePause}
            className="text-[11px] text-dim transition-colors hover:text-ink"
          >
            {paused ? "Resume" : "Hold"}
          </button>
          <button
            onClick={toggle}
            className="text-[11px] text-dim transition-colors hover:text-ink"
            aria-label="Toggle colour register"
          >
            {theme === "light" ? "Dusk" : "Day"}
          </button>
        </div>
      </div>

      {/* nav row */}
      <nav className="scroll-thin flex items-stretch gap-1 overflow-x-auto border-b border-rule px-5">
        {NAV.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative shrink-0 px-2.5 pb-2 pt-1 text-[12px] transition-colors",
                active ? "text-ink" : "text-dim hover:text-muted",
              )}
            >
              {item.label}
              {active ? <span className="absolute inset-x-2 -bottom-px h-[1.5px] bg-accent" /> : null}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}

/** A single calm line of context — replaces the old scrolling wire. */
export function Wire() {
  const events = useHoneypot((s) => s.events);
  const events24 = events.slice(0, 1);
  const e = events24[0];
  if (!e) return null;
  return (
    <div className="flex items-center gap-2 border-b border-rule px-6 py-1.5">
      <Dot tone={e.level === "alert" ? "crit" : e.level === "warn" ? "med" : "ok"} />
      <span className="text-[11px] text-dim">
        <span className="text-ink">{e.actor}</span> — {e.text}
      </span>
      <span className="tnum ml-auto hidden shrink-0 text-[10px] text-dim sm:block">
        {new Date(e.ts).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })} UTC
      </span>
    </div>
  );
}
