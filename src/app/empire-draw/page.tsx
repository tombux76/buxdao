import type { Metadata } from "next";
import { EmpireDrawPageBackground } from "@/components/prize-draw/EmpireDrawPageBackground";
import { PrizeDrawPage } from "@/components/prize-draw/PrizeDrawPage";
import { buildPageMetadata } from "@/lib/seo";
import { pageMeta } from "@/content/site";

export const metadata: Metadata = buildPageMetadata({
  ...pageMeta.empireDraw,
  path: "/empire-draw",
});

export default function Page() {
  return (
    <div className="empire-draw-page">
      <EmpireDrawPageBackground />
      <PrizeDrawPage />
    </div>
  );
}
