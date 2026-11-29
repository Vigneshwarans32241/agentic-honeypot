"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useHoneypot } from "@/lib/store";
import { ARCHETYPE_LABEL, INTENT_LABEL } from "@/data/attacks";
import type { SuspectProfile } from "@/lib/types";
import {
  Btn,
  Chips,
  Columns,
  Def,
  Dot,
  Empty,
  Figure,
  Head,
  Rule,
  Stat,
  Tag,
  TONE_CLASS,
  type Tone,
} from "@/components/ui/primitives";
import { SEV_TONE, SuspectRow } from "@/components/Cards";
import { cn, dateTime, timeAgo, titleCase } from "@/lib/utils";

type Sort = "threat" | "confidence" | "recent";

function Inner() {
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
    <div>
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-rule px-5 py-5 lg:px-7">
        <div>
          <p className="eyebrow">Chapter 04 / Dossiers</p>
          <h1 className="headline mt-2 text-[30px] lg:text-[38px]">
            Who is on the other end
          </h1>
          <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-muted">
            Sessions are clustered into persistent human operators. Confidence is decomposed so an
            investigator can audit every reason the link was made — never a single opaque score.
          </p>
        </div>
        <div className="grid grid-cols-3 divide-x divide-rule border border-rule">
          <Stat label="Dossiers" value={suspects.length} className="border-l-0 px-3 py-2" />
          <Stat label="Referable" value={suspects.filter((p) => p.confidence > 80).length} className="px-3 py-2" />
          <Stat label="Multi-session" value={suspects.filter((p) => p.sessionIds.length > 1).length} className="px-3 py-2" />
        </div>
      </section>

      <div className="grid xl:grid-cols-[330px_minmax(0,1fr)]">
        {/* index */}
        <aside className="border-b border-rule xl:border-b-0 xl:border-r">
          <div className="border-b border-rule p-3">
            <div className="relative">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search callsign, alias, locale, origin…"
                className="w-full border-b border-rule bg-transparent py-1 pl-0 pr-2 text-[11px] text-ink placeholder:text-dim focus:border-ink focus:outline-none"
              />
            </div>
            <div className="mt-2 flex items-center gap-3">
              <span className="eyebrow">Sort</span>
              {(["threat", "confidence", "recent"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSort(s)}
                  className={cn(
                    "text-[9.5px] uppercase tracking-[0.06em] transition-colors",
                    sort === s ? "border-b border-accent text-ink" : "text-dim hover:text-muted",
                  )}
                >
                  {s}
                </button>
              ))}
              <span className="tnum ml-auto text-[9px] text-dim">{list.length}</span>
            </div>
          </div>
          <div className="scroll-thin max-h-[720px] overflow-y-auto">
            {list.length ? (
              list.map((p, i) => (
                <SuspectRow
                  key={p.id}
                  profile={p}
                  rank={i + 1}
                  active={active?.id === p.id}
                  onSelect={() => setSelectedId(p.id)}
                />
              ))
            ) : (
              <Empty title="No matching dossiers" hint="Try another callsign, locale or archetype." />
            )}
          </div>
        </aside>

        {active ? <Dossier profile={active} /> : <div className="p-4"><Empty title="Select a dossier" /></div>}
      </div>
    </div>
  );
}

function Dossier({ profile }: { profile: SuspectProfile }) {
  const sessions = useHoneypot((s) => s.sessions);
  const createCase = useHoneypot((s) => s.createCase);
  const cases = useHoneypot((s) => s.cases);
  const hasCase = cases.some((c) => c.profileId === profile.id);
  const linked = sessions.filter((s) => profile.sessionIds.includes(s.id));

  const activity = useMemo(() => {
    const b = Array.from({ length: 24 }, () => 0);
    for (const s of linked) {
      const h = new Date(s.startedAt).getUTCHours();
      b[h] += 2;
      b[(h + 1) % 24] += 1;
    }
    return Array.from({ length: 24 }, (_, i) => Math.max(1, b[i]));
  }, [linked]);

  const peak = activity.map((v, i) => ({ v, i })).sort((a, b) => b.v - a.v).slice(0, 4);

  return (
    <div className="min-w-0">
      {/* subject header */}
      <section className="border-b border-rule px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="tnum text-[9.5px] text-dim">{profile.id}</span>
              <span className={cn("eyebrow", TONE_CLASS[SEV_TONE[profile.severity]])}>
                {profile.severity}
              </span>
              <Tag tone={profile.status === "referred" ? "ok" : profile.status === "monitoring" ? "med" : "info"}>
                {profile.status}
              </Tag>
            </div>
            <h2 className="display mt-2 text-[34px] lg:text-[42px]">{profile.callsign}</h2>
            <p className="mt-1.5 text-[11.5px] text-muted">
              {ARCHETYPE_LABEL[profile.archetype]}
              <span className="px-1.5 text-rule-strong">/</span>
              {INTENT_LABEL[profile.intent]}
              <span className="px-1.5 text-rule-strong">/</span>
              skill {titleCase(profile.skill)}
              <span className="px-1.5 text-rule-strong">/</span>
              {profile.sessionIds.length} linked sessions
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="eyebrow">Known as</span>
              {profile.aliases.map((a) => (
                <span key={a} className="tnum border-l-2 border-accent pl-1.5 text-[10px] text-ink">
                  {a}
                </span>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="eyebrow">Attribution</p>
              <p className="display mt-1 text-[38px] text-ink">{profile.confidence}<span className="text-[14px] font-normal tracking-normal text-dim">%</span></p>
            </div>
            <div className="h-12 w-px bg-rule" />
            <div className="text-right">
              <p className="eyebrow">Threat</p>
              <p className={cn("display mt-1 text-[38px]", TONE_CLASS[SEV_TONE[profile.severity]])}>{profile.threatScore}</p>
            </div>
            <Btn tone={hasCase ? "ghost" : "accent"} onClick={() => createCase(profile.id)} disabled={hasCase}>
              {hasCase ? "Case open" : "Open case"}
            </Btn>
          </div>
        </div>
      </section>

      {/* provenance ledger */}
      <section className="grid grid-cols-2 divide-rule border-b border-rule sm:grid-cols-4">
        {[
          ["Estimated origin", profile.estimatedOrigin],
          ["Timezone lean", profile.estimatedTimezone],
          ["First seen", dateTime(profile.firstSeen)],
          ["Last seen", timeAgo(profile.lastSeen)],
        ].map(([l, v], i) => (
          <div key={l} className={cn("px-5 py-2.5", i > 0 && "border-l border-rule")}>
            <p className="eyebrow">{l}</p>
            <p className="mt-1 truncate text-[11px] text-ink">{v}</p>
          </div>
        ))}
      </section>

      <div className="grid border-b border-rule lg:grid-cols-2">
        {/* assessment */}
        <section className="border-b border-rule lg:border-b-0 lg:border-r">
          <Head index="04.1" title="Behavioural assessment" meta="profiler narrative" />
          <div className="px-5 py-3">
            <p className="text-[12px] leading-[1.7] text-ink">{profile.narrative}</p>
            <div className="mt-4 space-y-0">
              {profile.behaviouralTraits.map((t, i) => (
                <div key={t.trait} className="grid grid-cols-[22px_1fr_auto] items-baseline gap-2 border-t border-rule py-2">
                  <span className="tnum text-[9px] text-dim">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <p className="text-[11px] font-medium text-ink">{t.trait}</p>
                    <p className="mt-0.5 text-[9.5px] leading-snug text-dim">{t.evidence}</p>
                  </div>
                  <span
                    className={cn(
                      "eyebrow",
                      t.polarity === "risk" ? "text-crit" : t.polarity === "signal" ? "text-accent" : "text-dim",
                    )}
                  >
                    {t.polarity}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* confidence decomposition */}
        <section>
          <Head index="04.2" title="Confidence decomposition" meta="every signal, weighted" />
          <div className="px-5 py-3">
            <table className="w-full">
              <tbody>
                {profile.confidenceFactors.map((f) => (
                  <tr key={f.label} className="border-b border-rule">
                    <td className="w-full py-1.5 pr-3">
                      <p className="text-[10.5px] text-ink">{f.label}</p>
                      <p className="mt-0.5 text-[9px] leading-snug text-dim">{f.detail}</p>
                      <Rule value={f.weight * 4} tone="ink" className="mt-1" />
                    </td>
                    <td className="tnum w-8 py-1.5 text-right align-top text-[11px] text-ink">
                      +{Math.round(f.weight)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-baseline justify-between border-t-2 border-ink pt-2">
              <span className="eyebrow">Combined confidence</span>
              <span className="display text-[24px]">{profile.confidence}<span className="text-[11px] font-normal tracking-normal text-dim">%</span></span>
            </div>
            <p className="mt-2 text-[9.5px] leading-relaxed text-dim">
              An assessment, not a verdict. Confidence above 80% is the referral threshold; below
              50% the operator is reported as unattributed.
            </p>
          </div>
        </section>
      </div>

      <div className="grid border-b border-rule lg:grid-cols-3">
        {/* fingerprint */}
        <section className="border-b border-rule lg:border-b-0 lg:border-r">
          <Head index="04.3" title="Technical fingerprint" meta="correlation pivots" />
          <div className="px-5 py-2">
            <Def k="Tool hash" v={profile.fingerprint.toolHash} />
            <Def k="Anonymiser" v={profile.fingerprint.anonymizer} mono={false} />
            <Def k="Locale" v={profile.fingerprint.localeFingerprint} />
            <Def k="Linked value" v={profile.walletValueUsd ? `$${profile.walletValueUsd.toLocaleString()}` : "non-monetary"} />
            <div className="mt-2.5 space-y-2">
              <Field label="Tooling" values={profile.fingerprint.tooling} />
              <Field label="MITRE ATT&CK" values={profile.fingerprint.ttps} tone="info" />
              <Field label="C2 infrastructure" values={profile.fingerprint.c2Indicators} tone="high" />
              <Field label="Crypto wallets" values={profile.fingerprint.wallets} tone="accent" />
              <Field label="Input artefacts" values={profile.fingerprint.inputArtifacts} />
            </div>
          </div>
        </section>

        {/* activity */}
        <section className="border-b border-rule lg:border-b-0 lg:border-r">
          <Head index="04.4" title="Activity profile" meta="UTC hours" />
          <div className="px-5 py-3">
            <Columns data={activity} className="h-20" highlightIndex={peak.map((p) => p.i)} />
            <div className="mt-1 flex justify-between border-t border-rule pt-1">
              <span className="eyebrow">00</span>
              <span className="eyebrow">12</span>
              <span className="eyebrow">23</span>
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-dim">
              Peak activity at{" "}
              <span className="tnum text-ink">
                {peak.slice(0, 3).map((p) => `${String(p.i).padStart(2, "0")}:00`).join(", ")}
              </span>{" "}
              UTC, consistent with {profile.estimatedTimezone}.
            </p>
            <div className="mt-2 grid grid-cols-2 divide-x divide-rule border-t border-rule pt-2">
              <div><p className="tnum text-[13px] text-ink">{profile.sessionIds.length}</p><p className="eyebrow">Engagements</p></div>
              <div className="pl-3"><p className="tnum text-[13px] text-ink">{profile.networks.length}</p><p className="eyebrow">Egress nodes</p></div>
            </div>
          </div>
        </section>

        {/* actions */}
        <section>
          <Head index="04.5" title="Recommended actions" meta="case-ready next steps" />
          <div className="px-5 py-3">
            <ol className="space-y-2">
              {profile.recommendedActions.map((a, i) => (
                <li key={a} className="grid grid-cols-[20px_1fr] gap-2 border-b border-rule pb-1.5 last:border-0">
                  <span className="tnum text-[9px] text-dim">{String(i + 1).padStart(2, "0")}</span>
                  <p className="text-[10.5px] leading-snug text-muted">{a}</p>
                </li>
              ))}
            </ol>
            <div className="mt-2 border-t border-rule pt-2">
              <p className="eyebrow">Proceeds linked</p>
              <p className="display mt-1 text-[20px]">
                {profile.walletValueUsd ? `$${profile.walletValueUsd.toLocaleString()}` : "—"}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* linked sessions + network */}
      <section className="grid border-b border-rule lg:grid-cols-2">
        <div className="border-b border-rule lg:border-b-0 lg:border-r">
          <Head index="04.6" title="Linked engagements" meta="correlated sessions" />
          <table className="w-full">
            <thead className="border-b border-rule">
              <tr>
                {["Session", "Intent", "Match", "Started"].map((h, i) => (
                  <th key={h} className={cn("eyebrow px-3 py-1.5 text-left font-medium", i === 2 && "text-right", i === 3 && "text-right")}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {linked.map((s) => (
                <tr key={s.id} className="border-b border-rule last:border-0 hover:bg-surface-2">
                  <td className="px-3 py-1.5">
                    <span className="tnum text-[10px] text-dim">{s.id}</span>
                    <span className="ml-1.5 text-[10.5px] text-ink">{s.attackerHandle}</span>
                  </td>
                  <td className="px-3 py-1.5 text-[10px] text-muted">{INTENT_LABEL[s.intent]}</td>
                  <td className="px-3 py-1.5 text-right">
                    <span className="tnum text-[10.5px] text-ink">{s.matchConfidence}</span>
                  </td>
                  <td className="tnum px-3 py-1.5 text-right text-[9px] text-dim">{timeAgo(s.startedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div>
          <Head index="04.7" title="Egress infrastructure" meta="ASN / hosting class" />
          <div className="divide-y divide-rule">
            {profile.networks.slice(0, 6).map((n) => (
              <div key={n.ip} className="flex items-center gap-3 px-5 py-2">
                <div className="min-w-0 flex-1">
                  <p className="tnum truncate text-[10.5px] text-ink">{n.ip}</p>
                  <p className="truncate text-[9px] text-dim">
                    {n.asnOrg} / {n.geo.city}, {n.geo.countryCode}
                  </p>
                </div>
                <span className={cn("eyebrow", n.hosting ? "text-med" : "text-dim")}>
                  {n.hosting ? "hosting" : "residential"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function Field({ label, values, tone = "dim" }: { label: string; values: string[]; tone?: Tone }) {
  if (!values.length) return null;
  return (
    <div>
      <p className="eyebrow mb-1 text-[8px]">{label}</p>
      <Chips values={values} tone={tone} />
    </div>
  );
}

export default function SuspectsPage() {
  return (
    <Suspense fallback={<div className="px-5 py-6 text-[11px] text-dim">Loading dossier index…</div>}>
      <Inner />
    </Suspense>
  );
}
