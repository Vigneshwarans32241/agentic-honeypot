"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Bot,
  BrainCircuit,
  Cpu,
  Gauge,
  Link2,
  Radio,
  ShieldCheck,
  Sparkles,
  Workflow,
  Zap,
} from "lucide-react";
import { useHoneypot } from "@/lib/store";
import type { Agent } from "@/lib/types";
import {
  Badge,
  KV,
  Meter,
  Panel,
  PanelHeader,
  Radial,
} from "@/components/ui/primitives";
import { cn, clock, timeAgo } from "@/lib/utils";
import { Ticker } from "@/components/ui/primitives";

const ROLE_META: Record<string, { label: string; tone: "accent" | "ok" | "warn" | "violet" | "danger"; icon: React.ElementType }> = {
  orchestrator: { label: "Mission commander", tone: "accent", icon: Workflow },
  deception: { label: "Persona actor", tone: "violet", icon: Sparkles },
  profiler: { label: "Behavioural analyst", tone: "warn", icon: BrainCircuit },
  correlator: { label: "Attribution engine", tone: "ok", icon: Link2 },
  "threat-intel": { label: "Intel broker", tone: "accent", icon: Radio },
  guardian: { label: "Safety & legal", tone: "danger", icon: ShieldCheck },
};

const LEVEL_TONE: Record<string, string> = {
  info: "text-accent",
  warn: "text-amber-300",
  alert: "text-rose-300",
  success: "text-emerald-300",
};

export default function AgentsPage() {
  const agents = useHoneypot((s) => s.agents);
  const events = useHoneypot((s) => s.events);
  const [now, setNow] = useState(0);
  const [focus, setFocus] = useState<string>(agents[0]?.id ?? "");

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const activeAgent = agents.find((a) => a.id === focus) ?? agents[0];
  const totalTasks = agents.reduce((a, x) => a + x.tasksCompleted, 0);
  const avgAcc = Math.round(agents.reduce((a, x) => a + x.accuracy, 0) / agents.length);
  const avgLatency = Math.round(agents.reduce((a, x) => a + x.avgLatencyMs, 0) / agents.length);

  const ticker = events.slice(0, 12).map((e) => `${e.actor}: ${e.text}`);

  return (
    <div className="space-y-4 p-5">
      <Panel>
        <div className="flex flex-wrap items-center gap-4 p-4">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-lg border border-accent/30 bg-accent/10 text-accent">
              <Bot className="size-4" />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-ink">Autonomous agent mesh</p>
              <p className="text-[10.5px] text-dim">Six cooperating agents · shared memory · human-on-the-loop</p>
            </div>
          </div>
          <div className="ml-auto grid grid-cols-3 gap-5">
            <Mini icon={<Activity />} label="Tasks executed" value={totalTasks.toLocaleString()} />
            <Mini icon={<Gauge />} label="Mean accuracy" value={`${avgAcc}%`} />
            <Mini icon={<Zap />} label="Mean latency" value={`${avgLatency}ms`} />
          </div>
        </div>
        <div className="border-t border-hair bg-black/25 px-4 py-1.5">
          <Ticker items={ticker} />
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {agents.map((a) => {
          const meta = ROLE_META[a.role];
          const Icon = meta.icon;
          return (
            <button
              key={a.id}
              onClick={() => setFocus(a.id)}
              className={cn(
                "panel panel-hover p-3.5 text-left",
                focus === a.id && "border-accent/40 bg-panel",
              )}
            >
              <div className="flex items-start gap-2.5">
                <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-hair bg-black/40 text-[15px] text-accent">
                  {a.avatar}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="mono text-[12.5px] font-semibold tracking-wide text-ink">{a.name}</p>
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        a.status === "active" ? "bg-emerald-400" : a.status === "thinking" ? "animate-pulse bg-accent" : "bg-slate-600",
                      )}
                    />
                  </div>
                  <p className="text-[10px] text-dim">{meta.label}</p>
                  <p className="mono mt-0.5 truncate text-[9px] text-dim/70">{a.model}</p>
                </div>
                <Badge tone={meta.tone} className="shrink-0 text-[8.5px]">{a.status}</Badge>
              </div>
              <p className="mt-2 line-clamp-2 text-[10.5px] leading-snug text-muted">{a.description}</p>
              <div className="mt-2.5 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="label w-[50px] text-[8px]">Autonomy</span>
                  <Meter value={a.autonomy} tone={a.autonomy > 80 ? "warn" : "accent"} height="h-1" />
                  <span className="mono w-6 text-right text-[9px] text-dim">{a.autonomy}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="label w-[50px] text-[8px]">Accuracy</span>
                  <Meter value={a.accuracy} tone="ok" height="h-1" />
                  <span className="mono w-6 text-right text-[9px] text-dim">{a.accuracy}</span>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-hair pt-1.5">
                <span className="mono text-[9px] text-dim">{a.tasksCompleted.toLocaleString()} tasks</span>
                <span className="mono text-[9px] text-dim">{a.avgLatencyMs}ms</span>
                <span className="mono text-[9px] text-accent">{a.log.length} trace</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_1.5fr]">
        {activeAgent ? (
          <>
            <Panel>
              <PanelHeader
                title={`${activeAgent.name} · control`}
                subtitle={ROLE_META[activeAgent.role].label}
                icon={<Cpu />}
                right={<Badge tone="accent" dot>{activeAgent.status}</Badge>}
              />
              <div className="flex items-center gap-4 p-4">
                <Radial value={activeAgent.autonomy} size={78} label={`${activeAgent.autonomy}`} sublabel="autonomy" tone="#a78bfa" />
                <div className="flex-1">
                  <p className="text-[11.5px] leading-relaxed text-muted">{activeAgent.description}</p>
                  <div className="mt-2 space-y-0.5">
                    <KV k="Model" v={activeAgent.model} mono />
                    <KV k="Accuracy" v={`${activeAgent.accuracy}%`} />
                    <KV k="Latency" v={`${activeAgent.avgLatencyMs}ms p50`} />
                    <KV k="Focus" v={activeAgent.focus ?? "standing by"} mono />
                  </div>
                </div>
              </div>
              <div className="border-t border-hair p-3">
                <p className="label mb-1.5">Autonomy policy</p>
                <div className="space-y-1.5">
                  {[
                    ["Decide & act", activeAgent.autonomy],
                    ["Act with guardian review", Math.max(0, activeAgent.autonomy - 20)],
                    ["Recommend to analyst", Math.max(0, 100 - activeAgent.autonomy)],
                  ].map(([label, width], i) => (
                    <div key={label as string} className="flex items-center gap-2">
                      <span className="w-[130px] shrink-0 text-[10px] text-dim">{label}</span>
                      <Meter value={width as number} tone={i === 0 ? "warn" : i === 1 ? "accent" : "ok"} height="h-1" />
                    </div>
                  ))}
                </div>
              </div>
            </Panel>

            <Panel>
              <PanelHeader
                title="Reasoning traces"
                subtitle="Live internal monologue — newest first"
                icon={<BrainCircuit />}
                right={<span className="mono text-[9.5px] text-dim">{now ? clock(now) : "--:--:--"}</span>}
              />
              <div className="scroll-thin max-h-[440px] overflow-y-auto p-1">
                {activeAgent.log.map((entry) => (
                  <div key={entry.id} className="fade-up flex gap-2.5 rounded-md px-2.5 py-2 hover:bg-white/[0.02]">
                    <span className="mono mt-0.5 shrink-0 text-[9px] text-dim/70">{clock(entry.ts)}</span>
                    <span className={cn("mt-0.5 shrink-0", LEVEL_TONE[entry.level])}>
                      <Sparkles className="size-3" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11.5px] leading-snug text-muted">{entry.text}</p>
                      {entry.sessionId ? (
                        <span className="mono mt-0.5 inline-block rounded bg-white/[0.04] px-1 text-[8.5px] text-dim">{entry.sessionId}</span>
                      ) : null}
                    </div>
                    <span className="mono ml-auto shrink-0 text-[8.5px] text-dim/60">{timeAgo(entry.ts, now || Date.now())}</span>
                  </div>
                ))}
              </div>
            </Panel>
          </>
        ) : null}
      </div>

      <Panel>
        <PanelHeader title="Inter-agent collaboration graph" subtitle="How the mesh hands work between agents" icon={<Workflow />} />
        <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["ORCHESTRA → MIRAGE", "Assigns persona + engagement budget per intrusion"],
            ["MIRAGE → PROFILER", "Streams utterances with per-turn context windows"],
            ["PROFILER → NEXUS", "Emits trait bundles + skill/locale inference"],
            ["NEXUS → SENTRY", "Requests infra reputation and MITRE enrichment"],
            ["SENTRY → GUARDIAN", "Submits referrals for scope + legal validation"],
            ["GUARDIAN → ORCHESTRA", "Approves, blocks or throttles each engagement"],
          ].map(([edge, desc]) => (
            <div key={edge} className="panel-inset px-3 py-2">
              <p className="mono text-[10.5px] font-semibold text-accent">{edge}</p>
              <p className="mt-0.5 text-[10px] leading-snug text-dim">{desc}</p>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function Mini({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-dim [&_svg]:size-3.5">{icon}</span>
      <div>
        <p className="mono text-[12.5px] font-semibold text-ink">{value}</p>
        <p className="label text-[8px]">{label}</p>
      </div>
    </div>
  );
}
