"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useHoneypot } from "@/lib/store";
import { Columns, Dot, Rule } from "@/components/ui/primitives";
import { TamilNaduMap, type DistrictDatum } from "@/components/TamilNaduMap";
import { EventLine, SEV_TONE } from "@/components/Cards";
import { ARCHETYPE_LABEL, INTENT_LABEL } from "@/data/attacks";
import { TN_CITIES, TN_DISTRICT_LOAD } from "@/data/tamilnadu";
import { cn, timeAgo } from "@/lib/utils";

/* ------------------------------------------------------------------
   Overview — one screen, no scrolling.

   The page is a four-column grid pinned to the viewport height. Every
   panel is a fixed-height list with the overflow hidden, so the shape
   of the page is stable no matter how the simulation grows. Prose is
   limited to a single line under the title; the rest is numbers.
   ------------------------------------------------------------------ */

function Panel({
  title,
  href,
  meta,
  children,
  className,
}: {
  title: string;
  href?: string;
  meta?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("flex min-h-0 flex-col", className)}>
      <header className="mb-1.5 flex shrink-0 items-baseline justify-between gap-2 border-b border-rule pb-1">
        <h2 className="text-[11.5px] font-medium tracking-[-0.01em] text-ink">{title}</h2>
        {href ? (
          <Link href={href} className="text-[10px] text-accent hover:underline">
            all
          </Link>
        ) : meta ? (
          <span className="text-[10px] text-dim">{meta}</span>
        ) : null}
      </header>
      <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
    </section>
  );
}

export default function Overview() {
  const sessions = useHoneypot((s) => s.sessions);
  const suspects = useHoneypot((s) => s.suspects);
  const services = useHoneypot((s) => s.services);
  const events = useHoneypot((s) => s.events);
  const campaigns = useHoneypot((s) => s.campaigns);
  const cases = useHoneypot((s) => s.cases);

  const m = useMemo(() => {
    const live = sessions.filter((s) => s.status === "live").length;
    const det = sessions.reduce((a, s) => a + s.detections.length, 0);
    const crit = sessions.filter((s) => s.severity === "critical").length;
    const conf = Math.round(suspects.reduce((a, s) => a + s.confidence, 0) / (suspects.length || 1));
    return { live, det, crit, conf };
  }, [sessions, suspects]);

  const top = useMemo(
    () => [...suspects].sort((a, b) => b.threatScore - a.threatScore).slice(0, 4),
    [suspects],
  );
  const recent = useMemo(
    () => [...sessions].sort((a, b) => b.startedAt - a.startedAt).slice(0, 4),
    [sessions],
  );
  const intents = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions) map.set(s.intent, (map.get(s.intent) ?? 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  }, [sessions]);
  const volume = useMemo(() => {
    const b = Array.from({ length: 24 }, () => 0);
    for (const s of sessions) {
      const idx = 23 - Math.min(23, Math.floor((Date.now() - s.startedAt) / (3600_000 * 12)));
      b[Math.max(0, idx)] += 1;
    }
    return b.map((v) => v + 2);
  }, [sessions]);

  const districtLoad = useMemo<DistrictDatum[]>(() => {
    const counts = new Map<string, number>();
    for (const c of cases) {
      const hit = Object.keys(TN_DISTRICT_LOAD).find((d) => (c.jurisdiction ?? "").includes(d));
      if (hit) counts.set(hit, (counts.get(hit) ?? 0) + 1);
    }
    const all = new Set([...Object.keys(TN_DISTRICT_LOAD), ...TN_CITIES.map((c) => c.district)]);
    return [...all].map((name) => {
      const seeded = TN_DISTRICT_LOAD[name] ?? { cases: 0, sessions: 0 };
      return {
        name,
        cases: Math.max(counts.get(name) ?? 0, seeded.cases),
        sessions: seeded.sessions,
        archetype: "commodity-criminal" as DistrictDatum["archetype"],
      };
    });
  }, [cases]);

  const figures = [
    { label: "Live", value: m.live, tone: m.live ? "accent" : "ink" },
    { label: "Detections", value: m.det },
    { label: "Dossiers", value: suspects.length },
    { label: "Cases", value: cases.length },
    { label: "Attribution", value: `${m.conf}%` },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden px-5 pb-2 pt-3 lg:px-8">
      {/* ---- title row: one line of prose, then figures ---- */}
      <div className="mb-3 flex shrink-0 flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <div className="min-w-0">
          <h1 className="text-[15px] font-medium tracking-[-0.01em] text-ink">
            Every conversation is evidence<span className="text-accent">.</span>
          </h1>
          <p className="mt-0.5 text-[10.5px] text-dim">
            Five decoys · Chennai command · every case to a Tamil Nadu unit
          </p>
        </div>
        <div className="flex items-end gap-5 sm:gap-7">
          {figures.map((f) => (
            <div key={f.label}>
              <p className="text-[9.5px] text-dim">{f.label}</p>
              <p
                className={cn(
                  "display text-[19px] leading-tight",
                  f.tone === "accent" ? "text-accent" : "text-ink",
                )}
              >
                {f.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* ---- the grid: fills the rest of the screen ---- */}
      <div className="grid min-h-0 flex-1 auto-rows-[minmax(0,1fr)] gap-x-5 gap-y-3 overflow-y-auto pb-1 md:grid-cols-[minmax(190px,260px)_1fr_1fr_0.95fr] md:gap-x-6 md:overflow-hidden">
        {/* plate */}
        <div className="flex h-full min-h-0 flex-col">
          <Panel title="Operating picture" meta="caseload" className="min-h-0 flex-1">
            <TamilNaduMap districts={districtLoad} compact hideKey fitAvailable />
          </Panel>
        </div>

        {/* ranking + intent */}
        <div className="flex h-full min-h-0 flex-col gap-4">
          <Panel title="Threat ranking" href="/suspects" className="min-h-0 flex-[1.15]">
            <div className="flex h-full flex-col">
              {top.map((p, i) => (
                <div key={p.id} className="flex items-baseline gap-2 py-[3px] last:border-0">
                  <span className="tnum w-3 shrink-0 text-[9.5px] text-dim">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-[11px] text-ink">{p.callsign}</span>
                  <span className="tnum shrink-0 text-[10px] text-dim">{Math.round(p.threatScore)}</span>
                </div>
              ))}
            </div>
          </Panel>
          <Panel title="Intent" meta="30d" className="min-h-0 flex-1">
            <div className="flex h-full flex-col justify-center gap-1.5">
              {intents.map(([intent, count]) => (
                <div key={intent} className="flex items-center gap-2">
                  <span className="w-[86px] shrink-0 truncate text-[10px] text-muted">
                    {INTENT_LABEL[intent as keyof typeof INTENT_LABEL]}
                  </span>
                  <Rule value={(count / intents[0][1]) * 100} tone="ink" />
                  <span className="tnum w-3 text-right text-[9.5px] text-dim">{count}</span>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        {/* wire + volume */}
        <div className="flex h-full min-h-0 flex-col gap-4">
          <Panel
            title="Agent activity"
            meta="live"
            className="min-h-0 flex-[1.6]"
          >
            <div className="flex h-full flex-col">
              {events.slice(0, 5).map((e) => (
                <EventLine key={e.id} ts={e.ts} actor={e.actor} text={e.text} level={e.level} />
              ))}
            </div>
          </Panel>
          <Panel title="Volume" meta="14d" className="min-h-0 flex-1">
            <div className="flex h-full min-h-0 flex-col justify-end pb-0.5">
              <div className="h-[54px] shrink-0">
                <Columns data={volume} className="h-full" highlightIndex={[22, 23]} />
              </div>
            </div>
          </Panel>
        </div>

        {/* engagements + fleet + campaigns */}
        <div className="flex h-full min-h-0 flex-col gap-4">
          <Panel title="Engagements" href="/sessions" className="min-h-0 flex-[1.3]">
            <div className="flex h-full flex-col">
              {recent.map((s) => (
                <div key={s.id} className="flex items-baseline gap-2 py-[3px]">
                  <Dot tone={s.status === "live" ? "ok" : "dim"} />
                  <span className="min-w-0 flex-1 truncate text-[11px] text-ink">
                    {s.attackerHandle}
                  </span>
                  <span className="tnum shrink-0 text-[9.5px] text-dim">{timeAgo(s.startedAt)}</span>
                </div>
              ))}
            </div>
          </Panel>
          <Panel title="Fleet" href="/honeypots" className="min-h-0 flex-1">
            <div className="flex h-full flex-col justify-center gap-1">
              {services.slice(0, 5).map((s) => (
                <div key={s.id} className="flex items-center gap-1.5">
                  <Dot tone={s.status === "online" ? "ok" : s.status === "degraded" ? "med" : "crit"} />
                  <span className="min-w-0 flex-1 truncate text-[10px] text-ink">{s.name}</span>
                  <span className="tnum w-4 shrink-0 text-right text-[9.5px] text-dim">
                    {Math.round(s.deceptionScore)}
                  </span>
                </div>
              ))}
            </div>
          </Panel>
          <Panel title="Campaigns" href="/campaigns" className="min-h-0 flex-1">
            <div className="flex h-full flex-col justify-center gap-1">
              {campaigns.slice(0, 2).map((c) => (
                <div key={c.id} className="flex items-center gap-1.5">
                  <span className="shrink-0">
                    <Dot tone={SEV_TONE[c.severity]} />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[10px] text-ink">{c.name}</span>
                  <span className="tnum shrink-0 text-[9.5px] text-dim">{c.sessionCount}</span>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>

      {/* ---- one footer line, pinned ---- */}
      <footer className="mt-2 flex shrink-0 flex-wrap items-center gap-x-4 gap-y-0.5 border-t border-rule pt-1.5">
        <span className="text-[9.5px] text-dim">Honeynet/Ops v1.0.0 · Chennai</span>
        <span className="hidden text-[9.5px] text-dim sm:inline">
          Synthetic dataset — all subjects fabricated
        </span>
        <span className="ml-auto text-[9.5px] text-dim">
          Guardian active · deception policy enforced
        </span>
      </footer>
    </div>
  );
}
