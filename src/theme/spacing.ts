// Spacing and radius tokens from docs/brand/design-system.md §5.
// Only app-wide values live here. Sizes that belong to one component or one feature
// (button height, feed margins, progress thread…) are named constants next to that code.

/** §5.1 Spacing scale (pt). */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

/** §5.3 Radius. Pair every non-pill radius with `borderCurve: "continuous"`. */
export const radius = {
  sm: 8,
  /** Buttons, list cards. */
  md: 14,
  /** Glass cards. */
  lg: 16,
  /** Sheets' top corners. */
  sheet: 22,
  pill: 999,
} as const;

/** App-wide layout rules. */
export const layout = {
  /** Side margin of every UI screen (§5.1). */
  screenMargin: 16,
  /** Minimum touch target, everywhere (§12). */
  hitTarget: 44,
} as const;
