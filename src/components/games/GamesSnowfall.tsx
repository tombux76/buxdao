const FLAKES = [
  { left: "3%", delay: "0s", duration: "11s", size: "14px" },
  { left: "8%", delay: "1.6s", duration: "14s", size: "18px" },
  { left: "14%", delay: "0.4s", duration: "10s", size: "12px" },
  { left: "19%", delay: "2.2s", duration: "13s", size: "16px" },
  { left: "25%", delay: "0.8s", duration: "12s", size: "20px" },
  { left: "31%", delay: "3.1s", duration: "15s", size: "13px" },
  { left: "37%", delay: "1.1s", duration: "11s", size: "17px" },
  { left: "43%", delay: "2.7s", duration: "14s", size: "15px" },
  { left: "49%", delay: "0.2s", duration: "10.5s", size: "19px" },
  { left: "55%", delay: "1.9s", duration: "13.5s", size: "12px" },
  { left: "61%", delay: "0.6s", duration: "12.5s", size: "18px" },
  { left: "67%", delay: "3.4s", duration: "11.5s", size: "14px" },
  { left: "73%", delay: "1.3s", duration: "14.5s", size: "16px" },
  { left: "79%", delay: "2.5s", duration: "10.8s", size: "20px" },
  { left: "85%", delay: "0.9s", duration: "13.2s", size: "13px" },
  { left: "91%", delay: "3.8s", duration: "12.2s", size: "17px" },
  { left: "96%", delay: "1.7s", duration: "11.8s", size: "15px" },
  { left: "11%", delay: "4.4s", duration: "13.8s", size: "11px" },
  { left: "46%", delay: "5.1s", duration: "12.8s", size: "14px" },
  { left: "82%", delay: "4.8s", duration: "15.2s", size: "12px" },
] as const;

export function GamesSnowfall() {
  return (
    <div className="games-snowfall" aria-hidden>
      {FLAKES.map((flake) => (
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
