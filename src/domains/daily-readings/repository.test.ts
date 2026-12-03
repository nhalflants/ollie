/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import { createDailyReadingsRepository } from "./repository.ts";
import { chapters, FEED } from "./test-fixtures.ts";

const NAMES: Record<string, string> = { ISA: "Isaïe", MAT: "Matthieu" };

function repository(respond: (init?: RequestInit) => Promise<Response>, options: { now?: string; timeoutMs?: number } = {}) {
  const problems: string[] = [];
  const repo = createDailyReadingsRepository({
    fetch: ((_url: unknown, init?: RequestInit) => respond(init)) as typeof fetch,
    now: () => new Date(options.now ?? "2026-12-03T10:00:00Z"),
    bookName: (code) => NAMES[code] ?? code,
    getChapter: chapters({ "ISA.26": 21, "MAT.7": 29, "ISA.25": 12, "MAT.15": 39 }),
    onProblem: (p) => problems.push(p),
    timeoutMs: options.timeoutMs,
  });
  return { repo, problems };
}

const body = (text: string, status = 200) => async () => new Response(text, { status });

test("returns today's readings from the feed", async () => {
  const { repo } = repository(body(FEED));
  const day = await repo.fetchDailyReadings();
  assert.equal(day.date, "2026-12-03");
  assert.equal(day.readings[0].reference, "Isaïe 26, 1-6");
  assert.equal(day.readings[0].complete, true);
  assert.equal(day.gospel?.reference, "Matthieu 7, 24-27");
});

test("an HTTP error rejects", async () => {
  await assert.rejects(repository(body("", 503)).repo.fetchDailyReadings(), /HTTP 503/);
});

test("an HTML page rejects", async () => {
  await assert.rejects(repository(body("<html><body>502</body></html>")).repo.fetchDailyReadings(), /not an RSS feed/);
});

test("an empty channel rejects", async () => {
  await assert.rejects(repository(body("<rss><channel></channel></rss>")).repo.fetchDailyReadings(), /no dated item/);
});

test("readings older than yesterday reject", async () => {
  const { repo } = repository(body(FEED), { now: "2026-12-06T10:00:00Z" });
  await assert.rejects(repo.fetchDailyReadings(), /stale readings 2026-12-03/);
});

test("a slow response is aborted", async () => {
  const hang = (init?: RequestInit) =>
    new Promise<Response>((_, reject) => init?.signal?.addEventListener("abort", () => reject(new Error("aborted"))));
  await assert.rejects(repository(hang, { timeoutMs: 50 }).repo.fetchDailyReadings());
});

test("the caller's signal aborts the request", async () => {
  const hang = (init?: RequestInit) =>
    new Promise<Response>((_, reject) => init?.signal?.addEventListener("abort", () => reject(new Error("aborted"))));
  const controller = new AbortController();
  const pending = repository(hang).repo.fetchDailyReadings(controller.signal);
  controller.abort();
  await assert.rejects(pending, /aborted/);
});
