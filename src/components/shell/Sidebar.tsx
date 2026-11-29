"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Boxes,
  Bot,
  FileText,
  Fingerprint,
  LayoutDashboard,
  Radar,
  ScrollText,
  Settings2,
  ShieldAlert,
  Target,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useHoneypot } from "@/lib/store";

const NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard, hint: "Mission control" },
  { href: "/honeypots", label: "Decoy Fleet", icon: Boxes, hint: "Honeypot surfaces" },
  { href: "/sessions", label: "Live Sessions", icon: Activity, hint: "Engagement feed" },
  { href: "/suspects", label: "Suspect Dossiers", icon: Fingerprint, hint: "Attribution" },
  { href: "/agents", label: "Agent Mesh", icon: Bot, hint: "Autonomous crew" },
  { href: "/campaigns", label: "Campaigns", icon: Target, hint: "Cluster tracking" },
  { href: "/cases", label: "Case Files", icon: FileText, hint: "Law-enforcement pkgs" },
  { href: "/intel", label: "Threat Intel", icon: Radar, hint: "Enrichment feed" },
  { href: "/audit", label: "Audit Trail", icon: ScrollText, hint: "Every agent action" },
  { href: "/settings", label: "Controls", icon: Settings2, hint: "Rules of engagement" },
];

export function Sidebar() {
  const pathname = usePathname();
  const liveCount = useHoneypot((s) => s.sessions.filter((x) => x.status === "live").length);
  const paused = useHoneypot((s) => s.settings.paused);
  const suspects = useHoneypot((s) => s.suspects.length);
  const ref = useHoneypot((s) => s.suspects.filter((p) => p.status === "referred").length);

  return (
    <aside className="relative z-20 flex w-[236px] shrink-0 flex-col border-r border-hair bg-abyss/70 backdrop-blur-xl">
      {/* brand */}
      <div className="flex items-center gap-2.5 px-4 py-4">
        <div className="relative grid size-9 place-items-center rounded-lg border border-accent/30 bg-accent/10 text-accent">
          <ShieldAlert className="size-[18px]" strokeWidth={1.9} />
          <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-emerald-400 shadow-[0_0_8px_2px] shadow-emerald-500/50" />
        </div>
        <div className="min-w-0">
          <p className="text-[13px] font-semibold leading-tight tracking-tight">HONEYNET<span className="text-accent">/OPS</span></p>
          <p className="mono text-[9.5px] uppercase tracking-[0.16em] text-dim">Suspect attribution grid</p>
        </div>
      </div>

      <div className="mx-4 mb-3 rounded-lg border border-hair bg-black/30 px-2.5 py-2">
        <div className="flex items-center justify-between">
          <span className="label">Grid state</span>
          <span className={cn("mono flex items-center gap-1.5 text-[10px]", paused ? "text-amber-300" : "text-emerald-300")}>
            <span className={cn("size-1.5 rounded-full", paused ? "bg-amber-400" : "animate-pulse bg-emerald-400")} />
            {paused ? "PAUSED" : "LIVE"}
          </span>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1 text-center">
          <div>
            <p className="mono text-[13px] font-semibold text-ink">{liveCount}</p>
            <p className="label text-[8px]">Live</p>
          </div>
          <div>
            <p className="mono text-[13px] font-semibold text-ink">{suspects}</p>
            <p className="label text-[8px]">Dossiers</p>
          </div>
          <div>
            <p className="mono text-[13px] font-semibold text-accent">{ref}</p>
            <p className="label text-[8px]">Referred</p>
          </div>
        </div>
      </div>

      <nav className="scroll-thin flex-1 overflow-y-auto px-2 pb-4">
        <p className="label mb-1.5 px-2 pt-1">Operations</p>
        <div className="space-y-0.5">
          {NAV.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group flex items-center gap-2.5 rounded-lg px-2 py-[7px] text-[12.5px] transition-colors",
                  active
                    ? "bg-white/[0.07] text-ink"
                    : "text-muted hover:bg-white/[0.035] hover:text-ink",
                )}
              >
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-md border transition-colors",
                    active
                      ? "border-accent/30 bg-accent/10 text-accent"
                      : "border-transparent text-dim group-hover:text-muted",
                  )}
                >
                  <Icon className="size-[14px]" strokeWidth={1.9} />
                </span>
                <span className="flex-1 truncate">{item.label}</span>
                {item.href === "/sessions" && liveCount > 0 ? (
                  <span className="mono rounded bg-rose-500/15 px-1 text-[9.5px] text-rose-300">{liveCount}</span>
                ) : null}
                {active ? <span className="size-1 rounded-full bg-accent" /> : null}
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="border-t border-hair px-4 py-3">
        <p className="label mb-1">Engagement doctrine</p>
        <p className="text-[10.5px] leading-relaxed text-dim">
          Decoys may deceive, never threaten. Allowlisted traffic is never engaged.
          Every agent action is hash-chained.
        </p>
        <div className="mono mt-2 flex items-center justify-between text-[9px] text-dim/70">
          <span>v1.0.0</span>
          <span className="flex items-center gap-1"><span className="size-1 rounded-full bg-emerald-400" />guardian</span>
        </div>
      </div>
    </aside>
  );
}
