import { VerseFeedView } from "@/features/read/components/verse-feed-view";

/** Read (F3) — the default tab. Only Genesis is bundled for now. */
export default function ReadScreen() {
  return <VerseFeedView bookCode="GEN" />;
}
