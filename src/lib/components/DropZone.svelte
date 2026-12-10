<!--
  Where the user picks a course from their device: drag & drop of an .axo file
  or a course folder, or the "Choose file" / "Choose folder" buttons.
-->
<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { fromDrop, fromFolderInput, type PickedCourse } from '#lib/import/picked-files.ts';
  import Icon from './Icon.svelte';

  interface Props {
    /** Called with the dropped or chosen course. May throw (e.g. too many files in a folder). */
    onpick: (picked: () => Promise<PickedCourse | undefined>) => void;
    disabled?: boolean;
  }

  let { onpick, disabled = false }: Props = $props();

  let dragging = $state(false);
  let fileInput = $state<HTMLInputElement>();
  let folderInput = $state<HTMLInputElement>();

  function onDrop(event: DragEvent) {
    event.preventDefault();
    dragging = false;
    const data = event.dataTransfer;
    if (!data || disabled) return;
    // fromDrop must start inside the event handler: the browser clears the
    // dropped items afterwards.
    const picked = fromDrop(data);
    onpick(() => picked);
  }

  function onFileChosen() {
    const file = fileInput?.files?.[0];
    if (file) onpick(async () => ({ kind: 'file', file }));
    if (fileInput) fileInput.value = '';
  }

  function onFolderChosen() {
    const files = folderInput?.files;
    if (files && files.length > 0) {
      const picked = fromFolderInput(files);
      onpick(async () => picked);
    }
    if (folderInput) folderInput.value = '';
  }
</script>

<div
  class={['zone', { dragging, disabled }]}
  role="group"
  aria-label={t('import.file.title')}
  ondragenter={(event) => {
    event.preventDefault();
    dragging = !disabled;
  }}
  ondragover={(event) => event.preventDefault()}
  ondragleave={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) dragging = false;
  }}
  ondrop={onDrop}
>
  <span class="drop-icon" aria-hidden="true"><Icon name="file" size={32} /></span>
  <p class="hint">{t('import.file.drop')}</p>

  <div class="buttons">
    <button type="button" class="pick" {disabled} onclick={() => fileInput?.click()}>
      <Icon name="file" size={20} />
      {t('import.file.choose')}
    </button>
    <button type="button" class="pick" {disabled} onclick={() => folderInput?.click()}>
      <Icon name="folder" size={20} />
      {t('import.folder.choose')}
    </button>
  </div>

  <input bind:this={fileInput} type="file" accept=".axo,.zip" hidden onchange={onFileChosen} />
  <input bind:this={folderInput} type="file" webkitdirectory hidden onchange={onFolderChosen} />
</div>

<style>
  .zone {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-5) var(--space-4);
    border: 3px dashed var(--color-border-strong);
    border-radius: var(--radius-l);
    background: var(--color-surface-sunken);
    text-align: center;
    transition:
      border-color 120ms,
      background-color 120ms;
  }

  .zone.dragging {
    border-color: var(--color-brand);
    background: var(--color-brand-soft);
  }

  .zone.disabled {
    opacity: 0.6;
  }

  .drop-icon {
    color: var(--color-brand);
  }

  .hint {
    color: var(--color-text-muted);
    font-weight: 700;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--space-3);
  }

  .pick {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 2.75rem;
    padding: var(--space-2) var(--space-4);
    border: 2px solid var(--color-border-strong);
    border-radius: var(--radius-m);
    background: var(--color-surface);
    box-shadow: 0 3px 0 var(--color-border-strong);
    color: var(--color-primary-text);
    font: inherit;
    font-weight: 800;
    cursor: pointer;
  }

  .pick:active:not(:disabled) {
    transform: translateY(3px);
    box-shadow: none;
  }

  .pick:disabled {
    cursor: not-allowed;
  }

  @media (prefers-reduced-motion: reduce) {
    .zone {
      transition: none;
    }
  }
</style>
