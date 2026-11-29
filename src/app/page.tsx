"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  Activity,
  ArrowRight,
  Bot,
  Fingerprint,
  Radar,
  ShieldAlert,
  Sparkles,
  Target,
  Zap,
} from "lucide-react";
import { useHoneypot } from "@/lib/store";
import {
  Badge,
  BarChart,
  Meter,
  Panel,
  PanelHeader,
  Sparkline,
  Ticker,
} from "@/components/ui/primitives";
import { WorldMap } from "@/components/WorldMap";
import { EventLine, SessionRow, Stat, SuspectRow } from "@/components/Cards";
import { ARCHETYPE_LABEL, INTENT_LABEL } from "@/data/attacks";
import { cn, pct, timeAgo } from "@/lib/utils";

export default function OverviewPage() {
  const sessions = useHoneypot((s) => s.sessions);
  const suspects = useHoneypot((s) => s.suspects);
  const services = useHoneypot((s) => s.services);
  const world = useHoneypot((s) => s.world);
  const events = useHoneypot((s) => s.events);
  const agents = useHoneypot((s) => s.agents);
  const campaigns = useHoneypot((s) => s.campaigns);
  const cases = useHoneypot((s) => s.cases);
  const settings = useHoneypot((s) => s.settings);

  const stats = useMemo(() => {
    const live = sessions.filter((s) => s.status === "live").length;
    const detections = sessions.reduce((a, s) => a + s.detections.length, 0);
    const critical = sessions.filter((s) => s.severity === "critical").length;
    const avgConf = Math.round(
      suspects.reduce((a, s) => a + s.confidence, 0) / (suspects.length || 1),
    );
    return { live, detections, critical, avgConf, referred: suspects.filter((p) => p.status === "referred").length };
  }, [sessions, suspects]);

  const sparkSessions = useMemo(
    () => Array.from({ length: 24 }, (_, i) => 8 + Math.round(Math.sin(i / 2.4) * 5 + (i % 5) * 2 + (i > 17 ? 6 : 0))),
    [],
  );
  const sparkIntel = useMemo(
    () => Array.from({ length: 24 }, (_, i) => 20 + i * 2 + Math.round(Math.cos(i / 3) * 6)),
    [],
  );

  const intentBars = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions) map.set(s.intent, (map.get(s.intent) ?? 0) + 1);
    const entries = [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
    return { data: entries.map((e) => e[1]), labels: entries.map((e) => INTENT_LABEL[e[0] as keyof typeof INTENT_LABEL].split(" ")[0]) };
  }, [sessions]);

  const topSuspects = useMemo(
    () => [...suspects].sort((a, b) => b.threatScore - a.threatScore).slice(0, 5),
    [suspects],
  );

  const recentSessions = useMemo(
    () => [...sessions].sort((a, b) => b.startedAt - a.startedAt).slice(0, 6),
    [sessions],
  );

  const tickerItems = useMemo(
    () => [
      `${sessions.length} engagements analysed across 5 decoy surfaces`,
      `${stats.live} adversarial session${stats.live === 1 ? "" : "s"} live`,
      `${suspects.length} suspect dossiers, ${stats.referred} referred to LE`,
      `guardian blocked ${services.length * 3} allowlisted probes today`,
      `mean attribution confidence ${stats.avgConf}%`,
      `${agents.length} autonomous agents operational`,
    ],
    [sessions.length, stats, suspects.length, services.length, agents.length],
  );

  return (
    <div className="space-y-4 p-5">
      {/* command strip */}
      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="relative grid size-7 place-items-center rounded-md border border-accent/30 bg-accent/10 text-accent">
              <Sparkles className="size-3.5" />
            </span>
            <div>
              <p className="text-[12.5px] font-semibold text-ink">
                Agentic deception grid is{" "}
                <span className={settings.paused ? "text-amber-300" : "text-emerald-300"}>
                  {settings.paused ? "paused" : "engaging adversaries"}
                </span>
              </p>
              <p className="text-[10.5px] text-dim">
                Six autonomous agents · human-on-the-loop · every action hash-chained
              </p>
            </div>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Link
              href="/sessions"
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-medium text-rose-200 transition-colors hover:bg-rose-500/20"
            >
              <Activity className="size-3.5" />
              {stats.live} live engagements
              <ArrowRight className="size-3" />
            </Link>
            <Link
              href="/suspects"
              className="inline-flex items-center gap-1.5 rounded-lg border border-hair bg-white/[0.03] px-2.5 py-1.5 text-[11px] font-medium text-muted transition-colors hover:border-edge hover:text-ink"
            >
              <Fingerprint className="size-3.5" />
              Review dossiers
            </Link>
          </div>
        </div>
        <div className="border-t border-hair bg-black/25 px-4 py-1.5">
          <Ticker items={tickerItems} />
        </div>
      </Panel>

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-5">
        <Stat
          label="Live engagements"
          value={stats.live}
          hint="attacker conversations in progress"
          tone="danger"
          delta="live"
          spark={<Sparkline data={sparkSessions} height={26} stroke="#fb7185" />}
        />
        <Stat
          label="Detections captured"
          value={stats.detections}
          hint={`${stats.critical} critical severity`}
          tone="warn"
          delta="+12%"
          spark={<Sparkline data={sparkIntel} height={26} stroke="#fbbf24" />}
        />
        <Stat
          label="Suspect dossiers"
          value={suspects.length}
          hint={`${stats.referred} referred to law enforcement`}
          tone="accent"
          delta="+3"
          spark={<Sparkline data={sparkSessions.map((v) => v + 4)} height={26} stroke="#22d3ee" />}
        />
        <Stat
          label="Attribution confidence"
          value={`${stats.avgConf}%`}
          hint="cross-session correlation mean"
          tone="ok"
          delta="+4pts"
        />
        <Stat
          label="Active campaigns"
          value={campaigns.filter((c) => c.status === "active").length}
          unit={`/ ${campaigns.length}`}
          hint={`${cases.length} case files open`}
          tone="violet"
          delta="tracking"
        />
      </div>

      {/* map + intel */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.55fr_1fr]">
        <Panel>
          <PanelHeader
            title="Global attack surface"
            subtitle="Attacker egress nodes vs. decoy sensor grid — arcs show live engagement paths"
            icon={<Radar />}
            right={
              <div className="flex items-center gap-2">
                <Badge tone="danger" dot>{world.reduce((a, w) => a + w.sessions, 0)} egress hits</Badge>
                <Badge tone="accent" dot>5 sensors</Badge>
              </div>
            }
          />
          <WorldMap threats={world} className="px-2 pb-1" />
        </Panel>

        <div className="flex flex-col gap-4">
          <Panel className="flex-1">
            <PanelHeader
              title="Top threat actors"
              subtitle="Ranked by composite threat score"
              icon={<Target />}
              right={<Link href="/suspects" className="text-[10.5px] text-accent hover:underline">All →</Link>}
            />
            <div>
              {topSuspects.map((p, i) => (
                <SuspectRow key={p.id} profile={p} rank={i + 1} />
              ))}
            </div>
          </Panel>

          <Panel>
            <PanelHeader
              title="Intent distribution"
              subtitle="Observed adversary objectives"
              icon={<Activity />}
            />
            <div className="px-4 pb-3 pt-4">
              <BarChart data={intentBars.data} labels={intentBars.labels} className="h-24" />
            </div>
          </Panel>
        </div>
      </div>

      {/* bottom row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel>
          <PanelHeader
            title="Recent engagements"
            subtitle="Newest honeypot conversations"
            icon={<ShieldAlert />}
            right={<Link href="/sessions" className="text-[10.5px] text-accent hover:underline">All →</Link>}
          />
          {recentSessions.map((s) => (
            <SessionRow key={s.id} session={s} />
          ))}
        </Panel>

        <Panel>
          <PanelHeader
            title="Agent activity stream"
            subtitle="Autonomous reasoning, newest first"
            icon={<Bot />}
            right={<Badge tone="ok" dot>mesh healthy</Badge>}
          />
          <div className="scroll-thin max-h-[286px] overflow-y-auto">
            {events.slice(0, 14).map((e) => (
              <EventLine key={e.id} ts={e.ts} actor={e.actor} text={e.text} level={e.level} />
            ))}
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title="Decoy fleet health"
            subtitle="Deception fidelity and intelligence yield"
            icon={<Zap />}
            right={<Link href="/honeypots" className="text-[10.5px] text-accent hover:underline">Manage →</Link>}
          />
          <div className="divide-y divide-hair/70">
            {services.map((s) => (
              <div key={s.id} className="px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <span className={cn("size-1.5 rounded-full", s.status === "online" ? "bg-emerald-400" : s.status === "degraded" ? "bg-amber-400" : "bg-rose-400")} />
                  <p className="text-[12px] font-medium text-ink">{s.name}</p>
                  <span className="mono ml-auto text-[10px] text-dim">:{s.port}</span>
                </div>
                <p className="mt-0.5 truncate text-[10px] text-dim">{s.persona}</p>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="label text-[8px]">Deception</span>
                    <Meter value={s.deceptionScore} height="h-1" tone="accent" />
                    <span className="mono text-[9px] text-dim">{pct(s.deceptionScore)}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="label text-[8px]">Yield</span>
                    <Meter value={s.yield} height="h-1" tone="ok" />
                    <span className="mono text-[9px] text-dim">{pct(s.yield)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {/* campaigns strip */}
      <Panel>
        <PanelHeader
          title="Campaign tracker"
          subtitle="Correlated multi-session adversary operations"
          icon={<Target />}
          right={<Link href="/campaigns" className="text-[10.5px] text-accent hover:underline">Open tracker →</Link>}
        />
        <div className="grid grid-cols-1 divide-y divide-hair/70 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          {campaigns.map((c) => (
            <div key={c.id} className="px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="mono text-[10px] text-dim">{c.id}</span>
                <Badge tone={c.status === "active" ? "danger" : c.status === "contained" ? "ok" : "warn"}>
                  {c.status}
                </Badge>
              </div>
              <p className="mt-1 truncate text-[12.5px] font-semibold text-ink">{c.name}</p>
              <p className="text-[10px] text-dim">
                {ARCHETYPE_LABEL[c.actor]} · {c.sessionCount} sessions
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {c.ttps.slice(0, 3).map((t) => (
                  <span key={t} className="mono rounded bg-white/[0.04] px-1 py-0.5 text-[9px] text-muted">{t}</span>
                ))}
              </div>
              <p className="mono mt-1.5 text-[9px] text-dim">last seen {timeAgo(c.lastSeen)}</p>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
