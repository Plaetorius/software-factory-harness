# Run the harness in another project

The CLI stays in this repository. A target needs Git, a trusted base revision and commands that can verify its own behavior. Node 24 and pnpm are required by the harness. Targets can use other stacks.

From this checkout, point at a disposable clone of your project.

```sh
export FACTORY_PROJECT=/absolute/path/to/your/project
pnpm factory init
```

Initialization creates a starter factory.json without overwriting an existing one and appends local output exclusions to the target's .gitignore. Review both. Replace the sample feature map, setup command, checks and editable paths. Commit them in the target. Keep credentials and production access out of the environment. Run these commands from the harness checkout. Task arguments resolve from the current directory.

```sh
pnpm factory add /absolute/path/to/task.json
pnpm factory run JOB_ID codex
pnpm factory show JOB_ID
pnpm factory trends
```

Adapt [the feature example](../tasks/builder.json) to use your configured feature name. The CLI loads the committed policy on the target revision. Each path is either an exact file or a directory prefix ending in a slash. Do not include tests that define acceptance, runner policy, CI, dependency manifests or deployment code in editable paths. Allow a dedicated directory for new regression tests. Choose a setup command that is safe to run in a clean clone, preferably a frozen install. Add a real runtime check to every feature. Set setup to false on features requiring no installation.

## Contract

An adapter is an argument array for a trusted executable available on PATH. The harness sends a playbook, feature map, task and bounded failure output to standard input, then waits for the command to finish. The command edits files in a detached clone, exits zero and leaves HEAD unchanged. An investigation returns its findings in stdout and must leave no patch. No shell interpolates task text. The demonstration worker is a fixture. The Codex and Claude examples require separately installed, configured CLIs and may incur provider charges. Inspect local permission settings before use. Add another CLI by supplying an argument array. Use a wrapper for models that return structured edits rather than editing files directly.

Jobs target committed HEAD. Uncommitted work stays out of the clone. Identical base and task inputs reuse a job until rejection. A lock prevents two workers running the same job. A new check clone is created from the base for each attempt. Only the proposed text patch is applied there. Changes to HEAD, out-of-scope paths, executable or binary additions, empty changes and oversized patches stop the run. A failed check gives the worker another attempt within budget. A nonzero worker exit, budget timeout or setup failure stops for inspection.

Use `pnpm factory pause` to block work and stop active child commands at the next poll. Use `pnpm factory resume` to clear that flag and rerun the same job to continue from its saved checkout with the remaining attempts. An interrupted attempt counts. Review partial changes first. After a hard crash confirm there is no process left before removing that job's running.lock. If the base moved or attempts are exhausted, reject the job with a reason, correct the cause and enqueue again. Logs retain only their final 16,000 characters. The runner caps attempt count, per-command time, changed file count and patch bytes. Set financial limits with your provider.

## Review and rollback

Read the goal, counterexamples, change.patch, per-step logs and browser evidence. Pass the printed SHA-256 of the exact patch to record a human decision.

```sh
pnpm factory review JOB_ID "Peer name" SHA256
pnpm factory reject ANOTHER_JOB_ID "Missing a boundary case"
```

Review reruns the configured gates on a fresh copy and checks the digest and base again. Reviewer names are local attestations. For authenticated approval, require independent review and passing CI on the target branch. No patch is automatically applied. A maintainer can use `git apply --check .factory/JOB_ID/change.patch` followed by `git apply .factory/JOB_ID/change.patch` in a clean branch of the target at the recorded base. Inspect the diff and run CI again. Discard the patch before integration or revert its reviewed commit afterward.

## Trust boundary

A clone separates ordinary edits. It cannot contain malicious code. Adapter commands and verification commands run with local OS permissions and inherit the host environment. Use reviewed code in a disposable machine with restricted network access, synthetic fixtures, no production credentials and isolated provider configuration. Project checks, package installation, agents and browser previews can all run code. Keep .factory, traces and evidence private. Run only one Bombadil job per host on the default preview port. The sample CI uploads synthetic evidence. Remove artifact upload for sensitive projects. Protect the policy, checks and workflows through repository rules.
