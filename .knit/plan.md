# Calculator 2.0        Goal: a polished, animated calculator that replaces the old single-file one. Users: public visitors, phone and desktop, no login.

## Stories (the user's five features, plus the calculator they sit on)
- US-0 Calculator core: + − × ÷ with standard precedence (`2+3×4=` → 14); decimal point; ±; % (`50%` → 0.5, `50+10%` → 55); backspace; C/AC; `0.1+0.2` → 0.3; ÷0 shows "Can't divide by 0"; 16 digits typed, results rounded to 12 significant digits.
- US-1 **Unique number background:** digits and math symbols rise in 3 parallax layers.
  - It reacts to the calculator: every key pressed releases its glyph, which floats up from the key into the background; every `=` sends a ripple of numbers out from the display.
  - It is clearly visible around the panel; it pauses when the tab is hidden; there is an on-page pause button; it is still under reduced motion.
- US-2 **Animated keypad and display:** keys press in, then spring back; digits slide into the display; the result rolls in; errors shake. Nothing is lost at 10+ keys/s, and reduced motion means fades only.
- US-3 **Keyboard support:** digits, `. + - * / %`, Enter/`=`, Backspace, Escape (AC); the matching key flashes; Enter or Space after a click still means `=`.
- US-4 **History tape:** each `=` adds `expr = result` (newest first, max 50, saved in localStorage); click a row to reuse the result; Clear history; an empty state; works without storage.
- US-5 **Light/dark theme toggle:** follows the system first, the choice is remembered, no flash of the wrong theme, an animated switch; AA contrast in both themes.
- US-6 Access and phones: names contain the visible text ("AC, all clear"); the result is announced; 44 px targets; works at 360 px; enlarged text doesn't overlap.

## Look
"Glass over a numeral rain": a near-opaque rounded panel floating over rising digits.
Accents: teal for operators and results, amber for `=`, red for errors. System font with tabular digits. Light and dark themes come from one token set (`light-dark()`).
Digits, functions and operators have different key shapes, not just colours. Transitions stay under 200 ms; reduced motion means fades only.
Layout: one column on phones (history below the keypad); calculator and history side by side from 900 px. Built with Knit badge in the footer.

## Build
Vite + TypeScript (strict), no framework, no runtime dependencies. Static `dist/` on Vercel, security headers in `vercel.json`.
- `src/engine.ts`: pure `press(state, key) → state` with no DOM; the state holds `tokens` (numbers and ops), `entry` (typed text), `phase` (typing/result/error) and `expr` (expression line). Exports `format()`.
- `src/main.ts`: keypad clicks and keydown → `press`, then render the display, keypad label and announcer; it fires the background hooks.
- `src/background.ts`: about 30 drifting `aria-hidden` spans plus `burst(glyph, x, y)` and `ripple(x, y)`. Spawned glyphs come from a pool (max ~24 alive) and are recycled on `animationend`. CSS keyframes animate transform and opacity only.
- `src/history.ts`: validated localStorage (`calc2:history` = `[{e, r}]`) with an in-memory fallback, and renders the list.
- `src/theme.ts` + `public/theme.js`: the toggle and a pre-paint script that sets `data-theme` (`calc2:theme` = `light|dark`).
- `src/style.css`: tokens, layout, keys, display, history, background, reduced motion.
- Tests: Vitest on the engine and the history validation; one Playwright file for the core flow, keyboard, history, theme and axe, in Chromium only.

## Tasks
- [x] 1. Scaffold Vite + TS, Vitest, Playwright, vercel.json headers, .gitignore (all)
- [x] 2. Engine and unit tests (US-0)
- [x] 3. Markup, styles, light/dark toggle with theme.js, Built with Knit badge (US-5, US-6)
- [x] 4. Keypad, keyboard, display animations and announcer (US-2, US-3)
- [x] 5. Reactive number background with pause button (US-1)
- [x] 6. History tape with storage (US-4)
- [x] 7. E2E core flow and axe; review pass; quality card (all)
- [ ] 8. README, then go live on Vercel after approval

## Decisions
- User (2026-10-17): scope = the five features. The background must be unique and noticeable, so glyphs react: a key press floats its digit up, and `=` sends a ripple of numbers.
- Carried over from run 1 (parked on branch `knit-run-1`): precedence, the percent rules, 16 typed / 12 significant digits, history max 50, no analytics.
- Lessons from run 1 built in from the start:
  - track the last input type, so Enter or Space after a click means `=`;
  - names contain the visible text;
  - text-only zoom doesn't overlap;
  - keep focus when the history redraws;
  - background pause button.
- Deferred: repeat `=`, copy, paste, haptics, deleting a single history entry, offline.
- Badge CSS moved verbatim from the snippet's inline <style> into src/badge.css, so the CSP stays strict (style-src 'self').
