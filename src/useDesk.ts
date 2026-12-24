import { useCallback, useEffect, useRef, useState } from 'react';

import { canStore, loadDesk, mergeTexts, onStored, saveDesk, sheetIds, storedTexts } from './drafts.ts';
import type { Desk, SheetId } from './drafts.ts';

const PAUSE = 250;

/** The visitor's sheets, kept in this browser and shared fairly with other tabs of it. */
export function useDesk(fallback: SheetId) {
  const [desk, setDesk] = useState(() => loadDesk(fallback));
  const [kept, setKept] = useState(canStore);
  /** What storage holds, as far as this tab knows. */
  const known = useRef(desk);
  const unsaved = useRef<Desk | null>(null);

  const takeIn = useCallback(() => {
    const theirs = storedTexts();
    const before = known.current.texts;
    known.current = { ...known.current, texts: { ...before, ...theirs } };
    setDesk((now) => {
      const texts = mergeTexts(now.texts, before, theirs);
      return texts === now.texts ? now : { ...now, texts };
    });
  }, []);

  const save = useCallback(() => {
    const mine = unsaved.current;
    if (!mine) return;
    unsaved.current = null;
    const texts = mergeTexts(mine.texts, known.current.texts, storedTexts());
    const saved = saveDesk({ ...mine, texts });
    setKept(saved);
    if (saved) known.current = { ...mine, texts };
    if (texts !== mine.texts) setDesk((now) => ({ ...now, texts: mergeTexts(now.texts, mine.texts, texts) }));
  }, []);

  useEffect(() => {
    const { sheet, screen, texts } = known.current;
    const mine =
      desk.sheet !== sheet || desk.screen !== screen || sheetIds.some((id) => desk.texts[id] !== texts[id]);
    unsaved.current = mine ? desk : null;
    if (!mine) return;
    const timer = setTimeout(save, PAUSE);
    return () => clearTimeout(timer);
  }, [desk, save]);

  useEffect(() => {
    const stop = onStored(takeIn);
    addEventListener('pagehide', save);
    return () => {
      stop();
      removeEventListener('pagehide', save);
    };
  }, [takeIn, save]);

  return { desk, setDesk, kept };
}
