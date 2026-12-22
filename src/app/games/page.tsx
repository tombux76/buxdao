import type { Metadata } from "next";
import { GameCard } from "@/components/ui/GameCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { BonusCompLeaderboard } from "@/components/games/BonusCompLeaderboard";
import { CasinoGamesSection } from "@/components/games/CasinoGamesSection";
import { GamesPageBackground } from "@/components/games/GamesPageBackground";
import { GamesSnowfall } from "@/components/games/GamesSnowfall";
import { games, pageMeta } from "@/content/site";
import { getBonusCompLeaderboard, type BonusCompLeaderboard as BonusCompData } from "@/lib/casino/bonus-comp";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({ ...pageMeta.games, path: "/games" });
export const dynamic = "force-dynamic";

export default async function GamesPage() {
  const casino = games.filter((g) => g.category === "casino");
  const cards = games.filter((g) => g.category === "cards");

  let bonusComp: BonusCompData | null = null;
  let bonusCompError: string | null = null;
  try {
    bonusComp = await getBonusCompLeaderboard(25);
  } catch (error) {
    console.error("[games] bonus competition", error);
    bonusCompError = "Failed to load competition standings.";
  }

  return (
    <div className="games-page space-y-12">
      <GamesPageBackground />
      <GamesSnowfall />
      <SectionHeader
        eyebrow="Games"
        title="Play in the ecosystem"
        description="BUX Casino games run on-site with $BUX. Card games open on dedicated platforms."
      />

      <BonusCompLeaderboard data={bonusComp} error={bonusCompError} />

      <CasinoGamesSection games={casino} />

      <section>
        <SectionHeader eyebrow="Card games" title="External platforms" />
        <div className="grid gap-4 sm:grid-cols-2">
          {cards.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      </section>
    </div>
  );
}
