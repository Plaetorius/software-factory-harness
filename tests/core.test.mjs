import { test } from "node:test";
import assert from "node:assert/strict";
import { sources, catalog } from "../core/catalog.ts";
import { seed, verify, run, request } from "../core/engine.ts";
import { definition } from "../harness/tools.mjs";
import { violations } from "../scripts/boundaries.mjs";
for (const s of sources)
  test(s + " independently labeled sample", () => {
    const t = seed(s);
    assert.equal(verify(t.request, t.plan).length, 3);
    assert.deepEqual(
      run(s, t.plan).map((x) => x.ID),
      {
        inventory: ["I-04", "I-01", "I-03"],
        requests: ["Q-05", "Q-03", "Q-02"],
        renewals: ["R-01", "R-06", "R-02"],
      }[s],
    );
  });
const { request: r, plan: p } = seed("inventory");
const rows = catalog.inventory.rows;
test("finite model of thresholds, blank semantics, ordering and all/any", () => {
  for (let n = 0; n <= 15; n++)
    for (const op of ["at most", "at least", "equals"])
      for (const match of ["all", "any"])
        for (const descending of [true, false]) {
          const plan = {
            ...p,
            descending,
            match,
            rules: [
              { field: "Units", op, value: String(n) },
              { field: "Location", op: "equals", value: "east" },
            ],
          };
          const want = rows
            .filter((x) => {
              const a =
                x.Units !== "" &&
                {
                  "at most": +x.Units <= n,
                  "at least": +x.Units >= n,
                  equals: +x.Units === n,
                }[op];
              const b = x.Location === "East";
              return match === "all" ? a && b : a || b;
            })
            .sort((a, b) =>
              !a.Units
                ? 1
                : !b.Units
                  ? -1
                  : (descending ? -1 : 1) * (+a.Units - +b.Units),
            );
          assert.deepEqual(run("inventory", plan), want);
        }
});
test("reject malformed data, extra capabilities and mismatched labels", () => {
  for (const x of [
    { ...p, url: "https://example.invalid" },
    { ...p, sort: "unknown" },
    { ...p, rules: [] },
    { ...p, rules: [{ field: "Units", op: "at most", value: "NaN" }] },
  ])
    assert.throws(() => run("inventory", x));
  for (const input of [
    [rows[0], rows[0]],
    [{ ...rows[0], Units: "-4" }],
    [{ ...rows[0], secret: "" }],
  ])
    assert.throws(() => run("inventory", p, input));
  for (const expected of [
    [],
    ["I-01", "I-01"],
    ["I-50"],
    rows.map((x) => x.ID),
  ])
    assert.throws(() => request.parse({ ...r, expected }));
  assert.throws(() => verify({ ...r, expected: ["I-01"] }, p), /Unexpected/);
  assert.throws(() => definition.parse({ id: "../app", request: r, plan: p }));
});
test("holdout rows are separate from the builder labels", () => {
  const data = ["", "0", "4", "5", "6", "999"].map((Units, i) => ({
    ...rows[0],
    ID: "X" + i,
    Units,
  }));
  assert.deepEqual(verify(r, p, data, ["X1", "X2", "X3"]), ["X1", "X2", "X3"]);
});
test("dependency checks reject side effects, cross-layer and dynamic imports", () => {
  for (const source of [
    'import x from "node:fs"',
    'import "../app/ui"',
    'fetch("x")',
    'import("./foo")',
    "window.foo",
    'require("fs")',
  ])
    assert.ok(violations("core/a.ts", source).length);
  assert.deepEqual(violations("core/a.ts", 'import {z} from "zod"'), []);
});
