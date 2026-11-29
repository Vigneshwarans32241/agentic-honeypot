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
import { ChennaiMap, type PlateZone } from "@/components/ChennaiMap";
import { EventLine, SEV_TONE, SessionRow, SuspectRow } from "@/components/Cards";
import { ARCHETYPE_LABEL, INTENT_LABEL } from "@/data/attacks";
import { ZONES } from "@/data/chennai";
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
  // Distribute the caseload across the Chennai plate. Sessions carry a city from
  // the South-India egress pool, so the plate gets counts that agree with the
  // rest of the console instead of unrelated decoration.
  const plate = useMemo<PlateZone[]>(() => {
    const cityToZone: Record<string, string> = {
      Chennai: "zone-george",
      Coimbatore: "zone-ambattur",
      Madurai: "zone-velachery",
      Tiruchirappalli: "zone-porur",
      Salem: "zone-tnagar",
      Tirunelveli: "zone-adyar",
      Vellore: "zone-mylapore",
      Erode: "zone-omr",
    };
    const counts = new Map<string, { sessions: number; live: number; archetypes: Map<string, number> }>();
    for (const z of ZONES) counts.set(z.id, { sessions: 0, live: 0, archetypes: new Map() });
    for (const s of sessions) {
      const zoneId = cityToZone[s.network.geo.city] ?? "zone-george";
      const rec = counts.get(zoneId);
      if (!rec) continue;
      rec.sessions += 1;
      if (s.status === "live") rec.live += 1;
      const a =
        suspects.find((p) => p.id === s.linkedProfileId)?.archetype ??
        (s.severity === "critical" ? "state-sponsored" : "commodity-criminal");
      rec.archetypes.set(a, (rec.archetypes.get(a) ?? 0) + 1);
    }
    return ZONES.map((z) => {
      const rec = counts.get(z.id)!;
      const dom = [...rec.archetypes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] as
        | PlateZone["archetype"]
        | undefined;
      return {
        ...z,
        sessions: rec.sessions,
        live: rec.live,
        archetype: dom ?? (z.tone === "central" ? "commodity-criminal" : z.tone),
      };
    });
  }, [sessions, suspects]);

  const volume = useMemo(() => {
    const b = Array.from({ length: 24 }, () => 0);
    for (const s of sessions) {
      const idx = 23 - Math.min(23, Math.floor((Date.now() - s.startedAt) / (3600_000 * 12)));
      b[Math.max(0, idx)] += 1;
    }
    return b.map((v) => v + 2);
  }, [sessions]);

  return (
    <div className="pb-12">
      {/* ---- statement ---- */}
      <section className="px-6 pb-8 pt-10 lg:px-10">
        <p className="text-[11px] text-dim">Decoy grid 01–05 · updated continuously</p>
        <h1 className="display mt-4 max-w-2xl text-[36px] leading-[1.02] sm:text-[46px] lg:text-[52px]">
          Every conversation
          <br />
          is evidence<span className="text-accent">.</span>
        </h1>
        <p className="mt-5 max-w-lg text-[12.5px] leading-relaxed text-muted">
          Five instrumented decoys, run from Chennai, hold adversaries in conversation long enough
          to be identified — tooling, wallet, cadence, locale and timezone. Correlation turns
          engagements into human operators, and every case is routed to a Tamil Nadu unit.
        </p>
      </section>

      {/* ---- four figures, no box ---- */}
      <section className="grid grid-cols-2 gap-y-6 px-6 lg:grid-cols-4 lg:px-10">
        <Stat label="Live engagements" value={m.live} note="in progress now" tone={m.live ? "accent" : "ink"} className="px-0" />
        <Stat label="Detections" value={m.det} note={`${m.crit} critical`} className="px-0 lg:pl-8" />
        <Stat label="Dossiers" value={suspects.length} note={`${suspects.filter((p) => p.status === "referred").length} referred`} className="px-0 lg:pl-8" />
        <Stat label="Attribution mean" value={`${m.conf}%`} note="cross-session" className="px-0 lg:pl-8" />
      </section>

      {/* ---- atlas ---- */}
      <section className="mt-12 px-6 lg:px-10">
        <Head
          title="Global attack surface"
          meta="Attacker egress against the decoy sensor grid."
          right={
            <span className="flex items-center gap-3 text-[10.5px] text-dim">
              <span className="flex items-center gap-1.5"><span className="size-[6px] border border-ink" />egress</span>
              <span className="flex items-center gap-1.5"><span className="size-[5px] bg-accent" />sensor</span>
            </span>
          }
          className="px-0"
        />
        <ChennaiMap zones={plate} />
      </section>

      {/* ---- ranking + wire, two quiet columns ---- */}
      <section className="mt-12 grid gap-x-12 px-6 lg:grid-cols-2 lg:px-10">
        <div>
          <Head
            title="Threat ranking"
            meta="Ranked by composite score."
            right={<Link href="/suspects" className="text-[11px] text-accent hover:underline">All dossiers</Link>}
            className="px-0"
          />
          <div>
            {top.map((p) => (
              <SuspectRow key={p.id} profile={p} />
            ))}
          </div>
        </div>

        <div className="mt-12 lg:mt-0">
          <Head
            title="Agent activity"
            meta="Autonomous reasoning, newest first."
            right={<span className="flex items-center gap-1.5 text-[10.5px] text-dim"><Dot tone="ok" pulse />mesh healthy</span>}
            className="px-0"
          />
          <div>
            {events.slice(0, 9).map((e) => (
              <EventLine key={e.id} ts={e.ts} actor={e.actor} text={e.text} level={e.level} />
            ))}
          </div>
        </div>
      </section>

      {/* ---- recent engagements + intent ---- */}
      <section className="mt-12 grid gap-x-12 px-6 lg:grid-cols-[1.3fr_1fr] lg:px-10">
        <div>
          <Head
            title="Recent engagements"
            meta="Newest honeypot conversations."
            right={<Link href="/sessions" className="text-[11px] text-accent hover:underline">Console</Link>}
            className="px-0"
          />
          <div>
            {recent.map((s) => (
              <SessionRow key={s.id} session={s} />
            ))}
          </div>
        </div>

        <div className="mt-12 lg:mt-0">
          <Head title="Intent" meta="Observed objectives, trailing 30 days." className="px-0" />
          <div className="space-y-2.5">
            {intents.map(([intent, count]) => (
              <div key={intent} className="flex items-center gap-3">
                <span className="w-[104px] shrink-0 truncate text-[11px] text-muted">
                  {INTENT_LABEL[intent as keyof typeof INTENT_LABEL]}
                </span>
                <Rule value={(count / intents[0][1]) * 100} tone="ink" />
                <span className="tnum w-4 text-right text-[10.5px] text-dim">{count}</span>
              </div>
            ))}
          </div>
          <div className="mt-6">
            <p className="text-[11px] text-dim">Engagement volume</p>
            <Columns data={volume} className="mt-2 h-16" highlightIndex={[22, 23]} />
            <div className="mt-1.5 flex justify-between text-[10px] text-dim">
              <span>14 days ago</span>
              <span>now</span>
            </div>
          </div>
        </div>
      </section>

      {/* ---- fleet, one line each ---- */}
      <section className="mt-12 px-6 lg:px-10">
        <Head
          title="Decoy fleet"
          meta="Persona fidelity and intelligence yield."
          right={<Link href="/honeypots" className="text-[11px] text-accent hover:underline">Manage</Link>}
          className="px-0"
        />
        <div>
          {services.map((s) => (
            <div key={s.id} className="flex items-center gap-3 py-2">
              <Dot tone={s.status === "online" ? "ok" : s.status === "degraded" ? "med" : "crit"} />
              <span className="w-[124px] shrink-0 text-[12px] text-ink">{s.name}</span>
              <span className="hidden min-w-0 flex-1 truncate text-[11px] text-dim sm:block">
                {s.persona.split("—")[0]}
              </span>
              <span className="ml-auto flex shrink-0 items-center gap-2 sm:ml-0">
                <span className="w-16"><Rule value={s.deceptionScore} tone="ink" /></span>
                <span className="tnum w-6 text-right text-[10.5px] text-dim">{Math.round(s.deceptionScore)}</span>
              </span>
              <span className="tnum hidden w-12 shrink-0 text-right text-[10.5px] text-dim md:block">
                {s.sessionsEngaged} sess.
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* ---- campaigns, three cards, no table ---- */}
      <section className="mt-12 px-6 lg:px-10">
        <Head
          title="Campaigns"
          meta="Correlated multi-session operations."
          right={<Link href="/campaigns" className="text-[11px] text-accent hover:underline">Tracker</Link>}
          className="px-0"
        />
        <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2 xl:grid-cols-4">
          {campaigns.map((c) => (
            <div key={c.id}>
              <div className="flex items-center gap-2">
                <Tag tone={SEV_TONE[c.severity]}>{c.severity}</Tag>
                <span className="text-[10px] text-dim">{c.status}</span>
              </div>
              <p className="mt-2 text-[12.5px] font-medium leading-snug text-ink">{c.name}</p>
              <p className="mt-0.5 text-[11px] text-dim">
                {ARCHETYPE_LABEL[c.actor]} · {c.sessionCount} sessions
              </p>
              <Chips values={c.ttps.slice(0, 2)} className="mt-1.5" />
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-14 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-rule px-6 pt-4 lg:px-10">
        <span className="text-[10.5px] text-dim">Honeynet/Ops v1.0.0 · Chennai</span>
        <span className="text-[10.5px] text-dim">Synthetic dataset — all subjects fabricated</span>
        <span className="ml-auto text-[10.5px] text-dim">Guardian active · {cases.length} case files</span>
      </footer>
    </div>
  );
}
