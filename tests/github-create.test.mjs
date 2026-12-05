import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test, { after } from 'node:test';

// Every temporary directory lives under one root that is removed after the file's tests.
const scratch = await mkdtemp(path.join(tmpdir(), 'lvbt-github-create-tests-'));
after(() => rm(scratch, { recursive: true, force: true }));

const repositoryRoot = path.resolve(import.meta.dirname, '..');
const helper = path.join(
  repositoryRoot,
  'packages/cli/plugins/lvbt-contributions/scripts/github-create.mjs',
);

async function bodyFile(body) {
  const directory = await mkdtemp(path.join(scratch, 'github-create-'));
  const file = path.join(directory, 'body.md');
  await writeFile(file, body);
  return file;
}

function run(args, env = {}) {
  return spawnSync(process.execPath, [helper, ...args], {
    cwd: repositoryRoot,
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
}

async function fakeGh(source) {
  const directory = await mkdtemp(path.join(scratch, 'fake-gh-'));
  await writeFile(path.join(directory, 'gh'), `#!/usr/bin/env node\n${source}`, {
    mode: 0o755,
  });
  return directory;
}

test('a complete bug report renders without hidden metadata', async () => {
  const file = await bodyFile(`# Steps to reproduce

Open the editor and import the same feed twice.

# Expected behavior

The existing import should be replaced.

# Actual behavior

Both imports remain visible.

# Additional context

This reproduces in Firefox and Chrome.
`);
  const result = run([
    'issue',
    '--type',
    'bug',
    '--title',
    'Importing a feed twice duplicates every route',
    '--body-file',
    file,
    '--dry-run',
    '--json',
  ]);

  assert.equal(result.status, 0, result.stderr);
  const output = JSON.parse(result.stdout);
  assert.equal(output.valid, true);
  assert.equal(output.label, 'bug');
  assert.doesNotMatch(output.body, /transitmapper:|<!--/);
});

test('an untouched issue prompt is rejected', async () => {
  const file = await bodyFile(`# Problem

[Describe the problem]

# Proposed change

Add a useful improvement.

# Additional context
`);
  const result = run([
    'issue',
    '--type',
    'feature',
    '--title',
    'Make imported route colors easier to distinguish',
    '--body-file',
    file,
    '--dry-run',
  ]);

  assert.equal(result.status, 1);
  assert.match(result.stderr, /placeholder/i);
});

test('a readable pull request body passes the conventional title rule', async () => {
  const file = await bodyFile(`# TL;DR

People opening an LVBT pull request receive one readable contribution shape.

# Overview of Changes

The shared template keeps the summary, rationale, and unfinished product work
visible without asking reviewers to infer the change from a file list.

# Follow-ups

- [ ] Publish the revised organization contribution template
`);
  const result = run([
    'pr',
    '--title',
    'chore: standardize contribution tooling',
    '--body-file',
    file,
    '--dry-run',
    '--json',
  ]);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).valid, true);
});

test('a pull request title accepts the developer-experience scope', async () => {
  const file = await bodyFile(`# TL;DR

People can rely on one contribution policy across repositories.

# Overview of Changes

The repository-wide policy has one named owner.

# Follow-ups

- [ ] Publish the shared policy
`);
  const result = run([
    'pr',
    '--title',
    'chore(dx): standardize contribution tooling',
    '--body-file',
    file,
    '--dry-run',
  ]);

  assert.equal(result.status, 0, result.stderr);
});

test('a pull request title rejects an invented scope', async () => {
  const file = await bodyFile(`# TL;DR

People can rely on one contribution policy across repositories.

# Overview of Changes

The repository-wide policy has one named owner.

# Follow-ups

- [ ] Publish the shared policy
`);
  const result = run([
    'pr',
    '--title',
    'chore(contributing): standardize contribution tooling',
    '--body-file',
    file,
    '--dry-run',
  ]);

  assert.equal(result.status, 1);
  assert.match(result.stderr, /scope.*contributing.*allowed/i);
});

test('a non-conventional pull request title is rejected', async () => {
  const file = await bodyFile(`# TL;DR

Restore the workflow.

# Overview of Changes

The repository now follows the shared standard.

# Follow-ups
`);
  const result = run(['pr', '--title', 'Standardize everything', '--body-file', file, '--dry-run']);

  assert.equal(result.status, 1);
  assert.match(result.stderr, /conventional/i);
});

test('a GitHub failure is reported as a runtime failure', async () => {
  const file = await bodyFile(`# Problem

Imported stop names are difficult to scan.

# Proposed change

Group stops by route in the import preview.

# Additional context
`);
  const bin = await fakeGh("process.stderr.write('GitHub is unavailable\\n'); process.exit(1);\n");
  const result = run(
    [
      'issue',
      '--type',
      'feature',
      '--title',
      'Group imported stops by route in the preview',
      '--body-file',
      file,
    ],
    { PATH: `${bin}:${process.env.PATH}` },
  );

  assert.equal(result.status, 2);
  assert.match(result.stderr, /GitHub is unavailable/);
});

test('a stored metadata mismatch is reported without deleting the issue', async () => {
  const body = `# Steps to reproduce

Import the same feed twice.

# Expected behavior

The existing import is replaced.

# Actual behavior

Both imports remain.

# Additional context
`;
  const file = await bodyFile(body);
  const directory = await mkdtemp(path.join(scratch, 'gh-log-'));
  const log = path.join(directory, 'calls.log');
  const bin = await fakeGh(`
const fs = require('node:fs');
fs.appendFileSync(process.env.FAKE_GH_LOG, process.argv.slice(2).join(' ') + '\\n');
if (process.argv[2] === 'issue' && process.argv[3] === 'create') {
  console.log('https://github.com/LasVegasForTransit/example/issues/1');
} else {
  console.log(JSON.stringify({ number: 1, title: 'Changed title', body: '', url: 'https://github.com/LasVegasForTransit/example/issues/1' }));
}
`);
  const result = run(
    [
      'issue',
      '--type',
      'bug',
      '--title',
      'Importing the same feed twice duplicates every route',
      '--body-file',
      file,
    ],
    { PATH: `${bin}:${process.env.PATH}`, FAKE_GH_LOG: log },
  );

  assert.equal(result.status, 2);
  assert.match(result.stderr, /differs from the verified preview/);
  assert.doesNotMatch(await readFile(log, 'utf8'), /delete|close/);
});

test('audit-owned bug creation previews visible ownership labels', async () => {
  const file = await bodyFile(
    `# Steps to reproduce\n\nRun pnpm audit:links.\n\n# Expected behavior\n\nEvery link resolves.\n\n# Actual behavior\n\nThe public join link returns HTTP 404.\n\n# Additional context\n\nVerified run: 100 (attempt 1).\n`,
  );
  const result = run([
    'issue',
    '--type',
    'bug',
    '--title',
    'Links audit fails in production',
    '--body-file',
    file,
    '--audit-check',
    'links',
    '--audit-target',
    'production',
    '--dry-run',
    '--json',
  ]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).labels, [
    'bug',
    'audit-owned',
    'audit:links',
    'target:production',
  ]);
});

test('invalid automation labels cannot create arbitrary issue classifications', async () => {
  const file = await bodyFile(
    `# Steps to reproduce\n\nRun the check.\n\n# Expected behavior\n\nThe check passes.\n\n# Actual behavior\n\nThe check fails.\n`,
  );
  const result = run([
    'issue',
    '--type',
    'bug',
    '--title',
    'Audit fails',
    '--body-file',
    file,
    '--audit-check',
    'arbitrary',
    '--audit-target',
    'production',
    '--dry-run',
  ]);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /audit check/i);
});

const replacementBody = `# TL;DR

Returning staff land on the page they asked for.

# Overview of Changes

Replaces #192 and supersedes #193, which went stale on branches this session cannot push.

# Follow-ups
`;

test('a replacement pull request previews the pull requests it closes', async () => {
  const file = await bodyFile(replacementBody);
  const result = run([
    'pr',
    '--title',
    'fix: return staff to their page',
    '--body-file',
    file,
    '--dry-run',
    '--json',
  ]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).replaces, [192, 193]);
});

test('creating a replacement closes each open original with a link', async () => {
  const file = await bodyFile(replacementBody);
  const directory = await mkdtemp(path.join(scratch, 'gh-log-'));
  const log = path.join(directory, 'calls.log');
  const body = JSON.stringify(replacementBody);
  const bin = await fakeGh(`
const fs = require('node:fs');
const args = process.argv.slice(2);
fs.appendFileSync(process.env.FAKE_GH_LOG, args.join(' ') + '\\n');
const url = 'https://github.com/LasVegasForTransit/example/pull/230';
if (args[1] === 'create') console.log(url);
else if (args[1] === 'view' && args[2] === url)
  console.log(JSON.stringify({ number: 230, title: 'fix: return staff to their page', body: ${body}, url }));
else if (args[1] === 'view') console.log(args[2] === '192' ? 'OPEN' : 'CLOSED');
`);
  const git = await mkdtemp(path.join(scratch, 'fake-git-'));
  await writeFile(
    path.join(git, 'git'),
    `#!/usr/bin/env node\nconst a = process.argv.slice(2).join(' ');\nconsole.log(a === 'branch --show-current' ? 'claude/replacement' : a.startsWith('rev-list') ? '0' : 'abc');\n`,
    { mode: 0o755 },
  );
  const result = run(['pr', '--title', 'fix: return staff to their page', '--body-file', file], {
    PATH: `${bin}:${git}:${process.env.PATH}`,
    FAKE_GH_LOG: log,
  });
  assert.equal(result.status, 0, result.stderr);
  const calls = await readFile(log, 'utf8');
  assert.match(calls, /^pr close 192 --comment Replaced by #230\.$/m);
  assert.doesNotMatch(calls, /pr close 193/);
});
