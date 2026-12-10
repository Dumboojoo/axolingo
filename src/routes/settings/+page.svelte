<script lang="ts">
  import Card from '#lib/components/Card.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import LanguageFlag from '#lib/components/LanguageFlag.svelte';
  import PageTitle from '#lib/components/PageTitle.svelte';
  import { getLanguage, listLanguages, setLanguage, t } from '#lib/i18n/index.ts';
  import { playSound } from '#lib/game/sound.ts';
  import {
    DAILY_GOALS,
    getDailyGoal,
    setDailyGoal,
    setSoundEnabled,
    soundEnabled
  } from '#lib/stores/preferences.svelte.ts';
  import { THEME_MODES, getThemeMode, setThemeMode } from '#lib/stores/theme.svelte.ts';

  const languages = listLanguages();
  const version = __APP_VERSION__;
</script>

<svelte:head>
  <title>{t('settings.title')} · {t('app.name')}</title>
</svelte:head>

<PageTitle title={t('settings.title')} />

<Card>
  <!-- Native radio buttons: arrow keys, screen readers and forms work out of the box. -->
  <fieldset>
    <legend><h2>{t('settings.language.title')}</h2></legend>
    <p class="muted">{t('settings.language.hint')}</p>

    <div class="options">
      {#each languages as language (language.code)}
        <label class="option">
          <input
            type="radio"
            name="language"
            value={language.code}
            checked={getLanguage() === language.code}
            onchange={() => setLanguage(language.code)}
          />
          <LanguageFlag code={language.code} height={27} fallback />
          <span class="option-body">
            <span class="option-title" lang={language.code}>{language.name}</span>
            <span class="muted small">
              {t('settings.language.author', { author: language.author })} ·
              {t('settings.language.complete', {
                percent: Math.floor(language.completeness * 100)
              })}
            </span>
          </span>
          <span class="tick"><Icon name="check" size={20} /></span>
        </label>
      {/each}
    </div>
  </fieldset>
</Card>

<Card>
  <fieldset>
    <legend><h2>{t('settings.theme.title')}</h2></legend>
    <div class="segmented">
      {#each THEME_MODES as mode (mode)}
        <label>
          <input
            type="radio"
            name="theme"
            value={mode}
            checked={getThemeMode() === mode}
            onchange={() => setThemeMode(mode)}
          />
          <span>{t(`settings.theme.${mode}`)}</span>
        </label>
      {/each}
    </div>
  </fieldset>
</Card>

<Card>
  <fieldset>
    <legend><h2>{t('settings.goal.title')}</h2></legend>
    <p class="muted">{t('settings.goal.hint')}</p>
    <div class="goals">
      {#each DAILY_GOALS as goal (goal)}
        <label class="option goal">
          <input
            type="radio"
            name="goal"
            value={goal}
            checked={getDailyGoal() === goal}
            onchange={() => setDailyGoal(goal)}
          />
          <span class="option-body">
            <span class="option-title">{t(`settings.goal.${goal}`)}</span>
            <span class="muted small">{t('game.xp', { count: goal })}</span>
          </span>
          <span class="tick"><Icon name="check" size={20} /></span>
        </label>
      {/each}
    </div>
  </fieldset>
</Card>

<Card>
  <fieldset>
    <legend><h2>{t('settings.sound.title')}</h2></legend>
    <p class="muted">{t('settings.sound.hint')}</p>
    <div class="segmented two">
      {#each [true, false] as on (on)}
        <label>
          <input
            type="radio"
            name="sound"
            value={on ? 'on' : 'off'}
            checked={soundEnabled() === on}
            onchange={() => {
              setSoundEnabled(on);
              if (on) playSound('correct');
            }}
          />
          <span>{t(on ? 'settings.sound.on' : 'settings.sound.off')}</span>
        </label>
      {/each}
    </div>
    {#if soundEnabled()}
      <button type="button" class="test" onclick={() => playSound('complete')}>
        <Icon name="speaker" size={20} />
        {t('settings.sound.test')}
      </button>
    {/if}
  </fieldset>
</Card>

<Card>
  <h2>{t('settings.about.title')}</h2>
  <p class="muted">{t('settings.about.version', { version })}</p>
  <p class="muted">{t('settings.about.license')}</p>
</Card>

<style>
  h2 {
    font-size: 1.25rem;
  }

  fieldset {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    border: 0;
    min-width: 0;
  }

  legend {
    padding: 0;
  }

  .muted {
    color: var(--color-text-muted);
  }

  .small {
    font-size: 0.9375rem;
  }

  /* Hide the native radio circle but keep it focusable and accessible. */
  input[type='radio'] {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }

  .options {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .option {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
    border: 2px solid var(--color-border-strong);
    border-radius: var(--radius-m);
    box-shadow: 0 3px 0 var(--color-border-strong);
    cursor: pointer;
  }

  .option:has(input:checked) {
    border-color: var(--color-brand);
    background: var(--color-brand-soft);
    box-shadow: 0 3px 0 var(--color-brand);
  }

  .option:has(input:focus-visible),
  .segmented label:has(input:focus-visible) {
    outline: 3px solid var(--color-focus);
    outline-offset: 2px;
  }

  .goals {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: var(--space-3);
  }

  .goal {
    padding: var(--space-3);
  }

  .option-body {
    display: flex;
    flex-direction: column;
    flex: 1;
  }

  .option-title {
    font-weight: 800;
  }

  .tick {
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    border-radius: var(--radius-full);
    color: transparent;
    border: 2px solid var(--color-border-strong);
  }

  .option:has(input:checked) .tick {
    border-color: var(--color-primary);
    background: var(--color-primary);
    color: var(--color-on-primary);
  }

  .segmented {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-2);
    padding: var(--space-1);
    border-radius: var(--radius-m);
    background: var(--color-surface-sunken);
  }

  .segmented.two {
    grid-template-columns: repeat(2, 1fr);
  }

  .test {
    display: inline-flex;
    align-items: center;
    align-self: flex-start;
    gap: var(--space-2);
    min-height: 2.75rem;
    padding: var(--space-2) var(--space-3);
    border: 2px solid var(--color-border-strong);
    border-radius: var(--radius-m);
    background: var(--color-surface);
    color: var(--color-primary-text);
    font: inherit;
    font-weight: 800;
    cursor: pointer;
  }

  .test:hover {
    background: var(--color-surface-sunken);
  }

  .segmented label {
    position: relative;
    display: grid;
    place-items: center;
    min-height: 2.75rem;
    padding: var(--space-2);
    border-radius: var(--radius-s);
    font-weight: 800;
    color: var(--color-text-muted);
    cursor: pointer;
  }

  .segmented label:has(input:checked) {
    background: var(--color-surface);
    color: var(--color-primary-text);
    box-shadow: 0 2px 0 var(--color-border-strong);
  }
</style>
