"use client";

import { useMemo } from "react";
import { useHoneypot } from "@/lib/store";
import { TamilNaduMap, type DistrictDatum } from "@/components/TamilNaduMap";
import { TN_DISTRICT_LOAD, TN_CITIES } from "@/data/tamilnadu";
import { cn } from "@/lib/utils";

export default function Overview() {
  const sessions = useHoneypot((s) => s.sessions);
  const suspects = useHoneypot((s) => s.suspects);
  const cases = useHoneypot((s) => s.cases);

  const events = useHoneypot((s) => s.events);

  const m = useMemo(() => {
    const live = sessions.filter((s) => s.status === "live").length;
    const det = sessions.reduce((a, s) => a + s.detections.length, 0);
    const crit = sessions.filter((s) => s.severity === "critical").length;
    const conf = Math.round(suspects.reduce((a, s) => a + s.confidence, 0) / (suspects.length || 1));
    return { live, det, crit, conf };
  }, [sessions, suspects]);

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

  const ranked = useMemo(
    () => [...suspects].sort((a, b) => b.threatScore - a.threatScore).slice(0, 5),
    [suspects],
  );
  const live = useMemo(
    () =>
      [...sessions]
        .filter((s) => s.status === "live")
        .sort((a, b) => b.startedAt - a.startedAt)
        .slice(0, 4),
    [sessions],
  );
  const reporting = useMemo(
    () =>
      [...districtLoad]
        .filter((d) => d.cases > 0)
        .sort((a, b) => b.cases - a.cases)
        .slice(0, 6),
    [districtLoad],
  );
  const maxCases = Math.max(1, ...reporting.map((d) => d.cases));
  const wire = useMemo(() => events.slice(0, 3), [events]);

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

      {/* ---- plate on the left, a little reading matter on the right ---- */}
      <section className="grid gap-x-8 gap-y-8 px-6 pb-6 pt-4 md:grid-cols-[minmax(0,1fr)_260px] md:gap-x-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-x-10 lg:px-10 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <TamilNaduMap districts={districtLoad} />
        </div>

        <aside className="flex flex-col gap-6 md:pt-1">
          {/* district caseload */}
          <div>
            <div className="flex items-baseline justify-between border-b border-rule pb-1">
              <h2 className="text-[11.5px] font-medium text-ink">Caseload by district</h2>
              <span className="tnum text-[10px] text-dim">{cases.length} files</span>
            </div>
            <ul className="mt-1.5 flex flex-col gap-[5px]">
              {reporting.map((d) => (
                <li key={d.name} className="flex items-center gap-2">
                  <span className="w-[86px] shrink-0 truncate text-[10.5px] text-muted">
                    {d.name}
                  </span>
                  <span className="h-[3px] flex-1 bg-surface-3">
                    <span
                      className="block h-full bg-gold"
                      style={{ width: `${(d.cases / maxCases) * 100}%` }}
                    />
                  </span>
                  <span className="tnum w-3 shrink-0 text-right text-[10px] text-dim">
                    {d.cases}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* threat ranking */}
          <div>
            <div className="flex items-baseline justify-between border-b border-rule pb-1">
              <h2 className="text-[11.5px] font-medium text-ink">Threat ranking</h2>
              <span className="text-[10px] text-dim">score</span>
            </div>
            <ul className="mt-1.5 flex flex-col gap-[5px]">
              {ranked.map((p, i) => (
                <li key={p.id} className="flex items-baseline gap-2">
                  <span className="tnum w-3 shrink-0 text-[9.5px] text-dim">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-[10.5px] text-ink">
                    {p.callsign}
                  </span>
                  <span className="tnum shrink-0 text-[10px] text-dim">
                    {Math.round(p.threatScore)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* live engagements */}
          <div>
            <div className="flex items-baseline justify-between border-b border-rule pb-1">
              <h2 className="text-[11.5px] font-medium text-ink">In the console</h2>
              <span className="text-[10px] text-dim">{m.live} live</span>
            </div>
            <ul className="mt-1.5 flex flex-col gap-[5px]">
              {live.length ? (
                live.map((s) => (
                  <li key={s.id} className="flex items-center gap-2">
                    <span className="size-[5px] shrink-0 bg-ok" />
                    <span className="min-w-0 flex-1 truncate text-[10.5px] text-ink">
                      {s.attackerHandle}
                    </span>
                    <span className="shrink-0 text-[9.5px] text-dim">{s.intent}</span>
                  </li>
                ))
              ) : (
                <li className="text-[10.5px] text-dim">No live conversations right now.</li>
              )}
            </ul>
          </div>

          {/* newest agent line */}
          <div className="border-t border-rule pt-2">
            <p className="eyebrow-cap mb-1">Agent</p>
            {wire.map((e) => (
              <p key={e.id} className="text-[10.5px] leading-relaxed text-muted">
                <span className="text-ink">{e.actor}</span> — {e.text}
              </p>
            ))}
          </div>
        </aside>
      </section>

      <footer className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-rule px-6 pt-4 lg:px-10">
        <span className="text-[10.5px] text-dim">Honeynet/Ops v1.0.0 · Chennai</span>
        <span className="text-[10.5px] text-dim">Synthetic dataset — all subjects fabricated</span>
        <span className="ml-auto text-[10.5px] text-dim">Guardian active · {cases.length} case files</span>
      </footer>
    </div>
  );
}
