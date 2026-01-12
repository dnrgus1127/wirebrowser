/**
 * Generic iterator for various JS collection types
 * Yields [key, value] pairs
 */
export function* iterate(obj) {
  if (obj == null) return;

  if (
    Array.isArray(obj)
    || ArrayBuffer.isView(obj)
    || obj instanceof Set
  ) {
    try {
      let i = 0;
      for (const v of obj) {
        yield [i++, v];
      }
      return;
    } catch { };
  }

  if (obj instanceof Map) {
    try {
      for (const [k, v] of obj) {
        yield [k, v];
      }
      return;
    } catch { };
  }

  try {
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        yield [key, obj[key]];
      }
    }
  } catch { };
}

/**
 * Safe JSON stringify that handles circular references
 */
export const safeStringify = (obj, maxDepth = 10) => {
  const seen = new WeakSet();

  const stringify = (value, depth = 0) => {
    if (depth > maxDepth) return '"[Max Depth]"';

    if (value === null) return 'null';
    if (value === undefined) return 'undefined';

    const type = typeof value;
    if (type === 'string') return JSON.stringify(value);
    if (type === 'number' || type === 'boolean') return String(value);
    if (type === 'function') return '"[Function]"';
    if (type === 'symbol') return '"[Symbol]"';

    if (type === 'object') {
      if (seen.has(value)) return '"[Circular]"';
      seen.add(value);

      if (Array.isArray(value)) {
        const items = value.map(v => stringify(v, depth + 1));
        return `[${items.join(',')}]`;
      }

      const pairs = [];
      for (const [k, v] of iterate(value)) {
        pairs.push(`${JSON.stringify(String(k))}:${stringify(v, depth + 1)}`);
      }
      return `{${pairs.join(',')}}`;
    }

    return 'null';
  };

  return stringify(obj);
};

/**
 * Text matching function for search
 */
export const textMatches = (text, pattern, isRegex, isCaseSensitive) => {
  if (!pattern) return true;

  if (isRegex) {
    try {
      const flags = isCaseSensitive ? '' : 'i';
      const regex = new RegExp(pattern, flags);
      return regex.test(text);
    } catch {
      return false;
    }
  }

  const t = isCaseSensitive ? text : text.toLowerCase();
  const p = isCaseSensitive ? pattern : pattern.toLowerCase();
  return t.includes(p);
};
