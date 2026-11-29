"use client";

import { useMemo } from "react";
import { Globe2, Radar, Server, ShieldAlert, Tag, Wallet, Zap } from "lucide-react";
import { useHoneypot } from "@/lib/store";
import { Badge, Panel, PanelHeader, Sparkline } from "@/components/ui/primitives";
import { WorldMap } from "@/components/WorldMap";
import { ARCHETYPE_LABEL } from "@/data/attacks";
import { cn, severityColor, timeAgo } from "@/lib/utils";

export default function IntelPage() {
  const feed = useHoneypot((s) => s.feed);
  const world = useHoneypot((s) => s.world);
  const suspects = useHoneypot((s) => s.suspects);
  const sessions = useHoneypot((s) => s.sessions);

  const infra = useMemo(() => {
    const map = new Map<string, { asn: string; org: string; hits: number; hosting: boolean; cities: Set<string> }>();
    for (const s of sessions) {
      const key = s.network.asn;
      const cur = map.get(key);
      if (cur) {
        cur.hits += 1;
        cur.cities.add(s.network.geo.city);
      } else {
        map.set(key, {
          asn: s.network.asn,
          org: s.network.asnOrg,
          hits: 1,
          hosting: s.network.hosting,
          cities: new Set([s.network.geo.city]),
        });
      }
    }
    return [...map.values()].sort((a, b) => b.hits - a.hits).slice(0, 10);
  }, [sessions]);

  const wallets = useMemo(
    () =>
      suspects
        .flatMap((p) => p.fingerprint.wallets.map((w) => ({ wallet: w, profile: p, value: p.walletValueUsd ?? 0 })))
        .slice(0, 8),
    [suspects],
  );

  const mitre = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions) for (const t of s.fingerprint.ttps) map.set(t, (map.get(t) ?? 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [sessions]);

  return (
    <div className="space-y-4 p-5">
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel>
          <PanelHeader
            title="Threat geography"
            subtitle="Egress density across the decoy fleet"
            icon={<Globe2 />}
            right={<Badge tone="danger" dot>{world.length} countries</Badge>}
          />
          <WorldMap threats={world} className="px-2 pb-1" />
        </Panel>

        <Panel>
          <PanelHeader title="Enrichment feed" subtitle="Autonomous intel agent output" icon={<Radar />} right={<Badge tone="accent" dot>live</Badge>} />
          <div className="scroll-thin max-h-[420px] divide-y divide-hair/60 overflow-y-auto">
            {feed.map((f) => (
              <div key={f.id} className="px-3.5 py-2.5">
                <div className="flex items-center gap-1.5">
                  <span className={cn("rounded border px-1 py-0.5 text-[8.5px] font-semibold uppercase", severityColor(f.severity))}>{f.severity}</span>
                  <span className="mono text-[9px] text-dim">{f.source}</span>
                  <span className="mono ml-auto text-[9px] text-dim/70">{timeAgo(f.ts)}</span>
                </div>
                <p className="mt-1 text-[11.5px] font-medium leading-snug text-ink">{f.headline}</p>
                <p className="mt-0.5 text-[10px] leading-snug text-dim">{f.detail}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {f.tags.map((t) => (
                    <span key={t} className="flex items-center gap-0.5 rounded bg-white/[0.04] px-1 py-0.5 text-[8.5px] text-muted">
                      <Tag className="size-2" />{t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel>
          <PanelHeader title="Hostile infrastructure" subtitle="ASNs by engagement count" icon={<Server />} />
          <div className="divide-y divide-hair/60">
            {infra.map((i) => (
              <div key={i.asn} className="flex items-center gap-2 px-3.5 py-2">
                <span className="mono grid size-6 shrink-0 place-items-center rounded bg-rose-500/10 text-[8.5px] text-rose-300">{i.hits}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-medium text-ink">{i.org}</p>
                  <p className="mono truncate text-[9px] text-dim">{i.asn} · {[...i.cities].slice(0, 2).join(", ")}</p>
                </div>
                {i.hosting ? <Badge tone="warn" className="text-[8px]">hosting</Badge> : <Badge tone="dim" className="text-[8px]">residential</Badge>}
              </div>
            ))}
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="MITRE ATT&CK coverage" subtitle="Observed technique frequency" icon={<ShieldAlert />} />
          <div className="scroll-thin max-h-[330px] overflow-y-auto p-3">
            <div className="space-y-1.5">
              {mitre.slice(0, 14).map(([t, n]) => {
                const max = mitre[0]?.[1] ?? 1;
                return (
                  <div key={t} className="flex items-center gap-2">
                    <span className="mono w-16 shrink-0 text-[9.5px] text-violet-300">{t}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                      <div className="h-full rounded-full bg-gradient-to-r from-violet-500/50 to-violet-400" style={{ width: `${(n / max) * 100}%` }} />
                    </div>
                    <span className="mono w-4 shrink-0 text-right text-[9px] text-dim">{n}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Crypto-crime watchlist" subtitle="Wallet pivots and linked dossiers" icon={<Wallet />} />
          {wallets.length ? (
            <div className="divide-y divide-hair/60">
              {wallets.map((w, i) => (
                <div key={`${w.wallet}-${i}`} className="px-3.5 py-2">
                  <p className="mono truncate text-[9.5px] text-accent">{w.wallet}</p>
                  <div className="mt-0.5 flex items-center justify-between">
                    <span className="text-[10px] text-muted">{w.profile.callsign}</span>
                    <span className="mono text-[9.5px] text-dim">{w.value ? `$${w.value.toLocaleString()}` : "—"}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="p-4 text-[11px] text-dim">No wallet artefacts in the current window.</p>
          )}
        </Panel>
      </div>

      <Panel>
        <PanelHeader title="Archetype distribution" subtitle="Threat actor classes observed on the grid" icon={<Zap />} />
        <div className="grid grid-cols-2 divide-hair/60 sm:grid-cols-3 lg:grid-cols-6">
          {Object.entries(
            suspects.reduce<Record<string, number>>((acc, p) => {
              acc[p.archetype] = (acc[p.archetype] ?? 0) + 1;
              return acc;
            }, {}),
          ).map(([k, v]) => {
            const spark = Array.from({ length: 14 }, (_, i) => 4 + Math.round(Math.sin(i / 1.7 + v) * 5 + i / 2));
            return (
              <div key={k} className="border-r border-hair/60 px-3.5 py-3 last:border-0">
                <p className="text-[10.5px] font-medium text-ink">{ARCHETYPE_LABEL[k as keyof typeof ARCHETYPE_LABEL]}</p>
                <p className="mono text-[18px] font-semibold text-ink">{v}</p>
                <Sparkline data={spark} height={22} stroke="#22d3ee" />
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
