/** Replaces `remove` with `insert` at an offset of the text it was made for. */
export interface Edit {
  at: number;
  remove: string;
  insert: string;
}

/** Edits in the order of the text, none touching another. */
export type Patch = readonly Edit[];

export function applyPatch(text: string, patch: Patch): string {
  let result = '';
  let from = 0;
  for (const { at, remove, insert } of patch) {
    if (at < from || text.slice(at, at + remove.length) !== remove)
      throw new RangeError('The text changed after this fix was offered.');
    result += text.slice(from, at) + insert;
    from = at + remove.length;
  }
  return result + text.slice(from);
}

/** The patch that takes the fixed text back to the original. */
export function invert(patch: Patch): Patch {
  let shift = 0;
  return patch.map(({ at, remove, insert }) => {
    const edit = { at: at + shift, remove: insert, insert: remove };
    shift += insert.length - remove.length;
    return edit;
  });
}

/**
 * The same patch, moved to where its words are after the text changed somewhere else. Null once
 * the change reached the words themselves, because then there is no exact way back.
 */
export function carry(patch: Patch, before: string, after: string): Patch | null {
  const most = Math.min(before.length, after.length);
  let head = 0;
  while (head < most && before[head] === after[head]) head++;
  let tail = 0;
  while (tail < most && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail++;

  const moved: Edit[] = [];
  let free = 0;
  for (const edit of patch) {
    let at = -1;
    if (edit.at + edit.remove.length <= head) at = edit.at;
    else if (edit.at >= before.length - tail) at = edit.at + after.length - before.length;
    // Among repeated words the common start and end overlap, and two edits could land on one place.
    if (at < free) return null;
    moved.push({ ...edit, at });
    free = at + edit.remove.length;
  }
  return moved;
}

/** Carries a patch through another one, edit by edit, so that words between two edits survive. */
export function carryThrough(patch: Patch, text: string, other: Patch): Patch | null {
  let carried: Patch | null = patch;
  let before = text;
  for (const edit of [...other].reverse()) {
    const after = applyPatch(before, [edit]);
    carried = carried && carry(carried, before, after);
    before = after;
  }
  return carried;
}
