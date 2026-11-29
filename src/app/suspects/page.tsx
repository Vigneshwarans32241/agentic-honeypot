"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Brain,
  Clock3,
  Crosshair,
  FilePlus2,
  Fingerprint,
  FingerprintIcon,
  Globe2,
  Hash,
  Network,
  Search,
  ShieldAlert,
  Sparkles,
  UserSearch,
} from "lucide-react";
import { useHoneypot } from "@/lib/store";
import { ARCHETYPE_LABEL, INTENT_LABEL } from "@/data/attacks";
import type { SuspectProfile } from "@/lib/types";
import {
  Badge,
  BarChart,
  Empty,
  KV,
  Meter,
  Panel,
  PanelHeader,
  Radial,
  Segmented,
} from "@/components/ui/primitives";
import { SuspectRow } from "@/components/Cards";
import { cn, dateTime, severityColor, timeAgo, titleCase } from "@/lib/utils";

type Sort = "threat" | "confidence" | "recent";

function SuspectsInner() {
  const suspects = useHoneypot((s) => s.suspects);
  const params = useSearchParams();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("threat");
  const [selectedId, setSelectedId] = useState<string | null>(params.get("id"));

  const list = useMemo(() => {
    let out = suspects.filter((p) => {
      if (!query) return true;
      const q = query.toLowerCase();
      return (
        p.callsign.toLowerCase().includes(q) ||
        p.aliases.some((a) => a.toLowerCase().includes(q)) ||
        p.archetype.includes(q) ||
        p.estimatedOrigin.toLowerCase().includes(q) ||
        p.fingerprint.localeFingerprint.toLowerCase().includes(q)
      );
    });
    if (sort === "threat") out = [...out].sort((a, b) => b.threatScore - a.threatScore);
    if (sort === "confidence") out = [...out].sort((a, b) => b.confidence - a.confidence);
    if (sort === "recent") out = [...out].sort((a, b) => b.lastSeen - a.lastSeen);
    return out;
  }, [suspects, query, sort]);

  const active = list.find((p) => p.id === selectedId) ?? list[0] ?? null;

  return (
    <div className="grid grid-cols-1 gap-4 p-5 xl:grid-cols-[340px_1fr]">
      <Panel className="h-fit">
        <PanelHeader
          title="Dossier index"
          subtitle={`${list.length} correlated operators`}
          icon={<UserSearch />}
        />
        <div className="space-y-2 border-b border-hair p-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-dim" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search callsign, alias, locale, origin…"
              className="w-full rounded-lg border border-hair bg-black/40 py-1.5 pl-8 pr-2 text-[11.5px] text-ink placeholder:text-dim/70 focus:border-accent/40 focus:outline-none"
            />
          </div>
          <Segmented
            value={sort}
            onChange={setSort}
            options={[
              { value: "threat", label: "Threat" },
              { value: "confidence", label: "Confidence" },
              { value: "recent", label: "Recent" },
            ]}
          />
        </div>
        <div className="scroll-thin max-h-[620px] overflow-y-auto">
          {list.length ? (
            list.map((p, i) => (
              <SuspectRow
                key={p.id}
                profile={p}
                rank={i + 1}
                compact
                onSelect={setSelectedId}
              />
            ))
          ) : (
            <Empty icon={<Search />} title="No matching dossiers" hint="Try a different callsign, locale or archetype." />
          )}
        </div>
      </Panel>

      {active ? <Dossier profile={active} /> : <Panel><Empty title="Select a dossier" /></Panel>}
    </div>
  );
}

function Dossier({ profile }: { profile: SuspectProfile }) {
  const sessions = useHoneypot((s) => s.sessions);
  const createCase = useHoneypot((s) => s.createCase);
  const cases = useHoneypot((s) => s.cases);
  const hasCase = cases.some((c) => c.profileId === profile.id);
  const linked = sessions.filter((s) => profile.sessionIds.includes(s.id));

  const hourBuckets = useMemo(() => {
    const buckets = Array.from({ length: 24 }, () => 0);
    for (const s of linked) {
      const h = new Date(s.startedAt).getUTCHours();
      buckets[h] += 1;
      buckets[(h + 1) % 24] += 0.6;
    }
    return buckets.map((v) => Math.round(v * 10));
  }, [linked]);

  return (
    <div className="space-y-4">
      {/* header */}
      <Panel>
        <div className="flex flex-wrap items-start gap-4 p-4">
          <div className="relative grid size-14 shrink-0 place-items-center rounded-xl border border-hair bg-black/50">
            <Fingerprint className="size-6 text-accent" strokeWidth={1.6} />
            <span className={cn("absolute -right-1 -top-1 size-3 rounded-full", profile.severity === "critical" ? "bg-rose-400 shadow-[0_0_10px_2px] shadow-rose-500/60" : "bg-amber-400")} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[19px] font-semibold tracking-tight text-ink">{profile.callsign}</h2>
              <Badge tone="violet">{ARCHETYPE_LABEL[profile.archetype]}</Badge>
              <Badge tone={profile.status === "referred" ? "ok" : profile.status === "monitoring" ? "warn" : "accent"} dot>
                {profile.status}
              </Badge>
              <span className={cn("rounded border px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide", severityColor(profile.severity))}>
                {profile.severity}
              </span>
            </div>
            <p className="mt-1 text-[11.5px] text-dim">
              <span className="mono text-muted">{profile.id}</span> · {INTENT_LABEL[profile.intent]} · skill {titleCase(profile.skill)} · {profile.sessionIds.length} linked sessions
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {profile.aliases.map((a) => (
                <span key={a} className="mono rounded border border-rose-500/20 bg-rose-500/[0.07] px-1.5 py-0.5 text-[10px] text-rose-200">
                  {a}
                </span>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-5">
            <div className="text-center">
              <Radial value={profile.confidence} size={64} label={`${profile.confidence}%`} sublabel="conf" tone={profile.confidence > 80 ? "#34d399" : "#fbbf24"} />
            </div>
            <div className="text-center">
              <Radial value={profile.threatScore} size={64} label={`${profile.threatScore}`} sublabel="threat" tone="#fb7185" />
            </div>
            <button
              onClick={() => createCase(profile.id)}
              disabled={hasCase}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-[11px] font-medium transition-colors",
                hasCase
                  ? "border-hair bg-white/[0.02] text-dim"
                  : "border-accent/30 bg-accent/10 text-accent hover:bg-accent/20",
              )}
            >
              <FilePlus2 className="size-3.5" />
              {hasCase ? "Case open" : "Open case file"}
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-0 border-t border-hair px-4 py-2 sm:grid-cols-4">
          <KV k="Estimated origin" v={profile.estimatedOrigin} className="border-b border-hair/50 sm:border-0" />
          <KV k="Timezone lean" v={profile.estimatedTimezone} className="border-b border-hair/50 sm:border-0" />
          <KV k="First seen" v={dateTime(profile.firstSeen)} className="border-b border-hair/50 sm:border-0" />
          <KV k="Last seen" v={timeAgo(profile.lastSeen)} />
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* narrative */}
        <Panel>
          <PanelHeader title="Behavioural assessment" subtitle="Profiler agent narrative" icon={<Brain />} />
          <div className="p-4">
            <p className="text-[12px] leading-relaxed text-muted">{profile.narrative}</p>
            <div className="mt-3 space-y-2">
              {profile.behaviouralTraits.map((t) => (
                <div key={t.trait} className="rounded-lg border border-hair bg-black/30 px-2.5 py-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        t.polarity === "risk" ? "bg-rose-400" : t.polarity === "signal" ? "bg-accent" : "bg-slate-500",
                      )}
                    />
                    <p className="text-[11.5px] font-medium text-ink">{t.trait}</p>
                    <Badge tone={t.polarity === "risk" ? "danger" : t.polarity === "signal" ? "accent" : "dim"} className="ml-auto text-[8px]">
                      {t.polarity}
                    </Badge>
                  </div>
                  <p className="mt-0.5 pl-3 text-[10px] text-dim">{t.evidence}</p>
                </div>
              ))}
            </div>
          </div>
        </Panel>

        {/* confidence breakdown */}
        <Panel>
          <PanelHeader title="Attribution confidence" subtitle="How each signal contributes to the link" icon={<BadgeCheck />} />
          <div className="space-y-2.5 p-4">
            {profile.confidenceFactors.map((f) => (
              <div key={f.label}>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[11px] text-ink">{f.label}</p>
                  <span className="mono text-[10px] text-muted">+{Math.round(f.weight)}</span>
                </div>
                <Meter value={f.weight * 3} tone={f.weight > 20 ? "ok" : f.weight > 12 ? "accent" : "warn"} height="h-1" className="mt-1" />
                <p className="mt-0.5 text-[9.5px] leading-snug text-dim">{f.detail}</p>
              </div>
            ))}
            <div className="mt-1 flex items-center justify-between rounded-md border border-emerald-500/20 bg-emerald-500/[0.06] px-2.5 py-1.5">
              <span className="text-[10.5px] text-emerald-200">Combined attribution confidence</span>
              <span className="mono text-[13px] font-semibold text-emerald-300">{profile.confidence}%</span>
            </div>
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* fingerprint */}
        <Panel>
          <PanelHeader title="Technical fingerprint" subtitle="Correlation pivots" icon={<Hash />} />
          <div className="px-4 pb-3 pt-1">
            <KV k="Tool hash" v={profile.fingerprint.toolHash} mono />
            <KV k="Anonymiser" v={profile.fingerprint.anonymizer} />
            <KV k="Locale" v={profile.fingerprint.localeFingerprint} mono />
            <KV k="Wallet value" v={profile.walletValueUsd ? `$${profile.walletValueUsd.toLocaleString()}` : "—"} mono />
            <Section label="Tooling" values={profile.fingerprint.tooling} />
            <Section label="MITRE ATT&CK" values={profile.fingerprint.ttps} tone="violet" />
            <Section label="C2 infrastructure" values={profile.fingerprint.c2Indicators} tone="danger" mono />
            <Section label="Crypto wallets" values={profile.fingerprint.wallets} tone="accent" mono />
            <Section label="Input artefacts" values={profile.fingerprint.inputArtifacts} />
          </div>
        </Panel>

        {/* activity */}
        <Panel>
          <PanelHeader title="Activity profile" subtitle="UTC hour distribution" icon={<Clock3 />} />
          <div className="p-4">
            <BarChart
              data={hourBuckets}
              labels={hourBuckets.map((_, i) => (i % 4 === 0 ? String(i).padStart(2, "0") : ""))}
              className="h-28"
            />
            <p className="mt-2 text-[10px] leading-relaxed text-dim">
              Peak activity clusters around{" "}
              <span className="text-ink">
                {profile.activeHoursUtc.slice(0, 3).map((h) => `${String(h).padStart(2, "0")}:00`).join(", ")}
              </span>{" "}
              UTC, consistent with {profile.estimatedTimezone}. Cadence and reconnect patterns suggest a
              single operator working from a stable workstation.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="panel-inset p-2 text-center">
                <p className="mono text-[14px] font-semibold text-ink">{profile.sessionIds.length}</p>
                <p className="label text-[8px]">Engagements</p>
              </div>
              <div className="panel-inset p-2 text-center">
                <p className="mono text-[14px] font-semibold text-ink">{profile.networks.length}</p>
                <p className="label text-[8px]">Egress nodes</p>
              </div>
            </div>
            <div className="mt-3">
              <p className="label mb-1">Egress infrastructure</p>
              <div className="space-y-1.5">
                {profile.networks.slice(0, 4).map((n) => (
                  <div key={n.ip} className="flex items-center gap-2 rounded-md border border-hair bg-black/30 px-2 py-1.5">
                    <Globe2 className="size-3 shrink-0 text-dim" />
                    <div className="min-w-0 flex-1">
                      <p className="mono truncate text-[10.5px] text-ink">{n.ip}</p>
                      <p className="truncate text-[9px] text-dim">{n.asnOrg} · {n.geo.city}, {n.geo.countryCode}</p>
                    </div>
                    {n.hosting ? <Badge tone="warn" className="text-[8px]">hosting</Badge> : <Badge tone="dim" className="text-[8px]">residential</Badge>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Panel>

        {/* actions */}
        <Panel>
          <PanelHeader title="Recommended law-enforcement actions" subtitle="Case-ready next steps" icon={<ShieldAlert />} />
          <div className="space-y-1.5 p-4">
            {profile.recommendedActions.map((a, i) => (
              <div key={a} className="flex items-start gap-2">
                <span className="mono mt-0.5 grid size-4 shrink-0 place-items-center rounded bg-accent/10 text-[9px] text-accent">{i + 1}</span>
                <p className="text-[11px] leading-snug text-muted">{a}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-hair px-4 py-2.5">
            <p className="label mb-1">Evidence value</p>
            <div className="flex items-center gap-2">
              <Banknote className="size-3.5 text-emerald-300" />
              <p className="text-[11px] text-muted">
                Estimated criminal proceeds linked:{" "}
                <span className="mono text-ink">
                  {profile.walletValueUsd ? `$${profile.walletValueUsd.toLocaleString()}` : "non-monetary"}
                </span>
              </p>
            </div>
          </div>
        </Panel>
      </div>

      {/* linked sessions */}
      <Panel>
        <PanelHeader
          title="Linked engagements"
          subtitle="Sessions correlated into this dossier"
          icon={<Network />}
          right={<Badge tone="accent">{linked.length} sessions</Badge>}
        />
        <div className="grid grid-cols-1 divide-y divide-hair/60 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-3">
          {linked.map((s) => (
            <div key={s.id} className="border-b border-hair/60 px-3.5 py-2.5 last:border-0">
              <div className="flex items-center gap-1.5">
                <span className="mono text-[10px] text-dim">{s.id}</span>
                <span className="text-[11.5px] font-medium text-ink">{s.attackerHandle}</span>
                <Badge tone={s.status === "live" ? "danger" : "dim"} className="ml-auto text-[8.5px]">{s.status}</Badge>
              </div>
              <p className="mt-0.5 text-[10px] text-dim">
                {INTENT_LABEL[s.intent]} · {s.detections.length} detections · {dateTime(s.startedAt)}
              </p>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="label text-[8px]">match</span>
                <Meter value={s.matchConfidence} height="h-1" tone="ok" />
                <span className="mono text-[9px] text-dim">{s.matchConfidence}%</span>
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function Section({ label, values, tone = "neutral", mono }: { label: string; values: string[]; tone?: "neutral" | "violet" | "danger" | "accent"; mono?: boolean }) {
  if (!values.length) return null;
  const tones = {
    neutral: "border-hair bg-white/[0.03] text-muted",
    violet: "border-violet-500/25 bg-violet-500/10 text-violet-300",
    danger: "border-rose-500/25 bg-rose-500/10 text-rose-300",
    accent: "border-accent/25 bg-accent/10 text-accent",
  };
  return (
    <div className="mt-2.5">
      <p className="label mb-1 text-[8px]">{label}</p>
      <div className="flex flex-wrap gap-1">
        {values.map((v, i) => (
          <span key={`${v}-${i}`} className={cn("max-w-full truncate rounded border px-1 py-0.5 text-[9px]", tones[tone], mono && "mono")}>
            {v}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function SuspectsPage() {
  return (
    <Suspense fallback={<div className="p-5 text-[12px] text-dim">Loading dossier index…</div>}>
      <SuspectsInner />
    </Suspense>
  );
}
