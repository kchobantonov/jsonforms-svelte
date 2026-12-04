import { createHash, randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import type { Page } from 'playwright';
import { isPublicWorkspaceSource } from './workspace-coverage.ts';

const directory = fileURLToPath(new URL('../coverage/browser/', import.meta.url));
const sources = new Map<string, Promise<string | undefined>>();

async function saveSource(page: Page, source: string, url: string) {
  const key = createHash('sha256').update(new URL(url).pathname).update(source).digest('hex');
  let saved = sources.get(key);
  if (!saved) {
    saved = (async () => {
      const mapReference = source.match(/\/\/# sourceMappingURL=(\S+)/)?.[1];
      if (!mapReference) return undefined;
      const response = await page.request.get(new URL(mapReference, url).href);
      if (!response.ok())
        throw new Error(`Missing integration coverage source map: ${response.url()}`);
      const map = await response.json();
      if (!map.sources.some((filename: string) => isPublicWorkspaceSource(filename)))
        return undefined;
      const hash = createHash('sha256').update(source).update(JSON.stringify(map)).digest('hex');
      await mkdir(directory, { recursive: true });
      await writeFile(
        path.join(directory, `${hash}.source.json`),
        JSON.stringify({ source, map, url }),
      );
      return hash;
    })();
    sources.set(key, saved);
  }
  return saved;
}

export async function startIntegrationCoverage(page: Page) {
  if (process.env.JSONFORMS_INTEGRATION_COVERAGE !== 'true') return;
  await page.coverage.startJSCoverage({ resetOnNavigation: false });
}

export async function stopIntegrationCoverage(page: Page) {
  if (process.env.JSONFORMS_INTEGRATION_COVERAGE !== 'true') return;
  const coverage = await page.coverage.stopJSCoverage();
  const scripts = [];
  for (const entry of coverage) {
    if (!entry.source || !entry.url.startsWith('http')) continue;
    const hash = await saveSource(page, entry.source, entry.url);
    if (hash) scripts.push({ hash, functions: entry.functions });
  }
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, `${randomUUID()}.coverage.json`), JSON.stringify(scripts));
}
