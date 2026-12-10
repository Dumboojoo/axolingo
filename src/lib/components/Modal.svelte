<!--
  A dialog on top of the page, using the native <dialog> element: focus is
  kept inside, Escape closes it, and screen readers announce it.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from '#lib/i18n/index.ts';
  import Icon from './Icon.svelte';

  interface Props {
    open: boolean;
    title: string;
    onclose: () => void;
    children: Snippet;
    /** Buttons at the bottom. */
    actions?: Snippet;
  }

  let { open, title, onclose, children, actions }: Props = $props();
  let dialog = $state<HTMLDialogElement>();

  $effect(() => {
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  });
</script>

<dialog
  bind:this={dialog}
  aria-labelledby="modal-title"
  onclose={onclose}
  onclick={(event) => {
    // A click on the backdrop (outside the box) closes the dialog.
    if (event.target === dialog) onclose();
  }}
>
  <div class="box">
    <div class="head">
      <h2 id="modal-title">{title}</h2>
      <button type="button" class="close" onclick={onclose} aria-label={t('common.close')}>
        <Icon name="close" size={22} />
      </button>
    </div>
    <div class="body">{@render children()}</div>
    {#if actions}<div class="actions">{@render actions()}</div>{/if}
  </div>
</dialog>

<style>
  dialog {
    width: min(32rem, calc(100% - 2 * var(--space-4)));
    max-height: calc(100dvh - 2 * var(--space-5));
    padding: 0;
    border: 0;
    border-radius: var(--radius-l);
    background: var(--color-surface);
    color: var(--color-text);
    box-shadow: 0 6px 0 var(--color-border-strong);
  }

  dialog::backdrop {
    background: rgb(8 18 38 / 0.55);
  }

  .box {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    padding: var(--space-5);
  }

  .head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-3);
  }

  h2 {
    font-size: 1.25rem;
  }

  .close {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 2.5rem;
    height: 2.5rem;
    margin: calc(var(--space-2) * -1);
    border: 0;
    border-radius: var(--radius-m);
    background: transparent;
    color: var(--color-text-muted);
    cursor: pointer;
  }

  .close:hover {
    background: var(--color-surface-sunken);
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
</style>
