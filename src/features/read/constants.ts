// Constants of the Read feature: layout of the verse feed (design-system §5.1–5.2), shared by its slides and chrome;
// app-wide values (screen margin, hit target) live in src/theme/spacing.ts.

/** Verse text side margins: the right side clears the action rail (§5.1). */
export const FEED_MARGIN_LEFT = 26;
export const FEED_MARGIN_RIGHT = 40;
/**
 * When a verse fills the whole height (large text sizes) it runs alongside the rail,
 * so its right margin widens to the rail's full width (labels capped at 1.3×) plus a gap.
 */
export const FEED_MARGIN_RIGHT_BESIDE_RAIL = 72;

/** The verse block is optically centered at 46% of the screen height (§5.2). */
export const VERSE_ANCHOR = 0.46;

/** Space kept free above the bottom safe area for the floating tab bar (§5.2: rail bottom = 92). */
export const TAB_BAR_CLEARANCE = 92;

/** Gap between the top safe area and the top bar pills (§5.2: y = safe + 8). */
export const TOP_BAR_OFFSET = 8;

/** Oliva's celebration plays at 120 pt inside the chapter-end ring (§7.8). */
export const OLIVA_SIZE = 120;

/** Display titles follow Dynamic Type up to this factor, so "Genèse 50" never breaks mid-word. */
export const TITLE_MAX_SCALE = 1.6;
