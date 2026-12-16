# Software Factory

A local harness for coding agents. Give a worker a scoped ticket, reproduce the problem, verify its patch in a fresh clone and send failed checks back for repair. Hand a human the exact patch and evidence. A built-in browser fuzzer checks behavior, accessibility and layout.

Inspired by [Lauren Tan's engineering talks](docs/method.md). Independent project. Works with an existing repository or the included tool builder. No provider account is needed to try the entire loop with a deterministic worker.

## See a failed fix get repaired

Use a Git checkout, Node.js 24.12 or later, Git and pnpm 11.25.0 on macOS or Linux. A source ZIP needs an initial Git commit before queue commands can read a base revision.

```sh
pnpm install --frozen-lockfile
job=$(node scripts/factory.mjs add tasks/demo.json)
pnpm factory run "$job" demo
pnpm factory show "$job"
cat ".factory/$job/change.patch"
```

The fixture reproduces a stale subtotal. Attempt one fixes zero items but assumes every item costs 12. A second test catches the wrong price. The worker learns from that failure, and the next patch passes. The job stops at **ready**. The target checkout stays unchanged.

| Layer | Implementation |
| --- | --- |
| Codebase | [Feature and scope policy](factory.json), [typed rule engine](core/engine.ts), shared controls and a declarative tool format |
| Static analysis | TypeScript, dependency boundaries and a JSX reuse checker |
| Verification | Clean-clone checks, owner examples, browser journeys, seeded fuzzing, axe and Bombadil |
| Prose | [AGENTS.md](AGENTS.md), [focused skills](.agents/skills), [feature map](VERIFY.md) and four [playbooks](harness/contracts.mjs) |
| Human review | SHA-256 of the patch, fresh rerun, local review record and explicit rollback |

## Use it with your code

[Configure another repository](docs/operating.md) with `FACTORY_PROJECT` and `pnpm factory init`. The target controls the paths, verification commands, model CLI and budgets. No app migration required.

To try a real coding worker here, first review the [sample task](tasks/builder.json) and [adapter commands](factory.json). Install and authenticate the selected CLI separately. Use a disposable environment without production credentials. A clone does not sandbox a process.

```sh
job=$(node scripts/factory.mjs add tasks/builder.json)
pnpm factory run "$job" codex
pnpm factory list
pnpm factory trends
```

Use `claude` in place of `codex` for the other sample adapter. For interactive Cursor or Claude Code work, use the [pstack handoff](docs/method.md). No model or plugin runs during installation. For release control, require independent review on the actual pull request. No automated merge or deployment is included.

## Verify and fuzz a web app

Install Chrome for browser checks. Playwright also accepts an absolute Chromium path in CHROME_BIN. Bombadil discovers Chrome or Chromium separately on PATH. The bundled Bombadil version targets Linux x64, Linux arm64 and macOS arm64.

```sh
pnpm verify
pnpm evidence
```

| Command | Observable result |
| --- | --- |
| `pnpm verify` | Static checks, engine and runner tests, Git integration and browser bundle |
| `pnpm journey` | Two real browser journeys with screenshots and assertions on exported data |
| `pnpm fuzz` | Seeded inputs, keyboard and click sequences at 320, 768 and 1440 pixels, with periodic axe checks |
| `pnpm challenge` | Detect a mobile layout defect, reproduce it and replay against the fix |
| `pnpm explore` | Bombadil explores for ten seconds and checks preview counts, unique IDs and export eligibility |
| `pnpm evidence` | Run all five steps, hash source before and after, write evidence/report.json and retain browser traces |

The individual browser commands use the most recent build. Use disposable local previews with synthetic data, external connections and consequential actions disabled. Random clicks can activate any available control. To exercise another local application, run these commands in this checkout while that application is running.

```sh
PREVIEW_URL=http://127.0.0.1:3000 SEED=42 STEPS=60 pnpm fuzz
PREVIEW_URL=http://127.0.0.1:3000 REPLAY=evidence/fuzz-320.json pnpm fuzz
PREVIEW_URL=http://127.0.0.1:3000 pnpm explore
```

For another app, Bombadil uses its default properties unless you pass `SPEC=path/to/properties.ts`. Reproduce a trace with `TRACE=traces/FILE.bin pnpm explore` using the same preview and specification. A changed DOM can cause divergence. For a recorded failure, see [the cart replay](docs/ui.md). Action logs, screenshots and traces can contain input or page content. Keep them private.

## Let a non-engineer design a tool

Run `pnpm dev` and open [the tool library](http://127.0.0.1:4173). Pick a sample, describe the decision, choose filters and label which sample rows should appear. Export stays blocked until the labels match the preview. CSV inputs must match the active schema and remain in the browser. Exported JSON contains the owner, brief, filters and sample IDs. Review those fields before sharing.

An operator can use the exported file in place of the example below.

```sh
job=$(node scripts/factory.mjs intake tasks/critical-stock.json)
pnpm factory run "$job"
pnpm factory show "$job"
```

The deterministic builder proposes a single JSON file. The harness runs the full app checks including the new card. After review and integration, the next build includes it in the catalog. The reference app is local and read-only with respect to external systems. Changes requiring code, new data sources or permissions go through engineering review.

## Make checks routine

- Run `pnpm ui find button` before adding a control. Reuse the kit, compose existing parts, extend a general capability, or keep a one-off composition local. [Policy details](docs/ui.md).
- Review [.githooks/pre-commit](.githooks/pre-commit) before enabling it via `git config --local core.hooksPath .githooks`. If you already have hooks, combine them manually. JSX uses the staged files. The wider static check reads the working tree.
- Optionally merge [.codex/hooks.example.json](.codex/hooks.example.json) into .codex/hooks.json. The Stop hook requests at most one follow-up for failed static checks.
- [GitHub Actions](.github/workflows/verify.yml) runs verification on pull requests and pushes to main. A weekly run varies the seed. Require checks and owner review through repository settings. Local hooks can be bypassed.

[Operating guide](docs/operating.md) · [Verification map](VERIFY.md) · [Inspiration and sources](docs/method.md) · [MIT license](LICENSE)
