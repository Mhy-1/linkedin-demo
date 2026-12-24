import { useEffect, useMemo, useRef, useState } from 'react';

import type { Check } from './core/checks.ts';
import type { Screen } from './core/cut.ts';
import { invisibleMarks } from './core/direction.ts';
import { excerpt } from './core/graphemes.ts';
import { applyPatch } from './core/patch.ts';
import type { Patch } from './core/patch.ts';
import { sheetIds } from './drafts.ts';
import type { SheetId } from './drafts.ts';
import { lineBefore, readPost } from './post.ts';
import { samples } from './samples.ts';
import { Brand, ScreenShape } from './ui/Brand.tsx';
import { Note } from './ui/Face.tsx';
import { measureText } from './ui/measure.ts';
import { patchField, Sheet } from './ui/Sheet.tsx';
import { useDesk } from './useDesk.ts';
import { useFixes } from './useFixes.ts';
import { words as allWords } from './words.ts';
import type { Lang } from './words.ts';

const SOURCE = 'https://github.com/Mhy-1/linkedin-demo';
const screens: Screen[] = ['phone', 'desktop'];

/** What the line under the copy button says until the text changes again. */
type News = { text: string; said: string } | null;

export function App({ lang, onLang }: { lang: Lang; onLang(lang: Lang): void }) {
  const t = allWords[lang];
  const { desk, setDesk, kept } = useDesk(lang === 'ar' ? 'mixed' : 'buried');
  const [active, setActive] = useState<number | null>(null);
  const [news, setNews] = useState<News>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  const { sheet, screen } = desk;
  const text = desk.texts[sheet];
  const post = useMemo(() => readPost(text, screen, t.more, measureText), [text, screen, t.more]);
  const { count, cut, lines, state } = post.reading;
  const { last, remember, forget } = useFixes(sheet, text);

  const write = (next: string) => {
    setActive(null);
    setDesk((now) => ({ ...now, texts: { ...now.texts, [now.sheet]: next } }));
  };
  const lay = (id: SheetId) => {
    setActive(null);
    setNews(null);
    setDesk((now) => ({ ...now, sheet: id }));
    if (id === 'own') field.current?.focus();
  };

  const change = (patch: Patch) => {
    const result = applyPatch(text, patch);
    // On a phone, focusing the field would throw the keyboard over the sheet.
    const throughField = matchMedia('(pointer: fine)').matches ? field.current : null;
    if (!throughField || !patchField(throughField, patch)) write(result);
    throughField?.blur();
    return result;
  };
  const fix = (check: Check) => {
    if (!('fix' in check)) return;
    remember(check, check.fix);
    setNews({ text: change(check.fix), said: t.fixed(check) });
  };
  const undo = () => {
    if (!last) return;
    forget(last);
    setNews({ text: change(last.back), said: t.undone });
  };

  const copy = async () => {
    let done = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      field.current?.focus();
      field.current?.select();
      done = document.execCommand('copy');
    }
    setNews({ text, said: done ? t.copied(post.characters, invisibleMarks(text)) : t.copyFailed });
  };

  const fresh = news?.text === text ? news : null;
  const behind = cut ? post.checks.filter((check) => isBehind(check, cut.line, lines)).length : 0;
  const sameCut = cut !== null && post.readings.phone.cut?.at === post.readings.desktop.cut?.at;
  const headline = t.headline(count, state);

  return (
    <>
      <div className="field" aria-hidden="true" />
      <header className="bar">
        <a className="brand" href={lang === 'ar' ? '?lang=ar' : '/'}>
          <Brand />
          {lang === 'ar' ? 'طيّة' : 'Fold'}
        </a>
        <nav>
          <a href={SOURCE}>{t.source}</a>
          <button type="button" lang={lang === 'ar' ? 'en' : 'ar'} onClick={() => onLang(lang === 'ar' ? 'en' : 'ar')}>
            {t.other}
          </button>
        </nav>
      </header>

      <main>
        <div className="say">
          <h1>{headline}</h1>
          <p className="summary">
            {t.summary(count, screen, state)}
            {behind > 0 && <span className="behind"> {t.behind(behind)}</span>}
          </p>
        </div>

        <fieldset className="sheets">
          <legend className="unseen">{t.sheetList}</legend>
          {sheetIds.map((id) => (
            <label key={id}>
              <input type="radio" name="sheet" checked={sheet === id} onChange={() => lay(id)} />
              <span>{t.sheets[id]}</span>
            </label>
          ))}
          {sheet !== 'own' && text !== samples[sheet] && (
            <button type="button" className="quiet" onClick={() => write(samples[sheet])}>
              {t.restore}
            </button>
          )}
        </fieldset>

        <Sheet
          post={post}
          sheetKey={`${sheet} ${screen}`}
          lang={lang}
          words={t}
          active={active}
          onActive={setActive}
          onText={write}
          onFix={fix}
          field={field}
        />

        {post.checks.length > 0 && (
          <section className="noteList" aria-label={t.notes}>
            <ul>
              {post.checks.map((check, index) => (
                <li key={check.kind + index}>
                  <span className="place" dir="auto">
                    {excerpt(text.slice(...check.range), 30)}
                  </span>
                  <Note check={check} words={t} onShow={() => setActive(index)} onFix={fix} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="dock">
          <fieldset className="screens">
            <legend className="unseen">{t.screenList}</legend>
            {screens.map((id) => (
              <label key={id}>
                <input
                  type="radio"
                  name="screen"
                  checked={screen === id}
                  onChange={() => setDesk((now) => ({ ...now, screen: id }))}
                />
                <span>
                  <ScreenShape kind={id} />
                  <b>{t.screens[id]}</b>
                  <small>
                    {id !== screen && sameCut
                      ? t.same
                      : t.shows(post.readings[id].count, post.readings[id].state)}
                  </small>
                </span>
              </label>
            ))}
          </fieldset>
          <button type="button" className="copy" disabled={state === 'empty'} onClick={() => void copy()}>
            {t.copy}
          </button>
          <p className="news">
            <span role="status">{fresh?.said}</span>
            {!fresh && (kept ? t.length(post.characters) : t.unsaved)}
            {last && (
              <button type="button" onClick={undo}>
                {t.undo(last.check)}
              </button>
            )}
          </p>
        </div>
      </main>

      <footer>
        <p>
          {t.estimate} <a href={`${SOURCE}#where-the-fold-falls`}>{t.measured}</a>
        </p>
        <p>{t.fictional}</p>
      </footer>
      <Announcer say={`${headline} ${t.summary(count, screen, state)}`} />
    </>
  );
}

const isBehind = (check: Check, last: number, lines: Parameters<typeof lineBefore>[0]) =>
  check.kind !== 'opening-cut' && check.kind !== 'sentence-cut' && lineBefore(lines, check.range[0] + 1) > last;

/** Speaks once the typing pauses, not on every key. */
function Announcer({ say }: { say: string }) {
  const [said, setSaid] = useState('');
  const first = useRef(say);
  useEffect(() => {
    if (say === first.current) return;
    const timer = setTimeout(() => setSaid(say), 900);
    return () => clearTimeout(timer);
  }, [say]);
  return (
    <p className="unseen" aria-live="polite">
      {said}
    </p>
  );
}
