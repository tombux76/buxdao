import sharp from "sharp";
import { auth } from "@/auth";
import { getPool } from "@/lib/db";
import type { APIEmbed } from "@/lib/discord/embed-types";
import { absoluteSiteUrl, formatBux, shortWallet } from "@/lib/discord/embed-types";
import { getDiscordBotToken } from "@/lib/nft-activity/config";

const SLOTS_CHANNEL_ID =
  process.env.DISCORD_SLOTS_CHANNEL_ID?.trim() || "1584256598761803976";
const CASINO_THUMBNAIL_PATH = "/products/casino.png";
const CASINO_PURCHASE_IMAGE_PATH = "/products/casino-purchase.jpg";
const MAX_COST_PER_SPIN = 1500;

export type SlotsPlayerIdentity = {
  discordId: string | null;
  displayName: string;
};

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

function slotsPlayUrl(): string {
  return absoluteSiteUrl("/games/slots");
}

function mentionContent(identity: SlotsPlayerIdentity): string {
  return identity.discordId ? `<@${identity.discordId}>` : identity.displayName;
}

export async function loadSlotsPlayerIdentity(walletAddress: string): Promise<SlotsPlayerIdentity> {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (userId) {
      const pool = getPool();
      const { rows } = await pool.query<{
        discord_id: string | null;
        discord_username: string | null;
      }>(
        `SELECT
           COALESCE(u.discord_id, a."providerAccountId") AS discord_id,
           u.discord_username
         FROM users u
         LEFT JOIN accounts a ON a."userId" = u.id AND a.provider = 'discord'
         WHERE u.id = $1
         LIMIT 1`,
        [userId],
      );
      const row = rows[0];
      if (row?.discord_username || row?.discord_id) {
        return {
          discordId: row.discord_id,
          displayName: row.discord_username?.trim() || shortWallet(walletAddress),
        };
      }
    }
  } catch (error) {
    console.warn("Slots Discord identity lookup failed:", error);
  }

  return { discordId: null, displayName: shortWallet(walletAddress) };
}

async function fetchSymbolImage(symbolIndex: number): Promise<Buffer> {
  const fileNumber = symbolIndex + 1;
  const url = absoluteSiteUrl(`/images/bux-slots/${fileNumber}.png`);
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Could not load slots symbol ${fileNumber}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

async function buildWinLineImage(symbols: Buffer[]): Promise<DiscordFile> {
  const tile = 220;
  const gap = 12;
  const pad = 16;
  const width = pad * 2 + tile * 3 + gap * 2;
  const height = pad * 2 + tile;
  const tiles = await Promise.all(
    symbols.map((symbol) =>
      sharp(symbol)
        .resize(tile, tile, {
          fit: "contain",
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        })
        .png()
        .toBuffer(),
    ),
  );

  const bytes = await sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 246, g: 237, b: 216, alpha: 1 },
    },
  })
    .composite(
      tiles.map((input, index) => ({
        input,
        left: pad + index * (tile + gap),
        top: pad,
      })),
    )
    .png()
    .toBuffer();

  return {
    name: "slots-winline.png",
    bytes,
    type: "image/png",
  };
}

async function postSlotsDiscordMessage(params: {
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

  const response = await fetch(`https://discord.com/api/v10/channels/${SLOTS_CHANNEL_ID}/messages`, {
    method: "POST",
    headers,
    body,
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`Discord slots post failed (${response.status}): ${text.slice(0, 300)}`);
  }
}

export async function announceSlotsPurchase(params: {
  walletAddress: string;
  spins: number;
  costPerSpin: number;
  identity?: SlotsPlayerIdentity;
}): Promise<void> {
  const identity = params.identity ?? (await loadSlotsPlayerIdentity(params.walletAddress));
  const totalBux = params.spins * params.costPerSpin;
  const embed: APIEmbed = {
    title: "Slots purchase",
    description: `**${identity.displayName}** bought **${params.spins.toLocaleString()} spins** for **${formatBux(totalBux)} BUX**.`,
    color: 0x3dd6f5,
    thumbnail: { url: casinoThumbnailUrl() },
    image: { url: casinoPurchaseImageUrl() },
    fields: [
      { name: "Spins", value: params.spins.toLocaleString(), inline: true },
      { name: "BUX value", value: `${formatBux(totalBux)} BUX`, inline: true },
      { name: "Cost per spin", value: `${formatBux(params.costPerSpin)} BUX`, inline: true },
    ],
    footer: { text: "BUX Casino · Slots" },
    url: slotsPlayUrl(),
  };

  await postSlotsDiscordMessage({
    content: `${mentionContent(identity)} bought spins.`,
    embed,
    mentionUserId: identity.discordId,
  });
}

export async function announceSlotsWin(params: {
  walletAddress: string;
  wonAmount: number;
  resultSymbols: number[];
  identity?: SlotsPlayerIdentity;
}): Promise<void> {
  const identity = params.identity ?? (await loadSlotsPlayerIdentity(params.walletAddress));
  const symbols = params.resultSymbols.slice(0, 3).map((symbol) => {
    const index = Number(symbol);
    return Number.isInteger(index) && index >= 0 && index <= 7 ? index : 0;
  });
  while (symbols.length < 3) symbols.push(0);

  const symbolImages = await Promise.all(symbols.map((symbol) => fetchSymbolImage(symbol)));
  const winLine = await buildWinLineImage(symbolImages);
  const embed: APIEmbed = {
    title: "Slots win",
    description: `**${identity.displayName}** won **${formatBux(params.wonAmount)} BUX**.`,
    color: 0xf5c542,
    thumbnail: { url: casinoThumbnailUrl() },
    image: { url: "attachment://slots-winline.png" },
    fields: [{ name: "Won", value: `${formatBux(params.wonAmount)} BUX`, inline: true }],
    footer: { text: "BUX Casino · Slots" },
    url: slotsPlayUrl(),
  };

  await postSlotsDiscordMessage({
    content: `${mentionContent(identity)} won on slots.`,
    embed,
    mentionUserId: identity.discordId,
    files: [winLine],
  });
}

export function slotsPurchaseFromBody(body: unknown): {
  walletAddress: string;
  spins: number;
  costPerSpin: number;
} | null {
  if (!body || typeof body !== "object") return null;
  const record = body as Record<string, unknown>;
  const gameType = String(record.gameType || "slots").toLowerCase();
  if (gameType !== "slots") return null;
  const spins = Number(record.spinsPurchased);
  if (!Number.isFinite(spins) || spins <= 0) return null;
  const walletAddress = typeof record.walletAddress === "string" ? record.walletAddress : "";
  if (!walletAddress) return null;
  const costPerSpin = Math.min(
    Math.max(Math.floor(Number(record.spinCost) || 100), 1),
    MAX_COST_PER_SPIN,
  );
  return { walletAddress, spins, costPerSpin };
}

export function slotsWinFromResponse(body: unknown, payload: unknown): {
  walletAddress: string;
  wonAmount: number;
  resultSymbols: number[];
} | null {
  if (!body || typeof body !== "object" || !payload || typeof payload !== "object") return null;
  const request = body as Record<string, unknown>;
  const response = payload as Record<string, unknown>;
  const gameType = String(request.gameType || "slots").toLowerCase();
  if (gameType !== "slots") return null;
  if (request.spin !== true && request.requestSpin !== true) return null;
  const wonAmount = Number(response.wonAmount);
  if (!Number.isFinite(wonAmount) || wonAmount <= 0) return null;
  const walletAddress = typeof request.walletAddress === "string" ? request.walletAddress : "";
  if (!walletAddress) return null;
  const resultSymbols = Array.isArray(response.resultSymbols)
    ? response.resultSymbols.map((symbol) => Number(symbol))
    : [];
  return { walletAddress, wonAmount, resultSymbols };
}
