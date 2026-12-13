"use client";

import Image from "next/image";
import { type CSSProperties, useEffect, useRef } from "react";

// Root positions follow the contours of the 1672 × 941 landscape.
const patches = [
  [85, 638, .69], [208, 803, 1], [332, 682, .78], [459, 572, .53],
  [502, 875, 1.2], [634, 735, .84], [710, 895, 1.15], [768, 658, .61],
  [861, 807, .99], [939, 614, .65], [1004, 909, 1.31], [1126, 708, .91],
  [1230, 561, .58], [1356, 823, 1.13], [1458, 664, .83], [1555, 474, .55],
  [1616, 880, 1.24],
];

export function Meadow() {
  const field = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = field.current;
    if (!element || !("IntersectionObserver" in window)) return;
    // Exclude the sticky 5rem navigation bar and the boundary pixel.
    const observer = new IntersectionObserver(([entry]) => {
      element.toggleAttribute("data-paused", entry.intersectionRatio < 0.001);
    }, { rootMargin: "-81px 0px 0px 0px", threshold: 0.001 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={field} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute bottom-0 left-1/2 h-full min-w-full -translate-x-1/2 aspect-[1672/941]">
        <Image src="/meadow.webp" alt="" fill priority unoptimized />
        <svg className="absolute inset-0 size-full" viewBox="0 0 1672 941" preserveAspectRatio="none">
          <defs>
            <linearGradient id="poppy" x2=".2" y2="1">
              <stop stopColor="#ffceb1" /><stop offset=".42" stopColor="#ff774a" /><stop offset="1" stopColor="#dc3e1a" />
            </linearGradient>
            <linearGradient id="violet" x2=".3" y2="1">
              <stop stopColor="#ffedff" /><stop offset=".43" stopColor="#dc9ff5" /><stop offset="1" stopColor="#8032a8" />
            </linearGradient>
            <g id="flower-base">
              <path d="M0 0Q-2-13-1.5-25" fill="none" stroke="#57772a" strokeWidth="1.7" strokeLinecap="round" />
              <path d="M-1-13Q-16-24-14-33Q-4-28-1-13" fill="#71962d" />
            </g>
            <g id="flower-tip">
              <path d="M-1.5-25Q-1-41 3-57" fill="none" stroke="#57772a" strokeWidth="1.7" strokeLinecap="round" />
              <path d="M-1.5-25Q3-39 14-41Q13-32-1.5-25" fill="#71962d" />
            </g>
            <g id="flower-bloom">
              <path d="M3-53C-4-54-7-59-10-68Q-4-71 1-68Q6-73 14-69C12-60 9-54 3-53" />
              <path d="M-9-67Q2-64 12-69Q3-59-9-67" fill="#fff" opacity=".35" />
            </g>
          </defs>
          {patches.map(([x, y, scale], i) => (
            <g key={x} transform={`translate(${x} ${y}) scale(${scale})`}>
              {[0, 1, 2].map(j => {
                // A shared gust crosses the field. Taller stems flex further and recover later.
                const height = j === 1 ? 1 : .73;
                const wind = {
                  "--arrival": `${-8 + x / 1150 + (y - 700) / 2400 + j * .035}s`,
                  "--bend": `${height * (14 + scale * 4)}deg`,
                  "--flutter": `${.78 + (i % 5) * .073 + height * .3 + j * .04}s`,
                } as CSSProperties;
                return (
                  <g key={j} style={wind} transform={`translate(${j * 14} 0) rotate(${j * 17 - 19}) scale(${height})`}>
                    <g className="wind-stem">
                      <use href="#flower-base" />
                      <g className="wind-tip">
                        <use href="#flower-tip" />
                        <use className="wind-bloom" href="#flower-bloom" fill={(i+j)%3 ? "url(#poppy)" : "url(#violet)"} />
                      </g>
                    </g>
                  </g>
                );
              })}
            </g>
          ))}
        </svg>
      </div>
      <div className="meadow-fade" />
      <div className="absolute inset-0 bg-linear-to-b from-white via-white/35 via-45% to-transparent to-65%" />
    </div>
  );
}
