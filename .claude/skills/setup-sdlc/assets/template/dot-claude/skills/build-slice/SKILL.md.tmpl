---
name: build-slice
description: Build one slice of an accepted plan, tests first, and prove it works.
argument-hint: "[feature folder] [slice]"
disable-model-invocation: true
---

# Build a slice

Build slice `$1` of `docs/specs/$0`. Current branch: !`git branch --show-current`

## 1. Check the start

Read `spec.md`, `plan.md`, any `design.md`, `docs/sdlc-profile.md`, and the policy skills that apply. Pick up where the last session stopped: the slice statuses in `plan.md`, the recent `git log`, and the slice's issue. The project's checks and tests are the commands in `CLAUDE.md`. **Stop and say so if:**

- the folder or slice is missing from your request
- the spec isn't `Approved`, or the plan isn't accepted
- `plan.md` isn't on the main branch yet (`git cat-file -e origin/main:docs/specs/$0/plan.md` after a fetch): the plan pull request has to be merged first, because merging it creates the issues
- we are on the main branch (create a branch named the way `CLAUDE.md` says)
- the project's checks already fail before you start

## 2. Build

Set the slice's status to `In progress` in `plan.md` and commit that on its own.

1. Write the tests from the slice's acceptance criteria first. Cite the IDs. Run them, and show that each fails for the expected reason.
2. Implement the smallest change that makes them pass. Run the checks as you go and fix what they find.
3. For UI: build, screenshot, compare with the design linked in the slice (Figma frames or `prototype.html`), adjust. Cover every state in the spec. Follow `.claude/skills/write-spec/assets/design-tools.md`. If the design can't be opened, build from the spec and say that the comparison was not made.
4. Commit after each green step.

**Stay honest:**

- Stay inside the slice. Note other problems you find, but don't fix them here.
- Never delete, skip or loosen a test to get to green. If a test is wrong, stop and explain.
- If you depart from the plan, update "Departures from the plan" in `plan.md` in the same commit.
- If the **spec** is wrong, stop. That is the person's decision, through `/change-requirement`.
- After two failed attempts at the same problem, stop, and say what you tried and what you now believe.

## 3. Prove it

1. Run the project's checks and tests, and the slice's own proof command.
2. Use the running app yourself, or ask the `verifier` subagent if the project has one. Tests alone don't show that the feature works.
3. Ask the `spec-reviewer` subagent, or a fresh subagent, to compare the diff with the spec. Give it the changed files. High-risk: also `security-auditor`.
4. Fix what is right, then repeat step 1.

Set the slice's status to `Done` in `plan.md` in the last commit. If this was the last slice, set the spec to `Implemented` and check that every Must criterion has a test that cites its ID.

Finish with a table of criterion, test and result, the real command output, and anything you are unsure about.
Then push and open the pull request the way `CLAUDE.md` says, linking the slice's issue if there is one. Never merge it. The person reviews, and deployment follows the project's pipeline.

## How much freedom to give

Auto mode suits routine slices when `CLAUDE.md` is short and current and the tests run from the commands it lists. On high-risk work, the person should watch more closely.
