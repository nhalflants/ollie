import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

test("plan validator accepts mixed assignments and rejects invalid range shapes and endpoints", () => {
  const dir = mkdtempSync(join(tmpdir(), "oliva-plan-ranges-"));
  try {
    const catalogue = JSON.parse(readFileSync(new URL("../src/data/plans/plan-groups.json", import.meta.url), "utf8"));
    const group = catalogue[0];
    const plan = group.plans[0];
    plan.duration = 1;
    const run = (days) => {
      plan.days = days;
      const file = join(dir, "plans.json");
      writeFileSync(file, JSON.stringify([group]));
      return spawnSync(process.execPath, [new URL("./validate-plans.mjs", import.meta.url).pathname, file], { encoding: "utf8" });
    };
    const valid = run([["PSA.23", { chapter: "JHN.3", from: "9", to: "10" }]]);
    assert.equal(valid.status, 0, valid.stderr);
    for (const passage of [
      null, 42, [], {}, "JHN.3.16", { chapter: "JHN.3", from: "9" },
      { chapter: "JHN.3", from: 9, to: 10 },
      { chapter: "JHN.3", from: "09", to: "10" },
      { chapter: "JHN.3", from: "10", to: "9" },
      { chapter: "JHN.3", from: "16", to: "99" },
      { chapter: "JHN.3", from: "16a", to: "17" },
      { chapter: "ZZZ.3", from: "1", to: "2" },
      // Esther's lettered additions exist only in AELF, so cannot form a shared plan range.
      { chapter: "EST.4", from: "17a", to: "17b" },
    ]) {
      const invalid = run([[passage]]);
      assert.equal(invalid.status, 1, JSON.stringify(passage));
      assert.match(invalid.stderr, /error:/);
      assert.doesNotMatch(invalid.stderr, /TypeError/);
    }
    const single = run([[{ chapter: "JHN.3", from: "16", to: "16" }]]);
    assert.equal(single.status, 0, single.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("Du réconfort dans le deuil retains all ten approved assignments with French catalogue copy", () => {
  const catalogue = JSON.parse(readFileSync(new URL("../src/data/plans/plan-groups.json", import.meta.url), "utf8"));
  const group = catalogue.find((group) => group.id === "topics-and-seasons");
  assert.equal(group.label, "Courts et ciblés");
  assert.equal(group.title, "Thèmes et saisons");
  const plan = group.plans.find((plan) => plan.id === "comfort-in-grief");
  assert.equal(plan.title, "Du réconfort dans le deuil");
  assert.equal(plan.duration, 10);
  assert.equal(plan.commitment, 3);
  assert.deepEqual(plan.days.map(([p]) => `${p.chapter}:${p.from}-${p.to}`), [
    "PSA.34:16-23", "PSA.32:1-11", "LAM.3:19-33", "JHN.11:7-36", "2CO.1:3-11",
    "PSA.121:1-8", "1TH.4:13-18", "2CO.4:7-18", "1CO.15:50-58", "REV.21:1-7",
  ]);
});
