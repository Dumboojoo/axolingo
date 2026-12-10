<!--
  Shows import problems or notes. Each entry says where (file, exercise, field)
  and what, in the current UI language.
-->
<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { ImportIssue } from '#lib/import/index.ts';

  let { issues, tone }: { issues: readonly ImportIssue[]; tone: 'error' | 'note' } = $props();

  function location(issue: ImportIssue): string[] {
    const parts: string[] = [];
    if (issue.exercise) parts.push(t('import.issue.exercise', { number: issue.exercise }));
    if (issue.entry) parts.push(t('import.issue.entry', { number: issue.entry }));
    if (issue.field) parts.push(issue.field);
    return parts;
  }

  function message(issue: ImportIssue): string {
    return t(`import.issue.${issue.code}`, issue.params);
  }
</script>

<ul class={['issues', tone]}>
  {#each issues as issue, index (index)}
    <li>
      {#if issue.file || location(issue).length > 0}
        <span class="where">
          {#if issue.file}<code>{issue.file}</code>{/if}
          {#each location(issue) as part (part)}<span class="part">{part}</span>{/each}
        </span>
      {/if}
      <span class="what">{message(issue)}</span>
    </li>
  {/each}
</ul>

<style>
  .issues {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    padding: var(--space-3) var(--space-4);
    border-radius: var(--radius-m);
    border-inline-start: 5px solid var(--accent);
    background: var(--soft);
  }

  .error {
    --accent: var(--color-danger);
    --soft: var(--color-danger-soft);
  }

  .note {
    --accent: var(--color-warning);
    --soft: var(--color-surface-sunken);
  }

  .where {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    color: var(--color-text-muted);
    font-size: 0.875rem;
  }

  code {
    font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
    font-size: 0.8125rem;
    overflow-wrap: anywhere;
  }

  .part {
    padding: 0 var(--space-2);
    border-radius: var(--radius-full);
    background: var(--color-surface);
    font-weight: 700;
  }

  .what {
    overflow-wrap: anywhere;
  }
</style>
