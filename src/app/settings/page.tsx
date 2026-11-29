"use client";

import { useState } from "react";
import { useRegister } from "@/lib/useRegister";
import { useHoneypot } from "@/lib/store";
import { Btn, Def, Dot, Head, Rule, Stat, Tag } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

function Toggle({
  checked,
  onChange,
  danger,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  danger?: boolean;
}) {
  return (
    <button
      onClick={() => onChange(!checked)}
      role="switch"
      aria-checked={checked}
      className={cn(
        "relative h-[18px] w-8 border transition-colors",
        checked ? (danger ? "border-crit bg-crit" : "border-ink bg-ink") : "border-rule-strong bg-transparent",
      )}
    >
      <span
        className={cn(
          "absolute top-[2px] size-[12px] transition-all",
          checked
            ? cn("right-[2px]", danger ? "bg-paper" : "bg-paper")
            : "left-[2px] bg-rule-strong",
        )}
      />
    </button>
  );
}

function Row({
  title,
  desc,
  children,
  danger,
}: {
  title: string;
  desc: string;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-4 border-b border-rule px-6 py-3 last:border-0">
      <div className="min-w-0">
        <p className={cn("text-[11.5px] font-medium", danger ? "text-crit" : "text-ink")}>{title}</p>
        <p className="mt-0.5 text-[10px] leading-relaxed text-dim">{desc}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function RegisterControl() {
  const { register, set } = useRegister();
  const options = [
    {
      id: "light" as const,
      label: "Day register",
      note: "Warm ivory paper, charcoal ink. The default — chosen so long analyst sessions stay readable in a bright room.",
    },
    {
      id: "dark" as const,
      label: "Dusk register",
      note: "Charcoal ground with the inks lifted for contrast. Same rules and accents, judged against a darker surface.",
    },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {options.map((o) => {
        const active = register === o.id;
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => set(o.id)}
            aria-pressed={active}
            className={cn(
              "border px-3 py-2.5 text-left transition-colors",
              active ? "border-ink bg-surface-2" : "border-rule hover:border-rule-strong",
            )}
          >
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "flex size-3.5 items-center justify-center rounded-full border",
                  active ? "border-ink" : "border-rule-strong",
                )}
              >
                {active ? <span className="size-1.5 rounded-full bg-accent" /> : null}
              </span>
              <span className="text-[11.5px] text-ink">{o.label}</span>
              {active ? <span className="tnum ml-auto text-[10px] text-dim">active</span> : null}
            </div>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-dim">{o.note}</p>
          </button>
        );
      })}
    </div>
  );
}

export default function Controls() {
  const settings = useHoneypot((s) => s.settings);
  const patch = useHoneypot((s) => s.patchSettings);
  const togglePause = useHoneypot((s) => s.togglePause);
  const agents = useHoneypot((s) => s.agents);
  const [reset, setReset] = useState(false);

  return (
    <div>
      <section className="flex flex-wrap items-end justify-between gap-6 px-6 pb-8 pt-10 lg:px-10">
        <div>
          <p className="text-[11px] text-dim">Controls</p>
          <h1 className="headline mt-3 text-[30px] lg:text-[36px]">
            Rules of engagement
          </h1>
          <p className="mt-3 max-w-lg text-[12.5px] leading-relaxed text-muted">
            Deception is a capability you grant, not a default. These are the limits the fleet
            operates under — and the switch that stops it.
          </p>
        </div>
        <div className="grid grid-cols-3 divide-x divide-rule border border-rule">
          <Stat label="Grid" value={settings.paused ? "held" : "live"} tone={settings.paused ? "med" : "ok"} className="border-l-0 px-3 py-2" />
          <Stat label="Cadence" value={`${settings.speed}×`} className="px-3 py-2" />
          <Stat label="Guardian" value={settings.engageLegit ? "override" : "on"} tone={settings.engageLegit ? "crit" : "ok"} className="px-3 py-2" />
        </div>
      </section>

      <section className="grid border-b border-rule lg:grid-cols-2">
        <div className="border-b border-rule lg:border-b-0 lg:border-r">
          <Head title="Simulation" meta="cadence and playback" />
          <Row title="Grid state" desc="Pausing freezes intrusion generation and all agent ticks.">
            <Btn onClick={togglePause} tone={settings.paused ? "solid" : "ghost"}>
              {settings.paused ? "Resume" : "Hold"}
            </Btn>
          </Row>
          <Row title="Event cadence" desc="Multiplier applied to intrusion spawn and reasoning ticks.">
            <div className="flex border border-rule">
              {([0.5, 1, 2, 4] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => patch({ speed: v })}
                  className={cn(
                    "border-r border-rule px-2 py-1 text-[10.5px] last:border-0",
                    settings.speed === v ? "bg-ink text-paper" : "text-dim hover:text-ink",
                  )}
                >
                  {v}×
                </button>
              ))}
            </div>
          </Row>
          <Row title="Show agent reasoning" desc="Surface the internal monologue in traces.">
            <Toggle checked={settings.showThoughts} onChange={(v) => patch({ showThoughts: v })} />
          </Row>
          <Row title="Reset demonstration data" desc="Restore the seeded dataset and clear live engagements.">
            <Btn
              onClick={() => {
                setReset(true);
                setTimeout(() => window.location.reload(), 500);
              }}
            >
              {reset ? "Reloading" : "Reset"}
            </Btn>
          </Row>
        </div>

        <div>
          <Head title="Deception limits" meta="what decoys may do" />
          <Row title="Auto-create case files" desc="Open a package when attribution confidence exceeds 80%.">
            <Toggle checked={settings.autoCase} onChange={(v) => patch({ autoCase: v })} />
          </Row>
          <Row title="Redact third-party PII" desc="Strip bystander identifiers from transcripts at export.">
            <Toggle checked={settings.redactPii} onChange={(v) => patch({ redactPii: v })} />
          </Row>
          <Row
            title="Engage allowlisted visitors"
            desc="Disables guardian scope checks. Authorised researchers would be deceived — not recommended."
            danger
          >
            <Toggle checked={settings.engageLegit} onChange={(v) => patch({ engageLegit: v })} danger />
          </Row>
          {settings.engageLegit ? (
            <div className="border-b border-rule bg-crit/10 px-6 py-2.5">
              <p className="flex items-center gap-1.5">
                <Dot tone="crit" pulse />
                <span className="text-[10.5px] text-crit">Scope override active</span>
              </p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-crit">
                Penetration testers and authorised researchers may be deceived. Guardian has flagged
                this state for review; a supervisor should confirm within the hour.
              </p>
            </div>
          ) : null}
          <div className="px-6 py-2.5">
            <Def k="Non-coercion" v="enforced" mono={false} />
            <Def k="No capability uplift" v="enforced" mono={false} />
            <Def k="Rate limit / source" v="40 msg/h" />
            <Def k="Max engagement" v="45 min" />
          </div>
        </div>
      </section>

      <section className="border-b border-rule">
        <Head title="Autonomy caps" meta="per-agent ceiling on unsupervised action" />
        <table className="w-full">
          <thead className="border-b border-rule">
            <tr>
              {["Agent", "Role", "Autonomy", "Ceiling", "State"].map((h, i) => (
                <th key={h} className={cn("text-[10.5px] px-3.5 py-1.5 text-left font-medium", i === 3 && "hidden sm:table-cell")}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {agents.map((a, i) => {
              const cap = Math.min(100, a.autonomy + (i % 3) * 4);
              return (
                <tr key={a.id} className="border-b border-rule last:border-0 hover:bg-surface-2">
                  <td className="tnum px-3.5 py-2 text-[10.5px] font-medium text-ink">{a.name}</td>
                  <td className="px-3.5 py-2 text-[10px] text-muted">{a.role}</td>
                  <td className="px-3.5 py-2">
                    <div className="w-28"><Rule value={cap} tone={cap > 90 ? "crit" : cap > 75 ? "med" : "ok"} /></div>
                  </td>
                  <td className="hidden px-3.5 py-2 sm:table-cell">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={cap}
                      readOnly
                      className="h-[3px] w-32 cursor-not-allowed appearance-none bg-rule accent-[var(--accent)]"
                      aria-label={`${a.name} autonomy ceiling`}
                    />
                  </td>
                  <td className="px-3.5 py-2">
                    <Tag tone={cap > 90 ? "crit" : cap > 75 ? "med" : "ok"}>
                      {cap > 90 ? "high trust" : cap > 75 ? "supervised" : "restricted"}
                    </Tag>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className="border-b border-rule">
        <Head title="Appearance" meta="colour register and time base" />
        <div className="px-6 pb-6 pt-1">
          <RegisterControl />
        </div>
      </section>

      <section className="grid lg:grid-cols-2">
        <div className="border-b border-rule px-6 py-4 lg:border-b-0 lg:border-r">
          <p className="text-[10.5px] text-dim">Legal posture</p>
          <div className="mt-2 space-y-2 text-[10.5px] leading-relaxed text-muted">
            <p>
              The grid is <span className="text-ink">defensive-only</span>. Decoy agents may misdirect,
              delay and role-play, but never threaten, extort, or offer capability uplift. No payload
              is executed; no third-party system is touched.
            </p>
            <p>
              Attribution outputs are <span className="text-ink">assessments, not verdicts</span>.
              Every dossier states confidence explicitly and ships with a factor breakdown so a human
              investigator can audit the reasoning.
            </p>
          </div>
        </div>
        <div className="px-6 py-4">
          <p className="text-[10.5px] text-dim">Build profile</p>
          <div className="mt-2">
            <Def k="Application" v="HONEYNET/OPS v1.0.0 · Chennai" />
            <Def k="Framework" v="Next 15 / React 19 / TS" mono={false} />
            <Def k="State" v="Zustand engine" mono={false} />
            <Def k="Data mode" v="seeded synthetic" mono={false} />
            <Def k="Deception" v="deterministic policy" mono={false} />
          </div>
          <div className="mt-2 border-l-2 border-accent bg-accent/5 py-1.5 pl-2.5">
            <p className="text-[10.5px] leading-relaxed text-muted">
              Demonstration build. Every suspect, wallet, IP and conversation is fabricated. Not for
              operational use without legal authorisation.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
