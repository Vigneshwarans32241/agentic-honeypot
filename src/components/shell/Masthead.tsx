"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useHoneypot } from "@/lib/store";
import { Dot } from "@/components/ui/primitives";

const NAV = [
  { href: "/", label: "Overview", n: "01" },
  { href: "/honeypots", label: "Fleet", n: "02" },
  { href: "/sessions", label: "Engagements", n: "03" },
  { href: "/suspects", label: "Dossiers", n: "04" },
  { href: "/agents", label: "Agents", n: "05" },
  { href: "/campaigns", label: "Campaigns", n: "06" },
  { href: "/cases", label: "Cases", n: "07" },
  { href: "/intel", label: "Intel", n: "08" },
  { href: "/audit", label: "Audit", n: "09" },
  { href: "/settings", label: "Controls", n: "10" },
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
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-rule bg-paper/92 backdrop-blur-[2px]">
      {/* row 1 — masthead */}
      <div className="flex items-stretch">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 border-r border-rule px-4 py-3">
          <span className="grid size-[22px] place-items-center border border-ink text-[10px] font-medium">
            H
          </span>
          <span className="leading-none">
            <span className="block text-[12.5px] font-medium tracking-[-0.01em]">
              HONEYNET<span className="text-accent">/</span>OPS
            </span>
            <span className="eyebrow mt-1 hidden sm:block">Suspect attribution grid</span>
          </span>
        </Link>

        <nav className="scroll-thin hidden items-stretch overflow-x-auto lg:flex">
          {NAV.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group relative flex flex-col justify-center border-r border-rule px-3.5 transition-colors",
                  active ? "bg-surface-2" : "hover:bg-surface-2/60",
                )}
              >
                <span className="tnum text-[8.5px] leading-none text-dim">{item.n}</span>
                <span
                  className={cn(
                    "mt-1 text-[11.5px] leading-none",
                    active ? "font-medium text-ink" : "text-muted group-hover:text-ink",
                  )}
                >
                  {item.label}
                </span>
                {active ? <span className="absolute inset-x-0 -bottom-px h-[2px] bg-accent" /> : null}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-3 px-4">
          <div className="hidden items-center gap-4 md:flex">
            <span className="flex items-center gap-1.5">
              <Dot tone={paused ? "med" : "ok"} pulse={!paused} />
              <span className="eyebrow">{paused ? "Held" : "Live"}</span>
              <span className="tnum text-[10.5px] text-ink">{live}</span>
            </span>
            <span className="h-4 w-px bg-rule" />
            <span className="tnum hidden text-[10.5px] text-muted lg:block">
              {now
                ? new Date(now).toLocaleTimeString("en-GB", {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    timeZone: "UTC",
                  })
                : "--:--:--"}{" "}
              <span className="eyebrow">UTC</span>
            </span>
          </div>

          <div className="flex items-stretch border border-rule">
            <button
              onClick={togglePause}
              className="border-r border-rule px-2 py-1 text-[9.5px] font-medium uppercase tracking-[0.08em] text-muted transition-colors hover:bg-surface-2 hover:text-ink"
            >
              {paused ? "Resume" : "Hold"}
            </button>
            <button
              onClick={toggle}
              className="px-2 py-1 text-[9.5px] font-medium uppercase tracking-[0.08em] text-muted transition-colors hover:bg-surface-2 hover:text-ink"
              aria-label="Toggle colour register"
            >
              {theme === "light" ? "Dusk" : "Day"}
            </button>
          </div>
        </div>
      </div>

      {/* row 2 — mobile nav */}
      <nav className="scroll-thin flex items-stretch overflow-x-auto border-t border-rule lg:hidden">
        {NAV.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative shrink-0 border-r border-rule px-3 py-1.5 text-[10.5px]",
                active ? "bg-surface-2 font-medium text-ink" : "text-muted",
              )}
            >
              {item.label}
              {active ? <span className="absolute inset-x-0 -bottom-px h-[2px] bg-accent" /> : null}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}

/** The wire: a ruled band of live intel headlines. */
export function Wire() {
  const events = useHoneypot((s) => s.events);
  const items = events.slice(0, 10);
  if (!items.length) return null;
  const doubled = [...items, ...items];
  return (
    <div className="relative flex items-stretch overflow-hidden border-b border-rule bg-surface">
      <span className="z-10 flex shrink-0 items-center gap-1.5 border-r border-rule bg-surface px-3 py-1">
        <Dot tone="accent" pulse />
        <span className="eyebrow text-ink">Wire</span>
      </span>
      <div className="relative flex-1 overflow-hidden py-1">
        <div className="wire flex w-max items-center whitespace-nowrap">
          {doubled.map((e, i) => (
            <span key={`${e.id}-${i}`} className="flex items-center gap-2 px-4 text-[10.5px]">
              <span className="tnum text-dim">
                {new Date(e.ts).toLocaleTimeString("en-GB", {
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "UTC",
                })}
              </span>
              <span className="font-medium uppercase tracking-[0.06em] text-ink">{e.actor}</span>
              <span className="text-muted">{e.text}</span>
              <span className="text-rule-strong">/</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
