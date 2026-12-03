// Today feature constants.

/**
 * Catholic Online's daily Mass readings (RSS 2.0, references only, US Pacific dates). Proof of concept:
 * fetched in development builds only and logged (docs/research/online-content-and-rss.md).
 */
export const DAILY_READINGS_URL = "https://www.catholic.org/xml/rss_dailyreadings.php";

/** Give up on the feed after this long; Today never waits for it. */
export const DAILY_READINGS_TIMEOUT_MS = 10_000;
