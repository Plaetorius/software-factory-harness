import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
const event = JSON.parse(readFileSync(0, "utf8"));
let response = {};
if (event.hook_event_name === "Stop" && !event.stop_hook_active) {
  const r = spawnSync("pnpm", ["check"], { stdio: "ignore", timeout: 45000 });
  if (r.status !== 0)
    response = {
      decision: "block",
      reason:
        "Static verification failed or timed out. Run pnpm check. Fix only in-scope issues, then run the relevant journey. If blocked, report the failing check. Never weaken a gate.",
    };
}
console.log(JSON.stringify(response));
