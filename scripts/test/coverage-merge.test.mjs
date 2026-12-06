import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mergeIntegrationLineHits } from '../coverage-merge.mjs';

const canonical =
  'TN:\nSF:./packages/shared/src/value.ts\nFN:1,sourceFunction\nFNDA:0,sourceFunction\nFNF:1\nFNH:0\nDA:1,0,checksum\nDA:2,3\nLF:2\nLH:1\nBRDA:1,0,0,0\nBRDA:1,0,1,3\nBRF:2\nBRH:1\nend_of_record\n';

test('bundle hits improve canonical lines without inventing uncovered branches or generated functions', () => {
  const report =
    'SF:../packages/shared/src/value.ts\nDA:1,4\nDA:2,0\nDA:99,7\nFN:1,generatedFunction\nFNDA:8,generatedFunction\nBRDA:1,42,0,0\nBRDA:1,42,1,0\nBRDA:99,43,0,7\nend_of_record\n';
  const result = mergeIntegrationLineHits(
    canonical,
    [{ report, sourceRoot: '/repo/scripts' }],
    '/repo',
  );
  assert.equal(result.matched, 2);
  assert.equal(result.unmapped, 1);
  assert.match(result.report, /^DA:1,4,checksum$/m);
  assert.match(result.report, /^DA:2,3$/m);
  assert.match(result.report, /^LH:2$/m);
  assert.match(result.report, /^LF:2$/m);
  assert.deepEqual(result.report.match(/^BR.*$/gm), canonical.match(/^BR.*$/gm));
  assert.deepEqual(result.report.match(/^FN.*$/gm), canonical.match(/^FN.*$/gm));
  assert.doesNotMatch(result.report, /DA:99|generatedFunction/);
});

test('normalizes absolute paths and accumulates independent integration line hits', () => {
  const report = 'SF:/repo/packages/shared/src/value.ts\nDA:1,2\nend_of_record\n';
  const result = mergeIntegrationLineHits(
    canonical,
    [
      { report, sourceRoot: '/repo/tests' },
      { report, sourceRoot: '/repo/scripts' },
    ],
    '/repo',
  );
  assert.match(result.report, /^DA:1,4,checksum$/m);
  assert.equal(result.matched, 2);
});

test('retains the entire canonical denominator when integrations are absent', () => {
  assert.equal(mergeIntegrationLineHits(canonical, [], '/repo').report, canonical);
});

test('rejects integration sources missing from package coverage instead of silently dropping them', () => {
  assert.throws(
    () =>
      mergeIntegrationLineHits(
        canonical,
        [
          {
            report: 'SF:/repo/packages/new/src/value.ts\nDA:1,3\nend_of_record\n',
            sourceRoot: '/repo/tests',
          },
        ],
        '/repo',
      ),
    /has no package coverage map/,
  );
});

test('different consumer compilation maps cannot inflate the owning source branch/function denominator', async () => {
  const { mergePackageCoverage } = await import('../coverage-merge.mjs');
  const consumer =
    'SF:../shared/src/value.ts\nDA:1,5\nDA:2,0\nFN:1,generatedFunction\nFNDA:9,generatedFunction\nBRDA:1,42,0,0\nBRDA:1,42,1,0\nBRDA:2,43,0,9\nend_of_record\n';
  const owner = canonical.replace('./packages/shared/', '');
  const result = mergePackageCoverage(
    [
      { report: owner, sourceRoot: '/repo/packages/shared' },
      { report: consumer, sourceRoot: '/repo/packages/consumer' },
    ],
    '/repo',
  );
  assert.equal(result.incompatibleBranches, 1);
  assert.equal(result.incompatibleFunctions, 1);
  assert.match(result.report, /^DA:1,5,checksum$/m);
  assert.match(result.report, /^BRF:2$/m);
  assert.match(result.report, /^BRH:1$/m);
  assert.match(result.report, /^FNF:1$/m);
  assert.match(result.report, /^FNH:0$/m);
});

test('matching consumer maps credit branches and functions without changing the denominator', async () => {
  const { mergePackageCoverage } = await import('../coverage-merge.mjs');
  const owner = canonical.replace('./packages/shared/', '');
  const consumer = canonical
    .replace('./packages/shared/', '../shared/')
    .replace('FNDA:0,', 'FNDA:2,')
    .replace('BRDA:1,0,0,0', 'BRDA:1,0,0,2');
  const result = mergePackageCoverage(
    [
      { report: owner, sourceRoot: '/repo/packages/shared' },
      { report: consumer, sourceRoot: '/repo/packages/consumer' },
    ],
    '/repo',
  );
  assert.equal(result.incompatibleBranches, 0);
  assert.equal(result.incompatibleFunctions, 0);
  assert.match(result.report, /^BRF:2$/m);
  assert.match(result.report, /^BRH:2$/m);
  assert.match(result.report, /^FNF:1$/m);
  assert.match(result.report, /^FNH:1$/m);
});

test('record delimiters do not split filenames containing end_of_record', () => {
  const report = canonical.replace('value.ts', 'end_of_record.ts');
  assert.equal(mergeIntegrationLineHits(report, [], '/repo').report, report);
});
