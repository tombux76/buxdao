import sharp from "sharp";
import { getDiscordBotToken } from "@/lib/nft-activity/config";
import type { APIEmbed } from "@/lib/discord/embed-types";
import { absoluteSiteUrl, formatBux } from "@/lib/discord/embed-types";
import {
  loadSlotsPlayerIdentity,
  type SlotsPlayerIdentity,
} from "@/lib/casino/slots-discord";

const ROULETTE_CHANNEL_ID =
  process.env.DISCORD_ROULETTE_CHANNEL_ID?.trim() || "1584259789498745004";
const CASINO_THUMBNAIL_PATH = "/products/casino.png";
const MAX_COST_PER_CHIP = 1500;
const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

type DiscordFile = {
  name: string;
  bytes: Buffer;
  type: string;
};

function casinoThumbnailUrl(): string {
  return absoluteSiteUrl(CASINO_THUMBNAIL_PATH);
}

function roulettePlayUrl(): string {
  return absoluteSiteUrl("/games/roulette");
}

function mentionContent(identity: SlotsPlayerIdentity): string {
  return identity.discordId ? `<@${identity.discordId}>` : identity.displayName;
}

function normalizeResult(value: unknown): string | null {
  if (value === 0 || value === "0") return "0";
  if (value === "00") return "00";
  const num = Number(value);
  if (Number.isInteger(num) && num >= 1 && num <= 36) return String(num);
  return null;
}

function resultColor(result: string): { r: number; g: number; b: number } {
  if (result === "0" || result === "00") return { r: 13, g: 125, b: 58 };
  return RED_NUMBERS.has(Number(result))
    ? { r: 185, g: 28, b: 28 }
    : { r: 28, g: 25, b: 23 };
}

async function buildResultImage(result: string): Promise<DiscordFile> {
  const size = 280;
  const color = resultColor(result);
  const svg = Buffer.from(
    `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${size}" height="${size}" rx="28" fill="rgb(${color.r},${color.g},${color.b})"/>
      <text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle"
        font-family="Arial, Helvetica, sans-serif" font-size="120" font-weight="700" fill="#ffffff">${result}</text>
    </svg>`,
  );
  const bytes = await sharp(svg).png().toBuffer();
  return {
    name: "roulette-result.png",
    bytes,
    type: "image/png",
  };
}

async function postRouletteDiscordMessage(params: {
  content: string;
  embed: APIEmbed;
  mentionUserId?: string | null;
  files?: DiscordFile[];
}): Promise<void> {
  const token = getDiscordBotToken();
  if (!token) {
    throw new Error("DISCORD_BOT_TOKEN is not configured");
  }

  const payload: Record<string, unknown> = {
    content: params.content,
    embeds: [params.embed],
    allowed_mentions: params.mentionUserId
      ? { users: [params.mentionUserId] }
      : { parse: [] },
  };

  const files = params.files ?? [];
  let body: BodyInit;
  const headers: Record<string, string> = {
    Authorization: `Bot ${token}`,
  };

  if (files.length > 0) {
    const form = new FormData();
    payload.attachments = files.map((file, index) => ({
      id: index,
      filename: file.name,
    }));
    form.append("payload_json", JSON.stringify(payload));
    files.forEach((file, index) => {
      form.append(
        `files[${index}]`,
        new Blob([new Uint8Array(file.bytes)], { type: file.type }),
        file.name,
      );
    });
    body = form;
  } else {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(payload);
  }

  const response = await fetch(`https://discord.com/api/v10/channels/${ROULETTE_CHANNEL_ID}/messages`, {
    method: "POST",
    headers,
    body,
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`Discord roulette post failed (${response.status}): ${text.slice(0, 300)}`);
  }
}

export async function announceRoulettePurchase(params: {
  walletAddress: string;
  chips: number;
  costPerChip: number;
  identity?: SlotsPlayerIdentity;
}): Promise<void> {
  const identity = params.identity ?? (await loadSlotsPlayerIdentity(params.walletAddress));
  const totalBux = params.chips * params.costPerChip;
  const embed: APIEmbed = {
    title: "Roulette purchase",
    description: `**${identity.displayName}** bought **${params.chips.toLocaleString()} chips** for **${formatBux(totalBux)} BUX**.`,
    color: 0x3dd6f5,
    thumbnail: { url: casinoThumbnailUrl() },
    fields: [
      { name: "Chips", value: params.chips.toLocaleString(), inline: true },
      { name: "BUX value", value: `${formatBux(totalBux)} BUX`, inline: true },
      { name: "Cost per chip", value: `${formatBux(params.costPerChip)} BUX`, inline: true },
    ],
    footer: { text: "BUX Casino · Roulette" },
    url: roulettePlayUrl(),
  };

  await postRouletteDiscordMessage({
    content: `${mentionContent(identity)} bought chips.`,
    embed,
    mentionUserId: identity.discordId,
  });
}

export async function announceRouletteWin(params: {
  walletAddress: string;
  wonAmount: number;
  result: string;
  identity?: SlotsPlayerIdentity;
}): Promise<void> {
  const identity = params.identity ?? (await loadSlotsPlayerIdentity(params.walletAddress));
  const resultImage = await buildResultImage(params.result);
  const embed: APIEmbed = {
    title: "Roulette win",
    description: `**${identity.displayName}** won **${formatBux(params.wonAmount)} BUX** on **${params.result}**.`,
    color: 0xf5c542,
    thumbnail: { url: casinoThumbnailUrl() },
    image: { url: "attachment://roulette-result.png" },
    fields: [
      { name: "Won", value: `${formatBux(params.wonAmount)} BUX`, inline: true },
      { name: "Result", value: params.result, inline: true },
    ],
    footer: { text: "BUX Casino · Roulette" },
    url: roulettePlayUrl(),
  };

  await postRouletteDiscordMessage({
    content: `${mentionContent(identity)} won on roulette.`,
    embed,
    mentionUserId: identity.discordId,
    files: [resultImage],
  });
}

export function roulettePurchaseFromBody(body: unknown): {
  walletAddress: string;
  chips: number;
  costPerChip: number;
} | null {
  if (!body || typeof body !== "object") return null;
  const record = body as Record<string, unknown>;
  const gameType = String(record.gameType || "").toLowerCase();
  if (gameType !== "roulette") return null;
  const chips = Number(record.chipsPurchased);
  if (!Number.isFinite(chips) || chips <= 0) return null;
  const walletAddress = typeof record.walletAddress === "string" ? record.walletAddress : "";
  if (!walletAddress) return null;
  const costPerChip = Math.min(
    Math.max(Math.floor(Number(record.costPerChip) || 100), 1),
    MAX_COST_PER_CHIP,
  );
  return { walletAddress, chips, costPerChip };
}

export function rouletteWinFromResponse(body: unknown, payload: unknown): {
  walletAddress: string;
  wonAmount: number;
  result: string;
} | null {
  if (!body || typeof body !== "object" || !payload || typeof payload !== "object") return null;
  const request = body as Record<string, unknown>;
  const response = payload as Record<string, unknown>;
  const gameType = String(request.gameType || "").toLowerCase();
  if (gameType !== "roulette") return null;
  if (!request.bets || typeof request.bets !== "object") return null;
  const wonAmount = Number(response.wonAmount);
  if (!Number.isFinite(wonAmount) || wonAmount <= 0) return null;
  const walletAddress = typeof request.walletAddress === "string" ? request.walletAddress : "";
  if (!walletAddress) return null;
  const result = normalizeResult(response.result);
  if (!result) return null;
  return { walletAddress, wonAmount, result };
}
