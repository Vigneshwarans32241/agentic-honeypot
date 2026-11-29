"use client";

import { useMemo } from "react";
import { useHoneypot } from "@/lib/store";
import { Columns, Def, Dot, Head, Rule, Stat, Tag, TONE_CLASS } from "@/components/ui/primitives";
import { ChennaiMap, type PlateZone } from "@/components/ChennaiMap";
import { ZONES } from "@/data/chennai";
import { ARCHETYPE_LABEL } from "@/data/attacks";
import { cn, timeAgo } from "@/lib/utils";
import { SEV_TONE } from "@/components/Cards";

export default function Intel() {
  const sessions = useHoneypot((s) => s.sessions);
  const suspects = useHoneypot((s) => s.suspects);
  const feed = useHoneypot((s) => s.feed);

  const infra = useMemo(() => {
    const map = new Map<string, { asn: string; org: string; hits: number; hosting: boolean; city: string }>();
    for (const s of sessions) {
      const cur = map.get(s.network.asn);
      if (cur) cur.hits++;
      else
        map.set(s.network.asn, {
          asn: s.network.asn,
          org: s.network.asnOrg,
          hits: 1,
          hosting: s.network.hosting,
          city: s.network.geo.city,
        });
    }
    return [...map.values()].sort((a, b) => b.hits - a.hits).slice(0, 9);
  }, [sessions]);

  const mitre = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of sessions) for (const t of s.fingerprint.ttps) m.set(t, (m.get(t) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [sessions]);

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
    const rec = new Map(ZONES.map((z) => [z.id, { sessions: 0, live: 0, arch: new Map<string, number>() }]));
    for (const s of sessions) {
      const id = cityToZone[s.network.geo.city] ?? "zone-george";
      const r = rec.get(id);
      if (!r) continue;
      r.sessions += 1;
      if (s.status === "live") r.live += 1;
      const a = suspects.find((p) => p.id === s.linkedProfileId)?.archetype ?? "commodity-criminal";
      r.arch.set(a, (r.arch.get(a) ?? 0) + 1);
    }
    return ZONES.map((z) => {
      const r = rec.get(z.id)!;
      const dom = [...r.arch.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] as
        | PlateZone["archetype"]
        | undefined;
      return {
        ...z,
        sessions: r.sessions,
        live: r.live,
        archetype: dom ?? (z.tone === "central" ? "commodity-criminal" : z.tone),
      };
    });
  }, [sessions, suspects]);

  const wallets = useMemo(
    () =>
      suspects
        .flatMap((p) => p.fingerprint.wallets.map((w) => ({ w, p, v: p.walletValueUsd ?? 0 })))
        .slice(0, 5),
    [suspects],
  );

  const archetypes = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of suspects) m.set(p.archetype, (m.get(p.archetype) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [suspects]);

  return (
    <div>
      <section className="flex flex-wrap items-end justify-between gap-6 px-6 pb-8 pt-10 lg:px-10">
        <div>
          <p className="text-[11px] text-dim">Threat intelligence</p>
          <h1 className="headline mt-3 text-[30px] lg:text-[36px]">
            Infrastructure is the tell
          </h1>
          <p className="mt-3 max-w-lg text-[12.5px] leading-relaxed text-muted">
            Adversaries rotate personas faster than they rotate hosting. Correlation leans on ASN
            ownership, abuse history, wallet reuse and technique overlap.
          </p>
        </div>
        <div className="grid grid-cols-3 divide-x divide-rule border border-rule">
          <Stat label="Quarters" value={plate.length} className="border-l-0 px-3 py-2" />
          <Stat label="ASNs" value={infra.length} className="px-3 py-2" />
          <Stat label="Techniques" value={mitre.length} className="px-3 py-2" />
        </div>
      </section>

      <section className="grid border-b border-rule xl:grid-cols-[1.6fr_1fr]">
        <div className="border-b border-rule xl:border-b-0 xl:border-r">
          <Head title="Chennai coverage plate" meta="decoy reach and egress by quarter" />
          <div className="px-4 pb-3 pt-2">
            <ChennaiMap zones={plate} compact />
          </div>
          <div className="grid grid-cols-3 border-t border-rule">
            {[...plate]
              .sort((a, b) => b.sessions - a.sessions)
              .slice(0, 3)
              .map((z, i) => (
                <div key={z.id} className={cn("px-3.5 py-2", i > 0 && "border-l border-rule")}>
                  <p className="truncate text-[11px] text-ink">{z.name}</p>
                  <p className="text-[10px] text-dim">{ARCHETYPE_LABEL[z.archetype]}</p>
                  <p className="tnum mt-1 text-[10px] text-ink">{z.sessions} sess.</p>
                </div>
              ))}
          </div>
        </div>

        <div>
          <Head title="Enrichment wire" meta="sentry output" right={<span className="flex items-center gap-1.5"><Dot tone="accent" pulse /><span className="text-[10.5px] text-dim">live</span></span>} />
          <div className="scroll-thin max-h-[420px] overflow-y-auto">
            {feed.map((f) => (
              <div key={f.id} className="border-b border-rule px-3.5 py-2 last:border-0">
                <div className="flex items-center gap-2">
                  <span className={cn("text-[10.5px]", TONE_CLASS[SEV_TONE[f.severity]])}>{f.severity}</span>
                  <span className="tnum truncate text-[10px] text-dim">{f.source}</span>
                  <span className="tnum ml-auto shrink-0 text-[10px] text-dim/80">{timeAgo(f.ts)}</span>
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-ink">{f.headline}</p>
                <p className="mt-0.5 text-[10.5px] leading-snug text-dim">{f.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid border-b border-rule lg:grid-cols-3">
        <div className="border-b border-rule lg:border-b-0 lg:border-r">
          <Head title="Hostile infrastructure" meta="ASN by engagement count" />
          <table className="w-full">
            <tbody>
              {infra.map((i) => (
                <tr key={i.asn} className="border-b border-rule last:border-0">
                  <td className="tnum w-8 px-3.5 py-1.5 align-top text-[10.5px] text-ink">{i.hits}</td>
                  <td className="py-1.5">
                    <p className="truncate text-[10.5px] text-ink">{i.org}</p>
                    <p className="tnum truncate text-[10px] text-dim">{i.asn} · {i.city}</p>
                  </td>
                  <td className="w-20 px-3.5 py-1.5 text-right align-top">
                    <span className={cn("text-[10.5px]", i.hosting ? "text-med" : "text-dim")}>
                      {i.hosting ? "hosting" : "resi."}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-b border-rule lg:border-b-0 lg:border-r">
          <Head title="MITRE coverage" meta="observed technique frequency" />
          <div className="px-3.5 py-2">
            {mitre.slice(0, 13).map(([t, n]) => (
              <div key={t} className="mb-1 flex items-center gap-2">
                <span className="tnum w-[54px] shrink-0 text-[10px] text-accent">{t}</span>
                <Rule value={(n / (mitre[0]?.[1] ?? 1)) * 100} tone="ink" />
                <span className="tnum w-4 text-right text-[10px] text-dim">{n}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <Head title="Crypto-crime watchlist" meta="wallet pivots" />
          {wallets.length ? (
            <div className="">
              {wallets.map((w, i) => (
                <div key={`${w.w}-${i}`} className="px-3.5 py-2">
                  <p className="tnum truncate text-[10px] text-accent">{w.w}</p>
                  <div className="mt-0.5 flex items-center justify-between">
                    <span className="text-[10px] text-muted">{w.p.callsign}</span>
                    <span className="tnum text-[10.5px] text-ink">{w.v ? `$${w.v.toLocaleString()}` : "—"}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="px-3.5 py-4 text-[10px] text-dim">No wallet artefacts in window.</p>
          )}
          <div className="border-t border-rule px-3.5 py-2">
            <Def k="Screening" v="OFAC / UK HMT" mono={false} />
            <Def k="Match" v="none" mono={false} />
            <Def k="Retention" v="120 days" mono={false} />
          </div>
        </div>
      </section>

      <section>
        <Head title="Archetype distribution" meta="actor classes on the grid" />
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
          {archetypes.map(([k, v], i) => (
            <div key={k} className={cn("border-b border-rule px-3.5 py-2.5 md:border-r", i % 6 === 5 && "xl:border-r-0")}>
              <p className="truncate text-[10px] text-muted">{ARCHETYPE_LABEL[k as keyof typeof ARCHETYPE_LABEL]}</p>
              <p className="display mt-1 text-[22px]">{v}</p>
              <Columns
                data={Array.from({ length: 11 }, (_, j) => 3 + Math.round(Math.sin(j / 1.8 + v) * 3 + j / 2))}
                className="mt-1.5 h-6"
              />
            </div>
          ))}
        </div>
      </section>

      <footer className="flex flex-wrap items-center gap-3 border-t border-rule px-6 py-2.5">
        <Tag tone="dim">stix 2.1</Tag>
        <Tag tone="dim">taxii push</Tag>
        <span className="text-[10.5px] text-dim">
          Enrichment is synthetic in this build; wire a real feed in <span className="tnum">SENTRY</span>.
        </span>
      </footer>
    </div>
  );
}
