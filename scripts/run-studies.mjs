// Runs the biblical-researcher agent on many verses, one headless `claude -p` process per verse, with
// the settings that keep each run's context small and let the prompt cache work across verses.
//
// Usage:
//   node scripts/run-studies.mjs GEN.2                 every verse of Genesis 2
//   node scripts/run-studies.mjs GEN.2.1 GEN.2.5-8     one verse, a range of verses
//   Options: --parallel N   verses at a time after the first (default 2)
//            --model NAME   model for the agent (default: the CLI's own)
//            --budget USD   stop a verse that spends more than this (default: no limit)
//            --force        redo verses whose study file already exists
//            --dry-run      print the verses and the claude command, run nothing
//
// What keeps a run small (measured: 12.9k tokens at start, 9.5k with these flags):
//   --strict-mcp-config, --setting-sources project, --disable-slash-commands: no MCP server, no user
//   plugin, rule, memory or skill reaches the agent. It only gets the project's CLAUDE.md.
//   --allowedTools: Read, Grep, Glob, writing under data/studies/, and the two study scripts. Nothing else
//   can run, and a headless run cannot ask for more.
// What lets the cache work: the role prompt and the schema (about 8k tokens, the same for every verse)
//   go into the system prompt, so they are cached between runs, instead of being read by a tool call
//   after each verse's own request. The first verse runs alone to fill the cache; the rest follow.
//
// Each run is checked with scripts/validate-study.mjs. Results (cost, turns, tokens) are appended to
// .cache/study-runs.jsonl and summarised at the end. Agent: .claude/agents/biblical-researcher.md

import { spawn, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { loadJnd, parseKey, ROOT, versesFor } from "./study/bible.mjs";

const TIMEOUT_MS = 20 * 60 * 1000;
const ALLOWED_TOOLS = [
  "Read",
  "Grep",
  "Glob",
  "Edit(/data/studies/**)", // an Edit rule covers the Write tool too; a Write(...) rule matches nothing
  "Bash(node scripts/study-context.mjs *)",
  "Bash(node scripts/validate-study.mjs *)",
].join(",");

/** Verse keys named by the arguments: GEN.2 (a chapter), GEN.2.1, GEN.2.5-8. Each key once, in order. */
export function expandKeys(args, bible = loadJnd()) {
  const keys = new Set();
  for (const arg of args) {
    const { book, chapter } = parseKey(arg);
    for (const v of versesFor(arg, bible)) keys.add(`${book}.${chapter}.${v.verse}`);
  }
  return [...keys];
}

/** The claude CLI arguments for one verse. */
export function claudeArgs(key, { systemPromptFile, model, budget }) {
  return [
    "-p", `Study ${key}.`,
    "--agent", "biblical-researcher",
    "--strict-mcp-config",
    "--setting-sources", "project",
    "--disable-slash-commands",
    "--no-session-persistence",
    "--output-format", "json",
    "--append-system-prompt-file", systemPromptFile,
    "--allowedTools", ALLOWED_TOOLS,
    ...(model ? ["--model", model] : []),
    ...(budget ? ["--max-budget-usd", String(budget)] : []),
  ];
}

/** The text added to the system prompt: the role and the schema, so the agent need not read them. */
function sharedPrompt() {
  const read = (file) => readFileSync(join(ROOT, file), "utf8").trimEnd();
  return [
    "## Already loaded for this run",
    "",
    "The role prompt and the output schema are given below in full. Step 1 of your instructions",
    "(read the role) and the reading of the schema in step 5 are already done: do not read",
    "`prompts/biblical_researcher.md` or `prompts/verse_study.schema.json` again.",
    "",
    "### prompts/biblical_researcher.md",
    "",
    read("prompts/biblical_researcher.md"),
    "",
    "### prompts/verse_study.schema.json",
    "",
    "```json",
    read("prompts/verse_study.schema.json"),
    "```",
    "",
  ].join("\n");
}

function runClaude(args) {
  return new Promise((resolve) => {
    const child = spawn("claude", args, { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"], timeout: TIMEOUT_MS });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.stderr.on("data", (chunk) => (stderr += chunk));
    child.on("error", (error) => resolve({ stdout, stderr: `${stderr}${error.message}`, status: -1 }));
    child.on("close", (status) => resolve({ stdout, stderr, status }));
  });
}

async function studyVerse(key, options) {
  const started = Date.now();
  const file = join("data/studies", parseKey(key).book, `${key}.json`);
  const run = await runClaude(claudeArgs(key, options));
  let result = {};
  try {
    result = JSON.parse(run.stdout);
  } catch {
    // Not JSON: the run died before it answered; run.stderr says why.
  }
  const usage = result.usage ?? {};
  const validation = existsSync(join(ROOT, file))
    ? spawnSync(process.execPath, ["scripts/validate-study.mjs", file], { cwd: ROOT, encoding: "utf8" })
    : null;
  const lastLine = validation?.stdout.trim().split("\n").at(-1) ?? "no study file written";
  const outcome = {
    key,
    ok: validation?.status === 0 && !result.is_error,
    validator: lastLine,
    costUsd: result.total_cost_usd ?? null,
    turns: result.num_turns ?? null,
    inputTokens: (usage.input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0),
    cachedTokens: usage.cache_read_input_tokens ?? 0,
    outputTokens: usage.output_tokens ?? 0,
    seconds: Math.round((Date.now() - started) / 1000),
    denials: (result.permission_denials ?? []).map((d) => `${d.tool_name}: ${JSON.stringify(d.tool_input).slice(0, 120)}`),
    error: run.status === 0 && !result.is_error ? null : (result.result ?? run.stderr).toString().slice(0, 300),
  };
  mkdirSync(join(ROOT, ".cache"), { recursive: true });
  appendFileSync(join(ROOT, ".cache/study-runs.jsonl"), `${JSON.stringify({ at: new Date().toISOString(), ...outcome })}\n`);
  const cost = outcome.costUsd === null ? "?" : `$${outcome.costUsd.toFixed(2)}`;
  console.log(
    `${outcome.ok ? "✓" : "✗"} ${key}  ${cost}, ${outcome.turns ?? "?"} turns, ${outcome.seconds}s, ` +
      `cached ${outcome.cachedTokens}/${outcome.inputTokens} input tokens · ${outcome.validator}`,
  );
  if (outcome.error) console.log(`    ${outcome.error}`);
  for (const denial of outcome.denials) console.log(`    denied ${denial}`);
  return outcome;
}

function parseArgs(argv) {
  const options = { keys: [], parallel: 2, model: null, budget: null, force: false, dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--force") options.force = true;
    else if (arg === "--dry-run") options.dryRun = true;
    else if (arg === "--parallel" || arg === "--model" || arg === "--budget") {
      const value = argv[++i];
      if (value === undefined) throw new Error(`${arg} needs a value`);
      if (arg === "--model") options.model = value;
      else {
        const number = Number(value);
        if (!(number > 0)) throw new Error(`${arg} takes a positive number, not "${value}"`);
        if (arg === "--parallel") options.parallel = Math.floor(number);
        else options.budget = number;
      }
    } else if (arg.startsWith("--")) throw new Error(`unknown option ${arg}`);
    else options.keys.push(arg);
  }
  if (!options.keys.length) throw new Error("Usage: node scripts/run-studies.mjs <GEN.2 | GEN.2.1 | GEN.2.5-8>... [--parallel N] [--model NAME] [--budget USD] [--force] [--dry-run]");
  return options;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const all = expandKeys(options.keys);
  const done = (key) => existsSync(join(ROOT, "data/studies", parseKey(key).book, `${key}.json`));
  const todo = options.force ? all : all.filter((key) => !done(key));
  console.log(`${todo.length} verse(s) to study${all.length > todo.length ? `, ${all.length - todo.length} already done (--force redoes them)` : ""}: ${todo.join(" ") || "none"}`);
  if (!todo.length) return;

  const dir = mkdtempSync(join(tmpdir(), "run-studies-"));
  const systemPromptFile = join(dir, "system-prompt.md");
  writeFileSync(systemPromptFile, sharedPrompt());
  const settings = { systemPromptFile, model: options.model, budget: options.budget };
  if (options.dryRun) {
    console.log(`\nclaude ${claudeArgs(todo[0], settings).map((a) => (/[\s*()]/.test(a) ? JSON.stringify(a) : a)).join(" ")}`);
    rmSync(dir, { recursive: true, force: true });
    return;
  }

  const results = [];
  try {
    // First verse alone so its run fills the prompt cache; the others then read from it.
    results.push(await studyVerse(todo[0], settings));
    const queue = todo.slice(1);
    await Promise.all(
      Array.from({ length: Math.min(options.parallel, queue.length) }, async () => {
        while (queue.length) results.push(await studyVerse(queue.shift(), settings));
      }),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }

  const failed = results.filter((r) => !r.ok);
  const total = results.reduce((sum, r) => sum + (r.costUsd ?? 0), 0);
  console.log(`\n${results.length - failed.length}/${results.length} studies passed validation, $${total.toFixed(2)} in all.`);
  if (failed.length) console.log(`To redo: node scripts/run-studies.mjs ${failed.map((r) => r.key).join(" ")} --force`);
  process.exitCode = failed.length ? 1 : 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
