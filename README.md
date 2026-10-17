[![Built with Knit](https://jagdish3135.github.io/knit/badge.svg)](https://jagdish3135.github.io/knit/)

# Calculator 2.0

An animated calculator with a living number background. Digits and math symbols rise behind the glass panel in three
depth layers. Every key you press releases its digit into the background, and every result sends a ripple of numbers.

**Live:** https://calculator-2-umber.vercel.app

## Features
- **Reactive number background:** pauses when the tab is hidden, has a Motion button to pause it, and stays still when your system asks for reduced motion.
- **Animated keypad and display:** keys spring when pressed, digits slide in, results roll in, and errors shake.
- **Keyboard support:** `0-9 . + - * / %`, Enter or `=`, Backspace, and Escape (all clear).
- **History tape:** your last 50 calculations, saved in your browser. Click one to reuse its result.
- **Light and dark theme:** follows your system until you pick one, then remembers your choice.
- **Calculator rules:** standard precedence (`2 + 3 × 4 = 14`), percent (`50 + 10% = 55`), clear errors such as "Can't divide by 0", and results rounded to 12 significant digits (`0.1 + 0.2 = 0.3`).

## Run
```bash
npm install
npm run dev        # http://localhost:5173
```

## Test
```bash
npm test           # unit tests (engine, history validation)
npm run e2e        # Playwright: core flow, keyboard, history, theme, axe accessibility scan
```
The first e2e run may need `npx playwright install chromium`.

## Build and deploy
`npm run build` writes a static `dist/`. Vercel builds it from this repo. The security headers, including a strict
Content-Security-Policy, live in `vercel.json`. `npm run preview` serves `dist/` with those same headers on :4173.

Stack: Vite, TypeScript and plain CSS, with no runtime dependencies.
