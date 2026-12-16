import { build } from "esbuild";
import { mkdirSync, readdirSync, writeFileSync, readFileSync } from "node:fs";
import { definition } from "../harness/tools.mjs";
import { catalog } from "../core/catalog.ts";
const entries = readdirSync("tools")
  .filter((f) => f !== "README.md")
  .map((file) => {
    const entry = definition.parse(JSON.parse(readFileSync("tools/" + file)));
    if (entry.id + ".json" !== file || Object.hasOwn(catalog, entry.id))
      throw Error("Invalid tool ID");
    return { ...entry, version: 1 };
  });
mkdirSync("dist", { recursive: true });
await build({
  entryPoints: ["app/main.tsx"],
  outfile: "dist/app.js",
  bundle: true,
  minify: true,
  define: { EXTRA: JSON.stringify(entries) },
});
writeFileSync(
  "dist/index.html",
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Foundry · Tool library</title><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script src="/app.js"></script></body></html>',
);
