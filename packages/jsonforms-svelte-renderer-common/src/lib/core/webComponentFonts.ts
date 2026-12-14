type FontStyle = {
  element: HTMLStyleElement;
  owners: Map<symbol, string[]>;
};

// Share registrations between standalone bundles loaded into the same document.
const registryKey = Symbol.for('jsonforms:document-font-styles');
const bundledKey = Symbol.for('jsonforms:bundled-font-styles');
type FontDocument = Document & {
  [registryKey]?: Map<string, FontStyle>;
  [bundledKey]?: Set<string>;
};

function parseRules(document: Document, css: string): CSSRule[] {
  const parserDocument = document.implementation.createHTMLDocument();
  const style = parserDocument.createElement('style');
  style.textContent = css;
  parserDocument.head.append(style);
  return Array.from(style.sheet?.cssRules ?? []);
}

function rebaseFontSources(rule: CSSFontFaceRule, base: string) {
  // CSSOM serializes URLs as quoted strings. Decode CSS escapes before resolving them.
  const src = rule.style.getPropertyValue('src');
  const rebased = src.replace(
    /url\("((?:\\[\s\S]|[^"\\])*)"\)|"(?:\\[\s\S]|[^"\\])*"/g,
    (match, value: string | undefined) => {
      if (value === undefined) return match;
      const url = value.replace(/\\(?:([\da-f]{1,6})\s?|([^\n\r\f]))/gi, (_, hex, char) =>
        hex ? String.fromCodePoint(Math.min(parseInt(hex, 16), 0x10ffff)) : char,
      );
      try {
        return `url("${new URL(url, base).href.replace(/["\\]/g, '\\$&')}")`;
      } catch {
        return match;
      }
    },
  );
  if (rebased !== src) rule.style.setProperty('src', rebased);
}

function fontFaceRules(rules: CSSRule[], types: typeof CSSRule, base?: string): string[] {
  return rules.flatMap((rule) => {
    switch (rule.type) {
      case types.FONT_FACE_RULE:
        if (base) rebaseFontSources(rule as CSSFontFaceRule, base);
        return [rule.cssText];
      case types.MEDIA_RULE:
      case types.SUPPORTS_RULE: {
        const group = rule as CSSConditionRule;
        const faces = fontFaceRules(Array.from(group.cssRules), types, base);
        const keyword = rule.type === types.MEDIA_RULE ? '@media' : '@supports';
        return faces.length ? [`${keyword} ${group.conditionText} { ${faces.join('\n')} }`] : [];
      }
      default:
        return [];
    }
  });
}

type FontImport = { href: string; media: string; supports: string | null };

function readFontRules(document: Document, css: string, base?: string) {
  const types = document.defaultView?.CSSRule;
  if (!types || !css.trim()) return { direct: [], imports: [] };
  const rules = parseRules(document, css);
  const imports = rules
    .filter((rule): rule is CSSImportRule => rule.type === types.IMPORT_RULE)
    .filter((rule) => rule.layerName == null)
    .map((rule): FontImport => ({
      href: rule.href,
      media: rule.media.mediaText,
      supports: rule.supportsText,
    }));
  return { direct: fontFaceRules(rules, types, base), imports };
}

type FontSheet = ReturnType<typeof readFontRules> & { url: string };

// Share pending reads within the owning document. Cache only a sheet's own
// rules so cached promises never depend on other imports, even across forms.
const fontSheets = new WeakMap<Document, Map<string, Promise<FontSheet | undefined>>>();
const maxImportDepth = 16;

function readFontSheet(document: Document, url: string) {
  let cache = fontSheets.get(document);
  if (!cache) {
    cache = new Map();
    fontSheets.set(document, cache);
  }
  const cached = cache.get(url);
  if (cached) return cached;

  const reading = (async () => {
    try {
      const response = await fetch(url, { headers: { Accept: 'text/css' } });
      if (!response.ok) return undefined;
      const resolvedUrl = response.url || url;
      return { ...readFontRules(document, await response.text(), resolvedUrl), url: resolvedUrl };
    } catch {
      // An inaccessible import must not discard direct faces or other imports.
      return undefined;
    }
  })();
  cache.set(url, reading);
  void reading.then((sheet) => {
    if (!sheet) cache.delete(url);
  });
  return reading;
}

async function importedFonts(
  document: Document,
  rule: FontImport,
  base: string,
  seen: ReadonlySet<string>,
  depth: number,
): Promise<string[]> {
  let url: string;
  try {
    url = new URL(rule.href, base).href;
  } catch {
    return [];
  }
  if (depth >= maxImportDepth || seen.has(url)) return [];
  const sheet = await readFontSheet(document, url);
  if (!sheet || seen.has(sheet.url)) return [];

  const ancestors = new Set(seen).add(url).add(sheet.url);
  const nested = await Promise.all(
    sheet.imports.map((next) => importedFonts(document, next, sheet.url, ancestors, depth + 1)),
  );
  let faces = [...nested.flat(), ...sheet.direct];
  if (faces.length && rule.media) {
    faces = [`@media ${rule.media} { ${faces.join('\n')} }`];
  }
  if (faces.length && rule.supports) {
    const condition = rule.supports;
    const declaration = /^[-\w]+\s*:/.test(condition);
    faces = [`@supports ${declaration ? `(${condition})` : condition} { ${faces.join('\n')} }`];
  }
  return faces;
}

function collectFonts(document: Document, css: string) {
  const { direct, imports } = readFontRules(document, css);
  return {
    direct,
    imports: imports.map((rule) => importedFonts(document, rule, document.baseURI, new Set(), 0)),
  };
}

function setFontRules(
  document: FontDocument,
  id: string,
  owner: symbol,
  rules: string[],
  beforeId?: string,
) {
  const registry = (document[registryKey] ??= new Map());
  let entry = registry.get(id);
  if (!entry) {
    if (!rules.length) return;
    const element = document.createElement('style');
    element.id = id;
    entry = { element, owners: new Map() };
    registry.set(id, entry);
  }

  const { element, owners } = entry;
  if (rules.length) owners.set(owner, rules);
  else owners.delete(owner);
  if (!owners.size) {
    element.remove();
    registry.delete(id);
    return;
  }

  // Keep the last occurrence of duplicate rules to preserve cascade order.
  const css = [...new Set([...owners.values()].flat().reverse())].reverse().join('\n');
  if (element.textContent !== css) element.textContent = css;
  if (element.parentNode !== document.head) {
    const before = beforeId ? registry.get(beforeId)?.element : undefined;
    document.head.insertBefore(element, before?.parentNode === document.head ? before : null);
  }
}

function registerBundledFonts(document: FontDocument, id: string, customId: string, css: string) {
  if (!css) return;
  const bundled = (document[bundledKey] ??= new Set());
  if (bundled.has(id)) return;
  bundled.add(id);
  const owner = Symbol(id);
  const { direct, imports } = collectFonts(document, css);
  setFontRules(document, id, owner, direct, customId);
  if (imports.length) {
    void Promise.all(imports).then((rules) =>
      setFontRules(document, id, owner, [...rules.flat(), ...direct], customId),
    );
  }
}

export function createWebComponentFonts(namespace: string) {
  const baseId = `${namespace}-fonts`;
  const customId = `${baseId}-custom`;
  const owner = Symbol(customId);
  let document: Document | undefined;
  let custom = '';
  let revision = 0;

  function dispose() {
    revision++;
    if (document) setFontRules(document, customId, owner, []);
    document = undefined;
    custom = '';
  }

  return {
    update(nextDocument: Document, bundledCss: string, customCss: string) {
      if (document !== nextDocument) {
        dispose();
        document = nextDocument;
      }
      registerBundledFonts(nextDocument, baseId, customId, bundledCss);
      if (custom === customCss) return;
      custom = customCss;
      const current = ++revision;
      const { direct, imports } = collectFonts(nextDocument, customCss);
      setFontRules(nextDocument, customId, owner, direct);
      if (imports.length) {
        void Promise.all(imports).then((rules) => {
          if (current !== revision) return;
          setFontRules(nextDocument, customId, owner, [...rules.flat(), ...direct]);
        });
      }
    },
    dispose,
  };
}
