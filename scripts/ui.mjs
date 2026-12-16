#!/usr/bin/env node
/**
 * JSX design system checks, v1. Run from the checkout with Node 24,
 * Git, and the project's locked TypeScript dependency installed.
 * No network requests, writes, or automatic installation.
 * Start with "node ui.mjs help".
 */
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { readFileSync, lstatSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";

const help = `
JSX design system checks • Node 24 + Git + TypeScript
Place this file and ui-policy.json in scripts/ in a React checkout. Run from the repository.

  node scripts/ui.mjs find button   Search tracked UI module names and exports
  node scripts/ui.mjs enforce       Require a clean JSX audit across the working tree
  node scripts/ui.mjs audit         Count current restricted tags by file
  node scripts/ui.mjs check         Compare working tree, including new files, to HEAD
  node scripts/ui.mjs staged        Compare staged files to HEAD
  node scripts/ui.mjs ci BASE_SHA   Compare committed HEAD to an explicit base commit
  node scripts/ui.mjs selftest      Exercise the detection policy
  node scripts/ui.mjs hook-config   Print optional local Codex Stop hook JSON

Scope
  Checks standard JSX and TSX syntax in application code. Also checks JSX in
  .js and .mjs files. Set element rules and shared folders in ui-policy.json.
  Adapt paths before adoption. A changed native opening tag counts as new.
  Identical existing opening tags get a per-file allowance, one use per tag.
  Moving a violation across files triggers review. An identical one-for-one
  replacement in the same file cannot be distinguished. Dynamic creation,
  duplicate intent, accessibility and visual correctness need separate checks.
  Checks do not execute application code. The local TypeScript package must
  come from a trusted install. Exit 0 means clean, 1 violations, 2 setup error.

AGENTS.md addition
  For UI work, run the catalog search and read the closest component and usage.
  Reuse, compose, then extend. Keep a single-feature composition local.
  Explain any new shared API with concrete use cases. Verify its effect on
  existing users. Run the UI check, your test suite and the relevant journey
  in the browser. Report the evidence and any untested steps.

Suggested UI workflow for a team skill
  Trigger on creating or changing interactive UI. Inspect the kit, inspect
  consumers, select the smallest fitting API, and state the gap if creating
  a primitive. Exercise keyboard, focus, disabled and error behavior where
  relevant. Compare desktop and mobile layouts. Report the component used,
  checks, exceptions, before/after evidence and remaining risks.

Local feedback
  Add the staged command to an existing Git pre-commit hook, propagating its
  exit code. Or merge the output of hook-config into .codex/hooks.json for
  local Codex. Review it in /hooks. The optional Stop hook requests at most
  one follow-up per stop chain. It sees all uncommitted changes, including
  other people's. Use a dedicated checkout. It never authorizes further edits.
  Local hooks are optional and do not enforce merges.

CI adoption
  Fetch full history. Obtain a trusted target revision from the CI provider.
  Pass the merge base between the target and HEAD to ci. Run your test suite
  and browser tests separately. Start by reporting violations. After verifying
  shared components and their styles in a browser, require successful checks
  through repository protections. Require owner review for check changes,
  exemptions, shared components and CI configuration. Run on the final patch.
  Keep the policy in a protected workflow or use a trusted copy of the script.
  Do not supply production secrets.
`;
const [mode = "help", arg] = process.argv.slice(2);
const hook = mode === "stop";
const output = (data) => console.log(JSON.stringify(data));
const git = (...args) =>
  execFileSync("git", args, {
    cwd: root || process.cwd(),
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
let root, ts;
const policy = JSON.parse(
  readFileSync(new URL("./ui-policy.json", import.meta.url), "utf8"),
);
if (
  !Array.isArray(policy.kitRoots) ||
  !policy.kitRoots.length ||
  policy.kitRoots.some(
    (p) =>
      typeof p !== "string" ||
      p.split("/").some((x) => !x || x === "." || x === ".."),
  ) ||
  !policy.elements ||
  !Object.keys(policy.elements).length ||
  Object.entries(policy.elements).some(
    ([tag, label]) =>
      !/^[a-z][a-z0-9-]*$/.test(tag) ||
      typeof label !== "string" ||
      !label.trim(),
  )
)
  throw Error(
    "Invalid ui-policy.json. Set relative folder names and native tag to kit mappings.",
  );

const list = (s) => s.split("\0").filter(Boolean);
const kit = (file) =>
  policy.kitRoots.some((prefix) => file.startsWith(prefix + "/"));
const source = (file) =>
  /\.(?:[jt]sx|[cm]?js)$/i.test(file) &&
  !/(^|\/)(node_modules|dist|build|out|coverage|\.next|\.vinext|\.wrangler)\//.test(
    file,
  );
const relevant = (file) => source(file) && !kit(file);
const printPath = (file) => JSON.stringify(file);
function workingFile(file) {
  if (lstatSync(join(root, file)).isSymbolicLink())
    throw Error("Review symlink " + printPath(file));
  return readFileSync(join(root, file), "utf8");
}
function parse(file, text) {
  const ast = ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    true,
    /\.tsx$/i.test(file)
      ? ts.ScriptKind.TSX
      : file.endsWith(".ts")
        ? ts.ScriptKind.TS
        : ts.ScriptKind.JSX,
  );
  if (ast.parseDiagnostics.length)
    throw Error(
      "Parse failure in " +
        printPath(file) +
        ". Resolve syntax before checking UI.",
    );
  return ast;
}
function tags(file, text) {
  const ast = parse(file, text);
  const entries = [];
  const printer = ts.createPrinter({ removeComments: true });
  function visit(node) {
    if (
      (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
      ts.isIdentifier(node.tagName) &&
      Object.hasOwn(policy.elements, node.tagName.text)
    ) {
      const key = printer.printNode(ts.EmitHint.Unspecified, node, ast);
      const { line, character } = ast.getLineAndCharacterOfPosition(
        node.getStart(ast),
      );
      entries.push({
        tag: node.tagName.text,
        key,
        line: line + 1,
        column: character + 1,
      });
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
  return entries;
}
function added(file, before, after) {
  const counts = new Map();
  for (const { key } of tags(file, before))
    counts.set(key, (counts.get(key) || 0) + 1);
  return tags(file, after).filter(({ key }) => {
    if (!counts.get(key)) return true;
    counts.set(key, counts.get(key) - 1);
    return false;
  });
}
function catalog(term) {
  const paths = list(git("ls-files", "-z")).filter(
    (f) => kit(f) && /\.[jt]sx?$/.test(f),
  );
  let hits = 0;
  for (const file of paths) {
    const ast = parse(file, workingFile(file));
    const names = [];
    for (const n of ast.statements) {
      if (
        ts.isExportDeclaration(n) &&
        n.exportClause &&
        ts.isNamedExports(n.exportClause)
      )
        names.push(...n.exportClause.elements.map((e) => e.name.text));
      if (n.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) {
        if (n.name) names.push(n.name.getText(ast));
        if (ts.isVariableStatement(n))
          names.push(
            ...n.declarationList.declarations.map((d) => d.name.getText(ast)),
          );
      }
    }
    if (![file, ...names].join(" ").toLowerCase().includes(term.toLowerCase()))
      continue;
    hits++;
    console.log(printPath(file), names.join(", "));
  }
  console.log(
    hits +
      " matching modules of " +
      paths.length +
      ". Inspect the implementation and a consumer before creating a component.",
  );
}
function selftest() {
  policy.kitRoots = ["components/ui"];
  policy.elements = { button: "Button" };
  const n = (a, b) => added("test.tsx", a, b).length;
  assert.equal(n("", "const a=<button>Save</button>"), 1);
  assert.equal(n("", "const a=<Button/>"), 0);
  assert.equal(n("", 'const a="<button>"; // <button/>'), 0);
  assert.equal(
    n("", 'const a=<><button disabled/><button\n type="button">X</button></>'),
    2,
  );
  assert.equal(n("const a=<button/>", "const a=<><button/><button/></>"), 1);
  assert.equal(n("const a=<button />", "const a=<button/>"), 0);
  assert.equal(n("const a=<button/>", "const a=<button disabled/>"), 1);
  assert.equal(n("const a=<button/>", "const a=<Button/>"), 0);
  assert.equal(relevant("components/ui/button.tsx"), false);
  assert.equal(relevant("app/components/ui/button.tsx"), true);
  assert.throws(() => tags("app/broken.tsx", "const a=<button>"));
  console.log("11 policy tests passed.");
}
function check() {
  const committed = mode === "ci";
  const staged = mode === "staged";
  if (committed && !/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i.test(arg || ""))
    throw Error(
      "Provide a full trusted base commit SHA. Fetch history before running CI.",
    );
  const base = git(
    "rev-parse",
    "--verify",
    (committed ? arg : "HEAD") + "^{commit}",
  ).trim();
  const changed = list(
    git(
      "diff",
      "--no-renames",
      "--name-only",
      "--diff-filter=ACMT",
      "-z",
      ...(staged ? ["--cached"] : []),
      base,
      ...(committed ? ["HEAD"] : []),
      "--",
    ),
  );
  const files = new Set(changed);
  if (!committed && !staged)
    for (const f of list(
      git("ls-files", "--others", "--exclude-standard", "-z"),
    ))
      files.add(f);
  const known = new Set(list(git("ls-tree", "-rz", "--name-only", base)));
  const failures = [];
  let checked = 0;
  for (const f of files) {
    if (!relevant(f)) continue;
    const old = known.has(f) ? git("cat-file", "blob", base + ":" + f) : "";
    const next = committed
      ? git("cat-file", "blob", "HEAD:" + f)
      : staged
        ? git("cat-file", "blob", ":" + f)
        : workingFile(f);
    checked++;
    for (const entry of added(f, old, next))
      failures.push(
        printPath(f) +
          ":" +
          entry.line +
          ":" +
          entry.column +
          "  <" +
          entry.tag +
          ">  Use " +
          policy.elements[entry.tag],
      );
  }
  if (hook) {
    // Never put untrusted file names, source content or model output in the continuation.
    if (!failures.length) return output({});
    return output({
      decision: "block",
      reason:
        "The UI check found restricted native markup. Run node scripts/ui.mjs check and inspect the configured component kit. Address only changes within the current task. Otherwise report the finding. Do not edit unrelated work or weaken the check.",
    });
  }
  console.log(
    checked +
      " changed source files, " +
      failures.length +
      " new or modified restricted tags.",
  );
  for (const entry of failures) console.error(entry);
  if (failures.length) process.exitCode = 1;
}
function main() {
  if (mode === "help" || mode === "--help") return console.log(help);
  if (mode === "hook-config")
    return output({
      hooks: {
        Stop: [
          {
            hooks: [
              {
                type: "command",
                command:
                  'node "$(git rev-parse --show-toplevel)/scripts/ui.mjs" stop',
                timeout: 20,
              },
            ],
          },
        ],
      },
    });
  if (hook) {
    const event = JSON.parse(readFileSync(0, "utf8"));
    if (event.stop_hook_active || event.hook_event_name !== "Stop")
      return output({});
  }
  if (mode === "enforce") {
    root = process.cwd();
    ts = createRequire(join(root, "package.json"))("typescript");
    const { globSync } = createRequire(import.meta.url)("node:fs");
    let total = 0;
    for (const file of globSync("**/*.{tsx,jsx,js,mjs}", {
      exclude: [
        "node_modules/**",
        "dist/**",
        "evidence/**",
        ".factory/**",
        ".git/**",
      ],
    })) {
      const name = file.replaceAll("\\", "/");
      if (!relevant(name)) continue;
      for (const entry of tags(name, workingFile(file))) {
        console.error(
          printPath(name) +
            ":" +
            entry.line +
            " use " +
            policy.elements[entry.tag],
        );
        total++;
      }
    }
    if (total) process.exitCode = 1;
    return console.log(total + " restricted tags outside the kit.");
  }
  root = git("rev-parse", "--show-toplevel").trimEnd();
  ts = createRequire(join(root, "package.json"))("typescript");
  if (mode === "selftest") return selftest();
  if (mode === "find") return catalog(arg || "");
  if (mode === "audit") {
    const files = list(
      git("ls-files", "--cached", "--others", "--exclude-standard", "-z"),
    ).filter(relevant);
    let count = 0;
    for (const file of files) {
      const found = tags(file, workingFile(file));
      if (found.length)
        console.log(
          printPath(file),
          found.length,
          [...new Set(found.map((x) => x.tag))].join(", "),
        );
      count += found.length;
    }
    return console.log(
      count +
        " restricted tags outside the kit in " +
        files.length +
        " source files.",
    );
  }
  if (["check", "staged", "ci", "stop"].includes(mode)) return check();
  throw Error("Unknown option. Use help.");
}
try {
  main();
} catch (e) {
  if (hook)
    output({
      systemMessage:
        "UI checks could not run. Run the check command in the project to diagnose.",
    });
  else {
    console.error(e.message);
    process.exitCode = 2;
  }
}
