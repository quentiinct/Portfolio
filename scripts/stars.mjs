// Draws the star tiles of the page background: node scripts/stars.mjs
import { writeFileSync } from "node:fs";

// Mostly cooler than the cream of the text, so that a star is never taken for a full stop.
const TINTS = ["#c9bcff", "#c9bcff", "#b9d4ff", "#ffc4dc", "#fff1dc"];
const TILES = [
  { name: "far", width: 900, height: 860, groups: [{ count: 125, radius: [0.45, 0.8], light: [0.18, 0.55] }] },
  {
    name: "near",
    width: 1340,
    height: 1120,
    groups: [
      { count: 64, radius: [0.7, 1.15], light: [0.35, 0.75] },
      { count: 11, radius: [1.1, 1.5], light: [0.8, 1] },
    ],
  },
];

/** Same sky every time: a small seeded generator (mulberry32). */
function randomFrom(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

for (const [index, tile] of TILES.entries()) {
  const random = randomFrom(4200 + index);
  const between = ([low, high]) => low + (high - low) * random() ** 2;
  const drawStar = ({ radius, light }) => {
    // Away from the edges, so that no star is cut where two tiles meet.
    const x = (4 + random() * (tile.width - 8)).toFixed(1);
    const y = (4 + random() * (tile.height - 8)).toFixed(1);
    const tint = TINTS[Math.floor(random() * TINTS.length)];
    return `<circle cx="${x}" cy="${y}" r="${between(radius).toFixed(2)}" fill="${tint}" opacity="${between(light).toFixed(2)}"/>`;
  };
  const stars = tile.groups.flatMap((group) => Array.from({ length: group.count }, () => drawStar(group)));
  const { width, height } = tile;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${stars.join("")}</svg>\n`;
  writeFileSync(new URL(`../src/assets/stars-${tile.name}.svg`, import.meta.url), svg);
}
