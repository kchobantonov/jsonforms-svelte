<script lang="ts">
  import { InvalidChoiceValue } from '@chobantonov/jsonforms-svelte-renderer-common';
  import {
    stringDescriptionIds,
    useRendererMessages,
    useEnumSelect,
    type useJsonFormsEnumControl,
  } from '@chobantonov/jsonforms-svelte-renderer-common';
  const message = useRendererMessages();
  import { Combobox, Portal, useListCollection } from '@skeletonlabs/skeleton-svelte';
  import { ChevronDownIcon, XIcon } from '@lucide/svelte';
  import { twMerge } from 'tailwind-merge';
  import ControlWrapper from './ControlWrapper.svelte';
  import { nativeChoiceEvents } from '../util/nativeChoiceEvents';
  import {
    determineClearValue,
    getPortalRootNodeGetter,
    getPortalTarget,
    useSkeletonControl,
  } from '../util';

  const props: { control: ReturnType<typeof useJsonFormsEnumControl> } = $props();

  const clearValue = determineClearValue('');
  const getRootNode = getPortalRootNodeGetter();

  const binding = useSkeletonControl(props.control, (value) => value, 300);

  const field = useEnumSelect(binding, () => binding.onChange(clearValue));
  const { invalidValue, selectedId, selectItems } = $derived(field);
  const { selectChoice } = field;

  const choiceEvents = nativeChoiceEvents(() => binding.control, selectChoice);

  let query = $state('');
  let comboboxOpen = $state(false);
  const filteredItems = $derived(
    selectItems.filter((item) => item.name.toLowerCase().includes(query.toLowerCase())),
  );

  const collection = $derived(
    useListCollection({
      items: filteredItems,
      itemToString: (item) => item.name,
      itemToValue: (item) => item.value,
    }),
  );

  const comboboxProps = $derived.by(() => {
    const skeletonProps = binding.skeletonProps('Combobox');

    return {
      ...skeletonProps,
      collection,
      value: selectedId === '' ? [] : [selectedId],
      allowCustomValue: false,
      openOnClick: true,
      open: comboboxOpen,
      positioning: { fitViewport: true },
      readOnly: binding.control.readonly,
      onInputValueChange: (details: { inputValue: string; reason?: string }) => {
        query = details.reason === 'input-change' ? details.inputValue : '';
      },
      onOpenChange: (details: { open: boolean; reason?: string }) => {
        comboboxOpen = details.open;
        if (!details.open || details.reason !== 'input-change') query = '';
        if (typeof skeletonProps.onOpenChange === 'function') skeletonProps.onOpenChange(details);
      },
      closeOnSelect: true,
      selectionBehavior: 'replace' as const,
      getRootNode,
      disabled: !binding.control.enabled,
      invalid: !!binding.control.errors,
      required: binding.control.required,
      placeholder: binding.appliedOptions.placeholder ?? message('control.selectOption'),
      onclickcapture: (event: MouseEvent) =>
        choiceEvents.capture(event, skeletonProps.onclickcapture),
      onkeydowncapture: (event: KeyboardEvent) =>
        choiceEvents.capture(event, skeletonProps.onkeydowncapture),
      oninputcapture: (event: Event) => choiceEvents.capture(event, skeletonProps.oninputcapture),
      onValueChange: choiceEvents.change,
    };
  });

  const inputProps = $derived.by(() => {
    const skeletonProps = binding.skeletonProps('Combobox.Input');
    const describedBy = field.describedBy(skeletonProps['aria-describedby']);

    return {
      ...skeletonProps,
      id: `${binding.control.id}-input`,
      autofocus: binding.initialFocus,
      class: twMerge(binding.styles.control.input, skeletonProps.class, 'w-full pe-20'),
      onfocus: binding.handleFocus,
      onblur: binding.handleBlur,
      'aria-describedby': describedBy || undefined,
    };
  });

  const nativeSelectProps = $derived.by(() => {
    const skeletonProps = binding.skeletonProps('select');
    const helpVisible =
      !binding.appliedOptions.hideControlWrapper &&
      (!!binding.control.errors?.trim() ||
        (!!binding.control.description &&
          (binding.isFocused || binding.controlWrapper.persistentHint)));
    const describedBy = stringDescriptionIds(
      skeletonProps['aria-describedby'],
      helpVisible ? `${binding.control.id}-help` : undefined,
      invalidValue !== undefined ? `${binding.control.id}-invalid-value` : undefined,
    );

    return {
      ...skeletonProps,
      id: `${binding.control.id}-input`,
      autofocus: binding.initialFocus,
      class: twMerge('select w-full', binding.styles.control.input, skeletonProps.class),
      disabled: !binding.control.enabled,
      value: selectedId,
      required: binding.control.required,
      'aria-invalid': !!binding.control.errors,
      'aria-describedby': describedBy || undefined,
      onfocus: binding.handleFocus,
      onblur: binding.handleBlur,
      onchange: (event: Event) => {
        const value = (event.currentTarget as HTMLSelectElement).value;
        selectChoice(value);
      },
    };
  });
</script>

{#snippet comboboxControl()}
  <Combobox.Control class="group relative w-full">
    <Combobox.Input {...inputProps} />
    {#if binding.clearable && binding.control.data !== undefined}
      <Combobox.ClearTrigger
        class="hover:preset-tonal rounded-base text-surface-600-400 invisible inline-flex size-7 items-center justify-center opacity-0 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100 focus-visible:visible focus-visible:opacity-100"
        style="position: absolute; inset-block: 0; inset-inline-end: 2.25rem; margin-block: auto;"
        onmousedown={(event: MouseEvent) => event.preventDefault()}
        disabled={!binding.control.enabled}
        title={message('control.clearValue')}
        aria-label={message('control.clearValue')}
      >
        <XIcon class="size-4 shrink-0" />
      </Combobox.ClearTrigger>
    {/if}
    <Combobox.Trigger
      class="focus-visible:outline-brand-500 rounded-base absolute inset-y-0 end-1 my-auto inline-flex size-7 transform-none items-center justify-center transition-colors focus-visible:outline-2"
    >
      <ChevronDownIcon class="size-4 shrink-0" aria-hidden="true" />
    </Combobox.Trigger>
  </Combobox.Control>
{/snippet}

<svelte:window
  onkeydowncapture={(event) => {
    if (event.key !== 'Escape' || !comboboxOpen) return;
    event.preventDefault();
    event.stopPropagation();
    comboboxOpen = false;
    const root = getRootNode();
    if ('querySelector' in root) {
      const input = root.querySelector<HTMLInputElement>(
        `#${CSS.escape(`${binding.control.id}-input`)}`,
      );
      if (input && input !== root.activeElement) input.focus();
    }
  }}
/>

<ControlWrapper {...binding.controlWrapper}>
  {#if binding.appliedOptions.nativeSelect === true || binding.appliedOptions.autocomplete === false}
    <select {...nativeSelectProps}>
      {#if binding.clearable || binding.appliedOptions.placeholder}
        <option value=""
          >{binding.appliedOptions.placeholder ?? message('control.selectOption')}</option
        >
      {/if}
      {#each selectItems as item (item.value)}
        <option value={item.value}>{item.name}</option>
      {/each}
    </select>
  {:else}
    <Combobox
      translations={{
        triggerLabel: message('control.selectOption'),
        clearTriggerLabel: message('control.clearValue'),
      }}
      {...comboboxProps}
    >
      {@render comboboxControl()}

      <Portal target={getPortalTarget()}>
        <Combobox.Positioner>
          <Combobox.Content
            class="max-h-[min(20rem,var(--available-height,20rem),calc(100dvh-2rem))] overflow-y-auto"
            onclickcapture={choiceEvents.capture}
            onkeydowncapture={choiceEvents.capture}
            oninputcapture={choiceEvents.capture}
          >
            {#each filteredItems as item (item.value)}
              <Combobox.Item {item}>
                <Combobox.ItemText>{item.name}</Combobox.ItemText>
                <Combobox.ItemIndicator />
              </Combobox.Item>
            {/each}
            {#if filteredItems.length === 0}<p role="status">{message('enum.noMatches')}</p>{/if}
          </Combobox.Content>
        </Combobox.Positioner>
      </Portal>
    </Combobox>
  {/if}
  <InvalidChoiceValue controlId={binding.control.id} value={invalidValue} />
</ControlWrapper>
