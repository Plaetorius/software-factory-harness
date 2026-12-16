import ts from "typescript";
import { globSync, readFileSync } from "node:fs";
import { dirname, posix } from "node:path";
const layers = {
  core: {
    local: ["core"],
    packages: ["zod"],
    blocked: ["window", "document", "localStorage", "Date", "process"],
  },
  components: {
    local: ["components"],
    packages: ["react", "lucide-react"],
    blocked: [],
  },
  app: {
    local: ["app", "core", "components"],
    packages: [
      "react",
      "react-dom/client",
      "lucide-react",
      "csv-parse/browser/esm/sync",
    ],
    blocked: [],
  },
};
export function violations(file, source) {
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const rule = layers[file.split("/")[0]];
  const denied = new Set([
    ...rule.blocked,
    "fetch",
    "XMLHttpRequest",
    "WebSocket",
    "eval",
    "Function",
    "require",
    "EventSource",
    "sendBeacon",
    "dangerouslySetInnerHTML",
  ]);
  const issues = [];
  function fail(n, msg) {
    issues.push(
      file +
        ":" +
        (ast.getLineAndCharacterOfPosition(n.getStart()).line + 1) +
        " " +
        msg,
    );
  }
  function visit(n) {
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) {
      const path = n.moduleSpecifier?.text;
      if (path) {
        const target = posix
          .normalize(posix.join(dirname(file), path))
          .split("/")[0];
        if (
          path.startsWith(".")
            ? !rule.local.includes(target)
            : !rule.packages.includes(path)
        )
          fail(n, "Disallowed dependency " + path);
      }
    }
    if (
      n.kind === ts.SyntaxKind.ImportKeyword ||
      ts.isImportEqualsDeclaration(n)
    )
      fail(n, "Use a static import");
    if (ts.isIdentifier(n) && denied.has(n.text))
      fail(n, "Restricted capability " + n.text);
    ts.forEachChild(n, visit);
  }
  visit(ast);
  return issues;
}
const files = globSync(
  "{core,app,components}/**/*.{ts,tsx,js,jsx,mjs,mts,cts,cjs}",
).map((f) => f.replaceAll("\\", "/"));
for (const file of files) {
  const issues = violations(file, readFileSync(file, "utf8"));
  if (issues.length) {
    console.error(issues.join("\n"));
    process.exitCode = 1;
  }
}
console.log("Architecture checked across", files.length, "files");
