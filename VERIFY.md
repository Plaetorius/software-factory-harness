# Feature map

Use synthetic data only. Run `pnpm dev` and open [the local library](http://127.0.0.1:4173). The health check is a page headed **Tool library** with three sample cards in a fresh checkout. For automation, build once with `pnpm build`. The browser commands launch their own servers.

| Feature | Reach it | Expected evidence |
| --- | --- | --- |
| Calculator fixture | Run the demo ticket in the README | The initial zero-count assertion fails. A fixed-price attempt fails at 3 × 7. The second attempt returns 21. |
| Filtering | Open Low stock and enter 2 in Value 1 | IDs I-04, I-01 remain in order. Export is blocked because I-03 is missing. |
| Owner acceptance | Update the brief and name, then uncheck I-03 | Export enables. The JSON contains the rule and two expected IDs. |
| CSV isolation | Upload a file with headers ID, Item, Location, Units | Local results replace sample results. Export is disabled until returning to the sample. The preview server serves only three static files and a favicon response. |
| Catalog change | Run the critical-stock intake example | A single tools/critical-stock.json patch. Apply in a disposable clone, build, open Critical stock and confirm two matches. |
| Failure recovery | Run pnpm challenge | A hidden wide panel breaks a narrow viewport only after clicking. The same trace fails twice and passes after the fixture switches to fluid width. |

## What to capture

Run `pnpm evidence` from a clean checkout with Chrome available. Review evidence/report.json, before and after screenshots, fuzz action logs and a Bombadil trace. For a queue job look under .factory/JOB/attempt-N and .factory/JOB/review. The screenshots compare interactions within one build. For a visual redesign, also run the same journey on the base commit and compare those images.

Check tab order, visible focus, labels, disabled states, mobile scrolling and actual task completion. Ask someone outside the implementation to label unseen examples. Test coverage, randomized exploration and automated accessibility checks are partial evidence. Review taste, wording and the decision itself with the owner.

## Stop conditions

Stop on a mismatch, changed base, inaccessible screen, missing evidence, scope expansion or uncertain permission. Keep a deterministic regression after confirming the cause. Reject stale patches and enqueue against the current commit. Never put live data, credentials, internal URLs or unreviewed screenshots in a public issue.
