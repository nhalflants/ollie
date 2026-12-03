import assert from "node:assert/strict";
import { test } from "node:test";

import { claudeArgs, expandKeys } from "./run-studies.mjs";

const bible = {
  verses: [
    ...[1, 2, 3].map((verse) => ({ code: "GEN", book: "Genèse", chapter: 2, verse })),
    ...[1, 2].map((verse) => ({ code: "GEN", book: "Genèse", chapter: 3, verse })),
  ],
};

test("a chapter expands to each of its verses", () => {
  assert.deepEqual(expandKeys(["GEN.3"], bible), ["GEN.3.1", "GEN.3.2"]);
});

test("a verse and a range expand to verse keys, each key once, in the order given", () => {
  assert.deepEqual(expandKeys(["GEN.2.3", "GEN.2.1-3"], bible), ["GEN.2.3", "GEN.2.1", "GEN.2.2"]);
});

test("a verse the book lacks is an error", () => {
  assert.throws(() => expandKeys(["GEN.3.9"], bible), /missing/);
});

test("a run is slim: no MCP, project settings only, no skills, a short tool list, the shared prompt", () => {
  const args = claudeArgs("GEN.2.1", { systemPromptFile: "/tmp/p.md", model: null, budget: null });
  const flag = (name) => args[args.indexOf(name) + 1];
  assert.equal(flag("-p"), "Study GEN.2.1.");
  assert.equal(flag("--agent"), "biblical-researcher");
  assert.equal(flag("--setting-sources"), "project");
  assert.equal(flag("--append-system-prompt-file"), "/tmp/p.md");
  assert.ok(args.includes("--strict-mcp-config") && args.includes("--disable-slash-commands"));
  assert.match(flag("--allowedTools"), /^Read,Grep,Glob,Edit\(\/data\/studies\/\*\*\)/);
  assert.ok(!args.includes("--model") && !args.includes("--max-budget-usd"));
});

test("--model and --budget are passed through when given", () => {
  const args = claudeArgs("GEN.2.1", { systemPromptFile: "/tmp/p.md", model: "sonnet", budget: 2 });
  assert.equal(args[args.indexOf("--model") + 1], "sonnet");
  assert.equal(args[args.indexOf("--max-budget-usd") + 1], "2");
});
