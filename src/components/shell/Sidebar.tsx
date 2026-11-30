"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  Activity,
  ClipboardList,
  Bot,
  Crosshair,
  FileText,
  Globe2,
  LayoutDashboard,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  ScrollText,
  Shield,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import { useHoneypot } from "@/lib/store";
import { useRegister } from "@/lib/useRegister";
import { useSidebar } from "@/lib/useSidebar";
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
  const { collapsed, toggle } = useSidebar();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "[" || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      e.preventDefault();
      toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-rule bg-surface-2/40 transition-[width] duration-150 md:flex",
        collapsed ? "w-[46px]" : "w-[172px] xl:w-[196px]",
      )}
    >
      {/* wordmark */}
      <div
        className={cn(
          "flex h-11 shrink-0 items-center border-b border-rule",
          collapsed ? "justify-center px-1" : "px-3",
        )}
      >
        {collapsed ? null : (
          <Link href="/" className="flex items-baseline gap-1.5">
            <span className="text-[12.5px] font-medium tracking-[-0.01em] text-ink">
              Honeynet<span className="text-accent">/</span>Ops
            </span>
          </Link>
        )}
        <button
          type="button"
          onClick={toggle}
          title={collapsed ? "Show sidebar ( [ )" : "Hide sidebar ( [ )"}
          aria-label={collapsed ? "Show sidebar" : "Hide sidebar"}
          aria-expanded={!collapsed}
          className={cn(
            "flex size-6 items-center justify-center text-dim transition-colors hover:text-ink",
            collapsed ? "" : "ml-auto",
          )}
        >
          {collapsed ? (
            <PanelLeftOpen className="size-3.5" strokeWidth={1.7} />
          ) : (
            <PanelLeftClose className="size-3.5" strokeWidth={1.7} />
          )}
        </button>
      </div>

      {/* status */}
      <div
        className={cn(
          "flex items-center border-b border-rule py-2.5",
          collapsed ? "justify-center px-1" : "gap-2 px-4",
        )}
      >
        <Dot tone={paused ? "med" : "ok"} pulse={!paused} />
        {collapsed ? null : (
          <>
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
          </>
        )}
      </div>

      {/* nav */}
      <nav className={cn("scroll-thin min-h-0 flex-1 overflow-y-auto py-3", collapsed ? "px-1" : "px-2")}>
        {GROUPS.map((group) => (
          <div key={group.label} className="mb-4 last:mb-0">
            {collapsed ? (
              <div className="mx-1 mb-1.5 h-px bg-rule" />
            ) : (
              <p className="mb-1 px-2 text-[9px] uppercase tracking-[0.12em] text-dim/80">
                {group.label}
              </p>
            )}
            <ul>
              {group.items.map(({ href, label, Icon }) => {
                const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      title={collapsed ? label : undefined}
                      aria-label={label}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex h-7 items-center text-[11.5px] transition-colors",
                        collapsed ? "justify-center px-0" : "gap-2 px-2",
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
                      {collapsed ? null : <span className="truncate">{label}</span>}
                      {collapsed ? null : href === "/suspects" ? (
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
      <div className={cn("shrink-0 border-t border-rule", collapsed ? "p-1" : "p-2")}>
        <div className={cn("flex items-center bg-surface p-[1.5px]", collapsed && "flex-col gap-[1.5px]")}>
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
                title={label}
                className={cn(
                  "flex h-6 items-center justify-center gap-1 text-[10px] transition-colors",
                  collapsed ? "w-full" : "flex-1",
                  active ? "bg-surface-2 text-ink" : "text-dim hover:text-muted",
                )}
              >
                <Icon className="size-[10px]" strokeWidth={1.8} />
                {collapsed ? null : label}
              </button>
            );
          })}
        </div>
        {collapsed ? null : (
          <p className="mt-2 px-1 text-[9px] leading-relaxed text-dim/80">
            Synthetic dataset · v1.0.0
          </p>
        )}
      </div>
    </aside>
  );
}
