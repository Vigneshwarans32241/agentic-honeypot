"use client";

import { useState } from "react";
import {
  AlertTriangle,
  BookLock,
  Gauge,
  RefreshCcw,
  ShieldCheck,
  Sliders,
  Users,
} from "lucide-react";
import { useHoneypot } from "@/lib/store";
import { Badge, KV, Panel, PanelHeader, Segmented } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

function Switch({
  checked,
  onChange,
  tone = "accent",
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  tone?: "accent" | "ok" | "warn" | "danger";
}) {
  const active = {
    accent: "bg-accent",
    ok: "bg-emerald-400",
    warn: "bg-amber-400",
    danger: "bg-rose-400",
  }[tone];
  return (
    <button
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-5 w-9 shrink-0 rounded-full border transition-colors",
        checked ? cn(active, "border-transparent") : "border-hair bg-white/[0.05]",
      )}
      role="switch"
      aria-checked={checked}
    >
      <span
        className={cn(
          "absolute top-0.5 size-3.5 rounded-full bg-white shadow transition-transform",
          checked ? "translate-x-[18px]" : "translate-x-0.5",
        )}
      />
    </button>
  );
}

export default function SettingsPage() {
  const settings = useHoneypot((s) => s.settings);
  const patch = useHoneypot((s) => s.patchSettings);
  const setSpeed = useHoneypot((s) => s.setSpeed);
  const togglePause = useHoneypot((s) => s.togglePause);
  const agents = useHoneypot((s) => s.agents);
  const [reset, setReset] = useState(false);

  return (
    <div className="space-y-4 p-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader title="Simulation control" subtitle="Event cadence and playback" icon={<Gauge />} />
          <div className="divide-y divide-hair/60">
            <Row title="Simulation state" desc="Pause freezes all live intrusion generation and agent ticks.">
              <button
                onClick={togglePause}
                className={cn(
                  "rounded-lg border px-2.5 py-1.5 text-[10.5px] font-medium transition-colors",
                  settings.paused
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : "border-amber-500/30 bg-amber-500/10 text-amber-300",
                )}
              >
                {settings.paused ? "Resume" : "Pause"}
              </button>
            </Row>
            <Row title="Event speed" desc="Multiplier applied to intrusion spawn and reasoning ticks.">
              <Segmented
                value={String(settings.speed) as "0.5" | "1" | "2" | "4"}
                onChange={(v) => setSpeed(Number(v) as 0.5 | 1 | 2 | 4)}
                options={[
                  { value: "0.5", label: "0.5×" },
                  { value: "1", label: "1×" },
                  { value: "2", label: "2×" },
                  { value: "4", label: "4×" },
                ]}
              />
            </Row>
            <Row title="Show agent reasoning" desc="Display the internal monologue of each agent in traces.">
              <Switch checked={settings.showThoughts} onChange={(v) => patch({ showThoughts: v })} />
            </Row>
            <Row title="Reset demonstration data" desc="Restore the seeded dataset and clear live engagements.">
              <button
                onClick={() => {
                  setReset(true);
                  setTimeout(() => window.location.reload(), 600);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-hair bg-white/[0.03] px-2.5 py-1.5 text-[10.5px] text-muted transition-colors hover:text-ink"
              >
                <RefreshCcw className={cn("size-3", reset && "animate-spin")} />
                {reset ? "Reloading…" : "Reset"}
              </button>
            </Row>
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Rules of engagement" subtitle="What the decoys are permitted to do" icon={<BookLock />} />
          <div className="divide-y divide-hair/60">
            <Row title="Auto-create case files" desc="Open an evidentiary package when attribution confidence exceeds 80%.">
              <Switch checked={settings.autoCase} onChange={(v) => patch({ autoCase: v })} tone="ok" />
            </Row>
            <Row title="Redact third-party PII" desc="Strip bystander identifiers from transcripts at export time.">
              <Switch checked={settings.redactPii} onChange={(v) => patch({ redactPii: v })} tone="ok" />
            </Row>
            <Row
              title="Engage allowlisted visitors"
              desc="Disables GUARDIAN scope checks. Legitimate researchers would be deceived — not recommended."
            >
              <Switch checked={settings.engageLegit} onChange={(v) => patch({ engageLegit: v })} tone="danger" />
            </Row>
          </div>
          {settings.engageLegit ? (
            <div className="flex items-start gap-2 border-t border-rose-500/20 bg-rose-500/[0.06] px-3.5 py-2.5">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-rose-300" />
              <p className="text-[10px] leading-snug text-rose-200">
                Scope override active. Penetration testers and authorised researchers may be deceived. GUARDIAN has
                flagged this state for review.
              </p>
            </div>
          ) : null}
        </Panel>
      </div>

      <Panel>
        <PanelHeader title="Agent autonomy limits" subtitle="Cap how much each agent may act without human approval" icon={<Sliders />} />
        <div className="grid grid-cols-1 divide-y divide-hair/60 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-3">
          {agents.map((a, i) => {
            const cap = Math.min(100, a.autonomy + (i % 3) * 4);
            return (
              <div key={a.id} className="border-hair/60 px-4 py-3 sm:border-r">
                <div className="flex items-center gap-2">
                  <span className="mono text-[11px] font-semibold text-ink">{a.name}</span>
                  <Badge tone={cap > 90 ? "danger" : cap > 75 ? "warn" : "ok"} className="ml-auto text-[8.5px]">
                    {cap > 90 ? "high trust" : cap > 75 ? "supervised" : "restricted"}
                  </Badge>
                </div>
                <p className="mt-0.5 text-[9.5px] text-dim">{a.description.slice(0, 68)}…</p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="mono w-8 text-[10px] text-muted">{cap}%</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={cap}
                    readOnly
                    className="h-1 w-full cursor-not-allowed appearance-none rounded-full bg-white/10 accent-cyan-400"
                    aria-label={`${a.name} autonomy limit`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader title="Legal posture" subtitle="Engagement doctrine in plain language" icon={<ShieldCheck />} />
          <div className="space-y-2 p-3.5 text-[10.5px] leading-relaxed text-dim">
            <p>
              The honeypot grid is <span className="text-ink">defensive-only</span>. Decoy agents may misdirect,
              delay and role-play, but never threaten, extort, or offer capability uplift. No payload is executed;
              no third-party system is touched.
            </p>
            <p>
              Attribution outputs are <span className="text-ink">assessments, not verdicts</span>. Every dossier
              states confidence explicitly and ships with a factor breakdown so a human investigator can audit the
              reasoning.
            </p>
            <p>
              Evidence is retained under a defined schedule, exported only in redacted form, and referred to a named
              jurisdiction only after GUARDIAN review.
            </p>
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="System profile" subtitle="Build and environment" icon={<Users />} />
          <div className="px-3.5 pb-2 pt-1">
            <KV k="Application" v="HONEYNET/OPS v1.0.0" mono />
            <KV k="Framework" v="Next.js 15 · React 19 · TypeScript" />
            <KV k="State" v="Zustand simulation engine" />
            <KV k="Charts / map" v="Custom SVG · d3-geo · world-atlas" />
            <KV k="Deception stack" v="Pluggable LLM agent interface (demo: deterministic policies)" />
            <KV k="Data mode" v="Seeded synthetic dataset (no live traffic)" />
            <KV k="Guardian" v="enabled · scope + safety enforcement" mono />
          </div>
          <div className="mx-3.5 mb-3 rounded-lg border border-amber-500/20 bg-amber-500/[0.06] px-2.5 py-2">
            <p className="text-[10px] leading-snug text-amber-200">
              Demonstration build. All suspects, wallets, IPs and conversations are synthetic. Not for operational
              use against real systems without legal authorisation.
            </p>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function Row({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-4 px-3.5 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-[11.5px] font-medium text-ink">{title}</p>
        <p className="mt-0.5 text-[10px] leading-snug text-dim">{desc}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}
