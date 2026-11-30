import { VerseFeed } from "@/features/read/verse-feed";

/** Read (F3) — the default tab. Only Genesis is bundled for now. */
export default function ReadScreen() {
  return <VerseFeed bookCode="GEN" />;
}
