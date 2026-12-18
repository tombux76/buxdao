import { getHeliusRpcUrlCandidates } from "@/lib/helius-rpc";
import { fetchWalletBuxBalanceViaRpc } from "@/lib/solana/bux-token-accounts";

/** Whole $BUX balance for a wallet. Throws if every RPC fails, so the game can try the wallet directly. */
export async function fetchCasinoBuxBalance(wallet: string): Promise<number> {
  return fetchWalletBuxBalanceViaRpc(wallet);
}

/** Server-side RPC (may include Helius API key). Never expose to the browser. */
export function getCasinoRpcUrl(): string {
  const heliusUrls = getHeliusRpcUrlCandidates();
  if (heliusUrls.length > 0) {
    return heliusUrls[0]!;
  }
  return (
    process.env.SOLANA_RPC_URL?.trim() ||
    process.env.NEXT_PUBLIC_SOLANA_RPC_URL?.trim() ||
    "https://api.mainnet-beta.solana.com"
  );
}

/** Browser-safe RPC — absolute same-origin proxy URL for web3.js Connection. */
export function getPublicCasinoRpcUrl(origin?: string): string {
  const path = "/api/solana/rpc";
  if (origin) {
    return `${origin.replace(/\/$/, "")}${path}`;
  }
  return path;
}

export function isValidSolanaWallet(address: string): boolean {
  return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address.trim());
}
