import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { Card } from "./Card";
import { Badge } from "./Badge";
import type { CollectionWithStats } from "@/lib/collections";

export type CollectionTile = CollectionWithStats & {
  staked: string;
  percentStaked: string;
  dailyYield: string;
};

type CollectionCardProps = {
  collection: CollectionTile;
};

function StatRow({
  values,
  stats,
}: {
  values: Record<string, string>;
  stats: { label: string; key: string }[];
}) {
  return (
    <dl className="grid grid-cols-3 border-t border-border-gold/30">
      {stats.map((stat, index) => (
        <div
          key={stat.key}
          className={`px-3 py-3 text-center sm:px-4 sm:py-4 ${
            index < stats.length - 1 ? "border-r border-border-gold/20" : ""
          }`}
        >
          <dt className="text-xs uppercase tracking-wide text-muted">{stat.label}</dt>
          <dd className="mt-1 font-mono text-sm font-semibold text-foreground sm:text-base lg:text-lg">
            {values[stat.key]}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function CollectionCard({ collection }: CollectionCardProps) {
  return (
    <Card className="overflow-hidden rounded-2xl p-0">
      <div className="flex flex-col sm:flex-row">
        <div className="relative aspect-square w-full shrink-0 overflow-hidden sm:aspect-auto sm:h-auto sm:w-40 md:w-48 lg:w-56">
          <Image
            src={collection.gif}
            alt={collection.name}
            fill
            unoptimized
            sizes="(max-width: 640px) 100vw, 224px"
            className="object-cover object-center scale-[1.02]"
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-gold/30 px-4 py-4 sm:px-5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xl font-semibold sm:text-2xl">{collection.name}</h3>
                <Badge variant={collection.stakeLive ? "live" : "soon"}>
                  {collection.stakeLive ? "staking live" : "staking soon"}
                </Badge>
              </div>
              <p className="font-mono text-xs text-muted">{collection.id}</p>
              <p className="mt-1 font-mono text-sm text-accent-gold sm:text-base">
                {collection.dailyBuxYield} $BUX <span className="text-muted">/ day</span>
              </p>
            </div>
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:shrink-0">
              <a
                href={collection.orbisUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Trade ${collection.name} on Orbis`}
                className="tile-border overflow-hidden rounded-xl bg-bg-deep/80 px-2 py-1 transition hover:scale-[1.02]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/orbis.png"
                  alt="Orbis"
                  className="h-9 w-auto max-w-full rounded-md object-contain sm:h-10"
                />
              </a>
              <a
                href={collection.graveMarketUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Trade ${collection.name} on GraveMarket`}
                className="tile-border overflow-hidden rounded-xl bg-bg-deep/80 px-2 py-1 transition hover:scale-[1.02]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/gravemarket.png"
                  alt="GraveMarket"
                  className="h-9 w-auto max-w-full rounded-md object-contain sm:h-10"
                />
              </a>
              <a
                href={collection.graveStakeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-4 py-2.5 text-sm font-medium transition sm:w-auto ${
                  collection.stakeLive
                    ? "border-accent-cyan/40 bg-accent-cyan/10 text-accent-cyan hover:bg-accent-cyan/20"
                    : "border-border bg-bg-surface text-muted"
                }`}
              >
                Stake on GraveStake
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </div>

          <StatRow
            values={{
              floor: collection.floor,
              volume24h: collection.volume24h,
              totalVolume: collection.totalVolume,
            }}
            stats={[
              { label: "Floor price", key: "floor" },
              { label: "24hr volume", key: "volume24h" },
              { label: "Total volume", key: "totalVolume" },
            ]}
          />
          <StatRow
            values={{
              supply: collection.supply,
              listed: collection.listed,
              percentListed: collection.percentListed,
            }}
            stats={[
              { label: "Supply", key: "supply" },
              { label: "Listed", key: "listed" },
              { label: "% listed", key: "percentListed" },
            ]}
          />
          <StatRow
            values={{
              staked: collection.staked,
              percentStaked: collection.percentStaked,
              dailyYield: collection.dailyYield,
            }}
            stats={[
              { label: "Staked", key: "staked" },
              { label: "% staked", key: "percentStaked" },
              { label: "Daily yield", key: "dailyYield" },
            ]}
          />
        </div>
      </div>
    </Card>
  );
}
