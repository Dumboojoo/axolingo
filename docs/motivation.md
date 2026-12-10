# Motivation: XP, streaks and achievements

Axolingo rewards regular practice, not money. Nothing can be bought, there are
no lives or energy limits, and every reward is earned by learning. All of it is
stored on the device, in IndexedDB.

The code lives in `src/lib/game/`; the numbers below are constants there.

## XP

| Finished session | XP |
| --- | --- |
| Lesson | 10 |
| Review | 10 |
| Checkpoint | 20 |
| Bonus: no mistakes at all (and not everything skipped) | +5 |
| Bonus: every combo of 5 right answers in a row | +2 |

A combo counts right answers in a row within a session, repeated mistakes
included; a wrong answer starts it again. Skipping a listening exercise doesn't
break it. Accent hints and typos count as right.

XP only measure effort. They are added up per calendar day (local time) for
the daily goal and in total for achievements.

## Daily goal

The learner picks 10, 20 (default), 50 or 100 XP per day in the settings. The
goal is stored with the other settings in `localStorage`; the home page, the
statistics page and the result screen show today's progress.

## Streak (the flame)

A day counts when at least one lesson, checkpoint or review was finished on it.
The streak is the number of such days in a row, up to today. Today doesn't
break it while there's still time: until the first session of the day, the
streak counts up to yesterday and the app reminds the learner to keep it alive.

### Streak freezes

- A freeze is earned for every **100 XP** (`FREEZE_COST`), up to **2** at a
  time (`MAX_FREEZES`). XP earned while both are ready don't count towards
  the next one.
- When the app starts and finds days without learning since the last learning
  day, it uses freezes for them, but only if there are enough for **all** of
  them. A gap longer than the stored freezes ends the streak.
- A frozen day keeps the streak alive but doesn't add a day to it.

## Achievements

Each achievement compares a number from the learner's history with a target,
so locked achievements show their progress. Once unlocked, an achievement stays,
even if the course it came from is deleted.

| Achievement | Target |
| --- | --- |
| First steps | finish 1 lesson |
| Flawless | 1 lesson or checkpoint without mistakes |
| Milestone | pass 1 checkpoint |
| Fresh memory | finish 1 review |
| On a roll | 10 right answers in a row |
| Goal getter | reach the daily goal once |
| Explorer | install a course that doesn't ship with the app |
| Streak | 3, 7, 30 and 100 days in a row |
| Words | 10, 50, 100 and 500 words practised |
| XP | 100, 1,000 and 5,000 XP in total |

The result screen announces achievements unlocked by a session. Others (for
example after importing a course) appear in a notification on the next page.

To add one: add an entry to `ACHIEVEMENTS` in `src/lib/game/achievements.ts`
and the texts `achievement.<family>.title` and `achievement.<family>.text` to
the language packs (`{count}` is the target).

## Axo's reactions and sounds

- A right answer: Axo hops. A wrong one: Axo sways and says something kind.
- Milestones (daily goal, achievements): Axo jumps and pixel confetti falls.
- With *reduce motion* switched on in the system, there are no animations and
  no confetti.
- Mascot moods use the poses in `assets/mascot/`. Until a pose exists (`cheer`,
  `comfort`, `celebrate`), the waving pose is used; adding the image and an
  entry in `POSES` in `Mascot.svelte` is enough.
- Sounds are short note sequences generated with the Web Audio API
  (`src/lib/game/sound.ts`): no audio files, nothing to license. They can be
  switched off in the settings.

## Storage

| Table | Content |
| --- | --- |
| `days` | XP, number of sessions and study time per day; frozen days |
| `profile` | freezes ready and XP towards the next one |
| `achievements` | unlocked achievements, when, and whether they were announced |

Sessions also store their XP and longest combo. When upgrading from an older
version, the day records are rebuilt from the saved sessions.
