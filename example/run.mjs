import { readFileSync, mkdirSync } from "node:fs";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
const broken = process.argv.includes("--bug");
let html = readFileSync(new URL("./cart.html", import.meta.url), "utf8");
if (broken)
  html = html.replace("const broken = false;", "const broken = true;");
const server = createServer((req, res) => {
  if (req.url === "/favicon.ico") {
    res.writeHead(204);
    res.end();
    return;
  }
  res.writeHead(200, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(html);
});
server.listen(43707, "127.0.0.1", () => {
  const url = "http://127.0.0.1:" + server.address().port;
  mkdirSync("traces", { recursive: true });
  const trace =
    "traces/" + (broken ? "broken" : "clean") + "-" + Date.now() + ".bin";
  console.log(
    "Cart " +
      (broken ? "with stale subtotal" : "with correct subtotal") +
      " • " +
      trace,
  );
  const cmd = fileURLToPath(
    new URL(
      "../node_modules/@antithesishq/bombadil/bin/bombadil.js",
      import.meta.url,
    ),
  );
  const replay = process.argv.indexOf("--replay");
  const options =
    replay < 0
      ? ["--time-limit", "12s", "--exit-on-violation"]
      : ["--reproduce", process.argv[replay + 1]];
  const args = [
    cmd,
    "browser",
    "test",
    "--headless",
    ...options,
    "--output-path",
    trace,
    url,
    "example/cart.spec.ts",
  ];
  const child = spawn(process.execPath, args, { stdio: "inherit" });
  child.on("exit", (code) => {
    server.close();
    process.exitCode = code ?? 2;
  });
  child.on("error", (err) => {
    console.error(err);
    server.close();
    process.exitCode = 2;
  });
});
