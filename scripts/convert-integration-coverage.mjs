import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parentPort, workerData } from 'node:worker_threads';
import convert from 'ast-v8-to-istanbul';
import { parseAstAsync } from 'vite-plus/test/node';
import { isPublicWorkspaceSource } from '../tests/helpers/workspace-coverage.ts';

const { directory, output, hash, coverage } = workerData;
const { source, map } = JSON.parse(
  await readFile(path.join(directory, `${hash}.source.json`), 'utf8'),
);
const converted = await convert({
  code: source,
  sourceMap: map,
  coverage: { ...coverage, url: pathToFileURL(path.join(output, `${hash}.js`)).href },
  ast: await parseAstAsync(source),
});
parentPort.postMessage(
  Object.fromEntries(
    Object.entries(converted).filter(([filename]) => isPublicWorkspaceSource(filename)),
  ),
);
