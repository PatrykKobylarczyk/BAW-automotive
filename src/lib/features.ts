/**
 * Feature flags for site content: parts of the site that are ready but not on offer yet.
 * Flip one to `true` to bring it back; the data stays in place either way.
 */

/**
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

/**
 * SHOW_MAVERO: 212 Mavero (petrol SUV), hidden until the importer settles its sale in Poland. When false it is
 * left out of the price list, the 212 range, its version page (/modele/baw-212/mavero gives 404), the sitemap and the texts.
 */
export const SHOW_MAVERO = false;
