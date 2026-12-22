import { Trophy } from "lucide-react";
import type { BonusCompLeaderboard as BonusCompData } from "@/lib/casino/bonus-comp";
import { BONUS_COMP_PRIZES, BONUS_COMP_STARTS_AT } from "@/lib/casino/bonus-comp";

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

export function BonusCompLeaderboard({
  data,
  error,
}: {
  data: BonusCompData | null;
  error?: string | null;
}) {
  const startsAt = data?.startsAt ?? BONUS_COMP_STARTS_AT;
  const status = data?.status;

  return (
    <section className="glass-panel rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-accent-gold">
            Bonus competition
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-foreground md:text-3xl">
            December play race
          </h2>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-accent-gold/40 bg-accent-gold/10 px-3 py-1 text-xs font-medium text-accent-gold">
          <Trophy className="h-3.5 w-3.5" />
          {status ? statusLabel(status) : "December 2026"}
        </span>
      </div>

      <p className="mt-3 max-w-3xl text-sm text-muted">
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
                  {entry.prizeEmpire ? (
                    <p className="mt-0.5 text-[11px] text-accent-gold">{formatEmpire(entry.prizeEmpire)}</p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
