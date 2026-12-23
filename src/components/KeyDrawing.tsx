import { useId } from "react";

/** Depths of the five cuts, in proportion to the pins of the lock in the hero. */
const CUTS = [9.3, 16.7, 5, 13, 19.2];
const BLADE = { left: 96, top: 30, bottom: 66, cutWidth: 30, first: 112 };
/** An unfinished key says "in progress", not how far along. */
const CUTS_IN_PROGRESS = 2;

const METALS = {
  brass: ["#fbdf9f", "#e2a83f", "#b97e22", "#e8b352"],
  steel: ["#ffffff", "#d5e0e8", "#a9bac7", "#e3ebf0"],
} as const;

const cutPath = (depth: number, index: number) => {
  const x = BLADE.first + index * BLADE.cutWidth;
  return `L${x} ${BLADE.top} L${x + 9} ${BLADE.top + depth} H${x + 17} L${x + 26} ${BLADE.top}`;
};

/** A finished key for what is earned, a key still being cut for what is in progress. */
export function KeyDrawing({ earned, className }: { earned: boolean; className?: string }) {
  const gradient = useId();
  const cutsDone = earned ? CUTS.length : CUTS_IN_PROGRESS;
  const done = CUTS.slice(0, cutsDone).map(cutPath).join(" ");
  const stops = METALS[earned ? "brass" : "steel"];
  return (
    <svg viewBox="0 0 290 96" className={className} aria-hidden="true">
      <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
        {stops.map((color, index) => (
          <stop key={color} offset={[0, 0.38, 0.72, 1][index]} stopColor={color} />
        ))}
      </linearGradient>
      <g fill={`url(#${gradient})`}>
        <path
          d={`M${BLADE.left - 6} ${BLADE.top} H${BLADE.left} ${done} H266 L284 ${BLADE.top + 20} L268 ${BLADE.bottom} H${BLADE.left - 6} Z`}
        />
        <path
          fillRule="evenodd"
          d="M50 2C78 2 98 20 98 48S78 94 50 94 4 76 4 48 22 2 50 2ZM30 34a14 14 0 1 0 0 28 14 14 0 0 0 0-28Z"
        />
      </g>
      <path d="M50 8C74 8 92 24 92 48S74 88 50 88 10 72 10 48 26 8 50 8Z" fill="none" stroke="#fff" strokeOpacity="0.45" />
      <path d="M99 54.5H264" fill="none" stroke="#13202b" strokeOpacity="0.4" strokeWidth="2.5" />
      <path d="M99 57H266" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.5" />
      {CUTS.map((depth, index) =>
        index < cutsDone ? null : (
          <path
            key={depth}
            d={cutPath(depth, index).replace("L", "M")}
            fill="none"
            stroke="#13202b"
            strokeWidth="1.6"
            strokeDasharray="3.5 3"
          />
        ),
      )}
    </svg>
  );
}
