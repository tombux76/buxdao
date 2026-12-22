import { NextResponse } from "next/server";
import { getBonusCompLeaderboard } from "@/lib/casino/bonus-comp";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const data = await getBonusCompLeaderboard(25);
    return NextResponse.json(data);
  } catch (error) {
    console.error("[bonus-comp]", error);
    return NextResponse.json({ error: "Failed to load bonus competition" }, { status: 500 });
  }
}
