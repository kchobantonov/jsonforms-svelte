import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const excludedReports = readdirSync('packages')
  .filter((name) => JSON.parse(readFileSync(`packages/${name}/package.json`, 'utf8')).private)
  .map((name) => `packages/${name}/coverage/lcov.info`);
const reports = readdirSync('packages').filter(
  (name) =>
    !excludedReports.includes(`packages/${name}/coverage/lcov.info`) &&
    existsSync(`packages/${name}/coverage/lcov.info`),
);
assert.ok(reports.length, 'No package LCOV reports found; run pnpm test:coverage first');

mkdirSync('coverage', { recursive: true });
execFileSync(
  process.execPath,
  [
    fileURLToPath(import.meta.resolve('lcov-result-merger/bin/lcov-result-merger.js')),
    '{packages/*/coverage/lcov.info,tests/coverage/*.info}',
    'coverage/lcov.info',
    '--prepend-source-files',
    '--ignore',
    ...excludedReports,
  ],
  { stdio: 'inherit' },
);

assert.match(
  readFileSync('coverage/lcov.info', 'utf8'),
  /^SF:/m,
  'Merged coverage has no source records',
);
