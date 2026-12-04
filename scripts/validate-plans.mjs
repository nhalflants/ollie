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

const VERSE_ID = /^(0|[1-9]\d*)[a-z]?$/;

// Keep source order: endpoints and lettered verses are resolved exactly as in the database.
const chaptersBySource = SOURCES.map(({ id, file }) => {
  const chapters = new Map();
  for (const verse of JSON.parse(readFileSync(join(root, file), "utf8")).verses) {
    const ref = `${verse.code}.${verse.chapter}`;
    if (!chapters.has(ref)) chapters.set(ref, []);
    chapters.get(ref).push(verse);
  }
  return { id, file, chapters };
});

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
      errors.push(`${at}: "days" must be an array of passage lists.`);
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
      for (const passage of day) {
        const range = typeof passage !== "string";
        const ref = range ? passage?.chapter : passage;
        const where = `${at}: day ${d + 1}`;
        if (typeof ref !== "string" || !REF.test(ref) || (range && (
          !passage || Array.isArray(passage) ||
          typeof passage.from !== "string" || !VERSE_ID.test(passage.from) ||
          typeof passage.to !== "string" || !VERSE_ID.test(passage.to)
        ))) {
          errors.push(`${where}: invalid passage ${JSON.stringify(passage)}; use a chapter ref or {chapter, from, to}.`);
          continue;
        }
        for (const source of chaptersBySource) {
          const verses = source.chapters.get(ref);
          if (!verses) {
            errors.push(`${where}: ${ref} doesn't exist in ${source.id} (${source.file}).`);
            continue;
          }
          const from = range ? verses.findIndex((v) => String(v.verse) === passage.from) : 0;
          const to = range ? verses.findIndex((v) => String(v.verse) === passage.to) : verses.length - 1;
          if (from < 0 || to < from) {
            errors.push(`${where}: invalid or reversed bounds for ${ref} in ${source.id}: ${passage.from}–${passage.to}.`);
            continue;
          }
          if (source.id === "jnd") {
            planWords += verses.slice(from, to + 1).reduce((sum, v) =>
              sum + (v.text ?? "").split(/\s+/).filter(Boolean).length, 0);
          }
        }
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
