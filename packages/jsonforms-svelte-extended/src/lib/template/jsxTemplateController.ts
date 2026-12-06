import { retainTemplateFocus } from './templateFocus';
import { templateSlotOwnership } from './templateSlotOwnership';
import cloneDeep from 'lodash/cloneDeep';
import {
  type UIDiagnosticReporter,
  defaultUrlPolicy,
  type UrlPolicy,
} from '@chobantonov/jsonforms-svelte-renderer-common';
import { sanitizeTemplateUrls } from './templateUrls';
import type { SlotPlaceholder } from './ractiveTemplateController';

type TemplateValues = {
  data?: unknown;
  errors?: unknown;
  context?: unknown;
  elements?: { name: string }[];
  translate?: (key: string, fallback?: string) => string;
};
type JsxNode = { tag: string | symbol | Slot; props: Record<string, unknown>; children: unknown[] };
const slotIdentity = Symbol('template slot');
type Slot = { readonly [slotIdentity]: string };
type Render = (h: typeof createElement, ...values: unknown[]) => unknown;

const Fragment = Symbol('jsx-fragment');
const createElement = (
  tag: string | symbol | Slot,
  props: Record<string, unknown> | null,
  ...children: unknown[]
): JsxNode => ({
  tag,
  props: props ?? {},
  children,
});

let compilerPromise: Promise<typeof import('sucrase')> | undefined;
const loadCompiler = () =>
  (compilerPromise ??= import('sucrase').catch((error) => {
    compilerPromise = undefined;
    throw error;
  }));

export class JsxTemplateEngineLoadError extends Error {
  constructor(cause: unknown) {
    super('Unable to load the JSX template compiler.', { cause });
  }
}

function isTemplateSlot(value: unknown): value is Slot {
  return value !== null && typeof value === 'object' && slotIdentity in value;
}
type JsxDomContext = {
  slots: SlotPlaceholder[];
  reusable: Map<string, HTMLElement[]>;
};
const ignoredJsxProps = new Set(['key', 'ref', '__self', '__source']);
const rawHtmlProps = new Set(['dangerouslySetInnerHTML', 'innerHTML']);
const jsxAttributeNames = new Map([
  ['className', 'class'],
  ['htmlFor', 'for'],
]);

function applyJsxStyle(element: HTMLElement, style: object) {
  for (const [property, value] of Object.entries(style))
    element.style.setProperty(
      property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
      String(value),
    );
}
function setJsxAttribute(element: HTMLElement, key: string, value: unknown) {
  const attribute = jsxAttributeNames.get(key) ?? key;
  element.setAttribute(attribute, value === true ? '' : String(value));
}
function applyJsxProperty(element: HTMLElement, key: string, value: unknown) {
  if (ignoredJsxProps.has(key) || value == null || value === false) return;
  if (rawHtmlProps.has(key)) throw new Error('Raw HTML is not supported in JSX templates.');
  if (/^on[A-Z]/.test(key) && typeof value === 'function') {
    element.addEventListener(key.slice(2).toLowerCase(), value as EventListener);
    return;
  }
  if (key === 'style' && typeof value === 'object') {
    applyJsxStyle(element, value);
    return;
  }
  setJsxAttribute(element, key, value);
}
function appendSlot(parent: Node, slot: Slot, context: JsxDomContext) {
  const name = slot[slotIdentity];
  const placeholder = context.reusable.get(name)?.shift() ?? document.createElement('span');
  placeholder.setAttribute('data-jsonforms-template-slot', name);
  placeholder.style.display = 'contents';
  parent.appendChild(placeholder);
  context.slots.push({ name, el: placeholder });
}
function appendChildren(parent: Node, children: unknown[], context: JsxDomContext) {
  for (const child of children) appendValue(parent, child, context);
}
function appendJsxNode(parent: Node, node: JsxNode, context: JsxDomContext) {
  // Component-style references delegate the same slots as expression children.
  if (isTemplateSlot(node.tag)) return appendValue(parent, node.tag, context);
  if (node.tag === Fragment) return appendChildren(parent, node.children, context);
  if (typeof node.tag !== 'string')
    throw new Error('JSX templates can render HTML tags and JSON Forms elements.');
  const element = document.createElement(node.tag);
  for (const [key, value] of Object.entries(node.props)) applyJsxProperty(element, key, value);
  appendChildren(element, node.children, context);
  parent.appendChild(element);
}
function isJsxText(value: unknown): value is string | number | bigint {
  return typeof value === 'string' || typeof value === 'number' || typeof value === 'bigint';
}
function appendValue(parent: Node, value: unknown, context: JsxDomContext) {
  if (value == null || typeof value === 'boolean') return;
  if (Array.isArray(value)) return appendChildren(parent, value, context);
  if (isJsxText(value)) {
    parent.appendChild(document.createTextNode(String(value)));
    return;
  }
  if (typeof value !== 'object') throw new Error(`Unsupported JSX child: ${typeof value}`);
  if (isTemplateSlot(value)) return appendSlot(parent, value, context);
  appendJsxNode(parent, value as JsxNode, context);
}

/** A small JSX DOM runtime. The compiler is fetched only for a visible, permitted JSX template. */
export class JsxTemplateController {
  private container: HTMLElement | null = null;
  private source = '';
  private renderTemplate: Render | null = null;
  private values: TemplateValues = {};
  private visible = false;
  private revision = 0;
  private slots: SlotPlaceholder[] = [];
  private readonly slotOwnership = templateSlotOwnership(() => this.container);

  constructor(
    private onMountSlots: (slots: SlotPlaceholder[]) => void,
    private allowed: () => boolean,
    private urlPolicy: () => UrlPolicy = () => defaultUrlPolicy,
    private reportDiagnostic?: UIDiagnosticReporter,
  ) {}

  registerSlotRoot(element: Element): () => void {
    return this.slotOwnership.register(element);
  }

  async setup(container: HTMLElement, source: string, values: TemplateValues, visible: boolean) {
    this.container = container;
    this.values = values;
    this.visible = visible;
    if (this.source !== source) this.renderTemplate = null;
    this.source = source;
    const revision = ++this.revision;
    if (!visible || !this.allowed()) return this.clear();
    if (!this.renderTemplate) {
      let compiler: typeof import('sucrase');
      try {
        compiler = await loadCompiler();
      } catch (error) {
        if (revision !== this.revision) return;
        throw new JsxTemplateEngineLoadError(error);
      }
      if (revision !== this.revision || !this.allowed()) return;
      const code = compiler.transform(`function render(){return (${source});}`, {
        transforms: ['jsx'],
        jsxPragma: 'h',
        jsxFragmentPragma: 'Fragment',
      }).code;
      this.renderTemplate = new Function(
        'h',
        'data',
        'errors',
        'context',
        'elements',
        'translate',
        'Fragment',
        `${code}\nreturn render();`,
      ) as Render;
    }
    if (revision === this.revision) this.render();
  }

  async updateData(key: string, value: unknown) {
    this.values = { ...this.values, [key]: value };
    if (this.visible && this.allowed()) this.render();
  }

  async refreshPolicy() {
    if (this.visible && this.allowed()) this.render();
  }

  async updateVisibility(visible: boolean) {
    this.visible = visible;
    if (!visible || !this.allowed()) this.clear();
    else this.render();
  }

  async destroy() {
    this.revision++;
    this.visible = false;
    this.clear();
  }

  private clear() {
    this.slots = [];
    this.onMountSlots([]);
    this.container?.replaceChildren();
  }

  private render() {
    if (!this.visible || !this.allowed() || !this.container || !this.renderTemplate) return;
    const reusable = new Map<string, HTMLElement[]>();
    for (const slot of this.slots)
      reusable.set(slot.name, [...(reusable.get(slot.name) ?? []), slot.el]);
    const ordered = (this.values.elements ?? []).map(
      (element) => ({ ...cloneDeep(element), [slotIdentity]: element.name }) as Slot,
    );
    const named = Object.create(null) as Record<string, Slot>;
    for (const element of ordered) named[element[slotIdentity]] = element;
    const elements = new Proxy(ordered, {
      get(target, key, receiver) {
        if (key === Symbol.iterator) return target[Symbol.iterator].bind(target);
        if (typeof key === 'string' && Object.hasOwn(named, key)) return named[key];
        return Reflect.get(target, key, receiver);
      },
    });
    const output = this.renderTemplate(
      createElement,
      cloneDeep(this.values.data),
      cloneDeep(this.values.errors) ?? [],
      this.values.context,
      elements,
      this.values.translate,
      Fragment,
    );
    const restoreFocus = retainTemplateFocus(this.container);
    const stage = document.createElement('div');
    const slots: SlotPlaceholder[] = [];
    appendValue(stage, output, { slots, reusable });
    sanitizeTemplateUrls(
      stage,
      this.urlPolicy(),
      this.slotOwnership.owns,
      undefined,
      this.reportDiagnostic,
    );
    this.container.replaceChildren(...Array.from(stage.childNodes));
    this.slots = slots;
    restoreFocus();
    this.onMountSlots(slots);
  }
}
