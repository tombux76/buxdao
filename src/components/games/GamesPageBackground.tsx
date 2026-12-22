"use client";

import { useEffect, useRef } from "react";

function readLargeViewportHeight() {
  const probe = document.createElement("div");
  probe.style.cssText =
    "position:fixed;top:0;left:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none;";
  document.body.appendChild(probe);
  const height = probe.getBoundingClientRect().height;
  probe.remove();
  return Math.max(
    height,
    window.innerHeight,
    window.visualViewport?.height ?? 0,
    document.documentElement.clientHeight,
  );
}

export function GamesPageBackground() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let lockedWidth = window.innerWidth;

    const lockHeight = () => {
      el.style.height = `${readLargeViewportHeight()}px`;
    };

    lockHeight();

    const onResize = () => {
      if (window.innerWidth === lockedWidth) return;
      lockedWidth = window.innerWidth;
      lockHeight();
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
    };
  }, []);

  return (
    <div ref={ref} className="games-page-bg" aria-hidden>
      <img className="games-page-bg-image games-page-bg-image-mobile" src="/games/bg-mobile.jpg" alt="" />
      <img className="games-page-bg-image games-page-bg-image-desktop" src="/games/bg-desktop.jpg" alt="" />
    </div>
  );
}
