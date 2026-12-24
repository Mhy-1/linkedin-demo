import type { Ref } from 'react';

import type { Check } from '../core/checks.ts';
import type { Screen } from '../core/cut.ts';
import type { Lang, Words } from '../words.ts';
import type { Layout } from '../paper/layout.ts';
import { ScreenShape } from './Brand.tsx';
import type { Drawing } from './useMarks.ts';

interface Props {
  text: string;
  screen: Screen;
  lang: Lang;
  words: Words;
  layout: Layout;
  checks: readonly Check[];
  drawing: Drawing;
  active: number | null;
  /** The copy on the flap is only a picture of the text. */
  live?: {
    ink: Ref<HTMLDivElement>;
    notes: Ref<HTMLUListElement>;
    /** Notes from this height on are folded away. */
    reach: number;
    onActive(index: number | null): void;
    onShow(check: Check): void;
    onFix(check: Check): void;
  };
}

/** Everything printed or pencilled on the sheet, laid out flat. Both sides of the crease show it. */
export function Face({ text, screen, lang, words, layout, checks, drawing, active, live }: Props) {
  return (
    <>
      <p className="author">
        <Portrait />
        <span>
          <b>{words.author}</b>
          {words.role}
        </span>
      </p>
      <div className="ink post" ref={live?.ink} dir="auto" aria-hidden="true">
        {text}
      </div>
      {drawing.other && (
        <CreaseLabel screen={screen === 'phone' ? 'desktop' : 'phone'} y={drawing.other.y} />
      )}
      <svg className="pencil" width={layout.width} height={layout.height} aria-hidden="true">
        {drawing.other && (
          <g className="otherCrease">
            <path d={`M0 ${drawing.other.y}H${layout.width}`} />
            <path className="lit" d={`M0 ${drawing.other.y + 1}H${layout.width}`} />
            <path className="notch" d={`M${drawing.other.x} ${drawing.other.y - 5}v10`} />
          </g>
        )}
        {drawing.strokes.map(({ check, paths }) => (
          <g key={check} className="mark" data-active={active === check || undefined}>
            {paths.map((d) => (
              <path key={d} d={d} />
            ))}
          </g>
        ))}
      </svg>
      {layout.margin > 0 && (
        <ul className="notes" data-crowded={drawing.crowded || undefined} ref={live?.notes} aria-label={live && words.notes} lang={lang}>
          {checks.map((check, index) => {
            const top = drawing.notes[index];
            const away = live !== undefined && top !== undefined && top >= live.reach;
            return (
              <li
                key={check.kind + index}
                style={{ transform: `translateY(${top ?? 0}px)` }}
                data-active={active === index || undefined}
                inert={away}
                onPointerEnter={() => live?.onActive(index)}
                onPointerLeave={() => live?.onActive(null)}
              >
                <Note check={check} words={words} onShow={live?.onShow} onFix={live?.onFix} />
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

/** Says which screen a crease belongs to, in the margin where it leaves the sheet. */
export function CreaseLabel({ screen, y }: { screen: Screen; y: number }) {
  return (
    <span className="creaseLabel" style={{ top: y }} aria-hidden="true">
      <ScreenShape kind={screen} />
    </span>
  );
}

interface NoteProps {
  check: Check;
  words: Words;
  onShow?: (check: Check) => void;
  onFix?: (check: Check) => void;
}

export function Note({ check, words, onShow, onFix }: NoteProps) {
  return (
    <>
      <button type="button" className="noteText" onClick={() => onShow?.(check)}>
        {words.note(check)}
      </button>
      {'fix' in check && (
        <button type="button" className="noteFix" onClick={() => onFix?.(check)}>
          {words.fix(check)}
        </button>
      )}
    </>
  );
}

function Portrait() {
  return (
    <svg className="portrait" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="20" fill="#dfe4ee" />
      <path d="M20 9.5a7 7 0 0 1 7 7c0 4.6-3 8.4-7 8.4s-7-3.8-7-8.4a7 7 0 0 1 7-7Z" fill="#aab4c8" />
      <path d="M6.2 34.4C8.6 29.6 13.6 27 20 27s11.4 2.6 13.8 7.4A20 20 0 0 1 20 40a20 20 0 0 1-13.8-5.6Z" fill="#aab4c8" />
    </svg>
  );
}
