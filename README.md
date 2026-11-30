# HONEYNET/OPS — Agentic Honeypot Grid

**An agentic AI-powered network of interactive honeypots for cybercrime suspect identification and profiling.**

HONEYNET/OPS deploys a fleet of instrumented decoy services, each driven by an autonomous
LLM-style deception agent that role-plays a believable insider persona. Adversaries are lured
into extended conversations, and every utterance is mined — in real time — for tooling, TTPs,
crypto wallets, OPSEC failures and behavioural tells. A second agent correlates those artefacts
across sessions into **persistent human-operator dossiers** with an explicit, auditable
attribution confidence, and a third packages the result as **law-enforcement case files**.

Built with **Next.js 15, React 19, TypeScript (strict) and Tailwind CSS v4**, with a Zustand
simulation engine driving live traffic, agent reasoning traces and attribution in the browser.

The interface is set in a **Swiss editorial** register rather than the usual dark-glass
dashboard: hairline rules carry the structure, typography carries the hierarchy, and exactly zero
gradients, glows or rounded cards.

**Palette — dusty purple, charcoal, gold.** Dusty purple `#6D5A8E` leads as the working accent;
gold `#8F6B1C` is the second accent, spent once per screen on the things that matter (proceeds
figures, the referral-threshold note, the guardian sign-off). Charcoal `#26222C` carries all text.
The **light register is the default** — warm ivory paper `#F8F6F3`, chosen so long analyst
sessions stay readable — with a charcoal dusk register one click away. Every text pair passes
WCAG AA in both registers (`dim` was lifted from 3.45:1 to 5.03:1 on light to get there).

**Chennai-anchored.** The grid is run from Chennai, and the map is a **Chennai city plate** rather
than a world map: the Bay of Bengal fills the right edge, the Cooum and Adyar are traced, arterial
roads are hairlines, and eight administrative quarters are drawn as hatched envelopes carrying
their own caseload. Two sensor sites sit physically in the city (SOC-1 command centre, SOC-2 port
sensor).

The plate is a **density drawing**, not an outline map. Deterministic stippling carries the
built-up area — dot density rises toward the centre and thickens along the arterial corridors — so
the city has texture rather than a handful of floating shapes. Quarters are markers on that
texture, sized by engagement volume and coloured by the dominant actor class, with labels pushed
radially outward from the dense core and collision-resolved so the centre never stacks three names.
Everything drawn on land is clipped to the traced shoreline, so nothing spills into the Bay.

Projected plate carrée with the cosine latitude correction at ~20 × 28 km, so the city reads at
true shape, and the 5 km scale bar is derived from the projection rather than eyeballed. The shore,
the Cooum, the Adyar and the Buckingham Canal follow their actual courses; road alignments are
approximate and the UI says so. Sensor coverage rings are real 5 km and 10 km radii.

The plate was checked as a raster in both registers before shipping — a first attempt put the city
in a corner of an empty page with the coastline as a straight diagonal, which looked plausible in
code and wrong on screen.

Everything else follows from the location: the clock is IST throughout, activity profiles bin by
IST hour, sensor sites are Tamil Nadu plus regional, and case files route to CB-CID Cyber Crime
Wing, Greater Chennai Police and district cyber cells.

---

## Quick start

```bash
npm install
npm run dev
```

Open **http://localhost:3000**.

```bash
npm run build && npm start   # production build
npm run typecheck            # strict type check
```

No API keys, database or external services are required — the app ships with a deterministic,
seeded synthetic dataset so every screen is populated on first load.

---

## Why this exists

Traditional honeypots are passive: they log a port scan and a failed password. Modern
adversaries are *interactive* — hands-on-keyboard affiliates, insider threats and APTs who probe,
negotiate and adapt. That interaction is the richest intelligence opportunity in the network, but
it only unlocks if something can hold a conversation convincingly enough to keep them talking.

HONEYNET/OPS flips the model: **the honeypot is an agent.** It doesn't just record the attacker,
it engages, provokes and profiles them.

---

## The agent mesh

| Agent | Role | What it does |
|---|---|---|
| **ORCHESTRA** | Orchestrator | Allocates personas and engagement budget, sequences work, escalates sessions |
| **MIRAGE** | Deception actor | Role-plays a believable insider in real time; improvises inside guardrails |
| **PROFILER** | Behavioural analyst | Extracts skill, intent, locale, cadence and traits from every utterance |
| **NEXUS** | Correlator | Clusters sessions into persistent operators using tooling/wallet/cadence pivots |
| **SENTRY** | Threat intel | Enriches with MITRE ATT&CK, ASN reputation, sanctions screening |
| **GUARDIAN** | Safety & legal | Blocks allowlisted traffic, enforces scope, redacts PII, seals evidence |

In the UI, each agent exposes its **live reasoning trace**, autonomy level and accuracy.

---

## Screens

| Route | Purpose |
|---|---|
| `/` | Mission control — KPIs, global attack map, top actors, live stream |
| `/honeypots` | Decoy fleet — persona health, deception fidelity, inbound probe log |
| `/sessions` | **Engagement console** — read the transcript, see detections form, inject turns |
| `/suspects` | **Suspect dossiers** — attribution, behavioural traits, confidence factors |
| `/agents` | Agent mesh — reasoning traces, autonomy policy, collaboration graph |
| `/campaigns` | Correlated multi-session adversary operations |
| `/cases` | Law-enforcement case files with exportable evidence packages |
| `/intel` | Threat geography, hostile ASNs, MITRE coverage, crypto-crime watchlist |
| — | All timestamps IST · command centre Chennai · TN jurisdictions on cases |
| `/audit` | Hash-chained audit trail of every agent decision |
| `/settings` | Rules of engagement, autonomy limits, simulation control |

### Design system

| Decision | Choice | Why |
|---|---|---|
| Structure | 1px hairline rules, not cards or shadows | Rules carry data; boxes frame it (and read as template) |
| Corners | 2px, and only where a control needs an edge | Rounded corners are a softening this system refuses |
| Type | One grotesque (Geist) + one mono (Geist Mono) for numerals | Hierarchy from size and weight, never colour |
| Colour | Charcoal ink on ivory paper; dusty purple + gold accents | Purple for action, gold reserved for consequence |
| Map | Chennai city plate — coast, rivers, arterials, quarters | Local caseload, not a world feed; no globe needed |
| Severity | Oxide pigments (crimson → clay → ochre → slate-sage) | Survives monochrome exports and colour-blind review |
| Density | Overview is a fixed one-screen grid: four columns, every panel a fixed-height list with hidden overflow | The page shape must not change as the simulation grows |
| Density | Generous grouping, no rule on every row | A hairline between every row is a mesh, not a hierarchy |
| Labels | Plain sentence-case text; mono reserved for numerals | Micro-labels everywhere flatten the page |
| Motion | 90ms colour transitions, one pulsing ink dot | Calm realtime; disabled under `prefers-reduced-motion` |
| Chrome | Persistent 196px left rail: wordmark, live state, grouped nav, register. Mobile keeps a 44px bar | Ten destinations need a map, not a row of tabs |
| Modes | Light default, dusk optional; segmented Day/Dusk control in the masthead and under Controls | No flash; light chosen for long sessions |
| Time | IST (`Asia/Kolkata`) everywhere | Fixed +05:30 — exact, and no hydration drift |

**Navigation.** A persistent sidebar groups the ten surfaces by intent — *Watch*
(overview, fleet, engagements), *Investigate* (dossiers, cases, campaigns),
*Understand* (agents, intel, audit), *Administer* (controls) — with the live
count and open-dossier count inline. The rail carries the Day/Dusk register at its
foot. Below `lg` it collapses to a 44px bar with the same destinations in a
shadcn dropdown.

**shadcn/ui.** The interactive primitives are shadcn components in
`src/components/ui` (`button`, `dropdown-menu`, `separator`), installed from source
rather than referenced as a package, with `components.json` configured for the
`new-york` style and `@/components` aliases. Their variants map onto this project's
tokens instead of shadcn's default neutral scale, so they inherit the paper/ink,
purple and gold palette without a second theme layer.

Tokens live in `src/app/globals.css`; the primitives in `src/components/ui/primitives.tsx`
(`Head`, `Stat`, `Figure`, `Rule`, `Chips`, `Tabs`, `Def`, `Page`, `Hero`) are the whole
vocabulary.

**Restraint rules** — the discipline that keeps it quiet:

1. **One idea per band.** A section gets one heading and one job; no competing charts beside it.
2. **Whitespace before rules.** Separate groups with space; use a hairline only where two things
   would otherwise collide. Section bands get a rule; individual rows do not.
3. **No index numbers.** Chapter numerals on every section are decoration, not navigation.
4. **Labels are prose, not capsules.** Sentence case at 11px reads better than 9px uppercase
   tracked mono. Mono is for numerals you scan in a column.
5. **One accent moment per viewport.** If the accent appears three times, it means nothing.
6. **Colour never carries meaning alone.** Severity always has a text label beside the pigment.

### Interactive highlights

- **Live engagement console** (`/sessions`) — the transcript streams in real time. You can
  *direct the deception agent mid-engagement* or *simulate the next adversary turn* and watch
  the profiler re-score the session.
- **Attribution, not magic** — every dossier shows a **confidence factor breakdown** (tooling
  match, keystroke cadence, locale bundle, infrastructure reuse, wallet linkage) so an
  investigator can audit exactly why the link was made.
- **Suspect identification** — callsigns, aliases, estimated origin/timezone, activity-hour
  profile, input-artefact fingerprint (e.g. Pinyin IME, ЙЦУКЕН layout residuals).
- **Case export** — downloads a JSON evidentiary package with subject artefacts and integrity
  notice.
- **Pause / speed control** — freeze the grid or run it at 0.5×–4× from the top bar.

---

## How attribution works

Each session yields a **fingerprint bundle**:

- `toolHash` — deterministic hash of the observed tooling/TTP bundle
- tooling versions, MITRE ATT&CK technique IDs, C2 indicators
- crypto wallet addresses (Monero / USDT-TRC20 / BTC / ETH)
- anonymiser class (Tor / VPN / residential proxy / none)
- locale + keyboard/IME input artefacts
- keystroke cadence and typo rate telemetry

Sessions are clustered when bundles collide. Confidence is a weighted combination of the factors
above plus behavioural consistency across repeated engagements — capped, never binary, and
always explained in the UI. A single, unlinked session is explicitly marked **unattributed**.

---

## Project structure

```
src/
├── app/
│   ├── layout.tsx              # shell: sidebar, topbar, sim engine, toaster
│   ├── page.tsx                # mission control
│   ├── honeypots/ sessions/ suspects/ agents/
│   ├── campaigns/ cases/ intel/ audit/ settings/
│   └── api/health/ api/dataset/ # JSON endpoints (verifiable without a browser)
├── components/
│   ├── shell/                  # Sidebar, Topbar, SimEngine, Toaster
│   ├── ui/                     # primitives: Panel, Meter, Radial, charts, Boot
│   ├── Cards.tsx               # shared rows/stat/event components
│   ├── WorldMap.tsx            # SVG world map w/ d3-geo projection + attack arcs
│   └── EngagementConsole.tsx   # the interactive honeypot chat console
├── data/
│   ├── attacks.ts              # archetypes, behaviour scripts, intents
│   └── geo.ts                  # attacker egress nodes + sensor sites
└── lib/
    ├── types.ts                # domain model
    ├── generator.ts            # seeded dataset synthesis + scoring
    ├── store.ts                # Zustand simulation engine
    ├── network.ts random.ts    # IP/fingerprint synthesis, deterministic PRNG
    └── utils.ts
```

### Adding a new adversary archetype

1. Add an entry to `ARCHETYPES` in `src/data/attacks.ts` (skill, intents, tooling, TTPs, locales).
2. Add a behaviour script to `ATTACK_SCRIPTS` — each step declares the detections it reveals.
3. That's it. The generator, profiler scoring, UI filters and campaigns pick it up automatically.

---

## API

| Endpoint | Description |
|---|---|
| `GET /api/health` | Liveness, agent roster, guardian state |
| `GET /api/dataset` | Full seeded dataset (10k-ish JSON: services, sessions, dossiers, cases) |

---

## Safety & legal posture

This is a **defensive, demonstration** system. The decoy agents may misdirect, delay and
role-play, but by design **never** threaten, extort, insult or provide capability uplift. The
`GUARDIAN` agent models the enforcement of those constraints, along with scope checks for
allowlisted researchers and PII redaction on export.

> ⚠️ **All suspects, IP addresses, wallet addresses, org names and conversations in this build are
> synthetic** and generated for demonstration. Attribution outputs are assessments, not verdicts.
> Deploying deception infrastructure against real systems requires legal authorisation in your
> jurisdiction.

To wire in a real LLM, replace the deterministic reply policy in `src/lib/generator.ts`
(`deceptionReply`) and the live path in `src/lib/store.ts` (`tick`) with a call to your model of
choice, keeping the `Detection` extraction contract. Persona prompts live per service in
`SERVICE_TEMPLATES`.

---

## Tech stack

Next.js 15 (App Router) · React 19 · TypeScript strict · Tailwind CSS v4 · Zustand ·
lucide-react · d3-geo + world-atlas (real country geometry) · Geist fonts.
