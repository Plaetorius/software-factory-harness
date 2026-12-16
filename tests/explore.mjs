import { mkdirSync } from "node:fs";
import { serve } from "../server/start.mjs";
import { local } from "./browser.mjs";
const external = process.env.PREVIEW_URL;
const server = external
  ? { url: local(external), close() {} }
  : await serve(43708);
const cmd = "node_modules/@antithesishq/bombadil/bin/bombadil.js";
const trace = "traces/explore-" + Date.now() + ".bin";
mkdirSync("traces", { recursive: true });
const mode = process.env.TRACE
  ? ["--reproduce", process.env.TRACE]
  : ["--time-limit", "10s", "--exit-on-violation"];
const args = [
  cmd,
  "browser",
  "test",
  "--headless",
  ...mode,
  "--output-path",
  trace,
  server.url,
];
if (!external || process.env.SPEC)
  args.push(process.env.SPEC || "tests/builder.spec.ts");
console.log(trace);
try {
  const { spawn } = await import("node:child_process");
  const child = spawn(process.execPath, args, {
    stdio: "inherit",
    timeout: 90000,
  });
  process.exitCode = await new Promise((done, fail) => {
    child.on("error", fail);
    child.on("exit", (code) => done(code ?? 1));
  });
} finally {
  server.close();
}
