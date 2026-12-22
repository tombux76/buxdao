import { getPool } from "@/lib/db";

/** Competition opens at announcement time on 22 Dec 2026. */
export const BONUS_COMP_STARTS_AT = "2026-12-22T16:33:00.000Z";
/** Midnight EST at the close of 31 Dec 2026 (America/New_York, UTC-5). */
export const BONUS_COMP_ENDS_AT = "2027-01-01T05:00:00.000Z";

export const BONUS_COMP_PRIZES = [
  { place: 1, amount: 200_000 },
  { place: 2, amount: 100_000 },
  { place: 3, amount: 50_000 },
] as const;

export type BonusCompStatus = "upcoming" | "live" | "ended";

export type BonusCompEntry = {
  rank: number;
  displayName: string;
  discordUsername: string | null;
  discordImage: string | null;
  totalPlays: number;
  slotsPlays: number;
  coinflipPlays: number;
  roulettePlays: number;
  prizeEmpire: number | null;
};

export type BonusCompLeaderboard = {
  startsAt: string;
  endsAt: string;
  status: BonusCompStatus;
  prizes: typeof BONUS_COMP_PRIZES;
  leaderboard: BonusCompEntry[];
};

type CompRow = {
  display_name: string | null;
  discord_username: string | null;
  discord_image: string | null;
  wallet_address: string;
  total_plays: number | string;
  slots_plays: number | string;
  coinflip_plays: number | string;
  roulette_plays: number | string;
};

export function getBonusCompStatus(now = new Date()): BonusCompStatus {
  const start = new Date(BONUS_COMP_STARTS_AT).getTime();
  const end = new Date(BONUS_COMP_ENDS_AT).getTime();
  const t = now.getTime();
  if (t < start) return "upcoming";
  if (t >= end) return "ended";
  return "live";
}

function prizeForRank(rank: number): number | null {
  return BONUS_COMP_PRIZES.find((prize) => prize.place === rank)?.amount ?? null;
}

function shortWallet(address: string) {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

export async function getBonusCompLeaderboard(limit = 25): Promise<BonusCompLeaderboard> {
  const pool = getPool();
  const capped = Math.min(Math.max(limit, 1), 100);

  const { rows } = await pool.query<CompRow>(
    `WITH plays AS (
       SELECT wallet_address, timestamp, 'slots'::text AS game
       FROM slots_game_history
       WHERE token_used = 'bux'
         AND timestamp >= $1::timestamptz
         AND timestamp < $2::timestamptz
       UNION ALL
       SELECT wallet_address, timestamp, 'coinflip'::text
       FROM coinflip_game_history
       WHERE token_used = 'bux'
         AND timestamp >= $1::timestamptz
         AND timestamp < $2::timestamptz
       UNION ALL
       SELECT wallet_address, timestamp, 'roulette'::text
       FROM roulette_game_history
       WHERE token_used = 'bux'
         AND timestamp >= $1::timestamptz
         AND timestamp < $2::timestamptz
     ),
     wallet_totals AS (
       SELECT wallet_address,
              COUNT(*)::int AS total_plays,
              COUNT(*) FILTER (WHERE game = 'slots')::int AS slots_plays,
              COUNT(*) FILTER (WHERE game = 'coinflip')::int AS coinflip_plays,
              COUNT(*) FILTER (WHERE game = 'roulette')::int AS roulette_plays,
              MAX(timestamp) AS last_play_at
       FROM plays
       GROUP BY wallet_address
     ),
     identified AS (
       SELECT COALESCE('user:' || uw.user_id::text, 'wallet:' || wt.wallet_address) AS player_key,
              uw.user_id,
              wt.wallet_address,
              wt.total_plays,
              wt.slots_plays,
              wt.coinflip_plays,
              wt.roulette_plays,
              wt.last_play_at
       FROM wallet_totals wt
       LEFT JOIN user_wallets uw ON uw.wallet_address = wt.wallet_address
     ),
     agg AS (
       SELECT player_key,
              MAX(user_id) AS user_id,
              MIN(wallet_address) AS wallet_address,
              SUM(total_plays)::int AS total_plays,
              SUM(slots_plays)::int AS slots_plays,
              SUM(coinflip_plays)::int AS coinflip_plays,
              SUM(roulette_plays)::int AS roulette_plays,
              MAX(last_play_at) AS last_play_at
       FROM identified
       GROUP BY player_key
     )
     SELECT COALESCE(u.discord_username, a.wallet_address) AS display_name,
            u.discord_username,
            u.discord_image,
            a.wallet_address,
            a.total_plays,
            a.slots_plays,
            a.coinflip_plays,
            a.roulette_plays
     FROM agg a
     LEFT JOIN users u ON u.id = a.user_id
     ORDER BY a.total_plays DESC, a.last_play_at ASC
     LIMIT $3`,
    [BONUS_COMP_STARTS_AT, BONUS_COMP_ENDS_AT, capped],
  );

  const leaderboard = rows.map((row, index) => {
    const rank = index + 1;
    const displayName = row.discord_username || shortWallet(row.wallet_address);
    return {
      rank,
      displayName,
      discordUsername: row.discord_username,
      discordImage: row.discord_image,
      totalPlays: Number(row.total_plays) || 0,
      slotsPlays: Number(row.slots_plays) || 0,
      coinflipPlays: Number(row.coinflip_plays) || 0,
      roulettePlays: Number(row.roulette_plays) || 0,
      prizeEmpire: prizeForRank(rank),
    };
  });

  return {
    startsAt: BONUS_COMP_STARTS_AT,
    endsAt: BONUS_COMP_ENDS_AT,
    status: getBonusCompStatus(),
    prizes: BONUS_COMP_PRIZES,
    leaderboard,
  };
}
