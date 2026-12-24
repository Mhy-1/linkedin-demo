import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, CSSProperties, KeyboardEvent, PointerEvent, SyntheticEvent } from 'react';

import type { Check } from '../core/checks.ts';
import type { Patch } from '../core/patch.ts';
import { applyPatch } from '../core/patch.ts';
import { BEND_STRIPS, highestFlap } from '../paper/geometry.ts';
import { layoutSheet, LINE } from '../paper/layout.ts';
import { FoldMotion } from '../paper/motion.ts';
import { directionAt } from '../post.ts';
import type { Post } from '../post.ts';
import type { Lang, Words } from '../words.ts';
import { CreaseLabel, Face } from './Face.tsx';
import { useMarks } from './useMarks.ts';

interface Props {
  post: Post;
  /** Changes when another sheet, or another screen, is laid on the table. */
  sheetKey: string;
  lang: Lang;
  words: Words;
  active: number | null;
  onActive(index: number | null): void;
  onText(text: string): void;
  onFix(check: Check): void;
  field: React.RefObject<HTMLTextAreaElement | null>;
}

const REST_BEFORE_FOLD = 420;
const strips = Array.from({ length: BEND_STRIPS }, (_, index) => index);

export function Sheet({ post, sheetKey, lang, words, active, onActive, onText, onFix, field }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLDivElement>(null);
  const ink = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLSpanElement>(null);
  const notes = useRef<HTMLUListElement>(null);
  const handle = useRef<HTMLButtonElement>(null);
  const under = useRef<HTMLDivElement>(null);
  const motion = useRef<FoldMotion>(null);

  const [width, setWidth] = useState(0);
  const [flat, setFlat] = useState(true);
  const [opened, setOpened] = useState(true);
  const [arriving, setArriving] = useState(true);
  const [shownKey, setShownKey] = useState(sheetKey);
  const [caret, setCaret] = useState<number | null>(null);

  const { lines, cut } = post.reading;
  const layout = useMemo(
    () => (width ? layoutSheet(width, post.screen, lines.length, cut !== null) : null),
    [width, post.screen, lines.length, cut],
  );

  if (sheetKey !== shownKey) {
    setShownKey(sheetKey);
    setOpened(true);
    setArriving(true);
    setCaret(null);
  }

  // Writing past the cut needs the whole sheet, so it lies flat until the caret comes back up.
  const writingBelow = cut !== null && caret !== null && caret > cut.at;
  const open = cut === null || opened || writingBelow;
  const folded = cut !== null && !(flat && open);
  const drawing = useMarks(post, layout, folded, { sheet: front, ink, notes, more });

  useLayoutEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    observer.observe(element);
    setWidth(element.clientWidth);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const flap = under.current?.querySelector<HTMLElement>('.flap');
    const print = flap?.querySelector<HTMLElement>('.print');
    const shadow = stage.current?.querySelector<HTMLElement>('.shadow');
    const turn = front.current?.querySelector<HTMLElement>('.turn');
    if (!flap || !print || !shadow || !turn || !handle.current) return;
    const fold = new FoldMotion(
      {
        flap,
        print,
        shadow,
        turn,
        handle: handle.current,
        shades: Array.from(flap.querySelectorAll<HTMLElement>('.shade')),
        strips: Array.from(under.current?.querySelectorAll<HTMLElement>('.strip') ?? []),
      },
      setFlat,
    );
    motion.current = fold;
    return () => fold.stop();
  }, []);

  useLayoutEffect(() => {
    if (!layout) return;
    motion.current?.measure({
      sheetWidth: layout.width,
      front: layout.crease,
      flap: layout.height - layout.crease,
    });
  }, [layout]);

  useLayoutEffect(() => {
    motion.current?.turn(open, arriving);
  }, [open, arriving, layout]);

  useEffect(() => {
    if (!arriving || !layout) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(
      () => {
        setArriving(false);
        setOpened(false);
      },
      calm ? 0 : REST_BEFORE_FOLD,
    );
    return () => clearTimeout(timer);
  }, [arriving, layout, shownKey]);

  // A line pushed over the crease comes out on the other side.
  const hiddenLines = cut ? lines.length - cut.line - 1 : 0;
  const lastHidden = useRef({ key: sheetKey, hiddenLines });
  useLayoutEffect(() => {
    const before = lastHidden.current;
    lastHidden.current = { key: sheetKey, hiddenLines };
    const print = under.current?.querySelector('.print > div');
    const moved = Math.max(-3, Math.min(3, hiddenLines - before.hiddenLines));
    if (!print || !layout || before.key !== sheetKey || !moved || !folded) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    print.animate(
      [{ transform: `translateY(${-moved * LINE * layout.scale}px)` }, { transform: 'none' }],
      { duration: 260, easing: 'cubic-bezier(.16, 1, .3, 1)' },
    );
  }, [hiddenLines, sheetKey, layout, folded]);

  // The keyboard of a phone takes half the page. Keep the crease above it.
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const keep = () => {
      const crease = under.current?.getBoundingClientRect().top;
      if (crease === undefined || document.activeElement !== field.current) return;
      const over = crease + 56 - (viewport.offsetTop + viewport.height);
      if (over > 0) window.scrollBy({ top: over });
    };
    viewport.addEventListener('resize', keep);
    return () => viewport.removeEventListener('resize', keep);
  }, [field]);

  const follow = (event: SyntheticEvent<HTMLTextAreaElement>) => {
    const { selectionStart, selectionEnd, selectionDirection } = event.currentTarget;
    setCaret(selectionDirection === 'backward' ? selectionStart : selectionEnd);
  };
  const type = (event: ChangeEvent<HTMLTextAreaElement>) => {
    onText(event.currentTarget.value);
    setCaret(event.currentTarget.selectionEnd);
  };

  // The press takes the focus from the text, which can fold the sheet before the click arrives. So
  // the click turns what lay there when the finger came down, and one that ends a pull turns nothing.
  const press = useRef<{ open: boolean; from: number; seen: number; gain: number; moved: boolean; held: boolean } | null>(null);
  const grab = (event: PointerEvent<HTMLButtonElement>) => {
    press.current = null;
    if (event.button !== 0 || !layout || !motion.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const seen = motion.current.seen;
    // The hand has only the room below it, so the paper moves faster when that is not enough.
    const reach = Math.max(48, Math.min(window.innerHeight * 0.55, window.innerHeight - event.clientY - 24));
    const gain = Math.max(1, (layout.height - layout.crease - seen) / reach);
    press.current = { open, from: event.clientY, seen, gain, moved: false, held: true };
  };
  const pull = (event: PointerEvent<HTMLButtonElement>) => {
    const { current } = press;
    if (!current?.held) return;
    const distance = event.clientY - current.from;
    if (!current.moved && Math.abs(distance) < 5) return;
    current.moved = true;
    motion.current?.pull(current.seen + distance * current.gain);
  };
  const release = () => {
    const { current } = press;
    if (!current?.held) return;
    current.held = false;
    if (current.moved) setOpened(motion.current?.release() ?? false);
  };
  const toggle = () => {
    const pressed = press.current;
    press.current = null;
    if (pressed?.moved) return;
    const wasOpen = pressed?.open ?? open;
    setOpened(!wasOpen);
    if (wasOpen) field.current?.blur();
  };
  const turnByKey = (event: KeyboardEvent) => {
    press.current = null;
    if (event.key === 'ArrowDown') setOpened(true);
    else if (event.key === 'ArrowUp') setOpened(false);
    else return;
    event.preventDefault();
  };

  const show = useCallback(
    (check: Check) => {
      const element = field.current;
      if (!element) return;
      element.focus();
      element.setSelectionRange(...check.range);
    },
    [field],
  );

  const last = cut ? lines[cut.line] : undefined;
  const visible = post.text.slice(0, cut?.at);
  const face = layout && { text: post.text, screen: post.screen, lang, words, layout, checks: post.checks, drawing, active };
  // Room for the longest flap, so that nothing below moves while a folded post is being written. A
  // sheet that has just arrived covers what is below it for a moment, then folds and uncovers it.
  const roomFolded = layout ? layout.crease + highestFlap(layout.width) + (layout.margin ? 150 : 112) : 0;
  const spread = open && !arriving;
  const room = layout && cut && spread ? Math.max(roomFolded, layout.height + 96) : roomFolded;

  return (
    <section
      ref={stage}
      className="stage"
      aria-label={words.post}
      data-wide={layout && layout.margin > 0 ? '' : undefined}
      data-fold={cut === null ? 'none' : folded ? 'folded' : 'flat'}
      style={
        layout
          ? ({
              '--room': `${room}px`,
              '--scale': layout.scale,
              '--start': `${layout.start}px`,
              '--left': `${lang === 'ar' ? layout.width - layout.start - layout.column : layout.start}px`,
              '--column': `${layout.column / layout.scale}px`,
              '--margin': `${layout.margin}px`,
              '--top': `${layout.top}px`,
              '--crease': `${layout.crease}px`,
              '--height': `${layout.height}px`,
            } as CSSProperties)
          : undefined
      }
    >
      <div className="shadow" aria-hidden="true" />
      <div className="under" ref={under} aria-hidden="true" inert hidden={!folded}>
        <div className="flap">
          <div className="print">
            <div>{face && <Face {...face} />}</div>
          </div>
          <div className="shade deep" />
          <div className="shade near" />
          <div className="grain" />
        </div>
        {strips.map((index) => (
          <div key={index} className="strip" />
        ))}
      </div>

      <div className="front" ref={front}>
        <div className="grain" />
        {face && (
          <Face
            {...face}
            live={{
              ink,
              notes,
              reach: folded ? layout.crease : Infinity,
              onActive,
              onShow: show,
              onFix,
            }}
          />
        )}
        {last && folded && (
          <div className="lastLine post" dir={directionAt(post.text, last.start)} aria-hidden="true">
            {post.text.slice(last.start, Math.min(cut?.at ?? last.inkEnd, last.inkEnd)).trimEnd()}
            <span className="more" ref={more}>
              {words.more}
            </span>
          </div>
        )}
        <textarea
          ref={field}
          id="post"
          className="post"
          dir={post.text ? 'auto' : undefined}
          value={post.text}
          placeholder={words.placeholder}
          aria-label={words.post}
          aria-describedby="sheet-state"
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="sentences"
          onChange={type}
          onSelect={follow}
          onBlur={() => setCaret(null)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') event.currentTarget.blur();
          }}
        />
        <div className="turn" aria-hidden="true" />
        {cut && !folded && layout && (
          <>
            <div className="creaseMark" aria-hidden="true" />
            <CreaseLabel screen={post.screen} y={layout.crease + 3} />
          </>
        )}
      </div>

      <p id="sheet-state" className="unseen">
        {words.describe(visible, post.reading.count, cut === null || !folded)}
      </p>
      <button
        ref={handle}
        type="button"
        className="handle"
        hidden={!cut}
        aria-expanded={spread}
        aria-controls="post"
        data-open={spread || undefined}
        onPointerDown={grab}
        onPointerMove={pull}
        onPointerUp={release}
        onPointerCancel={release}
        onClick={toggle}
        onKeyDown={turnByKey}
      >
        <span className="tab">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 2.5v10M3.8 8.6 8 12.8l4.2-4.2" />
          </svg>
          {spread ? words.fold : words.open}
        </span>
      </button>
    </section>
  );
}

/**
 * Changes the text through the field, so the browser's own undo still knows about it. Returns
 * false when the browser will not do that, and the caller must set the text itself.
 */
export function patchField(field: HTMLTextAreaElement, patch: Patch): boolean {
  const [first] = patch;
  const last = patch.at(-1);
  if (!first || !last) return true;
  const fixed = applyPatch(field.value, patch);
  const end = last.at + last.remove.length;
  const insert = fixed.slice(first.at, fixed.length - (field.value.length - end));
  field.focus();
  field.setSelectionRange(first.at, end);
  document.execCommand(insert ? 'insertText' : 'delete', false, insert);
  return field.value === fixed;
}
