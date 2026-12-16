import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { once } from "node:events";
import { pathToFileURL } from "node:url";
export async function serve(port = 0) {
  const files = new Map([
    ["/", ["index.html", "text/html"]],
    ["/app.js", ["app.js", "text/javascript"]],
    ["/app.css", ["app.css", "text/css"]],
  ]);
  const server = createServer((req, res) => {
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; connect-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    );
    res.setHeader("Cache-Control", "no-store");
    if (req.url === "/favicon.ico") {
      res.writeHead(204);
      return res.end();
    }
    const item = files.get(req.url.split("?")[0]);
    if (!item || req.method !== "GET") {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader("Content-Type", item[1] + "; charset=utf-8");
    res.end(readFileSync("dist/" + item[0]));
  });
  server.listen(port, "127.0.0.1");
  await once(server, "listening");
  return {
    url: "http://127.0.0.1:" + server.address().port,
    close: () => {
      server.close();
      server.closeAllConnections();
    },
  };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log((await serve(4173)).url);
