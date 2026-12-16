# How the method translates into code

This independent implementation takes inspiration from Lauren Tan's public talks. The five levels below describe where to invest engineering effort. They are not a score for how trustworthy a model is.

| Layer | What the repository does | What remains |
| --- | --- | --- |
| Codebase | Typed requests, declarative filters, shared controls, static preview and a single way to register tools | Choose the right abstraction and remove misleading examples |
| Static analysis | TypeScript, import boundaries, JSX policy, scoped patch budget | Review changes to enforcement itself |
| Verification | Independent examples, finite threshold cases, clean-clone verification, real user journeys, seeded accessibility checks and Bombadil | Add domain properties and held-out cases. Finite enumeration is not a formal proof. |
| Prose | A short AGENTS.md, three focused skills and four task playbooks | Explain tradeoffs and ambiguous product decisions |
| Human review | A named owner, review against a patch digest, explicit rollback | Decide whether the behavior is desirable and authorize release separately |

The inner loop tries a change and checks it against the same contract until it passes or hits a limit. The outer loop looks at repeated failures, chooses one cause and changes the environment. Run `pnpm factory trends` and read the logs behind the counts. A failed reproduction command can be the expected baseline. Avoid optimizing for a raw pass rate.

## How to use pstack

[Upstream pstack](https://github.com/cursor/plugins/tree/main/pstack) supplies engineering playbooks for an interactive coding agent. This project supplies local commands and evidence those playbooks can use. No upstream plugin is installed or vendored. The four local task types are a small, independently written set. Use upstream for its full playbook library, model routing and platform-specific integrations.

In Cursor, follow the upstream install guide, run `/setup-pstack`, then select `/poteto-mode`. In Claude Code the plugin commands have a `/pstack:` prefix. Use the upstream verification skill generator with [the feature map](../VERIFY.md) when adapting another app. Review any generated instructions before enabling them.

Example interactive request

> /poteto-mode Investigate whether clearing a numeric threshold could allow an invalid export. Predict the result, reproduce it in the browser and report the exact steps. If it is broken, propose a regression before editing. Use the existing kit. Run pnpm evidence and stop at a reviewable patch.

## Source trail

- [All Code Is Slop (Except Mine), 02:07](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=127s) and [the conference transcript and slides](https://ai.engineer/talks/O_zcc6Xl12g-all-code-is-slop-except-mine) cover the inverted pyramid, architecture and verification. [Original slide](https://assets.ai.engineer/sites/aiecode2025/sha256/c094802d6073e6ab31aad6a7406c807a88afd34efea9b445be9196cc365761dc.webp).
- [Software factories, 25:55](https://www.youtube.com/watch?v=7_kbBlaCQ9k&t=1555s) discusses verifying a task before automating its trigger. [32:24](https://www.youtube.com/watch?v=7_kbBlaCQ9k&t=1944s) covers property-based browser testing.
- [Live interview, 15:12](https://www.youtube.com/watch?v=MN9dGgmLyso&t=912s) covers small skills driving tools. [32:55](https://www.youtube.com/watch?v=MN9dGgmLyso&t=1975s) covers feedback loops.
- [Bombadil](https://github.com/antithesishq/bombadil) and [the browser testing manual](https://antithesishq.github.io/bombadil/) describe property testing and trace replay.
