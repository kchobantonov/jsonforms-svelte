<script lang="ts">
  import type { Snippet } from 'svelte';
  import {
    resolveUrlPolicy,
    useRendererMessages,
  } from '@chobantonov/jsonforms-svelte-renderer-common';
  import {
    hasDefaultSignatureInk,
    isSignatureImage,
    mountSignatureCanvas,
    resolveSignaturePen,
    signatureHeight,
    signatureCanvasSize,
  } from './signatureCanvas';

  type Action = {
    id?: string;
    primary?: boolean;
    disabled?: boolean;
    onclick: () => void;
    marker?: 'start' | 'cancel';
    'aria-label'?: string;
    title?: string;
  };

  let {
    id,
    path,
    value,
    editable,
    clearable,
    config,
    options,
    label,
    invalid,
    focus,
    onChange,
    action,
  }: {
    id: string;
    path: string;
    value: unknown;
    editable: boolean;
    clearable: boolean;
    config: unknown;
    options: Record<string, unknown>;
    label?: string;
    invalid?: boolean;
    focus?: boolean;
    onChange: (value: string | undefined) => void;
    action: Snippet<[string, Action]>;
  } = $props();

  const t = useRendererMessages();
  let root: HTMLDivElement;
  let frame: HTMLDivElement;
  let canvas = $state<HTMLCanvasElement>();
  let focusedInitially = false;
  let session = $state.raw<{
    path: string;
    value: unknown;
    pen: ReturnType<typeof resolveSignaturePen>;
    size: ReturnType<typeof signatureCanvasSize>;
  }>();
  let hasInk = $state(false);
  let feedback = $state<'signature.drawingError' | 'signature.exportError'>();
  let themeableImage = $state<string>();
  let failedImage = $state<string>();
  let restoreFocus = $state(false);
  let drawing: ReturnType<typeof mountSignatureCanvas>;
  const active = $derived(
    session && editable && session.path === path && Object.is(session.value, value)
      ? session
      : undefined,
  );
  const hasValue = $derived(value !== undefined && value !== null && value !== '');
  const preview = $derived(
    isSignatureImage(value) && resolveUrlPolicy(config).allowImageDataUrls ? value : undefined,
  );

  function close() {
    const owner = root.getRootNode() as Document | ShadowRoot;
    restoreFocus = root.contains(owner.activeElement);
    session = undefined;
    feedback = undefined;
  }

  $effect(() => {
    if (session && !active) {
      session = undefined;
      feedback = undefined;
    }
    const startButton = !active
      ? root?.querySelector<HTMLButtonElement>(
          hasValue
            ? '.actions [data-signature-action="start"]'
            : '.frame [data-signature-action="start"]',
        )
      : undefined;
    if (!active && restoreFocus) {
      restoreFocus = false;
      (startButton ?? root).focus();
    }
    if (startButton && !focusedInitially) {
      focusedInitially = true;
      if (focus) startButton.focus();
    }
  });

  $effect(() => {
    if (!active || !canvas) return;
    function dismiss(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      close();
    }
    root.addEventListener('keydown', dismiss);
    const controller = mountSignatureCanvas(
      canvas,
      () => !!active,
      (ink) => {
        hasInk = ink;
      },
      active.pen,
    );
    drawing = controller;
    if (!controller) feedback = 'signature.drawingError';
    root.querySelector<HTMLButtonElement>('[data-signature-action="cancel"]')?.focus();
    return () => {
      root.removeEventListener('keydown', dismiss);
      controller?.dispose();
      drawing = undefined;
    };
  });

  function start() {
    if (!editable) return;
    hasInk = false;
    feedback = undefined;
    session = {
      path,
      value,
      pen: resolveSignaturePen(options),
      size: signatureCanvasSize(frame.clientWidth),
    };
  }

  function accept() {
    if (!active || !hasInk || !drawing) return;
    let image: string;
    try {
      image = drawing.exportImage();
      if (!isSignatureImage(image)) throw new Error('Invalid PNG export');
    } catch {
      feedback = 'signature.exportError';
      return;
    }
    close();
    onChange(image);
  }
</script>

{#snippet startAction()}
  {@const text = t(hasValue ? 'signature.replace' : 'signature.sign')}
  {@render action(text, { id, marker: 'start', onclick: start, 'aria-label': text })}
{/snippet}

<div
  bind:this={root}
  tabindex="-1"
  role="group"
  aria-label={label}
  data-invalid={invalid || undefined}
  data-signature-control
>
  <div
    bind:this={frame}
    class="frame"
    class:active={!!active}
    style:height={`${signatureHeight}px`}
    data-signature-frame
    data-active={!!active || undefined}
  >
    {#if active}
      <canvas
        bind:this={canvas}
        class:themed-ink={active.pen.themedInk}
        width={active.size.width}
        height={active.size.height}
        style:width={`${(active.size.width * signatureHeight) / active.size.height}px`}
        style:background-color={active.pen.background}
        data-signature-surface
        aria-label={t('signature.surface')}
        aria-describedby={`${id}-status`}
      ></canvas>
    {:else if preview && failedImage !== preview}
      {#key preview}<img
          src={preview}
          class:themed-ink={themeableImage === preview}
          onload={(event) => {
            const image = event.currentTarget as HTMLImageElement;
            themeableImage = hasDefaultSignatureInk(image) ? preview : undefined;
          }}
          alt={t('signature.preview')}
          onerror={() => {
            failedImage = preview;
          }}
        />{/key}
    {:else if hasValue || !editable}
      <div class="feedback" role="status">
        {t(hasValue ? 'signature.previewError' : 'signature.empty')}
      </div>
    {:else}
      {@render startAction()}
    {/if}
  </div>
  {#if active}
    <div id={`${id}-status`} class="visually-hidden" role="status">
      {t(hasInk ? 'signature.draftReady' : 'signature.draftEmpty')}
    </div>
    {#if feedback}<div role="alert">{t(feedback)}</div>{/if}
    <div class="actions">
      {@render action(t('signature.clearDrawing'), {
        disabled: !hasInk,
        onclick: () => {
          drawing?.clear();
          feedback = undefined;
        },
      })}
      <div class="trailing">
        {@render action(t('signature.cancel'), { marker: 'cancel', onclick: close })}
        {@render action(t('signature.accept'), {
          primary: true,
          disabled: !hasInk,
          onclick: accept,
        })}
      </div>
    </div>
  {:else if editable && hasValue}
    <div class="actions">
      <div class="trailing">
        {#if clearable}
          {@render action('×', {
            'aria-label': t('signature.remove'),
            title: t('signature.remove'),
            onclick: () => {
              if (!editable || !clearable) return;
              restoreFocus = true;
              onChange(undefined);
            },
          })}
        {/if}
        {@render startAction()}
      </div>
    </div>
  {/if}
</div>

<style>
  .frame {
    --frame-accent: var(--color-ring, var(--color-primary-500, Highlight));
    position: relative;
    isolation: isolate;
    background-color: var(
      --color-background,
      var(--color-surface-50-950, light-dark(#fff, #171717))
    );
    display: grid;
    place-items: center;
    box-sizing: content-box;
    border: 1px dashed;
    border-color: var(--color-border, GrayText);
    border-radius: 8px;
    overflow: hidden;
  }
  [data-invalid] .frame {
    --frame-accent: var(--color-destructive, var(--color-error-500, #b91c1c));
    border-color: var(--frame-accent);
  }
  .frame.active {
    border-style: solid;
    border-color: var(--frame-accent);
    box-shadow: 0 0 0 1px var(--frame-accent);
  }
  canvas {
    position: absolute;
    inset: 0;
    margin: auto;
    max-width: 100%;
    height: auto;
    cursor: crosshair;
    touch-action: none;
  }
  .themed-ink {
    filter: brightness(0) invert(1);
    mix-blend-mode: difference;
  }
  img {
    position: absolute;
    display: block;
    width: 100%;
    height: 100%;
    inset: 0;
    margin: auto;
    object-fit: contain;
  }
  .feedback {
    padding: 8px;
    text-align: center;
    color: var(--color-muted-foreground, GrayText);
  }
  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .actions,
  .trailing {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .actions {
    align-items: center;
    justify-content: space-between;
    margin-block-start: 8px;
  }
  .trailing {
    margin-inline-start: auto;
  }
</style>
