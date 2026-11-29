"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  Braces,
  Clock,
  Fingerprint,
  Globe2,
  Keyboard,
  Network,
  Send,
  Shield,
  Sparkles,
  Terminal,
  User,
} from "lucide-react";
import { useHoneypot } from "@/lib/store";
import type { ChatMessage, Detection, Session } from "@/lib/types";
import { ARCHETYPE_LABEL, INTENT_LABEL } from "@/data/attacks";
import {
  Badge,
  Empty,
  KV,
  Meter,
  Panel,
  PanelHeader,
  Radial,
  Sparkline,
} from "@/components/ui/primitives";
import { cn, clock, severityColor, timeAgo, titleCase } from "@/lib/utils";

const CATEGORY_TONE: Record<Detection["category"], "danger" | "warn" | "accent" | "violet" | "ok" | "neutral"> = {
  credential: "danger",
  tooling: "neutral",
  ttp: "warn",
  c2: "violet",
  wallet: "accent",
  intent: "danger",
  "persona-leak": "warn",
  "opsec-failure": "ok",
};

export function EngagementConsole({ sessions }: { sessions: Session[] }) {
  const [selected, setSelected] = useState<string | null>(sessions[0]?.id ?? null);
  const activeId = selected ?? sessions[0]?.id ?? null;
  const session = sessions.find((s) => s.id === activeId) ?? null;

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[280px_1fr_320px]">
      <Panel className="h-fit">
        <PanelHeader
          title="Engagements"
          subtitle={`${sessions.length} sessions`}
          icon={<Terminal />}
        />
        <div className="scroll-thin max-h-[640px] overflow-y-auto">
          {sessions.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelected(s.id)}
              className={cn(
                "flex w-full items-center gap-2 border-b border-hair/60 px-3 py-2 text-left transition-colors last:border-0",
                activeId === s.id ? "bg-white/[0.045]" : "hover:bg-white/[0.02]",
              )}
            >
              <span className={cn("size-1.5 shrink-0 rounded-full", s.severity === "critical" ? "bg-rose-400" : s.severity === "high" ? "bg-orange-400" : "bg-amber-400")} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <span className="mono text-[9.5px] text-dim">{s.id}</span>
                  {s.status === "live" ? <span className="mono text-[8.5px] text-rose-300">● LIVE</span> : null}
                </div>
                <p className="truncate text-[11.5px] font-medium text-ink">{s.attackerHandle}</p>
                <p className="truncate text-[9.5px] text-dim">{INTENT_LABEL[s.intent]}</p>
              </div>
              <span className="mono shrink-0 text-[10px] text-muted">{s.matchConfidence}%</span>
            </button>
          ))}
        </div>
      </Panel>

      {session ? <Transcript session={session} /> : <Panel><Empty title="No session selected" /></Panel>}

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
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [session.messages.length, session.id]);

  const submit = () => {
    const text = draft.trim();
    if (!text) return;
    if (asAttacker) sendAttacker(session.id, text);
    else sendNote(session.id, text);
    setDraft("");
  };

  return (
    <Panel className="flex min-h-[640px] flex-col">
      <PanelHeader
        title={
          <span className="flex items-center gap-2">
            <span className="mono text-[11px] text-dim">{session.id}</span>
            {session.attackerHandle}
            <Badge tone={session.status === "live" ? "danger" : session.status === "escalated" ? "warn" : "dim"} dot={session.status === "live"}>
              {session.status}
            </Badge>
          </span>
        }
        subtitle={`${svc?.name} · persona: ${svc?.persona.split("—")[0]}`}
        icon={<Sparkles />}
        right={
          <button
            onClick={() => promote(session.id)}
            className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[10.5px] font-medium text-amber-200 transition-colors hover:bg-amber-500/20"
          >
            <AlertTriangle className="size-3" />
            Escalate
          </button>
        }
      />

      {/* session meta strip */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 border-b border-hair bg-black/20 px-4 py-2 sm:grid-cols-4">
        <Meta icon={<Network />} label="Egress" value={`${session.network.ip}`} sub={`${session.network.asn} · ${session.network.geo.city}`} />
        <Meta icon={<Clock />} label="Dwell" value={`${Math.floor(session.telemetry.dwellTimeSec / 60)}m ${session.telemetry.dwellTimeSec % 60}s`} sub={`${session.telemetry.reconnects} reconnects`} />
        <Meta icon={<Keyboard />} label="Cadence" value={`${session.telemetry.keyboardCadenceMs}ms`} sub={`${(session.telemetry.typoRate * 100).toFixed(1)}% typo rate`} />
        <Meta icon={<Globe2 />} label="Locale" value={session.fingerprint.localeFingerprint} sub={session.fingerprint.anonymizer === "none" ? "no anonymiser" : session.fingerprint.anonymizer} />
      </div>

      <div ref={scroller} className="scroll-thin flex-1 space-y-3 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-md rounded-lg border border-hair bg-black/30 px-3 py-2 text-center">
          <p className="mono text-[9.5px] text-dim">
            DECOY SESSION OPENED · {clock(session.startedAt)} · all traffic logged and hash-chained
          </p>
        </div>
        {session.messages.map((m) => (
          <MessageBubble key={m.id} message={m} />
        ))}
        {session.status === "live" ? (
          <div className="flex items-center gap-2 pl-1">
            <span className="relative grid size-5 place-items-center rounded-full border border-accent/30 bg-accent/10 text-accent">
              <Bot className="size-2.5" />
              <span className="pulse-ring absolute inset-0 rounded-full text-accent/60" />
            </span>
            <span className="mono text-[10px] text-dim caret">MIRAGE composing in-character reply</span>
          </div>
        ) : null}
      </div>

      <div className="border-t border-hair p-3">
        <div className="mb-1.5 flex items-center gap-2">
          <button
            onClick={() => setAsAttacker(false)}
            className={cn(
              "rounded-md px-2 py-1 text-[10px] font-medium transition-colors",
              !asAttacker ? "bg-accent/15 text-accent" : "text-dim hover:text-muted",
            )}
          >
            Analyst note to MIRAGE
          </button>
          <button
            onClick={() => setAsAttacker(true)}
            className={cn(
              "rounded-md px-2 py-1 text-[10px] font-medium transition-colors",
              asAttacker ? "bg-rose-500/15 text-rose-300" : "text-dim hover:text-muted",
            )}
          >
            Inject attacker turn
          </button>
          <span className="mono ml-auto text-[9px] text-dim">analyst console</span>
        </div>
        <div className="flex items-end gap-2">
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
                ? "Write the next adversary utterance — it will be scored for detections and MIRAGE will reply…"
                : "Leave a direction or context note for the deception agent…"
            }
            className="scroll-thin min-h-[44px] flex-1 resize-none rounded-lg border border-hair bg-black/40 px-3 py-2 text-[12px] text-ink placeholder:text-dim/70 focus:border-accent/40 focus:outline-none"
          />
          <button
            onClick={submit}
            className="grid size-10 shrink-0 place-items-center rounded-lg border border-accent/30 bg-accent/10 text-accent transition-colors hover:bg-accent/20"
            aria-label="Send"
          >
            <Send className="size-4" />
          </button>
        </div>
      </div>
    </Panel>
  );
}

function Meta({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub: string }) {
  return (
    <div className="flex items-start gap-1.5">
      <span className="mt-0.5 text-dim [&_svg]:size-3">{icon}</span>
      <div className="min-w-0">
        <p className="label text-[8px]">{label}</p>
        <p className="mono truncate text-[11px] text-ink">{value}</p>
        <p className="truncate text-[9px] text-dim">{sub}</p>
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isAttacker = message.role === "attacker";
  const isAnalyst = message.role === "analyst";
  return (
    <div className={cn("fade-up flex gap-2.5", isAttacker ? "flex-row" : "flex-row-reverse")}>
      <div
        className={cn(
          "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border text-[9px]",
          isAttacker
            ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
            : isAnalyst
              ? "border-violet-500/30 bg-violet-500/10 text-violet-300"
              : "border-accent/30 bg-accent/10 text-accent",
        )}
      >
        {isAttacker ? <User className="size-3" /> : isAnalyst ? <Shield className="size-3" /> : <Bot className="size-3" />}
      </div>
      <div className={cn("max-w-[78%] min-w-0", isAttacker ? "items-start" : "items-end")}>
        <div className="mb-0.5 flex items-center gap-1.5">
          <span className="mono text-[9px] uppercase tracking-wide text-dim">
            {isAttacker ? "attacker" : isAnalyst ? "analyst override" : message.agent ?? "honeypot"}
          </span>
          <span className="mono text-[9px] text-dim/60">{clock(message.ts)}</span>
        </div>
        <div
          className={cn(
            "rounded-xl px-3 py-2 text-[12px] leading-relaxed",
            isAttacker ? "bubble-attacker text-rose-50/90" : "bubble-honeypot text-cyan-50/90",
          )}
        >
          {message.content}
        </div>
        {message.detections?.length ? (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {message.detections.map((d) => (
              <Badge key={d.id} tone={CATEGORY_TONE[d.category]} className="text-[9px]">
                {d.label}
              </Badge>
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
  const telemetry = useMemo(
    () => Array.from({ length: 22 }, (_, i) => 40 + Math.sin(i / 2 + session.telemetry.keyboardCadenceMs / 100) * 20 + (i % 4) * 6),
    [session.telemetry.keyboardCadenceMs],
  );

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHeader title="Live attribution" subtitle="Profiler + correlator inference" icon={<Fingerprint />} />
        <div className="flex items-center gap-3 p-3.5">
          <Radial value={session.matchConfidence} size={70} label={`${session.matchConfidence}%`} sublabel="match" tone={session.matchConfidence > 75 ? "#34d399" : "#fbbf24"} />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap gap-1">
              <Badge tone="danger">{INTENT_LABEL[session.intent]}</Badge>
              <Badge tone="violet">{titleCase(session.skill)}</Badge>
            </div>
            <p className="text-[10.5px] leading-snug text-dim">
              {profile ? (
                <>Linked to dossier <span className="text-ink">{profile.callsign}</span> ({profile.id})</>
              ) : (
                "No confirmed dossier link — operator remains unattributed"
              )}
            </p>
            <div className="flex items-center gap-1.5">
              <span className="label text-[8px]">Severity</span>
              <span className={cn("rounded border px-1.5 py-0.5 text-[9px] uppercase", severityColor(session.severity))}>
                {session.severity}
              </span>
            </div>
          </div>
        </div>
        <div className="border-t border-hair px-3.5 py-2">
          <p className="label mb-1">Keystroke cadence</p>
          <Sparkline data={telemetry} height={30} stroke="#22d3ee" />
          <div className="mt-1.5 grid grid-cols-3 gap-2 text-center">
            <div><p className="mono text-[11px] text-ink">{session.telemetry.commandCount}</p><p className="label text-[7.5px]">commands</p></div>
            <div><p className="mono text-[11px] text-ink">{session.detections.length}</p><p className="label text-[7.5px]">detections</p></div>
            <div><p className="mono text-[11px] text-accent">+{session.intelGain}</p><p className="label text-[7.5px]">intel gain</p></div>
          </div>
        </div>
      </Panel>

      <Panel>
        <PanelHeader
          title="Detections"
          subtitle={`${session.detections.length} artefacts extracted`}
          icon={<Braces />}
        />
        <div className="scroll-thin max-h-[260px] divide-y divide-hair/60 overflow-y-auto">
          {session.detections.map((d) => (
            <div key={d.id} className="px-3 py-2">
              <div className="flex items-start gap-1.5">
                <span className={cn("mt-1 size-1.5 shrink-0 rounded-full", d.severity === "critical" ? "bg-rose-400" : d.severity === "high" ? "bg-orange-400" : d.severity === "medium" ? "bg-amber-400" : "bg-sky-400")} />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium leading-snug text-ink">{d.label}</p>
                  <p className="mt-0.5 text-[9.5px] leading-snug text-dim">{d.detail}</p>
                </div>
                <Badge tone={CATEGORY_TONE[d.category]} className="shrink-0 text-[8.5px]">{d.category}</Badge>
              </div>
              <div className="mt-1 flex items-center gap-2 pl-3">
                {d.mitre ? <span className="mono rounded bg-violet-500/10 px-1 py-0.5 text-[8.5px] text-violet-300">{d.mitre}</span> : null}
                <span className="mono text-[8.5px] text-dim">conf {d.confidence}%</span>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel>
        <PanelHeader title="Fingerprint bundle" subtitle="Reusable pivots for correlation" icon={<Network />} />
        <div className="px-3.5 pb-2">
          <KV k="Tool hash" v={session.fingerprint.toolHash} mono />
          <KV k="Anonymiser" v={session.fingerprint.anonymizer} />
          <KV k="Locale" v={session.fingerprint.localeFingerprint} mono />
          <KV k="Campaign" v={session.linkedProfileId ?? "—"} mono />
          <div className="mt-2 space-y-1.5">
            <Row label="Tooling" values={session.fingerprint.tooling} />
            <Row label="MITRE" values={session.fingerprint.ttps} tone="violet" />
            <Row label="C2" values={session.fingerprint.c2Indicators} tone="danger" mono />
            {session.fingerprint.wallets.length ? <Row label="Wallets" values={session.fingerprint.wallets} tone="accent" mono /> : null}
            <Row label="Input" values={session.fingerprint.inputArtifacts} />
          </div>
        </div>
      </Panel>

      <Panel>
        <PanelHeader title="Engaged agents" subtitle="Autonomous crew on this session" icon={<Bot />} />
        <div className="flex flex-wrap gap-1.5 p-3.5">
          {session.engagedAgents.map((a) => (
            <span key={a} className="mono rounded-md border border-accent/25 bg-accent/[0.07] px-1.5 py-1 text-[9.5px] text-accent">{a}</span>
          ))}
        </div>
        <div className="border-t border-hair px-3.5 py-2">
          <p className="label mb-1">Summary</p>
          <p className="text-[10.5px] leading-relaxed text-muted">{session.summary}</p>
        </div>
      </Panel>
    </div>
  );
}

function Row({ label, values, tone = "neutral", mono }: { label: string; values: string[]; tone?: "neutral" | "violet" | "danger" | "accent"; mono?: boolean }) {
  if (!values.length) return null;
  const tones = {
    neutral: "border-hair bg-white/[0.03] text-muted",
    violet: "border-violet-500/25 bg-violet-500/10 text-violet-300",
    danger: "border-rose-500/25 bg-rose-500/10 text-rose-300",
    accent: "border-accent/25 bg-accent/10 text-accent",
  };
  return (
    <div>
      <p className="label text-[8px]">{label}</p>
      <div className="mt-0.5 flex flex-wrap gap-1">
        {values.map((v, i) => (
          <span key={`${v}-${i}`} className={cn("max-w-full truncate rounded border px-1 py-0.5 text-[9px]", tones[tone], mono && "mono")}>
            {v}
          </span>
        ))}
      </div>
    </div>
  );
}
