"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRegister } from "@/lib/useRegister";
import { cn, hhmm } from "@/lib/utils";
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

function SunGlyph() {
  return (
    <svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true" className="shrink-0">
      <circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" strokeWidth="1.2" />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        const x1 = 8 + Math.cos(a) * 5.2;
        const y1 = 8 + Math.sin(a) * 5.2;
        const x2 = 8 + Math.cos(a) * 7;
        const y2 = 8 + Math.sin(a) * 7;
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
}

function MoonGlyph() {
  return (
    <svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true" className="shrink-0">
      <path
        d="M10.6 2.2a6 6 0 1 0 3.2 8.6 4.9 4.9 0 0 1-3.2-8.6Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Segmented Day/Dusk control: both options visible, current one inked. */
function RegisterToggle() {
  const { register, set } = useRegister();
  return (
    <div
      role="group"
      aria-label="Colour register"
      className="flex items-center border border-rule bg-surface-2 p-[2px]"
    >
      <button
        type="button"
        onClick={() => set("light")}
        aria-pressed={register === "light"}
        className={cn(
          "flex items-center gap-1 px-1.5 py-[3px] text-[10.5px] transition-colors",
          register === "light" ? "bg-surface text-ink" : "text-dim hover:text-ink",
        )}
      >
        <SunGlyph />
        Day
      </button>
      <button
        type="button"
        onClick={() => set("dark")}
        aria-pressed={register === "dark"}
        className={cn(
          "flex items-center gap-1 px-1.5 py-[3px] text-[10.5px] transition-colors",
          register === "dark" ? "bg-surface text-ink" : "text-dim hover:text-ink",
        )}
      >
        <MoonGlyph />
        Dusk
      </button>
    </div>
  );
}

export function Masthead() {
  const pathname = usePathname();
  const live = useHoneypot((s) => s.sessions.filter((x) => x.status === "live").length);
  const paused = useHoneypot((s) => s.settings.paused);
  const togglePause = useHoneypot((s) => s.togglePause);

  return (
    <header className="sticky top-0 z-30 bg-paper/95 backdrop-blur-[3px]">
      {/* wordmark row */}
      <div className="flex items-center gap-4 px-6 py-3.5">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="text-[13px] font-medium tracking-[-0.01em]">
            Honeynet<span className="text-accent">/</span>Ops
          </span>
          <span className="hidden text-[11px] text-dim sm:block">
            Chennai · Suspect attribution grid
          </span>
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
          <RegisterToggle />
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
        {hhmm(e.ts)} IST
      </span>
    </div>
  );
}
