function textSelection(element: HTMLElement) {
  if (!(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement)) return;
  const { selectionStart: start, selectionEnd: end, selectionDirection: direction } = element;
  if (start === null || end === null) return;
  return () => element.setSelectionRange(start, end, direction ?? undefined);
}

/** Slot nodes are reused, but moving them through a detached stage blurs inputs. */
export function retainTemplateFocus(container: HTMLElement): () => void {
  const root = container.getRootNode() as Document | ShadowRoot;
  const active = root.activeElement;
  if (!(active instanceof HTMLElement) || !container.contains(active)) return () => {};
  const selection = textSelection(active);
  return () => {
    if (!container.contains(active)) return;
    active.focus({ preventScroll: true });
    selection?.();
  };
}
