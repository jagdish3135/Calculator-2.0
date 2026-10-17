import { describe, expect, it } from 'vitest';
import { ERR_DIV0, ERR_RANGE, type Key, type State, clearLabel, displayText, exprText, format, initial, press, setEntry } from './engine';

// '7+5=' -> keys; n = ±, b = backspace, c = C/AC
const keys = (seq: string): Key[] =>
  [...seq].map((ch) => ({ n: 'neg', b: 'back', c: 'clear', x: '*' }[ch] ?? ch) as Key);
const run = (seq: string, from: State = initial) => keys(seq).reduce(press, from);
const show = (seq: string) => displayText(run(seq));

describe('US-0 arithmetic', () => {
  it.each([
    ['7+5=', '12'],
    ['9-4=', '5'],
    ['6*7=', '42'],
    ['8/2=', '4'],
    ['2+3*4=', '14'],
    ['10-2-3=', '5'],
    ['8/4/2=', '1'],
    ['2*3+4*5=', '26'],
    ['5+-2=', '3'],
    ['0.1+0.2=', '0.3'],
    ['1.1*3=', '3.3'],
    ['1/3=', '0.333333333333'],
  ])('%s -> %s', (seq, out) => expect(show(seq)).toBe(out));

  it('shows the running value after an operator', () => {
    expect(show('12*3+')).toBe('36');
    expect(exprText(run('12*3+'))).toBe('12 × 3 +');
  });
  it('a result is the first operand of the next operator; a digit starts fresh', () => {
    expect(show('2+3=*4=')).toBe('20');
    expect(show('2+3=7')).toBe('7');
  });
  it('expression line after = shows operands as typed', () => {
    expect(exprText(run('5+3='))).toBe('5 + 3 =');
    expect(exprText(run('1.0000000000001-1='))).toBe('1.0000000000001 − 1 =');
  });
  it('= with nothing to compute does nothing', () => {
    expect(run('5=')).toEqual(run('5'));
    expect(show('5+3==')).toBe('8');
  });
});

describe('US-0 editing', () => {
  it('decimal point', () => {
    expect(show('3.5')).toBe('3.5');
    expect(show('.')).toBe('0.');
    expect(show('3..5')).toBe('3.5');
    expect(show('00')).toBe('0');
  });
  it('± sign', () => {
    expect(show('12n')).toBe('−12');
    expect(show('12nn')).toBe('12');
    expect(show('n')).toBe('0');
    expect(show('5n+8=')).toBe('3');
  });
  it('percent', () => {
    expect(show('50%')).toBe('0.5');
    expect(show('50+10%=')).toBe('55');
    expect(show('50-10%=')).toBe('45');
    expect(show('50x10%=')).toBe('5');
  });
  it('backspace', () => {
    expect(show('123b')).toBe('12');
    expect(show('1b')).toBe('0');
    expect(show('5+3=b')).toBe('8');
  });
  it('C clears the entry, AC clears all', () => {
    expect(clearLabel(initial)).toBe('AC');
    expect(clearLabel(run('8'))).toBe('C');
    expect(show('8+4c=')).toBe('8');
    expect(exprText(run('8+4c'))).toBe('8 +');
    expect(run('8+4cc')).toEqual(initial);
  });
  it('caps typing at 16 digits', () => {
    expect(show('12345678901234567890')).toBe('1234567890123456');
  });
});

describe('US-0 errors and formatting', () => {
  it('division by zero', () => {
    expect(show('5/0=')).toBe(ERR_DIV0);
    expect(show('5/0+')).toBe(ERR_DIV0);
    expect(run('5/0=').phase).toBe('error');
  });
  it('error ignores operators and recovers on a digit or AC', () => {
    expect(run('5/0=+=%n')).toEqual(run('5/0='));
    expect(show('5/0=7')).toBe('7');
    expect(run('5/0=c')).toEqual(initial);
  });
  it('overflow', () => expect(show('9999999999999999*9999999999999999*9999999999999999*9999999999999999*9999999999999999*9999999999999999*9999999999999999*9999999999999999*9999999999999999*9999999999999999*9999999999999999*9999999999999999*9999999999999999*9999999999999999*9999999999999999*9999999999999999*9999999999999999*9999999999999999*9999999999999999*9999999999999999=')).toBe(ERR_RANGE));
  it.each([
    [0.1 + 0.2, '0.3'],
    [-0, '0'],
    [1e12, '1e+12'],
    [123456789012, '123456789012'],
    [1.23e20, '1.23e+20'],
    [1e-14, '1e-14'],
  ])('format(%d) -> %s', (n, out) => expect(format(n)).toBe(out));
});

describe('setEntry (history reuse)', () => {
  it('accepts valid numbers and rejects anything else', () => {
    expect(displayText(setEntry(run('5+'), '12'))).toBe('12');
    expect(show('5+') && displayText(press(setEntry(run('5+'), '12'), '='))).toBe('17');
    for (const bad of ['', 'abc', '<img src=x onerror=alert(1)>', 'Infinity', 'NaN', '0x10', '1e400', '1'.repeat(40)])
      expect(setEntry(run('5'), bad)).toEqual(run('5'));
  });
});
