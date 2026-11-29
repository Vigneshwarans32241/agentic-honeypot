import {
  ARCHETYPES,
  ARCHETYPE_LABEL,
  ATTACK_SCRIPTS,
  INTENT_LABEL,
  archetypeDef,
} from "@/data/attacks";
import { SENSOR_NODES } from "@/data/geo";
import { makeRng, type Rng } from "@/lib/random";
import {
  makeFingerprint,
  makeNetwork,
  timezoneFor,
} from "@/lib/network";
import { clamp, shortHash, titleCase } from "@/lib/utils";
import type {
  Agent,
  AgentRole,
  AttackerIntent,
  Campaign,
  CaseFile,
  ChatMessage,
  ConfidenceFactor,
  Detection,
  HoneypotKind,
  HoneypotService,
  IntelFeedItem,
  ScanEvent,
  Session,
  Severity,
  SkillLevel,
  SuspectProfile,
  ThreatActorArchetype,
  WorldThreat,
} from "@/lib/types";

export interface Dataset {
  services: HoneypotService[];
  sessions: Session[];
  suspects: SuspectProfile[];
  campaigns: Campaign[];
  agents: Agent[];
  cases: CaseFile[];
  feed: IntelFeedItem[];
  world: WorldThreat[];
  scans: ScanEvent[];
  generatedAt: number;
}

const HOUR = 3600_000;
const DAY = 24 * HOUR;

/* ------------------------------------------------------------------ */
/* Honeypot service fleet                                              */
/* ------------------------------------------------------------------ */

const SERVICE_TEMPLATES: Array<
  Omit<HoneypotService, "id" | "ownerAgentId"> & { kind: HoneypotKind }
> = [
  {
    name: "SSH-Edge-01",
    kind: "ssh",
    banner: "OpenSSH_8.9p1 Ubuntu-3ubuntu0.6",
    hostname: "edge-gw-01.corp-meridian.net",
    port: 22,
    status: "online",
    persona: "Sergey — senior Linux sysadmin, overworked, hostile to strangers",
    personaObjective:
      "Bait brute-force tooling into revealing dictionaries, then drip-feed a believable 'escalated' shell.",
    deceptionScore: 96,
    yield: 74,
    sessionsEngaged: 0,
    credentialsCaptured: 0,
    instrumentedFor: ["T1110", "T1059.004", "T1105", "T1496"],
  },
  {
    name: "WebAdmin-Console",
    kind: "web-admin",
    banner: "CorpPortal v4.2.1 — internal administration",
    hostname: "admin.corp-meridian.net",
    port: 443,
    status: "online",
    persona: "Priya — Tier-2 support engineer, cheerful, slightly careless",
    personaObjective:
      "Elicit credential-stuffing sources and carding interest; hand over fake enterprise exports.",
    deceptionScore: 92,
    yield: 88,
    sessionsEngaged: 0,
    credentialsCaptured: 0,
    instrumentedFor: ["T1078", "T1190", "T1005", "T1567.002"],
  },
  {
    name: "API-Gateway",
    kind: "api-gateway",
    banner: "meridian-api 2.14.0 (kestrel) — partner access",
    hostname: "api.corp-meridian.net",
    port: 8443,
    status: "online",
    persona: "Echo — terse machine-like gateway service with human escalation",
    personaObjective:
      "Profile enumeration patterns and API abuse tradecraft; fingerprint tooling by request cadence.",
    deceptionScore: 89,
    yield: 81,
    sessionsEngaged: 0,
    credentialsCaptured: 0,
    instrumentedFor: ["T1087", "T1592", "T1041", "T1027"],
  },
  {
    name: "Mail-Relay",
    kind: "mail",
    banner: "Microsoft ESMTP MAIL Service ready (decoy)",
    hostname: "mail.corp-meridian.net",
    port: 587,
    status: "degraded",
    persona: "Dana — HR mailbox auto-responder with an over-helpful human follow-up",
    personaObjective:
      "Harvest phishing kits and BEC lures; measure sender infrastructure reuse.",
    deceptionScore: 84,
    yield: 63,
    sessionsEngaged: 0,
    credentialsCaptured: 0,
    instrumentedFor: ["T1566", "T1078", "T1114.002", "T1530"],
  },
  {
    name: "VPN-Concentrator",
    kind: "vpn",
    banner: "GlobalProtect 6.1 (decoy) — corporate access",
    hostname: "vpn.corp-meridian.net",
    port: 4433,
    status: "online",
    persona: "Marcus — network engineer, guards the perimeter, name-drops policy",
    personaObjective:
      "Detect credential replay from stealer logs and inside-trust-path lateral movement.",
    deceptionScore: 94,
    yield: 79,
    sessionsEngaged: 0,
    credentialsCaptured: 0,
    instrumentedFor: ["T1078.002", "T1090.003", "T1133", "T1021.002"],
  },
];

/* ------------------------------------------------------------------ */
/* Agents                                                              */
/* ------------------------------------------------------------------ */

const AGENT_TEMPLATES: Array<
  Omit<Agent, "id" | "log" | "tasksCompleted" | "avgLatencyMs"> & {
    seedLogs: string[];
  }
> = [
  {
    name: "ORCHESTRA",
    role: "orchestrator",
    avatar: "◎",
    description:
      "Mission commander. Allocates decoy personas, sequences engagements and decides when to escalate a session to the profiler.",
    status: "active",
    autonomy: 82,
    accuracy: 98,
    model: "honeypot-orchestrator-v3",
    seedLogs: [
      "Rebalancing persona budget across 5 decoy surfaces",
      "Session S-4412 escalated to profiler (engagement depth > threshold)",
      "Guardian veto honoured on engagement with allowlisted researcher",
    ],
  },
  {
    name: "MIRAGE",
    role: "deception",
    avatar: "◈",
    description:
      "Persona actor. Role-plays believable insiders in real time, improvises within guardrails and never confirms a real exploit.",
    status: "thinking",
    autonomy: 74,
    accuracy: 96,
    model: "honeypot-deception-v4",
    seedLogs: [
      "Persona drift guard: resetting register to 'overworked sysadmin'",
      "Improvised plausible-but-false AWS bucket for bait",
      "Held cover for 42 turns on SSH-Edge-01",
    ],
  },
  {
    name: "PROFILER",
    role: "profiler",
    avatar: "◍",
    description:
      "Behavioural analyst. Extracts traits, language fingerprints, skill level and intent from every utterance.",
    status: "active",
    autonomy: 68,
    accuracy: 94,
    model: "honeypot-profiler-v4",
    seedLogs: [
      "Detected novel argot 'fullz' — flagged as criminal-market vocabulary",
      "Skill reassessed intermediate → advanced (tooling version specificity)",
      "Typing cadence 118ms conflicts with claimed locale pt-BR",
    ],
  },
  {
    name: "NEXUS",
    role: "correlator",
    avatar: "⬡",
    description:
      "Attribution engine. Clusters sessions into persistent human operators using tooling, wallet, cadence and network pivots.",
    status: "active",
    autonomy: 61,
    accuracy: 91,
    model: "honeypot-correlator-v2",
    seedLogs: [
      "Cross-session toolHash collision → merging 3 dossiers",
      "Wallet reuse linked 2 engagements 11 days apart",
      "Confidence boosted 12pts: matching input-artefact bundle",
    ],
  },
  {
    name: "SENTRY",
    role: "threat-intel",
    avatar: "◬",
    description:
      "Intel broker. Pulls MITRE techniques, vuln chatter and infrastructure reputation to enrich each dossier.",
    status: "idle",
    autonomy: 88,
    accuracy: 89,
    model: "honeypot-intel-v3",
    seedLogs: [
      "Enriched AS49505 with 9 prior abuse reports",
      "Matched TTP bundle to known LockBit affiliate playbook",
      "Resolved 2 C2 indicators to bulletproof hosting reseller",
    ],
  },
  {
    name: "GUARDIAN",
    role: "guardian",
    avatar: "◇",
    description:
      "Safety and legal layer. Blocks engagement with legitimate visitors, enforces scope, redacts PII on export.",
    status: "active",
    autonomy: 40,
    accuracy: 99,
    model: "honeypot-guardian-v2",
    seedLogs: [
      "Blocked engagement: source matched authorised bug-bounty scope",
      "PII redaction applied to case export CF-2291",
      "Rate-limited deceptive responses to below harassment threshold",
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function buildAgents(rng: Rng): Agent[] {
  return AGENT_TEMPLATES.map((t, i) => {
    const { seedLogs, ...rest } = t;
    return {
      ...rest,
      id: `agent-${rest.role}`,
      tasksCompleted: rng.int(420, 9800),
      avgLatencyMs: rng.int(180, 1400),
      log: seedLogs.map((text, j) => ({
        id: `seed-${i}-${j}`,
        ts: Date.now() - rng.int(2, 90) * 60_000,
        level: (j === 0 ? "info" : j === 1 ? "success" : "warn") as Agent["log"][number]["level"],
        text,
      })),
    };
  });
}

function severityFromScore(score: number): Severity {
  if (score >= 88) return "critical";
  if (score >= 70) return "high";
  if (score >= 45) return "medium";
  return "low";
}

function skillLabel(s: SkillLevel) {
  return titleCase(s);
}

/* ------------------------------------------------------------------ */
/* Session synthesis                                                   */
/* ------------------------------------------------------------------ */

interface SynthOpts {
  rng: Rng;
  services: HoneypotService[];
  index: number;
  startedAt: number;
  forceArchetype?: ThreatActorArchetype;
  identityAlias?: string;
  sharedHandle?: string;
  baseFingerprint?: { toolHash: string; locale: string };
}

function synthSession(opts: SynthOpts): Session {
  const { rng, services, index, startedAt } = opts;
  const def = opts.forceArchetype
    ? archetypeDef(opts.forceArchetype)
    : rng.weighted(ARCHETYPES, (a) => a.weight);

  const intent: AttackerIntent = rng.pick(def.intents);
  const targetKinds = def.targets;
  const candidates = services.filter((s) => targetKinds.includes(s.kind));
  const honeypot =
    candidates.length > 0 ? rng.pick(candidates) : rng.pick(services);

  const network = makeNetwork(
    rng,
    {},
    def.key === "script-kiddie" || def.key === "insider" || def.key === "hacktivist"
      ? ["IN", "LK"]
      : ARCHETYPE_ORIGIN_HINT[def.key],
  );
  const fingerprint = opts.baseFingerprint
    ? makeFingerprint(rng, {
        tooling: rng.sample(def.tooling, rng.int(2, 3)),
        ttps: rng.sample(def.ttps, rng.int(3, 4)),
        locales: [opts.baseFingerprint.locale],
        anonymizers: def.anonymizers,
        seed: `${def.key}:${opts.sharedHandle ?? def.key}`,
      })
    : makeFingerprint(rng, {
        tooling: rng.sample(def.tooling, rng.int(2, 4)),
        ttps: rng.sample(def.ttps, rng.int(3, 5)),
        locales: def.locales,
        anonymizers: def.anonymizers,
        seed: `${def.key}:${network.ip}:${index}`,
      });

  if (opts.baseFingerprint) fingerprint.toolHash = opts.baseFingerprint.toolHash;

  const script = ATTACK_SCRIPTS[def.key];
  const steps = rng.sample(script, rng.int(2, script.length)).sort(
    (a, b) => script.indexOf(a) - script.indexOf(b),
  );

  const handle =
    opts.identityAlias ??
    opts.sharedHandle ??
    (rng.chance(0.5) ? rng.pick(def.aliases) : rng.sample(SAMPLE_HANDLES, 1)[0]);

  const detections: Detection[] = [];
  const messages: ChatMessage[] = [];
  let ts = startedAt;
  let n = 0;

  for (const step of steps) {
    ts += step.delayMs;
    messages.push({
      id: `m-${index}-${n++}`,
      role: "attacker",
      content: step.text,
      ts,
      detections: step.detections.map((d) => ({
        ...d,
        id: `d-${index}-${n}-${Math.random().toString(36).slice(2, 6)}`,
      })),
    });
    for (const d of step.detections) {
      detections.push({
        ...d,
        id: `dt-${index}-${detections.length}`,
      });
    }
    ts += rng.int(1400, 3200);
    messages.push({
      id: `m-${index}-${n++}`,
      role: "honeypot",
      agent: "MIRAGE",
      content: deceptionReply(def.key, step.text, honeypot, rng),
      ts,
    });
  }

  const commandCount = detections.length + rng.int(4, 40);
  const matchConfidence = opts.sharedHandle
    ? rng.int(74, 96)
    : rng.int(31, 78);

  const severityScore =
    detections.reduce((acc, d) => {
      const w = d.severity === "critical" ? 26 : d.severity === "high" ? 16 : d.severity === "medium" ? 8 : 3;
      return acc + (w * d.confidence) / 100;
    }, 0) + matchConfidence * 0.18;

  const severity = severityFromScore(clamp(severityScore, 0, 100));

  return {
    id: `S-${String(4100 + index)}`,
    attackerHandle: handle,
    honeypotId: honeypot.id,
    startedAt,
    endedAt: ts + rng.int(20_000, 300_000),
    status: rng.chance(0.12) ? "escalated" : "closed",
    network,
    fingerprint,
    telemetry: {
      keyboardCadenceMs: rng.int(70, 340),
      typoRate: Number(rng.float(0.01, 0.22).toFixed(3)),
      commandCount,
      dwellTimeSec: Math.round((ts - startedAt) / 1000) + rng.int(30, 900),
      reconnects: rng.int(0, 5),
    },
    messages,
    detections,
    matchConfidence,
    intent,
    skill: def.skill,
    severity,
    engagedAgents: ["MIRAGE", "PROFILER", ...(matchConfidence > 60 ? ["NEXUS"] : [])],
    summary: `${
      ARCHETYPE_LABEL[def.key]
    } engaged ${honeypot.name} pursuing ${INTENT_LABEL[intent].toLowerCase()}. ${
      detections.length
    } detections, ${fingerprint.tooling.length} tools attributed, skill assessed ${
      skillLabel(def.skill)
    }.`,
    intelGain: rng.int(8, 48),
  };
}

const ARCHETYPE_ORIGIN_HINT: Partial<Record<ThreatActorArchetype, string[]>> = {
  "state-sponsored": ["RU", "CN", "IR"],
  "ransomware-affiliate": ["RU", "UA", "RO", "NL"],
};

const SAMPLE_HANDLES = [
  "gh0st_0p3r4t0r", "zer0day_priest", "SilentCipher", "kr4ken_h4nd",
  "n1ghtshade", "0xMERCURY", "wraith.rar", "BL4CKV3L", "phantom_root",
  "c0de_ghoul", "spectre_17", "nullbyte_kenpai", "REDSP1NE", "h3x_priestess",
  "dr0p_t4ble", "v0idwalker", "CrimsonRAT", "lulz_wizard", "S0L4R_FL4RE",
  "monsoon_m4fia", "blackICE_99", "sh4dowbr0ker", "quantum_g0blin",
];

function deceptionReply(
  archetype: ThreatActorArchetype,
  attackerText: string,
  service: HoneypotService,
  rng: Rng,
): string {
  const t = attackerText.toLowerCase();
  if (t.includes("wallet") || t.includes("btc") || t.includes("monero"))
    return "Noted. I've logged that address — our finance team will want it in triplicate. Anything else?";
  if (t.includes("export") || t.includes("db") || t.includes("database") || t.includes("customer"))
    return `Starting export job... this may take a moment. (job queued on ${service.hostname})`;
  if (t.includes("password") || t.includes("login") || t.includes("token"))
    return "Authenticating... session looks stale. Try again with the current token?";
  if (t.includes("nmap") || t.includes("scan") || t.includes("fuzz"))
    return "Scan results will appear in the console once the job finishes. Our monitoring team sees a lot of that lately.";
  if (t.includes("encrypt") || t.includes("ransom") || t.includes("keys"))
    return "I don't have authority over that. Let me page the on-call engineer — she's been dealing with these all week.";
  if (t.includes("botnet") || t.includes("mirai"))
    return "Interesting. We had a similar incident last quarter; the vendor report mentioned that exact family.";
  if (t.includes("drive") || t.includes("sync") || t.includes("cloud"))
    return "Sync target registered. Confirming the destination domain before I copy anything.";
  if (t.includes("lsass") || t.includes("bloodhound") || t.includes("defender"))
    return "Security tooling is complaining. I think I need to escalate this to the platform team.";
  if (t.includes("users") || t.includes("group") || t.includes("policy"))
    return "Running directory query... 412 records returned in the scoped group. Narrowing it for you.";
  if (t.includes("webshell") || t.includes("deface") || t.includes("telegram"))
    return "Upload accepted to /uploads. Please note this environment can be published, if that's your intent.";
  if (t.includes("log") || t.includes("delete") || t.includes("cleanup"))
    return "Cleanup jobs need a change ticket reference — can you give me the CR number?";
  const generic = [
    `Acknowledged. On ${service.name}, that usually needs approval from ${
      rng.pick(["platform", "IT security", "the change board", "my team lead"])
    }.`,
    "Understood. Give me a moment — I'm pulling the relevant records now.",
    "I can do that, but it'll be logged. Just so you know where we stand.",
    "Hmm. That's outside what I normally touch. What are you actually trying to achieve?",
  ];
  return rng.pick(generic);
}

/* ------------------------------------------------------------------ */
/* Suspect / dossier synthesis                                         */
/* ------------------------------------------------------------------ */

function buildSuspect(
  rng: Rng,
  sessions: Session[],
  index: number,
  archetype: ThreatActorArchetype,
  repeat: number,
): SuspectProfile {
  const primary = sessions[0];
  const def = archetypeDef(archetype);
  const allDetections = sessions.flatMap((s) => s.detections);
  const tooling = Array.from(new Set(sessions.flatMap((s) => s.fingerprint.tooling)));
  const ttps = Array.from(new Set(sessions.flatMap((s) => s.fingerprint.ttps)));
  const wallets = Array.from(new Set(sessions.flatMap((s) => s.fingerprint.wallets)));

  const networks = sessions.map((s) => s.network);
  const avgMatch = Math.round(
    sessions.reduce((a, s) => a + s.matchConfidence, 0) / sessions.length,
  );

  const cadences = sessions.map((s) => s.telemetry.keyboardCadenceMs);
  const cadenceSpread =
    cadences.length > 1 ? Math.max(...cadences) - Math.min(...cadences) : 180;
  const asnCount = new Set(networks.map((n) => n.asn)).size;

  const confidenceFactors: ConfidenceFactor[] = [
    {
      label: "Tooling fingerprint match",
      weight: clamp(Math.round(6 + tooling.length * 2.2), 6, 18),
      detail: `${tooling.length} shared tools — ${tooling.slice(0, 3).join(", ")}`,
    },
    {
      label: "Keystroke cadence similarity",
      weight: clamp(Math.round(16 - cadenceSpread / 22), 3, 16),
      detail: `Cadence ${cadences.join(" / ")}ms across sessions`,
    },
    {
      label: "Locale / IME artefact bundle",
      weight: clamp(7 + primary.fingerprint.inputArtifacts.length * 2, 5, 13),
      detail: `${primary.fingerprint.localeFingerprint} · ${primary.fingerprint.inputArtifacts.join("; ")}`,
    },
    {
      label: "Network infrastructure reuse",
      weight: clamp(3 + asnCount * 2, 2, 11),
      detail: `${asnCount} ASN(s), ${networks.filter((n) => n.hosting).length} hosting-provider egress`,
    },
    {
      label: "Wallet / payment linkage",
      weight: wallets.length ? 9 : 1,
      detail: wallets.length ? `${wallets.length} crypto address reused` : "No payment artefact — attribution weaker",
    },
    {
      label: "Cross-session behavioural consistency",
      weight: clamp(4 + (repeat - 1) * 5, 3, 14),
      detail:
        repeat > 1
          ? `${repeat} engagements show matching tradecraft and pacing`
          : "Single engagement — no repetition signal yet",
    },
  ];

  const factorTotal = confidenceFactors.reduce((a, f) => a + f.weight, 0);
  const confidence = clamp(
    Math.round(
      clamp(factorTotal, 18, 94) * 0.7 +
        avgMatch * 0.3 +
        (repeat > 1 ? 6 : -4),
    ),
    12,
    97,
  );

  // Threat score reflects actual adversary capability + observed risk, not confidence.
  const defThreat = ARCHETYPE_THREAT[def.key];
  const detectionRisk = clamp(
    Math.round(
      (allDetections.reduce((acc, d) => {
        const w = d.severity === "critical" ? 3.4 : d.severity === "high" ? 2.2 : d.severity === "medium" ? 1.2 : 0.5;
        return acc + (w * d.confidence) / 100;
      }, 0) /
        Math.max(1, allDetections.length)) *
        16,
    ),
    0,
    100,
  );
  const severityRisk = clamp(
    Math.round(
      (sessions.reduce((a, s) => a + SEVERITY_VALUE[s.severity], 0) / sessions.length) * 0.55 +
        defThreat * 0.45,
    ),
    0,
    100,
  );
  const threatScore = clamp(
    Math.round(severityRisk * 0.55 + detectionRisk * 0.3 + (wallets.length ? 8 : 0)),
    5,
    99,
  );

  const firstSeen = Math.min(...sessions.map((s) => s.startedAt));
  const lastSeen = Math.max(...sessions.map((s) => s.endedAt ?? s.startedAt));

  const activeHours = Array.from({ length: 6 }, () => rng.int(0, 23)).sort((a, b) => a - b);

  const tz = timezoneFor(primary.fingerprint.localeFingerprint);

  return {
    id: `D-${1000 + index}`,
    callsign: callsignFor(primary.attackerHandle, index),
    archetype: def.key,
    intent: primary.intent,
    skill: primary.skill,
    confidence,
    threatScore,
    severity: severityFromThreat(threatScore),
    aliases: Array.from(new Set(sessions.map((s) => s.attackerHandle))),
    firstSeen,
    lastSeen,
    sessionIds: sessions.map((s) => s.id),
    networks,
    fingerprint: {
      ...primary.fingerprint,
      tooling,
      ttps,
      wallets,
    },
    behaviouralTraits: def.traits,
    confidenceFactors,
    narrative: buildNarrative(def.key, sessions, primary, tz),
    estimatedOrigin: `${primary.network.geo.city}, ${primary.network.geo.country}`,
    estimatedTimezone: tz,
    activeHoursUtc: activeHours,
    walletValueUsd: rng.int(def.walletRange[0], def.walletRange[1]),
    recommendedActions: recommendedActionsFor(def.key, confidence),
    status: confidence > 80 ? "referred" : confidence > 60 ? "monitoring" : "active",
  };
}

function severityFromThreat(score: number): Severity {
  if (score >= 76) return "critical";
  if (score >= 58) return "high";
  if (score >= 40) return "medium";
  return "low";
}

const ARCHETYPE_BASE_SEVERITY: Record<ThreatActorArchetype, number> = {
  "script-kiddie": 3,
  "commodity-criminal": 10,
  hacktivist: 7,
  insider: 15,
  "ransomware-affiliate": 24,
  "state-sponsored": 28,
  unknown: 5,
};

const ARCHETYPE_THREAT: Record<ThreatActorArchetype, number> = {
  "script-kiddie": 26,
  "commodity-criminal": 54,
  hacktivist: 46,
  insider: 63,
  "ransomware-affiliate": 82,
  "state-sponsored": 92,
  unknown: 30,
};

const SEVERITY_VALUE: Record<Severity, number> = {
  low: 24,
  medium: 46,
  high: 72,
  critical: 92,
};

function callsignFor(handle: string, i: number): string {
  const prefix = ["CRIMSON", "ONYX", "AZURE", "EMBER", "GHOST", "IVORY", "SABLE", "VOID"];
  const nouns = ["MONSOON", "LANTERN", "VECTOR", "TORRENT", "SIGNAL", "HALO", "CIPHER", "TIDE"];
  return `${prefix[i % prefix.length]}-${nouns[(i * 3) % nouns.length]}-${shortHash(handle, 3).toUpperCase()}`;
}

function buildNarrative(
  archetype: ThreatActorArchetype,
  sessions: Session[],
  primary: Session,
  tz: string,
): string {
  const label = ARCHETYPE_LABEL[archetype];
  const kind = primary.fingerprint.tooling[0] ?? "commodity tooling";
  return `Correlated ${sessions.length} engagement${
    sessions.length > 1 ? "s" : ""
  } on the honeypot fleet into a single operator we assess as a ${label}. The actor's tooling bundle (${
    primary.fingerprint.tooling.join(", ")
  }) and input fingerprint (${primary.fingerprint.localeFingerprint}) recur across sessions, and activity clusters around ${tz}. Egress consistently originates from ${primary.network.asnOrg} (${primary.network.asn}) hosting ranges, with ${
    primary.fingerprint.anonymizer === "none" ? "no anonymiser" : primary.fingerprint.anonymizer
  } in use. Primary objective observed: ${INTENT_LABEL[primary.intent].toLowerCase()}. Anchor tool: ${kind}. Tradecraft assessed ${skillLabel(primary.skill)} with ${
    primary.fingerprint.anonymizer === "none" ? "poor operational security" : "moderate operational security"
  }.`;
}

function recommendedActionsFor(a: ThreatActorArchetype, confidence: number): string[] {
  const base = [
    "Freeze dossier evidence and hash-chain the session transcripts",
    "Retain honeypot artefacts for 180 days pending legal review",
  ];
  const byType: Record<ThreatActorArchetype, string[]> = {
    "script-kiddie": [
      "Notify ISP abuse contact for the egress ASN",
      "Submit wallet address to national crypto-crime watchlist",
    ],
    "commodity-criminal": [
      "Coordinate with the cybercrime unit on the marketplace handle",
      "Refer carding artefacts to the payment-fraud working group",
    ],
    "ransomware-affiliate": [
      "Cross-reference wallet with OFAC/UK sanctions screening",
      "Share TTP bundle with the ransomware affiliate tracker",
      "Alert peer CERTs hosting matching beacon infrastructure",
    ],
    hacktivist: [
      "Monitor the actor's public claim channel for follow-on ops",
      "Notify brand-protection and public-affairs for defacement response",
    ],
    insider: [
      "Escalate to internal HR/Legal for employment action review",
      "Suspend suspected identity and preserve SSO audit logs",
      "Interview the line manager — access pattern is off-baseline",
    ],
    "state-sponsored": [
      "Raise to national CERT as a strategic intelligence report",
      "Diplomatic-channel referral under the responsible-disclosure framework",
      "Harden the trust boundary the actor exploited",
    ],
    unknown: ["Continue passive monitoring until attribution confidence rises"],
  };
  const out = [...base, ...byType[a]];
  if (confidence > 85) out.push("File formal case referral — attribution confidence exceeds threshold");
  return out;
}

/* ------------------------------------------------------------------ */
/* Campaigns, feed, world, scans                                       */
/* ------------------------------------------------------------------ */

function buildCampaign(rng: Rng, suspects: SuspectProfile[], index: number): Campaign {
  const pool = suspects.filter((s) => s.archetype !== "unknown");
  const members = rng.sample(pool, Math.min(rng.int(1, 3), pool.length));
  const lead = members[0];
  const names = [
    "Operation Silent Meridian",
    "Cluster NIGHTTIDE",
    "Affiliate Cell KESTREL",
    "Campaign OBSIDIAN DRIFT",
    "Cluster BRONZE VECTOR",
    "Operation HOLLOW LANTERN",
  ];
  return {
    id: `CMP-${20 + index}`,
    name: names[index % names.length],
    actor: lead.archetype,
    intent: lead.intent,
    severity: severityFromScore(50 + rng.int(0, 45)),
    firstSeen: Math.min(...members.map((m) => m.firstSeen)),
    lastSeen: Math.max(...members.map((m) => m.lastSeen)),
    sessionCount: members.reduce((a, m) => a + m.sessionIds.length, 0),
    profileIds: members.map((m) => m.id),
    ttps: Array.from(new Set(members.flatMap((m) => m.fingerprint.ttps))).slice(0, 8),
    description: `Multi-session activity cluster with ${
      members.length
    } correlated operator(s). Shared infrastructure: ${Array.from(
      new Set(members.flatMap((m) => m.networks.map((n) => n.asn))),
    )
      .slice(0, 2)
      .join(", ")}. Pattern consistent with ${INTENT_LABEL[lead.intent].toLowerCase()} against the decoy fleet.`,
    status: rng.pick(["active", "contained", "monitoring"]),
  };
}

function buildFeed(rng: Rng, suspects: SuspectProfile[]): IntelFeedItem[] {
  const templates = [
    { source: "SENTRY · MITRE enrichment", headline: "New ATT&CK mapping applied to 4 dossiers", detail: "T1567.002 exfiltration over web service now tracked per-session." },
    { source: "NEXUS · correlation", headline: "Dossier merge: 2 operators collapsed into 1", detail: "Matching keystroke cadence and toolHash triggered a merge." },
    { source: "GUARDIAN · scope check", headline: "Engagement blocked — allowlisted researcher", detail: "Source matched authorised bug-bounty scope; no deception applied." },
    { source: "SENTRY · infra reputation", headline: "AS49505 abuse score elevated", detail: "9 prior abuse reports in 30 days against this hosting range." },
    { source: "PROFILER · language", headline: "Novel argot detected: 'fullz'", detail: "Added term to criminal-market glossary used for intent scoring." },
    { source: "MIRAGE · persona health", headline: "Persona drift corrected on WebAdmin-Console", detail: "Register reset to Tier-2 support engineer after 40 turns." },
    { source: "NEXUS · wallet pivot", headline: "Wallet reuse links 2 engagements 11 days apart", detail: "Same TRC-20 deposit address seen in both sessions." },
    { source: "SENTRY · sanctions", headline: "Wallet screened against sanctions list", detail: "No match; retained for future cross-reference." },
  ];
  return rng.sample(templates, 7).map((t, i) => ({
    id: `feed-${i}`,
    ts: Date.now() - rng.int(1, 240) * 60_000,
    source: t.source,
    headline: t.headline,
    detail: t.detail,
    severity: severityFromScore(rng.int(30, 95)),
    tags: rng.sample(["attribution", "infra", "wallet", "sigint", "persona", "legal"], 2),
  }));
}

function buildWorld(suspects: SuspectProfile[]): WorldThreat[] {
  const map = new Map<string, WorldThreat>();
  for (const s of suspects) {
    for (const n of s.networks) {
      const key = `${n.geo.city}|${n.geo.countryCode}`;
      const existing = map.get(key);
      if (existing) {
        existing.sessions += 1;
        existing.intensity = clamp(existing.intensity + 12);
      } else {
        map.set(key, {
          id: key,
          lat: n.geo.lat,
          lng: n.geo.lng,
          city: n.geo.city,
          country: n.geo.country,
          intensity: 30,
          sessions: 1,
          archetype: s.archetype,
        });
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => b.sessions - a.sessions);
}

function buildScans(rng: Rng, services: HoneypotService[]): ScanEvent[] {
  return Array.from({ length: 40 }, (_, i) => {
    const net = makeNetwork(rng);
    const svc = rng.pick(services);
    return {
      id: `scan-${i}`,
      ts: Date.now() - rng.int(0, 180) * 60_000,
      honeypotId: svc.id,
      source: net,
      port: svc.port,
      result: rng.weighted(["engaged", "rejected", "accepted"] as const, (r) =>
        r === "engaged" ? 4 : r === "rejected" ? 5 : 2,
      ),
      note: rng.pick([
        "Banner grabbed — decoy fingerprint served",
        "Blocked by GUARDIAN scope rule",
        "Rate-limited, no engagement",
        "Escalated to deception agent",
        "Credential attempt logged",
        "TLS fingerprint mismatch flagged",
      ]),
    };
  }).sort((a, b) => b.ts - a.ts);
}

/* ------------------------------------------------------------------ */
/* Public entry point                                                  */
/* ------------------------------------------------------------------ */

export function generateDataset(seed = 20261129): Dataset {
  const rng = makeRng(seed);

  const services: HoneypotService[] = SERVICE_TEMPLATES.map((t, i) => ({
    ...t,
    id: `hp-${t.kind}`,
    ownerAgentId: "agent-deception",
    sessionsEngaged: 0,
    credentialsCaptured: 0,
    deceptionScore: clamp(t.deceptionScore + rng.int(-4, 3)),
    yield: clamp(t.yield + rng.int(-6, 6)),
  }));

  const agents = buildAgents(rng);

  // Build correlated clusters: some operators return multiple times.
  const sessions: Session[] = [];
  const clusters: Session[][] = [];
  const clusterArchetypes: ThreatActorArchetype[] = [];
  const clusterRepeats: number[] = [];
  const now = Date.now();
  let idx = 0;

  const clusterCount = 14;
  // A local command centre sees a local caseload: domestic nuisance and insider
  // activity dominate, with a smaller number of serious transnational cases.
  const LOCAL_CASELOAD: ThreatActorArchetype[] = [
    "script-kiddie",
    "script-kiddie",
    "script-kiddie",
    "script-kiddie",
    "commodity-criminal",
    "commodity-criminal",
    "commodity-criminal",
    "hacktivist",
    "hacktivist",
    "insider",
    "insider",
    "ransomware-affiliate",
    "state-sponsored",
    "script-kiddie",
  ];
  for (let c = 0; c < clusterCount; c++) {
    const def = archetypeDef(LOCAL_CASELOAD[c % LOCAL_CASELOAD.length]);
    // Domestic nuisance operators (kiddies, insiders) re-offend; APTs stay surgical.
    const repeatChance =
      def.key === "script-kiddie" || def.key === "insider"
        ? 0.85
        : def.key === "state-sponsored"
          ? 0.25
          : 0.45;
    const repeat = rng.chance(repeatChance) ? rng.int(2, 3) : 1;
    const shared = repeat > 1;
    const handle = shared ? rng.pick(SAMPLE_HANDLES) : undefined;
    const baseFp = shared
      ? {
          toolHash: shortHash(`${def.key}:${handle}`, 12),
          locale: rng.pick(def.locales),
        }
      : undefined;

    const cluster: Session[] = [];
    for (let r = 0; r < repeat; r++) {
      const startedAt = now - rng.int(15, repeat > 1 ? 24 * 60 : 20 * 60) * 60_000 - r * DAY * 2;
      const s = synthSession({
        rng,
        services,
        index: idx,
        startedAt: Math.min(startedAt, now - 60_000),
        forceArchetype: def.key,
        sharedHandle: shared ? handle : undefined,
        identityAlias: shared ? handle : undefined,
        baseFingerprint: baseFp,
      });
      sessions.push(s);
      cluster.push(s);
      idx++;
    }
    clusters.push(cluster);
    clusterArchetypes.push(def.key);
    clusterRepeats.push(repeat);
  }

  sessions.sort((a, b) => b.startedAt - a.startedAt);

  const suspects = clusters.map((c, i) =>
    buildSuspect(rng, c, i, clusterArchetypes[i], clusterRepeats[i]),
  );

  // Link sessions ↔ dossiers
  for (const s of sessions) {
    const owner = suspects.find((p) => p.sessionIds.includes(s.id));
    if (owner) {
      s.linkedProfileId = owner.id;
      s.matchConfidence = owner.confidence;
    }
  }

  const campaigns = Array.from({ length: 4 }, (_, i) =>
    buildCampaign(rng, suspects, i),
  );

  // service aggregate counters
  for (const svc of services) {
    const related = sessions.filter((s) => s.honeypotId === svc.id);
    svc.sessionsEngaged = related.length * rng.int(3, 9);
    svc.credentialsCaptured = related.reduce(
      (a, s) => a + s.detections.filter((d) => d.category === "credential").length,
      0,
    );
  }

  const caseCandidates = suspects
    .filter((p) => p.confidence > 62)
    .sort((a, b) => b.threatScore - a.threatScore);

  const cases: CaseFile[] = caseCandidates
    .slice(0, 8)
    .map((p, i) => ({
      id: `CF-${2290 + i}`,
      title: `${p.callsign} — ${ARCHETYPE_LABEL[p.archetype]} attribution package`,
      profileId: p.id,
      createdAt: p.firstSeen,
      updatedAt: p.lastSeen,
      status: (i < 2 ? "referred" : i < 5 ? "under-review" : "draft") as CaseFile["status"],
      handler: rng.pick([
        "Insp. R. Anand",
        "SI K. Priyadharshini",
        "Insp. S. Vetrivel",
        "SI M. Deepika",
        "Analyst T. Varma",
      ]),
      jurisdiction: rng.weighted(
        [
          "TN · CB-CID Cyber Crime Wing, Chennai",
          "TN · Greater Chennai Police, Cyber Cell",
          "TN · Coimbatore City Cyber Crime Unit",
          "TN · Madurai Cyber Crime Police Station",
          "IN · CERT-In (coordination)",
        ] as const,
        (j) => (j.startsWith("TN") ? 8 : 2),
      ),
      evidenceCount: rng.int(12, 140),
      summary: p.narrative,
    }));

  return {
    services,
    sessions,
    suspects,
    campaigns,
    agents,
    cases,
    feed: buildFeed(rng, suspects),
    world: buildWorld(suspects),
    scans: buildScans(rng, services),
    generatedAt: now,
  };
}

export { SENSOR_NODES, severityFromScore };
