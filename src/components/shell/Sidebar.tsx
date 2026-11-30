"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ClipboardList,
  Bot,
  Crosshair,
  FileText,
  Globe2,
  LayoutDashboard,
  Moon,
  ScrollText,
  Shield,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import { useHoneypot } from "@/lib/store";
import { useRegister } from "@/lib/useRegister";
import { Button } from "@/components/ui/button";
import { Dot } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------
   Sidebar — the whole console in one column.

   Grouped by what an analyst is doing rather than alphabetically:
   watch, investigate, understand, administer. Each row is a 30px
   target with an icon, so the rail stays scannable at a glance and the
   content area gets the full width of the screen.
   ------------------------------------------------------------------ */

const GROUPS: {
  label: string;
  items: { href: string; label: string; Icon: typeof LayoutDashboard }[];
}[] = [
  {
    label: "Watch",
    items: [
      { href: "/", label: "Overview", Icon: LayoutDashboard },
      { href: "/honeypots", label: "Fleet", Icon: Shield },
      { href: "/sessions", label: "Engagements", Icon: Activity },
    ],
  },
  {
    label: "Investigate",
    items: [
      { href: "/suspects", label: "Dossiers", Icon: Crosshair },
      { href: "/cases", label: "Cases", Icon: FileText },
      { href: "/campaigns", label: "Campaigns", Icon: Globe2 },
    ],
  },
  {
    label: "Understand",
    items: [
      { href: "/agents", label: "Agents", Icon: Bot },
      { href: "/intel", label: "Intel", Icon: ScrollText },
      { href: "/audit", label: "Audit", Icon: ClipboardList },
    ],
  },
  {
    label: "Administer",
    items: [{ href: "/settings", label: "Controls", Icon: SlidersHorizontal }],
  },
];

export function Sidebar() {
  const pathname = usePathname() ?? "/";
  const live = useHoneypot((s) => s.sessions.filter((x) => x.status === "live").length);
  const paused = useHoneypot((s) => s.settings.paused);
  const togglePause = useHoneypot((s) => s.togglePause);
  const suspects = useHoneypot((s) => s.suspects.length);
  const { register, set } = useRegister();

  return (
    <aside className="sticky top-0 hidden h-dvh w-[172px] shrink-0 flex-col border-r border-rule bg-surface-2/40 md:flex xl:w-[196px]">
      {/* wordmark */}
      <div className="flex h-11 shrink-0 items-center border-b border-rule px-4">
        <Link href="/" className="flex items-baseline gap-1.5">
          <span className="text-[12.5px] font-medium tracking-[-0.01em] text-ink">
            Honeynet<span className="text-accent">/</span>Ops
          </span>
        </Link>
      </div>

      {/* status */}
      <div className="flex items-center gap-2 border-b border-rule px-4 py-2.5">
        <Dot tone={paused ? "med" : "ok"} pulse={!paused} />
        <span className="text-[10.5px] text-dim">
          {paused ? "Held" : "Live"} · {live}
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={togglePause}
          className="ml-auto h-5 px-1 text-[10px] text-dim"
        >
          {paused ? "Resume" : "Hold"}
        </Button>
      </div>

      {/* nav */}
      <nav className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2 py-3">
        {GROUPS.map((group) => (
          <div key={group.label} className="mb-4 last:mb-0">
            <p className="mb-1 px-2 text-[9px] uppercase tracking-[0.12em] text-dim/80">
              {group.label}
            </p>
            <ul>
              {group.items.map(({ href, label, Icon }) => {
                const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex h-7 items-center gap-2 px-2 text-[11.5px] transition-colors",
                        active
                          ? "bg-surface text-ink"
                          : "text-muted hover:bg-surface/70 hover:text-ink",
                      )}
                    >
                      {active ? (
                        <span className="absolute inset-y-0 left-0 w-[2px] bg-accent" />
                      ) : null}
                      <Icon
                        className={cn("size-3.5 shrink-0", active ? "text-accent" : "text-dim")}
                        strokeWidth={1.7}
                      />
                      <span className="truncate">{label}</span>
                      {href === "/suspects" ? (
                        <span className="tnum ml-auto text-[9.5px] text-dim">{suspects}</span>
                      ) : href === "/sessions" && live > 0 ? (
                        <span className="tnum ml-auto text-[9.5px] text-ok">{live}</span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* register */}
      <div className="shrink-0 border-t border-rule p-2">
        <div className="flex items-center bg-surface p-[1.5px]">
          {(
            [
              { id: "light" as const, label: "Day", Icon: Sun },
              { id: "dark" as const, label: "Dusk", Icon: Moon },
            ]
          ).map(({ id, label, Icon }) => {
            const active = register === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => set(id)}
                aria-pressed={active}
                className={cn(
                  "flex h-6 flex-1 items-center justify-center gap-1 text-[10px] transition-colors",
                  active ? "bg-surface-2 text-ink" : "text-dim hover:text-muted",
                )}
              >
                <Icon className="size-[10px]" strokeWidth={1.8} />
                {label}
              </button>
            );
          })}
        </div>
        <p className="mt-2 px-1 text-[9px] leading-relaxed text-dim/80">
          Synthetic dataset · v1.0.0
        </p>
      </div>
    </aside>
  );
}
