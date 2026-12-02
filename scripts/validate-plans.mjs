// Checks the reading-plan catalogue (features F16) against the Bible text.
//
// Usage:  node scripts/validate-plans.mjs [path/to/plan-groups.json]
// Fails on: duplicate or non-kebab-case ids, missing text fields, duration ≠ days.length,
//           empty days, chapter refs missing from any Bible version (scripts/bible-db/sources.mjs):
//           a plan must read the same in every version.
// Warns when a plan's daily commitment is far from the reading-time estimate.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { SOURCES } from "./bible-db/sources.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const file = process.argv[2] ?? join(root, "src/data/plans/plan-groups.json");

/** Silent reading speed used for the commitment estimate (words per minute). */
const WORDS_PER_MINUTE = 200;
/** Warn when the declared minutes differ from the estimate by more than this ratio. */
const COMMITMENT_TOLERANCE = 0.5;

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const REF = /^([A-Z0-9]{3})\.(\d+)$/;

// Chapters of each version, keyed "JHN.1".
const chaptersBySource = SOURCES.map(({ id, file }) => ({
  id,
  file,
  chapters: new Set(JSON.parse(readFileSync(join(root, file), "utf8")).verses.map((v) => `${v.code}.${v.chapter}`)),
}));

// Words per chapter, keyed "JHN.1", from the JND text.
const words = new Map();
for (const v of JSON.parse(readFileSync(join(root, "data/jnd.json"), "utf8")).verses) {
  const key = `${v.code}.${v.chapter}`;
  words.set(key, (words.get(key) ?? 0) + (v.text ?? "").split(/\s+/).filter(Boolean).length);
}

const errors = [];
const warnings = [];
const groupIds = new Set();
const planIds = new Set();

const isText = (value) => typeof value === "string" && value.trim() !== "";
const isPositiveInt = (value) => Number.isInteger(value) && value > 0;

const groups = JSON.parse(readFileSync(file, "utf8"));
if (!Array.isArray(groups)) errors.push("The file must hold an array of groups.");

for (const [g, group] of (Array.isArray(groups) ? groups : []).entries()) {
  const where = `group ${group?.id ?? `#${g + 1}`}`;
  if (!KEBAB.test(group?.id ?? "")) errors.push(`${where}: id must be kebab-case.`);
  else if (groupIds.has(group.id)) errors.push(`${where}: duplicate group id.`);
  groupIds.add(group?.id);
  for (const field of ["label", "title"]) {
    if (!isText(group?.[field])) errors.push(`${where}: "${field}" is missing or empty.`);
  }
  if (!Array.isArray(group?.plans) || group.plans.length === 0) {
    errors.push(`${where}: "plans" must be a non-empty array.`);
    continue;
  }

  for (const [p, plan] of group.plans.entries()) {
    const at = `plan ${plan?.id ?? `#${p + 1}`} (${where})`;
    if (!KEBAB.test(plan?.id ?? "")) errors.push(`${at}: id must be kebab-case.`);
    else if (planIds.has(plan.id)) errors.push(`${at}: duplicate plan id (ids are unique across groups).`);
    planIds.add(plan?.id);

    for (const field of ["title", "caption", "description"]) {
      if (!isText(plan?.[field])) errors.push(`${at}: "${field}" is missing or empty.`);
    }
    if (typeof plan?.image !== "string") errors.push(`${at}: "image" must be a string ("" when there is none yet).`);
    if (!isPositiveInt(plan?.duration)) errors.push(`${at}: "duration" must be a positive whole number of days.`);
    if (!isPositiveInt(plan?.commitment)) errors.push(`${at}: "commitment" must be a positive whole number of minutes.`);
    if (!Array.isArray(plan?.days)) {
      errors.push(`${at}: "days" must be an array of chapter lists.`);
      continue;
    }
    if (plan.days.length !== plan.duration) {
      errors.push(`${at}: duration is ${plan.duration} but there are ${plan.days.length} days.`);
    }

    let planWords = 0;
    for (const [d, day] of plan.days.entries()) {
      if (!Array.isArray(day) || day.length === 0) {
        errors.push(`${at}: day ${d + 1} is empty.`);
        continue;
      }
      for (const ref of day) {
        const match = REF.exec(ref);
        if (!match) {
          errors.push(`${at}: day ${d + 1}: "${ref}" is not a chapter ref like "JHN.1".`);
          continue;
        }
        const missing = chaptersBySource.filter((source) => !source.chapters.has(ref));
        if (missing.length > 0) {
          for (const source of missing) errors.push(`${at}: day ${d + 1}: ${ref} doesn't exist in ${source.id} (${source.file}).`);
          continue;
        }
        planWords += words.get(ref);
      }
    }

    if (isPositiveInt(plan.commitment) && plan.days.length > 0) {
      const estimate = planWords / plan.days.length / WORDS_PER_MINUTE;
      if (Math.abs(plan.commitment - estimate) > estimate * COMMITMENT_TOLERANCE) {
        warnings.push(`${at}: commitment is ${plan.commitment} min/day, estimate is ${estimate.toFixed(1)} min/day.`);
      }
    }
  }
}

for (const warning of [...new Set(warnings)]) console.warn(`warning: ${warning}`);
for (const error of [...new Set(errors)]) console.error(`error: ${error}`);
if (errors.length > 0) process.exit(1);
console.log(`OK: ${groupIds.size} group(s), ${planIds.size} plan(s).`);
