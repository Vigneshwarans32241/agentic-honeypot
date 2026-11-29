import { NextResponse } from "next/server";
import { generateDataset } from "@/lib/generator";

export const dynamic = "force-dynamic";

/**
 * Server-side export of the seeded intelligence dataset.
 * Useful for SIEM ingestion demos and for verifying the generator
 * without a browser.
 */
export async function GET() {
  const dataset = generateDataset(20261129);
  return NextResponse.json({
    generatedAt: dataset.generatedAt,
    counts: {
      services: dataset.services.length,
      sessions: dataset.sessions.length,
      suspects: dataset.suspects.length,
      campaigns: dataset.campaigns.length,
      cases: dataset.cases.length,
      agents: dataset.agents.length,
      world: dataset.world.length,
      scans: dataset.scans.length,
    },
    dataset,
  });
}
