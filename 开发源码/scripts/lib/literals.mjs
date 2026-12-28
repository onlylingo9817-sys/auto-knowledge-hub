// Token-slice helpers and partial static literal evaluation (no eval, pure data).

export function splitTopLevel(tokens, start, endExclusive, sep = ',') {
  const parts = [];
  let cur = start;
  for (let i = start; i < endExclusive; i++) {
    const t = tokens[i];
    if (t.t === 'punct') {
      if ((t.v === '(' || t.v === '[' || t.v === '{') && typeof t.m === 'number' && t.m < endExclusive) {
        i = t.m;
        continue;
      }
      if (t.v === sep) {
        parts.push([cur, i]);
        cur = i + 1;
      }
    }
  }
  if (cur < endExclusive) parts.push([cur, endExclusive]);
  return parts;
}

export function callArgs(tokens, openParenIdx) {
  if (!tokens[openParenIdx] || tokens[openParenIdx].v !== '(') return { args: [], closeIdx: openParenIdx };
  const closeIdx = tokens[openParenIdx].m ?? openParenIdx;
  return { args: splitTopLevel(tokens, openParenIdx + 1, closeIdx, ','), closeIdx };
}

export function evalStatic(tokens, start, endExclusive, text) {
  // trim trailing semicolons/commas
  while (endExclusive > start && tokens[endExclusive - 1].t === 'punct' && (tokens[endExclusive - 1].v === ';' || tokens[endExclusive - 1].v === ',')) endExclusive--;
  while (start < endExclusive && tokens[start].t === 'punct' && tokens[start].v === '(') {
    const close = tokens[start].m;
    if (close === endExclusive - 1) { start++; endExclusive--; } else break;
  }
  if (start >= endExclusive) return undefined;
  const first = tokens[start];

  // pure string / single quasi (template without ${})
  if (start === endExclusive - 1) {
    if (first.t === 'str') return first.v;
    if (first.t === 'quasi') return first.v;
    if (first.t === 'num') { const n = Number(first.v); return Number.isNaN(n) ? { __expr: first.v } : n; }
    if (first.t === 'id') {
      if (first.v === 'true') return true;
      if (first.v === 'false') return false;
      if (first.v === 'null') return null;
      return { __ref: first.v };
    }
  }
  if (first.t === 'punct' && first.v === '-' && endExclusive === start + 2 && tokens[start + 1].t === 'num') {
    return -Number(tokens[start + 1].v);
  }
  // template consisting only of quasi pieces
  if (tokens[start].t === 'quasi') {
    let allQ = true;
    for (let i = start; i < endExclusive; i++) if (tokens[i].t !== 'quasi') { allQ = false; break; }
    if (allQ) {
      let s = '';
      for (let i = start; i < endExclusive; i++) s += tokens[i].v;
      return s;
    }
  }
  if (first.t === 'punct' && first.v === '[' && first.m === endExclusive - 1) {
    const out = [];
    for (const [a, b] of splitTopLevel(tokens, start + 1, endExclusive - 1, ',')) {
      if (a >= b) continue;
      // spread element
      if (tokens[a].v === '...') continue;
      out.push(evalStatic(tokens, a, b, text));
    }
    return out;
  }
  if (first.t === 'punct' && first.v === '{' && first.m === endExclusive - 1) {
    const out = {};
    for (const [a, b] of splitTopLevel(tokens, start + 1, endExclusive - 1, ',')) {
      if (a >= b) continue;
      if (tokens[a].v === '...') continue;
      const keyTok = tokens[a];
      if (tokens[a + 1]?.v === ':') {
        const key = keyTok.t === 'id' || keyTok.t === 'str' || keyTok.t === 'num' ? String(keyTok.v) : null;
        if (key !== null) out[key] = evalStatic(tokens, a + 2, b, text);
      } else if (keyTok.t === 'id' && a === b - 1) {
        out[keyTok.v] = { __ref: keyTok.v };
      }
    }
    return out;
  }
  const raw = text ? text.slice(first.s, tokens[endExclusive - 1].e) : '';
  if (tokens[start].t === 'id' && tokens[start + 1]?.v === '.' && endExclusive === start + 3 && tokens[start + 2].t === 'id') {
    return { __ref: raw };
  }
  return { __expr: raw };
}

export function stripTags(s) {
  return String(s || '').replace(/<[^>]*>/g, ' ');
}

export function cleanLabel(s, maxLen = 60) {
  const t = stripTags(s).replace(/\s+/g, ' ').trim();
  if (!t) return '';
  return t.length > maxLen ? t.slice(0, maxLen) + '…' : t;
}

export function hasCJK(s) {
  return /[\u3400-\u9fff]/.test(String(s || ''));
}

export function offsetLine(tok, indexInValue) {
  const s = String(tok.v).slice(0, indexInValue);
  let n = tok.line;
  for (let i = 0; i < s.length; i++) if (s.charCodeAt(i) === 10) n++;
  return n;
}

const ARROW_CONT_OPS = new Set(['.', '?.', '=', '+', '-', '*', '/', '||', '&&', '??', '?', ':', '(', '[', '{', '==', '===', '!=', '!==', '=>', 'typeof', '!', 'return', ',']);
const ARROW_END_KW = new Set(['const', 'let', 'var', 'function', 'if', 'for', 'while', 'return', 'switch', 'try', 'throw', 'else', 'catch']);

export function arrowExpressionEnd(tokens, start, limit) {
  let k = start;
  let lastIdx = start - 1;
  while (k < limit) {
    const t = tokens[k];
    if (t.t === 'punct' && (t.v === '(' || t.v === '[' || t.v === '{') && typeof t.m === 'number' && t.m < limit) {
      lastIdx = t.m; k = t.m + 1; continue;
    }
    if (t.t === 'punct' && (t.v === ')' || t.v === ']' || t.v === '}' || t.v === ';' || t.v === ',')) return k;
    if (lastIdx >= start && t.line > (tokens[lastIdx].el ?? tokens[lastIdx].line)) {
      const prev = tokens[lastIdx];
      if (prev && !ARROW_CONT_OPS.has(prev.v)) {
        const curKw = t.t === 'id' && ARROW_END_KW.has(t.v);
        const curAssign = t.t === 'id' && (tokens[k + 1]?.v === '=' || ['+=', '-=', '*=', '/=', '||=', '&&=', '??='].includes(tokens[k + 1]?.v));
        const curIdAfterOperand = t.t === 'id' && (prev.t === 'id' || prev.t === 'str' || prev.t === 'num' || prev.t === 'quasi' || prev.v === ')' || prev.v === ']') && !['return', 'typeof', 'case', 'void', 'delete'].includes(prev.v);
        if (curKw || curAssign || curIdAfterOperand) return k;
      }
    }
    lastIdx = k;
    k++;
  }
  return k;
}

// Extract a compact label from template quasi text following a button tag start
export function labelFromTagText(rawAround) {
  const afterGt = rawAround.slice(rawAround.indexOf('>') + 1);
  const clean = cleanLabel(afterGt, 40);
  // cut at leading interpolated expr artifacts
  return clean.split('(')[0].trim() || clean;
}
