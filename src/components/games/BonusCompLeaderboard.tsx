import { ChevronDown, Trophy } from "lucide-react";
import type { BonusCompLeaderboard as BonusCompData } from "@/lib/casino/bonus-comp";
import { BONUS_COMP_PRIZES, BONUS_COMP_STARTS_AT } from "@/lib/casino/bonus-comp";

const SNOWFLAKES = [
  { left: "3%", delay: "0s", duration: "7.5s", size: "16px" },
  { left: "9%", delay: "1.1s", duration: "9s", size: "20px" },
  { left: "16%", delay: "0.4s", duration: "6.8s", size: "14px" },
  { left: "23%", delay: "1.8s", duration: "8.4s", size: "18px" },
  { left: "30%", delay: "0.2s", duration: "7.2s", size: "15px" },
  { left: "37%", delay: "1.4s", duration: "9.2s", size: "21px" },
  { left: "44%", delay: "0.7s", duration: "6.5s", size: "14px" },
  { left: "51%", delay: "2.1s", duration: "8s", size: "17px" },
  { left: "58%", delay: "0.3s", duration: "7.8s", size: "20px" },
  { left: "65%", delay: "1.6s", duration: "9.4s", size: "15px" },
  { left: "72%", delay: "0.9s", duration: "6.9s", size: "18px" },
  { left: "79%", delay: "2.4s", duration: "8.6s", size: "16px" },
  { left: "86%", delay: "0.5s", duration: "7.4s", size: "21px" },
  { left: "93%", delay: "1.3s", duration: "8.8s", size: "14px" },
  { left: "7%", delay: "3.2s", duration: "7.1s", size: "13px" },
  { left: "27%", delay: "3.8s", duration: "8.2s", size: "19px" },
  { left: "48%", delay: "2.9s", duration: "6.6s", size: "15px" },
  { left: "69%", delay: "3.5s", duration: "9.1s", size: "17px" },
  { left: "90%", delay: "4.1s", duration: "7.7s", size: "18px" },
] as const;

function formatEmpire(amount: number) {
  return `${amount.toLocaleString()} EMPIRE`;
}

function formatEst(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(iso));
}

function statusLabel(status: BonusCompData["status"]) {
  if (status === "upcoming") return "Starts soon";
  if (status === "ended") return "Finished";
  return "Live now";
}

function PlayerAvatar({ image, name }: { image?: string | null; name?: string | null }) {
  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={image} alt="" className="h-8 w-8 shrink-0 rounded-full" />
    );
  }
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-cyan/15 text-xs font-semibold text-accent-cyan">
      {(name ?? "?").charAt(0).toUpperCase()}
    </div>
  );
}

function Snowfall() {
  return (
    <div className="bonus-comp-snow" aria-hidden>
      {SNOWFLAKES.map((flake) => (
        <span
          key={`${flake.left}-${flake.delay}`}
          style={{
            left: flake.left,
            animationDelay: flake.delay,
            animationDuration: flake.duration,
            fontSize: flake.size,
          }}
        >
          ❄
        </span>
      ))}
    </div>
  );
}

export function BonusCompLeaderboard({
  data,
  error,
}: {
  data: BonusCompData | null;
  error?: string | null;
}) {
  const startsAt = data?.startsAt ?? BONUS_COMP_STARTS_AT;
  const status = data?.status;
  const leaderName = data?.leaderboard[0]?.displayName;
  const leaderPlays = data?.leaderboard[0]?.totalPlays;

  return (
    <details className="bonus-comp-tile glass-panel relative overflow-hidden rounded-2xl">
      <Snowfall />
      <summary className="relative z-10 cursor-pointer list-none p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-accent-gold">
              Bonus competition
            </p>
            <h2 className="mt-1 text-xl font-semibold text-foreground sm:text-2xl">
              December play race
            </h2>
            <p className="mt-1 text-sm text-muted">
              Most plays across Slots, Coin Flip, and Roulette · 200,000 / 100,000 / 50,000 EMPIRE
            </p>
            {leaderName ? (
              <p className="mt-1 truncate text-xs text-accent-cyan">
                Leader: {leaderName} · {leaderPlays?.toLocaleString()} plays
              </p>
            ) : null}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-accent-gold/40 bg-accent-gold/10 px-3 py-1 text-xs font-medium text-accent-gold">
              <Trophy className="h-3.5 w-3.5" />
              {status ? statusLabel(status) : "December 2026"}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-muted">
              Details
              <ChevronDown className="bonus-comp-chevron h-4 w-4 transition-transform" />
            </span>
          </div>
        </div>
      </summary>

      <div className="relative z-10 border-t border-border/70 px-4 pb-5 pt-4 sm:px-5 sm:pb-6">
        <p className="max-w-3xl text-sm text-muted">
          Most total plays across Slots, Coin Flip, and Roulette wins. The race runs from{" "}
          {formatEst(startsAt)} until midnight EST at the close of 31 December 2026. Prizes
          are paid in EMPIRE, the same token as the weekly EMPIRE draw.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {BONUS_COMP_PRIZES.map((prize) => (
            <div
              key={prize.place}
              className="rounded-xl border border-border bg-bg-deep/40 px-4 py-3"
            >
              <p className="text-[10px] uppercase tracking-wide text-muted">
                {prize.place === 1 ? "1st" : prize.place === 2 ? "2nd" : "3rd"} place
              </p>
              <p className="mt-1 text-sm font-semibold text-accent-gold">{formatEmpire(prize.amount)}</p>
            </div>
          ))}
        </div>

        <ul className="mt-5 space-y-1.5 text-sm text-muted">
          <li>Each slots spin, coin flip, and roulette spin counts as one play.</li>
          <li>Only plays inside the competition window count toward the ranking.</li>
          <li>Plays from wallets linked to the same Discord account are combined.</li>
          <li>If two players finish on the same play count, the one who reached it first ranks higher.</li>
          <li>Winners are paid in EMPIRE to their linked wallet after the competition ends.</li>
        </ul>

        <div className="mt-6">
          <h3 className="text-sm font-semibold text-foreground">Competition leaderboard</h3>
          {error ? (
            <p className="mt-4 text-sm text-red-400">{error}</p>
          ) : !data || data.leaderboard.length === 0 ? (
            <p className="mt-4 text-sm text-muted">No plays yet. Be the first on the board.</p>
          ) : (
            <div className="mt-4 space-y-2">
              {data.leaderboard.map((entry) => (
                <div
                  key={`${entry.rank}-${entry.displayName}`}
                  className="flex items-start gap-3 rounded-xl border border-border bg-bg-deep/30 px-4 py-3"
                >
                  <span className="w-8 shrink-0 pt-1 text-sm font-bold text-accent-cyan">#{entry.rank}</span>
                  <PlayerAvatar image={entry.discordImage} name={entry.displayName} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <p className="truncate text-sm font-medium">{entry.displayName}</p>
                      <p className="shrink-0 text-sm font-semibold">
                        {entry.totalPlays.toLocaleString()} plays
                      </p>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-muted">
                      Slots {entry.slotsPlays.toLocaleString()} · Coin flip{" "}
                      {entry.coinflipPlays.toLocaleString()} · Roulette{" "}
                      {entry.roulettePlays.toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </details>
  );
}
