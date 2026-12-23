/** An attack chain: each link only holds if the one before it does. */
export type LinkStatus = "exploited" | "fixed" | "unreachable";

export function linkStatuses(count: number, fixedAt: number | null): LinkStatus[] {
  return Array.from({ length: count }, (_, i) => {
    if (fixedAt === null || i < fixedAt) return "exploited";
    return i === fixedAt ? "fixed" : "unreachable";
  });
}

export function isTargetReached(fixedAt: number | null): boolean {
  return fixedAt === null;
}

/** One fix at a time: pressing the fixed link again removes it. */
export function toggleFix(fixedAt: number | null, link: number): number | null {
  return fixedAt === link ? null : link;
}
