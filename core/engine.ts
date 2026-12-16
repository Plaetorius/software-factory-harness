import { z } from "zod";
import { catalog, sources, fields, type Source, type Row } from "./catalog.ts";
const text = (max: number) => z.string().trim().min(1).max(max);
export const operators = [
  "at most",
  "at least",
  "equals",
  "contains",
  "is empty",
  "has value",
] as const;
export const unary = (op: string) => ["is empty", "has value"].includes(op);
export const choices = (s: Source, f: string) =>
  operators.filter((op) =>
    f === catalog[s].number
      ? op !== "contains"
      : !["at most", "at least"].includes(op),
  );
const numeric = (v: string) => /^\d{1,12}$/.test(v);
const rule = z
  .object({
    field: text(60),
    op: z.enum(operators),
    value: z.string().trim().max(80),
  })
  .strict();
export const plan = z
  .object({
    rules: z.array(rule).min(1).max(6),
    match: z.enum(["all", "any"]),
    sort: text(60),
    descending: z.boolean(),
  })
  .strict();
export const request = z
  .object({
    source: z.enum(sources),
    name: text(60),
    owner: text(50),
    brief: text(400),
    expected: z.array(text(20)).min(1).max(100),
  })
  .strict()
  .superRefine((r, c) => {
    const ids = catalog[r.source].rows.map((x) => x.ID);
    if (
      new Set(r.expected).size !== r.expected.length ||
      r.expected.length >= ids.length ||
      r.expected.some((id) => !ids.includes(id))
    )
      c.addIssue({
        code: "custom",
        message:
          "Label at least one inclusion and one exclusion, using unique known IDs.",
      });
  });
export type Plan = z.infer<typeof plan>;
export type RequestSpec = z.infer<typeof request>;
export type Tool = {
  id: string;
  version: number;
  request: RequestSpec;
  plan: Plan;
};
export function seed(source: Source): Tool {
  const d = catalog[source];
  return {
    id: source,
    version: 1,
    request: {
      name: d.name,
      brief: d.brief,
      owner: "Example team",
      source,
      expected: [...d.expected],
    },
    plan: {
      match: "all",
      sort: d.number,
      descending: source === "requests",
      rules: [
        {
          field: d.number,
          op: source === "requests" ? "at least" : "at most",
          value: d.threshold,
        },
      ],
    },
  };
}
export function validate(s: Source, input: unknown) {
  const p = plan.parse(input);
  if (!fields(s).includes(p.sort)) throw Error("Choose a known sort column.");
  for (const r of p.rules) {
    if (!fields(s).includes(r.field) || !choices(s, r.field).includes(r.op))
      throw Error("Invalid field or operation.");
    if (
      unary(r.op)
        ? !!r.value
        : !r.value || (r.field === catalog[s].number && !numeric(r.value))
    )
      throw Error(
        "Check the filter value. Quantities must be non-negative whole numbers up to 12 digits.",
      );
  }
  return p;
}
export function run(s: Source, input: Plan, rows: Row[] = catalog[s].rows) {
  const p = validate(s, input),
    n = catalog[s].number,
    cols = fields(s),
    ids = new Set();
  if (rows.length > 5000) throw Error("Limit the file to 5,000 rows.");
  for (const row of rows) {
    if (
      Object.keys(row).length !== cols.length ||
      cols.some((k) => typeof row[k] !== "string") ||
      !row.ID.trim() ||
      ids.has(row.ID) ||
      (row[n] && !numeric(row[n]))
    )
      throw Error("Check column names, unique IDs and whole numbers.");
    ids.add(row.ID);
  }
  return rows
    .filter((row) =>
      p.rules[p.match === "all" ? "every" : "some"]((r) => {
        const v = row[r.field],
          w = r.value;
        if (unary(r.op)) return r.op === "is empty" ? !v : !!v;
        if (!v) return false;
        switch (r.op) {
          case "at most":
            return +v <= +w;
          case "at least":
            return +v >= +w;
          case "equals":
            return r.field === n
              ? +v === +w
              : v.toLowerCase() === w.toLowerCase();
          case "contains":
            return v.toLowerCase().includes(w.toLowerCase());
        }
      }),
    )
    .sort((a, b) => {
      const x = a[p.sort],
        y = b[p.sort];
      if (!x || !y) return Number(!x) - Number(!y);
      return (
        (p.descending ? -1 : 1) *
        (p.sort === n ? +x - +y : x.localeCompare(y, "en"))
      );
    });
}
export function verify(
  input: RequestSpec,
  p: Plan,
  rows?: Row[],
  expected?: string[],
) {
  const r = request.parse(input);
  const actual = run(r.source, p, rows).map((x) => x.ID);
  const want = expected ?? r.expected;
  const missed = want.filter((x) => !actual.includes(x)),
    extra = actual.filter((x) => !want.includes(x));
  if (missed.length || extra.length)
    throw Error(
      "Missing [" +
        missed.join(", ") +
        "] · Unexpected [" +
        extra.join(", ") +
        "]",
    );
  return actual;
}
