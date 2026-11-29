import type { ThreatActorArchetype } from "@/lib/types";

/* ==================================================================
   Tamil Nadu operating picture.

   The state outline and its 30 district boundaries come from a public
   India GeoJSON extract, simplified offline into tn-districts.json and
   tn-neighbours.json (see tools/tn-extract.mjs) so the plate ships as a
   70 KB static import with no runtime fetch or topology library.

   This file holds the operational layer on top of that geography: the
   egress cities, the decoy sensor sites, and the seeded district load.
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


/* ==================================================================
   Tamil Nadu layer: the 30 districts with their headquarters, plus the
   egress cities that appear in session geography.
   ================================================================== */

export interface TnCity {
  name: string;
  district: string;
  lat: number;
  lng: number;
  /** Relative share of domestic activity, for marker sizing. */
  weight: number;
  role: "metro" | "regional" | "coastal" | "industrial";
  sessions: number;
  live: number;
  cases: number;
}

export const TN_CITIES: TnCity[] = [
  { name: "Chennai", district: "Chennai", lat: 13.0827, lng: 80.2707, weight: 9, role: "metro", sessions: 14, live: 2, cases: 5 },
  { name: "Coimbatore", district: "Coimbatore", lat: 11.0168, lng: 76.9558, weight: 6, role: "industrial", sessions: 8, live: 1, cases: 3 },
  { name: "Madurai", district: "Madurai", lat: 9.9252, lng: 78.1198, weight: 5, role: "regional", sessions: 6, live: 1, cases: 3 },
  { name: "Tiruchirappalli", district: "Tiruchirappalli", lat: 10.7905, lng: 78.7047, weight: 4, role: "regional", sessions: 4, live: 0, cases: 2 },
  { name: "Salem", district: "Salem", lat: 11.6643, lng: 78.146, weight: 3, role: "industrial", sessions: 3, live: 0, cases: 2 },
  { name: "Tirunelveli", district: "Tirunelveli", lat: 8.7139, lng: 77.7567, weight: 3, role: "regional", sessions: 2, live: 0, cases: 1 },
  { name: "Vellore", district: "Vellore", lat: 12.9165, lng: 79.1325, weight: 2, role: "regional", sessions: 2, live: 0, cases: 1 },
  { name: "Erode", district: "Erode", lat: 11.341, lng: 77.7172, weight: 2, role: "industrial", sessions: 2, live: 0, cases: 1 },
  { name: "Thoothukudi", district: "Thoothukudi", lat: 8.7642, lng: 78.1348, weight: 2, role: "coastal", sessions: 2, live: 0, cases: 1 },
  { name: "Thanjavur", district: "Thanjavur", lat: 10.787, lng: 79.1378, weight: 2, role: "regional", sessions: 1, live: 0, cases: 1 },
  { name: "Kanyakumari", district: "Kanyakumari", lat: 8.0883, lng: 77.5385, weight: 1, role: "coastal", sessions: 1, live: 0, cases: 0 },
  { name: "Tiruvannamalai", district: "Tiruvannamalai", lat: 12.2253, lng: 79.0747, weight: 1, role: "regional", sessions: 1, live: 0, cases: 0 },
  { name: "Nagapattinam", district: "Nagapattinam", lat: 10.7661, lng: 79.8449, weight: 1, role: "coastal", sessions: 1, live: 0, cases: 0 },
  { name: "Dindigul", district: "Dindigul", lat: 10.3624, lng: 77.9695, weight: 1, role: "regional", sessions: 0, live: 0, cases: 0 },
  { name: "Villupuram", district: "Villupuram", lat: 11.9401, lng: 79.4861, weight: 1, role: "regional", sessions: 0, live: 0, cases: 0 },
];

export const TN_SENSORS = [
  {
    id: "soc-chennai",
    name: "SOC-1",
    label: "Chennai command centre",
    lat: 13.0827,
    lng: 80.2707,
    role: "hq" as const,
  },
  {
    id: "soc-coimbatore",
    name: "SOC-2",
    label: "Coimbatore sensor",
    lat: 11.0168,
    lng: 76.9558,
    role: "edge" as const,
  },
  {
    id: "soc-madurai",
    name: "SOC-3",
    label: "Madurai sensor",
    lat: 9.9252,
    lng: 78.1198,
    role: "edge" as const,
  },
];

/** Districts that carry referrals in the synthetic dataset. */
export const TN_DISTRICT_LOAD: Record<string, { cases: number; sessions: number }> = {
  Chennai: { cases: 5, sessions: 14 },
  Coimbatore: { cases: 3, sessions: 8 },
  Madurai: { cases: 3, sessions: 6 },
  Tiruchirappalli: { cases: 2, sessions: 4 },
  Salem: { cases: 2, sessions: 3 },
  Tirunelveli: { cases: 1, sessions: 2 },
  Vellore: { cases: 1, sessions: 2 },
  Erode: { cases: 1, sessions: 2 },
  Thoothukudi: { cases: 1, sessions: 2 },
  Thanjavur: { cases: 1, sessions: 1 },
  Kanyakumari: { cases: 0, sessions: 1 },
  Tiruvannamalai: { cases: 0, sessions: 1 },
  Nagapattinam: { cases: 0, sessions: 1 },
};
