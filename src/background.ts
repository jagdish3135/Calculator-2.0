// Numeral rain behind the calculator, plus glyphs that react to key presses and results.
// CSS animates transform/opacity only; JS just sets numeric custom properties.
const GLYPHS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '−', '×', '÷', '=', '%', 'π', '√'];
const MAX_SPARKS = 24;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)]!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function set(el: HTMLElement, props: Record<string, string>) {
  for (const [k, v] of Object.entries(props)) el.style.setProperty(k, v);
}

export function initBackground(bg: HTMLElement) {
  const count = Math.round(Math.min(40, Math.max(18, (innerWidth * innerHeight) / 36000)));
  for (let i = 0; i < count; i++) {
    const layer = i % 7 === 0 ? 'near' : i % 2 ? 'mid' : 'far';
    const g = document.createElement('span');
    g.className = `glyph ${layer}`;
    g.textContent = pick(GLYPHS);
    const dur = layer === 'near' ? rand(16, 24) : layer === 'mid' ? rand(24, 34) : rand(34, 48);
    set(g, {
      '--x': `${rand(-2, 98).toFixed(1)}vw`,
      '--size': `${(layer === 'near' ? rand(5, 8) : layer === 'mid' ? rand(2.2, 3.6) : rand(1.1, 1.8)).toFixed(2)}rem`,
      '--blur': `${layer === 'far' ? 1 : layer === 'near' ? 1.5 : 0}px`,
      '--alpha': (layer === 'far' ? rand(0.5, 0.8) : rand(0.75, 1)).toFixed(2),
      '--rot': `${rand(-30, 30).toFixed(0)}deg`,
      '--dur': `${dur.toFixed(1)}s`,
      '--delay': `${(-rand(0, dur)).toFixed(1)}s`, // negative: the screen starts full
      '--sway': `${rand(4, 9).toFixed(1)}s`,
      '--still': rand(0.2, 1.1).toFixed(2),
    });
    bg.append(g);
  }

  const sync = () => bg.toggleAttribute('data-paused', document.hidden);
  document.addEventListener('visibilitychange', sync);
  sync();

  let live = 0;
  const spark = (glyph: string, x: number, y: number, props: Record<string, string>, ring = false) => {
    if (reduced.matches || bg.hasAttribute('data-user-paused') || live >= MAX_SPARKS) return;
    const s = document.createElement('span');
    s.className = ring ? 'spark ring' : 'spark';
    s.textContent = glyph;
    set(s, { '--sx': `${x.toFixed(0)}px`, '--sy': `${y.toFixed(0)}px`, '--rot': `${rand(-40, 40).toFixed(0)}deg`, ...props });
    live++;
    s.addEventListener('animationend', () => (s.remove(), live--), { once: true });
    bg.append(s);
  };

  return {
    /** A key press releases its glyph, which floats up from the key. */
    burst(glyph: string, x: number, y: number) {
      spark(glyph, x, y, { '--dx': `${rand(-60, 60).toFixed(0)}px`, '--size': `${rand(1.4, 2.4).toFixed(2)}rem` });
    },
    /** A result sends a ring of numbers outward from the display. */
    ripple(text: string, x: number, y: number) {
      const chars = [...text.replace(/[^0-9]/g, '')].concat(['=', '+', '×']);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const d = rand(140, 260);
        spark(chars[i % chars.length]!, x, y, {
          '--dx': `${(Math.cos(a) * d).toFixed(0)}px`,
          '--dy': `${(Math.sin(a) * d).toFixed(0)}px`,
          '--size': `${rand(1.2, 2).toFixed(2)}rem`,
        }, true);
      }
    },
    /** On-page pause (WCAG 2.2.2). Session only. */
    setPaused(paused: boolean) {
      bg.toggleAttribute('data-user-paused', paused);
    },
  };
}
