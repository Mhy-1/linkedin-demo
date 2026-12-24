import { StrictMode, useLayoutEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './App.tsx';
import './styles/fonts.css';
import './styles/page.css';
import './styles/sheet.css';
import { words } from './words.ts';
import type { Lang } from './words.ts';

const { documentElement: page } = document;

const langInAddress = (): Lang => (new URLSearchParams(location.search).get('lang') === 'ar' ? 'ar' : 'en');

function Root() {
  const [lang, setLang] = useState(langInAddress);

  useLayoutEffect(() => {
    page.lang = lang;
    page.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = words[lang].title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', words[lang].description);
  }, [lang]);

  useLayoutEffect(() => {
    const follow = () => setLang(langInAddress());
    addEventListener('popstate', follow);
    return () => removeEventListener('popstate', follow);
  }, []);

  const choose = (next: Lang) => {
    const address = new URL(location.href);
    if (next === 'ar') address.searchParams.set('lang', 'ar');
    else address.searchParams.delete('lang');
    history.pushState(null, '', address);
    setLang(next);
  };

  return <App lang={lang} onLang={choose} />;
}

const only = new URLSearchParams(location.search).get('only');
if (only) page.dataset.only = only;

// Safari on a phone zooms into any field set below 16px. The post keeps its real size instead;
// pinching still works there, because Safari does not let a page forbid it.
if (CSS.supports('-webkit-touch-callout', 'none'))
  document
    .querySelector('meta[name="viewport"]')
    ?.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover');

const root = document.getElementById('root');
if (root)
  createRoot(root).render(
    <StrictMode>
      <Root />
    </StrictMode>,
  );
