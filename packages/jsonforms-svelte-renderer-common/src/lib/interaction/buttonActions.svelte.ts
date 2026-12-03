import { clearButtonAttributes } from '../controls/clearButton';
import { useRendererMessages } from '../locale/rendererMessages.svelte';

export interface InputClearButtonProps {
  label?: string;
  disabled: boolean;
  multiline?: boolean;
  onclick(): void;
}

/** Keep clearing a field from moving focus away from its editor. */
export function useInputClearButton(getProps: () => InputClearButtonProps) {
  const message = useRendererMessages();
  const attributes = $derived.by(() => {
    const props = getProps();
    const label = props.label ?? message('control.clearValue');
    return {
      disabled: props.disabled,
      ...clearButtonAttributes(label, props.onclick),
    };
  });
  return {
    get attributes() {
      return attributes;
    },
  };
}

export interface VisibilityToggleProps {
  label: string;
  active: boolean;
  expanded?: boolean;
  disabled: boolean;
  onclick(): void;
  class?: string;
  style?: string;
}

/** Disclosure and value toggles expose different accessible states. */
export function visibilityToggleAttributes(props: VisibilityToggleProps) {
  return {
    disabled: props.disabled,
    'aria-label': props.label,
    'aria-expanded': props.expanded ? props.active : undefined,
    'aria-pressed': props.expanded ? undefined : props.active,
    onclick: () => {
      if (!props.disabled) props.onclick();
    },
  };
}
