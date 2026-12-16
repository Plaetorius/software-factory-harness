---
name: improve-harness
description: Find repeated failures in local runs and move a recurring correction into a shared API or executable check.
---

Run pnpm factory trends and inspect the relevant jobs with pnpm factory show. Separate expected reproduction failures from unexpected verification failures. Group by underlying cause, such as a misleading example or missing constraint.

Select one recurring cause. Find the precedent an agent copied. Write a failing fixture and a nearby valid case. Prefer an API change, then a static restriction, then a runtime property. Reserve prose for judgments. Rerun on the old and corrected versions. Record false positives and check time. Submit policy changes separately for review.
