import type { GeoLocation, ThreatActorArchetype } from "@/lib/types";

export interface NodeSeed {
  geo: GeoLocation;
  asn: string;
  asnOrg: string;
  hosting: boolean;
  /** Relative likelihood an adversary egresses from here. */
  weight: number;
  /** True for domestic/proxy-heavy ranges where repeated nuisance activity clusters. */
  domestic?: boolean;
}

/** Attacker egress nodes — hostile / anonymising infrastructure. */
export const EGRESS_NODES: NodeSeed[] = [
  { geo: { country: "Russia", countryCode: "RU", region: "Moscow", city: "Moscow", lat: 55.75, lng: 37.61 }, asn: "AS49505", asnOrg: "Selectel Ltd", hosting: true, weight: 9 },
  { geo: { country: "Russia", countryCode: "RU", region: "Sankt-Peterburg", city: "Saint Petersburg", lat: 59.93, lng: 30.33 }, asn: "AS9123", asnOrg: "Timeweb Ltd", hosting: true, weight: 7 },
  { geo: { country: "Netherlands", countryCode: "NL", region: "North Holland", city: "Amsterdam", lat: 52.37, lng: 4.89 }, asn: "AS202425", asnOrg: "IP Volume BV", hosting: true, weight: 8 },
  { geo: { country: "Germany", countryCode: "DE", region: "Hesse", city: "Frankfurt", lat: 50.11, lng: 8.68 }, asn: "AS24940", asnOrg: "Hetzner Online GmbH", hosting: true, weight: 7 },
  { geo: { country: "Romania", countryCode: "RO", region: "Bucharest", city: "Bucharest", lat: 44.43, lng: 26.1 }, asn: "AS6122", asnOrg: "M247 Europe SRL", hosting: true, weight: 6 },
  { geo: { country: "Brazil", countryCode: "BR", region: "Sao Paulo", city: "Sao Paulo", lat: -23.55, lng: -46.63 }, asn: "AS14061", asnOrg: "DigitalOcean LLC", hosting: true, weight: 6 },
  { geo: { country: "India", countryCode: "IN", region: "Tamil Nadu", city: "Chennai", lat: 13.08, lng: 80.27 }, asn: "AS55836", asnOrg: "Reliance Jio Infocomm", hosting: false, weight: 14, domestic: true },
  { geo: { country: "India", countryCode: "IN", region: "Tamil Nadu", city: "Coimbatore", lat: 11.02, lng: 76.96 }, asn: "AS24309", asnOrg: "Atria Convergence", hosting: false, weight: 8, domestic: true },
  { geo: { country: "India", countryCode: "IN", region: "Tamil Nadu", city: "Madurai", lat: 9.93, lng: 78.12 }, asn: "AS9829", asnOrg: "BSNL Broadband", hosting: false, weight: 6, domestic: true },
  { geo: { country: "India", countryCode: "IN", region: "Karnataka", city: "Bengaluru", lat: 12.97, lng: 77.59 }, asn: "AS24309", asnOrg: "ACT Fibernet", hosting: false, weight: 7, domestic: true },
  { geo: { country: "India", countryCode: "IN", region: "Telangana", city: "Hyderabad", lat: 17.38, lng: 78.49 }, asn: "AS55836", asnOrg: "Reliance Jio Infocomm", hosting: false, weight: 6, domestic: true },
  { geo: { country: "India", countryCode: "IN", region: "Maharashtra", city: "Mumbai", lat: 19.08, lng: 72.88 }, asn: "AS55836", asnOrg: "Reliance Jio Infocomm", hosting: false, weight: 6 },
  { geo: { country: "Sri Lanka", countryCode: "LK", region: "Western", city: "Colombo", lat: 6.93, lng: 79.86 }, asn: "AS18001", asnOrg: "Dialog Axiata", hosting: false, weight: 4, domestic: true },
  { geo: { country: "China", countryCode: "CN", region: "Beijing", city: "Beijing", lat: 39.9, lng: 116.4 }, asn: "AS45090", asnOrg: "Shenzhen Tencent Cloud", hosting: true, weight: 7 },
  { geo: { country: "Singapore", countryCode: "SG", region: "Central", city: "Singapore", lat: 1.35, lng: 103.82 }, asn: "AS135377", asnOrg: "UCloud (HK) Holdings", hosting: true, weight: 5 },
  { geo: { country: "Vietnam", countryCode: "VN", region: "Hanoi", city: "Hanoi", lat: 21.03, lng: 105.85 }, asn: "AS135905", asnOrg: "Vietnam Posts Telecom", hosting: false, weight: 4 },
  { geo: { country: "Iran", countryCode: "IR", region: "Tehran", city: "Tehran", lat: 35.69, lng: 51.39 }, asn: "AS58224", asnOrg: "TIC / Respina Networks", hosting: false, weight: 4 },
  { geo: { country: "Nigeria", countryCode: "NG", region: "Lagos", city: "Lagos", lat: 6.52, lng: 3.38 }, asn: "AS37004", asnOrg: "MTN Nigeria", hosting: false, weight: 4 },
  { geo: { country: "Indonesia", countryCode: "ID", region: "Jakarta", city: "Jakarta", lat: -6.21, lng: 106.85 }, asn: "AS7713", asnOrg: "PT Telkom Indonesia", hosting: false, weight: 4 },
  { geo: { country: "Ukraine", countryCode: "UA", region: "Kyiv", city: "Kyiv", lat: 50.45, lng: 30.52 }, asn: "AS6849", asnOrg: "Ukrtelecom", hosting: false, weight: 4 },
  { geo: { country: "United States", countryCode: "US", region: "Virginia", city: "Ashburn", lat: 39.04, lng: -77.49 }, asn: "AS14618", asnOrg: "Amazon AWS", hosting: true, weight: 7 },
  { geo: { country: "United States", countryCode: "US", region: "California", city: "Los Angeles", lat: 34.05, lng: -118.24 }, asn: "AS9009", asnOrg: "M247 Ltd", hosting: true, weight: 5 },
  { geo: { country: "United Kingdom", countryCode: "GB", region: "England", city: "London", lat: 51.51, lng: -0.13 }, asn: "AS20860", asnOrg: "Iomart Cloud", hosting: true, weight: 5 },
  { geo: { country: "France", countryCode: "FR", region: "Ile-de-France", city: "Paris", lat: 48.86, lng: 2.35 }, asn: "AS16276", asnOrg: "OVH SAS", hosting: true, weight: 5 },
  { geo: { country: "Turkey", countryCode: "TR", region: "Istanbul", city: "Istanbul", lat: 41.01, lng: 28.98 }, asn: "AS47331", asnOrg: "Turk Telekom", hosting: false, weight: 3 },
  { geo: { country: "South Korea", countryCode: "KR", region: "Seoul", city: "Seoul", lat: 37.57, lng: 126.98 }, asn: "AS3786", asnOrg: "LG Powercomm", hosting: false, weight: 3 },
  { geo: { country: "Pakistan", countryCode: "PK", region: "Sindh", city: "Karachi", lat: 24.86, lng: 67.01 }, asn: "AS17557", asnOrg: "PTCL", hosting: false, weight: 3 },
  { geo: { country: "Egypt", countryCode: "EG", region: "Cairo", city: "Cairo", lat: 30.04, lng: 31.24 }, asn: "AS8452", asnOrg: "TE Data", hosting: false, weight: 3 },
  { geo: { country: "Poland", countryCode: "PL", region: "Mazovia", city: "Warsaw", lat: 52.23, lng: 21.01 }, asn: "AS5617", asnOrg: "Orange Polska", hosting: false, weight: 3 },
  { geo: { country: "Hong Kong", countryCode: "HK", region: "Hong Kong", city: "Hong Kong", lat: 22.32, lng: 114.17 }, asn: "AS45102", asnOrg: "Alibaba Cloud", hosting: true, weight: 5 },
  { geo: { country: "Canada", countryCode: "CA", region: "Ontario", city: "Toronto", lat: 43.65, lng: -79.38 }, asn: "AS16276", asnOrg: "OVH SAS", hosting: true, weight: 3 },
  { geo: { country: "Bangladesh", countryCode: "BD", region: "Dhaka", city: "Dhaka", lat: 23.81, lng: 90.41 }, asn: "AS24389", asnOrg: "BTCL", hosting: false, weight: 3 },
  { geo: { country: "South Africa", countryCode: "ZA", region: "Gauteng", city: "Johannesburg", lat: -26.2, lng: 28.05 }, asn: "AS37457", asnOrg: "Telkom SA", hosting: false, weight: 2 },
  { geo: { country: "Argentina", countryCode: "AR", region: "Buenos Aires", city: "Buenos Aires", lat: -34.6, lng: -58.38 }, asn: "AS7303", asnOrg: "Telecom Argentina", hosting: false, weight: 2 },
  { geo: { country: "Mexico", countryCode: "MX", region: "CDMX", city: "Mexico City", lat: 19.43, lng: -99.13 }, asn: "AS8151", asnOrg: "Telmex", hosting: false, weight: 2 },
];

/** The command centre. Every engagement arc terminates here. */
export const CHENNAI = {
  city: "Chennai",
  country: "India",
  countryCode: "IN",
  region: "Tamil Nadu",
  lat: 13.0827,
  lng: 80.2707,
};

/** Timezone the whole console reasons in. */
export const OPS_TIMEZONE = "Asia/Kolkata";
export const OPS_TZ_LABEL = "IST";
/** IST is a fixed +05:30 with no daylight saving, so an offset is exact. */
export const IST_OFFSET_MIN = 330;

/** Other Tamil Nadu / South India cities that show up as egress. */
export const TN_CITIES = [
  { city: "Chennai", lat: 13.08, lng: 80.27 },
  { city: "Coimbatore", lat: 11.02, lng: 76.96 },
  { city: "Madurai", lat: 9.93, lng: 78.12 },
  { city: "Tiruchirappalli", lat: 10.79, lng: 78.69 },
  { city: "Salem", lat: 11.66, lng: 78.15 },
  { city: "Tirunelveli", lat: 8.71, lng: 77.76 },
  { city: "Vellore", lat: 12.92, lng: 79.13 },
  { city: "Erode", lat: 11.34, lng: 77.72 },
];

/** Defensive asset sites. Chennai is the command centre (SOC-1). */
export const SENSOR_NODES: NodeSeed[] = [
  { geo: { country: "India", countryCode: "IN", region: "Tamil Nadu", city: "Chennai", lat: 13.08, lng: 80.27 }, asn: "AS9498", asnOrg: "Airtel / TN Cyber Command", hosting: true, weight: 1 },
  { geo: { country: "India", countryCode: "IN", region: "Tamil Nadu", city: "Coimbatore", lat: 11.02, lng: 76.96 }, asn: "AS24309", asnOrg: "ACT Fibernet / SOC-2", hosting: true, weight: 1 },
  { geo: { country: "India", countryCode: "IN", region: "Karnataka", city: "Bengaluru", lat: 12.97, lng: 77.59 }, asn: "AS55836", asnOrg: "Jio / SOC-3", hosting: true, weight: 1 },
  { geo: { country: "Singapore", countryCode: "SG", region: "Central", city: "Singapore", lat: 1.35, lng: 103.82 }, asn: "AS17645", asnOrg: "NTT Singapore / SOC-4", hosting: true, weight: 1 },
  { geo: { country: "United Arab Emirates", countryCode: "AE", region: "Dubai", city: "Dubai", lat: 25.2, lng: 55.27 }, asn: "AS5384", asnOrg: "Emirates Integrated / SOC-5", hosting: true, weight: 1 },
];

export const ARCHETYPE_ORIGIN: Partial<
  Record<ThreatActorArchetype, string[]>
> = {
  "state-sponsored": ["RU", "CN", "IR", "KP"],
  "ransomware-affiliate": ["RU", "UA", "RO", "NL"],
  insider: ["IN"],
  "script-kiddie": ["IN", "ID", "BD", "LK", "VN"],
};

export const SAMPLE_ATTACKER_HANDLES = [
  "gh0st_0p3r4t0r",
  "zer0day_priest",
  "SilentCipher",
  "kr4ken_h4nd",
  "n1ghtshade",
  "0xMERCURY",
  "wraith.rar",
  "BL4CKV3L",
  "phantom_root",
  "c0de_ghoul",
  "spectre_17",
  "nullbyte_kenpai",
  "REDSP1NE",
  "h3x_priestess",
  "dr0p_t4ble",
  "v0idwalker",
  "CrimsonRAT",
  "lulz_wizard",
  "S0L4R_FL4RE",
  "monsoon_m4fia",
  "t4m1l_king",
  "blackICE_99",
  "sh4dowbr0ker",
  "quantum_g0blin",
];
