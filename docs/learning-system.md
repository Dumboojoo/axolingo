# The learning system

How Axolingo decides what to review, and how the language score is worked out.
Everything is calculated on the device; nothing is sent anywhere.

## Items and their memory state

Every word (`vocabulary.json`) and grammar topic (`grammar.json`) of a course is
an **item**. Exercises say which items they practise with their `teaches` list
(see the [course format](course-format.md)). An exercise without `teaches` still
counts for the lesson, but not for spaced repetition.

Each item that was practised at least once has a memory state, managed by
[FSRS](https://github.com/open-spaced-repetition/ts-fsrs) (Free Spaced
Repetition Scheduler, model FSRS-7). It is stored per course and item ID in
IndexedDB, so a course update keeps the progress as long as the IDs stay the same.

Settings (`src/lib/srs/scheduler.ts`):

| Setting | Value | Why |
| --- | --- | --- |
| Desired retention | 90 % | The usual default: reviews come when you'd still remember 9 of 10 items. |
| Short-term steps | off | Lessons already repeat mistakes until they're right. |
| Fuzz | on | Words learned together don't all come back on the same day. |

## Grades

When a lesson, checkpoint or review is finished, every item its exercises
practised gets **one** grade, from the first try of each exercise:

| First try | Grade (FSRS rating) |
| --- | --- |
| right | Good |
| right with a small slip: typo, missing accent, a wrong pick in match pairs | Hard |
| wrong | Again |

If several exercises of a session practise the same item, the worst grade counts.
Repetitions of mistakes at the end of a lesson and skipped exercises don't grade.
A session that is ended early saves nothing.

## Reviews

An item is **due** when FSRS says its next review time has come. On the course
page, a review card shows how many items are due (or when the next one will be),
and the course card on the start page shows a badge.

A review round uses the course's own exercises: for each due item (most overdue
first) one exercise that practises it, preferring exercises that cover several
due items at once. A round has at most 15 exercises; if more is due, the result
screen offers to keep reviewing.

## Language score

An item **sits securely** when

- its FSRS stability is at least 7 days (it would stay above 90 % recall for a week), and
- its recall probability right now is at least 80 % (it hasn't faded since).

Usually a lesson and one review a few days later are enough. Items that aren't
practised for a long time fall out again.

The **language score** is the number of items that sit securely, across all
installed courses with the same target language. A word taught by two courses
(same text in the target language) counts once.

The **level** (A1–C2) comes from the `level` of each unit, or of the course: a
level counts as reached when 80 % of its items sit securely and all lower levels
(that the installed courses teach) are reached too.

The score of each day is stored when a session ends or the statistics page is
opened, which builds up the history chart.

## Statistics

| Number | How |
| --- | --- |
| Words learned | Words practised at least once (and how many of them sit securely). |
| Accuracy | Exercises right at the first try, out of all exercises that weren't skipped. |
| Study time | Time from the start to the end of each finished session, at most 30 minutes per session. |
| Lessons | Finished lessons and checkpoints, plus the number of reviews. |
| Hardest words | Words with the most sessions in which they were wrong. |
