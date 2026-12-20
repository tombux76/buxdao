import { after, type NextRequest } from "next/server";
import { runCasinoHandler } from "@/lib/casino/node-handler";
import { runGuardedCasinoPost } from "@/lib/casino/guarded-handler";
import {
  announceSlotsPurchase,
  announceSlotsWin,
  loadSlotsPlayerIdentity,
  slotsPurchaseFromBody,
  slotsWinFromResponse,
} from "@/lib/casino/slots-discord";

const HANDLER = "../../../casino-api/save-game.cjs";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  let body: unknown = null;
  try {
    body = await request.clone().json();
  } catch {
    body = null;
  }

  const response = await runGuardedCasinoPost(request, HANDLER);
  if (!response.ok || !body) return response;

  let payload: unknown = null;
  try {
    payload = await response.clone().json();
  } catch {
    payload = null;
  }

  const purchase = slotsPurchaseFromBody(body);
  const win = slotsWinFromResponse(body, payload);

  if (purchase || win) {
    const walletAddress = purchase?.walletAddress || win?.walletAddress || "";
    const identity = walletAddress ? await loadSlotsPlayerIdentity(walletAddress) : undefined;
    after(async () => {
      try {
        if (purchase) await announceSlotsPurchase({ ...purchase, identity });
        if (win) await announceSlotsWin({ ...win, identity });
      } catch (error) {
        console.error("Slots Discord notification failed:", error);
      }
    });
  }

  return response;
}

export async function OPTIONS(request: NextRequest) {
  return runCasinoHandler(request, HANDLER);
}
