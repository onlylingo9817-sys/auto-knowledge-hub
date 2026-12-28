// Lightweight, dependency-free JavaScript tokenizer for static impact analysis.
// Handles comments, regex literals, strings, and nested template literals (${ ... }).
// Token fields: { t: 'id'|'str'|'num'|'punct'|'regex'|'quasi', v, s, e, line, m? }

const MULTI_PUNCT = [
  '>>>=', '===', '!==', '**=', '<<=', '>>=', '&&=', '||=', '??=', '...',
  '>>>', '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '++', '--',
  '+=', '-=', '*=', '/=', '%=', '<<', '>>', '**', '&=', '|=', '^=',
];
const SINGLE_PUNCT = new Set('{}()[];,.?:~+-*%&|^!<>=/'.split(''));
const REGEX_PREV_PUNCT = new Set([
  '(', '[', '{', ',', ';', ':', '=', '==', '===', '!=', '!==', '!', '&&', '||', '??', '?',
  '=>', '+', '-', '*', '%', '&', '|', '^', '~', '<', '>', '<=', '>=', '+=', '-=', '*=', '/=',
  '||=', '&&=', '??=', 'in', 'of', 'return', 'throw', 'case', 'typeof', 'void', 'delete',
  'new', 'yield', 'await', 'else', 'do', 'instanceof',
]);
const REGEX_PREV_WORD = new Set([
  'return', 'throw', 'case', 'typeof', 'void', 'delete', 'in', 'of', 'new', 'yield',
  'await', 'else', 'do', 'instanceof',
]);

function isIdStart(ch) {
  if (!ch) return false;
  const c = ch.codePointAt(0);
  if (c < 128) return (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || ch === '_' || ch === '$';
  return /[\p{ID_Start}]/u.test(ch);
}
function isIdChar(ch) {
  if (!ch) return false;
  const c = ch.codePointAt(0);
  if (c < 128) return (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || (c >= 48 && c <= 57) || ch === '_' || ch === '$';
  return /[\p{ID_Continue}]/u.test(ch);
}
function isDigit(ch) {
  return ch >= '0' && ch <= '9';
}

export function createLineIndex(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) === 10) starts.push(i + 1);
  }
  return function lineOf(offset) {
    let lo = 0, hi = starts.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      if (starts[mid] <= offset) lo = mid + 1;
      else hi = mid - 1;
    }
    return Math.max(1, lo);
  };
}

function decodeString(rawBody) {
  return rawBody.replace(/\\(u\{([0-9a-fA-F]+)\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|(\r?\n)|(.))/gs, (m, _g, uBrace, u4, x2, nl, ch) => {
    if (uBrace) return String.fromCodePoint(parseInt(uBrace, 16));
    if (u4) return String.fromCharCode(parseInt(u4, 16));
    if (x2) return String.fromCharCode(parseInt(x2, 16));
    if (nl) return '';
    const map = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', '0': '\0' };
    return map[ch] !== undefined ? map[ch] : ch;
  });
}

export function tokenize(text) {
  const lineOf = createLineIndex(text);
  const out = [];
  const len = text.length;
  let tplSeq = 0;

  function push(type, value, s, e, extra) {
    const tok = { t: type, v: value, s, e, line: lineOf(s), el: lineOf(Math.max(s, e - 1)) };
    if (extra) Object.assign(tok, extra);
    out.push(tok);
    return tok;
  }

  function scanString(pos, quote, limit, tp) {
    let j = pos + 1;
    while (j < limit) {
      const ch = text[j];
      if (ch === '\\') { j += 2; continue; }
      if (ch === quote) {
        push('str', decodeString(text.slice(pos + 1, j)), pos, j + 1, tp ? { tp } : undefined);
        return j + 1;
      }
      if (ch === '\n' || ch === '\r') {
        push('str', decodeString(text.slice(pos + 1, j)), pos, j, tp ? { tp } : undefined);
        return j;
      }
      j++;
    }
    push('str', decodeString(text.slice(pos + 1, Math.min(j, limit))), pos, Math.min(j, limit), tp ? { tp } : undefined);
    return j;
  }

  function scanTemplate(pos, limit, parentTp) {
    // pos points at opening backtick. Group all tokens of this template under a fresh tp id
    // unless nested inside an outer template (keep outermost tp so label text can be joined).
    const myTp = parentTp || ++tplSeq;
    let segStart = pos + 1;
    let j = segStart;
    while (j < limit) {
      const ch = text[j];
      if (ch === '\\') { j += 2; continue; }
      if (ch === '`') {
        if (j > segStart) push('quasi', text.slice(segStart, j), segStart, j, { tp: myTp });
        return j + 1;
      }
      if (ch === '$' && text[j + 1] === '{') {
        if (j > segStart) push('quasi', text.slice(segStart, j), segStart, j, { tp: myTp });
        const inner = scanRange(j + 2, limit, true, myTp);
        j = inner;
        segStart = j;
        continue;
      }
      j++;
    }
    if (limit > segStart) push('quasi', text.slice(segStart, limit), segStart, limit, { tp: myTp });
    return limit;
  }

  function scanRegex(pos, limit, tp) {
    let j = pos + 1;
    let inClass = false;
    while (j < limit) {
      const ch = text[j];
      if (ch === '\\') { j += 2; continue; }
      if (ch === '\n' || ch === '\r') return pos; // not a valid regex; caller treats as punct
      if (ch === '[') inClass = true;
      else if (ch === ']') inClass = false;
      else if (ch === '/' && !inClass) {
        j++;
        while (j < limit && /[a-z]/i.test(text[j])) j++;
        push('regex', text.slice(pos, j), pos, j, tp ? { tp } : undefined);
        return j;
      }
      j++;
    }
    return pos;
  }

  function scanRange(start, limit, stopOnBrace, tp) {
    let i = start;
    let depth = 0;
    while (i < limit) {
      const ch = text[i];
      const code = ch.charCodeAt(0);
      // whitespace
      if (code <= 32) { i++; continue; }
      // comments
      if (ch === '/' && text[i + 1] === '/') {
        i += 2;
        while (i < limit && text[i] !== '\n') i++;
        continue;
      }
      if (ch === '/' && text[i + 1] === '*') {
        const end = text.indexOf('*/', i + 2);
        i = end === -1 || end > limit ? limit : end + 2;
        continue;
      }
      if (ch === "'" || ch === '"') {
        i = scanString(i, ch, limit, tp);
        continue;
      }
      if (ch === '`') {
        i = scanTemplate(i, limit, tp);
        continue;
      }
      if (ch === '{') {
        if (stopOnBrace) depth++;
        push('punct', ch, i, i + 1, tp ? { tp } : undefined);
        i++;
        continue;
      }
      if (ch === '}') {
        if (stopOnBrace && depth === 0) return i + 1;
        if (stopOnBrace) depth--;
        push('punct', ch, i, i + 1, tp ? { tp } : undefined);
        i++;
        continue;
      }
      if (ch === '/') {
        const prev = out.length ? out[out.length - 1] : null;
        let canRegex = true;
        if (prev) {
          if (prev.t === 'id') canRegex = REGEX_PREV_WORD.has(prev.v);
          else if (prev.t === 'punct') canRegex = REGEX_PREV_PUNCT.has(prev.v);
          else canRegex = false; // str, num, regex, quasi
        }
        if (canRegex) {
          const next = scanRegex(i, limit, tp);
          if (next > i) { i = next; continue; }
        }
      }
      // identifiers
      if (isIdStart(ch)) {
        const s = i;
        i++;
        while (i < limit && isIdChar(text[i])) i++;
        push('id', text.slice(s, i), s, i, tp ? { tp } : undefined);
        continue;
      }
      // numbers
      if (isDigit(ch) || (ch === '.' && isDigit(text[i + 1]))) {
        const s = i;
        i++;
        while (i < limit && /[0-9a-zA-Z_.]/.test(text[i])) {
          // allow 1..toString / numeric separators, stop on range operator
          if (text[i] === '.' && text[i + 1] === '.') break;
          i++;
        }
        push('num', text.slice(s, i), s, i, tp ? { tp } : undefined);
        continue;
      }
      if (ch === '?' && text[i + 1] === '.' && isDigit(text[i + 2])) {
        push('punct', '?', i, i + 1, tp ? { tp } : undefined);
        i++;
        continue;
      }
      let matched = null;
      for (const mp of MULTI_PUNCT) {
        if (text.startsWith(mp, i)) { matched = mp; break; }
      }
      if (matched) {
        push('punct', matched, i, i + matched.length, tp ? { tp } : undefined);
        i += matched.length;
        continue;
      }
      if (SINGLE_PUNCT.has(ch)) {
        push('punct', ch, i, i + 1, tp ? { tp } : undefined);
        i++;
        continue;
      }
      // fallback single unicode char
      i += ch.codePointAt(0) > 0xffff ? 2 : 1;
    }
    return i;
  }

  scanRange(0, len, false);

  // Bracket matching: m is the matching token index
  const stack = [];
  const OPEN = { '(': ')', '[': ']', '{': '}' };
  const CLOSE = { ')': '(', ']': '[', '}': '{' };
  for (let idx = 0; idx < out.length; idx++) {
    const t = out[idx];
    if (t.t !== 'punct') continue;
    if (OPEN[t.v]) {
      stack.push({ ch: t.v, idx });
    } else if (CLOSE[t.v]) {
      const want = CLOSE[t.v];
      let k = stack.length - 1;
      while (k >= 0 && stack[k].ch !== want) k--;
      if (k >= 0) {
        const openTok = out[stack[k].idx];
        openTok.m = idx;
        t.m = stack[k].idx;
        stack.length = k;
      }
    }
  }
  return out;
}

export function tokenText(text, tokens, fromIdx, toIdxExclusive) {
  if (fromIdx >= toIdxExclusive || fromIdx < 0 || toIdxExclusive > tokens.length) return '';
  return text.slice(tokens[fromIdx].s, tokens[toIdxExclusive - 1].e);
}

export function isIdentValue(tok, val) {
  return tok && (tok.t === 'id' || tok.t === 'str') && tok.v === val;
}
