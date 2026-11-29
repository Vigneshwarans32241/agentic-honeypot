"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useHoneypot } from "@/lib/store";
import {
  Chips,
  Columns,
  Dot,
  Head,
  Rule,
  Stat,
  Tag,
} from "@/components/ui/primitives";
import { TamilNaduMap, type DistrictDatum } from "@/components/TamilNaduMap";
import { EventLine, SEV_TONE, SessionRow, SuspectRow } from "@/components/Cards";
import { ARCHETYPE_LABEL, INTENT_LABEL } from "@/data/attacks";
import { TN_DISTRICT_LOAD, TN_CITIES } from "@/data/tamilnadu";
import { cn } from "@/lib/utils";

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
    () => [...suspects].sort((a, b) => b.threatScore - a.threatScore).slice(0, 6),
    [suspects],
  );
  const recent = useMemo(
    () => [...sessions].sort((a, b) => b.startedAt - a.startedAt).slice(0, 6),
    [sessions],
  );
  const intents = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions) map.set(s.intent, (map.get(s.intent) ?? 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [sessions]);
  // District caseload: count real case files by their jurisdiction, then
  // fall back to the seeded load table for districts with no case yet.
  const districtLoad = useMemo<DistrictDatum[]>(() => {
    const counts = new Map<string, number>();
    for (const c of cases) {
      const j = c.jurisdiction ?? "";
      const hit = Object.keys(TN_DISTRICT_LOAD).find((d) => j.includes(d));
      if (hit) counts.set(hit, (counts.get(hit) ?? 0) + 1);
    }
    const all = new Set([...Object.keys(TN_DISTRICT_LOAD), ...TN_CITIES.map((c) => c.district)]);
    return [...all].map((name) => {
      const seeded = TN_DISTRICT_LOAD[name] ?? { cases: 0, sessions: 0 };
      const city = TN_CITIES.find((c) => c.district === name);
      return {
        name,
        cases: Math.max(counts.get(name) ?? 0, seeded.cases),
        sessions: seeded.sessions,
        archetype: (city ? "commodity-criminal" : "script-kiddie") as DistrictDatum["archetype"],
      };
    });
  }, [cases]);

  const volume = useMemo(() => {
    const b = Array.from({ length: 24 }, () => 0);
    for (const s of sessions) {
      const idx = 23 - Math.min(23, Math.floor((Date.now() - s.startedAt) / (3600_000 * 12)));
      b[Math.max(0, idx)] += 1;
    }
    return b.map((v) => v + 2);
  }, [sessions]);

  return (
    <div className="pb-10">
      {/* ---- masthead statement, compressed ---- */}
      <section className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 px-6 pb-5 pt-8 lg:px-10">
        <div>
          <h1 className="display text-[26px] leading-[1.05] sm:text-[32px]">
            Every conversation is evidence<span className="text-accent">.</span>
          </h1>
          <p className="mt-2 max-w-md text-[11.5px] leading-relaxed text-muted">
            Five decoys run from Chennai. Every case routes to a Tamil Nadu unit.
          </p>
        </div>
        <div className="flex items-end gap-6 sm:gap-9">
          {[
            { label: "Live", value: m.live, note: "now", tone: m.live ? "accent" : "ink" },
            { label: "Detections", value: m.det, note: `${m.crit} critical` },
            { label: "Dossiers", value: suspects.length, note: `${suspects.filter((p) => p.status === "referred").length} referred` },
            { label: "Attribution", value: `${m.conf}%`, note: "mean" },
          ].map((f) => (
            <div key={f.label}>
              <p className="text-[10px] text-dim">{f.label}</p>
              <p className={cn("display mt-0.5 text-[22px]", f.tone === "accent" ? "text-accent" : "text-ink")}>
                {f.value}
              </p>
              <p className="text-[9.5px] text-dim">{f.note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---- plate + ranking/agent wire, sharing one band ---- */}
      <section className="grid gap-x-10 gap-y-8 px-6 pt-5 lg:grid-cols-[minmax(0,300px)_1fr] lg:px-10">
        <div>
          <Head title="Operating picture" meta="Caseload by district." className="px-0 pb-1 pt-0" />
          <TamilNaduMap districts={districtLoad} compact hideKey />
        </div>

        <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:content-start">
          <div>
            <Head
              title="Threat ranking"
              meta="Composite score."
              right={<Link href="/suspects" className="text-[10.5px] text-accent hover:underline">All</Link>}
              className="px-0 pb-1 pt-0"
            />
            <div>
              {top.slice(0, 5).map((p) => (
                <SuspectRow key={p.id} profile={p} />
              ))}
            </div>
            <div className="mt-5">
              <Head
                title="Intent"
                meta="Trailing 30 days."
                className="px-0 pb-1 pt-0"
              />
              <div className="space-y-1.5">
                {intents.slice(0, 4).map(([intent, count]) => (
                  <div key={intent} className="flex items-center gap-2.5">
                    <span className="w-[92px] shrink-0 truncate text-[10.5px] text-muted">
                      {INTENT_LABEL[intent as keyof typeof INTENT_LABEL]}
                    </span>
                    <Rule value={(count / intents[0][1]) * 100} tone="ink" />
                    <span className="tnum w-4 text-right text-[10px] text-dim">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div>
            <Head
              title="Agent activity"
              meta="Newest first."
              right={<span className="flex items-center gap-1.5 text-[10px] text-dim"><Dot tone="ok" pulse />mesh healthy</span>}
              className="px-0 pb-1 pt-0"
            />
            <div>
              {events.slice(0, 6).map((e) => (
                <EventLine key={e.id} ts={e.ts} actor={e.actor} text={e.text} level={e.level} />
              ))}
            </div>
            <div className="mt-4">
              <div className="flex items-baseline justify-between">
                <p className="text-[10.5px] text-dim">Engagement volume · 14 days</p>
                <p className="tnum text-[9.5px] text-dim">now</p>
              </div>
              <Columns data={volume} className="mt-1 h-9" highlightIndex={[22, 23]} />
            </div>
          </div>
        </div>
      </section>

      {/* ---- engagements + fleet + campaigns in one three-column band ---- */}
      <section className="mt-8 grid gap-x-10 gap-y-8 px-6 lg:grid-cols-3 lg:px-10">
        <div>
          <Head
            title="Recent engagements"
            meta="Newest conversations."
            right={<Link href="/sessions" className="text-[10.5px] text-accent hover:underline">Console</Link>}
            className="px-0 pb-1 pt-0"
          />
          <div>
            {recent.slice(0, 5).map((s) => (
              <SessionRow key={s.id} session={s} />
            ))}
          </div>
        </div>

        <div>
          <Head
            title="Decoy fleet"
            meta="Fidelity and yield."
            right={<Link href="/honeypots" className="text-[10.5px] text-accent hover:underline">Manage</Link>}
            className="px-0 pb-1 pt-0"
          />
          <div>
            {services.map((s) => (
              <div key={s.id} className="flex items-center gap-2 py-[5px]">
                <Dot tone={s.status === "online" ? "ok" : s.status === "degraded" ? "med" : "crit"} />
                <span className="min-w-0 flex-1 truncate text-[11px] text-ink">{s.name}</span>
                <span className="w-10 shrink-0"><Rule value={s.deceptionScore} tone="ink" /></span>
                <span className="tnum w-5 text-right text-[10px] text-dim">
                  {Math.round(s.deceptionScore)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <Head
            title="Campaigns"
            meta="Correlated operations."
            right={<Link href="/campaigns" className="text-[10.5px] text-accent hover:underline">Tracker</Link>}
            className="px-0 pb-1 pt-0"
          />
          <div className="flex flex-col gap-2.5">
            {campaigns.slice(0, 4).map((c) => (
              <div key={c.id} className="flex items-start gap-2">
                <span className="mt-1.5 flex shrink-0"><Dot tone={SEV_TONE[c.severity]} /></span>
                <div className="min-w-0">
                  <p className="truncate text-[11.5px] leading-snug text-ink">{c.name}</p>
                  <p className="text-[10px] text-dim">
                    {ARCHETYPE_LABEL[c.actor]} · {c.sessionCount} sessions · {c.status}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-rule px-6 pt-4 lg:px-10">
        <span className="text-[10.5px] text-dim">Honeynet/Ops v1.0.0 · Chennai</span>
        <span className="text-[10.5px] text-dim">Synthetic dataset — all subjects fabricated</span>
        <span className="ml-auto text-[10.5px] text-dim">Guardian active · {cases.length} case files</span>
      </footer>
    </div>
  );
}
