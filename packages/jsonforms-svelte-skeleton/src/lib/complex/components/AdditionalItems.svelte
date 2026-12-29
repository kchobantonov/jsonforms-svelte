<script lang="ts">
  import ConfirmationDialog from './ConfirmationDialog.svelte';
  import {
    TupleTail,
    type AdditionalItemsProps,
  } from '@chobantonov/jsonforms-svelte-renderer-common';
  import CollectionPager from '../../components/CollectionPager.svelte';
  import Action from '../../components/TupleAction.svelte';
  import ValidationIcon from '../../controls/components/ValidationIcon.svelte';

  const props: AdditionalItemsProps = $props();
</script>

<TupleTail
  {...props}
  {Action}
  {CollectionPager}
  {ValidationIcon}
  {ConfirmationDialog}
  labelActionsAbove
  errorColor="text-error-600 dark:text-error-400"
>
  {#snippet deleteAction(action)}
    <Action
      {...action}
      buttonClass="hover:preset-tonal rounded-base text-surface-500 dark:text-surface-400 hover:text-error-500 dark:hover:text-error-400 inline-flex size-7 shrink-0 items-center justify-center disabled:cursor-not-allowed disabled:opacity-40"
    />
  {/snippet}
</TupleTail>
