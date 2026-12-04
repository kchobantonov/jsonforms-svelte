import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync } from 'node:fs';

const packages = readdirSync('packages')
  .map((directory) => JSON.parse(readFileSync(`packages/${directory}/package.json`, 'utf8')))
  .filter((manifest) => !manifest.private && manifest.scripts?.['test:coverage']);
assert.ok(packages.length, 'No public packages with coverage tests found');

const result = spawnSync(
  'pnpm',
  [
    '--workspace-concurrency=1',
    '-r',
    ...packages.flatMap((manifest) => ['--filter', manifest.name]),
    'run',
    'test:coverage',
  ],
  { stdio: 'inherit' },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
if (process.exitCode === 0 && !process.argv.includes('--packages-only')) {
  rmSync('tests/coverage', { recursive: true, force: true });
  const integration = spawnSync(
    'pnpm',
    ['--dir', 'tests', 'exec', 'vp', 'test', 'run', '--coverage'],
    {
      stdio: 'inherit',
      env: { ...process.env, JSONFORMS_INTEGRATION_COVERAGE: 'true' },
    },
  );
  if (integration.error) throw integration.error;
  process.exitCode = integration.status ?? 1;
  if (process.exitCode === 0) {
    const report = spawnSync(process.execPath, ['scripts/report-integration-coverage.mjs'], {
      stdio: 'inherit',
    });
    if (report.error) throw report.error;
    process.exitCode = report.status ?? 1;
  }
}
