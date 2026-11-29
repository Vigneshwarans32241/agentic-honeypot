import { EGRESS_NODES, type NodeSeed } from "@/data/geo";
import type { Fingerprint, NetworkIdentity } from "@/lib/types";
import type { Rng } from "@/lib/random";
import { shortHash } from "@/lib/utils";

export function makeIp(rng: Rng): string {
  // Avoid private / special ranges so the value looks like real egress.
  const first = rng.pick([23, 45, 62, 77, 80, 89, 91, 103, 109, 141, 148, 172, 176, 181, 185, 188, 190, 193, 195, 212]);
  return `${first}.${rng.int(1, 254)}.${rng.int(1, 254)}.${rng.int(1, 254)}`;
}

export function egressNode(rng: Rng, preferCountry?: string[]): NodeSeed {
  const pool = preferCountry
    ? EGRESS_NODES.filter((n) => preferCountry.includes(n.geo.countryCode))
    : EGRESS_NODES;
  const usable = pool.length ? pool : EGRESS_NODES;
  return rng.weighted(usable, (n) => n.weight);
}

export function makeNetwork(
  rng: Rng,
  overrides: Partial<NetworkIdentity> = {},
  preferCountry?: string[],
): NetworkIdentity {
  const node = egressNode(rng, preferCountry);
  const proxy = overrides.proxy ?? rng.chance(node.domestic ? 0.35 : 0.62);
  return {
    ip: makeIp(rng),
    asn: node.asn,
    asnOrg: node.asnOrg,
    hosting: node.hosting,
    proxy,
    geo: { ...node.geo },
    ...overrides,
  };
}

export function makeFingerprint(rng: Rng, opts: {
  tooling: string[];
  ttps: string[];
  locales: string[];
  anonymizers: Fingerprint["anonymizer"][];
  seed: string;
}): Fingerprint {
  const anonymizer = rng.pick(opts.anonymizers);
  const locale = rng.pick(opts.locales);
  const c2Pool = [
    "185.220.101.44:443 (TLS SNI: update.microsoft-cdn.net)",
    "45.155.205.233:8443 (Tor relay front)",
    "91.219.236.18:4443 (Cobalt Strike teamserver)",
    "cdn-sync-service.online:443",
    "104.21.68.91:2053 (Cloudflare worker tunnel)",
    "176.113.115.4:9001 (Tor guard)",
  ];
  const walletPool = [
    "47kQ8Zp3aTqL9xYb2mNv5r6Cw1dE4fG7hJ8kL9mN0pQ1rS2tU3vW4xY5zA6bC",
    "0x7f9a3C2b8D4e6F1a5B3c9D2e8F4a6B1c3D7e9F2a",
    "bc1q9d4ywgfnd8h43da5tpcxcn6ajv590cg6d3tg6axemvljvt2k76zs50tv4qak2",
    "TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE",
    "4AdUndXHHZ6cfufTMvppY6JwXNouMBzSkbLYfpAV5Usx3skxNgYeYTRj5UzqtREoS44qo9mtmXCqY45DJ852K5Jv2684Rge",
  ];
  const inputPool =
    locale === "zh-CN"
      ? ["Pinyin IME composition events detected", "Full-width punctuation in input", "CJK candidate-window timing"]
      : locale === "ru-RU"
        ? ["Cyrillic-to-Latin transliteration typos", "ЙЦУКЕН layout residual keystrokes", "Russian-language clipboard fragments"]
        : locale.startsWith("pt")
          ? ["Brazilian ABNT2 layout hints", "pt-BR colloquialisms in prompts"]
          : ["US-QWERTY layout", "Mixed case autocorrect disable"];

  return {
    toolHash: shortHash(`${opts.seed}:${opts.tooling.join("|")}`, 12),
    tooling: opts.tooling,
    ttps: opts.ttps,
    c2Indicators: rng.sample(c2Pool, rng.int(1, 2)),
    wallets: rng.chance(0.55) ? rng.sample(walletPool, 1) : [],
    anonymizer,
    localeFingerprint: locale,
    inputArtifacts: rng.sample(inputPool, Math.min(2, inputPool.length)),
  };
}

export function timezoneFor(locale: string | null | undefined): string {
  switch (locale) {
    case "ru-RU":
    case "uk-UA":
      return "UTC+3 (MSK)";
    case "zh-CN":
    case "ko-KR":
    case "zh-TW":
      return "UTC+8 (CST)";
    case "fa-IR":
      return "UTC+3:30 (IRST)";
    case "ar-EG":
      return "UTC+2 (EET)";
    case "tr-TR":
      return "UTC+3 (TRT)";
    case "pt-BR":
      return "UTC-3 (BRT)";
    case "id-ID":
    case "vi-VN":
      return "UTC+7 (ICT)";
    case "hi-IN":
    case "en-IN":
      return "UTC+5:30 (IST)";
    case "es-ES":
    case "ro-RO":
      return "UTC+2 (EET)";
    default:
      return "UTC+0 (GMT)";
  }
}
