import type { ThreatActorArchetype } from "@/lib/types";

/* ==================================================================
   Chennai plate data.

   Coordinates are WGS84 at metro scale. The coastline follows the real
   shore from Ennore down through the Port, the Marina and the Adyar
   mouth to Injambakkam; the Cooum, Adyar and Buckingham Canal follow
   their actual courses closely enough to be recognisable. Road
   alignments are approximate. Where this is deliberately schematic —
   the built-up envelope, the quarter centres — the UI says so.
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

/** Plate bounds [west, south, east, north]: Ennore to Injambakkam, Avadi to the Bay. */
export const PLATE_BOUNDS: [number, number, number, number] = [80.150, 12.940, 80.330, 13.190];

/* --- coastline, north → south --------------------------------------
   The Marina is the straight sandy run from Fort St George down to the
   Adyar mouth; the shore bows gently east around 13.05. */
export const COAST: [number, number][] = [
  [80.3210, 13.2200],
  [80.3155, 13.2020],
  [80.3130, 13.1900],
  [80.3090, 13.1740],
  [80.3060, 13.1600],
  [80.3030, 13.1430],
  [80.3020, 13.1300],
  [80.2990, 13.1050],
  [80.2955, 13.0950],
  [80.2930, 13.0850],
  [80.2900, 13.0760],
  [80.2880, 13.0650],
  [80.2862, 13.0560],
  [80.2845, 13.0450],
  [80.2830, 13.0360],
  [80.2800, 13.0250],
  [80.2778, 13.0150],
  [80.2760, 13.0080],
  [80.2720, 12.9980],
  [80.2690, 12.9900],
  [80.2670, 12.9800],
  [80.2640, 12.9690],
  [80.2620, 12.9600],
  [80.2590, 12.9500],
  [80.2570, 12.9400],
  [80.2560, 12.9320],
];

/** Beach sand: the Marina run, drawn as a band just seaward of the shore. */
export const BEACH: [number, number][] = [
  [80.2932, 13.0850],
  [80.2902, 13.0760],
  [80.2882, 13.0650],
  [80.2864, 13.0560],
  [80.2847, 13.0450],
  [80.2832, 13.0360],
  [80.2802, 13.0250],
  [80.2780, 13.0150],
];

/** The contiguous built-up envelope. Deliberately a coarse silhouette. */
export const BUILT_UP: [number, number][] = [
  [80.1480, 13.1120],
  [80.1580, 13.1450],
  [80.1800, 13.1660],
  [80.2130, 13.1770],
  [80.2480, 13.1720],
  [80.2760, 13.1580],
  [80.2940, 13.1380],
  [80.3010, 13.1080],
  [80.2960, 13.0820],
  [80.2880, 13.0600],
  [80.2810, 13.0300],
  [80.2730, 13.0000],
  [80.2620, 12.9720],
  [80.2380, 12.9600],
  [80.2120, 12.9660],
  [80.1910, 12.9830],
  [80.1720, 13.0030],
  [80.1560, 13.0330],
  [80.1470, 13.0680],
  [80.1450, 13.0920],
];

/* --- waterways ------------------------------------------------------ */
export const RIVERS: { name: string; path: [number, number][]; mouth: [number, number] }[] = [
  {
    name: "Cooum",
    mouth: [80.2895, 13.0795],
    path: [
      [80.1400, 13.0880],
      [80.1580, 13.0820],
      [80.1760, 13.0770],
      [80.1960, 13.0740],
      [80.2160, 13.0720],
      [80.2360, 13.0715],
      [80.2540, 13.0730],
      [80.2700, 13.0760],
      [80.2820, 13.0780],
    ],
  },
  {
    name: "Adyar",
    mouth: [80.2745, 13.0060],
    path: [
      [80.1450, 12.9600],
      [80.1650, 12.9660],
      [80.1850, 12.9720],
      [80.2050, 12.9810],
      [80.2220, 12.9880],
      [80.2400, 12.9940],
      [80.2550, 12.9990],
      [80.2660, 13.0020],
    ],
  },
  {
    name: "Buckingham Canal",
    mouth: [80.2820, 13.0300],
    path: [
      [80.2900, 13.1800],
      [80.2860, 13.1500],
      [80.2830, 13.1200],
      [80.2800, 13.0900],
      [80.2770, 13.0600],
      [80.2740, 13.0450],
    ],
  },
];

/* --- arterials ------------------------------------------------------
    Approximate alignments of the roads that structure the city. */
export const ARTERIALS: [number, number][][] = [
  // Anna Salai (Mount Rd), Fort St George → Saidapet
  [
    [80.2870, 13.0790],
    [80.2780, 13.0720],
    [80.2660, 13.0600],
    [80.2520, 13.0450],
    [80.2380, 13.0300],
    [80.2250, 13.0180],
  ],
  // Poonamallee High Rd, Fort → Koyambedu → west
  [
    [80.2850, 13.0850],
    [80.2700, 13.0830],
    [80.2500, 13.0790],
    [80.2280, 13.0730],
    [80.2000, 13.0640],
    [80.1700, 13.0530],
    [80.1450, 13.0440],
  ],
  // GST Rd, south-west spine
  [
    [80.2400, 13.0180],
    [80.2250, 12.9950],
    [80.2100, 12.9720],
    [80.1960, 12.9480],
  ],
  // Inner Ring Rd
  [
    [80.2600, 13.1600],
    [80.2480, 13.1300],
    [80.2350, 13.1000],
    [80.2200, 13.0700],
    [80.2120, 13.0400],
    [80.2100, 13.0080],
    [80.2180, 12.9780],
  ],
  // OMR
  [
    [80.2460, 12.9900],
    [80.2400, 12.9700],
    [80.2360, 12.9500],
    [80.2340, 12.9330],
  ],
  // ECR
  [
    [80.2660, 12.9840],
    [80.2600, 12.9620],
    [80.2570, 12.9420],
  ],
  // 100 Feet Rd / Anna Nagar grid
  [
    [80.1980, 13.0920],
    [80.2200, 13.0900],
    [80.2400, 13.0880],
    [80.2560, 13.0860],
  ],
  // Jawaharlal Nehru Rd, inland parallel to the Marina
  [
    [80.2880, 13.0800],
    [80.2790, 13.0500],
    [80.2720, 13.0200],
    [80.2660, 12.9950],
  ],
  // Mount Poonamallee Rd
  [
    [80.2100, 13.0350],
    [80.1900, 13.0100],
    [80.1720, 12.9850],
    [80.1580, 12.9600],
  ],
  // Kamarajar Salai along the beach
  [
    [80.2905, 13.0700],
    [80.2880, 13.0550],
    [80.2855, 13.0400],
    [80.2810, 13.0200],
  ],
];

/* --- quarters ------------------------------------------------------
   Ten activity nodes. These are centres of gravity, not boundaries —
   the plate is a density diagram, not a cadastral map. */
export interface Quarter {
  id: string;
  name: string;
  short: string;
  lat: number;
  lng: number;
  tone: ThreatActorArchetype | "central";
}

export const ZONES: Quarter[] = [
  {
    id: "zone-george",
    name: "George Town",
    short: "GT",
    lat: 13.0905,
    lng: 80.2830,
    tone: "central",
  },
  {
    id: "zone-egmore",
    name: "Egmore",
    short: "EG",
    lat: 13.0720,
    lng: 80.2600,
    tone: "insider",
  },
  {
    id: "zone-annanagar",
    name: "Anna Nagar",
    short: "AN",
    lat: 13.0880,
    lng: 80.2100,
    tone: "ransomware-affiliate",
  },
  {
    id: "zone-ambattur",
    name: "Ambattur",
    short: "AM",
    lat: 13.1150,
    lng: 80.1620,
    tone: "ransomware-affiliate",
  },
  {
    id: "zone-porur",
    name: "Porur",
    short: "PO",
    lat: 13.0350,
    lng: 80.1620,
    tone: "insider",
  },
  {
    id: "zone-tnagar",
    name: "T. Nagar",
    short: "TN",
    lat: 13.0410,
    lng: 80.2340,
    tone: "commodity-criminal",
  },
  {
    id: "zone-mylapore",
    name: "Mylapore",
    short: "MY",
    lat: 13.0330,
    lng: 80.2690,
    tone: "commodity-criminal",
  },
  {
    id: "zone-adyar",
    name: "Adyar",
    short: "AD",
    lat: 13.0050,
    lng: 80.2520,
    tone: "state-sponsored",
  },
  {
    id: "zone-velachery",
    name: "Velachery",
    short: "VE",
    lat: 12.9790,
    lng: 80.2180,
    tone: "script-kiddie",
  },
  {
    id: "zone-omr",
    name: "Perungudi",
    short: "PE",
    lat: 12.9640,
    lng: 80.2400,
    tone: "hacktivist",
  },
];

/* --- sensors -------------------------------------------------------- */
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

export const CABLE_LANDINGS = [
  { id: "cable-marina", name: "Marina landing", lat: 13.0480, lng: 80.2838 },
  { id: "cable-thiruvanmiyur", name: "Thiruvanmiyur", lat: 12.9830, lng: 80.2662 },
];
