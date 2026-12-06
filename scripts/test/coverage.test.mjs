import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { workspaceCoverage } from '../../tests/helpers/workspace-coverage.ts';
import { workspaceTests } from '../../tests/helpers/vite-test-projects.ts';

test('browser and Node package tests credit shared source while private demo tests stay separate', () => {
  const directory = fileURLToPath(
    new URL('../../packages/jsonforms-svelte-flowbite/', import.meta.url),
  );
  const config = workspaceTests(directory);
  assert.equal(config.coverage.allowExternal, true);
  assert.ok(
    config.coverage.include.some((pattern) =>
      pattern.includes('/jsonforms-svelte-renderer-common/src/lib/'),
    ),
  );
  for (const project of config.projects) {
    assert.ok(
      project.resolve.alias.some((alias) =>
        alias.find.test('@chobantonov/jsonforms-svelte-renderer-common'),
      ),
    );
  }
  const demo = workspaceTests(
    fileURLToPath(new URL('../../packages/jsonforms-svelte-demo-common/', import.meta.url)),
    'demo-common',
  );
  assert.deepEqual(demo.coverage.include, ['src/lib/**/*.{js,ts,svelte}']);
  assert.ok(demo.projects.every((project) => project.resolve.alias.length === 0));
});

test('consumer source coverage follows public dependencies without including demo projects', () => {
  const directory = fileURLToPath(
    new URL('../../packages/jsonforms-svelte-flowbite/', import.meta.url),
  );
  const { include, aliases } = workspaceCoverage(directory);
  assert.ok(
    include.some((pattern) => pattern.includes('/jsonforms-svelte-renderer-common/src/lib/')),
  );
  assert.ok(include.some((pattern) => pattern.includes('/jsonforms-svelte/src/lib/')));
  assert.ok(include.every((pattern) => !pattern.includes('demo') && !pattern.includes('/dist/')));
  const common = aliases.find((alias) =>
    alias.find.test('@chobantonov/jsonforms-svelte-renderer-common'),
  );
  assert.ok(common.replacement.endsWith('/jsonforms-svelte-renderer-common/src/lib/index.ts'));
  assert.equal(
    common.find.test('@chobantonov/jsonforms-svelte-renderer-common/package.json'),
    false,
  );
});

test('integration browser reporting maps executed bundles to public source only', async () => {
  const output = await mkdtemp(path.join(tmpdir(), 'jsonforms-integration-coverage-'));
  try {
    const directory = path.join(output, 'browser');
    await mkdir(directory);
    const source = 'export const shared = 42;\nexport const demo = 7;\n';
    const publicSource = fileURLToPath(
      new URL(
        '../../packages/jsonforms-svelte-renderer-common/src/lib/coverage-fixture.ts',
        import.meta.url,
      ),
    );
    const privateSource = fileURLToPath(
      new URL(
        '../../packages/jsonforms-svelte-demo-common/src/lib/coverage-fixture.ts',
        import.meta.url,
      ),
    );
    await writeFile(
      path.join(directory, 'fixture.source.json'),
      JSON.stringify({
        source,
        url: 'http://localhost/bundle.js',
        map: {
          version: 3,
          names: [],
          sources: [publicSource, privateSource],
          sourcesContent: ['export const shared = 42;\n', 'export const demo = 7;\n'],
          mappings: 'AAAA;ACAA',
        },
      }),
    );
    await writeFile(
      path.join(directory, 'fixture.coverage.json'),
      JSON.stringify([
        {
          hash: 'fixture',
          functions: [
            {
              functionName: '',
              isBlockCoverage: true,
              ranges: [{ startOffset: 0, endOffset: source.length, count: 1 }],
            },
          ],
        },
      ]),
    );
    // Separate browser sessions must add their hits to the same bundle.
    await writeFile(
      path.join(directory, 'second.coverage.json'),
      await readFile(path.join(directory, 'fixture.coverage.json')),
    );
    execFileSync(process.execPath, [
      fileURLToPath(new URL('../report-integration-coverage.mjs', import.meta.url)),
      output,
    ]);
    const coverage = JSON.parse(await readFile(path.join(output, 'coverage-final.json'), 'utf8'));
    assert.deepEqual(Object.keys(coverage), [publicSource]);
    assert.ok(Object.values(coverage[publicSource].s).some((count) => count === 2));
  } finally {
    await rm(output, { recursive: true, force: true });
  }
});

test('coverage runner selects public packages with coverage tests only', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'jsonforms-coverage-runner-'));
  try {
    const fixtures = [
      { name: '@test/public', scripts: { 'test:coverage': 'test' } },
      { name: '@test/private', private: true, scripts: { 'test:coverage': 'test' } },
      { name: '@test/without-coverage', scripts: { test: 'test' } },
    ];
    for (const [index, manifest] of fixtures.entries()) {
      const directory = path.join(root, 'packages', String(index));
      await mkdir(directory, { recursive: true });
      await writeFile(path.join(directory, 'package.json'), JSON.stringify(manifest));
    }
    const bin = path.join(root, 'bin');
    await mkdir(bin);
    await writeFile(
      path.join(bin, 'pnpm'),
      '#!/usr/bin/env node\nrequire("node:fs").writeFileSync(process.env.COVERAGE_ARGS, JSON.stringify(process.argv.slice(2)));\n',
      { mode: 0o755 },
    );
    const argsFile = path.join(root, 'args.json');
    execFileSync(
      process.execPath,
      [fileURLToPath(new URL('../test-coverage.mjs', import.meta.url)), '--packages-only'],
      {
        cwd: root,
        env: {
          ...process.env,
          PATH: `${bin}${path.delimiter}${process.env.PATH}`,
          COVERAGE_ARGS: argsFile,
        },
      },
    );
    assert.deepEqual(JSON.parse(await readFile(argsFile, 'utf8')), [
      '--workspace-concurrency=1',
      '-r',
      '--filter',
      '@test/public',
      'run',
      'test:coverage',
    ]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('merges consumer hits into the shared source record and excludes private reports', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'jsonforms-coverage-'));
  try {
    const fixtures = [
      {
        name: 'shared',
        private: false,
        report: 'SF:src/lib/controller.ts\nDA:1,0\nDA:2,2\nend_of_record\n',
      },
      {
        name: 'consumer',
        private: false,
        report: 'SF:../shared/src/lib/controller.ts\nDA:1,3\nDA:2,0\nend_of_record\n',
      },
      {
        name: 'demo-common',
        private: true,
        report: 'SF:src/lib/demo.ts\nDA:1,10\nend_of_record\n',
      },
    ];
    for (const fixture of fixtures) {
      const directory = path.join(root, 'packages', fixture.name);
      await mkdir(path.join(directory, 'coverage'), { recursive: true });
      await writeFile(path.join(directory, 'package.json'), JSON.stringify(fixture));
      await writeFile(path.join(directory, 'coverage/lcov.info'), fixture.report);
    }
    const integration = path.join(root, 'tests/coverage');
    await mkdir(integration, { recursive: true });
    await writeFile(
      path.join(integration, 'lcov.info'),
      'SF:../packages/shared/src/lib/controller.ts\nDA:1,5\nDA:2,0\nend_of_record\n',
    );
    await writeFile(
      path.join(integration, 'node.info'),
      'SF:../packages/shared/src/lib/controller.ts\nDA:1,0\nDA:2,4\nend_of_record\n',
    );
    execFileSync(
      process.execPath,
      [fileURLToPath(new URL('../merge-coverage.mjs', import.meta.url))],
      {
        cwd: root,
      },
    );
    const merged = await readFile(path.join(root, 'coverage/lcov.info'), 'utf8');
    assert.deepEqual(merged.match(/^SF:.*$/gm), ['SF:./packages/shared/src/lib/controller.ts']);
    assert.match(merged, /^DA:1,8$/m);
    assert.match(merged, /^DA:2,6$/m);
    assert.match(merged, /^LF:2$/m);
    assert.match(merged, /^LH:2$/m);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('package coverage includes its own source with root-relative patterns', async () => {
  const { workspaceTests } = await import('../../tests/helpers/vite-test-projects.ts');
  const directory = fileURLToPath(
    new URL('../../packages/jsonforms-svelte-renderer-common/', import.meta.url),
  );
  const config = workspaceTests(directory);
  assert.ok(config.coverage.include.includes('src/lib/**/*.{js,ts,svelte}'));
  assert.ok(
    config.coverage.include.some((pattern) => pattern.includes('/jsonforms-svelte/src/lib/')),
  );
});

test('coverage builds bypass task caches before assembling the Pages shell', async () => {
  const manifest = JSON.parse(
    await readFile(new URL('../../package.json', import.meta.url), 'utf8'),
  );
  const script = manifest.scripts['build:coverage'];
  assert.match(
    script,
    /cross-env VITE_JSONFORMS_BUILD_COVERAGE=true vp run --no-cache --filter "\.\/packages\/\*\*"/,
  );
  assert.match(
    script,
    /cross-env VITE_JSONFORMS_BUILD_COVERAGE=true vp run --no-cache --filter "\.\/apps\/\*-demo"/,
  );
  assert.match(script, /&& vp run --no-cache --filter jsonforms-svelte-pages-shell build$/);
});
