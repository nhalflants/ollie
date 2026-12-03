// The one place failures are reported: a failed fetch, an unreadable reference, a passage not in JND.
// Kept apart from query-client.ts so domains can import it without React Query's setup.

/** Logs for now. Never include anything about the reader: only the context and the error. */
export function reportError(context: string, error: unknown): void {
  // TODO: send to the error logger (Sentry) once the app has one, never anything about the reader.
  const message = error instanceof Error ? error.message : String(error);
  console.warn(`[${context}]`, message);
}
