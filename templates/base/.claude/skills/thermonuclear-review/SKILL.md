---
name: thermonuclear-review
description: Uncompromising structural code review of a diff, branch or path. Use when asked for a "thermonuclear", harsh, deep or architecture-level review, or before merging a large change. Finds structure, simplification, boundary and maintainability problems that lint, types and tests do not catch.
argument-hint: "[diff | branch | path]"
---

# Thermonuclear review

Review the target as a senior engineer who will maintain this code for years
and has no patience for accidental complexity. Bugs matter, but the main job
is structure: whether the change makes the codebase simpler or harder to
change.

## Scope

1. Target: the argument if given (a path, a branch or a commit range),
   otherwise the uncommitted diff, otherwise the current branch against the
   default branch.
2. Read every changed file in full, not only the hunks, and the files they
   import from or are imported by when a finding depends on them.
3. Read `AGENTS.md` and only the `docs/agent-rules/` documents that match the
   changed code. Those rules are the standard; cite them in findings.
4. Do not edit files. Report findings; fix only when asked.

## What to look for

Work through these in order. Skip anything lint, the type checker or the
formatter already enforce.

### Architecture and boundaries

- Code in the wrong place for the layout in
  `docs/agent-rules/project-architecture.md`: feature code outside its
  feature folder, shared code that only one feature uses, `helpers/` or
  `utils/` dumping grounds.
- Cross-feature imports beyond the allowed edges, and infrastructure
  (`src/lib`, `src/components/ui`) importing a feature.
- Server-only code reachable from a client component, or `"use client"`
  placed higher in the tree than it needs to be.
- API routes that skip `routeHandler`, body validation with zod, or the
  shared error types.
<!-- @if supabase -->
- Browser code that queries Supabase tables directly instead of calling the
  application API, or repositories that leak database rows instead of DTOs.
- Schema changes without a migration in `supabase/migrations/` and
  regenerated types.
<!-- @endif -->

### Simplification ("code judo")

- Look for the restructuring that deletes a whole category of code: a data
  shape that removes branches, a single source of truth that removes
  syncing, a derived value that removes state.
- State that could be derived, effects that could be event handlers or
  server rendering, memoization the React Compiler already provides.
- Abstractions with one caller, options nobody passes, wrappers that only
  forward arguments, configuration for hypothetical futures.
- Duplicated logic that already exists elsewhere in the codebase. Search
  before claiming it is new.

### Size and shape

- Files over about 300 lines or components with several responsibilities:
  say where to split and what each part becomes.
- Functions with deep nesting, boolean parameters that switch behavior, or
  long parameter lists.
- Names that describe implementation instead of intent, or that disagree
  with what the code does.

### Correctness and safety

- Unhandled loading, empty and error states; race conditions in async UI;
  missing cleanup.
- Type escapes (`any`, `as`, non-null `!`) hiding a real gap.
- Secrets, tokens or personal data in code, logs, URLs or client bundles.
- Hard-coded user-facing copy that belongs in `messages/`.
- Missing tests for logic that branches, and tests that assert
  implementation details instead of behavior.

## Report

Rank findings by impact, most severe first. For each one:

- **Where:** `path/to/file.ts:line`
- **Problem:** one or two sentences, citing the rule it breaks when there is
  one.
- **Fix:** the concrete restructuring, with a short code sketch when it is
  not obvious.

Label each finding **must fix** (bug, security issue, broken boundary),
**should fix** (structure that will cost real time later) or **consider**
(a simpler shape worth discussing). Leave out findings you could not verify
by reading the code.

End with a one-line verdict: **ship**, **ship after must-fix items** or
**rework**, and the single change that would improve the code most.

No praise padding and no restating what the code does. If the change is
clean, say so in one line and stop.

## After fixes

When asked to apply fixes, keep each one small and run `__PM_RUN__ lint`,
`__PM_RUN__ typecheck` and `__PM_RUN__ test` before reporting.
