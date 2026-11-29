import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "honeynet-ops",
    version: "1.0.0",
    agents: ["ORCHESTRA", "MIRAGE", "PROFILER", "NEXUS", "SENTRY", "GUARDIAN"],
    guardian: "active",
    mode: "synthetic-demonstration",
  });
}
