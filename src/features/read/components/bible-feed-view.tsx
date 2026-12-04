import { router } from "expo-router";

import { useBookStore, useChapterJumps, type VersionId } from "@/domains/books";
import { TAB_BAR_CLEARANCE } from "../constants";
import { useBibleSession } from "../hooks/use-bible-session";
import { VerseFeed } from "./verse-feed";

/** Lire (F3): the verse feed over every chapter of the version being read, from the resume point. */
export function BibleFeedView() {
  const version = useBookStore((s) => s.version);
  const jumps = useChapterJumps();
  // A version switch, or a chapter picked in the book picker (F7), remounts the session and the feed,
  // so it reopens on the resume verse.
  return <BibleFeed key={`${version}:${jumps}`} version={version} />;
}

function BibleFeed({ version }: { version: VersionId }) {
  const session = useBibleSession(version);
  return <VerseFeed session={session} bottomClearance={TAB_BAR_CLEARANCE} onChooseBook={() => router.push("/books")} />;
}
