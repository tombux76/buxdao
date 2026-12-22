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

type LockedPageBackgroundProps = {
  desktopSrc: string;
  mobileSrc: string;
};

export function LockedPageBackground({ desktopSrc, mobileSrc }: LockedPageBackgroundProps) {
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
    <div ref={ref} className="page-bg" aria-hidden>
      <img className="page-bg-image page-bg-image-mobile" src={mobileSrc} alt="" />
      <img className="page-bg-image page-bg-image-desktop" src={desktopSrc} alt="" />
    </div>
  );
}
