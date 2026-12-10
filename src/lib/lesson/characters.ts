/**
 * Letters for the special-character buttons in typed exercises: every
 * non-ASCII letter (and ¿ ¡) that appears in the course's words and answers,
 * e.g. á é í ñ ó ú ü ¿ ¡ for Spanish.
 */
import type { Course } from '#lib/course/types.ts';

const SPECIAL = /[\p{L}¿¡]/u;
const MAX = 16;

export function specialCharacters(course: Course): string[] {
  const texts: string[] = [];
  for (const unit of course.units) {
    for (const word of unit.vocabulary) texts.push(word.target);
    for (const lesson of unit.lessons) {
      for (const exercise of lesson.exercises) {
        if ('answers' in exercise) texts.push(...exercise.answers);
        if (exercise.type === 'word_bank') texts.push(exercise.answer);
      }
    }
  }

  const counts = new Map<string, number>();
  for (const text of texts) {
    for (const character of text.normalize('NFC').toLocaleLowerCase(course.target_language)) {
      if (character.charCodeAt(0) > 127 && SPECIAL.test(character)) {
        counts.set(character, (counts.get(character) ?? 0) + 1);
      }
    }
  }

  // The most frequent ones: letters in alphabetical order, then ¿ ¡.
  const isLetter = (character: string) => (/\p{L}/u.test(character) ? 0 : 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX)
    .map(([character]) => character)
    .sort((a, b) => isLetter(a) - isLetter(b) || a.localeCompare(b, course.target_language));
}
