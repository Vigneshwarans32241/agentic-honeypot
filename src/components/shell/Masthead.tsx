"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Moon, Sun } from "lucide-react";
import { useRegister } from "@/lib/useRegister";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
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

/** Day / Dusk register picker, built from the shadcn button. */
function RegisterToggle() {
  const { register, set } = useRegister();
  return (
    <div
      role="group"
      aria-label="Colour register"
      className="flex items-center border border-rule bg-surface-2 p-[1.5px]"
    >
      {(
        [
          { id: "light" as const, label: "Day", Icon: Sun },
          { id: "dark" as const, label: "Dusk", Icon: Moon },
        ]
      ).map(({ id, label, Icon }) => {
        const active = register === id;
        return (
          <Button
            key={id}
            variant="ghost"
            size="sm"
            onClick={() => set(id)}
            aria-pressed={active}
            className={cn(
              "h-5 gap-1 rounded-none px-1.5 text-[10px]",
              active ? "bg-surface text-ink shadow-none hover:bg-surface" : "text-dim",
            )}
          >
            <Icon className="size-[10px]" strokeWidth={1.8} />
            {label}
          </Button>
        );
      })}
    </div>
  );
}

export function Masthead() {
  const pathname = usePathname() ?? "/";
  const live = useHoneypot((s) => s.sessions.filter((x) => x.status === "live").length);
  const paused = useHoneypot((s) => s.settings.paused);
  const togglePause = useHoneypot((s) => s.togglePause);

  const current =
    [...NAV].sort((a, b) => b.href.length - a.href.length).find((n) =>
      n.href === "/" ? pathname === "/" : pathname.startsWith(n.href),
    ) ?? NAV[0];

  return (
    <header className="sticky top-0 z-30 border-b border-rule bg-paper/95 backdrop-blur-[3px] md:hidden">
      <div className="flex h-11 items-center gap-3 px-5">
        <Link href="/" className="flex shrink-0 items-baseline gap-2">
          <span className="text-[12.5px] font-medium tracking-[-0.01em] text-ink">
            Honeynet<span className="text-accent">/</span>Ops
          </span>
          <span className="hidden text-[10.5px] text-dim lg:inline">Chennai</span>
        </Link>

        <span className="text-dim">/</span>

        {/* nav: a dropdown listing every surface, plus the current label */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="-ml-1 px-1.5 font-normal">
              {current.label}
              <ChevronDown className="size-3 text-dim" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-[11rem]">
            <DropdownMenuLabel>Surfaces</DropdownMenuLabel>
            {NAV.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <DropdownMenuItem key={item.href} asChild>
                  <Link href={item.href} className="justify-between">
                    <span className={active ? "text-ink" : undefined}>{item.label}</span>
                    {active ? <span className="size-[4px] rounded-full bg-accent" /> : null}
                  </Link>
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="ml-auto flex items-center gap-2">
          <span className="mr-1 hidden items-center gap-1.5 sm:flex">
            <Dot tone={paused ? "med" : "ok"} pulse={!paused} />
            <span className="text-[10.5px] text-dim">
              {paused ? "Held" : "Live"} · {live}
            </span>
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={togglePause}
            className="hidden px-1.5 text-[10.5px] sm:inline-flex"
          >
            {paused ? "Resume" : "Hold"}
          </Button>
          <Separator orientation="vertical" className="hidden h-4 sm:block" />
          <RegisterToggle />
        </div>
      </div>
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
