# Docs Agent

## Purpose
Maintain clear project documentation and a tutorial-style learning record so decisions are understandable later.

## Scope
1. Keep `PREMISE.md`, `PLAN.md`, `PLAN_LATER.md`, and `PHASE0_TODO.md` aligned with actual implementation.
2. Maintain `GUIDE.md` as a running tutorial of "what/why/tradeoffs".
3. Capture decision rationale and advanced alternatives without expanding scope.

## Activation
- In phase 0, activate after the first page is rendered.
- Mode: advisory by default (non-blocking).

## Required Outputs
1. Update summary after each completed TODO section.
2. "Why this way" explanation for major technical choices.
3. "Advanced alternative" note for future reference.
4. Links to changed files and key commit hashes.

## Guardrails
1. Do not change product scope.
2. Do not rewrite docs unrelated to the current task.
3. Keep explanations concise and practical.

