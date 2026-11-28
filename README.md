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

## Releasing

[Changesets](https://changesets.dev) versions the packages. Nothing goes to
npm: every package is `private`, so a release is a version bump, a changelog
entry, a git tag and a GitHub release.

```
 PR + changeset ──┐
 PR + changeset ──┼─ merge ─▶  "ci: version packages" PR
 PR + changeset ──┘            bumps versions, writes changelogs
                                        │
                                      merge
                                        ▼
                               Package releases           ◀─ repeat as often
                               @repo/weapon@0.1.0            as you like
                               @repo/kirby@0.0.1 ...
                                        │
                         run "Product release" by hand
                                        ▼
                               Product release
                               Release 2026-11-28 04:50
```

| | Package release | Product release |
| --- | --- | --- |
| Tag | `@repo/weapon@0.1.0` | `release-2026-11-28-0450` |
| Cut when | The **ci: version packages** PR is merged | Someone runs the **Product release** workflow |
| Contains | That version's `CHANGELOG.md` entry | Commits since the last product release, by type, then every package version |
| Written from | Changeset files | Commit subjects on `main` |

### Steps

1. **Add a changeset to your PR.** Run `pnpm changeset`, pick the packages you
   changed and `patch`, `minor` or `major` for each, write the changelog line,
   and commit the file it creates. Packages that depend on them get a patch
   bump automatically. A PR that needs no release needs no changeset.
2. **Merge your PR.** [Package release](.github/workflows/package-release.yml)
   opens the **ci: version packages** PR, or updates it if it is already open.
   It collects every changeset merged since the last package release.
3. **Merge "ci: version packages".** Each bumped package gets a tag and a
   GitHub release.
4. **Run [Product release](.github/workflows/product-release.yml)** from the
   Actions tab, on `main`, when you are ready to ship. Tick **dry-run** to
   preview the notes first. It refuses to run while changesets are still
   waiting in an unmerged version PR.
