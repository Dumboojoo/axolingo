<!--
  Adding a course: pick a file or folder, enter an address, or install the
  example course. Every course is checked first and shown as a preview; it is
  only installed once the user confirms.

  Links can start an import directly:
    /courses/add?url=https://…/course.axo   (e.g. to share a course)
    /courses/add?example=spanish-a1
-->
<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  import Button from '#lib/components/Button.svelte';
  import Card from '#lib/components/Card.svelte';
  import CoursePreview from '#lib/components/CoursePreview.svelte';
  import DropZone from '#lib/components/DropZone.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import IssueList from '#lib/components/IssueList.svelte';
  import PageTitle from '#lib/components/PageTitle.svelte';
  import { getCourse, installCourse } from '#lib/db/courses.ts';
  import { unlockAchievements } from '#lib/game/state.ts';
  import { getDailyGoal } from '#lib/stores/preferences.svelte.ts';
  import { t } from '#lib/i18n/index.ts';
  import { BUNDLED_COURSES, importBundled } from '#lib/import/bundled.ts';
  import {
    compareWithInstalled,
    importCourseFile,
    importCourseFolder,
    importCourseFromUrl,
    type ImportIssue,
    type ImportPreview,
    type ImportResult
  } from '#lib/import/index.ts';
  import { ImportError } from '#lib/import/issues.ts';
  import type { PickedCourse } from '#lib/import/picked-files.ts';
  import { courseHref } from '#lib/routes.ts';

  const EXAMPLE = 'spanish-a1';

  type Step =
    | { name: 'choose' }
    | { name: 'checking' }
    | {
        name: 'preview';
        preview: ImportPreview;
        notes: ImportIssue[];
        isUpdate: boolean;
        installing: boolean;
        installFailed: boolean;
      }
    | { name: 'failed'; issues: ImportIssue[] };

  // $state.raw: the preview must stay a plain object. A deep $state proxy can't
  // be stored in IndexedDB (structured clone fails on proxies).
  let step = $state.raw<Step>({ name: 'choose' });
  let url = $state('');
  let heading = $state<HTMLElement>();

  /** Runs one import and shows its preview or its problems. */
  async function check(task: () => Promise<ImportResult>) {
    step = { name: 'checking' };
    let result: ImportResult;
    try {
      result = await task();
    } catch (error) {
      if (!(error instanceof ImportError)) console.error(error);
      result = { ok: false, issues: [error instanceof ImportError ? error.issue : { code: 'read_failed' }] };
    }

    if (result.ok) {
      const installed = await getCourse(result.preview.course.id);
      step = {
        name: 'preview',
        preview: result.preview,
        notes: [...compareWithInstalled(result.preview, installed), ...result.preview.warnings],
        isUpdate: installed !== undefined,
        installing: false,
        installFailed: false
      };
    } else {
      step = { name: 'failed', issues: result.issues };
    }
    // Move focus to the result, so keyboard and screen reader users land on it.
    heading?.focus();
  }

  function fromDevice(pick: () => Promise<PickedCourse | undefined>) {
    check(async () => {
      const picked = await pick();
      if (!picked) return { ok: false, issues: [{ code: 'empty_import' }] };
      return picked.kind === 'file'
        ? importCourseFile(picked.file)
        : importCourseFolder(picked.entries, picked.name);
    });
  }

  function fromUrl() {
    const address = url.trim();
    if (address) check(() => importCourseFromUrl(address, { allowLocalhost: import.meta.env.DEV }));
  }

  function example(name: string) {
    check(() => importBundled(name));
  }

  async function install() {
    if (step.name !== 'preview') return;
    const current = { ...step, installing: true, installFailed: false };
    step = current;
    try {
      const installed = await installCourse(current.preview);
      // "Install a course of your own": the notification shows it.
      void unlockAchievements(getDailyGoal()).catch((error) => console.error(error));
      await goto(courseHref(installed.id));
    } catch (error) {
      console.error(error);
      if (step === current) step = { ...current, installing: false, installFailed: true };
    }
  }

  function restart() {
    step = { name: 'choose' };
  }

  onMount(() => {
    const query = page.url.searchParams;
    const exampleName = query.get('example');
    const sharedUrl = query.get('url');
    if (exampleName && BUNDLED_COURSES.includes(exampleName)) {
      example(exampleName);
    } else if (sharedUrl) {
      url = sharedUrl;
      fromUrl();
    }
  });
</script>

<svelte:head>
  <title>{t('import.title')} · {t('app.name')}</title>
</svelte:head>

<PageTitle title={t('import.title')} />

<div class="result" tabindex="-1" bind:this={heading} aria-live="polite">
  {#if step.name === 'checking'}
    <Card>
      <p class="checking"><span class="spinner" aria-hidden="true"></span>{t('import.checking')}</p>
    </Card>
  {:else if step.name === 'preview'}
    <CoursePreview
      preview={step.preview}
      notes={step.notes}
      isUpdate={step.isUpdate}
      installing={step.installing}
      oninstall={install}
      oncancel={restart}
    />
    {#if step.installFailed}
      <p class="error" role="alert">{t('import.install_failed')}</p>
    {/if}
  {:else if step.name === 'failed'}
    <Card>
      <h2>{t('import.failed.title')}</h2>
      <p class="muted">{t('import.failed.text')}</p>
      <IssueList issues={step.issues} tone="error" />
      <Button wide onclick={restart}>{t('import.failed.retry')}</Button>
    </Card>
  {/if}
</div>

{#if step.name === 'choose'}
  <p class="muted intro">{t('import.intro')}</p>

  <Card>
    <h2>{t('import.file.title')}</h2>
    <DropZone onpick={fromDevice} />
    <p class="muted small">{t('import.folder.hint')}</p>
  </Card>

  <Card>
    <h2>{t('import.url.title')}</h2>
    <form
      class="url-form"
      onsubmit={(event) => {
        event.preventDefault();
        fromUrl();
      }}
    >
      <label for="course-url">{t('import.url.label')}</label>
      <div class="url-row">
        <span class="url-icon" aria-hidden="true"><Icon name="link" size={20} /></span>
        <input
          id="course-url"
          type="url"
          inputmode="url"
          autocomplete="off"
          spellcheck="false"
          placeholder="https://…/course.axo"
          required
          bind:value={url}
        />
      </div>
      <Button type="submit" wide>{t('import.url.action')}</Button>
    </form>
  </Card>

  {#if BUNDLED_COURSES.includes(EXAMPLE)}
    <Card>
      <h2>{t('import.example.title')}</h2>
      <p class="muted">{t('import.example.text')}</p>
      <Button variant="secondary" wide onclick={() => example(EXAMPLE)}>{t('import.example.action')}</Button>
    </Card>
  {/if}
{/if}

<style>
  h2 {
    font-size: 1.25rem;
  }

  .muted {
    color: var(--color-text-muted);
  }

  .small {
    font-size: 0.875rem;
  }

  .intro {
    margin-top: calc(var(--space-4) * -1);
  }

  .result {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    outline: none;
  }

  .result:empty {
    display: none;
  }

  .checking {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    font-weight: 700;
  }

  .spinner {
    width: 1.5rem;
    height: 1.5rem;
    border: 4px solid var(--color-brand-soft);
    border-top-color: var(--color-brand);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(1turn);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation-duration: 3s;
    }
  }

  .error {
    color: var(--color-danger-text);
    font-weight: 700;
  }

  .url-form {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  label {
    font-weight: 700;
  }

  .url-row {
    position: relative;
  }

  .url-icon {
    position: absolute;
    inset-block: 0;
    inset-inline-start: var(--space-3);
    display: grid;
    place-items: center;
    color: var(--color-text-muted);
  }

  input {
    width: 100%;
    min-height: 3rem;
    padding: var(--space-2) var(--space-3);
    padding-inline-start: 2.75rem;
    border: 2px solid var(--color-border-strong);
    border-radius: var(--radius-m);
    background: var(--color-surface);
    color: var(--color-text);
    font: inherit;
  }

  input:focus-visible {
    border-color: var(--color-brand);
  }
</style>
