/**
 * Core domain model for the Agentic Honeypot Network.
 * Everything that crosses the wire between the attack simulator,
 * the honeypot agents and the SOC console is typed here.
 */

export type HoneypotKind =
  | "ssh"
  | "web-admin"
  | "api-gateway"
  | "mail"
  | "vpn";

export type Severity = "low" | "medium" | "high" | "critical";

export type SkillLevel = "novice" | "intermediate" | "advanced" | "apt";

export type AttackerIntent =
  | "reconnaissance"
  | "credential-theft"
  | "data-exfiltration"
  | "ransomware"
  | "cryptomining"
  | "botnet-recruitment"
  | "fraud"
  | "espionage";

export type ThreatActorArchetype =
  | "script-kiddie"
  | "commodity-criminal"
  | "insider"
  | "hacktivist"
  | "ransomware-affiliate"
  | "state-sponsored"
  | "unknown";

export interface Fingerprint {
  /** Deterministic hash of the observed tooling/TTP bundle. */
  toolHash: string;
  /** Named tools the attacker revealed while being engaged. */
  tooling: string[];
  /** MITRE ATT&CK technique IDs. */
  ttps: string[];
  /** Command and control indicators observed in the session. */
  c2Indicators: string[];
  /** Cryptographic wallet addresses (crypto-crime linkage). */
  wallets: string[];
  /** Tor / proxy exit fingerprint guess. */
  anonymizer: "tor" | "vpn" | "residential-proxy" | "none" | "unknown";
  /** Locale/typing fingerprint, e.g. "ru-RU", "zh-CN". */
  localeFingerprint: string;
  /** Keyboard layout / IME tells. */
  inputArtifacts: string[];
}

export interface GeoLocation {
  country: string;
  countryCode: string;
  region: string;
  city: string;
  lat: number;
  lng: number;
}

export interface NetworkIdentity {
  ip: string;
  asn: string;
  asnOrg: string;
  hosting: boolean;
  proxy: boolean;
  geo: GeoLocation;
}

export interface ConfidenceFactor {
  label: string;
  /** 0..100 contribution to the final confidence. */
  weight: number;
  detail: string;
}

export interface SuspectProfile {
  id: string;
  callsign: string;
  archetype: ThreatActorArchetype;
  intent: AttackerIntent;
  skill: SkillLevel;
  /** 0..100 — how confident the correlation engine is that this dossier
   *  represents one persistent human operator. */
  confidence: number;
  threatScore: number;
  severity: Severity;
  /** Pseudonymous handles used across engagements. */
  aliases: string[];
  firstSeen: number;
  lastSeen: number;
  sessionIds: string[];
  networks: NetworkIdentity[];
  fingerprint: Fingerprint;
  /** Behavioural traits extracted by the profiling agent. */
  behaviouralTraits: BehaviouralTrait[];
  confidenceFactors: ConfidenceFactor[];
  /** Free-form narrative produced by the profiler agent. */
  narrative: string;
  estimatedOrigin: string;
  estimatedTimezone: string;
  activeHoursUtc: number[];
  walletValueUsd?: number;
  /** Recommended law-enforcement next steps. */
  recommendedActions: string[];
  status: "active" | "monitoring" | "referred" | "dormant";
}

export interface BehaviouralTrait {
  trait: string;
  polarity: "risk" | "neutral" | "signal";
  evidence: string;
}

export interface ChatMessage {
  id: string;
  role: "attacker" | "honeypot" | "system" | "analyst";
  content: string;
  ts: number;
  /** Agent that produced or observed the message. */
  agent?: string;
  /** Structured artefacts extracted from the message by the agents. */
  detections?: Detection[];
}

export interface Detection {
  id: string;
  label: string;
  category:
    | "credential"
    | "tooling"
    | "ttp"
    | "c2"
    | "wallet"
    | "intent"
    | "persona-leak"
    | "opsec-failure";
  severity: Severity;
  detail: string;
  confidence: number;
  mitre?: string;
}

export interface HoneypotService {
  id: string;
  name: string;
  kind: HoneypotKind;
  /** Public-facing service banner / decoy identity. */
  banner: string;
  hostname: string;
  port: number;
  status: "online" | "degraded" | "offline";
  /** Persona the LLM agent role-plays. */
  persona: string;
  personaObjective: string;
  /** How convincing the deception is right now (0..100). */
  deceptionScore: number;
  /** How much intel has been extracted from this service (0..100). */
  yield: number;
  sessionsEngaged: number;
  credentialsCaptured: number;
  ownerAgentId: string;
  /** MITRE-style coverage of TTPs this decoy is instrumented for. */
  instrumentedFor: string[];
}

export interface SessionTelemetry {
  keyboardCadenceMs: number;
  typoRate: number;
  commandCount: number;
  dwellTimeSec: number;
  reconnects: number;
}

export interface Session {
  id: string;
  attackerHandle: string;
  honeypotId: string;
  startedAt: number;
  endedAt?: number;
  status: "live" | "closed" | "escalated";
  network: NetworkIdentity;
  fingerprint: Fingerprint;
  telemetry: SessionTelemetry;
  messages: ChatMessage[];
  detections: Detection[];
  /** Matched suspect dossier, if correlation has succeeded. */
  linkedProfileId?: string;
  matchConfidence: number;
  intent: AttackerIntent;
  skill: SkillLevel;
  severity: Severity;
  /** Agents participating in this engagement. */
  engagedAgents: string[];
  summary: string;
  /** Amount of adversary TTPs learned in this engagement. */
  intelGain: number;
}

export type AgentRole =
  | "orchestrator"
  | "deception"
  | "profiler"
  | "correlator"
  | "threat-intel"
  | "guardian";

export interface AgentLogEntry {
  id: string;
  ts: number;
  level: "info" | "warn" | "alert" | "success";
  text: string;
  sessionId?: string;
}

export interface Agent {
  id: string;
  name: string;
  role: AgentRole;
  avatar: string;
  description: string;
  status: "active" | "idle" | "thinking";
  /** Autonomy level 0..100 — how much it acts without human approval. */
  autonomy: number;
  accuracy: number;
  tasksCompleted: number;
  avgLatencyMs: number;
  model: string;
  /** Live reasoning trace, newest first. */
  log: AgentLogEntry[];
  /** Current focus target (session or profile id). */
  focus?: string;
}

export interface Campaign {
  id: string;
  name: string;
  actor: ThreatActorArchetype;
  intent: AttackerIntent;
  severity: Severity;
  firstSeen: number;
  lastSeen: number;
  sessionCount: number;
  profileIds: string[];
  ttps: string[];
  description: string;
  status: "active" | "contained" | "monitoring";
}

export interface MetricPoint {
  ts: number;
  value: number;
}

export interface IntelFeedItem {
  id: string;
  ts: number;
  source: string;
  headline: string;
  detail: string;
  severity: Severity;
  tags: string[];
}

export interface CaseFile {
  id: string;
  title: string;
  profileId: string;
  createdAt: number;
  updatedAt: number;
  status: "draft" | "under-review" | "referred" | "closed";
  handler: string;
  jurisdiction: string;
  evidenceCount: number;
  summary: string;
}

export interface ScanEvent {
  id: string;
  ts: number;
  honeypotId: string;
  source: NetworkIdentity;
  port: number;
  result: "accepted" | "rejected" | "engaged";
  note: string;
}

export interface WorldThreat {
  id: string;
  lat: number;
  lng: number;
  city: string;
  country: string;
  intensity: number;
  sessions: number;
  archetype: ThreatActorArchetype;
}

export interface InboundAttackEvent {
  id: string;
  ts: number;
  honeypotId: string;
  attackerHandle: string;
  intent: AttackerIntent;
  severity: Severity;
  matchConfidence: number;
  linkedProfileId?: string;
  fingerprint: Fingerprint;
  network: NetworkIdentity;
}

/** A single attacker utterance in the simulator's behaviour script. */
export interface AttackScriptStep {
  delayMs: number;
  text: string;
  intentHint: AttackerIntent;
  detections: Omit<Detection, "id">[];
  /** Profile traits this step reveals (drives correlation). */
  traitKey?: string;
}
