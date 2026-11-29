"use client";

import Link from "next/link";
import { useState } from "react";
import { Download } from "lucide-react";
import { useHoneypot } from "@/lib/store";
import {
  Btn,
  Def,
  Dot,
  Empty,
  Head,
  Rule,
  Stat,
  Tag,
  Tabs,
} from "@/components/ui/primitives";
import { cn, dateTime, timeAgo } from "@/lib/utils";
import type { CaseFile } from "@/lib/types";

type Filter = "all" | "draft" | "under-review" | "referred" | "closed";

const STATUS_TONE: Record<CaseFile["status"], "dim" | "med" | "ok" | "info"> = {
  draft: "dim",
  "under-review": "med",
  referred: "ok",
  closed: "info",
};

export default function Cases() {
  const cases = useHoneypot((s) => s.cases);
  const suspects = useHoneypot((s) => s.suspects);
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<string | null>(cases[0]?.id ?? null);
  const [exported, setExported] = useState<string | null>(null);

  const list = filter === "all" ? cases : cases.filter((c) => c.status === filter);
  const active = cases.find((c) => c.id === selected) ?? list[0] ?? null;
  const profile = active ? suspects.find((p) => p.id === active.profileId) : null;

  const exportCase = (c: CaseFile) => {
    const p = suspects.find((x) => x.id === c.profileId);
    const payload = {
      caseFile: c,
      subject: p
        ? {
            callsign: p.callsign,
            archetype: p.archetype,
            confidence: p.confidence,
            origin: p.estimatedOrigin,
            aliases: p.aliases,
            ttps: p.fingerprint.ttps,
            wallets: p.fingerprint.wallets,
          }
        : null,
      generatedAt: new Date().toISOString(),
      notice: "Synthetic demonstration dataset — contains fabricated adversary artefacts.",
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${c.id}-${p?.callsign ?? "subject"}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExported(c.id);
    setTimeout(() => setExported(null), 2200);
  };

  return (
    <div>
      <section className="flex flex-wrap items-end justify-between gap-6 px-6 pb-8 pt-10 lg:px-10">
        <div>
          <p className="text-[11px] text-dim">Caseload</p>
          <h1 className="headline mt-3 text-[30px] lg:text-[36px]">
            Referral packages
          </h1>
          <p className="mt-3 max-w-lg text-[12.5px] leading-relaxed text-muted">
            Each dossier above the confidence threshold can be sealed into an evidentiary package:
            subject artefacts, integrity hashes and a disclosure posture for the receiving authority.
          </p>
        </div>
        <div className="grid grid-cols-3 divide-x divide-rule border border-rule">
          <Stat label="Open" value={cases.filter((c) => c.status !== "closed").length} className="border-l-0 px-3 py-2" />
          <Stat label="Referred" value={cases.filter((c) => c.status === "referred").length} className="px-3 py-2" />
          <Stat label="Artefacts" value={cases.reduce((a, c) => a + c.evidenceCount, 0)} className="px-3 py-2" />
        </div>
      </section>

      <div className="grid xl:grid-cols-[340px_minmax(0,1fr)]">
        <aside className="border-b border-rule xl:border-b-0 xl:border-r">
          <div className="border-b border-rule px-2 pt-1">
            <Tabs
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: "All", count: cases.length },
                { value: "draft", label: "Draft" },
                { value: "under-review", label: "Review" },
                { value: "referred", label: "Referred" },
              ]}
            />
          </div>
          <div className="scroll-thin max-h-[640px] overflow-y-auto">
            {list.length ? (
              list.map((c) => {
                const p = suspects.find((x) => x.id === c.profileId);
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelected(c.id)}
                    className={cn(
                      "block w-full border-b border-rule px-3.5 py-2.5 text-left transition-colors last:border-0",
                      active?.id === c.id ? "bg-surface-2" : "hover:bg-surface-2",
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span className="tnum text-[10.5px] text-dim">{c.id}</span>
                      <Tag tone={STATUS_TONE[c.status]} className="ml-auto">{c.status}</Tag>
                    </div>
                    <p className="mt-1 truncate text-[11.5px] font-medium text-ink">{p?.callsign ?? "Unknown"}</p>
                    <p className="truncate text-[10.5px] text-dim">{c.jurisdiction}</p>
                    <div className="mt-1 flex items-center justify-between">
                      <span className="tnum text-[10px] text-dim">{c.evidenceCount} artefacts</span>
                      <span className="tnum text-[10px] text-dim">{timeAgo(c.updatedAt)}</span>
                    </div>
                  </button>
                );
              })
            ) : (
              <Empty title="No cases in this state" hint="Open a case from any suspect dossier." />
            )}
          </div>
        </aside>

        {active && profile ? (
          <div className="min-w-0">
            <section className="border-b border-rule px-6 py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="tnum text-[10.5px] text-dim">{active.id}</span>
                    <Tag tone={STATUS_TONE[active.status]}>{active.status}</Tag>
                  </div>
                  <h2 className="headline mt-1.5 text-[22px]">{profile.callsign}</h2>
                  <p className="mt-0.5 text-[10.5px] text-dim">
                    Subject {profile.id}
                    <span className="px-1.5 text-rule-strong">/</span>
                    {active.handler}
                    <span className="px-1.5 text-rule-strong">/</span>
                    {active.jurisdiction}
                  </p>
                </div>
                <Btn tone="accent" onClick={() => exportCase(active)}>
                  <Download className="size-3" />
                  {exported === active.id ? "Exported" : "Export package"}
                </Btn>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-x-6 sm:grid-cols-4">
                <Def k="Opened" v={dateTime(active.createdAt)} />
                <Def k="Updated" v={timeAgo(active.updatedAt)} />
                <Def k="Evidence" v={`${active.evidenceCount} artefacts`} />
                <Def k="Confidence" v={`${profile.confidence}%`} />
              </div>
            </section>

            <section className="border-b border-rule">
              <Head title="Assessment summary" meta="as it will be transmitted" />
              <div className="px-6 py-3">
                <p className="text-[12px] leading-[1.75] text-ink">{active.summary}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-rule px-6 py-2">
                <span className="text-[10.5px] text-dim">Set status</span>
                {(["draft", "under-review", "referred", "closed"] as const).map((s) => (
                  <button
                    key={s}
                    className={cn(
                      "border px-1.5 py-0.5 text-[10px] uppercase tracking-[0.06em] transition-colors",
                      active.status === s
                        ? "border-accent bg-accent/10 text-accent"
                        : "border-rule text-dim hover:border-ink hover:text-ink",
                    )}
                  >
                    {s}
                  </button>
                ))}
                <Link href={`/suspects?id=${profile.id}`} className="text-[10.5px] ml-auto text-accent">
                  Full dossier
                </Link>
              </div>
            </section>

            <section className="grid lg:grid-cols-2">
              <div className="border-b border-rule lg:border-b-0 lg:border-r">
                <Head title="Evidence manifest" meta="sealed, hashed" />
                <table className="w-full">
                  <tbody>
                    {[
                      ["Session transcripts", "JSONL", profile.sessionIds.length * 2],
                      ["Keystroke timing", "CSV", profile.sessionIds.length],
                      ["Network flow records", "PCAP-NG", profile.sessionIds.length * 3],
                      ["Tooling hashes", "SHA-256", 4],
                      ["Wallet addresses", "TXT", profile.fingerprint.wallets.length || 1],
                      ["MITRE mappings", "STIX 2.1", profile.fingerprint.ttps.length],
                      ["Agent decision log", "JSONL", 22],
                    ].map(([name, fmt, count], i) => (
                      <tr key={name as string} className="border-b border-rule last:border-0">
                        <td className="tnum w-7 px-3.5 py-1.5 align-top text-[10px] text-dim">
                          {String(i + 1).padStart(2, "0")}
                        </td>
                        <td className="py-1.5">
                          <p className="text-[10.5px] text-ink">{name}</p>
                          <p className="tnum text-[10px] text-dim">{count} items · {fmt}</p>
                        </td>
                        <td className="tnum w-16 px-3.5 py-1.5 text-right align-top text-[10px] text-ok">sealed</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div>
                <Head title="Legal & handling" meta="chain of custody" />
                <div className="px-6 py-3">
                  {[
                    ["Disclosure basis", "Evidence gathered via authorised deception infrastructure; no coercion, no privilege breach."],
                    ["Chain of custody", "Append-only log, per-record SHA-256, 60s anchors."],
                    ["Admissibility note", "Non-coercive engagement; guardian review found no entrapment concern."],
                    ["PII handling", "Subject artefacts retained; third-party PII redacted at export."],
                  ].map(([t, b]) => (
                    <div key={t} className="border-b border-rule py-2 last:border-0">
                      <p className="text-[10.5px] font-medium text-ink">{t}</p>
                      <p className="mt-0.5 text-[10px] leading-relaxed text-dim">{b}</p>
                    </div>
                  ))}
                  <div className="gold-wash mt-3 flex items-center gap-2 px-2.5 py-2">
                    <Dot tone="ok" />
                    <span className="text-[10.5px] text-muted">Guardian sign-off recorded</span>
                    <span className="tnum ml-auto text-[10px] text-gold">100%</span>
                  </div>
                </div>
              </div>
            </section>
          </div>
        ) : (
          <div className="p-4">
            <Empty title="No case selected" hint="Open a dossier and create a case file to begin an evidentiary package." />
          </div>
        )}
      </div>
    </div>
  );
}
