import { after, type NextRequest } from "next/server";
import { runCasinoHandler } from "@/lib/casino/node-handler";
import { runGuardedCasinoPost } from "@/lib/casino/guarded-handler";
import {
  announceCoinflipPurchase,
  announceCoinflipWin,
  coinflipPurchaseFromBody,
  coinflipWinFromResponse,
} from "@/lib/casino/coinflip-discord";
import {
  announceRoulettePurchase,
  announceRouletteWin,
  roulettePurchaseFromBody,
  rouletteWinFromResponse,
} from "@/lib/casino/roulette-discord";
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

  const slotsPurchase = slotsPurchaseFromBody(body);
  const slotsWin = slotsWinFromResponse(body, payload);
  const coinflipPurchase = coinflipPurchaseFromBody(body);
  const coinflipWin = coinflipWinFromResponse(body, payload);
  const roulettePurchase = roulettePurchaseFromBody(body);
  const rouletteWin = rouletteWinFromResponse(body, payload);

  if (slotsPurchase || slotsWin || coinflipPurchase || coinflipWin || roulettePurchase || rouletteWin) {
    const walletAddress =
      slotsPurchase?.walletAddress ||
      slotsWin?.walletAddress ||
      coinflipPurchase?.walletAddress ||
      coinflipWin?.walletAddress ||
      roulettePurchase?.walletAddress ||
      rouletteWin?.walletAddress ||
      "";
    const identity = walletAddress ? await loadSlotsPlayerIdentity(walletAddress) : undefined;
    after(async () => {
      try {
        if (slotsPurchase) await announceSlotsPurchase({ ...slotsPurchase, identity });
        if (slotsWin) await announceSlotsWin({ ...slotsWin, identity });
        if (coinflipPurchase) await announceCoinflipPurchase({ ...coinflipPurchase, identity });
        if (coinflipWin) await announceCoinflipWin({ ...coinflipWin, identity });
        if (roulettePurchase) await announceRoulettePurchase({ ...roulettePurchase, identity });
        if (rouletteWin) await announceRouletteWin({ ...rouletteWin, identity });
      } catch (error) {
        console.error("Casino Discord notification failed:", error);
      }
    });
  }

  return response;
}

export async function OPTIONS(request: NextRequest) {
  return runCasinoHandler(request, HANDLER);
}
