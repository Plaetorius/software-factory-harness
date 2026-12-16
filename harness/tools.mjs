import { request, validate, verify } from "../core/engine.ts";
import { z } from "zod";
import { key } from "./contracts.mjs";
import { readFileSync } from "node:fs";
export const definition = z
  .object({ id: key, request, plan: z.unknown() })
  .strict()
  .transform((x) => {
    const plan = validate(x.request.source, x.plan);
    verify(x.request, plan);
    return { ...x, plan };
  });
export function inspect(input, path) {
  const actual = definition.parse(JSON.parse(readFileSync(path, "utf8")));
  if (JSON.stringify(actual) !== JSON.stringify(input))
    throw Error("Change does not match the owner specification");
  return verify(input.request, actual.plan);
}
