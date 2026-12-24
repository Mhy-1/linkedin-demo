import { useState } from 'react';

import type { Check } from './core/checks.ts';
import { applyPatch, carry, carryThrough, invert } from './core/patch.ts';
import type { Patch } from './core/patch.ts';
import type { SheetId } from './drafts.ts';

interface Fix {
  sheet: SheetId;
  check: Check;
  /** The way back, for exactly this text. */
  back: Patch;
  text: string;
}

const present = (fix: Fix | null): fix is Fix => fix !== null;

/**
 * Remembers how to take each fix back. The way back moves along while the text around it changes,
 * and is forgotten only when the fixed words themselves are edited.
 */
export function useFixes(sheet: SheetId, text: string) {
  const [fixes, setFixes] = useState<Fix[]>([]);

  if (fixes.some((fix) => fix.sheet === sheet && fix.text !== text))
    setFixes(
      fixes
        .map((fix) => {
          if (fix.sheet !== sheet) return fix;
          const back = carry(fix.back, fix.text, text);
          return back && { ...fix, back, text };
        })
        .filter(present),
    );

  const after = (patch: Patch, others: Fix[]) =>
    others
      .map((fix) => {
        if (fix.sheet !== sheet) return fix;
        const back = carryThrough(fix.back, text, patch);
        return back && { ...fix, back, text: applyPatch(text, patch) };
      })
      .filter(present);

  const last = fixes.findLast((fix) => fix.sheet === sheet);
  return {
    last,
    remember: (check: Check, patch: Patch) =>
      setFixes([...after(patch, fixes), { sheet, check, back: invert(patch), text: applyPatch(text, patch) }]),
    forget: (undone: Fix) => setFixes(after(undone.back, fixes.filter((fix) => fix !== undone))),
  };
}
