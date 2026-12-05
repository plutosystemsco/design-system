# Project guidance for agents

## What this is

The Kuiper Design System, Pluto Systems' design system, and a public product any team may adopt: tokens, styles and Svelte components, delivered as a shadcn-svelte registry that apps copy source from. Its code names say Kuiper since 0.13.0's rename (`020`): the `kuiper` registry, `kuiper-theme`, the `kuiper:` context keys, `tokens/kuiper.tokens.json`. The old `pluto` names keep working as aliases until 0.14.0, which removes them; the company, Pluto Systems, and its brand keep their name.

Read `context/constitution.md` first. It governs this file. Then read `context/README.md`, `context/handoff.md` and `context/roadmap.md`.

## Rules that bind all work

- **Research → spec → review → tests → code → review.** No code without a specification, and no specification without its research.
- **A change that moves pixels passes a visual review** (the owner, 2026-11-17). It attaches before-and-after screenshots of the page set and the pages it touches: 1440 and 390 wide, light and dark. An agent who neither wrote the specification nor built the change reads them against the visual bar (`context/visual-bar.md`, once written), and logs findings as blocker, major, minor or polish in `reviews/`. An identity change (faces, weights, palette, grid, art style, the signature device) also needs the owner's written yes in its landing notes. The gates are in [the visual-identity synthesis](context/research/2026-11-17-visual-identity-synthesis.md) §3.
- **A small change** (a fix with no interface change, no new token or dependency, in one item or one page) is a one-page specification of kind _small change_: the defect, the fix, the check. It needs no research memo and no spec review. Its check is seen failing first, and its built change is reviewed by someone who did not write it (constitution §5).
- **Checkpoint rulings and the owner's answers go in the specification's Landing notes.** A ruling that changes a rule goes into the constitution, this file or `context/roadmap.md`.
- **Up to five agents run at once** (the owner, 2026-11-15). Each build runs in its own git worktree, and the worktree is removed (with its branch, once merged) when the agent is done. At most one build runs per lane (`context/roadmap.md` §2, "Lanes"), and ledger files land one build at a time. Research, spec writing and review fill the other places.
- **Re-run the benchmark scorecard after each specification lands** (`context/research/benchmark-scorecard.md`). The change review cites its movement, and the roadmap is re-ranked from it.
- **Source, not a package.** An app owns what it installs.
- **Tokens are the one source** of every colour and size. Under forced colours, an item may name `028`'s six system colours, which are the user's palette (constitution §4.3).
- **bun** for JavaScript; every dependency pinned by `bun.lock`.
- **Prior art is studied, never copied.**
- **Commit or push only when asked.** The standing ask (the owner, 2026-12-04): push the release branch after each reviewed landing, so the `matrix` run is its evidence. Agents may also dispatch probe runs and re-run failed jobs on the release branch; the mutation dispatch and anything that makes a release stay the owner's (`roadmap.md` §6 Q9). Agents may cancel a push run once a newer one exists (Q11). Screen-reader questions are the design lead's to decide, not the owner's; agents may dispatch probe and recording-comparison runs for them (Q12). Never push a tag.
- **All project knowledge lives in this repository**, under `context/`. Never save a memory outside it.
- **Anything waiting on the owner is asked as a question** with concrete options, the recommended one first, and recorded, once answered, in the specification or roadmap entry it shapes.

## Explaining things

Short sentences. One idea each. Define a term of art the first time it appears.
