import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const DIST = "/tmp/india-master/district/india_district.geojson";

function simplify(ring, tol) {
  const out = [ring[0]];
  let last = ring[0];
  for (let i = 1; i < ring.length - 1; i++) {
    const [x, y] = ring[i];
    if (Math.hypot(x - last[0], y - last[1]) >= tol) {
      out.push(ring[i]);
      last = ring[i];
    }
  }
  out.push(ring[ring.length - 1]);
  return out;
}

const data = JSON.parse(readFileSync(DIST, "utf8"));
const tn = data.features.filter((f) => f.properties.NAME_1 === "Tamil Nadu");
const RENAME = {
  "Tirunelveli Kattabo": "Tirunelveli",
  "Tiruchchirappalli": "Tiruchirappalli",
  "Kanniyakumari": "Kanyakumari",
};
const RING_TOL = 0.022;
const districts = [];
let kept = 0, total = 0;

for (const f of tn) {
  const name = RENAME[f.properties.NAME_2] ?? f.properties.NAME_2;
  const g = f.geometry;
  const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  const rings = [];
  for (const poly of polys) {
    for (const ring of [poly[0]]) {
      total += ring.length;
      const s = simplify(ring, RING_TOL);
      kept += s.length;
      if (s.length < 8) continue;
      rings.push(s.map(([lng, lat]) => [Math.round(lng * 1000) / 1000, Math.round(lat * 1000) / 1000]));
    }
  }
  if (!rings.length) continue;
  const biggest = rings.reduce((a, b) => (b.length > a.length ? b : a));
  const cx = biggest.reduce((s, p) => s + p[0], 0) / biggest.length;
  const cy = biggest.reduce((s, p) => s + p[1], 0) / biggest.length;
  districts.push({ name, centre: [Math.round(cx * 1000) / 1000, Math.round(cy * 1000) / 1000], rings });
}

districts.sort((a, b) => a.name.localeCompare(b.name));
console.log(`districts ${districts.length}  vertices ${total} -> ${kept}`);
mkdirSync("src/data", { recursive: true });
const payload = JSON.stringify(districts);
writeFileSync("src/data/tn-districts.json", payload);
console.log("bytes", payload.length);

/* ---- neighbouring states, for context beyond the TN border ---- */
const stateGeo = JSON.parse(readFileSync("/tmp/india-master/state/india_state.geojson", "utf8"));
const NEIGHBOURS = ["Karnataka", "Andhra Pradesh", "Kerala", "Telangana", "Puducherry"];
const neighbours = [];
for (const f of stateGeo.features) {
  const nm = f.properties.NAME_1;
  if (!NEIGHBOURS.includes(nm)) continue;
  const g = f.geometry;
  const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  const rings = [];
  for (const poly of polys) {
    const s = simplify(poly[0], 0.045);
    if (s.length < 8) continue;
    rings.push(s.map(([lng, lat]) => [Math.round(lng * 100) / 100, Math.round(lat * 100) / 100]));
  }
  if (rings.length) neighbours.push({ name: nm, rings });
}
neighbours.sort((a, b) => a.name.localeCompare(b.name));
const nb = JSON.stringify(neighbours);
writeFileSync("src/data/tn-neighbours.json", nb);
console.log("neighbours", neighbours.length, "bytes", nb.length);
