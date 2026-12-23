import type { Metadata } from "next";
import { CollectionsPageBackground } from "@/components/collections/CollectionsPageBackground";
import { CollectionCard, type CollectionTile } from "@/components/ui/CollectionCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StakingLockInfo } from "@/components/staking/StakingLockInfo";
import { getCollectionsWithStats } from "@/lib/collections";
import { getStakingPoolsWithStats } from "@/lib/gravestake";
import { pageMeta, stakingContent } from "@/content/site";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  ...pageMeta.collections,
  path: "/collections",
});

export const revalidate = 120;

export default async function CollectionsPage() {
  const [collections, pools] = await Promise.all([
    getCollectionsWithStats(),
    getStakingPoolsWithStats(),
  ]);
  const poolsById = new Map(pools.map((pool) => [pool.id, pool]));
  const tiles: CollectionTile[] = collections.map((collection) => {
    const pool = poolsById.get(collection.id);
    return {
      ...collection,
      staked: pool?.staked ?? "—",
      percentStaked: pool?.percentStaked ?? "—%",
      dailyYield: `${collection.dailyBuxYield} $BUX`,
    };
  });

  return (
    <div className="collections-page space-y-8">
      <CollectionsPageBackground />
      <SectionHeader
        eyebrow="Collections"
        title="5 main NFT families"
        description={`Recommended marketplaces — OrbisOnSol and GraveMarket. ${stakingContent.subtitle}`}
      />
      <div className="flex flex-col gap-4">
        {tiles.map((collection) => (
          <CollectionCard key={collection.id} collection={collection} />
        ))}
      </div>
      <StakingLockInfo />
    </div>
  );
}
