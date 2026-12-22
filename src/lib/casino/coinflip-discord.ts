import { getDiscordBotToken } from "@/lib/nft-activity/config";
import type { APIEmbed } from "@/lib/discord/embed-types";
import { absoluteSiteUrl, formatBux } from "@/lib/discord/embed-types";
import {
  loadSlotsPlayerIdentity,
  type SlotsPlayerIdentity,
} from "@/lib/casino/slots-discord";

const COINFLIP_CHANNEL_ID =
  process.env.DISCORD_COINFLIP_CHANNEL_ID?.trim() || "1584259709722955990";
const CASINO_THUMBNAIL_PATH = "/products/casino.png";
const CASINO_PURCHASE_IMAGE_PATH = "/products/casino-purchase.jpg";
const MAX_COST_PER_FLIP = 1500;

type CoinSide = "heads" | "tails";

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

function coinflipPlayUrl(): string {
  return absoluteSiteUrl("/games/coinflip");
}

function mentionContent(identity: SlotsPlayerIdentity): string {
  return identity.discordId ? `<@${identity.discordId}>` : identity.displayName;
}

function asCoinSide(value: unknown): CoinSide | null {
  const side = String(value || "").toLowerCase();
  return side === "heads" || side === "tails" ? side : null;
}

function coinImagePath(side: CoinSide): string {
  return side === "tails" ? "/casino/images/bux-tails.png" : "/casino/images/bux-heads.png";
}

async function fetchCoinImage(side: CoinSide): Promise<DiscordFile> {
  const url = absoluteSiteUrl(coinImagePath(side));
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Could not load coin ${side} image`);
  }
  return {
    name: `coinflip-${side}.png`,
    bytes: Buffer.from(await response.arrayBuffer()),
    type: "image/png",
  };
}

async function postCoinflipDiscordMessage(params: {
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

  const response = await fetch(`https://discord.com/api/v10/channels/${COINFLIP_CHANNEL_ID}/messages`, {
    method: "POST",
    headers,
    body,
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`Discord coin flip post failed (${response.status}): ${text.slice(0, 300)}`);
  }
}

export async function announceCoinflipPurchase(params: {
  walletAddress: string;
  flips: number;
  costPerFlip: number;
  identity?: SlotsPlayerIdentity;
}): Promise<void> {
  const identity = params.identity ?? (await loadSlotsPlayerIdentity(params.walletAddress));
  const totalBux = params.flips * params.costPerFlip;
  const embed: APIEmbed = {
    title: "Coin flip purchase",
    description: `**${identity.displayName}** bought **${params.flips.toLocaleString()} flips** for **${formatBux(totalBux)} BUX**.`,
    color: 0x3dd6f5,
    thumbnail: { url: casinoThumbnailUrl() },
    image: { url: casinoPurchaseImageUrl() },
    fields: [
      { name: "Flips", value: params.flips.toLocaleString(), inline: true },
      { name: "BUX value", value: `${formatBux(totalBux)} BUX`, inline: true },
      { name: "Cost per flip", value: `${formatBux(params.costPerFlip)} BUX`, inline: true },
    ],
    footer: { text: "BUX Casino · Coin flip" },
    url: coinflipPlayUrl(),
  };

  await postCoinflipDiscordMessage({
    content: `${mentionContent(identity)} bought flips.`,
    embed,
    mentionUserId: identity.discordId,
  });
}

export async function announceCoinflipWin(params: {
  walletAddress: string;
  wonAmount: number;
  result: CoinSide;
  identity?: SlotsPlayerIdentity;
}): Promise<void> {
  const identity = params.identity ?? (await loadSlotsPlayerIdentity(params.walletAddress));
  const coinImage = await fetchCoinImage(params.result);
  const sideLabel = params.result === "tails" ? "Tails" : "Heads";
  const embed: APIEmbed = {
    title: "Coin flip win",
    description: `**${identity.displayName}** won **${formatBux(params.wonAmount)} BUX** on **${sideLabel}**.`,
    color: 0xf5c542,
    thumbnail: { url: casinoThumbnailUrl() },
    image: { url: `attachment://${coinImage.name}` },
    fields: [
      { name: "Won", value: `${formatBux(params.wonAmount)} BUX`, inline: true },
      { name: "Result", value: sideLabel, inline: true },
    ],
    footer: { text: "BUX Casino · Coin flip" },
    url: coinflipPlayUrl(),
  };

  await postCoinflipDiscordMessage({
    content: `${mentionContent(identity)} won on coin flip.`,
    embed,
    mentionUserId: identity.discordId,
    files: [coinImage],
  });
}

export function coinflipPurchaseFromBody(body: unknown): {
  walletAddress: string;
  flips: number;
  costPerFlip: number;
} | null {
  if (!body || typeof body !== "object") return null;
  const record = body as Record<string, unknown>;
  const gameType = String(record.gameType || "").toLowerCase();
  if (gameType !== "coinflip") return null;
  const flips = Number(record.flipsPurchased);
  if (!Number.isFinite(flips) || flips <= 0) return null;
  const walletAddress = typeof record.walletAddress === "string" ? record.walletAddress : "";
  if (!walletAddress) return null;
  const costPerFlip = Math.min(
    Math.max(Math.floor(Number(record.flipCost) || 100), 1),
    MAX_COST_PER_FLIP,
  );
  return { walletAddress, flips, costPerFlip };
}

export function coinflipWinFromResponse(body: unknown, payload: unknown): {
  walletAddress: string;
  wonAmount: number;
  result: CoinSide;
} | null {
  if (!body || typeof body !== "object" || !payload || typeof payload !== "object") return null;
  const request = body as Record<string, unknown>;
  const response = payload as Record<string, unknown>;
  const gameType = String(request.gameType || "").toLowerCase();
  if (gameType !== "coinflip") return null;
  if (!asCoinSide(request.choice)) return null;
  const wonAmount = Number(response.wonAmount);
  if (!Number.isFinite(wonAmount) || wonAmount <= 0) return null;
  const walletAddress = typeof request.walletAddress === "string" ? request.walletAddress : "";
  if (!walletAddress) return null;
  const result = asCoinSide(response.result);
  if (!result) return null;
  return { walletAddress, wonAmount, result };
}
