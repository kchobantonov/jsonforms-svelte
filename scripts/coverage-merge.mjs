import assert from 'node:assert/strict';
import path from 'node:path';

function records(report) {
  return report.split(/^end_of_record\r?$/m).flatMap((record) => {
    const lines = record.trim().split(/\r?\n/);
    const filename = lines.find((line) => line.startsWith('SF:'))?.slice(3);
    return filename ? [{ filename, lines }] : [];
  });
}

/** Bundle branch/function IDs cannot be compared with source-test IDs.
 * Retain the package map and supplement only its known executable line hits.
 * Full integration maps remain separate artifacts for their own inspection. */
export function mergeIntegrationLineHits(canonical, integration, root = process.cwd()) {
  const files = records(canonical).map((record) => ({
    ...record,
    hits: new Map(
      record.lines
        .filter((line) => line.startsWith('DA:'))
        .map((line) => {
          const [number, hits] = line.slice(3).split(',');
          return [number, Number(hits)];
        }),
    ),
  }));
  const byName = new Map(files.map((file) => [path.resolve(root, file.filename), file]));
  let matched = 0;
  let unmapped = 0;
  for (const { report, sourceRoot } of integration) {
    for (const record of records(report)) {
      const filename = path.resolve(sourceRoot, record.filename);
      const file = byName.get(filename);
      assert.ok(
        file,
        `Integration source ${filename} has no package coverage map; run all public-package coverage suites first`,
      );
      const added = addLineHits(file, record.lines);
      matched += added.matched;
      unmapped += added.unmapped;
    }
  }
  const report = files.map(serializeLineHits).join('');
  return { report, matched, unmapped };
}

function addLineHits(file, lines) {
  let matched = 0;
  let unmapped = 0;
  for (const line of lines) {
    if (!line.startsWith('DA:')) continue;
    const [number, hits] = line.slice(3).split(',');
    if (file.hits.has(number)) {
      file.hits.set(number, file.hits.get(number) + Number(hits));
      matched++;
    } else unmapped++;
  }
  return { matched, unmapped };
}

function serializeLineHits(file) {
  const lines = file.lines.map((line) => {
    if (line.startsWith('LH:'))
      return `LH:${[...file.hits.values()].filter((hits) => hits > 0).length}`;
    if (line.startsWith('LF:')) return `LF:${file.hits.size}`;
    if (!line.startsWith('DA:')) return line;
    const [number, , ...checksum] = line.slice(3).split(',');
    return `DA:${[number, file.hits.get(number), ...checksum].join(',')}`;
  });
  if (!lines.some((line) => line.startsWith('LF:'))) lines.push(`LF:${file.hits.size}`);
  if (!lines.some((line) => line.startsWith('LH:')))
    lines.push(`LH:${[...file.hits.values()].filter((hits) => hits > 0).length}`);
  return lines.join('\n') + '\nend_of_record\n';
}

const branchKey = (line) => line.slice(5).split(',').slice(0, 3).join(',');
const functionName = (line) => line.slice(line.indexOf(',') + 1);
const sameKeys = (left, right) =>
  left.size === right.size && [...left.keys()].every((key) => right.has(key));
const hits = (value) => (value === '-' ? 0 : Number(value));

function counters(lines) {
  return {
    branches: new Map(
      lines
        .filter((line) => line.startsWith('BRDA:'))
        .map((line) => [branchKey(line), line.slice(line.lastIndexOf(',') + 1)]),
    ),
    functions: new Map(
      lines
        .filter((line) => line.startsWith('FNDA:'))
        .map((line) => [functionName(line), Number(line.slice(5, line.indexOf(',')))]),
    ),
    definitions: new Set(lines.filter((line) => line.startsWith('FN:'))),
  };
}

function addCounters(target, source) {
  for (const [key, value] of source) {
    const previous = target.get(key);
    target.set(key, previous === '-' && value === '-' ? '-' : hits(previous) + hits(value));
  }
}

function withCounters(record, counts) {
  const lines = record.lines
    .map((line) => {
      if (line.startsWith('BRDA:'))
        return `BRDA:${branchKey(line)},${counts.branches.get(branchKey(line))}`;
      if (line.startsWith('FNDA:'))
        return `FNDA:${counts.functions.get(functionName(line))},${functionName(line)}`;
      return line;
    })
    .filter((line) => !/^(?:BRF|BRH|FNF|FNH):/.test(line));
  lines.push(
    `BRF:${counts.branches.size}`,
    `BRH:${[...counts.branches.values()].filter((value) => hits(value) > 0).length}`,
    `FNF:${counts.functions.size}`,
    `FNH:${[...counts.functions.values()].filter((value) => value > 0).length}`,
  );
  return lines.join('\n') + '\nend_of_record\n';
}

/** Each file's own package defines its executable source map. Consumer suites
 * add branch/function hits only when their entire corresponding map agrees.
 * Different Svelte compilation modes can differ even between package suites. */
export function mergePackageCoverage(reports, root = process.cwd()) {
  const inputs = reports.map(({ report, sourceRoot }) => ({
    sourceRoot,
    records: records(report),
  }));
  const owners = collectOwners(inputs);
  const { incompatibleBranches, incompatibleFunctions } = creditConsumerMaps(inputs, owners);
  const canonical = [...owners]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([filename, owner]) =>
      withCounters(
        {
          ...owner,
          lines: owner.lines.map((line) =>
            line.startsWith('SF:')
              ? `SF:./${path.relative(root, filename).split(path.sep).join('/')}`
              : line,
          ),
        },
        owner.counts,
      ),
    )
    .join('');
  const consumerLines = inputs.map(({ sourceRoot, records: entries }) => ({
    sourceRoot,
    report: entries
      .filter(
        (record) => owners.get(path.resolve(sourceRoot, record.filename)).sourceRoot !== sourceRoot,
      )
      .map((record) => record.lines.join('\n') + '\nend_of_record\n')
      .join(''),
  }));
  const merged = mergeIntegrationLineHits(canonical, consumerLines, root);
  return { ...merged, incompatibleBranches, incompatibleFunctions };
}

function collectOwners(inputs) {
  const owners = new Map();
  for (const input of inputs) {
    const prefix = path.resolve(input.sourceRoot, 'src') + path.sep;
    for (const record of input.records) {
      const filename = path.resolve(input.sourceRoot, record.filename);
      if (!filename.startsWith(prefix)) continue;
      assert.ok(!owners.has(filename), `Duplicate owning coverage map for ${filename}`);
      owners.set(filename, {
        ...record,
        sourceRoot: input.sourceRoot,
        counts: counters(record.lines),
      });
    }
  }
  return owners;
}

function creditConsumerMaps(inputs, owners) {
  let incompatibleBranches = 0;
  let incompatibleFunctions = 0;
  for (const input of inputs) {
    for (const record of input.records) {
      const filename = path.resolve(input.sourceRoot, record.filename);
      const owner = owners.get(filename);
      assert.ok(
        owner,
        `Consumer source ${filename} has no owning package coverage map; run all public-package coverage suites first`,
      );
      if (owner.sourceRoot === input.sourceRoot) continue;
      const counts = counters(record.lines);
      if (sameKeys(owner.counts.branches, counts.branches))
        addCounters(owner.counts.branches, counts.branches);
      else incompatibleBranches++;
      if (
        sameKeys(owner.counts.definitions, counts.definitions) &&
        sameKeys(owner.counts.functions, counts.functions)
      )
        addCounters(owner.counts.functions, counts.functions);
      else incompatibleFunctions++;
    }
  }
  return { incompatibleBranches, incompatibleFunctions };
}
