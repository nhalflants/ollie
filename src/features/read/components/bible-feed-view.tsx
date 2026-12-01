import { TAB_BAR_CLEARANCE } from "../constants";
import { useBibleSession } from "../hooks/use-bible-session";
import { VerseFeed } from "./verse-feed";

/** Lire (F3): the verse feed over the whole bundled Bible, from the resume point. */
export function BibleFeedView() {
  const session = useBibleSession();
  return <VerseFeed session={session} bottomClearance={TAB_BAR_CLEARANCE} />;
}
