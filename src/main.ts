import './style.css';
import './badge.css';
import { type Key, type State, clearLabel, displayText, exprText, initial, press, setEntry } from './engine';
import { initBackground } from './background';
import { createHistory } from './history';
import { initTheme } from './theme';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const display = $('display');
const valueEl = $('value');
const exprEl = $('expr');
const keys = $('keys');
const status = $('status');
const list = $<HTMLOListElement>('history-list');
const empty = $('history-empty');
const clearHistory = $<HTMLButtonElement>('history-clear');
const motionToggle = $<HTMLButtonElement>('motion-toggle');

const bg = initBackground($('bg'));
const history = createHistory();
initTheme($<HTMLButtonElement>('theme-toggle'));
let state: State = initial;

// ---------- Announcer: polite, only for results, errors and history actions ----------
let announceTimer = 0;
function announce(text: string) {
  status.textContent = '';
  clearTimeout(announceTimer);
  announceTimer = window.setTimeout(() => (status.textContent = text), 50);
}

// ---------- Display ----------
function restart(el: Element, cls: string) {
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth; // restart the CSS animation on every press
  el.classList.add(cls);
}

function render(prev: State, key: Key | null) {
  const text = displayText(state);
  const old = displayText(prev);
  display.dataset.phase = state.phase;
  exprEl.textContent = exprText(state);
  valueEl.style.setProperty('--chars', String(text.length));

  const span = document.createElement('span');
  const typedOne = state.phase === 'typing' && key !== null && /^[0-9.]$/.test(key) && text.length === old.length + 1 && text.startsWith(old);
  if (typedOne) {
    // only the new character slides in, so fast typing never waits on an animation
    span.className = 'digit-in';
    span.textContent = text.slice(-1);
    valueEl.replaceChildren(document.createTextNode(text.slice(0, -1)), span);
  } else {
    span.textContent = text;
    valueEl.replaceChildren(span);
    if (state !== prev && (state.phase === 'result' || key === null)) restart(span, 'result-in');
  }
  if (state.phase === 'error' && prev.phase !== 'error') restart(display, 'shake');

  const clear = keys.querySelector('[data-key="clear"]')!;
  const label = clearLabel(state);
  clear.querySelector('.lbl')!.textContent = label;
  clear.querySelector('.sr')!.textContent = label === 'C' ? ', clear entry' : ', all clear';
}

function center(el: Element) {
  const r = el.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2] as const;
}

function input(key: Key, source?: Element) {
  const prev = state;
  state = press(state, key);
  render(prev, key);
  const btn = source ?? keys.querySelector(`[data-key="${key}"]`);
  if (btn) {
    const [x, y] = center(btn);
    const glyph = key === 'back' ? '⌫' : (btn.querySelector('span[aria-hidden="true"], .lbl') ?? btn).textContent ?? '';
    if (glyph.trim()) bg.burst(glyph.trim(), x, y);
  }
  if (state.phase === 'result' && state !== prev) {
    renderHistory(history.add({ e: state.expr, r: state.entry }), true);
    announce('equals ' + displayText(state));
    const r = valueEl.getBoundingClientRect();
    bg.ripple(state.entry, r.right - 40, r.top + r.height / 2);
  } else if (state.phase === 'error' && prev.phase !== 'error') {
    announce(state.error);
  }
}

// ---------- Keypad and keyboard ----------
keys.addEventListener('click', (e) => {
  const btn = (e.target as Element).closest<HTMLButtonElement>('[data-key]');
  if (btn) input(btn.dataset.key as Key, btn);
});

// Track how focus arrived so Enter/Space after a mouse click mean "=" instead of re-pressing the focused key.
let lastInput: 'pointer' | 'keyboard' = 'pointer';
const focusedByPointer = new WeakSet<Element>();
addEventListener('pointerdown', () => (lastInput = 'pointer'), true);
addEventListener('focusin', (e) => {
  if (lastInput === 'pointer') focusedByPointer.add(e.target as Element);
  else focusedByPointer.delete(e.target as Element);
});

const KEYMAP: Record<string, Key> = { Enter: '=', '=': '=', Backspace: 'back', x: '*', X: '*', ',': '.' };
function flash(key: Key) {
  const btn = keys.querySelector(`[data-key="${key}"]`);
  if (!btn) return;
  btn.classList.add('is-pressed');
  setTimeout(() => btn.classList.remove('is-pressed'), 140);
}

addEventListener('keydown', (e) => {
  const target = e.target instanceof Element ? e.target : document.body;
  const pointerFocused = focusedByPointer.has(target);
  lastInput = 'keyboard';
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  const onControl = target.closest('button, a, input');

  if (e.key === ' ') {
    // Space activates a keyboard-focused control natively; after a click it would repeat the last key, so drop it.
    if (onControl && pointerFocused) e.preventDefault();
    return;
  }
  if (e.key === 'Enter' && onControl && !pointerFocused) return; // native activation of a Tab-focused control
  if (e.key === 'Escape') {
    const prev = state;
    state = initial;
    render(prev, null);
    flash('clear');
    return;
  }
  const key = KEYMAP[e.key] ?? (/^[0-9.+\-*/%]$/.test(e.key) ? (e.key as Key) : undefined);
  if (!key) return;
  e.preventDefault();
  flash(key);
  input(key);
});

// ---------- History ----------
function renderHistory(entries: readonly { e: string; r: string }[], added = false) {
  const hadFocus = list.contains(document.activeElement);
  const rows = entries.map((entry, i) => {
    const li = document.createElement('li');
    if (added && i === 0) li.className = 'is-new';
    const b = document.createElement('button');
    b.type = 'button';
    const ex = document.createElement('span');
    ex.className = 'h-expr';
    ex.textContent = entry.e;
    const res = document.createElement('span');
    res.className = 'h-result';
    res.textContent = entry.r.replace('-', '−');
    b.append(ex, res);
    b.addEventListener('click', () => {
      const prev = state;
      state = setEntry(state, entry.r);
      render(prev, null);
      announce('Reused ' + displayText(state));
    });
    li.append(b);
    return li;
  });
  list.replaceChildren(...rows);
  empty.hidden = entries.length > 0;
  clearHistory.disabled = entries.length === 0;
  if (hadFocus) (list.querySelector('button') ?? list).focus();
}
clearHistory.addEventListener('click', () => {
  history.clear();
  renderHistory([]);
  list.focus();
  announce('History cleared');
});
renderHistory(history.list());

// ---------- Motion toggle (pauses the background; hidden when the OS asks for reduced motion) ----------
motionToggle.addEventListener('click', () => {
  const on = motionToggle.getAttribute('aria-pressed') !== 'true';
  motionToggle.setAttribute('aria-pressed', String(on));
  bg.setPaused(!on);
});

render(initial, null);
