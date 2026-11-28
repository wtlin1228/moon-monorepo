# moon-monorepo

A pnpm workspace orchestrated by [moon](https://moonrepo.dev) (v2).

```
packages
├── apps
│   ├── kirby     → movement, weapon
│   ├── pikmin    → movement, weapon
│   └── zelda     → movement, weapon, princess
└── libs
    ├── weapon
    ├── movement
    ├── monster   → movement, weapon
    └── princess  → movement
```

## Getting started

Requires Node 22+ and pnpm.

```sh
pnpm install
pnpm moon run :build        # build everything, dependencies first
pnpm moon run zelda:start   # build zelda and its libs, then run it
pnpm moon run kirby:build   # build one project and what it depends on
pnpm moon projects          # list projects
pnpm moon project-graph     # serve an interactive dependency graph
```

## How it fits together

- `pnpm-workspace.yaml` and `.moon/workspace.yml` both point at
  `packages/apps/*` and `packages/libs/*`.
- Dependencies between projects are declared once, in each `package.json`,
  as `"@repo/<name>": "workspace:*"`. moon reads those to build its project
  graph, so there is no `dependsOn` to keep in sync.
- Each project's `moon.yml` only sets its `layer` (`application` or
  `library`). moon rejects a library that depends on an application.
- Tasks are shared rather than repeated per project:
  - `.moon/tasks/all.yml` defines `build` (`tsc`) for every project.
  - `.moon/tasks/apps.yml` defines `start` for applications only.
- Libraries are consumed through their built `dist/` output, which is why
  `build` depends on `^:build` (the same task in every dependency).

## Adding a dependency

Add the `workspace:*` entry to the consuming project's `package.json`, then
run `pnpm install`.
