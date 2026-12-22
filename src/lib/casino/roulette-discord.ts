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
const CASINO_PURCHASE_IMAGE_PATH = "/products/casino-purchase.jpg";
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

function casinoPurchaseImageUrl(): string {
  return absoluteSiteUrl(CASINO_PURCHASE_IMAGE_PATH);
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
    : { r: 42, g: 38, b: 36 };
}

const DIGIT_W = 100;
const DIGIT_H = 150;
const DIGIT_PATHS: Record<string, string> = {
  "0": "M50 6 C22 6 8 28 8 75 C8 122 22 144 50 144 C78 144 92 122 92 75 C92 28 78 6 50 6 Z M50 30 C64 30 72 44 72 75 C72 106 64 120 50 120 C36 120 28 106 28 75 C28 44 36 30 50 30 Z",
  "1": "M34 34 L58 8 L78 8 L78 142 L50 142 L50 40 L28 54 L18 36 Z",
  "2": "M16 46 C16 20 32 6 52 6 C76 6 90 22 90 44 C90 62 78 74 58 88 L36 104 L90 104 L90 142 L12 142 L12 112 L52 78 C66 66 70 58 70 46 C70 34 62 26 50 26 C38 26 32 34 32 46 Z",
  "3": "M18 28 C26 12 40 6 54 6 C78 6 90 20 90 40 C90 54 82 64 68 70 C84 76 94 88 94 106 C94 130 76 144 50 144 C32 144 18 136 10 122 L30 108 C36 118 44 124 52 124 C64 124 72 116 72 106 C72 94 62 86 46 86 L38 86 L38 66 L46 66 C60 66 68 58 68 46 C68 34 60 26 50 26 C40 26 34 32 30 40 Z",
  "4": "M62 8 L86 8 L86 92 L98 92 L98 116 L86 116 L86 142 L60 142 L60 116 L8 116 L8 90 Z M60 92 L60 42 L30 92 Z",
  "5": "M84 8 L84 30 L36 30 L32 62 C40 56 50 52 60 52 C82 52 94 68 94 96 C94 126 76 144 48 144 C28 144 14 134 8 118 L30 106 C34 116 40 122 50 122 C62 122 70 112 70 96 C70 80 62 72 48 72 C40 72 34 76 28 82 L12 74 L20 8 Z",
  "6": "M78 28 C70 14 58 6 44 6 C20 6 8 28 8 76 C8 118 22 144 50 144 C76 144 92 126 92 100 C92 76 76 60 54 60 C42 60 32 66 26 76 C28 42 36 28 50 28 C58 28 64 32 68 40 Z M50 80 C62 80 70 88 70 102 C70 116 62 124 50 124 C38 124 30 116 30 102 C30 88 38 80 50 80 Z",
  "7": "M12 8 L90 8 L90 30 L48 142 L20 142 L62 32 L12 32 Z",
  "8": "M50 6 C26 6 12 20 12 40 C12 54 20 64 32 70 C18 76 8 90 8 108 C8 130 24 144 50 144 C76 144 92 130 92 108 C92 90 82 76 68 70 C80 64 88 54 88 40 C88 20 74 6 50 6 Z M50 26 C60 26 66 32 66 42 C66 52 60 58 50 58 C40 58 34 52 34 42 C34 32 40 26 50 26 Z M50 80 C62 80 70 88 70 104 C70 118 62 126 50 126 C38 126 30 118 30 104 C30 88 38 80 50 80 Z",
  "9": "M50 6 C24 6 8 24 8 50 C8 74 24 90 46 90 C58 90 68 84 74 74 C72 108 64 122 50 122 C42 122 36 118 32 110 L22 122 C30 136 40 144 56 144 C80 144 92 122 92 74 C92 28 78 6 50 6 Z M50 26 C62 26 70 34 70 48 C70 62 62 70 50 70 C38 70 30 62 30 48 C30 34 38 26 50 26 Z",
};

function resultImageSvg(result: string): string {
  const size = 512;
  const pad = 18;
  const color = resultColor(result);
  const digits = result.split("");
  const gap = digits.length > 1 ? 16 : 0;
  let digitH = size - pad * 2;
  let digitW = digitH * (DIGIT_W / DIGIT_H);
  const maxW = size - pad * 2;
  const totalW = digitW * digits.length + gap * (digits.length - 1);
  if (totalW > maxW) {
    const scale = maxW / totalW;
    digitW *= scale;
    digitH *= scale;
  }
  const startX = (size - (digitW * digits.length + gap * (digits.length - 1))) / 2;
  const startY = (size - digitH) / 2;
  const paths = digits
    .map((digit, index) => {
      const path = DIGIT_PATHS[digit];
      if (!path) return "";
      const x = startX + index * (digitW + gap);
      return `<path transform="translate(${x} ${startY}) scale(${digitW / DIGIT_W} ${digitH / DIGIT_H})" fill="#ffffff" fill-rule="evenodd" d="${path}"/>`;
    })
    .join("");

  return `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${size}" height="${size}" rx="48" fill="rgb(${color.r},${color.g},${color.b})"/>
    <rect x="10" y="10" width="${size - 20}" height="${size - 20}" rx="40" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="8"/>
    ${paths}
  </svg>`;
}

async function buildResultImage(result: string): Promise<DiscordFile> {
  const bytes = await sharp(Buffer.from(resultImageSvg(result))).png().toBuffer();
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
    image: { url: casinoPurchaseImageUrl() },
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
