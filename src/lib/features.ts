/**
 * Feature flags for site content.
 *
 * SHOW_FINANCING: financing / leasing / credit mentions (CTAs, FAQ entries,
 * meta descriptions, the "Finansowanie" tile on /212). Hidden for now; flip to
 * `true` to bring every mention back. All copy stays in the codebase, wrapped
 * in `fin()` or filtered with `withoutFinancing()`.
 */
export const SHOW_FINANCING = false;

/** Picks the financing variant of a text when financing is shown, otherwise the neutral one. */
export function fin<T>(withFinancing: T, without: T): T {
  return SHOW_FINANCING ? withFinancing : without;
}

/** Drops items marked `financing: true` while financing is hidden. */
export function withoutFinancing<T extends { financing?: boolean }>(items: T[]): T[] {
  return SHOW_FINANCING ? items : items.filter((i) => !i.financing);
}
