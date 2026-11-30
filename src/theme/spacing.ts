// Spacing, radius and layout tokens from docs/brand/design-system.md §5.

/** §5.1 Spacing scale (pt). */
export const spacing = {
  xxs: 2,
  xs: 4,
  s6: 6,
  sm: 8,
  s12: 12,
  md: 16,
  s20: 20,
  lg: 24,
  xl: 32,
  s40: 40,
  xxl: 56,
  xxxl: 72,
} as const;

/** §5.3 Radius. Pair every non-pill radius with `borderCurve: "continuous"`. */
export const radius = {
  xs: 4,
  s: 8,
  m: 14,
  /** Glass cards (the spec's radius.l range is 16–22). */
  l: 16,
  /** Sheets' top corners. */
  sheet: 22,
  pill: 999,
} as const;

/** Fixed layout values for the feed (§5.2, §7.3–7.5). */
export const layout = {
  /** UI screen side margin. */
  screenMargin: 16,
  /** Feed text margins: the right side clears the action rail. */
  feedMarginLeft: 26,
  feedMarginRight: 40,
  /** The verse block is optically centered at 46% of the screen height. */
  verseAnchor: 0.46,
  /** Space reserved at the bottom of the feed for the floating tab bar. */
  tabBarClearance: 92,
  pillHeight: 28,
  buttonHeight: 48,
  hitTarget: 44,
  threadWidth: 3,
  threadTouchWidth: 24,
  threadX: 9,
} as const;
