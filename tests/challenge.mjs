import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFileSync, mkdirSync, renameSync } from "node:fs";
import assert from "node:assert/strict";
// The issue appears only after an interaction, and only at narrow widths.
let broken = true;
const server = createServer((req, res) => {
  res.setHeader("Content-Type", "text/html");
  res.end(
    '<!doctype html><html lang="en"><title>Report</title><main><h1>Report</h1><button onclick="document.querySelector(\'section\').hidden=false">Details</button><section hidden style="width:' +
      (broken ? "600px" : "100%") +
      '">Daily summary</section></main></html>',
  );
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const cwd = "evidence/challenge";
mkdirSync(cwd, { recursive: true });
async function run(replay) {
  const proc = spawn(process.execPath, [process.cwd() + "/tests/fuzz.mjs"], {
    cwd,
    env: {
      ...process.env,
      PREVIEW_URL: "http://127.0.0.1:" + server.address().port,
      STEPS: "1",
      REPLAY: replay ? "original.json" : "",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  proc.stderr.on("data", (b) => (log += b));
  proc.stdout.resume();
  const [code] = await once(proc, "exit");
  assert.equal(code, broken ? 1 : 0, log);
  if (broken) assert.match(log, /Horizontal overflow at 320/);
}
try {
  await run(false);
  const path = cwd + "/evidence/fuzz-320.json";
  const trace = JSON.parse(readFileSync(path));
  assert.equal(trace.actions[0].name, "Details");
  renameSync(path, cwd + "/original.json");
  await run(true);
  broken = false;
  await run(true);
  console.log(
    "Detected mobile overflow after click, replayed the defect, passed after correction.",
  );
} finally {
  server.close();
}
