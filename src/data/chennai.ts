import type { ThreatActorArchetype } from "@/lib/types";

/* ==================================================================
   Chennai plate data.
   Everything here is hand-digitised in WGS84 at a coarse city scale:
   accurate enough to be recognisable (the Marina curve, the Cooum and
   Adyar mouths, the Buckingham Canal spine), schematic enough to read
   as a console diagram rather than a street atlas.
   ================================================================== */

export const CHENNAI = {
  city: "Chennai",
  country: "India",
  countryCode: "IN",
  region: "Tamil Nadu",
  lat: 13.0827,
  lng: 80.2707,
};

export const OPS_TIMEZONE = "Asia/Kolkata";
export const OPS_TZ_LABEL = "IST";
/** IST is a fixed +05:30 with no daylight saving, so an offset is exact. */
export const IST_OFFSET_MIN = 330;

/** Plate bounds: [west, south, east, north]. Covers Kodambakkam → the Bay. */
export const PLATE_BOUNDS: [number, number, number, number] = [80.13, 12.9, 80.335, 13.2];

/* --- coastline -----------------------------------------------------
   West→east is irrelevant here; this is a north→south trace of the
   shore from Ennore down through the Marina to the Adyar mouth and
   on to Thiruvanmiyur. It is the strongest orienting cue on the plate. */
export const COAST: [number, number][] = [
  [80.3315, 13.2280],
  [80.3268, 13.2100],
  [80.3180, 13.1900],
  [80.3062, 13.1700],
  [80.2975, 13.1450],
  [80.2925, 13.1200],
  [80.2890, 13.0950],
  [80.2860, 13.0700],
  [80.2835, 13.0500],
  [80.2795, 13.0300],
  [80.2745, 13.0100],
  [80.2690, 12.9900],
  [80.2605, 12.9700],
  [80.2555, 12.9500],
  [80.2530, 12.9350],
  [80.2520, 12.9100],
];

/* --- rivers --------------------------------------------------------
   The Cooum cuts diagonally through the centre; the Adyar is the
   southern boundary; the Buckingham Canal runs parallel to the coast. */
export const RIVERS: { name: string; path: [number, number][] }[] = [
  {
    name: "Cooum",
    path: [
      [80.1520, 13.0850],
      [80.1750, 13.0810],
      [80.1950, 13.0790],
      [80.2150, 13.0790],
      [80.2350, 13.0800],
      [80.2550, 13.0810],
      [80.2700, 13.0790],
      [80.2820, 13.0730],
    ],
  },
  {
    name: "Adyar",
    path: [
      [80.1600, 12.9750],
      [80.1850, 12.9800],
      [80.2050, 12.9880],
      [80.2250, 12.9940],
      [80.2400, 12.9980],
      [80.2530, 13.0020],
      [80.2560, 13.0100],
    ],
  },
  {
    name: "Buckingham Canal",
    path: [
      [80.2900, 13.1800],
      [80.2880, 13.1500],
      [80.2850, 13.1200],
      [80.2815, 13.0900],
      [80.2790, 13.0600],
      [80.2760, 13.0300],
      [80.2720, 13.0000],
      [80.2680, 12.9750],
    ],
  },
];

/* --- the road skeleton --------------------------------------------
   Anna Salai, Poonamallee High Rd, the Inner Ring, GST Rd, OMR and ECR.
   Drawn as hairlines; the whole grid is invented, the geometry is not. */
export const ARTERIALS: { name: string; path: [number, number][] }[] = [
  {
    name: "Anna Salai",
    path: [
      [80.2755, 13.0700],
      [80.2680, 13.0680],
      [80.2560, 13.0640],
      [80.2400, 13.0560],
      [80.2250, 13.0480],
      [80.2060, 13.0380],
      [80.1900, 13.0280],
    ],
  },
  {
    name: "Poonamallee High Rd",
    path: [
      [80.2760, 13.0820],
      [80.2600, 13.0780],
      [80.2420, 13.0720],
      [80.2200, 13.0620],
      [80.1950, 13.0500],
      [80.1650, 13.0380],
    ],
  },
  {
    name: "Inner Ring Rd",
    path: [
      [80.2550, 13.1400],
      [80.2380, 13.1180],
      [80.2200, 13.0950],
      [80.2050, 13.0700],
      [80.1960, 13.0420],
      [80.1930, 13.0100],
      [80.2000, 12.9820],
    ],
  },
  {
    name: "GST Rd",
    path: [
      [80.1650, 13.1500],
      [80.1800, 13.1200],
      [80.1900, 13.0900],
      [80.1930, 13.0600],
      [80.1950, 13.0200],
      [80.2050, 12.9800],
      [80.2200, 12.9500],
    ],
  },
  {
    name: "OMR",
    path: [
      [80.2450, 12.9900],
      [80.2380, 12.9600],
      [80.2350, 12.9350],
      [80.2340, 12.9100],
    ],
  },
  {
    name: "ECR",
    path: [
      [80.2600, 12.9700],
      [80.2540, 12.9450],
      [80.2510, 12.9200],
    ],
  },
  {
    name: "Mount Poonamallee Rd",
    path: [
      [80.1850, 13.0200],
      [80.1780, 13.0000],
      [80.1700, 12.9750],
      [80.1650, 12.9500],
    ],
  },
];

/* --- zone polygons -------------------------------------------------
   Coarse administrative quarters. These are schematic: envelopes drawn
   around each area, not cadastral boundaries. */
export interface Zone {
  id: string;
  name: string;
  tone: ThreatActorArchetype | "central";
  polygon: [number, number][];
}

export const ZONES: Zone[] = [
  {
    id: "zone-george",
    name: "George Town",
    tone: "central",
    polygon: [
      [80.2620, 13.1050],
      [80.2900, 13.1080],
      [80.2940, 13.0850],
      [80.2820, 13.0760],
      [80.2620, 13.0800],
    ],
  },
  {
    id: "zone-mylapore",
    name: "Mylapore",
    tone: "commodity-criminal",
    polygon: [
      [80.2520, 13.0720],
      [80.2820, 13.0760],
      [80.2860, 13.0430],
      [80.2560, 13.0400],
    ],
  },
  {
    id: "zone-tnagar",
    name: "T. Nagar",
    tone: "commodity-criminal",
    polygon: [
      [80.2150, 13.0650],
      [80.2520, 13.0720],
      [80.2560, 13.0400],
      [80.2180, 13.0360],
    ],
  },
  {
    id: "zone-adyar",
    name: "Adyar",
    tone: "state-sponsored",
    polygon: [
      [80.2200, 13.0350],
      [80.2560, 13.0400],
      [80.2540, 13.0050],
      [80.2230, 13.0020],
    ],
  },
  {
    id: "zone-velachery",
    name: "Velachery",
    tone: "script-kiddie",
    polygon: [
      [80.1900, 13.0100],
      [80.2230, 13.0020],
      [80.2260, 12.9700],
      [80.1930, 12.9680],
    ],
  },
  {
    id: "zone-ambattur",
    name: "Ambattur",
    tone: "ransomware-affiliate",
    polygon: [
      [80.1500, 13.1150],
      [80.1950, 13.1050],
      [80.1930, 13.0650],
      [80.1480, 13.0700],
    ],
  },
  {
    id: "zone-porur",
    name: "Porur",
    tone: "insider",
    polygon: [
      [80.1350, 13.0600],
      [80.1780, 13.0560],
      [80.1800, 13.0100],
      [80.1380, 13.0140],
    ],
  },
  {
    id: "zone-omr",
    name: "Perungudi",
    tone: "hacktivist",
    polygon: [
      [80.2230, 12.9750],
      [80.2520, 12.9700],
      [80.2500, 12.9350],
      [80.2250, 12.9380],
    ],
  },
];

/* --- sensor sites --------------------------------------------------
   Two decoy sensors sit physically in the city; the rest of the fleet
   is hosted elsewhere and reaches the plate over the backbone. */
export const CITY_SENSORS = [
  {
    id: "soc-chennai-core",
    name: "SOC-1",
    label: "Command centre",
    lat: 13.0827,
    lng: 80.2707,
    role: "hq" as const,
  },
  {
    id: "soc-chennai-port",
    name: "SOC-2",
    label: "Port sensor",
    lat: 13.1060,
    lng: 80.2950,
    role: "edge" as const,
  },
];

/** Submarine cable landings / backbone hand-off points near the city. */
export const CABLE_LANDINGS = [
  { id: "cable-marina", name: "Marina landing", lat: 13.0620, lng: 80.2830 },
  { id: "cable-thiruvanmiyur", name: "Thiruvanmiyur landing", lat: 12.9830, lng: 80.2560 },
];

/** Neighbourhood label anchors. */
export const PLACE_LABELS = [
  { name: "George Town", lat: 13.0930, lng: 80.2760 },
  { name: "Mylapore", lat: 13.0330, lng: 80.2680 },
  { name: "T. Nagar", lat: 13.0410, lng: 80.2340 },
  { name: "Adyar", lat: 13.0060, lng: 80.2500 },
  { name: "Velachery", lat: 12.9780, lng: 80.2200 },
  { name: "Ambattur", lat: 13.0990, lng: 80.1620 },
  { name: "Porur", lat: 13.0350, lng: 80.1570 },
  { name: "Perungudi", lat: 12.9650, lng: 80.2410 },
];

/** Egress that arrives from outside the plate, grouped for the table. */
export const OFF_PLATE_EGRESS = ["RU", "NL", "DE", "CN", "HK", "US", "RO", "SG", "IR", "VN"];
