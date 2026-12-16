---
name: verify-change
description: Independently challenge a patch, inspect browser artifacts and prepare an evidence-based review.
---

Read the ticket and feature map before reading the builder's reasoning. Predict one boundary outcome independently. Check the proposed patch for changes to gates, dependencies, shared primitives and capabilities.

Run the feature's actual journey from VERIFY.md. Compare the before and after states with your prediction and the owner's labels. Replay supplied failures, then try another seed. Check that the intended screen was reached. Record inaccessible or untested paths.

Report the base revision, patch digest, commands, evidence paths, a counterexample if any, and remaining judgments. Leave the review command to the human decision maker. A screenshot alone cannot establish a business rule.
