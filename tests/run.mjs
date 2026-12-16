import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  rmSync,
  writeFileSync,
  mkdirSync,
  cpSync,
  symlinkSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

const cwd = mkdtempSync(join(tmpdir(), "ui-harness-"));
const write = (file, data) => writeFileSync(join(cwd, file), data);
const exec = (name, args, expected = 0, input = "") => {
  const result = spawnSync(name, args, { cwd, encoding: "utf8", input });
  assert.equal(
    result.status,
    expected,
    [name, ...args, result.stderr, result.stdout].join(" "),
  );
  return result.stdout.trim();
};
const git = (...args) => exec("git", args);
const run = (args, expected = 0, input = "") =>
  exec(process.execPath, ["scripts/ui.mjs", ...args], expected, input);
const commit = () => {
  git("add", "-A");
  git("commit", "-qm", "test fixture");
};
try {
  git("init", "-q");
  git("config", "user.name", "Harness Test");
  git("config", "user.email", "test@example.invalid");
  git("config", "commit.gpgsign", "false");
  git("config", "core.hooksPath", join(cwd, "disabled"));
  symlinkSync(resolve("node_modules"), join(cwd, "node_modules"), "junction");
  write(".gitignore", "node_modules\n");
  cpSync(resolve("scripts"), join(cwd, "scripts"), { recursive: true });
  mkdirSync(join(cwd, "primitives"));
  write(
    "scripts/ui-policy.json",
    JSON.stringify({
      kitRoots: ["primitives"],
      elements: { button: "Action", input: "Field" },
    }),
  );
  write("primitives/Action.tsx", "export const Action = () => <button />;");
  write("old.tsx", "const legacy = <button>Old</button>;");
  commit();
  const sha = git("rev-parse", "HEAD");
  console.log(run(["selftest"]));
  assert.match(run(["find", "Action"]), /primitives\/Action.tsx/);
  assert.match(run(["audit"]), /1 restricted tags/);
  run(["check"]);
  write("new file.tsx", "const form = <><input/><button/><select/></>;");
  assert.match(run(["check"], 1), /2 new or modified/);
  run(["staged"]);
  const stop = (active) =>
    JSON.parse(
      run(
        ["stop"],
        0,
        JSON.stringify({ hook_event_name: "Stop", stop_hook_active: active }),
      ),
    );
  assert.equal(stop(false).decision, "block");
  assert.deepEqual(stop(true), {});
  git("add", "-A");
  write("new file.tsx", "const form = <><Field/><Action/></>;");
  run(["check"]);
  run(["staged"], 1);
  git("commit", "-qm", "violating version");
  run(["ci", sha], 1);
  commit();
  run(["ci", sha]);
  assert.deepEqual(stop(false), {});
  run(["ci"], 2);
  write("bad.tsx", "const x=<button");
  run(["check"], 2);
  console.log(
    "Custom policy, catalog, baseline, working tree, staged data, Stop responses, CI and error handling passed.",
  );
} finally {
  rmSync(cwd, { force: true, recursive: true });
}
