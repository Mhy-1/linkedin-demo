import type { Screen } from './core/cut.ts';
import { samples } from './samples.ts';

export const sheetIds = ['own', 'buried', 'borrowed', 'mixed'] as const;
export type SheetId = (typeof sheetIds)[number];

export interface Desk {
  sheet: SheetId;
  screen: Screen;
  texts: Record<SheetId, string>;
}

const KEY = 'fold:desk';

export function freshDesk(sheet: SheetId): Desk {
  return { sheet, screen: 'phone', texts: { own: '', ...samples } };
}

/** Anything may be in storage: an older version, another tab, a hand edit. Keep what makes sense. */
function readStored(stored: string | null): { sheet?: SheetId; screen?: Screen; texts: Partial<Desk['texts']> } {
  const kept: ReturnType<typeof readStored> = { texts: {} };
  if (!stored) return kept;
  try {
    const found: unknown = JSON.parse(stored);
    if (typeof found !== 'object' || found === null) return kept;
    const { sheet, screen, texts } = found as Record<string, unknown>;
    kept.sheet = sheetIds.find((id) => id === sheet);
    if (screen === 'phone' || screen === 'desktop') kept.screen = screen;
    if (typeof texts === 'object' && texts !== null)
      for (const id of sheetIds) {
        const text = (texts as Record<string, unknown>)[id];
        if (typeof text === 'string') kept.texts[id] = text;
      }
  } catch {
    return kept;
  }
  return kept;
}

export function parseDesk(stored: string | null, fallback: SheetId): Desk {
  const desk = freshDesk(fallback);
  const { sheet = desk.sheet, screen = desk.screen, texts } = readStored(stored);
  return { sheet, screen, texts: { ...desk.texts, ...texts } };
}

/**
 * Brings together what this tab holds and what another one has stored. `known` is what storage
 * held when this tab last looked: a text that still equals it was not touched here, so the other
 * tab's version wins. Returns the same object when nothing is new.
 */
export function mergeTexts(mine: Desk['texts'], known: Desk['texts'], theirs: Partial<Desk['texts']>): Desk['texts'] {
  const merged = { ...mine };
  let fresh = false;
  for (const id of sheetIds) {
    const text = theirs[id];
    if (text === undefined || text === mine[id] || mine[id] !== known[id]) continue;
    merged[id] = text;
    fresh = true;
  }
  return fresh ? merged : mine;
}

export function loadDesk(fallback: SheetId): Desk {
  try {
    return parseDesk(localStorage.getItem(KEY), fallback);
  } catch {
    return freshDesk(fallback);
  }
}

/** The texts another tab may have stored since. Empty when storage is empty, damaged or refused. */
export function storedTexts(): Partial<Desk['texts']> {
  try {
    return readStored(localStorage.getItem(KEY)).texts;
  } catch {
    return {};
  }
}

export function canStore(): boolean {
  try {
    localStorage.setItem(`${KEY}:try`, '');
    localStorage.removeItem(`${KEY}:try`);
    return true;
  } catch {
    return false;
  }
}

/** False when the browser refuses to keep the drafts. */
export function saveDesk(desk: Desk): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(desk));
    return true;
  } catch {
    return false;
  }
}

/** Calls back when another tab has written, or when this one returns from the browser's memory. */
export function onStored(callback: () => void): () => void {
  const written = (event: StorageEvent) => {
    if (event.key === KEY) callback();
  };
  addEventListener('storage', written);
  addEventListener('pageshow', callback);
  return () => {
    removeEventListener('storage', written);
    removeEventListener('pageshow', callback);
  };
}
