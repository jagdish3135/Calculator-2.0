// History tape: validated localStorage with an in-memory fallback.
export interface Entry {
  e: string; // expression, e.g. "2 + 3 ="
  r: string; // result, e.g. "5"
}
const KEY = 'calc2:history';
export const MAX = 50;
const EXPR = /^…?[0-9.e+\-−×÷ =]{1,200}$/;
const RESULT = /^-?\d+(\.\d+)?(e[+-]\d+)?$/;

/** Parses stored text; drops anything that isn't a well-formed entry. */
export function parse(raw: string | null): Entry[] {
  if (!raw || raw.length > 20_000) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data
      .filter((x): x is Entry => typeof x?.e === 'string' && typeof x?.r === 'string' && EXPR.test(x.e) && RESULT.test(x.r))
      .slice(0, MAX)
      .map(({ e, r }) => ({ e, r }));
  } catch {
    return [];
  }
}

export function createHistory(storage: Storage | null = safeStorage()) {
  let list = parse(read(storage));
  const save = () => {
    try {
      storage?.setItem(KEY, JSON.stringify(list));
    } catch {
      /* full or blocked: keep the in-memory list */
    }
  };
  return {
    list: () => list,
    add(entry: Entry) {
      const e = entry.e.length > 200 ? '…' + entry.e.slice(-199) : entry.e;
      if (!EXPR.test(e) || !RESULT.test(entry.r)) return list;
      list = [{ e, r: entry.r }, ...list].slice(0, MAX);
      save();
      return list;
    },
    clear() {
      list = [];
      save();
    },
  };
}

function safeStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function read(storage: Storage | null): string | null {
  try {
    return storage?.getItem(KEY) ?? null;
  } catch {
    return null;
  }
}
