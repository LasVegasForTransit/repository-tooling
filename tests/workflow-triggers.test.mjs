import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

const root = path.resolve(import.meta.dirname, '..');

async function workflow(directory = '.', name = 'ci.yml') {
  return readFile(path.join(root, directory, '.github/workflows', name), 'utf8');
}

/** CI runs on pull requests; the merge queue reaches it only through merge-queue.yml. */
function assertCi(source) {
  assert.match(source, /^ {2}pull_request:$/m);
  assert.match(source, /^ {2}workflow_call:$/m);
  assert.doesNotMatch(source, /^ {2}merge_group:$/m);
  assert.match(
    source,
    /^ {2}cancel-in-progress: \$\{\{ github\.event_name != 'merge_group' \}\}$/m,
  );
  assert.doesNotMatch(source, /^ {2}push:$/m);
}

/** The queue's Validate reuses a pull request's result only for the exact tree it validated. */
function assertMergeQueue(source) {
  assert.match(source, /^on:\n {2}merge_group:\n\n/m);
  assert.match(source, /^ {4}name: Validate$/m);
  assert.match(source, /uses: \.\/\.github\/workflows\/ci\.yml/);
  assert.match(source, /"\$group_tree" != "\$pr_tree"/);
  assert.match(source, /check_name=Validate/);
  assert.match(source, /\.app\.slug == "github-actions" and \.conclusion == "success"/);
  assert.match(
    source,
    /if: \$\{\{ !cancelled\(\) && needs\.tested\.outputs\.tested != 'true' \}\}/,
  );
  assert.match(source, /cancel-in-progress: false/);
}

test('source repository validates each pull request once and reuses its tree in the queue', async () => {
  assertCi(await workflow());
  assertMergeQueue(await workflow('.', 'merge-queue.yml'));
});

for (const name of ['basic', 'with-astro', 'with-vite-react']) {
  test(`${name}: validates each pull request once and reuses its tree in the queue`, async () => {
    const directory = path.join('examples', name);
    const template = await workflow(directory);
    assertCi(template);
    assert.match(template, /^ {2}workflow_dispatch:$/m);
    const queue = await workflow(directory, 'merge-queue.yml');
    assertMergeQueue(queue);
    assert.equal(queue, await workflow('.', 'merge-queue.yml'), `${name} matches the source queue`);
  });
}
