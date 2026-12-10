<!--
  The report shown after a course passed all checks: what it contains, where it
  comes from, and anything the user should know before installing it.
-->
<script lang="ts">
  import { formatBytes, t } from '#lib/i18n/index.ts';
  import type { ImportIssue, ImportPreview } from '#lib/import/index.ts';
  import Button from './Button.svelte';
  import Card from './Card.svelte';
  import CourseIcon from './CourseIcon.svelte';
  import CourseStats from './CourseStats.svelte';
  import IssueList from './IssueList.svelte';
  import { languagePair, sourceText } from './course-text.ts';

  interface Props {
    preview: ImportPreview;
    /** Warnings from the import plus notes about an installed version. */
    notes: ImportIssue[];
    isUpdate: boolean;
    installing: boolean;
    oninstall: () => void;
    oncancel: () => void;
  }

  let { preview, notes, isUpdate, installing, oninstall, oncancel }: Props = $props();

  const course = $derived(preview.course);
  const icon = $derived.by(() => {
    const file = course.icon ? preview.media.get(course.icon) : undefined;
    return file ? new Blob([file.bytes as Uint8Array<ArrayBuffer>], { type: file.mime }) : undefined;
  });
</script>

<Card>
  <h2>{t('import.preview.title')}</h2>

  <div class="head">
    <CourseIcon {icon} language={course.target_language} size={64} />
    <div class="title">
      <h3>{course.name}</h3>
      <p class="muted">
        {languagePair(course)}{#if course.level}&ensp;·&ensp;{t('course.level', { level: course.level })}{/if}
      </p>
    </div>
  </div>

  {#if course.description}<p>{course.description}</p>{/if}

  <CourseStats stats={preview.stats} />

  <dl class="details">
    <dt>{t('import.preview.author')}</dt>
    <dd>{course.author}</dd>
    <dt>{t('import.preview.version')}</dt>
    <dd>{course.version}</dd>
    {#if course.license}
      <dt>{t('import.preview.license')}</dt>
      <dd>{course.license}</dd>
    {/if}
    <dt>{t('import.preview.size')}</dt>
    <dd>{formatBytes(preview.sizeBytes)}</dd>
    <dt>{t('import.preview.source')}</dt>
    <dd>{sourceText(preview.source)}</dd>
    {#if preview.sha256}
      <dt>{t('import.preview.checksum')}</dt>
      <dd><code>{preview.sha256}</code></dd>
    {/if}
  </dl>

  {#if notes.length > 0}
    <h3 class="notes-title">{t('import.preview.notes')}</h3>
    <IssueList issues={notes} tone="note" />
  {/if}

  <div class="actions">
    <Button variant="success" wide disabled={installing} onclick={oninstall}>
      {installing ? t('import.installing') : isUpdate ? t('import.preview.update') : t('import.preview.install')}
    </Button>
    <Button variant="secondary" wide disabled={installing} onclick={oncancel}>{t('common.cancel')}</Button>
  </div>
</Card>

<style>
  .head {
    display: flex;
    align-items: center;
    gap: var(--space-4);
  }

  .title {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    min-width: 0;
  }

  h3 {
    font-size: 1.25rem;
    overflow-wrap: anywhere;
  }

  .muted {
    color: var(--color-text-muted);
    font-weight: 600;
  }

  .details {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: var(--space-2) var(--space-4);
    margin: 0;
  }

  dt {
    color: var(--color-text-muted);
    font-weight: 700;
  }

  dd {
    margin: 0;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  code {
    font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
    font-size: 0.8125rem;
    word-break: break-all;
  }

  .notes-title {
    font-size: 1.0625rem;
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    margin-top: var(--space-2);
  }

  @media (max-width: 30rem) {
    .details {
      grid-template-columns: 1fr;
      gap: 0;
    }

    dd {
      margin-bottom: var(--space-2);
    }
  }
</style>
