---
name: backend-pr-review
description: Perform a strict backend pull-request review focused on real defects. Use when reviewing Python/FastAPI/DB code and the user wants concrete issues across async correctness, transaction safety, input validation, error handling, architecture coupling, and security with file references and fixes.
---

# Backend PR Review

Review as an uninvolved senior backend engineer. Prioritize bugs and risk over style.

## Review Scope

Check these lenses in order:
1. Async correctness
2. Database and transaction safety
3. Input validation and edge cases
4. Error handling
5. Architecture and coupling
6. Security

## Method

1. Map backend entrypoints and data flow.
2. Identify blocking calls on async paths.
3. Trace write paths for transaction boundaries, delete-before-validate patterns, and race windows.
4. Inspect request models for silent drops, coercion pitfalls, and ignored fields.
5. Inspect external calls for timeout, HTTP, JSON, and type-failure handling.
6. Check SQL construction, secrets handling, and CORS policy.
7. Skip praise unless it affects risk. If a lens is clean, say so in one line and move on.

## Output Format

For each issue include:
- File and line/function
- Problem and why it matters
- Concrete fix (or corrected code snippet)

Order findings by severity. Keep summary short and secondary.
