import { spawn, execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
export function git(cwd, ...args) {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    maxBuffer: 8e6,
    stdio: ["ignore", "pipe", "pipe"],
  });
}
export function execute(cwd, [cmd, ...args], stdin, timeout, pause) {
  return new Promise((resolve, reject) => {
    if (existsSync(pause)) return reject(Error("Paused by operator"));
    const group = process.platform !== "win32";
    const env = { ...process.env, GIT_TERMINAL_PROMPT: "0", CI: "true" };
    for (const name of Object.keys(env))
      if (
        /^GIT_(DIR|WORK_TREE|INDEX_FILE|PREFIX|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES)$/.test(
          name,
        )
      )
        delete env[name];
    const child = spawn(cmd, args, {
      cwd,
      detached: group,
      env,
      stdio: "pipe",
    });
    let tail = "",
      stopped = "";
    const append = (b) => {
      tail = (tail + b.toString()).slice(-16000);
    };
    child.stdout.on("data", append);
    child.stderr.on("data", append);
    child.stdin.on("error", () => {});
    child.stdin.end(stdin);
    const start = Date.now();
    const timer = setInterval(() => {
      if (Date.now() - start < timeout * 1000 && !existsSync(pause)) return;
      stopped = existsSync(pause)
        ? "Paused by operator"
        : "Time budget reached";
      try {
        process.kill(group ? -child.pid : child.pid, "SIGKILL");
      } catch {}
    }, 100);
    child.on("error", (e) => {
      clearInterval(timer);
      reject(e);
    });
    child.on("close", (code, signal) => {
      clearInterval(timer);
      if (stopped || signal)
        return reject(Error(stopped || "Abnormal exit " + signal));
      resolve({ code, tail, ms: Date.now() - start });
    });
  });
}
