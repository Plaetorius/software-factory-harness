import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  rmSync,
  writeFileSync,
  readFileSync,
  cpSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync, execFileSync } from "node:child_process";
import { seed } from "../core/engine.ts";
function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), "factory-job-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd, stdio: "pipe" });
  const write = (path, data) => writeFileSync(join(cwd, path), data);
  const config = JSON.parse(readFileSync("factory.json"));
  delete config.setup;
  config.features.tools.checks = ["smoke"];
  config.checks.smoke = ["node", "-e", "process.exit(0)"];
  config.adapters.bad = [
    "node",
    "-e",
    'require("fs").writeFileSync("factory.json","{}")',
  ];
  write("factory.json", JSON.stringify(config));
  cpSync("fixtures", join(cwd, "fixtures"), { recursive: true });
  cpSync("tools", join(cwd, "tools"), { recursive: true });
  git("init", "-q");
  git("config", "user.name", "Fixture");
  git("config", "user.email", "test@example.invalid");
  git("config", "commit.gpgsign", "false");
  git("config", "core.hooksPath", join(cwd, "disabled"));
  git("add", ".");
  git("commit", "-qm", "fixture");
  const call = (args, code = 0) => {
    const result = spawnSync(
      process.execPath,
      [resolve("scripts/factory.mjs"), ...args],
      { cwd, encoding: "utf8", env: { ...process.env, FACTORY_PROJECT: cwd } },
    );
    assert.equal(result.status, code, result.stderr + result.stdout);
    return (result.stdout + result.stderr).trim();
  };
  const job = () => call(["add", resolve("tasks/demo.json")]);
  const state = (id) => JSON.parse(call(["show", id]));
  return { call, job, state, write, git, cwd };
}
test("reproduce, fail, repair, fresh verification, digest-bound approval", (t) => {
  const { call, job, state, git } = fixture(t),
    id = job();
  assert.equal(job(), id);
  call(["pause"]);
  call(["run", id, "demo"], 1);
  call(["resume"]);
  call(["run", id, "demo"]);
  const s = state(id);
  assert.equal(s.status, "ready");
  assert.equal(s.attempt, 2);
  assert.deepEqual(
    s.history.map((x) => x.code),
    [1, 0, 1, 0, 0],
  );
  call(["review", id, "Demo maintainer", s.digest], 1);
  call(["review", id, "Peer", "invalid"], 1);
  call(["review", id, "Peer", s.digest]);
  assert.equal(state(id).status, "approved");
  git("diff", "--exit-code");
});
test("scope, tampering and stale revisions block approval", (t) => {
  const { call, job, state, write, git } = fixture(t),
    id = job();
  assert.match(call(["run", id, "bad"], 1), /outside approved scope/);
  assert.equal(state(id).status, "interrupted");
  call(["reject", id, "Out of scope"]);
  const next = job();
  call(["run", next, "demo"]);
  const s = state(next);
  write(".factory/" + next + "/change.patch", "broken");
  assert.match(call(["review", next, "Peer", s.digest], 1), /Patch changed/);
  git("commit", "--allow-empty", "-qm", "new base");
  assert.match(call(["review", next, "Peer", s.digest], 1), /revision changed/);
});
test("intake enforces owner examples independently of the worker", (t) => {
  const { call, write, state } = fixture(t);
  const { plan, request } = seed("inventory");
  write("tool.json", JSON.stringify({ id: "stock", plan, request }));
  const id = call(["intake", "tool.json"]);
  call(["run", id]);
  assert.equal(state(id).status, "ready");
  write(
    "tool.json",
    JSON.stringify({
      id: "stock",
      plan,
      request: { ...request, expected: ["I-01"] },
    }),
  );
  call(["intake", "tool.json"], 1);
});
