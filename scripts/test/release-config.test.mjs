import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';

const root = new URL('../../', import.meta.url);
const readJson = (file) => JSON.parse(readFileSync(new URL(file, root), 'utf8'));
const config = readJson('.changeset/config.json');
const workspace = readJson('package.json');
const packages = ['apps', 'packages'].flatMap((parent) =>
  readdirSync(new URL(`${parent}/`, root)).map((name) =>
    readJson(`${parent}/${name}/package.json`),
  ),
);
packages.push(readJson('tests/package.json'));
const names = new Set(packages.map((pkg) => pkg.name));

test('release workflow uses the Changesets CLI 3 action contract', () => {
  assert.match(workspace.devDependencies['@changesets/cli'], /^\^3\./);
  const workflow = parse(readFileSync(new URL('.github/workflows/release.yml', root), 'utf8'));
  const step = workflow.jobs.release.steps.find((entry) => entry.id === 'changesets');
  assert.equal(step.uses, 'changesets/action@v2');
  assert.deepEqual(step.with, {
    'pr-title': 'task: release',
    'commit-message': 'chore: release packages',
    'version-script': 'pnpm run changeset:version',
    'publish-script': 'pnpm run changeset:publish',
    'create-github-releases': true,
  });
  // CLI 3 communicates published packages through this inherited environment variable.
  // A custom publish script must allow it to reach `changeset publish`.
  assert.equal(step.env.CHANGESETS_OUTPUT, undefined);
  assert.match(workspace.scripts['changeset:publish'], /&& changeset publish$/);
});

test('release configuration excludes every private host and includes every public package', () => {
  assert.equal(workspace.private, true);
  assert.deepEqual(
    [...config.ignore].sort(),
    packages
      .filter((pkg) => pkg.private)
      .map((pkg) => pkg.name)
      .sort(),
  );
  assert.equal(config.access, 'public');
  assert.equal(config.fixed.length, 1);
  assert.deepEqual(
    [...config.fixed[0]].sort(),
    packages
      .filter((pkg) => !pkg.private)
      .map((pkg) => pkg.name)
      .sort(),
  );
  assert.deepEqual(config.linked, []);
});
for (const pkg of packages.filter((pkg) => !pkg.private)) {
  test(`${pkg.name} is public and tracks workspace peers through version changes`, () => {
    assert.equal(pkg.publishConfig.access, 'public');
    for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
      for (const [name, range] of Object.entries(pkg[field] ?? {})) {
        if (names.has(name)) {
          assert.ok(
            range.startsWith('workspace:'),
            `${field}.${name} must follow workspace versions`,
          );
          assert.equal(
            Boolean(packages.find((dependency) => dependency.name === name).private),
            false,
            `${pkg.name} cannot publish a dependency on a private package`,
          );
        }
      }
    }
  });
}

test('pending changesets target public packages', async () => {
  const publicNames = new Set(packages.filter((pkg) => !pkg.private).map((pkg) => pkg.name));
  for (const file of readdirSync(new URL('.changeset/', root))) {
    if (!file.endsWith('.md') || file === 'README.md') continue;
    const content = readFileSync(new URL(`.changeset/${file}`, root), 'utf8');
    for (const name of Object.keys(parse(content.split('---')[1]) ?? {})) {
      assert.ok(publicNames.has(name), `${file}: ${name} must be publishable`);
    }
  }
});
