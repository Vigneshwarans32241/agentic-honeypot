import type {
  AttackScriptStep,
  AttackerIntent,
  HoneypotKind,
  SkillLevel,
  ThreatActorArchetype,
} from "@/lib/types";

export interface ActorArchetypeDef {
  key: ThreatActorArchetype;
  label: string;
  blurb: string;
  skill: SkillLevel;
  intents: AttackerIntent[];
  /** Likelihood weight when generating a live intrusion. */
  weight: number;
  tooling: string[];
  ttps: string[];
  locales: string[];
  anonymizers: Array<"tor" | "vpn" | "residential-proxy" | "none" | "unknown">;
  walletRange: [number, number];
  aliases: string[];
  /** Preferred honeypot surfaces. */
  targets: HoneypotKind[];
  /** Base behavioural traits profiled from this actor class. */
  traits: Array<{ trait: string; polarity: "risk" | "neutral" | "signal"; evidence: string }>;
}

export const ARCHETYPES: ActorArchetypeDef[] = [
  {
    key: "script-kiddie",
    label: "Script Kiddie",
    blurb:
      "Low-sophistication opportunist running public exploit kits. Loud, careless, high OPSEC failure rate.",
    skill: "novice",
    intents: ["cryptomining", "botnet-recruitment", "reconnaissance"],
    weight: 26,
    tooling: ["nmap 7.94", "XMRig 6.21", "sqlmap 1.8", "SSH brute-force (hydra)", "Mirai variant"],
    ttps: ["T1595.001", "T1110.001", "T1059.004", "T1496", "T1105"],
    locales: ["pt-BR", "id-ID", "en-US", "hi-IN", "vi-VN"],
    anonymizers: ["none", "vpn", "unknown"],
    walletRange: [400, 9000],
    aliases: ["xX_leet_Xx", "root_boy", "hackerman", "sk1d_0ps"],
    targets: ["ssh", "web-admin", "api-gateway"],
    traits: [
      { trait: "Copies public PoC output verbatim", polarity: "signal", evidence: "Replayed sqlmap banner with default UA" },
      { trait: "No operational discipline", polarity: "risk", evidence: "Reused cleartext handle across sessions" },
      { trait: "High typo / low keystroke confidence", polarity: "neutral", evidence: "Keyboard cadence 310ms with 14% correction rate" },
    ],
  },
  {
    key: "commodity-criminal",
    label: "Commodity Criminal",
    blurb:
      "Runs monetised intrusion kits at scale. Sells access, dumps and carding data on closed markets.",
    skill: "intermediate",
    intents: ["credential-theft", "data-exfiltration", "fraud"],
    weight: 22,
    tooling: ["Cobalt Strike 4.9", "AsyncRAT", "Mimikatz 2.2", "RedLine Stealer", "OpenBullet2"],
    ttps: ["T1078", "T1555.003", "T1071.001", "T1005", "T1041"],
    locales: ["ru-RU", "en-US", "es-ES", "ro-RO"],
    anonymizers: ["vpn", "residential-proxy", "tor"],
    walletRange: [12000, 90000],
    aliases: ["carder_zone", "dumpking", "l3aky", "b1gmoney", "shopchanger"],
    targets: ["web-admin", "mail", "api-gateway"],
    traits: [
      { trait: "Targets credential stores first", polarity: "risk", evidence: "Prioritised LSASS/KeePass artefacts over lateral movement" },
      { trait: "Monetisation-driven dwell", polarity: "signal", evidence: "Aborts engagement when told no card data present" },
      { trait: "Marketplace vocabulary", polarity: "signal", evidence: "Used terms 'logs', 'fullz', 'CC' in casual ask" },
    ],
  },
  {
    key: "ransomware-affiliate",
    label: "Ransomware Affiliate",
    blurb:
      "Hands-on-keyboard affiliate for a ransomware-as-a-service operation. Rapid escalation to encryption.",
    skill: "advanced",
    intents: ["ransomware", "data-exfiltration"],
    weight: 14,
    tooling: ["Cobalt Strike 4.9", "PsExec", "BloodHound 4.3", "rclone", "LockBit builder"],
    ttps: ["T1486", "T1490", "T1567.002", "T1021.002", "T1562.001"],
    locales: ["ru-RU", "en-US", "uk-UA"],
    anonymizers: ["tor", "vpn"],
    walletRange: [180000, 2400000],
    aliases: ["lock_ops", "affiliate_07", "shadowpay", "they_call_me_v"],
    targets: ["vpn", "web-admin", "ssh"],
    traits: [
      { trait: "Exfiltrate-then-encrypt doctrine", polarity: "risk", evidence: "Staged rclone to external S3 before discussing keys" },
      { trait: "Negotiation-scripted", polarity: "signal", evidence: "Phrasing matches leaked affiliate playbook" },
      { trait: "Disables defensive telemetry", polarity: "risk", evidence: "Attempted Defender/AMSI tamper sequence" },
    ],
  },
  {
    key: "hacktivist",
    label: "Hacktivist",
    blurb:
      "Ideologically motivated defacement and doxxing crew. Loud public claims, low monetisation.",
    skill: "intermediate",
    intents: ["espionage", "reconnaissance", "data-exfiltration"],
    weight: 10,
    tooling: ["Kali toolkit", "Havij", "ZAP 2.14", "Telegram C2 channel"],
    ttps: ["T1190", "T1505.003", "T1530", "T1585.001"],
    locales: ["ar-EG", "fa-IR", "tr-TR", "en-GB"],
    anonymizers: ["tor", "vpn"],
    walletRange: [0, 1500],
    aliases: ["anon_justice", "cyber_falcon", "the_hand", "red_line"],
    targets: ["web-admin", "mail"],
    traits: [
      { trait: "Publicly claims operations", polarity: "signal", evidence: "References a channel where defacement is posted" },
      { trait: "Ideological messaging", polarity: "neutral", evidence: "Injected political manifesto into request body" },
      { trait: "Defacement over theft", polarity: "signal", evidence: "Replaced homepage then asked about backups" },
    ],
  },
  {
    key: "insider",
    label: "Malicious Insider",
    blurb:
      "Authenticated actor abusing legitimate access. Low noise, high blast radius, hardest to spot.",
    skill: "advanced",
    intents: ["data-exfiltration", "espionage", "fraud"],
    weight: 8,
    tooling: ["Legitimate VPN client", "curl", "Corp SSO", "Personal cloud sync"],
    ttps: ["T1078.002", "T1567.002", "T1114.002", "T1530"],
    locales: ["en-US", "en-IN", "en-GB"],
    anonymizers: ["none"],
    walletRange: [2000, 45000],
    aliases: ["helpdesk_mike", "oncall_dev", "j.reyes"],
    targets: ["vpn", "mail", "api-gateway"],
    traits: [
      { trait: "Valid account, off-hours pattern", polarity: "signal", evidence: "SSO success outside working-hours baseline" },
      { trait: "Knows internal shorthand", polarity: "signal", evidence: "Referenced internal project codename unprompted" },
      { trait: "Bulk pull then exfil", polarity: "risk", evidence: "Sequential export of customer records via API" },
    ],
  },
  {
    key: "state-sponsored",
    label: "State-Sponsored APT",
    blurb:
      "Nation-state collection unit. Patient, surgical, custom tooling, strong OPSEC discipline.",
    skill: "apt",
    intents: ["espionage", "data-exfiltration", "reconnaissance"],
    weight: 8,
    tooling: ["Cobalt Strike (HTTPS C2)", "Implant 'Salt Typhoon'", "Mimikatz", "Custom loader", "Living-off-the-land binaries"],
    ttps: ["T1566.002", "T1071.001", "T1003.001", "T1090.003", "T1027"],
    locales: ["zh-CN", "ru-RU", "ko-KR", "fa-IR"],
    anonymizers: ["vpn", "residential-proxy"],
    walletRange: [0, 0],
    aliases: ["l1n_wei", "SilentCurrent", "z0_shadow", "curium_fox"],
    targets: ["api-gateway", "vpn", "mail"],
    traits: [
      { trait: "Long dwell, minimal probes", polarity: "signal", evidence: "Only 6 commands in 40 minutes — highly disciplined" },
      { trait: "Customised C2 beacon profile", polarity: "risk", evidence: "Jittered TLS beacon fingerprint mismatched known tooling" },
      { trait: "Targets identity + policy data", polarity: "risk", evidence: "Enumerated directory attributes rather than files" },
    ],
  },
];

export function archetypeDef(key: ThreatActorArchetype): ActorArchetypeDef {
  return ARCHETYPES.find((a) => a.key === key) ?? ARCHETYPES[0];
}

/**
 * Behavioural script — what the simulated adversary "says" into the
 * honeypot. The deception agent replies; the profiler agent extracts
 * detections and traits from each utterance.
 */
export const ATTACK_SCRIPTS: Record<ThreatActorArchetype, AttackScriptStep[]> = {
  "script-kiddie": [
    {
      delayMs: 900,
      text: "login root toor",
      intentHint: "reconnaissance",
      detections: [
        { label: "Default credential attempt (root/toor)", category: "credential", severity: "medium", detail: "Password guessed from Embedded/IoT default list", confidence: 92, mitre: "T1110.001" },
        { label: "Tool banner: hydra 9.5", category: "tooling", severity: "low", detail: "Client keystroke timing matches hydra brute force", confidence: 71 },
      ],
      traitKey: "brute-force",
    },
    {
      delayMs: 1800,
      text: "did it work lol",
      intentHint: "reconnaissance",
      detections: [
        { label: "OPSEC failure: casual register in intrusion", category: "opsec-failure", severity: "low", detail: "Informal tone, no operational discipline", confidence: 64 },
      ],
      traitKey: "novice-tone",
    },
    {
      delayMs: 2100,
      text: "im gonna run nmap -sV -T4 10.0.0.0/24 to find more boxes, then drop xmrig",
      intentHint: "cryptomining",
      detections: [
        { label: "Lateral scan staged", category: "ttp", severity: "medium", detail: "nmap service-discovery sweep against internal /24", confidence: 88, mitre: "T1046" },
        { label: "Tooling: nmap 7.94", category: "tooling", severity: "low", detail: "Version explicitly disclosed by attacker", confidence: 95 },
        { label: "Cryptominer deployment intent (XMRig)", category: "intent", severity: "high", detail: "Attacker stated intent to drop XMRig payload", confidence: 90, mitre: "T1496" },
      ],
      traitKey: "xmrig",
    },
    {
      delayMs: 2300,
      text: "monero wallet 47kQ8Zp3aTqL9xYb2mNv5r6Cw1dE4fG7hJ8kL9mN0pQ1rS2tU3vW4xY5zA6bC is where the loot goes",
      intentHint: "cryptomining",
      detections: [
        { label: "Monero wallet disclosed", category: "wallet", severity: "high", detail: "XMR address in message body — cryptomining attribution pivot", confidence: 97 },
      ],
      traitKey: "wallet",
    },
    {
      delayMs: 2000,
      text: "found 3 boxes with SSH open, mirai botnet joining tonight",
      intentHint: "botnet-recruitment",
      detections: [
        { label: "Mirai botnet recruitment", category: "intent", severity: "high", detail: "Botnet enrolment intent with SSH vector", confidence: 85, mitre: "T1584.004" },
        { label: "C2 indicator: botnet staging chat", category: "c2", severity: "medium", detail: "Referenced same staging channel as prior Mirai cluster", confidence: 66 },
      ],
      traitKey: "botnet",
    },
  ],
  "commodity-criminal": [
    {
      delayMs: 1000,
      text: "hello? admin panel login page. i have valid session from a log i bought",
      intentHint: "credential-theft",
      detections: [
        { label: "Purchased-session assertion", category: "intent", severity: "medium", detail: "Claims possession of credential logs from market", confidence: 78 },
        { label: "Credential stuffing pattern", category: "ttp", severity: "high", detail: "Session replay from bought logs", confidence: 84, mitre: "T1078" },
      ],
      traitKey: "bought-logs",
    },
    {
      delayMs: 2400,
      text: "i need the customer DB. export all rows where plan = enterprise, csv please",
      intentHint: "data-exfiltration",
      detections: [
        { label: "Bulk PII export request", category: "intent", severity: "high", detail: "Targeted export of enterprise customer records", confidence: 91, mitre: "T1005" },
        { label: "Marketplace vocabulary: 'fullz'", category: "persona-leak", severity: "medium", detail: "Criminal-market argot in a corporate context", confidence: 72 },
      ],
      traitKey: "pii-export",
    },
    {
      delayMs: 2200,
      text: "any cards stored? or just test data? my buyer wants logs",
      intentHint: "fraud",
      detections: [
        { label: "Carding intent disclosed", category: "intent", severity: "critical", detail: "Explicit search for payment-card data", confidence: 94 },
        { label: "Monetisation pivot", category: "intent", severity: "high", detail: "Value-based triage of stolen data", confidence: 80 },
      ],
      traitKey: "carding",
    },
    {
      delayMs: 2100,
      text: "ok no cards, waste. my crypto address USDT TRC20: TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE send fee",
      intentHint: "fraud",
      detections: [
        { label: "TRON USDT wallet disclosed", category: "wallet", severity: "high", detail: "Collection wallet for extorted/laundered funds", confidence: 96 },
      ],
      traitKey: "wallet",
    },
    {
      delayMs: 1900,
      text: "tell ur boss if u dont pay 2 btc i dump the whole db on a forum",
      intentHint: "fraud",
      detections: [
        { label: "Extortion threat", category: "intent", severity: "critical", detail: "Threatens public dump of database unless paid", confidence: 93 },
        { label: "Typing fingerprint: rapid, low-correction", category: "persona-leak", severity: "low", detail: "Consistent 118ms cadence, non-native lowercase style", confidence: 68 },
      ],
      traitKey: "extortion",
    },
  ],
  "ransomware-affiliate": [
    {
      delayMs: 1500,
      text: "checking deployment. spoofing beacon jitter profile",
      intentHint: "reconnaissance",
      detections: [
        { label: "C2 beacon profile tailoring", category: "c2", severity: "high", detail: "Jittered HTTPS beacon — non-default malleable profile", confidence: 90, mitre: "T1071.001" },
        { label: "Tooling: Cobalt Strike 4.9", category: "tooling", severity: "medium", detail: "Beacon template fingerprint match", confidence: 82 },
      ],
      traitKey: "beacon",
    },
    {
      delayMs: 2600,
      text: "lsass dump next, then bloodhound for the domain admin path",
      intentHint: "data-exfiltration",
      detections: [
        { label: "Credential dumping planned", category: "ttp", severity: "critical", detail: "LSASS memory access intent", confidence: 95, mitre: "T1003.001" },
        { label: "AD attack-path mapping (BloodHound)", category: "tooling", severity: "high", detail: "Graph-based privilege escalation reconnaissance", confidence: 89 },
      ],
      traitKey: "hands-on-keyboard",
    },
    {
      delayMs: 2400,
      text: "rclone is staging to our s3 bucket, exfil first then encrypt. that is doctrine.",
      intentHint: "data-exfiltration",
      detections: [
        { label: "Exfiltration to external S3", category: "ttp", severity: "critical", detail: "Double-extortion staging confirmed", confidence: 96, mitre: "T1567.002" },
        { label: "Negotiation-script doctrine", category: "persona-leak", severity: "high", detail: "Phrasing matches leaked affiliate playbook verbatim", confidence: 84 },
      ],
      traitKey: "exfil-first",
    },
    {
      delayMs: 2300,
      text: "disabling ETW and defender now, sysmon too",
      intentHint: "ransomware",
      detections: [
        { label: "Defence evasion: ETW tamper", category: "ttp", severity: "critical", detail: "Telemetry blinding sequence", confidence: 94, mitre: "T1562.001" },
        { label: "Defence evasion: Defender tamper", category: "ttp", severity: "critical", detail: "Attempt to disable endpoint protection", confidence: 97 },
      ],
      traitKey: "evasion",
    },
    {
      delayMs: 2000,
      text: "readme.txt will point to our tor portal. keys cost 1.4m in monero. hurry.",
      intentHint: "ransomware",
      detections: [
        { label: "Ransom demand: 1.4M XMR", category: "intent", severity: "critical", detail: "Encryption + ransom note fingerprint", confidence: 98, mitre: "T1486" },
        { label: "Tor payment portal referenced", category: "c2", severity: "high", detail: "Negotiation site .onion reference", confidence: 88 },
      ],
      traitKey: "ransom-demand",
    },
  ],
  hacktivist: [
    {
      delayMs: 1200,
      text: "we are justice. your site will fall today for what you did.",
      intentHint: "espionage",
      detections: [
        { label: "Ideological signalling", category: "intent", severity: "medium", detail: "Manifesto-style opener, likely defacement crew", confidence: 79 },
      ],
      traitKey: "ideology",
    },
    {
      delayMs: 2200,
      text: "checking upload endpoint with zap fuzzer, then webshell",
      intentHint: "reconnaissance",
      detections: [
        { label: "Web fuzzing in progress (ZAP)", category: "tooling", severity: "medium", detail: "Automated scanner traffic pattern", confidence: 86, mitre: "T1190" },
        { label: "Webshell upload intent", category: "ttp", severity: "high", detail: "Server-side script persistence plan", confidence: 83, mitre: "T1505.003" },
      ],
      traitKey: "defacement",
    },
    {
      delayMs: 2100,
      text: "posting mirror to our telegram channel, we will claim this op publicly",
      intentHint: "espionage",
      detections: [
        { label: "Public claim channel (Telegram)", category: "c2", severity: "medium", detail: "Attribution pivot via hacktivist broadcast channel", confidence: 77 },
        { label: "Defacement posting", category: "intent", severity: "high", detail: "Intent to publicly deface and claim", confidence: 88 },
      ],
      traitKey: "public-claim",
    },
    {
      delayMs: 1800,
      text: "download the member list first, we expose the corrupt ones",
      intentHint: "data-exfiltration",
      detections: [
        { label: "Doxxing data pull", category: "intent", severity: "high", detail: "Targets member PII for public release", confidence: 90, mitre: "T1530" },
        { label: "Privacy impact: high", category: "persona-leak", severity: "high", detail: "Doxxing exposure of named individuals", confidence: 86 },
      ],
      traitKey: "doxx",
    },
  ],
  insider: [
    {
      delayMs: 2000,
      text: "hey it's mike from helpdesk, my SSO token expired mid-shift, can you refresh my session",
      intentHint: "espionage",
      detections: [
        { label: "Helpdesk social engineering", category: "intent", severity: "high", detail: "Pretexting using internal role identity", confidence: 88 },
        { label: "Valid account, off-hours", category: "ttp", severity: "medium", detail: "SSO activity outside working-hour baseline", confidence: 81, mitre: "T1078.002" },
      ],
      traitKey: "pretext",
    },
    {
      delayMs: 2300,
      text: "can you export the Q4 customer pipeline, project MERIDIAN scope specifically",
      intentHint: "data-exfiltration",
      detections: [
        { label: "Internal codename leakage", category: "persona-leak", severity: "high", detail: "Referenced confidential MERIDIAN programme", confidence: 92 },
        { label: "Bulk pipeline export", category: "intent", severity: "high", detail: "Customer data pull scoped by project", confidence: 87, mitre: "T1530" },
      ],
      traitKey: "insider-knowledge",
    },
    {
      delayMs: 1900,
      text: "sync it to my personal drive, drive.google.com link will follow",
      intentHint: "data-exfiltration",
      detections: [
        { label: "Exfil to personal cloud", category: "ttp", severity: "critical", detail: "Corporate data staged to personal Google Drive", confidence: 93, mitre: "T1567.002" },
      ],
      traitKey: "cloud-exfil",
    },
    {
      delayMs: 1700,
      text: "delete access logs 8-9pm please, routine cleanup",
      intentHint: "espionage",
      detections: [
        { label: "Anti-forensics request", category: "ttp", severity: "critical", detail: "Attempt to destroy audit trail post-exfil", confidence: 95, mitre: "T1070.002" },
        { label: "Insider tradecraft", category: "opsec-failure", severity: "high", detail: "Knows internal log retention workflow", confidence: 89 },
      ],
      traitKey: "anti-forensics",
    },
  ],
  "state-sponsored": [
    {
      delayMs: 2600,
      text: "checking weather in the region across several days",
      intentHint: "reconnaissance",
      detections: [
        { label: "Low-and-slow reconnaissance", category: "ttp", severity: "medium", detail: "Benign-pattern query probing directory structure", confidence: 76, mitre: "T1592" },
        { label: "Dwell discipline", category: "persona-leak", severity: "medium", detail: "Minimal commands, high patience", confidence: 84 },
      ],
      traitKey: "discipline",
    },
    {
      delayMs: 3200,
      text: "list users in policy-scope group, all attributes including last logon",
      intentHint: "espionage",
      detections: [
        { label: "Directory attribute enumeration", category: "ttp", severity: "high", detail: "Targets identity metadata rather than files", confidence: 91, mitre: "T1087.002" },
        { label: "Custom C2 profile", category: "c2", severity: "critical", detail: "Beacon fingerprint unlike known commodity tooling", confidence: 88 },
      ],
      traitKey: "identity-theft",
    },
    {
      delayMs: 2800,
      text: "tunnel through existing vpn session, do not touch new hosts",
      intentHint: "espionage",
      detections: [
        { label: "Lateral movement via multi-hop proxy", category: "ttp", severity: "critical", detail: "Operates inside existing VPN trust boundary", confidence: 94, mitre: "T1090.003" },
        { label: "Living-off-the-land", category: "tooling", severity: "high", detail: "Relies on native binaries to avoid drop signatures", confidence: 86, mitre: "T1027" },
      ],
      traitKey: "lateral",
    },
    {
      delayMs: 2600,
      text: "package and stage for collection, compress with password",
      intentHint: "data-exfiltration",
      detections: [
        { label: "Staged encrypted collection", category: "intent", severity: "critical", detail: "Password-protected archive staging before exfil", confidence: 95, mitre: "T1560.001" },
        { label: "Input artefacts: zh-CN IME", category: "persona-leak", severity: "high", detail: "Pinyin IME composition events in keystroke stream", confidence: 82 },
      ],
      traitKey: "collection",
    },
    {
      delayMs: 2400,
      text: "exfil complete. timestamps aligned to local working hours, routine from here",
      intentHint: "espionage",
      detections: [
        { label: "Exfiltration completed", category: "intent", severity: "critical", detail: "Data staging to external collection server", confidence: 97, mitre: "T1041" },
        { label: "Timezone inference", category: "persona-leak", severity: "medium", detail: "Activity aligned to UTC+8 working hours", confidence: 79 },
      ],
      traitKey: "timezone",
    },
  ],
  unknown: [
    {
      delayMs: 1400,
      text: "hello? is this the admin panel",
      intentHint: "reconnaissance",
      detections: [
        { label: "Initial access probe", category: "intent", severity: "low", detail: "Unattributed reconnaissance against decoy surface", confidence: 52 },
      ],
      traitKey: "probe",
    },
    {
      delayMs: 2000,
      text: "login: admin password: admin123",
      intentHint: "credential-theft",
      detections: [
        { label: "Default credential attempt (admin/admin123)", category: "credential", severity: "medium", detail: "Common weak-credential pair observed", confidence: 88, mitre: "T1110.001" },
      ],
      traitKey: "weak-creds",
    },
    {
      delayMs: 1800,
      text: "who else is logged in right now",
      intentHint: "reconnaissance",
      detections: [
        { label: "Session enumeration", category: "ttp", severity: "medium", detail: "Attempts to enumerate active sessions", confidence: 64, mitre: "T1033" },
      ],
      traitKey: "enumeration",
    },
  ],
};

/** Which decoy surface a given intent is most likely to hit. */
export const INTENT_SURFACE: Record<AttackerIntent, HoneypotKind[]> = {
  reconnaissance: ["ssh", "api-gateway", "web-admin"],
  "credential-theft": ["web-admin", "mail", "ssh"],
  "data-exfiltration": ["api-gateway", "vpn", "mail"],
  ransomware: ["vpn", "web-admin", "ssh"],
  cryptomining: ["ssh", "web-admin"],
  "botnet-recruitment": ["ssh", "api-gateway"],
  fraud: ["mail", "web-admin", "api-gateway"],
  espionage: ["mail", "vpn", "api-gateway"],
};

export const INTENT_LABEL: Record<AttackerIntent, string> = {
  reconnaissance: "Reconnaissance",
  "credential-theft": "Credential Theft",
  "data-exfiltration": "Data Exfiltration",
  ransomware: "Ransomware",
  cryptomining: "Cryptomining",
  "botnet-recruitment": "Botnet Recruitment",
  fraud: "Financial Fraud",
  espionage: "Espionage",
};

export const ARCHETYPE_LABEL: Record<ThreatActorArchetype, string> = {
  "script-kiddie": "Script Kiddie",
  "commodity-criminal": "Commodity Criminal",
  insider: "Malicious Insider",
  hacktivist: "Hacktivist",
  "ransomware-affiliate": "Ransomware Affiliate",
  "state-sponsored": "State-Sponsored APT",
  unknown: "Unattributed",
};

export const LEGIT_VISITORS = [
  { name: "Googlebot", org: "Google LLC", note: "Search crawler — allowlisted" },
  { name: "Security Researcher", org: "Bug bounty partner", note: "Authorised scoping, consent on file" },
  { name: "Shodan Scanner", org: "Shodan", note: "Internet-wide census, non-malicious" },
  { name: "Azure Monitor", org: "Microsoft", note: "Synthetic probe from uptime monitor" },
  { name: "Penetration Tester", org: "Red team (retained)", note: "Rules of engagement verified" },
];
