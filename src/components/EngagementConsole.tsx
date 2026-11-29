"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeftRight, ChevronRight, Send } from "lucide-react";
import { useHoneypot } from "@/lib/store";
import type { ChatMessage, Detection, Session } from "@/lib/types";
import { ARCHETYPE_LABEL, INTENT_LABEL } from "@/data/attacks";
import { Chips, Def, Dot, Empty, Head, Rule, Tag, TONE_CLASS, type Tone } from "@/components/ui/primitives";
import { cn, clock, timeAgo, titleCase } from "@/lib/utils";
import { SEV_TONE } from "@/components/Cards";

const CAT_TONE: Record<Detection["category"], Tone> = {
  credential: "crit",
  tooling: "dim",
  ttp: "high",
  c2: "info",
  wallet: "accent",
  intent: "crit",
  "persona-leak": "med",
  "opsec-failure": "ok",
};

export function EngagementConsole({ sessions }: { sessions: Session[] }) {
  const [selected, setSelected] = useState<string | null>(sessions[0]?.id ?? null);
  const activeId = selected ?? sessions[0]?.id ?? null;
  const session = sessions.find((s) => s.id === activeId) ?? null;

  return (
    <div className="grid border-t border-rule xl:grid-cols-[252px_minmax(0,1fr)_300px]">
      {/* index */}
      <div className="border-b border-rule pb-4 xl:border-b-0 xl:border-r">
        <Head title="Engagement index" meta={`${sessions.length} sessions`} />
        <div className="scroll-thin max-h-[680px] overflow-y-auto pt-1">
          {sessions.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelected(s.id)}
              className={cn(
                "flex w-full items-center gap-2 px-4 py-2 text-left transition-colors",
                activeId === s.id ? "bg-surface-2" : "hover:bg-surface-2",
              )}
            >
              <Dot tone={SEV_TONE[s.severity]} pulse={s.status === "live"} />
              <span className="tnum w-[42px] shrink-0 text-[10.5px] text-dim">{s.id}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11.5px] leading-tight text-ink">{s.attackerHandle}</p>
                <p className="truncate text-[10px] leading-tight text-dim">{INTENT_LABEL[s.intent]}</p>
              </div>
              <span className="tnum shrink-0 text-[10px] text-ink">{s.matchConfidence}</span>
            </button>
          ))}
        </div>
      </div>

      {session ? <Transcript session={session} /> : <div className="p-4"><Empty title="No session selected" /></div>}
      {session ? <Analysis session={session} /> : null}
    </div>
  );
}

function Transcript({ session }: { session: Session }) {
  const [draft, setDraft] = useState("");
  const [asAttacker, setAsAttacker] = useState(false);
  const sendAttacker = useHoneypot((s) => s.sendAttackerMessage);
  const sendNote = useHoneypot((s) => s.sendAnalystNote);
  const promote = useHoneypot((s) => s.promoteSession);
  const services = useHoneypot((s) => s.services);
  const scroller = useRef<HTMLDivElement>(null);
  const svc = services.find((s) => s.id === session.honeypotId);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [session.messages.length, session.id]);

  const submit = () => {
    const text = draft.trim();
    if (!text) return;
    if (asAttacker) sendAttacker(session.id, text);
    else sendNote(session.id, text);
    setDraft("");
  };

  return (
    <div className="flex min-h-[680px] min-w-0 flex-col border-b border-rule xl:border-b-0 xl:border-r">
      <Head
        title={
          <span className="flex items-baseline gap-2">
            <span className="tnum text-[10px] text-dim">{session.id}</span>
            <span className="truncate">{session.attackerHandle}</span>
          </span>
        }
        meta={`${svc?.name} / persona ${svc?.persona.split("—")[0]}`}
        right={
          <button
            onClick={() => promote(session.id)}
            className="border border-ink px-2 py-[3px] text-[10.5px] font-medium uppercase tracking-[0.06em] text-ink transition-colors hover:bg-ink hover:text-paper"
          >
            Escalate
          </button>
        }
      />

      {/* metadata ledger strip */}
      <div className="grid grid-cols-2 gap-y-2 border-b border-rule px-4 py-3 sm:grid-cols-4">
        {[
          ["Egress", session.network.ip, `${session.network.asn} / ${session.network.geo.city}`],
          ["Dwell", `${Math.floor(session.telemetry.dwellTimeSec / 60)}m ${session.telemetry.dwellTimeSec % 60}s`, `${session.telemetry.reconnects} reconnects`],
          ["Cadence", `${session.telemetry.keyboardCadenceMs}ms`, `${(session.telemetry.typoRate * 100).toFixed(1)}% typo`],
          ["Locale", session.fingerprint.localeFingerprint, session.fingerprint.anonymizer],
        ].map(([label, value, sub], i) => (
          <div key={label} className="min-w-0">
            <p className="text-[10.5px] text-dim">{label}</p>
            <p className="tnum mt-0.5 truncate text-[11.5px] text-ink">{value}</p>
            <p className="truncate text-[10px] text-dim">{sub}</p>
          </div>
        ))}
      </div>

      {/* transcript body — a document, ruled rows, hairline marginalia */}
      <div ref={scroller} className="scroll-thin flex-1 overflow-y-auto">
        <div className="flex items-center gap-2 px-4 py-2">
          <span className="text-[10.5px] text-dim">
            Opened {clock(session.startedAt)} IST · hash-chained
          </span>
        </div>
        {session.messages.map((m) => (
          <MessageRow key={m.id} message={m} />
        ))}
        {session.status === "live" ? (
          <div className="flex items-center gap-2 px-3.5 py-2">
            <Dot tone="accent" pulse />
            <span className="tnum text-[10.5px] text-dim">
              MIRAGE composing in-character reply
              <span className="ml-0.5 inline-block h-2.5 w-[5px] animate-pulse bg-accent align-middle" />
            </span>
          </div>
        ) : null}
      </div>

      {/* composer */}
      <div className="border-t border-rule">
        <div className="flex items-stretch border-b border-rule px-2 pt-1.5">
          <button
            onClick={() => setAsAttacker(false)}
            className={cn(
              "flex-1 px-3 py-1.5 text-[11px] font-medium transition-colors",
              !asAttacker ? "text-ink" : "text-dim hover:text-muted",
            )}
          >
            Analyst note
          </button>
          <button
            onClick={() => setAsAttacker(true)}
            className={cn(
              "flex-1 px-3 py-1.5 text-[11px] font-medium transition-colors",
              asAttacker ? "text-accent" : "text-dim hover:text-muted",
            )}
          >
            Inject attacker turn
          </button>
        </div>
        <div className="flex items-end gap-2 p-2.5">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            rows={2}
            placeholder={
              asAttacker
                ? "Type the adversary's next message — it is scored for detections and MIRAGE replies in character."
                : "Leave a direction or context note for the deception agent."
            }
            className="scroll-thin min-h-[42px] flex-1 resize-none border-b border-ink bg-transparent px-0 py-1 text-[11.5px] leading-relaxed text-ink placeholder:text-dim/80 focus:outline-none"
          />
          <button
            onClick={submit}
            className="grid size-8 shrink-0 place-items-center border border-ink text-ink transition-colors hover:bg-ink hover:text-paper"
            aria-label="Send"
          >
            <Send className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function MessageRow({ message }: { message: ChatMessage }) {
  const isAttacker = message.role === "attacker";
  const isAnalyst = message.role === "analyst";
  const who = isAttacker ? "ATK" : isAnalyst ? "ANL" : "HNY";

  return (
    <div className="tick-in grid grid-cols-[50px_minmax(0,1fr)] gap-x-3 px-4 py-2.5">
      <div className="flex flex-col gap-0.5 pt-px">
        <span
          className={cn(
            "tnum text-[10px] font-medium",
            isAttacker ? "text-crit" : isAnalyst ? "text-info" : "text-ok",
          )}
        >
          {who}
        </span>
        <span className="tnum text-[10px] text-dim">{clock(message.ts)}</span>
      </div>
      <div className="min-w-0">
        <p
          className={cn(
            "text-[12px] leading-relaxed",
            isAttacker ? "text-ink" : isAnalyst ? "italic text-muted" : "text-ink",
          )}
        >
          {isAnalyst ? <span className="not-italic eyebrow mr-1.5">note</span> : null}
          {message.content}
        </p>
        {message.detections?.length ? (
          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
            {message.detections.map((d) => (
              <span
                key={d.id}
                className="flex items-baseline gap-1 text-[10px] text-dim"
              >
                <span className={cn("font-medium", TONE_CLASS[CAT_TONE[d.category]])}>
                  +
                </span>
                {d.label}
                {d.mitre ? <span className="tnum text-[10px] text-info">{d.mitre}</span> : null}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Analysis({ session }: { session: Session }) {
  const suspects = useHoneypot((s) => s.suspects);
  const profile = suspects.find((p) => p.id === session.linkedProfileId);
  const cadence = useMemo(
    () => Array.from({ length: 26 }, (_, i) => 40 + Math.sin(i / 2 + session.telemetry.keyboardCadenceMs / 100) * 18 + (i % 3) * 4),
    [session.telemetry.keyboardCadenceMs],
  );

  return (
    <div className="min-w-0 pb-4">
      <Head title="Attribution" meta="inference in progress" />

      <div className="flex items-end gap-8 px-5 py-3">
        <div>
          <p className="text-[10.5px] text-dim">Match</p>
          <p className="display mt-1 text-[26px]">{session.matchConfidence}</p>
        </div>
        <div>
          <p className="text-[10.5px] text-dim">Severity</p>
          <p className={cn("mt-1 text-[13px] font-medium", TONE_CLASS[SEV_TONE[session.severity]])}>
            {session.severity}
          </p>
        </div>
        <div>
          <p className="text-[10.5px] text-dim">Intel gain</p>
          <p className="tnum mt-1 text-[13px] text-ink">+{session.intelGain}</p>
        </div>
      </div>

      <div className="px-5 pb-1">
        <Def k="Intent" v={INTENT_LABEL[session.intent]} mono={false} />
        <Def k="Skill" v={titleCase(session.skill)} mono={false} />
        <Def k="Tool hash" v={session.fingerprint.toolHash} />
        <Def k="Anonymiser" v={session.fingerprint.anonymizer} mono={false} />
        <Def
          k="Dossier"
          v={profile ? profile.callsign : "unattributed"}
          mono={false}
        />
      </div>

      <div className="px-5 py-2">
        <div className="flex items-center justify-between">
          <p className="text-[10.5px] text-dim">Keystroke cadence</p>
          <span className="tnum text-[10.5px] text-dim">{session.telemetry.keyboardCadenceMs}ms</span>
        </div>
        <svg viewBox="0 0 100 20" preserveAspectRatio="none" className="mt-1 h-5 w-full">
          <path
            d={cadence.map((d, i) => `${i === 0 ? "M" : "L"}${(i / (cadence.length - 1)) * 100},${20 - (d / 80) * 18}`).join(" ")}
            fill="none"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
            className="stroke-ink"
          />
        </svg>
        <div className="mt-2 grid grid-cols-3">
          {[
            ["Cmds", session.telemetry.commandCount],
            ["Det.", session.detections.length],
            ["Gain", `+${session.intelGain}`],
          ].map(([l, v]) => (
            <div key={l as string}>
              <p className="tnum text-[11.5px] text-ink">{v}</p>
              <p className="text-[10px] text-dim">{l}</p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between px-5 pb-1 pt-2">
          <span className="text-[10.5px] text-dim">Detections</span>
          <span className="tnum text-[10px] text-dim">{session.detections.length}</span>
        </div>
        <div className="scroll-thin max-h-[240px] overflow-y-auto px-5 pb-2">
          {session.detections.map((d) => (
            <div key={d.id} className="flex items-baseline gap-2 py-1">
              <Dot tone={CAT_TONE[d.category]} />
              <p className="min-w-0 flex-1 text-[11px] leading-snug text-ink">{d.label}</p>
              <span className="tnum shrink-0 text-[10.5px] text-dim">{d.confidence}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="px-5 py-2">
        <p className="mb-1.5 text-[10.5px] text-dim">Fingerprint</p>
        <Chips values={session.fingerprint.tooling} />
        <Chips values={session.fingerprint.ttps} tone="info" className="mt-1" />
        <Chips values={session.fingerprint.c2Indicators} tone="high" className="mt-1" />
        {session.fingerprint.wallets.length ? (
          <Chips values={session.fingerprint.wallets} tone="accent" className="mt-1" />
        ) : null}
      </div>

      <div className="px-5 pb-4 pt-2">
        <p className="mb-1 text-[10.5px] text-dim">Summary</p>
        <p className="text-[11px] leading-relaxed text-muted">{session.summary}</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {session.engagedAgents.map((a) => (
            <Tag key={a} tone="info">{a}</Tag>
          ))}
        </div>
      </div>
    </div>
  );
}
