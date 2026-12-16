import { z } from "zod";
const text = z.string().trim().min(1).max(2000);
export const key = z.string().regex(/^[a-z][a-z0-9-]{0,48}$/);
const argv = z.array(text).min(1);
export const policy = z
  .object({
    setup: argv.optional(),
    checks: z.record(key, argv),
    features: z.record(
      key,
      z
        .object({
          paths: z.array(text.regex(/^(?!\/)(?!.*\.\.)(?!.*\\)/)).min(1),
          checks: z.array(key).min(1),
          map: text,
          setup: z.boolean().optional(),
        })
        .strict(),
    ),
    adapters: z.record(key, argv),
    maxAttempts: z.number().int().min(1).max(8),
    timeoutSeconds: z.number().int().positive().max(1800),
    maxFiles: z.number().int().positive().max(100),
    maxBytes: z.number().int().positive().max(2000000),
  })
  .strict();
export const ticket = z
  .object({
    kind: z.enum(["bug", "feature", "refactor", "investigate"]),
    feature: key,
    goal: text,
    owner: text,
    acceptance: z.array(text).min(1).max(20),
    rollback: text,
    reproduce: key.optional(),
    signal: text.optional(),
  })
  .strict();
export function route(config, task) {
  const f = config.features[task.feature];
  if (!f || f.checks.some((k) => !config.checks[k]))
    throw Error("Missing feature map or required check");
  if (
    task.kind === "bug" &&
    (!f.checks.includes(task.reproduce) || !task.signal)
  )
    throw Error("Require a reproduction gate and expected failure signal");
  return f;
}
export const playbooks = {
  bug: "Reproduce the named defect. Find the cause. Repair it and test the original path plus a nearby edge case.",
  feature:
    "Start with the data contract and an example. Reuse existing APIs. Implement the smallest vertical slice and exercise it.",
  refactor:
    "Preserve existing behavior. Characterize the current outputs, remove the repeated pattern and compare again.",
  investigate:
    "Read only. Trace causes to specific files. Report observations, hypotheses and the next experiment separately.",
};
