import { browserTest } from "./browser.mjs";
import { createRequire } from "node:module";
import { writeFileSync, readFileSync } from "node:fs";
const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const replay = process.env.REPLAY
  ? JSON.parse(readFileSync(process.env.REPLAY))
  : null;
if (
  replay &&
  (!Number.isInteger(replay.width) ||
    replay.width < 240 ||
    replay.width > 3000 ||
    !Array.isArray(replay.actions) ||
    replay.actions.length > 500)
)
  throw Error("Invalid replay file");
const seed = Number(replay?.seed ?? process.env.SEED ?? 721);
const steps = Number(process.env.STEPS ?? 18);
if (
  !Number.isSafeInteger(seed) ||
  !Number.isInteger(steps) ||
  steps < 1 ||
  steps > 500
)
  throw Error("Invalid seed or steps");
const selector =
  "button:enabled,select:enabled,textarea:enabled,input:enabled:not([type=file]):not([type=hidden]),[role=button]";
async function audit(page, errors, full) {
  if (errors.length) throw Error("Page exception " + errors[0]);
  const issues = await page.evaluate(() => {
    const found = [];
    if (!document.body.innerText.trim()) found.push("Blank page");
    if (document.documentElement.scrollWidth > innerWidth + 1)
      found.push("Horizontal overflow at " + innerWidth);
    const el = document.activeElement;
    if (el && el !== document.body && el.matches(":focus-visible")) {
      const b = el.getBoundingClientRect();
      if (
        !b.height ||
        !b.width ||
        b.bottom <= 0 ||
        b.right <= 0 ||
        b.top >= innerHeight ||
        b.left >= innerWidth
      )
        found.push("Keyboard focus outside viewport");
    }
    return found;
  });
  if (issues.length) throw Error(issues.join(", "));
  if (full) {
    if (!(await page.evaluate(() => !!window.axe)))
      await page.evaluate(readFileSync(axe, "utf8"));
    const violations = await page.evaluate(async () =>
      (
        await window.axe.run(document, {
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
        })
      ).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    );
    if (violations.length)
      throw Error("Accessibility " + JSON.stringify(violations));
  }
}
await browserTest(async (open) => {
  for (const width of replay ? [replay.width] : [320, 768, 1440]) {
    const { context, page, errors } = await open(width);
    let state = (seed + width) >>> 0;
    const pick = (xs) =>
      xs[(state = (Math.imul(1664525, state) + 1013904223) >>> 0) % xs.length];
    const record = { seed, width, actions: [] };
    const save = () =>
      writeFileSync(
        "evidence/fuzz-" + width + ".json",
        JSON.stringify(record, null, 2),
      );
    try {
      await page.locator("body").waitFor();
      await audit(page, errors, true);
      for (let i = 0; i < (replay?.actions.length ?? steps); i++) {
        const controls = page.locator(selector).filter({ visible: true });
        const choices = await controls.evaluateAll((nodes) =>
          nodes.map((el, index) => ({
            index,
            tag: el.tagName,
            type: el.type,
            name: el.getAttribute("aria-label") || el.innerText.slice(0, 60),
            values:
              el.tagName === "SELECT"
                ? [...el.options].filter((x) => !x.disabled).map((x) => x.value)
                : [],
          })),
        );
        let action = replay?.actions[i];
        if (!action) {
          if (i % 4 === 1 || !choices.length)
            action = { key: pick(["Tab", "Shift+Tab", "Escape", "Tab"]) };
          else {
            const el = pick(choices);
            action = {
              index: el.index,
              name: el.name,
              tag: el.tag,
              method: "click",
            };
            if (el.tag === "SELECT" && el.values.length)
              Object.assign(action, {
                method: "selectOption",
                value: pick(el.values),
              });
            if (
              ["text", "search", "textarea", "number", "email", "url"].includes(
                el.type,
              )
            )
              Object.assign(action, {
                method: "fill",
                value: pick(
                  el.type === "number"
                    ? ["", "-1", "0", "999"]
                    : ["", "0", " ", "2", "0007", "東京 🎛", "x".repeat(120)],
                ),
              });
          }
        }
        record.actions.push(action);
        save();
        if (action.key) {
          if (!["Tab", "Shift+Tab", "Escape"].includes(action.key))
            throw Error("Invalid key");
          await page.keyboard.press(action.key);
        } else {
          const el = choices[action.index];
          if (!el || el.name !== action.name || el.tag !== action.tag)
            throw Error("Replay diverged at " + i);
          const target = controls.nth(action.index);
          if (action.method === "click") await target.click();
          else if (action.method === "fill") await target.fill(action.value);
          else if (action.method === "selectOption")
            await target.selectOption(action.value);
          else throw Error("Unknown action");
        }
        await page.waitForTimeout(60);
        await audit(page, errors, i === 0 || i % 6 === 5);
      }
      await audit(page, errors, true);
      save();
      console.log(
        "seed",
        seed,
        "width",
        width,
        "actions",
        record.actions.length,
        "passed",
      );
    } catch (e) {
      record.failure = e.message;
      save();
      await page
        .screenshot({
          path: "evidence/failure-" + width + ".png",
          fullPage: true,
        })
        .catch(() => {});
      console.error(
        "Replay with REPLAY=evidence/fuzz-" +
          width +
          ".json pnpm fuzz on the same preview",
      );
      throw e;
    } finally {
      await context.close();
    }
  }
}, process.env.PREVIEW_URL);
