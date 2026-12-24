import type { Check } from './core/checks.ts';
import { CHARACTER_LIMIT } from './core/checks.ts';
import type { Screen } from './core/cut.ts';
import type { Mark } from './core/direction.ts';
import type { SheetId } from './drafts.ts';
import type { PostState } from './post.ts';

export type Lang = 'en' | 'ar';

const plurals = { en: new Intl.PluralRules('en'), ar: new Intl.PluralRules('ar') };
const number = new Intl.NumberFormat('en');
const n = (value: number) => number.format(value);

const some = (value: number, one: string, many: string) =>
  `${n(value)} ${plurals.en.select(value) === 'one' ? one : many}`;

/** Arabic counts one, two, a few and many things with four different forms. */
const adad = (value: number, one: string, two: string, few: string, many: string, hundreds = many) => {
  switch (plurals.ar.select(value)) {
    case 'one':
      return one;
    case 'two':
      return two;
    case 'few':
      return `${n(value)} ${few}`;
    case 'many':
      return `${n(value)} ${many}`;
    default:
      return `${n(value)} ${hundreds}`;
  }
};
const kalimat = (value: number) => adad(value, 'كلمة واحدة', 'كلمتان', 'كلمات', 'كلمة');
const huruf = (value: number) => adad(value, 'حرف واحد', 'حرفان', 'أحرف', 'حرفًا', 'حرف');

export interface Count {
  shown: number;
  hidden: number;
}

export interface Words {
  title: string;
  description: string;
  other: string;
  source: string;
  /** The link at the cut, with the space the feed keeps before it. */
  more: string;
  author: string;
  role: string;
  placeholder: string;
  post: string;
  sheets: Record<SheetId, string>;
  sheetList: string;
  restore: string;
  headline(count: Count, state: PostState): string;
  summary(count: Count, screen: Screen, state: PostState): string;
  behind(marks: number): string;
  screens: Record<Screen, string>;
  screenList: string;
  shows(count: Count, state: PostState): string;
  /** For the other screen, when it cuts at the very same character. */
  same: string;
  open: string;
  fold: string;
  copy: string;
  copyFailed: string;
  length(characters: number): string;
  copied(characters: number, marks: readonly Mark[]): string;
  notes: string;
  note(check: Check): string;
  fix(check: Check): string;
  fixed(check: Check): string;
  undo(check: Check): string;
  undone: string;
  unsaved: string;
  estimate: string;
  measured: string;
  fictional: string;
  describe(visible: string, count: Count, flat: boolean): string;
}

const en: Words = {
  title: 'Fold: what is left of your post before someone taps more',
  description:
    'Write a post on a sheet of paper. It folds at the line where a feed would cut it, on a phone and on a desktop.',
  other: 'العربية',
  source: 'Source',
  more: '\u00A0…more',
  author: 'Lina Haddad',
  role: 'Product designer',
  placeholder: 'Write or paste your post here.',
  post: 'Your post',
  sheets: {
    own: 'Write your own',
    buried: 'Buried point',
    borrowed: 'Borrowed letters',
    mixed: 'Arabic with English',
  },
  sheetList: 'What is on the sheet',
  restore: 'Restore the sample',
  headline: ({ hidden }, state) => {
    if (state === 'empty') return 'A clean sheet.';
    if (state === 'whole') return 'Nothing is behind the fold.';
    if (hidden === 0) return 'The end is behind the fold.';
    return `${some(hidden, 'word is', 'words are')} behind the fold.`;
  },
  summary: ({ shown, hidden }, screen, state) => {
    const where = screen === 'phone' ? 'A phone' : 'A desktop';
    if (state === 'empty') return 'Write a post on it, and it folds where the feed would cut.';
    if (state === 'whole') return `${where} shows all of it, without a tap.`;
    return `${where} shows ${n(shown)} of your ${n(shown + hidden)} words. The rest waits for a tap on “more”.`;
  },
  behind: (marks) => `${some(marks, 'more pencil mark is', 'more pencil marks are')} behind the fold.`,
  screens: { phone: 'Phone', desktop: 'Desktop' },
  screenList: 'Where it is read',
  shows: ({ shown }, state) =>
    state === 'empty' ? 'No words yet' : state === 'whole' ? 'All of it shows' : some(shown, 'word shows', 'words show'),
  same: 'Same cut here',
  open: 'Pull to read the rest',
  fold: 'Fold it again',
  copy: 'Copy the post',
  copyFailed: 'This browser did not allow the copy. The text is selected, so you can copy it yourself.',
  length: (characters) =>
    `${n(characters)} of ${n(CHARACTER_LIMIT)} characters` +
    (characters > CHARACTER_LIMIT ? `, ${n(characters - CHARACTER_LIMIT)} too many` : ''),
  copied: (characters, marks) => {
    const base = `Copied ${some(characters, 'character', 'characters')}, exactly as on the sheet.`;
    if (marks.length === 0) return base;
    const lines = [...new Set(marks.map((mark) => mark.line))];
    const where = `${lines.length === 1 ? 'line' : 'lines'} ${lines.join(', ')}`;
    return marks.length === 1
      ? `${base} One is invisible: a direction mark in ${where}.`
      : `${base} ${n(marks.length)} are invisible: direction marks in ${where}.`;
  },
  notes: 'Pencil marks',
  note: (check) => {
    switch (check.kind) {
      case 'opening-cut':
        return `Your opening runs past the fold. Its last ${some(check.hiddenCharacters, 'character is', 'characters are')} behind it.`;
      case 'sentence-cut':
        return 'The fold falls inside a sentence.';
      case 'link-shown':
        return check.count === 1 ? 'A link sits above the fold.' : `${n(check.count)} links sit above the fold.`;
      case 'hashtags-shown':
        return check.count === 1 ? 'A hashtag sits above the fold.' : `${n(check.count)} hashtags sit above the fold.`;
      case 'faked-letters':
        return `${n(check.count)} letters here are math symbols. A screen reader may spell them out one by one.`;
      case 'direction-flip':
        return check.starts === 'ltr'
          ? 'This line starts with a left-to-right word, so some readers will set all of it that way.'
          : 'This line starts with a right-to-left word, so some readers will set all of it that way.';
      case 'wall':
        return `${n(check.lines)} lines without a break.`;
      case 'too-long':
        return `${some(check.over, 'character', 'characters')} over the limit of ${n(CHARACTER_LIMIT)}.`;
    }
  },
  fix: (check) => (check.kind === 'faked-letters' ? 'Use real letters' : 'Add an invisible mark'),
  fixed: (check) =>
    check.kind === 'faked-letters'
      ? `${n(check.count)} letters are real letters again.`
      : 'The line now starts with an invisible direction mark.',
  undo: (check) => (check.kind === 'faked-letters' ? 'Undo real letters' : 'Undo the invisible mark'),
  undone: 'Undone. Those words are as they were.',
  unsaved: 'This browser does not keep drafts. Copy your post before you leave.',
  estimate:
    'The fold is an estimate of where LinkedIn cuts a post: three lines, in the type of its public posts as measured in December 2026.',
  measured: 'How it was measured',
  fictional: 'The name and the sample posts are fictional. Your drafts stay in this browser.',
  describe: (visible, { hidden }, flat) =>
    flat
      ? 'The sheet lies flat and shows the whole post.'
      : `The sheet is folded. The reader sees: ${visible} ${some(hidden, 'word is', 'words are')} folded behind it.`,
};

const ar: Words = {
  title: 'طيّة: ما يبقى من منشورك قبل أن يضغط القارئ «المزيد»',
  description: 'اكتب منشورك على ورقة، فتنطوي عند السطر الذي يقطعه الموجز، على الجوال وعلى الكمبيوتر.',
  other: 'English',
  source: 'الكود',
  more: '\u00A0…المزيد',
  author: 'لينا حداد',
  role: 'مصممة منتجات',
  placeholder: 'اكتب منشورك هنا أو الصقه.',
  post: 'منشورك',
  sheets: {
    own: 'اكتب منشورك',
    buried: 'فكرة مدفونة',
    borrowed: 'حروف مستعارة',
    mixed: 'عربي مع إنجليزي',
  },
  sheetList: 'ما على الورقة',
  restore: 'أعد النص الأصلي',
  headline: ({ hidden }, state) => {
    if (state === 'empty') return 'ورقة بيضاء.';
    if (state === 'whole') return 'لا شيء خلف الطيّة.';
    if (hidden === 0) return 'النهاية خلف الطيّة.';
    return `${kalimat(hidden)} خلف الطيّة.`;
  },
  summary: ({ shown, hidden }, screen, state) => {
    const where = screen === 'phone' ? 'على الجوال' : 'على الكمبيوتر';
    if (state === 'empty') return 'اكتب عليها منشورك، وستنطوي حيث يقطعه الموجز.';
    if (state === 'whole') return `يظهر كاملًا ${where}، بلا ضغطة.`;
    return `يظهر ${where} ${n(shown)} من أصل ${kalimat(shown + hidden)}، والباقي ينتظر ضغطة على «المزيد».`;
  },
  behind: (marks) =>
    `${adad(marks, 'ملاحظة أخرى', 'ملاحظتان أخريان', 'ملاحظات أخرى', 'ملاحظة أخرى')} بالقلم خلف الطيّة.`,
  screens: { phone: 'الجوال', desktop: 'الكمبيوتر' },
  screenList: 'أين يُقرأ',
  shows: ({ shown }, state) =>
    state === 'empty' ? 'لا كلمات بعد' : state === 'whole' ? 'يظهر كاملًا' : `تظهر ${kalimat(shown)}`,
  same: 'القطع نفسه هنا',
  open: 'اسحب لتقرأ الباقي',
  fold: 'اطوِ الورقة',
  copy: 'انسخ المنشور',
  copyFailed: 'لم يسمح المتصفح بالنسخ. النص محدد الآن، فانسخه بنفسك.',
  length: (characters) =>
    `${n(characters)} من ${n(CHARACTER_LIMIT)} حرف` +
    (characters > CHARACTER_LIMIT ? `، بزيادة ${huruf(characters - CHARACTER_LIMIT)}` : ''),
  copied: (characters, marks) => {
    const base = `نُسخ ${huruf(characters)} كما على الورقة تمامًا.`;
    if (marks.length === 0) return base;
    const lines = [...new Set(marks.map((mark) => mark.line))];
    const where = `${lines.length === 1 ? 'السطر' : 'الأسطر'} ${lines.join('، ')}`;
    return `${base} منها ${adad(marks.length, 'علامة اتجاه واحدة لا تُرى', 'علامتا اتجاه لا تُريان', 'علامات اتجاه لا تُرى', 'علامة اتجاه لا تُرى')} في ${where}.`;
  },
  notes: 'ملاحظات بالقلم',
  note: (check) => {
    switch (check.kind) {
      case 'opening-cut':
        return `افتتاحيتك أطول مما يظهر، وبقي منها خلف الطيّة ${huruf(check.hiddenCharacters)}.`;
      case 'sentence-cut':
        return 'الطيّة تقع وسط جملة.';
      case 'link-shown':
        return `فوق الطيّة ${adad(check.count, 'رابط', 'رابطان', 'روابط', 'رابطًا', 'رابط')}.`;
      case 'hashtags-shown':
        return `فوق الطيّة ${adad(check.count, 'وسم', 'وسمان', 'وسوم', 'وسمًا', 'وسم')}.`;
      case 'faked-letters':
        return `هنا ${huruf(check.count)} من رموز الرياضيات، وقد يتهجّاها قارئ الشاشة واحدًا واحدًا.`;
      case 'direction-flip':
        return check.starts === 'ltr'
          ? 'يبدأ السطر بكلمة إنجليزية، فقد يُعرض كله من اليسار إلى اليمين.'
          : 'يبدأ السطر بكلمة عربية، فقد يُعرض كله من اليمين إلى اليسار.';
      case 'wall':
        return `${adad(check.lines, 'سطر', 'سطران', 'أسطر', 'سطرًا', 'سطر')} بلا فاصل.`;
      case 'too-long':
        return `يزيد ${huruf(check.over)} على الحد، وهو ${n(CHARACTER_LIMIT)}.`;
    }
  },
  fix: (check) => (check.kind === 'faked-letters' ? 'أعدها حروفًا عادية' : 'أضف علامة لا تُرى'),
  fixed: (check) =>
    check.kind === 'faked-letters' ? 'عادت الحروف حروفًا عادية.' : 'صار السطر يبدأ بعلامة اتجاه لا تُرى.',
  undo: (check) => (check.kind === 'faked-letters' ? 'تراجع عن الحروف العادية' : 'تراجع عن العلامة'),
  undone: 'رجعت الكلمات كما كانت.',
  unsaved: 'هذا المتصفح لا يحفظ المسودات. انسخ منشورك قبل أن تغادر.',
  estimate:
    'موضع الطيّة تقدير لمكان قطع المنشور في LinkedIn: ثلاثة أسطر، بخط منشوراته العامة كما قيس في ديسمبر 2026.',
  measured: 'كيف قيس',
  fictional: 'الاسم والمنشورات الجاهزة من الخيال، ومسوداتك تبقى في هذا المتصفح.',
  describe: (visible, { hidden }, flat) =>
    flat
      ? 'الورقة مفرودة ويظهر المنشور كاملًا.'
      : `الورقة مطوية. يرى القارئ: ${visible} وخلف الطيّة ${kalimat(hidden)}.`,
};

export const words: Record<Lang, Words> = { en, ar };
