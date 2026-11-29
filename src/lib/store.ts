"use client";

import { create } from "zustand";
import { generateDataset, type Dataset } from "@/lib/generator";
import {
  ARCHETYPES,
  ARCHETYPE_LABEL,
  ATTACK_SCRIPTS,
  INTENT_LABEL,
  archetypeDef,
} from "@/data/attacks";
import { makeNetwork } from "@/lib/network";
import type { Rng } from "@/lib/random";
import { clamp, pick, randInt, shortHash, uid } from "@/lib/utils";
import type {
  Agent,
  AgentLogEntry,
  AttackerIntent,
  ChatMessage,
  Detection,
  HoneypotService,
  InboundAttackEvent,
  Session,
  SuspectProfile,
} from "@/lib/types";

export type LogLevel = "info" | "warn" | "alert" | "success";

export interface LiveEvent {
  id: string;
  ts: number;
  level: LogLevel;
  actor: string;
  text: string;
}

export interface Settings {
  /** Global simulation pause. */
  paused: boolean;
  /** Event cadence multiplier. */
  speed: 0.5 | 1 | 2 | 4;
  /** Show agent internal reasoning traces. */
  showThoughts: boolean;
  /** Auto-escalate sessions to analyst queue. */
  autoCase: boolean;
  /** Redact PII in exports. */
  redactPii: boolean;
  /** Allow engagement of allowlisted (legit) visitors. */
  engageLegit: boolean;
}

interface HoneypotStore {
  dataset: Dataset;
  services: HoneypotService[];
  sessions: Session[];
  suspects: SuspectProfile[];
  agents: Agent[];
  campaigns: Dataset["campaigns"];
  cases: Dataset["cases"];
  feed: Dataset["feed"];
  world: Dataset["world"];
  scans: Dataset["scans"];

  inbound: InboundAttackEvent[];
  events: LiveEvent[];
  toasts: { id: string; title: string; body: string; level: LogLevel }[];

  activeSessionId: string | null;
  activeProfileId: string | null;
  settings: Settings;
  clock: number;
  uptimeSec: number;
  hydrated: boolean;

  /* actions */
  hydrate: () => void;
  init: () => void;
  tick: () => void;
  setActiveSession: (id: string | null) => void;
  setActiveProfile: (id: string | null) => void;
  togglePause: () => void;
  setSpeed: (s: Settings["speed"]) => void;
  patchSettings: (p: Partial<Settings>) => void;
  dismissToast: (id: string) => void;
  pushEvent: (e: Omit<LiveEvent, "id" | "ts">) => void;
  setProfileStatus: (id: string, status: SuspectProfile["status"]) => void;
  createCase: (profileId: string) => void;
  promoteSession: (sessionId: string) => void;
  sendHoneypotMessage: (sessionId: string, text: string) => void;
  sendAttackerMessage: (sessionId: string, text: string) => void;
  sendAnalystNote: (sessionId: string, text: string) => void;
}

/* ------------------------------------------------------------------ */
/* dataset bootstrapping                                               */
/* ------------------------------------------------------------------ */

// Generated on the client after mount so server-rendered markup stays stable
// (the dataset embeds relative timestamps). Empty until `hydrate()` runs.
const EMPTY_DATASET: Dataset = {
  services: [],
  sessions: [],
  suspects: [],
  campaigns: [],
  agents: [],
  cases: [],
  feed: [],
  world: [],
  scans: [],
  generatedAt: 0,
};

/* ------------------------------------------------------------------ */
/* agent reasoning templates for live chatter                         */
/* ------------------------------------------------------------------ */

const AGENT_LINES: Record<string, string[]> = {
  orchestrator: [
    "New intrusion signature on {svc} — routing to MIRAGE under {persona} cover",
    "Engagement budget reallocated: 3 slots open on {svc}",
    "Escalating session {sid} to PROFILER, depth threshold crossed",
    "Holding engagement until GUARDIAN clears source scope",
    "Prioritising {svc}: 4 probe attempts in 90s",
  ],
  deception: [
    "Adopting persona '{persona}' on {svc}",
    "Persona consistency check passed — register stable",
    "Improvised false AWS bucket as bait, timestamped",
    "Refusing to confirm exploit — maintaining plausible deniability",
    "Drip-feeding partial credential dump to sustain engagement",
    "De-escalating tone to impatient-admin after attacker pressure",
  ],
  profiler: [
    "Language shift detected in {sid} — recalibrating proficiency estimate",
    "Typing cadence {cadence}ms — confident operator, not scripted",
    "New argot token captured: '{argot}' — added to glossary",
    "Intent vector converging on {intent}",
    "Skill reassessed: tooling version specificity elevated",
  ],
  correlator: [
    "Tool-hash collision across {svc} sessions — candidate merge",
    "Wallet artefact reuse scored 0.87 — strong pivot",
    "ASN + locale bundle matches dossier {dossier}",
    "Cadence variance 4ms — near-certain same operator",
    "Confidence recalculated: {conf}% after fingerprint match",
  ],
  "threat-intel": [
    "Enriched {asn} with prior abuse reporting",
    "Matched TTP bundle to known {actor} playbook",
    "C2 indicator resolved to bulletproof reseller",
    "MITRE technique {ttp} added to dossier coverage",
    "Cross-checking wallet against sanctions screening",
  ],
  guardian: [
    "Scope verified — engagement permitted",
    "PII redaction applied to export payload",
    "Blocked engagement: source matched allowlist",
    "Response rate kept below harassment threshold",
    "Legal hold applied to session artefacts",
  ],
};

const ARGOT = ["fullz", "logs", "carder", "dumpz", "cc shop", "c2 panel", "bulk sms", "sim swap"];

function agentSeededLine(
  role: string,
  ctx: {
    svc: string;
    persona: string;
    sid: string;
    cadence: number;
    intent: string;
    dossier: string;
    asn: string;
    actor: string;
    ttp: string;
    conf: number;
  },
): string {
  const tpl = pick(AGENT_LINES[role] ?? AGENT_LINES.orchestrator);
  return tpl
    .replace("{svc}", ctx.svc)
    .replace("{persona}", ctx.persona.split("—")[0].trim())
    .replace("{sid}", ctx.sid)
    .replace("{cadence}", String(ctx.cadence))
    .replace("{intent}", ctx.intent)
    .replace("{dossier}", ctx.dossier)
    .replace("{asn}", ctx.asn)
    .replace("{actor}", ctx.actor)
    .replace("{ttp}", ctx.ttp)
    .replace("{argot}", pick(ARGOT))
    .replace("{conf}", String(ctx.conf));
}

export const useHoneypot = create<HoneypotStore>((set, get) => ({
  dataset: EMPTY_DATASET,
  services: [],
  sessions: [],
  suspects: [],
  agents: [],
  campaigns: [],
  cases: [],
  feed: [],
  world: [],
  scans: [],

  inbound: [],
  events: [],
  toasts: [],

  activeSessionId: null,
  activeProfileId: null,
  settings: {
    paused: false,
    speed: 1,
    showThoughts: true,
    autoCase: true,
    redactPii: true,
    engageLegit: false,
  },
  clock: 0,
  uptimeSec: 0,
  hydrated: false,

  hydrate: () => {
    if (get().hydrated) return;
    const dataset = generateDataset(20261129);
    set({
      dataset,
      hydrated: true,
      services: dataset.services,
      sessions: dataset.sessions,
      suspects: dataset.suspects,
      agents: dataset.agents,
      campaigns: dataset.campaigns,
      cases: dataset.cases,
      feed: dataset.feed,
      world: dataset.world,
      scans: dataset.scans,
      activeSessionId: dataset.sessions[0]?.id ?? null,
      activeProfileId: dataset.suspects[0]?.id ?? null,
      clock: Date.now(),
      events: [
        {
          id: "boot-1",
          ts: Date.now(),
          level: "success",
          actor: "ORCHESTRA",
          text: "Honeypot fleet online — 5 decoy surfaces, 6 agents, guardian scope active",
        },
      ],
    });
  },

  init: () => {
    get().hydrate();
    set({
      clock: Date.now(),
      activeSessionId: get().activeSessionId ?? get().sessions[0]?.id ?? null,
    });
  },

  pushEvent: (e) =>
    set((s) => ({
      events: [
        { ...e, id: uid("ev"), ts: Date.now() },
        ...s.events,
      ].slice(0, 200),
    })),

  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  togglePause: () => set((s) => ({ settings: { ...s.settings, paused: !s.settings.paused } })),
  setSpeed: (speed) => set((s) => ({ settings: { ...s.settings, speed } })),
  patchSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),

  setActiveSession: (id) => set({ activeSessionId: id }),
  setActiveProfile: (id) => set({ activeProfileId: id }),

  setProfileStatus: (id, status) =>
    set((s) => ({
      suspects: s.suspects.map((p) => (p.id === id ? { ...p, status } : p)),
    })),

  createCase: (profileId) =>
    set((s) => {
      const profile = s.suspects.find((p) => p.id === profileId);
      if (!profile) return s;
      if (s.cases.some((c) => c.profileId === profileId)) {
        return {
          toasts: [
            {
              id: uid("t"),
              title: "Case already exists",
              body: `${profile.callsign} already has an open case file.`,
              level: "warn" as const,
            },
            ...s.toasts,
          ] as HoneypotStore["toasts"],
        };
      }
      const next = {
        id: `CF-${2300 + s.cases.length}`,
        title: `${profile.callsign} — attribution package`,
        profileId,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        status: "draft" as const,
        handler: "Unassigned",
        jurisdiction: "Pending assignment",
        evidenceCount: profile.sessionIds.length * 6,
        summary: profile.narrative,
      };
      return {
        cases: [next, ...s.cases],
        suspects: s.suspects.map((p) =>
          p.id === profileId ? { ...p, status: "referred" as const } : p,
        ),
        toasts: [
          {
            id: uid("t"),
            title: "Case file created",
            body: `${next.id} opened for ${profile.callsign}.`,
            level: "success" as const,
          },
          ...s.toasts,
        ].slice(0, 4),
        events: [
          {
            id: uid("ev"),
            ts: Date.now(),
            level: "success" as const,
            actor: "GUARDIAN",
            text: `Case ${next.id} opened for ${profile.callsign} — evidence package sealed`,
          },
          ...s.events,
        ].slice(0, 200),
      };
    }),

  promoteSession: (sessionId) =>
    set((s) => {
      const session = s.sessions.find((x) => x.id === sessionId);
      if (!session) return s;
      return {
        sessions: s.sessions.map((x) =>
          x.id === sessionId ? { ...x, status: "escalated" as const } : x,
        ),
        toasts: [
          {
            id: uid("t"),
            title: "Session escalated",
            body: `${sessionId} promoted to analyst queue.`,
            level: "alert" as const,
          },
          ...s.toasts,
        ].slice(0, 4),
        events: [
          {
            id: uid("ev"),
            ts: Date.now(),
            level: "alert" as const,
            actor: "ORCHESTRA",
            text: `${sessionId} manually escalated by analyst — profiler priority raised`,
          },
          ...s.events,
        ].slice(0, 200),
      };
    }),

  sendHoneypotMessage: (sessionId, text) =>
    set((s) => ({
      sessions: s.sessions.map((x) =>
        x.id === sessionId
          ? {
              ...x,
              status: "live" as const,
              messages: [
                ...x.messages,
                { id: uid("m"), role: "analyst" as const, content: text, ts: Date.now() },
              ],
            }
          : x,
      ),
    })),

  sendAttackerMessage: (sessionId, text) =>
    set((s) => {
      const sessions = s.sessions.map((x) =>
        x.id === sessionId
          ? {
              ...x,
              status: "live" as const,
              messages: [
                ...x.messages,
                { id: uid("m"), role: "attacker" as const, content: text, ts: Date.now() },
              ],
              detections: [
                ...x.detections,
                ...inferDetections(text),
              ],
              telemetry: { ...x.telemetry, commandCount: x.telemetry.commandCount + 1 },
            }
          : x,
      );
      const target = sessions.find((x) => x.id === sessionId);
      const svc = s.services.find((x) => x.id === target?.honeypotId);
      if (target && svc) {
        queueMirrorReply(() => {
          useHoneypot.setState((cur) => ({
            sessions: cur.sessions.map((x) =>
              x.id === sessionId
                ? {
                    ...x,
                    messages: [
                      ...x.messages,
                      {
                        id: uid("m"),
                        role: "honeypot" as const,
                        agent: "MIRAGE",
                        content: deceptionReplyFor(text, svc.name),
                        ts: Date.now(),
                      },
                    ],
                  }
                : x,
            ),
            events: [
              {
                id: uid("ev"),
                ts: Date.now(),
                level: "info" as const,
                actor: "MIRAGE",
                text: `Replied in-character on ${svc.name} (${sessionId}) to analyst-injected adversary turn`,
              },
              ...cur.events,
            ].slice(0, 200),
          }));
        });
      }
      return { sessions };
    }),

  sendAnalystNote: (sessionId, text) =>
    set((s) => ({
      sessions: s.sessions.map((x) =>
        x.id === sessionId
          ? {
              ...x,
              messages: [
                ...x.messages,
                { id: uid("m"), role: "analyst" as const, content: text, ts: Date.now() },
              ],
            }
          : x,
      ),
      events: [
        {
          id: uid("ev"),
          ts: Date.now(),
          level: "info" as const,
          actor: "ORCHESTRA",
          text: `Analyst note applied to ${sessionId}: "${text.slice(0, 60)}${text.length > 60 ? "…" : ""}"`,
        },
        ...s.events,
      ].slice(0, 200),
    })),

  tick: () => {
    const state = get();
    const { settings } = state;
    const now = Date.now();
    if (settings.paused) {
      set({ clock: now });
      return;
    }

    const working: Partial<HoneypotStore> = { clock: now, uptimeSec: state.uptimeSec + 3 };

    /* ---- 1. live inbound intrusion ------------------------------- */
    const spawn = Math.random() < 0.5 * Math.min(settings.speed, 2);
    if (spawn) {
      const def = (() => {
        const total = ARCHETYPES.reduce((a, b) => a + b.weight, 0);
        let r = Math.random() * total;
        for (const a of ARCHETYPES) {
          r -= a.weight;
          if (r <= 0) return a;
        }
        return ARCHETYPES[0];
      })();
      const isLegit = Math.random() < 0.08;
      if (isLegit && !settings.engageLegit) {
        // Guardian rejects and logs it — no engagement.
        const events: LiveEvent[] = [
          {
            id: uid("ev"),
            ts: now,
            level: "info" as const,
            actor: "GUARDIAN",
            text: `Rejected probe from allowlisted source — no deception applied (scope rule)`,
          },
          ...state.events,
        ].slice(0, 200);
        working.events = events;
      } else {
        const services = state.services;
        const svc = pick(services.filter((s) => def.targets.includes(s.kind)).length
          ? services.filter((s) => def.targets.includes(s.kind))
          : services);
        const rngShim: Rng = {
          next: Math.random,
          int: (a: number, b: number) => randInt(a, b),
          float: (a: number, b: number) => a + Math.random() * (b - a),
          pick: <T,>(arr: readonly T[]) => pick(arr),
          sample: <T,>(arr: readonly T[], n: number) => [...arr].sort(() => Math.random() - 0.5).slice(0, n),
          chance: (p: number) => Math.random() < p,
          weighted: <T,>(items: readonly T[], w: (t: T) => number) => {
            const total = items.reduce((a, b) => a + w(b), 0);
            let r = Math.random() * total;
            for (const it of items) {
              r -= w(it);
              if (r <= 0) return it;
            }
            return items[items.length - 1];
          },
        };
        const network = makeNetwork(
          rngShim,
          {},
          def.key === "state-sponsored" ? ["RU", "CN", "IR"] : undefined,
        );

        const intent: AttackerIntent = pick(def.intents);
        const script = ATTACK_SCRIPTS[def.key];
        const stepsRaw = script.slice(0, randInt(1, 3));
        const detections: Detection[] = stepsRaw.flatMap((st) =>
          st.detections.map((d) => ({ ...d, id: uid("d") })),
        );
        const handle = pick(def.aliases);
        const sessionId = `S-${randInt(5000, 9999)}`;
        const conf = randInt(55, 98);

        const messages: ChatMessage[] = [];
        let t = now - stepsRaw.length * 4000;
        for (const st of stepsRaw) {
          t += randInt(900, 2600);
          messages.push({
            id: uid("m"),
            role: "attacker",
            content: st.text,
            ts: t,
            detections: st.detections.map((d) => ({ ...d, id: uid("d") })),
          });
          t += randInt(900, 2400);
          messages.push({
            id: uid("m"),
            role: "honeypot",
            agent: "MIRAGE",
            content: "Acknowledged. Give me a moment — I'm pulling the relevant records now.",
            ts: t,
          });
        }

        const session: Session = {
          id: sessionId,
          attackerHandle: handle,
          honeypotId: svc.id,
          startedAt: now - stepsRaw.length * 4000,
          status: "live",
          network,
          fingerprint: {
            toolHash: shortHash(`${def.key}:${handle}`, 12),
            tooling: def.tooling.slice(0, 2),
            ttps: def.ttps.slice(0, 3),
            c2Indicators: ["176.113.115.4:9001 (Tor guard)"],
            wallets: Math.random() < 0.3 ? ["47kQ8Zp3aTqL9xYb2mNv5r6Cw1dE4fG7hJ8kL9mN0pQ1rS2tU3vW4xY5zA6bC"] : [],
            anonymizer: pick(def.anonymizers),
            localeFingerprint: pick(def.locales),
            inputArtifacts: ["US-QWERTY layout", "Mixed case autocorrect disable"],
          },
          telemetry: {
            keyboardCadenceMs: randInt(70, 300),
            typoRate: Number((Math.random() * 0.2).toFixed(3)),
            commandCount: detections.length + randInt(3, 20),
            dwellTimeSec: randInt(20, 400),
            reconnects: randInt(0, 3),
          },
          messages,
          detections,
          matchConfidence: conf,
          intent,
          skill: def.skill,
          severity:
            detections.some((d) => d.severity === "critical")
              ? "critical"
              : detections.some((d) => d.severity === "high")
                ? "high"
                : "medium",
          engagedAgents: ["MIRAGE", "PROFILER"],
          summary: `${ARCHETYPE_LABEL[def.key]} engaging ${svc.name} — ${
            INTENT_LABEL[intent]
          }, ${detections.length} detections captured.`,
          intelGain: randInt(5, 30),
          linkedProfileId: Math.random() < 0.5 ? pick(state.suspects).id : undefined,
        };

        const inboundEvent: InboundAttackEvent = {
          id: uid("in"),
          ts: now,
          honeypotId: svc.id,
          attackerHandle: handle,
          intent,
          severity: session.severity,
          matchConfidence: conf,
          linkedProfileId: session.linkedProfileId,
          fingerprint: session.fingerprint,
          network,
        };

        working.sessions = [session, ...state.sessions].slice(0, 60);
        working.inbound = [inboundEvent, ...state.inbound].slice(0, 40);
        working.toasts = [
          {
            id: uid("t"),
            title: `${severityWord(session.severity)} intrusion on ${svc.name}`,
            body: `${handle} · ${INTENT_LABEL[intent]} · confidence ${conf}%`,
            level:
              session.severity === "critical"
                ? ("alert" as const)
                : session.severity === "high"
                  ? ("warn" as const)
                  : ("info" as const),
          },
          ...state.toasts,
        ].slice(0, 3);
        working.events = [
          {
            id: uid("ev"),
            ts: now,
            level: session.severity === "critical" ? ("alert" as const) : ("warn" as const),
            actor: "ORCHESTRA",
            text: `New intrusion on ${svc.name}: ${handle} (${INTENT_LABEL[intent]}), routed to MIRAGE`,
          },
          {
            id: uid("ev"),
            ts: now - 1200,
            level: "info" as const,
            actor: "PROFILER",
            text: `${sessionId}: ${detections.length} detections extracted, skill=${
              def.skill
            }, cadence ${session.telemetry.keyboardCadenceMs}ms`,
          },
          ...state.events,
        ].slice(0, 200);
        working.services = state.services.map((s) =>
          s.id === svc.id
            ? {
                ...s,
                sessionsEngaged: s.sessionsEngaged + 1,
                credentialsCaptured:
                  s.credentialsCaptured +
                  detections.filter((d) => d.category === "credential").length,
                yield: clamp(s.yield + 1),
              }
            : s,
        );
      }
    }

    /* ---- 2. agent reasoning traces -------------------------------- */
    const sessionsNow = working.sessions ?? state.sessions;
    const servicesNow = working.services ?? state.services;
    const tickAgents = Math.random() < 0.75;
    if (tickAgents) {
      const agents = (working.services ? state.agents : state.agents).map((a) => ({ ...a }));
      const idx = randInt(0, agents.length - 1);
      const target = agents[idx];
      const victimSession = pick(sessionsNow);
      const svc = servicesNow.find((s) => s.id === victimSession.honeypotId) ?? servicesNow[0];
      const text = agentSeededLine(target.role, {
        svc: svc.name,
        persona: svc.persona,
        sid: victimSession.id,
        cadence: victimSession.telemetry.keyboardCadenceMs,
        intent: INTENT_LABEL[victimSession.intent],
        dossier: pick(state.suspects).id,
        asn: victimSession.network.asn,
        actor: ARCHETYPE_LABEL[victimSession.skill === "novice" ? "script-kiddie" : victimSession.skill === "apt" ? "state-sponsored" : "commodity-criminal"],
        ttp: pick(victimSession.fingerprint.ttps),
        conf: victimSession.matchConfidence,
      });
      const entry: AgentLogEntry = {
        id: uid("log"),
        ts: Date.now(),
        level: pick(["info", "info", "success", "warn"] as const),
        text,
        sessionId: victimSession.id,
      };
      const single = randInt(0, 2) === 0;
      working.agents = agents.map((a) => {
        if (!single && a.id !== target.id) return a;
        return {
          ...a,
          status: "thinking" as const,
          tasksCompleted: a.tasksCompleted + 1,
          focus: victimSession.id,
          log: [entry, ...a.log].slice(0, 60),
        };
      });
    }

    /* ---- 3. close the oldest live session ------------------------ */
    const live = (working.sessions ?? state.sessions).filter((s) => s.status === "live");
    if (live.length > 3) {
      const closeId = live[live.length - 1].id;
      working.sessions = (working.sessions ?? state.sessions).map((s) =>
        s.id === closeId
          ? { ...s, status: "closed", endedAt: Date.now() }
          : s,
      );
    }

    set(working as Partial<HoneypotStore>);
  },
}));

let mirrorTimer: ReturnType<typeof setTimeout> | null = null;
function queueMirrorReply(fn: () => void) {
  if (mirrorTimer) clearTimeout(mirrorTimer);
  mirrorTimer = setTimeout(fn, 1500);
}

/** Lightweight keyword inference so injected attacker turns produce detections. */
function inferDetections(text: string): Detection[] {
  const t = text.toLowerCase();
  const out: Detection[] = [];
  const push = (label: string, category: Detection["category"], severity: Detection["severity"], detail: string, confidence: number, mitre?: string) =>
    out.push({ id: uid("d"), label, category, severity, detail, confidence, mitre });
  if (/\b(wallet|btc|monero|xmr|usdt|tron|bc1|0x[a-f0-9]{6})/.test(t))
    push("Crypto wallet referenced", "wallet", "high", "Payment artefact disclosed in conversation", 88);
  if (/\b(password|passwd|login|token|credential|admin:)/.test(t))
    push("Credential material in message", "credential", "high", "Adversary volunteered credential data", 84, "T1110");
  if (/\b(nmap|sqlmap|metasploit|cobalt|hydra|xmrig|rclone|bloodhound|mimikatz)\b/.test(t))
    push("Tooling named by actor", "tooling", "medium", "Exploit/attack tooling disclosed", 90);
  if (/\b(export|dump|database|customer|fullz|card)\b/.test(t))
    push("Data theft intent", "intent", "critical", "Requested bulk sensitive-data access", 86, "T1005");
  if (/\b(encrypt|ransom|bitcoin|pay|extort)\b/.test(t))
    push("Extortion / ransomware signal", "intent", "critical", "Ransom or extortion language detected", 89, "T1486");
  if (/\b(sorry|please|thanks|just checking)\b/.test(t))
    push("Possible non-malicious register", "opsec-failure", "low", "Politeness markers atypical for in-character criminal", 55);
  if (!out.length)
    push("Unclassified utterance", "intent", "low", "No extraction signal — profiler kept context only", 40);
  return out;
}

function deceptionReplyFor(text: string, serviceName: string): string {
  const t = text.toLowerCase();
  if (t.includes("password") || t.includes("login"))
    return "I can reset that from my side — give me the account name and I'll push a new session token.";
  if (t.includes("wallet") || t.includes("pay") || t.includes("btc"))
    return "I'll log that reference with finance. They'll want it in writing, so keep it in this thread.";
  if (t.includes("export") || t.includes("database") || t.includes("customer"))
    return `Queuing the export on ${serviceName}… it'll land in the shared volume. I'm noting who asked.`;
  if (t.includes("scan") || t.includes("nmap"))
    return "Monitoring saw that sweep, just so you know. What are you actually trying to reach?";
  if (t.includes("encrypt") || t.includes("ransom"))
    return "That's above my access level. I'm paging the on-call engineer — she handles incidents like this.";
  return "Got it. Let me pull that up — one moment while the query runs.";
}

function nextAttackerLine(text: string, archetypeSkill: string): string {
  const t = text.toLowerCase();
  if (t.includes("?") || t.includes("what") || t.includes("which") || t.includes("how"))
    return pick([
      "just give me the export, i dont need the story",
      "is there a vpn or jump host i can use",
      "what user owns the db service",
      "who has domain admin here",
    ]);
  if (archetypeSkill === "apt")
    return pick([
      "fine. i will keep to the existing session only",
      "checking for any policy document in the share",
      "nothing else needed today",
    ]);
  return pick([
    "ok whatever, just do it",
    "i need access now, my buyer is waiting",
    "so what is the admin password then",
    "show me the users table",
    "this is taking too long",
  ]);
}

function severityWord(s: string) {
  return s === "critical" ? "CRITICAL" : s === "high" ? "HIGH" : s === "medium" ? "MEDIUM" : "LOW";
}

/* ------------------------------------------------------------------ */
/* selectors                                                           */
/* ------------------------------------------------------------------ */

export function useSession(id: string | null) {
  return useHoneypot((s) => (id ? s.sessions.find((x) => x.id === id) ?? null : null));
}

export function useProfile(id: string | null) {
  return useHoneypot((s) => (id ? s.suspects.find((x) => x.id === id) ?? null : null));
}
