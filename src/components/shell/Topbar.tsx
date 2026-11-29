"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  Gauge,
  Pause,
  Play,
  Radio,
  ShieldCheck,
  Signal,
} from "lucide-react";
import { cn, clock } from "@/lib/utils";
import { useHoneypot } from "@/lib/store";
import { Badge, Segmented } from "@/components/ui/primitives";

const TITLES: Record<string, { title: string; sub: string }> = {
  "/": { title: "Mission Control", sub: "Live deception operations and attribution pipeline" },
  "/honeypots": { title: "Decoy Fleet", sub: "Instrumented honeypot surfaces and persona health" },
  "/sessions": { title: "Live Sessions", sub: "Real-time attacker engagement and analysis" },
  "/suspects": { title: "Suspect Dossiers", sub: "Correlated operator profiles and attribution confidence" },
  "/agents": { title: "Agent Mesh", sub: "Autonomous agent crew, reasoning traces and autonomy" },
  "/campaigns": { title: "Campaigns", sub: "Activity clusters and adversary operations" },
  "/cases": { title: "Case Files", sub: "Evidentiary packages for law-enforcement referral" },
  "/intel": { title: "Threat Intel", sub: "Enrichment feed and infrastructure reputation" },
  "/audit": { title: "Audit Trail", sub: "Immutable record of every agent decision" },
  "/settings": { title: "Controls", sub: "Rules of engagement, autonomy and safety limits" },
};

export function Topbar() {
  const pathname = usePathname();
  const [now, setNow] = useState<number | null>(null);
  const paused = useHoneypot((s) => s.settings.paused);
  const speed = useHoneypot((s) => s.settings.speed);
  const togglePause = useHoneypot((s) => s.togglePause);
  const setSpeed = useHoneypot((s) => s.setSpeed);
  const uptime = useHoneypot((s) => s.uptimeSec);
  const live = useHoneypot((s) => s.sessions.filter((x) => x.status === "live").length);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const meta = TITLES[pathname] ?? TITLES["/"];
  const hh = String(Math.floor(uptime / 3600)).padStart(2, "0");
  const mm = String(Math.floor((uptime % 3600) / 60)).padStart(2, "0");
  const ss = String(uptime % 60).padStart(2, "0");

  return (
    <header className="relative z-10 flex h-[58px] shrink-0 items-center gap-4 border-b border-hair bg-abyss/60 px-5 backdrop-blur-xl">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h1 className="truncate text-[14.5px] font-semibold tracking-tight text-ink">{meta.title}</h1>
          <Badge tone={paused ? "warn" : "ok"} dot>
            {paused ? "PAUSED" : "LIVE"}
          </Badge>
        </div>
        <p className="truncate text-[11px] text-dim">{meta.sub}</p>
      </div>

      <div className="hidden items-center gap-4 md:flex">
        <div className="flex items-center gap-1.5 text-dim">
          <Radio className="size-3.5" />
          <span className="mono text-[11px]">{live} live</span>
        </div>
        <div className="flex items-center gap-1.5 text-dim">
          <Signal className="size-3.5" />
          <span className="mono text-[11px]">uplink ok</span>
        </div>
        <div className="hidden items-center gap-1.5 text-dim lg:flex">
          <ShieldCheck className="size-3.5 text-emerald-400/80" />
          <span className="mono text-[11px]">guardian on</span>
        </div>
        <div className="h-6 w-px bg-hair" />
        <div className="mono text-right text-[10.5px] leading-tight text-muted">
          <p className="text-ink">{now ? clock(now) : "--:--:--"}</p>
          <p className="text-dim">uptime {hh}:{mm}:{ss}</p>
        </div>
      </div>

      <div className="h-6 w-px bg-hair" />

      <div className="flex items-center gap-1.5">
        <Gauge className="size-3.5 text-dim" />
        <Segmented
          value={String(speed) as "0.5" | "1" | "2" | "4"}
          onChange={(v) => setSpeed(Number(v) as 0.5 | 1 | 2 | 4)}
          options={[
            { value: "0.5", label: "0.5×" },
            { value: "1", label: "1×" },
            { value: "2", label: "2×" },
            { value: "4", label: "4×" },
          ]}
        />
        <button
          onClick={togglePause}
          className={cn(
            "ml-1 grid size-7 place-items-center rounded-lg border transition-colors",
            paused
              ? "border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
              : "border-hair bg-white/[0.03] text-muted hover:border-edge hover:text-ink",
          )}
          title={paused ? "Resume simulation" : "Pause simulation"}
        >
          {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
        </button>
      </div>
    </header>
  );
}
