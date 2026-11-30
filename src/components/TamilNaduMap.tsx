"use client";

import { useMemo, useState } from "react";
import type { ThreatActorArchetype } from "@/lib/types";
import type { Severity } from "@/lib/types";
import districtGeo from "@/data/tn-districts.json";
import neighbourGeo from "@/data/tn-neighbours.json";
import { ARCHETYPE_LABEL } from "@/data/attacks";
import { TN_CITIES, TN_SENSORS, TN_DISTRICT_LOAD } from "@/data/tamilnadu";
import { cn } from "@/lib/utils";

/* ==================================================================
   Tamil Nadu plate.

   Real geography: the 30 district boundaries are drawn from a public
   GeoJSON extract, simplified to ~4.5k vertices and shipped as a static
   import, so the state has its actual shape — the Kanyakumari taper,
   the Coromandel coast, the Western Ghats border, the Point Calimere
   hook. Districts carry the caseload as a choropleth; the city layer
   sits on top in the accent inks.

   Projection: Mercator in longitude with a cosine-latitude correction
   about the state's mid-latitude, which is close enough to equidistant
   for a single-state figure and keeps the shape honest.
   ================================================================== */

type District = { name: string; centre: [number, number]; rings: [number, number][][] };
type Neighbour = { name: string; rings: [number, number][][] };

const DISTRICTS = districtGeo as District[];
const NEIGHBOURS = neighbourGeo as Neighbour[];

const W = 620;
const H = 860;
const PAD = 26;

// Bounds around the state, with a margin for the neighbour wash.
const BOUNDS: [number, number, number, number] = [75.95, 7.98, 80.55, 13.70];
const [LON_W, LAT_S, LON_E, LAT_N] = BOUNDS;
const LAT_MID = (LAT_S + LAT_N) / 2;
const LON_SCALE = Math.cos((LAT_MID * Math.PI) / 180);

const PLOT_W = W - PAD * 2;
const PLOT_H = H - PAD * 2;
const SPAN_X = (LON_E - LON_W) * LON_SCALE;
const SPAN_Y = LAT_N - LAT_S;
const SCALE = Math.min(PLOT_W / SPAN_X, PLOT_H / SPAN_Y);
const DRAW_W = SPAN_X * SCALE;
const DRAW_H = SPAN_Y * SCALE;
const OFF_X = PAD + (PLOT_W - DRAW_W) / 2;
const OFF_Y = PAD + (PLOT_H - DRAW_H) / 2;

/** 1 deg latitude ≈ 111.32 km; at this scale that is the plate's ruler. */
const KM_PER_PX = 111.32 / SCALE;

function project(lng: number, lat: number): [number, number] {
  return [OFF_X + (lng - LON_W) * LON_SCALE * SCALE, OFF_Y + (LAT_N - lat) * SCALE];
}

function ringsToPath(rings: [number, number][][]): string {
  return rings
    .map((r) => {
      const pts = r.map(([lng, lat]) => project(lng, lat));
      if (!pts.length) return "";
      return (
        `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}` +
        pts
          .slice(1)
          .map((p) => `L${p[0].toFixed(1)},${p[1].toFixed(1)}`)
          .join("") +
        "Z"
      );
    })
    .join("");
}

/** Choropleth ramp: quiet sand → gold → rust as caseload climbs. */
const RAMP = ["fill-surface-2", "fill-gold-soft", "fill-gold", "fill-high", "fill-crit"] as const;
const RAMP_OPACITY = [0.85, 1, 0.3, 0.36, 0.42];

export interface DistrictDatum {
  name: string;
  cases: number;
  sessions: number;
  archetype: ThreatActorArchetype;
}

const CITY_BY_NAME = new Map(TN_CITIES.map((c) => [c.name, c]));

export function TamilNaduMap({
  districts,
  className,
  compact = false,
  hideKey = false,
  fitAvailable = false,
  activeCity,
  onSelectCity,
}: {
  districts: DistrictDatum[];
  className?: string;
  compact?: boolean;
  hideKey?: boolean;
  /** Fill the available box instead of holding a fixed aspect ratio. */
  fitAvailable?: boolean;
  activeCity?: string | null;
  onSelectCity?: (name: string) => void;
}) {
  const [hovered, setHovered] = useState<string | null>(null);

  const byName = useMemo(
    () => new Map(districts.map((d) => [d.name.toLowerCase(), d])),
    [districts],
  );
  const maxCases = Math.max(1, ...districts.map((d) => d.cases));
  const totalCases = districts.reduce((a, d) => a + d.cases, 0);

  const hoveredDistrict = hovered ? byName.get(hovered.toLowerCase()) : null;
  const hoveredCity = hovered ? CITY_BY_NAME.get(hovered) : null;
  const active = activeCity ?? null;

  /** Districts that actually report a caseload get labelled. */
  const labelled = useMemo(
    () =>
      districts
        .filter((d) => d.cases > 0)
        .sort((a, b) => b.cases - a.cases)
        .slice(0, 12),
    [districts],
  );

  const boundsPath = useMemo(
    () => `M${PAD},${PAD} H${W - PAD} V${H - PAD} H${PAD} Z`,
    [],
  );

  return (
    <div
      className={cn(
        "relative",
        fitAvailable && "flex min-h-0 flex-1 flex-col",
        className,
      )}
    >
      <div
        className={cn(
          "flex",
          compact ? "gap-3" : "gap-6",
          fitAvailable ? "min-h-0 flex-1 flex-col justify-start" : "flex-col lg:flex-row",
        )}
      >
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className={cn(
            "w-full",
            fitAvailable
              ? "mx-auto block h-full max-h-full w-auto max-w-full"
              : compact
                ? "shrink-0 self-start max-w-[300px]"
                : "shrink-0 self-start max-w-[430px]",
          )}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="Tamil Nadu plate: caseload by district, decoy sensors and egress cities"
        >
          <defs>
            <clipPath id="tn-frame">
              <path d={boundsPath} />
            </clipPath>
          </defs>

          <g clipPath="url(#tn-frame)">
            {/* the Bay: sea first, so every landmass sits on top of water */}
            <rect x={0} y={0} width={W} height={H} className="fill-water" />
            {/* neighbouring states, as a faint land wash beyond the border */}
            <g className="fill-surface-3" opacity="0.9">
              {NEIGHBOURS.map((n) => (
                <path key={n.name} d={ringsToPath(n.rings)} />
              ))}
            </g>
            <g className="stroke-rule-strong" fill="none" strokeWidth="0.5" opacity="0.7">
              {NEIGHBOURS.map((n) => (
                <path key={`s-${n.name}`} d={ringsToPath(n.rings)} />
              ))}
            </g>

            {/* the state: district choropleth */}
            <g>
              {DISTRICTS.map((d) => {
                const datum = byName.get(d.name.toLowerCase());
                const cases = datum?.cases ?? 0;
                const t = cases / maxCases;
                const step =
                  cases === 0 ? 0 : t > 0.66 ? 4 : t > 0.34 ? 3 : t > 0.12 ? 2 : 1;
                const hot =
                  hovered?.toLowerCase() === d.name.toLowerCase() ||
                  (hoveredCity && hoveredCity.district.toLowerCase() === d.name.toLowerCase());
                return (
                  <path
                    key={d.name}
                    d={ringsToPath(d.rings)}
                    className={cn(
                      RAMP[step],
                      "stroke-ink transition-[fill-opacity] duration-150",
                    )}
                    fillOpacity={hot ? Math.min(1, RAMP_OPACITY[step] + 0.28) : RAMP_OPACITY[step]}
                    strokeWidth={hot ? 1.1 : 0.45}
                    strokeOpacity={hot ? 0.85 : 0.24}
                    onMouseEnter={() => setHovered(d.name)}
                    onMouseLeave={() => setHovered(null)}
                  />
                );
              })}
            </g>

            {/* state outline on top, so the silhouette is crisp */}
            <g className="stroke-ink opacity-45" fill="none" strokeWidth="1">
              {DISTRICTS.map((d) => (
                <path key={`o-${d.name}`} d={ringsToPath(d.rings)} />
              ))}
            </g>

            {/* sensor links: Coimbatore and Madurai reach the Chennai command centre */}
            <g>
              {TN_SENSORS.filter((s) => s.role !== "hq").map((s) => {
                const [x1, y1] = project(s.lng, s.lat);
                const [x2, y2] = project(80.2707, 13.0827);
                const mx = (x1 + x2) / 2 + (y2 - y1) * 0.1;
                const my = (y1 + y2) / 2 - (x2 - x1) * 0.1;
                return (
                  <path
                    key={s.id}
                    d={`M${x1.toFixed(1)},${y1.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`}
                    fill="none"
                    className="stroke-gold"
                    strokeWidth="0.85"
                    opacity="0.75"
                    strokeDasharray="2 3"
                  />
                );
              })}
            </g>

            {/* egress cities with any activity */}
            <g>
              {TN_CITIES.map((c) => {
                const isActive =
                  active === c.name || hovered === c.name;
                const [x, y] = project(c.lng, c.lat);
                const r = 1.6 + c.weight * 0.55;
                return (
                  <g
                    key={c.name}
                    onMouseEnter={() => setHovered(c.name)}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => onSelectCity?.(c.name)}
                    className={cn(onSelectCity && "cursor-pointer")}
                  >
                    <circle cx={x} cy={y} r={r + 6} fill="transparent" />
                    <circle
                      cx={x}
                      cy={y}
                      r={r}
                      className={cn(isActive ? "fill-ink" : "fill-accent")}
                      opacity={isActive ? 1 : 0.8}
                    />
                    {isActive ? (
                      <circle cx={x} cy={y} r={r + 3} fill="none" className="stroke-ink" strokeWidth="0.8" />
                    ) : null}
                  </g>
                );
              })}
            </g>

            {/* sensors */}
            {TN_SENSORS.map((s) => {
              const [x, y] = project(s.lng, s.lat);
              const isHq = s.role === "hq";
              const r = isHq ? 4.4 : 3.4;
              return (
                <g key={s.id}>
                  {isHq ? (
                    <circle
                      cx={x}
                      cy={y}
                      r={9}
                      fill="none"
                      className="stroke-gold"
                      strokeWidth="0.8"
                      opacity="0.7"
                    />
                  ) : null}
                  <rect
                    x={x - r}
                    y={y - r}
                    width={r * 2}
                    height={r * 2}
                    className="fill-paper stroke-ink"
                    strokeWidth="1.1"
                  />
                  <rect
                    x={x - r * 0.36}
                    y={y - r * 0.36}
                    width={r * 0.72}
                    height={r * 0.72}
                    className="fill-ink"
                  />
                </g>
              );
            })}

            {/* district labels for the reporting districts */}
            <g>
              {labelled.map((d) => {
                const geo = DISTRICTS.find((x) => x.name.toLowerCase() === d.name.toLowerCase());
                if (!geo) return null;
                const [x, y] = project(geo.centre[0], geo.centre[1]);
                const hot = hovered?.toLowerCase() === d.name.toLowerCase();
                return (
                  <text
                    key={d.name}
                    x={x}
                    y={y}
                    textAnchor="middle"
                    className={hot ? "fill-ink" : "fill-ink"}
                    style={{
                      fontSize: 8.5,
                      fontFamily: "var(--font-mono)",
                      letterSpacing: "0.02em",
                      paintOrder: "stroke",
                      stroke: "var(--paper)",
                      strokeWidth: 2.6,
                      strokeLinejoin: "round",
                      opacity: hot ? 0.95 : 0.62,
                    }}
                  >
                    {d.name}
                  </text>
                );
              })}
            </g>

            {/* HQ callout */}
            {(() => {
              const hq = TN_SENSORS.find((s) => s.role === "hq")!;
              const [x, y] = project(hq.lng, hq.lat);
              return (
                <g>
                  <line x1={x - 7} y1={y + 6} x2={x - 26} y2={y + 20} className="stroke-gold" strokeWidth="0.8" />
                  <text
                    x={x - 27}
                    y={y + 25}
                    textAnchor="end"
                    className="fill-gold"
                    style={{
                      fontSize: 9,
                      fontFamily: "var(--font-mono)",
                      letterSpacing: "0.06em",
                      paintOrder: "stroke",
                      stroke: "var(--paper)",
                      strokeWidth: 3,
                      strokeLinejoin: "round",
                    }}
                  >
                    CHENNAI
                  </text>
                </g>
              );
            })()}

            {/* sea label down the Coromandel coast */}
            <text
              x={W - 16}
              y={H - 200}
              textAnchor="middle"
              className="fill-accent"
              transform={`rotate(90 ${W - 16} ${H - 200})`}
              style={{
                fontSize: 8.5,
                fontFamily: "var(--font-mono)",
                letterSpacing: "0.24em",
                opacity: 0.5,
              }}
            >
              BAY OF BENGAL
            </text>
            <text
              x={PAD + 13}
              y={H - 250}
              textAnchor="middle"
              className="fill-dim"
              transform={`rotate(-90 ${PAD + 13} ${H - 250})`}
              style={{
                fontSize: 8,
                fontFamily: "var(--font-mono)",
                letterSpacing: "0.22em",
                opacity: 0.5,
              }}
            >
              WESTERN GHATS
            </text>

            {/* north arrow */}
            <g>
              <line x1={W - 34} y1={60} x2={W - 34} y2={40} className="stroke-ink" strokeWidth="0.9" />
              <path d={`M${W - 37},${46} L${W - 34},${39} L${W - 31},${46}`} className="fill-ink" />
              <text
                x={W - 34}
                y={71}
                textAnchor="middle"
                className="fill-dim"
                style={{ fontSize: 8, fontFamily: "var(--font-mono)" }}
              >
                N
              </text>
            </g>

            {/* scale bar, derived from the projection */}
            <g>
              <line
                x1={PAD + 8}
                y1={H - 14}
                x2={PAD + 8 + 100 / KM_PER_PX}
                y2={H - 14}
                className="stroke-ink"
                strokeWidth="1.2"
              />
              <line x1={PAD + 8} y1={H - 17} x2={PAD + 8} y2={H - 11} className="stroke-ink" strokeWidth="1.2" />
              <line
                x1={PAD + 8 + 100 / KM_PER_PX}
                y1={H - 17}
                x2={PAD + 8 + 100 / KM_PER_PX}
                y2={H - 11}
                className="stroke-ink"
                strokeWidth="1.2"
              />
              <text
                x={PAD + 9}
                y={H - 19}
                className="fill-dim"
                style={{ fontSize: 8, fontFamily: "var(--font-mono)" }}
              >
                100 km
              </text>
            </g>
          </g>
        </svg>

        {/* -------- readout -------- */}
        <div className={cn("min-w-0", fitAvailable ? "hidden" : "flex-1 lg:pt-1")}>
          {hoveredCity ? (
            <div className="border border-rule bg-surface-2 px-3 py-2.5">
              <p className="text-[12px] font-medium text-ink">{hoveredCity.name}</p>
              <p className="mt-0.5 text-[10.5px] text-dim">
                {hoveredCity.district} district · {hoveredCity.role}
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                <div>
                  <p className="tnum text-[15px] text-ink">{hoveredCity.sessions}</p>
                  <p className="text-[10px] text-dim">sessions</p>
                </div>
                <div>
                  <p className="tnum text-[15px] text-ink">{hoveredCity.live}</p>
                  <p className="text-[10px] text-dim">live</p>
                </div>
                <div>
                  <p className="tnum text-[15px] text-ink">{hoveredCity.cases}</p>
                  <p className="text-[10px] text-dim">cases</p>
                </div>
              </div>
            </div>
          ) : hoveredDistrict ? (
            <div className="border border-rule bg-surface-2 px-3 py-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[12px] font-medium text-ink">{hoveredDistrict.name}</p>
                <span className="text-[10px] text-dim">
                  {ARCHETYPE_LABEL[hoveredDistrict.archetype]}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div>
                  <p className="tnum text-[15px] text-ink">{hoveredDistrict.cases}</p>
                  <p className="text-[10px] text-dim">case files</p>
                </div>
                <div>
                  <p className="tnum text-[15px] text-ink">{hoveredDistrict.sessions}</p>
                  <p className="text-[10px] text-dim">sessions</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="border border-rule px-3 py-2.5">
              <p className="text-[11px] leading-relaxed text-muted">
                District shading is caseload: pale where nothing has been referred, deepening through
                gold to rust as case files accumulate. Markers are egress cities and decoy sensors.
              </p>
            </div>
          )}

          {!compact ? (
            <div className="mt-3">
              <p className="eyebrow-cap mb-1">Reporting districts</p>
              <ul className="flex flex-col">
                {[...districts]
                  .filter((d) => d.cases > 0)
                  .sort((a, b) => b.cases - a.cases)
                  .slice(0, 9)
                  .map((d) => (
                    <li key={d.name}>
                      <div
                        onMouseEnter={() => setHovered(d.name)}
                        onMouseLeave={() => setHovered(null)}
                        className="row-hover flex items-center gap-2 py-[2.5px]"
                      >
                        <span
                          className={cn(
                            "size-[6px] shrink-0",
                            d.cases / maxCases > 0.66
                              ? "bg-crit"
                              : d.cases / maxCases > 0.34
                                ? "bg-gold"
                                : "bg-dim",
                          )}
                        />
                        <span className="truncate text-[11px] text-ink">{d.name}</span>
                        <span className="tnum ml-auto text-[10px] text-dim">{d.cases}</span>
                      </div>
                    </li>
                  ))}
              </ul>
              <p className="mt-1 text-[10px] text-dim">
                {totalCases} case files across {districts.filter((d) => d.cases > 0).length} districts
              </p>
            </div>
          ) : null}

          {hideKey ? (
            <p className="mt-2 text-[10px] leading-relaxed text-dim">
              Shading is caseload · squares are decoy sensors · dots are egress cities
            </p>
          ) : (
          <div className="mt-3 border-t border-rule pt-2">
            <p className="eyebrow-cap mb-1">Key</p>
            <ul className="flex flex-col gap-1">
              <li className="flex items-center gap-2 text-[10.5px] text-dim">
                <span className="h-2.5 w-4 bg-crit opacity-40" />
                heaviest caseload
              </li>
              <li className="flex items-center gap-2 text-[10.5px] text-dim">
                <span className="h-2.5 w-4 bg-gold opacity-35" />
                reporting
              </li>
              <li className="flex items-center gap-2 text-[10.5px] text-dim">
                <span className="h-2.5 w-4 bg-surface-3" />
                no referrals yet
              </li>
              <li className="flex items-center gap-2 text-[10.5px] text-dim">
                <span className="size-[6px] rounded-full bg-accent" />
                egress city
              </li>
              <li className="flex items-center gap-2 text-[10.5px] text-dim">
                <span className="size-[7px] border-[1.1px] border-ink bg-paper" />
                decoy sensor
              </li>
            </ul>
          </div>
          )}
        </div>
      </div>

      {compact ? null : (
        <p className="mt-3 text-[10px] text-dim">
          District boundaries from a public India GeoJSON extract, simplified to {DISTRICTS.length}{" "}
          districts · state outline and coast are real geography · caseload is the synthetic dataset
        </p>
      )}
    </div>
  );
}
