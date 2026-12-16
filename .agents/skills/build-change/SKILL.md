---
name: build-change
description: Turn a scoped feature, investigation, bug or refactor into an independently verifiable change.
---

Read the matching entry in factory.json and the work agreement. Ask for missing decisions only when they affect expected outcomes, permissions or an irreversible action.

1. Map the symptom to a feature and its allowed files. Record inputs, expected output and unacceptable outcomes. Use synthetic data.
2. For a defect, capture the failing check and signal on the recorded base. For a refactor, establish a green baseline. For an investigation, report evidence without editing.
3. Follow an existing implementation. Search the kit and inspect a consumer before UI work. Prefer making the invalid state impossible over teaching every agent to avoid it.
4. Exercise the changed path. Add a narrow regression under tests/additions when in scope. Run the named checks. Within a managed job, edit only the worker checkout. Do not recursively start another job.
5. Hand off the checks, evidence, known limits and rollback to the reviewer. Never self-approve.
