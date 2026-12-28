// Permission guard parsing and tier classification.

import { findStmtEnd } from './dataflow.mjs';

export const PERM_TIERS = ['hq', 'owner', 'regional-scope', 'custom', 'NONE'];
const TIER_RANK = { hq: 4, owner: 3, 'regional-scope': 2, custom: 1, NONE: 0 };

export function tierRank(t) {
  return TIER_RANK[t] ?? 0;
}

const PRED_RE = /\b(isHQ|isOwner|isRegional|isManager|isExpert|can[A-Z][A-Za-z0-9]*|personInScope|coachStoreInScope|regionMatch|managerStores|learnerInRegion)\s*\(/g;

export function extractPermSignals(expr) {
  const s = String(expr || '');
  const preds = new Set();
  let m;
  PRED_RE.lastIndex = 0;
  while ((m = PRED_RE.exec(s))) preds.add(m[1]);
  // identifier-only references (e.g. typeof fn === 'function' && !fn(x))
  if (/\bcanEdit\b/.test(s)) preds.add('canEdit');
  return {
    hasHQ: preds.has('isHQ'),
    hasOwner: preds.has('isOwner'),
    hasRegional: preds.has('isRegional'),
    hasManager: preds.has('isManager'),
    hasExpert: preds.has('isExpert'),
    hasCustom: [...preds].some(p => !['isHQ', 'isOwner', 'isRegional', 'isManager', 'isExpert'].includes(p)),
    preds: [...preds].sort(),
  };
}

export function classifyPermExpr(expr) {
  const sig = extractPermSignals(expr);
  if (!sig.preds.length) return 'NONE';
  const roleCount = [sig.hasHQ, sig.hasOwner, sig.hasRegional, sig.hasManager, sig.hasExpert].filter(Boolean).length;
  if (sig.hasHQ && roleCount === 1 && !sig.hasCustom) return 'hq';
  if (sig.hasOwner && roleCount === 1 && !sig.hasCustom) return 'owner';
  if (sig.hasRegional && !sig.hasOwner && !sig.hasManager && !sig.hasExpert && !sig.hasCustom) {
    if (roleCount === 1 || (roleCount === 2 && sig.hasHQ)) return 'regional-scope';
  }
  return 'custom';
}

export function compactSource(text, tokens, a, bExclusive) {
  if (a >= bExclusive || a < 0 || bExclusive > tokens.length) return '';
  let s = text.slice(tokens[a].s, tokens[bExclusive - 1].e);
  return s.replace(/\s+/g, '');
}

function findEnclosingIfCond(tokens, idx, minIdx) {
  // Find nearest `if ( ... )` bracket pair that strictly encloses token index idx
  for (let j = idx - 1; j >= minIdx; j--) {
    const t = tokens[j];
    if (t.t === 'punct' && (t.v === '(' || t.v === '[' || t.v === '{') && typeof t.m === 'number' && t.m > idx) {
      if (t.v === '(' && tokens[j - 1]?.v === 'if') {
        return { open: j, close: t.m, ifIdx: j - 1 };
      }
    }
  }
  return null;
}

function stmtSpanAfter(tokens, startIdx, limitIdx) {
  // Statement after `if (...)`: either `{ ... }` or a single statement up to `;` (ASI aware)
  if (startIdx >= limitIdx) return [startIdx, startIdx];
  if (tokens[startIdx].v === '{' && typeof tokens[startIdx].m === 'number') {
    return [startIdx + 1, tokens[startIdx].m];
  }
  let j = startIdx;
  let lastIdx = startIdx;
  while (j < limitIdx) {
    const t = tokens[j];
    if (t.t === 'punct' && (t.v === '(' || t.v === '[' || t.v === '{') && typeof t.m === 'number' && t.m < limitIdx) {
      lastIdx = t.m;
      j = t.m + 1;
      continue;
    }
    if (t.t === 'punct' && (t.v === '}' || t.v === ';')) return [startIdx, j + (t.v === ';' ? 1 : 0)];
    if (j > startIdx && t.line > (tokens[lastIdx].el ?? tokens[lastIdx].line)) {
      const prev = tokens[lastIdx];
      const startsNew = (t.t === 'id' && ['if', 'for', 'while', 'return', 'const', 'let', 'var', 'function'].includes(t.v))
        || (t.t === 'id' && tokens[j + 1]?.v === '=')
        || (t.t === 'id' && prev && (prev.v === ')' || prev.t === 'id'));
      if (startsNew && tokens[j - 1]?.v !== 'return' && t.v !== 'else') break;
    }
    lastIdx = j;
    j++;
  }
  return [startIdx, j];
}

export function extractFunctionGuards(tokens, fn) {
  const guards = [];
  const limit = Math.min(fn.bodyEnd, fn.bodyStart + 1 + 420);
  const maxLine = fn.line + 40;
  for (let i = fn.bodyStart + 1; i < limit; i++) {
    const t = tokens[i];
    if (t.line > maxLine) break;
    if (t.t !== 'id' || t.v !== 'if' || tokens[i + 1]?.v !== '(') continue;
    const open = i + 1, close = tokens[open].m;
    if (typeof close !== 'number') continue;
    const cond = compactSource(fn.src, tokens, open + 1, close);
    const sig = extractPermSignals(cond);
    if (!sig.preds.length) { i = close; continue; }
    const [bs, be] = stmtSpanAfter(tokens, close + 1, fn.bodyEnd);
    let hasReturn = false, hasOnlyMsg = false;
    for (let k = bs; k < be; k++) {
      if (tokens[k].t === 'id' && tokens[k].v === 'return') hasReturn = true;
      if (tokens[k].t === 'str' && tokens[k].v.includes('仅') && /总部|权限|角色|负责|店长|区域/.test(tokens[k].v)) hasOnlyMsg = true;
    }
    const neg = /!/.test(cond) || /===?false/.test(cond) || /!==?true/.test(cond);
    if (hasReturn && (neg || hasOnlyMsg)) {
      const tier = classifyPermExpr(cond);
      if (tier !== 'NONE') guards.push({ expr: cond, tier, line: t.line, predicates: sig.preds });
    }
    i = close; // do not skip branch body, nested guard conditions may matter (still bounded)
  }
  let tier = 'NONE';
  for (const pref of ['hq', 'owner', 'regional-scope', 'custom']) {
    if (guards.some(g => g.tier === pref)) { tier = pref; break; }
  }
  return { tier, guards };
}

export function parseMaySeePage(tokens, src, fn) {
  const rules = [];
  if (!fn) return rules;
  for (let i = fn.bodyStart + 1; i < fn.bodyEnd; i++) {
    const t = tokens[i];
    if (t.t === 'id' && t.v === 'if' && tokens[i + 1]?.v === '(') {
      const open = i + 1, close = tokens[open].m;
      if (typeof close !== 'number') continue;
      const condText = src.slice(tokens[open + 1].s, tokens[close - 1].e);
      const routes = [];
      for (let k = open + 1; k < close; k++) {
        if (tokens[k].t === 'str' && /^[A-Za-z][A-Za-z0-9_]*$/.test(tokens[k].v)) {
          // only strings inside array literal before .includes(p)
          routes.push({ v: tokens[k].v, line: tokens[k].line });
        }
      }
      // find return after close
      let r = close + 1;
      while (r < fn.bodyEnd && !(tokens[r].t === 'id' && tokens[r].v === 'return')) {
        if (tokens[r].v === '}' || (tokens[r].line > t.line + 2)) break;
        r++;
      }
      if (tokens[r]?.v === 'return') {
        let end = findStmtEnd(tokens, r + 1, fn.bodyEnd);
        if (end <= r + 1) { end = r + 1; while (end < fn.bodyEnd && tokens[end].v !== ';' && tokens[end].v !== '}' && tokens[end].line === tokens[r].line) end++; }
        const expr = compactSource(src, tokens, r + 1, end);
        const routeNames = [...new Set(routes.map(x => x.v))];
        if (routeNames.length && expr) {
          rules.push({ routes: routeNames, expr, tier: classifyPermExpr(expr), file: fn.file, line: t.line });
        }
        i = close;
      } else {
        i = close;
      }
    }
  }
  return rules;
}

export function parseGuardAction(tokens, src, fn) {
  const rules = [];
  if (!fn) return rules;
  const bs = fn.bodyStart + 1, be = fn.bodyEnd;
  const pushRule = (action, condTokensRange, fallbackLine, kind) => {
    if (!action) return;
    let expr = '', tier = 'NONE', line = fallbackLine;
    if (condTokensRange) {
      const [co, cc, ifIdx] = condTokensRange;
      expr = compactSource(src, tokens, co, cc);
      if (kind === 'array' && expr.includes('.includes(act)')) {
        const afterInc = expr.split('.includes(act)').slice(1).join('.includes(act)');
        if (/isHQ|isOwner|isRegional|can[A-Z]/.test(afterInc)) expr = afterInc.replace(/^&&/, '');
      }
      tier = classifyPermExpr(expr);
      line = tokens[ifIdx].line;
    }
    rules.push({ action, tier, expr, line, kind });
  };
  for (let i = bs; i < be; i++) {
    const t = tokens[i];
    if (t.t !== 'id') continue;
    // arr.includes(act)
    if (t.v === 'includes' && tokens[i - 1]?.v === '.' && tokens[i + 1]?.v === '(' && tokens[i + 2]?.v === 'act') {
      const closeB = i - 2;
      if (tokens[closeB]?.v !== ']' || typeof tokens[closeB].m !== 'number') continue;
      const openB = tokens[closeB].m;
      const enclosing = findEnclosingIfCond(tokens, openB, bs);
      const condRange = enclosing ? [enclosing.open + 1, enclosing.close, enclosing.ifIdx] : null;
      const vals = [];
      for (let k = openB + 1; k < closeB; k++) {
        if (tokens[k].t === 'str' && /^[A-Za-z_][A-Za-z0-9_]*$/.test(tokens[k].v)) vals.push(tokens[k].v);
      }
      for (const v of vals) pushRule(v, condRange, tokens[openB].line, 'array');
    }
    // act === 'x' / act == 'x'
    if (t.v === 'act' && (tokens[i + 1]?.v === '===' || tokens[i + 1]?.v === '==') && tokens[i + 2]?.t === 'str') {
      const enclosing = findEnclosingIfCond(tokens, i, bs);
      const condRange = enclosing ? [enclosing.open + 1, enclosing.close, enclosing.ifIdx] : null;
      const val = tokens[i + 2].v;
      if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(val)) pushRule(val, condRange, t.line, 'compare');
    }
  }
  return rules;
}
