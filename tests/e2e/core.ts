import { breakLines } from '../../src/core/lines.ts';
import { measureText, POST_FONT, TAB_STOP } from '../../src/ui/measure.ts';

declare global {
  interface Window {
    foldCore: { breakLines: typeof breakLines; measureText: typeof measureText; POST_FONT: string; TAB_STOP: number };
  }
}

window.foldCore = { breakLines, measureText, POST_FONT, TAB_STOP };
