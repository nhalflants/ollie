import { useLocalSearchParams } from "expo-router";

import { BookChaptersView } from "@/features/books/components/book-chapters-view";

/** A book's chapter screen inside the book picker sheet (F7). */
export default function BookRoute() {
  const { book } = useLocalSearchParams<{ book: string }>();
  return <BookChaptersView code={book} />;
}
