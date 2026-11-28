// Creates the dated "product" release (tag `release-YYYY-MM-DD-HHMM`).
//
// It is independent of the per-package `<name>@<version>` releases made by
// changesets/action: run it whenever main is ready to ship, and it covers
// everything since the previous `release-*` tag.
//
//   Changes  - commit subjects since the previous product release, grouped by
//              conventional-commit type. This comes from git, not changesets.
//   Packages - every package whose version changed since the previous product
//              release, at its current version.
//
// Run it from the repo root. Pass --dry-run to print the release instead of
// creating it.
import { execFileSync } from 'node:child_process';
import { globSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const dryRun = process.argv.includes('--dry-run');

function run(cmd, args) {
  return execFileSync(cmd, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
}

function tryRun(cmd, args) {
  try {
    return run(cmd, args);
  } catch {
    return null;
  }
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

// --- Packages ---------------------------------------------------------------

// With no previous product release, every package counts as changed.
function changedPackages(previous) {
  const changed = [];
  for (const file of globSync('packages/*/*/package.json')) {
    const { name, version } = JSON.parse(readFileSync(file, 'utf8'));
    const before = previous && tryRun('git', ['show', `${previous}:${file}`]);
    if (!before || JSON.parse(before).version !== version) {
      changed.push(`${name}@${version}`);
    }
  }
  return changed.sort();
}

// --- Changes ----------------------------------------------------------------

const SECTIONS = [
  ['breaking', '⚠️ Breaking Changes'],
  ['feat', 'Features'],
  ['fix', 'Fix'],
  ['perf', 'Performance'],
  ['refactor', 'Refactor'],
  ['build', 'Build'],
  ['chore', 'Chore'],
];

function prAuthor(prNumber) {
  if (!process.env.GH_TOKEN || !process.env.GITHUB_REPOSITORY) return null;
  return tryRun('gh', [
    'api',
    `repos/${process.env.GITHUB_REPOSITORY}/pulls/${prNumber}`,
    '--jq',
    '.user.login',
  ]);
}

function changes(previous) {
  const range = previous ? `${previous}..HEAD` : 'HEAD';
  const log = run('git', ['log', range, '--no-merges', '--pretty=format:%h %s']);

  const groups = new Map();
  for (const line of log.split('\n').filter(Boolean)) {
    const hash = line.slice(0, line.indexOf(' '));
    const subject = line.slice(line.indexOf(' ') + 1);

    // type(scope)!: message
    const match = subject.match(/^(\w+)(?:\(([^)]*)\))?(!)?:\s*(.*)$/);
    if (!match) continue;
    const [, type, scope, bang, message] = match;
    const section = bang ? 'breaking' : type;
    if (!SECTIONS.some(([key]) => key === section)) continue;

    const pr = message.match(/\(#(\d+)\)\s*$/)?.[1];
    const author = pr ? prAuthor(pr) : null;
    const entry =
      `- ${scope ? `${scope}: ` : ''}${message} (${hash})` +
      (author ? ` by @${author}` : '');

    if (!groups.has(section)) groups.set(section, []);
    groups.get(section).push(entry);
  }

  const sections = SECTIONS.filter(([key]) => groups.has(key)).map(
    ([key, label]) => `### ${label}\n\n${groups.get(key).join('\n')}`,
  );
  return sections.length ? sections.join('\n\n') : '- No changelog entries';
}

// --- Release ----------------------------------------------------------------

// Unreleased changesets mean some commits on main are not yet reflected in a
// package version, so the Changes and Packages sections would disagree.
const pending = globSync('.changeset/*.md').filter(
  (file) => path.basename(file) !== 'README.md',
);
if (pending.length > 0) {
  fail(
    `${pending.length} changeset(s) are waiting to be versioned. ` +
      'Merge the "ci: version packages" pull request first.',
  );
}

const previous = tryRun('git', [
  'describe',
  '--tags',
  '--abbrev=0',
  '--match',
  'release-*',
  'HEAD',
]);
if (previous && run('git', ['rev-list', '--count', `${previous}..HEAD`]) === '0') {
  fail(`Nothing has been merged since ${previous}.`);
}

const packages = changedPackages(previous);
const now = new Date().toISOString(); // UTC, e.g. 2026-11-28T04:55:12.345Z
const date = now.slice(0, 10);
const time = now.slice(11, 16);
const tag = `release-${date}-${time.replace(':', '')}`;
const title = `Release ${date} ${time}`;
const body = `## Changes

${changes(previous)}

## Packages

${packages.map((p) => `- ${p}`).join('\n') || '- No package versions changed'}
`;

if (dryRun) {
  console.log(
    `tag:      ${tag}\ntitle:    ${title}\nprevious: ${previous ?? '(none)'}\n\n${body}`,
  );
  process.exit(0);
}

// `gh release create` also creates the tag, pointing at --target.
const notesFile = path.join(mkdtempSync(path.join(tmpdir(), 'release-')), 'notes.md');
writeFileSync(notesFile, body);
execFileSync(
  'gh',
  [
    'release',
    'create',
    tag,
    '--target',
    run('git', ['rev-parse', 'HEAD']),
    '--title',
    title,
    '--notes-file',
    notesFile,
    // Put the "Latest" badge back on the product release; package releases
    // created since the last one will have taken it.
    '--latest',
  ],
  { stdio: 'inherit' },
);
