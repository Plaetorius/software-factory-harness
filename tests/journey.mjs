import { browserTest } from "./browser.mjs";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
await browserTest(async (open) => {
  for (const width of [390, 1366]) {
    const { context, page, errors } = await open(width);
    const button = (name) => page.getByRole("button", { name, exact: true });
    const preview = page.locator("[data-preview] tbody tr");
    await button("Open Low stock").click();
    assert.deepEqual(
      await preview.locator("td:first-child").allTextContents(),
      ["I-04", "I-01", "I-03"],
    );
    await page.screenshot({
      path: "evidence/before-" + width + ".png",
      fullPage: true,
    });
    await page.getByLabel("Value 1").fill("2");
    assert.equal(await button("Export request").isDisabled(), true);
    assert.match(await page.getByRole("alert").innerText(), /I-03/);
    await page.getByLabel("Include I-03").uncheck();
    await page
      .getByLabel("What should this show?")
      .fill("Only items with two units or fewer.");
    await page.getByLabel("Tool name").fill("Critical stock");
    assert.deepEqual(
      await preview.locator("td:first-child").allTextContents(),
      ["I-04", "I-01"],
    );
    const ready = page.waitForEvent("download");
    await button("Export request").click();
    const file = await ready;
    const result = JSON.parse(readFileSync(await file.path()));
    assert.deepEqual(result.request.expected, ["I-01", "I-04"]);
    assert.equal(result.plan.rules[0].value, "2");
    assert.equal(result.id, "critical-stock");
    await page.screenshot({
      path: "evidence/after-" + width + ".png",
      fullPage: true,
    });
    await page.locator("input[type=file]").setInputFiles({
      name: "fictional.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        "ID,Item,Location,Units\nX1,Example,North,1\nX2,Other,East,3",
      ),
    });
    await button("Return to sample").waitFor();
    assert.equal(await preview.count(), 1);
    assert.equal(await button("Export request").isDisabled(), true);
    await button("Return to sample").click();
    await button("Library").click();
    for (const name of ["Waiting for a reply", "Upcoming renewals"]) {
      await button("Open " + name).click();
      assert.equal(await preview.count(), 3);
      await button("Library").click();
    }
    for (const file of readdirSync("tools").filter((x) =>
      x.endsWith(".json"),
    )) {
      const { request } = JSON.parse(readFileSync("tools/" + file, "utf8"));
      await button("Open " + request.name).click();
      const ids = await preview.locator("td:first-child").allTextContents();
      assert.deepEqual(ids.sort(), [...request.expected].sort());
      await button("Library").click();
    }
    assert.deepEqual(errors, []);
    await context.close();
    console.log(
      width,
      "passed · source, threshold, labels, export, CSV and navigation",
    );
  }
});
