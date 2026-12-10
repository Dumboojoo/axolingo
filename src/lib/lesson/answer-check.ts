/**
 * Tolerant answer checking for typed answers.
 *
 * Learners shouldn't fail an exercise because of a capital letter, a missing
 * "¿" or a slip of the finger. Answers are compared in steps:
 *
 *   1. ignoring upper/lower case, punctuation and extra spaces → correct
 *   2. additionally ignoring accents (á = a, ñ = n …)            → correct, with a hint
 *   3. allowing a small typo in longer words                     → correct, with a hint
 *   otherwise                                                    → wrong
 *
 * Short words (up to 3 letters) must be exact (apart from accents): "un" and
 * "una" are different words, not typos. The number of words must match.
 */

export type Verdict = 'correct' | 'accent' | 'typo' | 'wrong';

export interface AnswerCheck {
  verdict: Verdict;
  /** The accepted answer that matched best, as written in the course (shown in hints). */
  solution: string;
}

/** Lower case, punctuation → spaces, whitespace collapsed. Keeps letters, digits and accents. */
export function normalize(text: string, locale?: string): string {
  return text
    .normalize('NFC')
    .toLocaleLowerCase(locale)
    .replace(/[\p{P}\p{S}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Removes accents and other diacritics: "¿Cómo estás?" → "¿Como estas?". */
export function stripAccents(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');
}

/**
 * Edit distance where swapping two neighbouring letters counts as one edit
 * ("optimal string alignment" variant of the Damerau–Levenshtein distance).
 */
export function editDistance(a: string, b: string): number {
  const x = [...a];
  const y = [...b];
  const rows = x.length + 1;
  const cols = y.length + 1;
  const d: number[][] = Array.from({ length: rows }, (_, i) =>
    Array.from({ length: cols }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = x[i - 1] === y[j - 1] ? 0 : 1;
      let best = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + cost);
      if (i > 1 && j > 1 && x[i - 1] === y[j - 2] && x[i - 2] === y[j - 1]) {
        best = Math.min(best, d[i - 2]![j - 2]! + 1);
      }
      d[i]![j] = best;
    }
  }
  return d[x.length]![y.length]!;
}

/** How many typos a word of this length may contain. */
export function allowedTypos(word: string): number {
  const length = [...word].length;
  if (length <= 3) return 0;
  if (length <= 7) return 1;
  return 2;
}

function isTypo(input: string, expected: string): boolean {
  const inputWords = input.split(' ');
  const expectedWords = expected.split(' ');
  if (inputWords.length !== expectedWords.length) return false;
  return expectedWords.every((word, i) => editDistance(inputWords[i] ?? '', word) <= allowedTypos(word));
}

const RANK: Record<Verdict, number> = { correct: 3, accent: 2, typo: 1, wrong: 0 };

function checkOne(input: string, answer: string, locale?: string): Verdict {
  const given = normalize(input, locale);
  const expected = normalize(answer, locale);
  if (given === '' || expected === '') return 'wrong';
  if (given === expected) return 'correct';

  const givenPlain = stripAccents(given);
  const expectedPlain = stripAccents(expected);
  if (givenPlain === expectedPlain) return 'accent';
  if (isTypo(givenPlain, expectedPlain)) return 'typo';
  return 'wrong';
}

/**
 * Checks a typed answer against all accepted answers and returns the best match.
 * `locale` is the language of the answer (for correct lower-casing, e.g. Turkish İ).
 */
export function checkTypedAnswer(input: string, answers: readonly string[], locale?: string): AnswerCheck {
  let best: AnswerCheck = { verdict: 'wrong', solution: answers[0] ?? '' };
  for (const answer of answers) {
    const verdict = checkOne(input, answer, locale);
    if (RANK[verdict] > RANK[best.verdict]) best = { verdict, solution: answer };
    if (verdict === 'correct') break;
  }
  return best;
}

/** For answers built from fixed pieces (word bank): exact, apart from case, punctuation and spacing. */
export function sameText(a: string, b: string, locale?: string): boolean {
  return normalize(a, locale) === normalize(b, locale);
}
