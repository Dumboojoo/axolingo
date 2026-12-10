/**
 * The tiny markup allowed in grammar explanations:
 *
 *   **bold**   *italic*   line break: \n   new paragraph: empty line
 *
 * The text is parsed into a tree that components render as elements. It is
 * never turned into HTML, so course text can't inject markup or scripts.
 * Unmatched markers stay as literal text.
 */

export type Inline =
  | { type: 'text'; text: string }
  | { type: 'bold' | 'italic'; children: Inline[] }
  | { type: 'break' };

export interface Paragraph {
  children: Inline[];
}

interface Frame {
  marker: '**' | '*' | '';
  children: Inline[];
}

function pushText(target: Inline[], text: string): void {
  const last = target.at(-1);
  if (last?.type === 'text') last.text += text;
  else target.push({ type: 'text', text });
}

/** Puts an unclosed frame back into its parent as plain text. */
function unwrap(frame: Frame, parent: Frame): void {
  pushText(parent.children, frame.marker);
  for (const child of frame.children) {
    if (child.type === 'text') pushText(parent.children, child.text);
    else parent.children.push(child);
  }
}

/** Closes the frame at `index`; frames opened inside it but never closed become text again. */
function close(stack: Frame[], index: number): void {
  while (stack.length - 1 > index) unwrap(stack.pop()!, stack.at(-1)!);
  const frame = stack.pop()!;
  const parent = stack.at(-1)!;
  if (frame.children.length === 0) pushText(parent.children, frame.marker + frame.marker);
  else parent.children.push({ type: frame.marker === '**' ? 'bold' : 'italic', children: frame.children });
}

/** Handles a run of asterisks, e.g. "***" closing italic and bold at once. */
function handleAsterisks(stack: Frame[], count: number): void {
  let rest = count;
  while (rest > 0) {
    // "**" closes an open bold even if an italic inside it was never closed.
    const exact = rest <= 2 ? stack.findLastIndex((frame) => frame.marker.length === rest) : -1;
    if (exact > 0) {
      close(stack, exact);
      return;
    }
    // Otherwise close the innermost open format first ("***" = end italic, then bold).
    const top = stack.at(-1)!;
    if (top.marker !== '' && rest >= top.marker.length) {
      rest -= top.marker.length;
      close(stack, stack.length - 1);
      continue;
    }
    const marker = rest >= 2 ? '**' : '*';
    const open = stack.findLastIndex((frame) => frame.marker === marker);
    if (open > 0) close(stack, open);
    else stack.push({ marker, children: [] });
    rest -= marker.length;
  }
}

export function parseInline(text: string): Inline[] {
  const root: Frame = { marker: '', children: [] };
  const stack: Frame[] = [root];

  for (const token of text.split(/(\*+|\n)/)) {
    if (token === '') continue;
    if (token === '\n') stack.at(-1)!.children.push({ type: 'break' });
    else if (token.startsWith('*')) handleAsterisks(stack, token.length);
    else pushText(stack.at(-1)!.children, token);
  }

  while (stack.length > 1) unwrap(stack.pop()!, stack.at(-1)!);
  return root.children;
}

export function parseRichText(text: string): Paragraph[] {
  return text
    .replace(/\r\n?/g, '\n')
    .split(/\n[ \t]*\n/)
    .map((block) => block.trim())
    .filter((block) => block !== '')
    .map((block) => ({ children: parseInline(block) }));
}
