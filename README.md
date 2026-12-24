# Fold

**What is left of your post before someone taps "more"?** A feed shows the first lines and hides the rest, and writers guess where the cut falls. Fold shows it on the sheet itself: the paper folds at the line where the feed would cut, and everything below it goes behind. Add a line at the top, and the sentence you cared about slides over the crease and disappears.

[Open Fold](https://linkedin.lab.mdajam.com/) · [Read the engine](src/core) · [Inspect the tests](tests)

![A post on a white sheet, folded after its third line. The lower edge is pulled open and falls back. A new line typed at the top pushes the next one over the crease. On another sheet, letters faked with math symbols are turned back into real ones, and the post is copied.](demo.webp)

## Try it

1. The first sheet, **Buried point**, spends its three visible lines on a warm-up. The headline counts what is behind the fold.
2. Click the first line, delete it, and delete the next one. *We deleted seven of our eleven onboarding steps* comes up over the crease.
3. Pull the paper tab. The sheet follows your hand and falls back when you let go early. Pull it all the way down and it stays flat, with both creases marked: one for a phone, one for a desktop.
4. Choose **Borrowed letters** and press **Use real letters**. Undo it, then switch to **Desktop**: the same post is cut somewhere else, and other things now sit above the fold.
5. Choose **Arabic with English**, or open [the Arabic page](https://linkedin.lab.mdajam.com/?lang=ar). Its first line starts with an English word, so some readers would set the whole line the wrong way. Add the invisible mark, copy, and the page says which line carries it.

## Where the fold falls

Fold models one feed, LinkedIn's, and is not connected to it. There is no published rule for the cut, so this is what I used, where it comes from and how far I trust it. I did not sign in, which means **the feed itself was not measured**.

| What | Used here | Source | Certainty |
| --- | --- | --- | --- |
| Type | 14px on 21px lines, the system font, line breaks kept, long words split | Measured on 24 December 2026 on the public embed page of a post | High for the embed. The phone apps may differ. |
| Column | 356px on a phone, 521px on a desktop | The embed keeps 17px on each side. I applied that to a 390px phone and a 555px card. The card width is my assumption. | Medium |
| Lines shown | 3 on both | Read, not measured, and the sources disagree. Copies of the older feed markup saved in public repositories in 2024 and 2025 say three lines for posts with text or a picture, and two for some that carry a link card or another post. [Post Formatter](https://postformatter.com/blog/linkedin-see-more-cutoff/) (July 2026) says three. [Supergrow](https://www.supergrow.ai/tools/linkedin-post-preview) says five on a desktop for text alone, three with a picture, and two on a phone. [A browser extension](https://github.com/adamnroman/slop-filter/blob/main/src/sites/linkedin.js) written for the current markup (September 2026) notes text "clamped to two lines", which may mean comments. | Medium for a desktop, low for a phone |
| The link | "…more", at the end of the third line | Previews in other tools | Low |
| Direction | Each line follows its first strong letter | The embed gives a whole post one direction. I could not see how it treats a line that starts in another language, so the page says "some readers". | Low |

A blank line counts as a line. Pictures and link cards are not modelled, though some of these sources say they move the cut. All of this lives in [one small table](src/core/cut.ts), so a better measurement is a one-line change.

## Engineering decisions

| Design question | Implementation |
| --- | --- |
| Can the fold lose or repeat a character? | [The cut](src/core/cut.ts) is one offset into the text, always between two characters as people see them. Tests join the visible and hidden parts of 3,000 random posts, with emoji, diacritics, mixed directions and broken pairs, and get the post back each time. |
| How can line breaking be tested without a browser? | [The breaker](src/core/lines.ts) takes the measuring function as an argument. Unit tests give it one unit per character; the page gives it a canvas. Every candidate line is measured whole, because joined Arabic letters do not add up. |
| Does it agree with real browsers? | [A test](tests/e2e/lines.spec.ts) sets 16 posts in Chromium, WebKit and Firefox and compares every line. At the two widths the page uses, none of 318 lines differ. At 24 other widths, 2 of 1,449 differ in Chromium, none of 1,496 in WebKit and 15 of 1,459 in Firefox, which also breaks links at their slashes. Those figures are from macOS. |
| What may a check say? | Only what [the text and the cut](src/core/checks.ts) prove. There is no score and no advice about reach. |
| Can a fix damage the post? | [A fix is a patch](src/core/patch.ts) with an exact inverse, and it refuses a text that has changed. The way back [moves along](src/useFixes.ts) while you go on typing, until you edit the fixed words themselves. [Faked letters](src/core/letters.ts) are mapped one by one, so a real ℝ or an accent is left alone. |
| What if the page is open twice? | Each tab [saves only what it changed](src/useDesk.ts) and takes in the rest from the other. |
| How is the paper lit? | [One lamp](src/paper/geometry.ts) gives every shade from the angle of the paper: the bend, the underside with blue thrown back from the field, the shadow. Longer posts lean back further, so depth shows how much is hidden. It is CSS transforms on real text, with no WebGL, so nothing needs a fallback. |
| What does moving it cost? | [The motion](src/paper/motion.ts) writes to a few elements per frame and stops asking for frames when the paper is still. |
| Why does the text break the same at every size? | The post is set at feed size and [enlarged as a whole](src/paper/layout.ts). System fonts change their spacing with size, so a larger font would break elsewhere. |

## Limits

- The estimate uses your device's own system font. A reader with another phone may see the cut a word earlier or later.
- Characters are counted as people count them: a family emoji is one. The site may count it as several near the 3,000 limit.
- Faked letters means the mathematical alphabets. Circled letters and small capitals are not turned back.
- Thai, Khmer and other scripts that need a dictionary to break lines are not covered.
- WebKit breaks a line at the rare separator character U+2028 and the other engines do not. Fold does not treat it as a break.
- Words and sentences come from the browser's `Intl.Segmenter`, and browsers differ by a word or two around links.

Nothing you write leaves the browser. There are no network calls and no analytics. Drafts are kept in this browser's storage, and the page says so if it cannot keep them.

## Run locally

Use Node.js 22.12 or newer and npm.

```sh
npm ci
npm run dev
```

Add `?lang=ar` for Arabic, or `?only=sheet` for the sheet alone on its field.

## Verify

```sh
npm run check
npx playwright install chromium webkit firefox
npm run test:e2e
```

The check command runs ESLint, TypeScript, the unit tests and a production build. The Playwright suite runs the built page in three engines, at five widths and in both languages. [GitHub Actions](.github/workflows/ci.yml) runs the same on pull requests and on `main`.

Built with React, TypeScript and Vite. The typefaces are Special Gothic and Estedad. Their licenses are in [src/fonts](src/fonts).

## License

MIT
