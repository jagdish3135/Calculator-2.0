// Pure calculator engine: no DOM. press(state, key) returns the next state.
export type Op = '+' | '-' | '*' | '/';
export type Key = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | Op | '=' | '%' | 'neg' | 'back' | 'clear';
// typing: user is entering `entry`; value: `entry` is computed (%, ±, reuse) so a digit starts fresh;
// result: `entry` is the answer of `=`; error: `error` holds the message.
export type Phase = 'typing' | 'value' | 'result' | 'error';
export interface State {
  readonly tokens: readonly string[]; // alternating number text and Op, e.g. ['2', '+', '3', '*']
  readonly entry: string; // current number text; '' right after an operator
  readonly phase: Phase;
  readonly expr: string; // expression line shown above the display
  readonly error: string;
}

export const MAX_DIGITS = 16;
export const ERR_DIV0 = "Can't divide by 0";
export const ERR_RANGE = 'Number too large';
export const initial: State = { tokens: [], entry: '0', phase: 'typing', expr: '', error: '' };

const OPS = new Set<string>(['+', '-', '*', '/']);
const isOp = (t: string | undefined): t is Op => t !== undefined && OPS.has(t);
const SYMBOL: Record<Op, string> = { '+': '+', '-': '−', '*': '×', '/': '÷' };

class CalcError extends Error {}

/** Rounds to 12 significant digits; exponent form for very large or tiny numbers. */
export function format(n: number): string {
  const r = Number(n.toPrecision(12));
  if (r === 0) return '0';
  if (Math.abs(r) >= 1e12 || Math.abs(r) < 1e-9) return r.toExponential();
  return String(r);
}

/** Evaluates number/op tokens with × ÷ before + −. Throws CalcError on ÷0 or overflow. */
function evaluate(tokens: readonly string[]): number {
  const nums: number[] = [Number(tokens[0])];
  const ops: Op[] = [];
  for (let i = 1; i + 1 < tokens.length; i += 2) {
    const op = tokens[i] as Op;
    const b = Number(tokens[i + 1]);
    if (op === '*' || op === '/') {
      if (op === '/' && b === 0) throw new CalcError(ERR_DIV0);
      const a = nums.pop()!;
      nums.push(op === '*' ? a * b : a / b);
    } else {
      ops.push(op);
      nums.push(b);
    }
  }
  let total = nums[0]!;
  ops.forEach((op, i) => (total = op === '+' ? total + nums[i + 1]! : total - nums[i + 1]!));
  if (!Number.isFinite(total)) throw new CalcError(ERR_RANGE);
  return total;
}

const complete = (tokens: readonly string[]) => (isOp(tokens.at(-1)) ? tokens.slice(0, -1) : tokens);
const clean = (entry: string) => {
  const t = entry.endsWith('.') ? entry.slice(0, -1) : entry;
  return Number(t) === 0 ? '0' : t;
};
const digits = (entry: string) => entry.replace(/[^0-9]/g, '').length;
const fail = (e: unknown): State => {
  if (!(e instanceof CalcError)) throw e;
  return { ...initial, entry: '', phase: 'error', error: e.message };
};

export function press(s: State, key: Key): State {
  if (s.phase === 'error' && !/^[0-9.]$|^clear$|^back$/.test(key)) return s;
  const fresh = s.phase === 'error' || s.phase === 'result';
  const base = fresh ? initial : s;

  try {
    if (/^[0-9]$/.test(key)) {
      if (s.phase === 'value' || fresh || base.entry === '') return { ...base, entry: key, phase: 'typing' };
      if (digits(base.entry) >= MAX_DIGITS) return s;
      const entry = base.entry === '0' ? key : base.entry === '-0' ? '-' + key : base.entry + key;
      return { ...base, entry, phase: 'typing' };
    }
    if (key === '.') {
      if (s.phase === 'value' || fresh || base.entry === '') return { ...base, entry: '0.', phase: 'typing' };
      return base.entry.includes('.') ? s : { ...base, entry: base.entry + '.' };
    }
    if (isOp(key)) {
      let tokens = s.phase === 'result' ? [s.entry] : [...s.tokens];
      if (s.phase !== 'result') {
        if (s.entry !== '') tokens.push(clean(s.entry));
        else if (isOp(tokens.at(-1))) tokens.pop();
        else if (!tokens.length) tokens.push('0');
      }
      tokens.push(key);
      evaluate(complete(tokens)); // surfaces ÷0 as soon as it is typed
      return { tokens, entry: '', phase: 'typing', expr: '', error: '' };
    }
    if (key === '=') {
      const tokens = complete(s.entry !== '' && s.phase !== 'result' ? [...s.tokens, clean(s.entry)] : s.tokens);
      if (tokens.length < 3) return s;
      const expr = tokens.map((t) => (isOp(t) ? SYMBOL[t] : t.replace('-', '−'))).join(' ') + ' =';
      return { tokens: [], entry: format(evaluate(tokens)), phase: 'result', expr, error: '' };
    }
    if (key === '%') {
      const x = Number(s.entry !== '' ? s.entry : format(evaluate(complete(s.tokens))));
      const op = s.phase === 'result' ? undefined : s.tokens.at(-1);
      const pct = op === '+' || op === '-' ? (evaluate(complete(s.tokens)) * x) / 100 : x / 100;
      return { ...s, tokens: s.phase === 'result' ? [] : s.tokens, entry: format(pct), phase: 'value' };
    }
    if (key === 'neg') {
      if (s.entry === '' || Number(s.entry) === 0) return s;
      const entry = s.entry.startsWith('-') ? s.entry.slice(1) : '-' + s.entry;
      return { ...s, entry, phase: s.phase === 'typing' ? 'typing' : 'value', expr: s.phase === 'result' ? '' : s.expr };
    }
    if (key === 'back') {
      if (s.phase === 'error') return initial;
      if (s.phase !== 'typing' || s.entry === '') return s;
      const entry = s.entry.slice(0, -1);
      return { ...s, entry: entry === '' || entry === '-' ? '0' : entry };
    }
    // clear: C clears the typed entry, AC clears everything
    return clearLabel(s) === 'C' ? { ...s, entry: '0' } : initial;
  } catch (e) {
    return fail(e);
  }
}

export const clearLabel = (s: State): 'C' | 'AC' => (s.phase === 'typing' && s.entry !== '' && s.entry !== '0' ? 'C' : 'AC');

/** Main display text: the error, the entry, or the running value after an operator. */
export function displayText(s: State): string {
  if (s.phase === 'error') return s.error;
  let text = s.entry;
  if (text === '') {
    try {
      text = format(evaluate(complete(s.tokens)));
    } catch {
      text = '0';
    }
  }
  return text.replace('-', '−');
}

/** Expression line: the finished expression after `=`, or the one being built. */
export function exprText(s: State): string {
  if (s.phase === 'result' || s.phase === 'error') return s.expr;
  return s.tokens.map((t) => (isOp(t) ? SYMBOL[t] : t.replace('-', '−'))).join(' ');
}

/** Sets the entry to a number from history; ignored unless it is a valid finite number. */
export function setEntry(s: State, text: string): State {
  if (!/^-?\d+(\.\d+)?(e[+-]\d+)?$/.test(text) || text.length > 32 || !Number.isFinite(Number(text))) return s;
  const base = s.phase === 'result' || s.phase === 'error' ? initial : s;
  return { ...base, entry: text, phase: 'value', expr: '', error: '' };
}
