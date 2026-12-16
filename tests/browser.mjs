import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { serve } from "../server/start.mjs";
export function local(input) {
  const url = new URL(input);
  if (
    url.protocol !== "http:" ||
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    url.username ||
    url.password
  )
    throw Error("Use an isolated local HTTP preview.");
  return url.href;
}
export async function browserTest(fn, external) {
  const preview = external
    ? { url: local(external), close() {} }
    : await serve();
  let browser;
  try {
    mkdirSync("evidence", { recursive: true });
    browser = await chromium.launch(
      process.env.CHROME_BIN
        ? { executablePath: process.env.CHROME_BIN }
        : { channel: "chrome" },
    );
    await fn(async (width) => {
      const context = await browser.newContext({
        viewport: { width, height: 850 },
        serviceWorkers: "block",
        acceptDownloads: true,
      });
      const origin = new URL(preview.url).origin;
      await context.route("**/*", (route) =>
        new URL(route.request().url()).origin === origin
          ? route.continue()
          : route.abort(),
      );
      await context.routeWebSocket("**/*", (socket) => socket.close());
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.setDefaultTimeout(3500);
      const response = await page.goto(preview.url, { waitUntil: "load" });
      if (!response?.ok()) throw Error("Preview unavailable");
      return { context, page, errors };
    }, preview.url);
  } finally {
    await browser?.close();
    preview.close();
  }
}
