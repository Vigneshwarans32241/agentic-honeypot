"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useHoneypot } from "@/lib/store";
import {
  Chips,
  Columns,
  Def,
  Dot,
  Figure,
  Head,
  Rule,
  Section,
  Spark,
  Stat,
  Tabs,
  Tag,
} from "@/components/ui/primitives";
import { WorldMap } from "@/components/WorldMap";
import { EventLine, SEV_TONE, SessionRow, SuspectRow } from "@/components/Cards";
import { ARCHETYPE_LABEL, INTENT_LABEL } from "@/data/attacks";
import { cn, timeAgo } from "@/lib/utils";

export default function Overview() {
  const sessions = useHoneypot((s) => s.sessions);
  const suspects = useHoneypot((s) => s.suspects);
  const services = useHoneypot((s) => s.services);
  const world = useHoneypot((s) => s.world);
  const events = useHoneypot((s) => s.events);
  const campaigns = useHoneypot((s) => s.campaigns);
  const cases = useHoneypot((s) => s.cases);

  const m = useMemo(() => {
    const live = sessions.filter((s) => s.status === "live").length;
    const det = sessions.reduce((a, s) => a + s.detections.length, 0);
    const crit = sessions.filter((s) => s.severity === "critical").length;
    const conf = Math.round(suspects.reduce((a, s) => a + s.confidence, 0) / (suspects.length || 1));
    const referred = suspects.filter((p) => p.status === "referred").length;
    const sevCounts = { critical: 0, high: 0, medium: 0, low: 0 } as Record<string, number>;
    for (const s of sessions) sevCounts[s.severity]++;
    return { live, det, crit, conf, referred, sevCounts };
  }, [sessions, suspects]);

  const top = useMemo(
    () => [...suspects].sort((a, b) => b.threatScore - a.threatScore).slice(0, 7),
    [suspects],
  );
  const recent = useMemo(
    () => [...sessions].sort((a, b) => b.startedAt - a.startedAt).slice(0, 7),
    [sessions],
  );

  const intentBars = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions) map.set(s.intent, (map.get(s.intent) ?? 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [sessions]);

  const volume = useMemo(() => {
    const buckets = Array.from({ length: 28 }, () => 0);
    for (const s of sessions) {
      const idx = 27 - Math.min(27, Math.floor((Date.now() - s.startedAt) / (3600_000 * 12)));
      buckets[Math.max(0, idx)] += 1;
    }
    return buckets.map((v) => v + 2);
  }, [sessions]);

  const tick = Array.from({ length: 30 }, (_, i) => 6 + Math.round(Math.sin(i / 3) * 4 + i / 6));
  const openedCases = cases.filter((c) => c.status === "referred").length;

  return (
    <div>
      {/* ============ masthead statement ============ */}
      <section className="border-b border-rule px-5 py-6 lg:px-7 lg:py-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="eyebrow">Updated continuously / Decoy grid 01–05</p>
            <h1 className="display mt-3 text-[38px] leading-[0.92] sm:text-[54px] lg:text-[64px]">
              Every conversation
              <br />
              is evidence<span className="text-accent">.</span>
            </h1>
            <p className="mt-4 max-w-lg text-[12.5px] leading-relaxed text-muted">
              Five instrumented decoys, each played by an autonomous agent, hold adversaries in
              conversation long enough to be identified — tooling, wallet, cadence, locale and
              timezone. Correlation turns engagements into human operators.
            </p>
          </div>

          <div className="flex items-end gap-8">
            <Figure label="Attribution mean" value={m.conf} unit="%" size="xl" />
            <div className="h-16 w-px bg-rule" />
            <div className="space-y-1">
              <p className="eyebrow">Referral status</p>
              <p className="text-[12px] text-ink">
                {openedCases} of {cases.length} case files referred
              </p>
              <p className="text-[10.5px] text-dim">{m.referred} dossiers at case threshold</p>
              <Link
                href="/cases"
                className="mt-1 inline-block border-b border-accent pb-px text-[10.5px] font-medium uppercase tracking-[0.08em] text-accent"
              >
                Open caseload
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ============ stat row ============ */}
      <section className="grid grid-cols-2 border-b border-rule md:grid-cols-3 lg:grid-cols-6">
        <Stat label="Live engagements" value={m.live} note="in progress now" tone={m.live ? "accent" : "ink"} />
        <Stat label="Detections" value={m.det} note={`${m.crit} critical`} />
        <Stat label="Dossiers" value={suspects.length} note={`${m.referred} referred`} />
        <Stat label="Egress nodes" value={world.length} note="countries observed" />
        <Stat label="Campaigns" value={campaigns.length} note={`${campaigns.filter((c) => c.status === "active").length} active`} />
        <Stat label="Sessions" value={sessions.length} note="analysed, 30d" />
      </section>

      {/* ============ atlas + ranking ============ */}
      <section className="grid border-b border-rule lg:grid-cols-[1.55fr_1fr]">
        <div className="border-b border-rule lg:border-b-0 lg:border-r">
          <Head
            index="01"
            title="Global attack surface"
            meta="egress against decoy sensor grid"
            right={
              <span className="flex items-center gap-3">
                <span className="flex items-center gap-1.5">
                  <Dot tone="crit" />
                  <span className="eyebrow">hostile</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Dot tone="accent" />
                  <span className="eyebrow">sensors</span>
                </span>
              </span>
            }
          />
          <div className="px-4 pb-3 pt-2">
            <WorldMap threats={world} />
          </div>
          <div className="grid grid-cols-3 border-t border-rule">
            {[
              ["Top egress", world[0]?.city ?? "—", world[0]?.country ?? ""],
              ["Sessions plotted", String(world.reduce((a, w) => a + w.sessions, 0)), "attributed"],
              ["Sensor sites", String(services.length), "decoys online"],
            ].map(([l, v, n], i) => (
              <div key={l} className={cn("px-4 py-2.5", i > 0 && "border-l border-rule")}>
                <p className="eyebrow">{l}</p>
                <p className="mt-1 truncate text-[12px] text-ink">{v}</p>
                <p className="text-[9.5px] text-dim">{n}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <Head index="02" title="Threat ranking" meta="by composite score" right={<Link href="/suspects" className="eyebrow text-accent">All dossiers</Link>} />
          <div>
            {top.map((p, i) => (
              <SuspectRow key={p.id} profile={p} rank={i + 1} />
            ))}
          </div>
          <div className="border-t border-rule px-3.5 py-2.5">
            <div className="flex items-center justify-between">
              <span className="eyebrow">Severity mix / 30d</span>
              <span className="tnum text-[9.5px] text-dim">{sessions.length} sessions</span>
            </div>
            <div className="mt-2 flex h-[3px] w-full gap-px overflow-hidden">
              {(["critical", "high", "medium", "low"] as const).map((k) => (
                <span
                  key={k}
                  className={cn(
                    "h-full",
                    k === "critical" ? "bg-crit" : k === "high" ? "bg-high" : k === "medium" ? "bg-med" : "bg-low",
                  )}
                  style={{ width: `${(m.sevCounts[k] / Math.max(1, sessions.length)) * 100}%` }}
                />
              ))}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
              {(["critical", "high", "medium", "low"] as const).map((k) => (
                <span key={k} className="flex items-center gap-1 text-[9px] text-dim">
                  <span
                    className={cn(
                      "size-[5px]",
                      k === "critical" ? "bg-crit" : k === "high" ? "bg-high" : k === "medium" ? "bg-med" : "bg-low",
                    )}
                  />
                  {k} <span className="tnum text-ink">{m.sevCounts[k]}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============ three-column: engagements / wire / fleet ============ */}
      <section className="grid border-b border-rule lg:grid-cols-3">
        <div className="border-b border-rule lg:border-b-0 lg:border-r">
          <Head index="03" title="Recent engagements" meta="newest first" right={<Link href="/sessions" className="eyebrow text-accent">Console</Link>} />
          {recent.map((s) => (
            <SessionRow key={s.id} session={s} />
          ))}
        </div>

        <div className="border-b border-rule lg:border-b-0 lg:border-r">
          <Head index="04" title="Agent wire" meta="autonomous reasoning" right={<span className="flex items-center gap-1.5"><Dot tone="ok" pulse /><span className="eyebrow">mesh healthy</span></span>} />
          <div className="scroll-thin max-h-[292px] overflow-y-auto">
            {events.slice(0, 15).map((e) => (
              <EventLine key={e.id} ts={e.ts} actor={e.actor} text={e.text} level={e.level} />
            ))}
          </div>
        </div>

        <div>
          <Head index="05" title="Decoy fleet" meta="fidelity / yield" right={<Link href="/honeypots" className="eyebrow text-accent">Manage</Link>} />
          <div className="divide-y divide-rule">
            {services.map((s) => (
              <div key={s.id} className="px-3.5 py-2.5">
                <div className="flex items-baseline gap-2">
                  <Dot tone={s.status === "online" ? "ok" : s.status === "degraded" ? "med" : "crit"} />
                  <span className="truncate text-[11.5px] font-medium text-ink">{s.name}</span>
                  <span className="tnum ml-auto shrink-0 text-[9.5px] text-dim">:{s.port}</span>
                </div>
                <p className="mt-0.5 truncate pl-3 text-[9.5px] text-dim">{s.persona.split("—")[0]}</p>
                <div className="mt-1.5 grid grid-cols-2 gap-3 pl-3">
                  <div className="flex items-center gap-1.5">
                    <span className="eyebrow w-[26px] shrink-0 text-[8px]">Dec</span>
                    <Rule value={s.deceptionScore} tone="ink" />
                    <span className="tnum w-6 text-right text-[9px] text-dim">{Math.round(s.deceptionScore)}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="eyebrow w-[26px] shrink-0 text-[8px]">Yld</span>
                    <Rule value={s.yield} tone="accent" />
                    <span className="tnum w-6 text-right text-[9px] text-dim">{Math.round(s.yield)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ volume + intent ============ */}
      <section className="grid border-b border-rule lg:grid-cols-[1.4fr_1fr]">
        <div className="border-b border-rule lg:border-b-0 lg:border-r">
          <Head index="06" title="Engagement volume" meta="12h buckets / trailing 14d" right={<span className="tnum text-[9.5px] text-dim">{sessions.length} total</span>} />
          <div className="px-4 py-3">
            <Columns data={volume} className="h-24" highlightIndex={[volume.length - 1, volume.length - 2]} />
            <div className="mt-2 flex items-center justify-between border-t border-rule pt-1.5">
              <span className="eyebrow">14 days ago</span>
              <span className="eyebrow">now</span>
            </div>
          </div>
        </div>
        <div>
          <Head index="07" title="Intent distribution" meta="observed objectives" />
          <div className="px-4 py-3">
            <div className="space-y-1.5">
              {intentBars.map(([intent, count]) => {
                const max = intentBars[0][1];
                return (
                  <div key={intent} className="flex items-center gap-2">
                    <span className="w-[92px] shrink-0 truncate text-[10px] text-muted">
                      {INTENT_LABEL[intent as keyof typeof INTENT_LABEL]}
                    </span>
                    <Rule value={(count / max) * 100} tone="ink" />
                    <span className="tnum w-4 text-right text-[9.5px] text-dim">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ============ campaigns ledger ============ */}
      <section>
        <Head index="08" title="Campaign tracker" meta="correlated multi-session operations" right={<Link href="/campaigns" className="eyebrow text-accent">Open tracker</Link>} />
        <div className="divide-y divide-rule">
          {campaigns.map((c) => (
            <div key={c.id} className="row-hover grid grid-cols-[auto_1fr_auto] items-center gap-3 px-3.5 py-2.5 sm:grid-cols-[70px_1fr_140px_90px_84px]">
              <span className="tnum text-[9.5px] text-dim">{c.id}</span>
              <div className="min-w-0">
                <p className="truncate text-[12px] font-medium text-ink">{c.name}</p>
                <p className="truncate text-[9.5px] text-dim">
                  {ARCHETYPE_LABEL[c.actor]} <span className="px-0.5 text-rule-strong">/</span> {INTENT_LABEL[c.intent]}
                </p>
              </div>
              <Chips values={c.ttps.slice(0, 3)} className="hidden sm:flex" />
              <span className="tnum text-right text-[10.5px] text-ink">{c.sessionCount} sess.</span>
              <Tag tone={SEV_TONE[c.severity]} className="justify-self-end">{c.status}</Tag>
            </div>
          ))}
        </div>
      </section>

      <footer className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-rule px-5 py-3">
        <span className="eyebrow">Honeynet/ops v1.0.0</span>
        <span className="text-[9.5px] text-dim">Synthetic demonstration dataset — all subjects fabricated</span>
        <span className="ml-auto tnum text-[9.5px] text-dim">
          guardian active <span className="px-1 text-rule-strong">/</span> last sync {timeAgo(Date.now() - 42_000)}
        </span>
      </footer>
    </div>
  );
}
