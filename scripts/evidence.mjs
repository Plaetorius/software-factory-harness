import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { globSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { relative } from "node:path";
import { git } from "../harness/process.mjs";
const fingerprint = () => {
  const files = globSync("**/*", {
    exclude: [
      ".git/**",
      "node_modules/**",
      ".factory/**",
      "dist/**",
      "evidence/**",
      "traces/**",
      ".pnpm-store/**",
    ],
    withFileTypes: true,
  })
    .filter((f) => f.isFile())
    .map((f) => relative(process.cwd(), f.parentPath + "/" + f.name))
    .sort();
  const h = createHash("sha256");
  for (const file of files)
    h.update(file)
      .update("\0")
      .update(createHash("sha256").update(readFileSync(file)).digest());
  return h.digest("hex");
};
const root = process.cwd();
mkdirSync("evidence", { recursive: true });
const manifest = {
  at: new Date().toISOString(),
  node: process.version,
  source: fingerprint(),
  checks: [],
  passed: false,
};
try {
  manifest.commit = git(root, "rev-parse", "HEAD").trim();
  manifest.dirty = !!git(root, "status", "--porcelain");
} catch {
  manifest.commit = null;
}
const save = () =>
  writeFileSync(
    "evidence/report.json",
    JSON.stringify(manifest, null, 2) + "\n",
  );
save();
for (const name of ["verify", "journey", "fuzz", "challenge", "explore"]) {
  const start = Date.now();
  const result = spawnSync("pnpm", [name], {
    stdio: "inherit",
    timeout: 240000,
  });
  manifest.checks.push({ name, exit: result.status, ms: Date.now() - start });
  save();
  if (result.status !== 0) process.exit(1);
}
manifest.passed = manifest.source === fingerprint();
save();
if (!manifest.passed)
  throw Error("Source changed during verification. Rerun it.");
