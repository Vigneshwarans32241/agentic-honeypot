"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useHoneypot } from "@/lib/store";
import { Dot } from "@/components/ui/primitives";
import { TamilNaduMap, type DistrictDatum } from "@/components/TamilNaduMap";
import { TN_CITIES, TN_DISTRICT_LOAD } from "@/data/tamilnadu";
import { cn, timeAgo } from "@/lib/utils";

/* ------------------------------------------------------------------
   Overview — the map and a little data.

   Two columns, one screen, no scrolling. The plate takes the space it
   needs on the left; the right holds two short lists. Everything else
   in the console lives on its own page.
   ------------------------------------------------------------------ */

function Col({
  title,
  href,
  meta,
  children,
}: {
  title: string;
  href?: string;
  meta?: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <header className="mb-1 flex items-baseline justify-between gap-2 border-b border-rule pb-1">
        <h2 className="text-[11px] font-medium text-ink">{title}</h2>
        {href ? (
          <Link href={href} className="text-[10px] text-accent hover:underline">
            all
          </Link>
        ) : (
          <span className="text-[10px] text-dim">{meta}</span>
        )}
      </header>
      {children}
    </section>
  );
}

export default function Overview() {
  const sessions = useHoneypot((s) => s.sessions);
  const suspects = useHoneypot((s) => s.suspects);
  const cases = useHoneypot((s) => s.cases);

  const m = useMemo(() => {
    const live = sessions.filter((s) => s.status === "live").length;
    const det = sessions.reduce((a, s) => a + s.detections.length, 0);
    const conf = Math.round(suspects.reduce((a, s) => a + s.confidence, 0) / (suspects.length || 1));
    return { live, det, conf };
  }, [sessions, suspects]);

  const top = useMemo(
    () => [...suspects].sort((a, b) => b.threatScore - a.threatScore).slice(0, 5),
    [suspects],
  );
  const recent = useMemo(
    () => [...sessions].sort((a, b) => b.startedAt - a.startedAt).slice(0, 5),
    [sessions],
  );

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
    { label: "Live", value: m.live, accent: m.live > 0 },
    { label: "Detections", value: m.det },
    { label: "Dossiers", value: suspects.length },
    { label: "Cases", value: cases.length },
    { label: "Attribution", value: `${m.conf}%` },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden px-5 pb-2 pt-3 lg:px-8">
      {/* ---- title + figures ---- */}
      <div className="mb-3 flex shrink-0 flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <div>
          <h1 className="text-[15px] font-medium tracking-[-0.01em] text-ink">
            Every conversation is evidence<span className="text-accent">.</span>
          </h1>
          <p className="mt-0.5 text-[10.5px] text-dim">
            Five decoys · Chennai command · every case to a Tamil Nadu unit
          </p>
        </div>
        <div className="flex items-end gap-6">
          {figures.map((f) => (
            <div key={f.label}>
              <p className="text-[9.5px] text-dim">{f.label}</p>
              <p
                className={cn(
                  "display text-[19px] leading-tight",
                  f.accent ? "text-accent" : "text-ink",
                )}
              >
                {f.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* ---- map + two lists ---- */}
      <div className="grid min-h-0 flex-1 auto-rows-[minmax(0,1fr)] gap-x-8 overflow-y-auto md:grid-cols-[minmax(0,1fr)_300px] md:overflow-hidden xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-h-0 flex-col">
          <Col title="Operating picture" meta="caseload by district">
            <div className="flex min-h-0 flex-1 items-start pt-2">
              <TamilNaduMap districts={districtLoad} fitAvailable hideKey />
            </div>
          </Col>
        </div>

        <div className="flex min-h-0 flex-col justify-start gap-6">
          <Col title="Threat ranking" href="/suspects">
            <ul>
              {top.map((p, i) => (
                <li key={p.id} className="flex items-baseline gap-2 py-[3px]">
                  <span className="tnum w-3 shrink-0 text-[9.5px] text-dim">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-[11px] text-ink">{p.callsign}</span>
                  <span className="tnum shrink-0 text-[10px] text-dim">
                    {Math.round(p.threatScore)}
                  </span>
                </li>
              ))}
            </ul>
          </Col>

          <Col title="Recent engagements" href="/sessions">
            <ul>
              {recent.map((s) => (
                <li key={s.id} className="flex items-center gap-2 py-[3px]">
                  <Dot tone={s.status === "live" ? "ok" : "dim"} />
                  <span className="min-w-0 flex-1 truncate text-[11px] text-ink">
                    {s.attackerHandle}
                  </span>
                  <span className="tnum shrink-0 text-[9.5px] text-dim">
                    {timeAgo(s.startedAt)}
                  </span>
                </li>
              ))}
            </ul>
          </Col>
        </div>
      </div>

      <footer className="mt-2 flex shrink-0 items-center gap-4 border-t border-rule pt-1.5">
        <span className="text-[9.5px] text-dim">Honeynet/Ops v1.0.0 · Chennai</span>
        <span className="hidden text-[9.5px] text-dim sm:inline">
          Synthetic dataset — all subjects fabricated
        </span>
        <span className="ml-auto text-[9.5px] text-dim">Guardian active</span>
      </footer>
    </div>
  );
}
