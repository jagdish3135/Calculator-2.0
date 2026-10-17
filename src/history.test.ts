import { describe, expect, it } from 'vitest';
import { MAX, createHistory, parse } from './history';

function memoryStorage(initial?: string, throws = false): Storage {
  const data = new Map<string, string>(initial ? [['calc2:history', initial]] : []);
  return {
    getItem: (k) => (throws ? (() => { throw new Error('blocked'); })() : data.get(k) ?? null),
    setItem: (k, v) => { if (throws) throw new Error('full'); data.set(k, v); },
    removeItem: (k) => void data.delete(k),
    clear: () => data.clear(),
    key: () => null,
    length: 0,
  };
}

describe('US-4 history storage', () => {
  it('drops malformed or hostile entries on read', () => {
    const raw = JSON.stringify([
      { e: '2 + 3 =', r: '5' },
      { e: '<img src=x onerror=alert(1)>', r: '1' },
      { e: '1 + 1 =', r: '<script>' },
      { e: 3, r: '3' },
      { e: '1 + 1 =', r: '2', __proto__: { polluted: true } },
    ]);
    expect(parse(raw)).toEqual([{ e: '2 + 3 =', r: '5' }, { e: '1 + 1 =', r: '2' }]);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    for (const bad of [null, '', 'not json', '{"a":1}', 'x'.repeat(30_000)]) expect(parse(bad)).toEqual([]);
  });

  it('adds newest first, caps at 50 and persists', () => {
    const storage = memoryStorage();
    const h = createHistory(storage);
    for (let i = 0; i < 60; i++) h.add({ e: `${i} + 1 =`, r: String(i + 1) });
    expect(h.list()).toHaveLength(MAX);
    expect(h.list()[0]).toEqual({ e: '59 + 1 =', r: '60' });
    expect(createHistory(storage).list()).toHaveLength(MAX);
    h.clear();
    expect(createHistory(storage).list()).toEqual([]);
  });

  it('shortens very long expressions instead of dropping them', () => {
    const h = createHistory(memoryStorage());
    h.add({ e: '1 + '.repeat(80) + '1 =', r: '81' });
    expect(h.list()[0]!.e.startsWith('…')).toBe(true);
    expect(h.list()[0]!.e.length).toBe(200);
  });

  it('keeps working in memory when storage throws', () => {
    const h = createHistory(memoryStorage(undefined, true));
    h.add({ e: '2 + 2 =', r: '4' });
    expect(h.list()).toEqual([{ e: '2 + 2 =', r: '4' }]);
  });
});
