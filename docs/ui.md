# UI Verification Harness

Keep new JSX controls consistent with your design system and use property-based browser tests to catch broken behavior. Each check works independently.

| Check                                                | Example finding                                      | When to run                                 |
| ---------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------- |
| JSX policy                                           | A new native `<button>` bypasses the shared `Button` | During edits, before commits, and in CI     |
| [Bombadil](https://github.com/antithesishq/bombadil) | A cart with zero items still shows $24               | In a disposable preview or a scheduled test |

## Quick start

Use Node.js 24, pnpm 11.25.0 and Git. The browser demo also needs Chrome or Chromium. The bundled Bombadil 0.8.1 launcher supports Linux x64, Linux arm64 and macOS arm64.

```sh
pnpm install --frozen-lockfile
pnpm verify
pnpm demo
```

Verification type-checks the browser specification and exercises the policy in a temporary Git repository. The demo starts a synthetic cart on `127.0.0.1:43707`, explores it for up to 12 seconds and writes a trace to `traces/`. No account or external service is required.

## Reproduce the bug

The [recorded interaction](../example/stale-subtotal.bin) adds a second $12 notebook, then clears the cart. The defective renderer skips updating the subtotal at zero. The [specification](../example/cart.spec.ts) checks the displayed price independently of the renderer.

Run these commands separately. The first should report a `correctSubtotal` violation and exit with status 2. The second should pass.

```sh
pnpm run demo:bug --replay example/stale-subtotal.bin
pnpm run demo --replay example/stale-subtotal.bin
```

To inspect the recorded interaction, run `pnpm exec bombadil browser inspect example/stale-subtotal.bin`. Replay can diverge if a browser or layout changes. For a fresh trace, run `pnpm run demo:bug` and use the path it prints.

## Adopt the JSX check

Copy [ui.mjs](../scripts/ui.mjs) and [ui-policy.json](../scripts/ui-policy.json) together into your project's `scripts/` folder. Install TypeScript in the repository root. Edit the policy to list repository-relative UI kit directories and the native tags they replace. A minimal example follows.

```json
{
  "kitRoots": ["src/design-system"],
  "elements": { "button": "Button" }
}
```

Avoid broad exemptions. Restrict a native tag only when the replacement supports the required use cases.

| Run at the repository root        | Effect                                                 |
| --------------------------------- | ------------------------------------------------------ |
| `node scripts/ui.mjs find button` | Search tracked kit paths and exported names            |
| `node scripts/ui.mjs audit`       | Count restricted elements outside the kit              |
| `node scripts/ui.mjs check`       | Compare local work, including new files, with HEAD     |
| `node scripts/ui.mjs staged`      | Compare the Git index with HEAD                        |
| `node scripts/ui.mjs ci BASE_SHA` | Compare the committed tree with a full base commit SHA |
| `node scripts/ui.mjs hook-config` | Print optional local Codex Stop hook configuration     |

This repository also provides the shorthand `pnpm ui audit`. It includes shared components in components/ui. The test suite generates JSX fixtures to exercise the checker.

The checker uses the TypeScript parser and compares opening tags per file. Existing tags are allowed up to their previous count. Editing one or moving it across files can trigger a finding. Identical replacements within one file, dynamically created controls and visually duplicated components require other checks. Exit codes are 0 for success, 1 for violations and 2 for setup or syntax errors.

### Hooks and CI

Add the staged command to an existing pre-commit hook and propagate its exit status. For optional local Codex feedback, review the output of `hook-config` before merging it into `.codex/hooks.json`. Review the hook in `/hooks`. Use a dedicated checkout since the hook sees all uncommitted changes.

For merge enforcement, fetch sufficient history and supply the merge base with your trusted target branch to the CI command. Require review for policy and workflow changes. Run your project's own checks separately. The included tests run without a browser.

## Write properties for another app

1. Install the browser runner with `pnpm add -D -E @antithesishq/bombadil@0.8.1`. Copy the example specification and replace the cart fields and assertions.
2. Use stable DOM selectors and define an observable rule. A paginated list, for example, should show a valid selected page after loading.
3. Exercise the relevant screen with a known test journey. Properties that ignore missing screens can pass without reaching the feature.
4. Run on an isolated preview with synthetic data and external actions disabled. For a preview listening on port 3000, use the following command.

```sh
pnpm exec bombadil browser test --headless --time-limit 30s --exit-on-violation http://127.0.0.1:3000 ./ui.spec.ts
```

Keep traces private when they contain screenshots or user input. Save the failing revision and fixture version. Turn confirmed findings into focused regression tests and recheck the fix with the recorded path and fresh exploration.

[Read the Bombadil manual](https://antithesishq.github.io/bombadil/)

## License

[MIT](../LICENSE)
