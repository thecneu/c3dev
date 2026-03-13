# Vite React TypeScript + SWC Starter

A Bun-first starter with:

- Vite + React + TypeScript + SWC
- React Router
- Tailwind CSS + shadcn/ui
- Vitest + React Testing Library
- OXC linting and formatting (`oxlint`, `oxfmt`)
- Type-aware linting via `oxlint-tsgolint`

## Quick start

```bash
bun install
bun dev
```

## Run Frontend + Backend Together

```bash
bun run start
```

## Scripts

```bash
bun run start
bun dev
bun build
bun preview
bun lint
bun run check:size
bun lint:typecheck
bun lint:fix
bun format
bun format:check
bun run test
bun run test:watch
bun run backend:test
bun run check
bun run backend:sync
bun run backend:dev
bun run backend:lint
bun run backend:format
bun run be:sync
bun run be:run
bun run be:lint
bun run be:format
bun run be:test
```

## Verification

Use these commands for repo verification:

```bash
bun run check:size
bun run test
bun run backend:test
bun run check
```

`bun test` uses Bun's test runner directly and is not the correct command for this repo's Vitest setup.
`bun run check:size` enforces the repo's production frontend file-size guardrails while ignoring tests and design sandbox files.
