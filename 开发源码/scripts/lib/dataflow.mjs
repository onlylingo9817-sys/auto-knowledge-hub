// Approximate origin / alias tracking for db.* stores and subfields.
// Tracks `db` chains, local variable aliases, destructuring, callback parameters,
// for..of loop variables, ensure*()/getter return origins, and object return shapes.

import { splitTopLevel, callArgs, evalStatic, arrowExpressionEnd } from './literals.mjs';

const ASSIGN_OPS = new Set(['=', '+=', '-=', '*=', '/=', '%=', '||=', '&&=', '??=', '&=', '|=', '^=']);
const MUTATING_METHODS = new Set(['push', 'unshift', 'splice', 'pop', 'shift', 'sort', 'reverse', 'fill', 'copyWithin']);
const COLLECTION_METHODS = new Set([
  'map', 'filter', 'forEach', 'find', 'findLast', 'findIndex', 'some', 'every', 'reduce', 'reduceRight',
  'flatMap', 'slice', 'concat', 'sort', 'reverse', 'includes', 'indexOf', 'lastIndexOf', 'join', 'at',
  'entries', 'keys', 'values', 'push', 'unshift', 'splice', 'pop', 'shift', 'fill',
]);

export function toElementPath(p) {
  if (!p || p === 'db') return p;
  if (p.endsWith('[]') || p.endsWith('.*')) return p;
  return p + '[]';
}

function isMapContainerPath(p) {
  return /(?:\.dicts|\.dirRules|\.typeDef|\.trainSubs|\.relMethods|\.permissions)$/.test(p) || p === 'db';
}

export function normalizePath(p) {
  if (!p || p === 'db') return null;
  if (p.endsWith('.length')) p = p.slice(0, -7);
  if (!p || p === 'db') return null;
  return p;
}

export function storeOfPath(path) {
  if (!path) return null;
  if (path === 'dirRule' || path.startsWith('dirRule.')) return 'dirRules';
  if (!path.startsWith('db.')) return null;
  const rest = path.slice(3);
  const m = rest.match(/^([A-Za-z_$][A-Za-z0-9_$]*)/);
  return m ? m[1] : null;
}

function expandPaths(ps) {
  const out = new Set();
  for (const raw of ps || []) {
    const p = normalizePath(raw);
    if (!p) continue;
    out.add(p);
    // virtual dirRule.<field> projection for rule consumers/writers
    if (p.startsWith('db.dirRules.')) {
      const last = p.split('.').pop();
      if (last && !last.includes('[') && last !== '*' && last !== 'id') out.add('dirRule.' + last);
    }
  }
  return [...out];
}

function isContainerStorePath(p) {
  if (!p) return false;
  if (p === 'db' || p === 'dirRule') return true;
  if (p.endsWith('[]') || p.endsWith('.*')) return true;
  if (p.startsWith('db.')) {
    const rest = p.slice(3);
    return rest.indexOf('.') === -1 && !rest.includes('[');
  }
  return false;
}

export function makeOrigin(ps = [], props = null, arrElem = null) {
  return { ps: [...new Set(ps.filter(Boolean))], ...(props ? { props } : {}), ...(arrElem ? { arrElem } : {}) };
}

export function mergeOrigins(list) {
  const ps = [];
  const props = {};
  let arrElem = null;
  for (const o of list) {
    if (!o) continue;
    if (o.ps) for (const p of o.ps) if (p && !ps.includes(p)) ps.push(p);
    if (o.props) {
      for (const [k, v] of Object.entries(o.props)) {
        if (v) props[k] = props[k] ? mergeOrigins([props[k], v]) : v;
      }
    }
    if (o.arrElem) arrElem = arrElem ? mergeOrigins([arrElem, o.arrElem]) : o.arrElem;
  }
  if (!ps.length && !Object.keys(props).length && !arrElem) return null;
  const objs = list.filter(Boolean);
  const m = makeOrigin(ps, Object.keys(props).length ? props : null, arrElem);
  if (objs.length && objs.every(o => o.fromLocalObject)) m.fromLocalObject = true;
  return m;
}

export function elemOrigin(o) {
  if (!o) return null;
  if (o.arrElem) return o.arrElem;
  return makeOrigin((o.ps || []).map(toElementPath));
}

export function propOrigin(o, prop) {
  if (!o || !prop) return null;
  const ps = (o.ps || []).map(p => `${p}.${prop}`);
  const sub = o.props && Object.prototype.hasOwnProperty.call(o.props, prop) ? o.props[prop] : null;
  return mergeOrigins([makeOrigin(ps), sub]);
}

// Find end of a statement (exclusive) with semicolonless (ASI) awareness.
export function findStmtEnd(tokens, start, limit) {
  let j = start;
  let lastIdx = start > 0 ? start - 1 : start;
  while (j < limit) {
    const t = tokens[j];
    if (t.t === 'punct' && (t.v === '(' || t.v === '[' || t.v === '{') && typeof t.m === 'number' && t.m < limit) {
      lastIdx = t.m;
      j = t.m + 1;
      continue;
    }
    if (t.t === 'punct' && (t.v === ';' || t.v === '}')) return j;
    if (j > start && t.line > (tokens[lastIdx].el ?? tokens[lastIdx].line)) {
      const prev = tokens[lastIdx];
      const prevStop = prev && (prev.v === ')' || prev.v === ']' || prev.v === '}' || prev.t === 'str' || prev.t === 'num' || prev.t === 'quasi' || prev.v === '++' || prev.v === '--');
      const curIsKw = t.t === 'id' && ['const', 'let', 'var', 'if', 'for', 'while', 'switch', 'return', 'function', 'try', 'throw'].includes(t.v);
      const curAssign = t.t === 'id' && (tokens[j + 1]?.v === '=' || ASSIGN_OPS.has(tokens[j + 1]?.v));
      const curCallAfterStmt = prevStop && t.t === 'id' && prev && prev.v !== 'return' && prev.v !== 'const' && prev.v !== 'let' && prev.v !== 'var' && prev.v !== '=' && prev.v !== '=>' && prev.v !== '||' && prev.v !== '&&' && prev.v !== '??' && prev.v !== ':';
      if (curIsKw || curAssign || curCallAfterStmt) {
        // do not split `foo\n  .bar()` or binary operator continuations
        const prevV = prev?.v;
        const contOps = new Set(['.', '?.', '=', '+', '-', '*', '/', '||', '&&', '??', '?', ':', ',', '(', '[', '{', '==', '===', '!=', '!==', '=>', 'return', 'typeof', '!']);
        if (!contOps.has(prevV) && t.v !== '.') return j;
      }
    }
    lastIdx = j;
    j++;
  }
  return j;
}

function findArrowBodyEnd(tokens, afterArrowIdx, limit) {
  if (afterArrowIdx >= limit) return afterArrowIdx;
  if (tokens[afterArrowIdx].v === '{' && typeof tokens[afterArrowIdx].m === 'number') return tokens[afterArrowIdx].m + 1;
  return arrowExpressionEnd(tokens, afterArrowIdx, limit);
}

function paramNamesFromTokens(tokens, a, b, out) {
  // simple identifiers and destructuring local names
  for (let i = a; i < b; i++) {
    const t = tokens[i];
    if (t.t !== 'id') continue;
    if (['const', 'let', 'var'].includes(t.v)) continue;
    // destructuring `{ a, b: c }` -> local is `a` (shorthand) or `c` (after colon)
    const prev = tokens[i - 1]?.v;
    if (prev === ':') out.push(t.v);
    else if (prev === '{' || prev === ',' || i === a) {
      // avoid object keys in `{ key: local }` (prev of key is `{`, next is `:` -> skip)
      if (tokens[i + 1]?.v === ':') continue;
      out.push(t.v);
    }
  }
}

function findReceiverStart(tokens, receiverEndInclusive, minIdx) {
  let k = receiverEndInclusive;
  while (k >= minIdx) {
    const t = tokens[k];
    if (t.t === 'punct' && (t.v === ')' || t.v === ']') && typeof t.m === 'number') {
      k = t.m - 1;
      continue;
    }
    if (t.t === 'id') {
      if (['return', 'const', 'let', 'var', 'typeof', 'case', 'new', 'void', 'delete'].includes(t.v)) break;
      const nx = tokens[k + 1];
      if (k < receiverEndInclusive && nx && (nx.t === 'id' || nx.t === 'str' || nx.t === 'num' || nx.t === 'quasi')) break;
      k--;
      continue;
    }
    if (t.t === 'punct' && (t.v === '.' || t.v === '?.')) { k--; continue; }
    break;
  }
  return k + 1;
}

// Structural scope intervals (callbacks + for..of loops) with parameter patterns.
export function collectScopeDescriptors(tokens, startIdx, endIdx) {
  const descriptors = [];
  for (let i = startIdx; i < endIdx; i++) {
    const t = tokens[i];
    if (t.t === 'punct' && t.v === '=>') {
      const prev = tokens[i - 1];
      let pA, pB, pattern;
      if (prev && prev.v === ')' && typeof prev.m === 'number') {
        pA = prev.m + 1; pB = i - 1; pattern = 'paren';
      } else if (prev && prev.t === 'id') {
        pA = i - 1; pB = i; pattern = 'single';
      } else continue;
      // exclude arrow function declarations assigned to named functions handled at outer level? They are fine as inner scopes too.
      const bodyBrace = tokens[i + 1]?.v === '{';
      const bStart = bodyBrace ? i + 2 : i + 1;
      const bEndIncl = findArrowBodyEnd(tokens, i + 1, endIdx) - 1;
      if (bEndIncl < bStart) continue;
      // receiver method before params: find innermost `(` enclosing the `=>` token
      let methodName = null, recvA = -1, recvB = -1;
      for (let k = i - 1; k > startIdx; k--) {
        if (tokens[k].v === '(' && typeof tokens[k].m === 'number' && tokens[k].m > i) {
          if (tokens[k - 1]?.t === 'id' && tokens[k - 2]?.v === '.') {
            methodName = tokens[k - 1].v;
            const rEnd = k - 3;
            if (rEnd >= startIdx) {
              recvB = rEnd;
              recvA = findReceiverStart(tokens, rEnd, startIdx);
            }
          }
          break;
        }
      }
      descriptors.push({ kind: 'arrow', bStart, bEndEx: bEndIncl + 1, pA, pB, pattern, methodName, recvA, recvB, line: t.line });
    } else if (t.t === 'id' && t.v === 'for' && tokens[i + 1]?.v === '(') {
      const open = i + 1, close = tokens[open].m;
      if (typeof close !== 'number' || close > endIdx) continue;
      let ofIdx = -1;
      for (let j = open + 1; j < close; j++) {
        const tj = tokens[j];
        if (tj.t === 'punct' && (tj.v === '(' || tj.v === '[' || tj.v === '{') && typeof tj.m === 'number') { j = tj.m; continue; }
        if (tj.t === 'id' && tj.v === 'of') { ofIdx = j; break; }
      }
      if (ofIdx === -1) continue;
      const bodyStart = close + 1;
      let bEndEx;
      if (tokens[bodyStart]?.v === '{') bEndEx = (tokens[bodyStart].m ?? bodyStart) + 1;
      else bEndEx = findStmtEnd(tokens, bodyStart, endIdx);
      descriptors.push({ kind: 'forof', bStart: bodyStart + (tokens[bodyStart]?.v === '{' ? 1 : 0), bEndEx, pA: open + 2, pB: ofIdx, methodName: null, recvA: ofIdx + 1, recvB: close - 1, line: t.line });
    }
  }
  return descriptors;
}

function bindPattern(tokens, a, b, origin, setBinding) {
  // trim
  while (a < b && (tokens[a].v === 'const' || tokens[a].v === 'let' || tokens[a].v === 'var')) a++;
  if (a >= b) return;
  const first = tokens[a];
  if (first.t === 'id' && (a === b - 1 || tokens[a + 1]?.v === '=')) {
    setBinding(first.v, origin);
    return;
  }
  if (first.v === '{') {
    const close = tokens[a].m ?? b;
    for (const [s, e] of splitTopLevel(tokens, a + 1, Math.min(close, b), ',')) {
      if (s >= e) continue;
      const k = tokens[s];
      if (k.t !== 'id') continue;
      if (tokens[s + 1]?.v === ':') {
        const localTok = tokens[s + 2];
        if (localTok?.t === 'id') setBinding(localTok.v, propOrigin(origin, k.v));
      } else {
        setBinding(k.v, propOrigin(origin, k.v));
      }
    }
    return;
  }
  if (first.v === '[') {
    const close = tokens[a].m ?? b;
    for (const [s, e] of splitTopLevel(tokens, a + 1, Math.min(close, b), ',')) {
      if (s >= e) continue;
      const tok = tokens[s];
      if (tok.t === 'id') setBinding(tok.v, elemOrigin(origin));
    }
  }
}

export function createDataflowRunner(ctx) {
  // ctx: { functionsByName, fnReturns (Map mutable), constStrings (Map), specialReturns (Map fn->origin) }
  const { fnReturns, fnParamOrigins, constStrings, specialReturns, knownFns } = ctx;

  function callOrigin(calleeName) {
    if (specialReturns && specialReturns.has(calleeName)) return specialReturns.get(calleeName);
    if (fnReturns && fnReturns.has(calleeName)) return fnReturns.get(calleeName);
    return null;
  }

  function resolveExpr(tokens, a, b, env, depth = 0) {
    if (a >= b || depth > 10) return null;
    // strip wrapping parens
    while (tokens[a]?.v === '(' && tokens[a].m === b - 1) { a++; b--; }
    if (a >= b) return null;

    // top-level || ?? and ternary branches -> merge
    const splits = [];
    for (let i = a; i < b; i++) {
      const t = tokens[i];
      if (t.t === 'punct' && (t.v === '(' || t.v === '[' || t.v === '{') && typeof t.m === 'number' && t.m < b) { i = t.m; continue; }
      if (t.t === 'punct' && (t.v === '||' || t.v === '??' || t.v === '?' || t.v === ':')) splits.push(i);
    }
    if (splits.length) {
      const parts = [];
      let cur = a;
      for (const sp of splits) {
        parts.push(resolveExpr(tokens, cur, sp, env, depth + 1));
        cur = sp + 1;
      }
      parts.push(resolveExpr(tokens, cur, b, env, depth + 1));
      const merged = mergeOrigins(parts);
      if (merged) return merged;
    }

    // object literal
    if (tokens[a].v === '{' && tokens[a].m === b - 1) {
      const props = {};
      let spreadMerged = null;
      for (const [s, e] of splitTopLevel(tokens, a + 1, b - 1, ',')) {
        if (s >= e) continue;
        if (tokens[s].v === '...') {
          spreadMerged = mergeOrigins([spreadMerged, resolveExpr(tokens, s + 1, e, env, depth + 1)]);
          continue;
        }
        const kt = tokens[s];
        if ((kt.t === 'id' || kt.t === 'str') && tokens[s + 1]?.v === ':') {
          props[String(kt.v)] = resolveExpr(tokens, s + 2, e, env, depth + 1);
        } else if (kt.t === 'id' && s === e - 1) {
          props[kt.v] = env.get(kt.v) || null;
        }
      }
      const mo = mergeOrigins([spreadMerged, makeOrigin([], props)]) || makeOrigin([], props);
      mo.fromLocalObject = true;
      return mo;
    }
    // array literal -> element origin in arrElem
    if (tokens[a].v === '[' && tokens[a].m === b - 1) {
      const elems = [];
      for (const [s, e] of splitTopLevel(tokens, a + 1, b - 1, ',')) {
        if (s >= e) continue;
        elems.push(resolveExpr(tokens, s, e, env, depth + 1));
      }
      const ao = makeOrigin([], null, mergeOrigins(elems));
      ao.fromLocalObject = true;
      return ao;
    }

    // identifier reference / chain / call
    if (tokens[a].t === 'id' || (tokens[a].t === 'punct' && tokens[a].v === '(')) {
      const chain = resolveChain(tokens, a, b, env, depth + 1, false);
      if (chain) return chain.origin;
      const idVal = tokens[a].v;
      if (constStrings && constStrings.has(idVal)) return null; // strings are not db origins
      return env.get(idVal) || null;
    }
    return null;
  }

  // Pure chain resolution (no access events). Returns {origin, endIdx, lastPropLine}
  function resolveChain(tokens, startIdx, limit, env, depth = 0, recordReads = false, onAccess = null, ownerInfo = null) {
    const t0 = tokens[startIdx];
    if (!t0) return null;
    let cur;
    let i = startIdx;
    let fromLocalVar = false;
    let hadSegmentAfterRoot = false;
    const baseLine = t0.line;
    if (t0.t === 'punct' && t0.v === '(' && typeof t0.m === 'number' && t0.m < limit) {
      cur = resolveExpr(tokens, startIdx + 1, t0.m, env, depth + 1);
      if (!cur || (!cur.ps?.length && !cur.props)) return null;
      i = t0.m + 1;
    } else if (t0.t === 'id' && t0.v === 'db') {
      cur = makeOrigin(['db']);
      i++;
    } else if (t0.t === 'id') {
      fromLocalVar = true;
      // standalone function call foo(...)
      if (tokens[i + 1]?.v === '(' && typeof tokens[i + 1].m === 'number') {
        const close = tokens[i + 1].m;
        const ret = callOrigin(t0.v);
        cur = ret || makeOrigin([]);
        i = close + 1;
        if (recordReads && cur.ps?.length) onAccess?.(cur.ps, t0.line, 'read', ownerInfo, { viaCall: t0.v });
      } else {
        cur = env.get(t0.v) || null;
        if (!cur) return null;
        i++;
      }
    }

    let lastLine = baseLine;
    let lastAccessOrigin = cur;
    let mutatedInside = false;
    let chainCurIsStoreRef = Boolean(cur && cur.ps?.length && !cur.fromLocalObject && cur.ps.some(isContainerStorePath));

    while (i < limit) {
      const t = tokens[i];
      if (t.t === 'punct' && (t.v === '.' || t.v === '?.')) {
        const propTok = tokens[i + 1];
        if (!propTok || propTok.t !== 'id') break;
        const prop = propTok.v;
        const nextTok = tokens[i + 2];
        if (nextTok?.v === '(' && typeof nextTok.m === 'number') {
          // method call on cur
          const open = i + 2, close = nextTok.m;
          if (COLLECTION_METHODS.has(prop) || !/^(then|catch|finally|toString|valueOf)$/.test(prop)) {
            // base collection access
            const basePs = (cur?.ps || []).map(normalizePath).filter(Boolean);
            const baseReadLine = propTok.line;
            if (recordReads && basePs.length && chainCurIsStoreRef) onAccess?.(basePs, baseReadLine, 'read', ownerInfo, { method: prop });
            if (MUTATING_METHODS.has(prop)) {
              mutatedInside = true;
              if (recordReads && basePs.length && chainCurIsStoreRef) {
                onAccess?.(basePs, propTok.line, 'write', ownerInfo, { method: prop });
                // record object literal keys pushed/unshifted as subfield writes
                if (prop === 'push' || prop === 'unshift') {
                  for (const [as, ae] of callArgs(tokens, open).args) {
                    if (tokens[as]?.v === '{') {
                      for (const [ks, ke] of splitTopLevel(tokens, as + 1, (tokens[as].m ?? ae), ',')) {
                        const kt = tokens[ks];
                        if ((kt?.t === 'id' || kt?.t === 'str') && tokens[ks + 1]?.v === ':') {
                          for (const bp of basePs) onAccess?.([`${toElementPath(bp)}.${kt.v}`], propTok.line, 'write', ownerInfo, { method: prop });
                        }
                      }
                    }
                  }
                }
              }
            }
            let nextOrigin = makeOrigin([]);
            if (prop === 'find' || prop === 'findLast' || prop === 'at') nextOrigin = elemOrigin(cur);
            else if (prop === 'filter' || prop === 'slice' || prop === 'sort' || prop === 'reverse' || prop === 'concat') nextOrigin = cur;
            else if (prop === 'map' || prop === 'flatMap') {
              // infer simple map callback return
              const args = callArgs(tokens, open).args;
              if (args.length) {
                const [as, ae] = args[0];
                let cbBodyA = -1, cbBodyB = -1, cbParamName = null;
                for (let k = as; k < ae; k++) {
                  if (tokens[k].v === '=>') {
                    const p = tokens[k - 1];
                    if (p?.t === 'id') cbParamName = p.v;
                    else if (p?.v === ')' && tokens[p.m + 1]?.t === 'id') cbParamName = tokens[p.m + 1].v;
                    const bodyStart = tokens[k + 1]?.v === '{' ? k + 2 : k + 1;
                    cbBodyA = bodyStart;
                    cbBodyB = findArrowBodyEnd(tokens, k + 1, ae);
                    if (tokens[k + 1]?.v === '{') cbBodyB = Math.max(cbBodyA, cbBodyB - 1);
                    break;
                  }
                }
                if (cbBodyA >= 0 && cbBodyB > cbBodyA) {
                  const localEnv = new Map(env);
                  if (cbParamName) localEnv.set(cbParamName, elemOrigin(cur));
                  const cbRet = resolveExpr(tokens, cbBodyA, cbBodyB, localEnv, depth + 1);
                  nextOrigin = makeOrigin([], null, cbRet);
                }
              }
            }
            cur = nextOrigin;
            if (prop === 'find' || prop === 'findLast' || prop === 'at' || prop === 'filter' || prop === 'slice' || prop === 'sort' || prop === 'reverse' || prop === 'concat') {
              // keep store-ref if cur was store ref and nextOrigin paths are element/container paths
              chainCurIsStoreRef = Boolean(cur && cur.ps?.length && !cur.fromLocalObject && cur.ps.some(isContainerStorePath));
            } else {
              chainCurIsStoreRef = false;
            }
            lastLine = propTok.line;
            lastAccessOrigin = cur;
            i = close + 1;
            continue;
          }
        }
        // data property
        if (chainCurIsStoreRef) {
          cur = propOrigin(cur, prop);
        } else {
          const sub = cur?.props && Object.prototype.hasOwnProperty.call(cur.props, prop) ? cur.props[prop] : null;
          if (sub && sub.ps?.length && !sub.fromLocalObject && sub.ps.some(isContainerStorePath)) {
            cur = makeOrigin(sub.ps.filter(isContainerStorePath), sub.props || null, sub.arrElem || null);
            chainCurIsStoreRef = true;
          } else {
            cur = sub || makeOrigin([]);
            chainCurIsStoreRef = false;
          }
        }
        hadSegmentAfterRoot = true;
        lastLine = propTok.line;
        lastAccessOrigin = cur;
        i += 2;
        continue;
      }
      if (t.t === 'punct' && t.v === '[' && typeof t.m === 'number') {
        const close = t.m;
        const keyA = i + 1, keyB = close;
        if (keyB === keyA + 1 && tokens[keyA].t === 'str') {
          cur = propOrigin(cur, tokens[keyA].v);
        } else if (keyB === keyA + 1 && tokens[keyA].t === 'num') {
          cur = elemOrigin(cur);
        } else {
          // const string index or dynamic key
          let resolvedKey = null;
          if (keyB === keyA + 1 && tokens[keyA].t === 'id' && constStrings?.has(tokens[keyA].v)) {
            resolvedKey = constStrings.get(tokens[keyA].v);
          }
          if (resolvedKey) cur = propOrigin(cur, resolvedKey);
          else {
            const mapped = (cur?.ps || []).map(p => isMapContainerPath(p) ? p + '.*' : toElementPath(p));
            cur = makeOrigin(mapped);
          }
        }
        if (chainCurIsStoreRef) {
          chainCurIsStoreRef = Boolean(cur && cur.ps?.length);
        } else {
          chainCurIsStoreRef = Boolean(cur && cur.ps?.some(isContainerStorePath));
        }
        lastLine = t.line;
        lastAccessOrigin = cur;
        hadSegmentAfterRoot = true;
        i = close + 1;
        continue;
      }
      break;
    }

    // standalone function call result was cur with no postfix? handled above
    return { origin: cur, endIdx: i, lastLine, lastAccessOrigin, mutatedInside, fromLocalVar, hadSegmentAfterRoot, chainCurIsStoreRef };
  }

  function isObjectAssignTarget(tokens, startIdx) {
    // tokens before startIdx: Object . assign (   (no comma in between)
    let k = startIdx - 1;
    while (k >= 0 && tokens[k].line >= tokens[startIdx].line - 3) {
      if (tokens[k].v === '(') {
        return tokens[k - 1]?.v === 'assign' && tokens[k - 3]?.v === 'Object';
      }
      if (tokens[k].v === ',' || tokens[k].v === ';' || tokens[k].v === '{') return false;
      k--;
    }
    return false;
  }

  function runScope(opts) {
    // opts: {tokens, startIdx, endIdx, src, baseEnv?, initialParamBindings?:Map, collectAccesses, collectReturns, fromId, fromType, file, scopeLabel}
    const { tokens, startIdx, endIdx, src, file } = opts;
    const env = new Map(opts.baseEnv || []);
    if (opts.paramRange) {
      const [pA, pB] = opts.paramRange;
      for (const [s, e] of splitTopLevel(tokens, pA, pB, ',')) {
        if (s >= e) continue;
        let eqIdx = -1;
        for (let k = s; k < e; k++) {
          const tk = tokens[k];
          if (tk.t === 'punct' && (tk.v === '(' || tk.v === '[' || tk.v === '{') && typeof tk.m === 'number' && tk.m < e) { k = tk.m; continue; }
          if (tk.v === '=') { eqIdx = k; break; }
        }
        const paramEnd = eqIdx === -1 ? e : eqIdx;
        let origin = null;
        if (eqIdx !== -1) origin = resolveExpr(tokens, eqIdx + 1, e, env);
        bindPattern(tokens, s, paramEnd, origin || null, (name, val) => { env.set(name, val || null); });
      }
    }
    if (opts.initialParamBindings) for (const [k, v] of opts.initialParamBindings) env.set(k, v);

    const descriptors = collectScopeDescriptors(tokens, startIdx, endIdx);
    const enterMap = new Map(), leaveMap = new Map();
    const addTo = (map, key, item) => { if (!map.has(key)) map.set(key, []); map.get(key).push(item); };

    for (const d of descriptors) {
      const names = [];
      paramNamesFromTokens(tokens, d.pA, d.pB, names);
      // also destructure patterns cleanly via bindPattern placeholders
      const bindingKeys = [];
      bindPattern(tokens, d.pA, d.pB, null, name => { bindingKeys.push(name); });
      const allNames = [...new Set([...names, ...bindingKeys])];
      addTo(enterMap, d.bStart, { d, allNames });
      addTo(leaveMap, d.bEndEx, { count: allNames.length, desc: d });
    }

    const blocks = [];
    const enterScope = (names, computeVal) => {
      const saved = [];
      for (const n of names) {
        saved.push({ n, had: env.has(n), old: env.get(n) });
        const v = computeVal(n);
        if (v) env.set(n, v); else env.delete(n);
      }
      blocks.push(saved);
    };
    const leaveScope = () => {
      const saved = blocks.pop();
      if (!saved) return;
      for (const s of saved) {
        if (s.had) env.set(s.n, s.old); else env.delete(s.n);
      }
    };

    const accesses = [];
    const accessSeen = new Set();
    const addAccess = (ps, line, mode, _owner, meta) => {
      if (!opts.collectAccesses) return;
      for (const p of expandPaths(ps)) {
        const key = `${mode}|${p}|${line}`;
        if (accessSeen.has(key)) continue;
        accessSeen.add(key);
        accesses.push({ path: p, store: storeOfPath(p), line, mode, file, fromId: opts.fromId, fromType: opts.fromType, fnName: opts.scopeLabel || null, method: meta?.method || null, viaCall: meta?.viaCall || null });
      }
    };

    const returns = [];
    const returnsSeen = new Set();

    // bindPattern needs to apply shadow values to env for pattern keys, not overwrite per-name individually:
    // so handle parameter application via bindPattern callback directly.
    const enterDescriptor = descObj => {
      const { d, allNames } = descObj;
      const saved = [];
      const setB = (name, val) => {
        saved.push({ n: name, had: env.has(name), old: env.get(name) });
        if (val) env.set(name, val); else env.delete(name);
      };
      let recvOrigin = null;
      if (d.recvA >= 0 && d.recvB >= d.recvA) {
        // for Object.entries(x).forEach(([k,v])=>...), receiver is entries result: value origin is elemOrigin of x
        if (d.methodName === 'forEach' && tokens.slice(d.recvA, Math.min(d.recvB + 1, tokens.length)).some(t => t.v === 'entries')) {
          // find .entries( arg
          let objOrigin = null;
          for (let k = d.recvA; k <= d.recvB; k++) {
            if (tokens[k].t === 'id' && tokens[k].v === 'entries' && tokens[k + 1]?.v === '(') {
              objOrigin = resolveExpr(tokens, k + 2, tokens[k + 1].m, env);
              break;
            }
          }
          recvOrigin = objOrigin ? makeOrigin([], null, elemOrigin(objOrigin)) : null;
        } else {
          recvOrigin = resolveExpr(tokens, d.recvA, d.recvB + 1, env);
        }
      }
      const paramOrigin = (d.methodName && ['map', 'filter', 'forEach', 'find', 'findLast', 'some', 'every', 'flatMap', 'reduce'].includes(d.methodName))
        ? elemOrigin(recvOrigin)
        : (d.kind === 'forof' ? elemOrigin(recvOrigin) : null);

      // Apply all bindings via bindPattern for full pattern fidelity, tracking names
      const appliedNames = new Set();
      const trackedSetB = (name, val) => {
        if (appliedNames.has(name)) return;
        appliedNames.add(name);
        setB(name, val);
      };
      bindPattern(tokens, d.pA, d.pB, paramOrigin, trackedSetB);
      for (const n of allNames) if (!appliedNames.has(n)) { setB(n, null); }

      // reduce callback second param also receives accumulator — leave unbound shadow
      blocks.push(saved);
    };

    for (let i = startIdx; i < endIdx; i++) {
      if (leaveMap.has(i)) {
        for (const _ of leaveMap.get(i)) leaveScope();
      }
      if (enterMap.has(i)) {
        for (const e of enterMap.get(i)) enterDescriptor(e);
      }

      const t = tokens[i];

      // local variable declarations
      if (t.t === 'id' && (t.v === 'const' || t.v === 'let' || t.v === 'var') && tokens[i - 1]?.v !== '.') {
        const stmtEnd = findStmtEnd(tokens, i + 1, endIdx);
        const decls = splitTopLevel(tokens, i + 1, stmtEnd, ',');
        for (const [s, e] of decls) {
          if (s >= e) continue;
          let eqIdx = -1;
          for (let k = s; k < e; k++) {
            const tk = tokens[k];
            if (tk.t === 'punct' && (tk.v === '(' || tk.v === '[' || tk.v === '{') && typeof tk.m === 'number' && tk.m < e) { k = tk.m; continue; }
            if (tk.v === '=') { eqIdx = k; break; }
          }
          if (eqIdx === -1) continue;
          const origin = resolveExpr(tokens, eqIdx + 1, e, env);
          bindPattern(tokens, s, eqIdx, origin || null, (name, val) => { env.set(name, val || null); });
        }
      }

      // plain identifier assignment `x = ...`
      if (t.t === 'id' && tokens[i + 1]?.v === '=' && tokens[i - 1]?.v !== '.' && tokens[i - 1]?.v !== '?.' && !['const', 'let', 'var'].includes(tokens[i - 1]?.v)) {
        const stmtEnd = findStmtEnd(tokens, i + 2, endIdx);
        const origin = resolveExpr(tokens, i + 2, stmtEnd, env);
        env.set(t.v, origin || null);
      }

      // local object member assignment `x.prop = rhs` -> enrich local object shape in env
      if (t.t === 'id' && t.v !== 'db' && tokens[i + 1]?.v === '.' && tokens[i + 2]?.t === 'id' && tokens[i + 3]?.v === '=' && tokens[i - 1]?.v !== '.' && env.get(t.v)?.fromLocalObject) {
        const stmtEnd = findStmtEnd(tokens, i + 4, endIdx);
        const rhsOrigin = resolveExpr(tokens, i + 4, stmtEnd, env);
        if (rhsOrigin) {
          const curX = env.get(t.v);
          const props = { ...(curX?.props || {}), [tokens[i + 2].v]: mergeOrigins([curX?.props?.[tokens[i + 2].v], rhsOrigin]) };
          env.set(t.v, makeOrigin(curX?.ps || [], props, curX?.arrElem || null));
        }
      }

      // interprocedural argument origin callback for known business function calls
      if (opts.onCall && t.t === 'id' && knownFns && knownFns.has(t.v) && tokens[i + 1]?.v === '(' && typeof tokens[i + 1].m === 'number' && tokens[i - 1]?.v !== '.' && tokens[i - 1]?.v !== '?.') {
        const args = callArgs(tokens, i + 1).args;
        let interesting = false;
        for (const [as, ae] of args) {
          for (let k = as; k < ae; k++) {
            const tk = tokens[k];
            const ev0 = env.get(tk.v); if (tk.t === 'id' && (tk.v === 'db' || ev0?.ps?.length || ev0?.props || ev0?.arrElem)) { interesting = true; break; }
          }
          if (interesting) break;
        }
        if (interesting) {
          const argOrigins = args.map(([as, ae]) => resolveExpr(tokens, as, ae, env));
          opts.onCall(t.v, argOrigins, t.line);
        }
      }

      // Object.assign(target, ...) writes
      if (opts.collectAccesses && t.t === 'id' && t.v === 'Object' && tokens[i + 1]?.v === '.' && tokens[i + 2]?.v === 'assign' && tokens[i + 3]?.v === '(' && tokens[i - 1]?.v !== '.') {
        const open = i + 3, close = tokens[open].m ?? open;
        const args = callArgs(tokens, open).args;
        if (args.length) {
          const [ta, tb] = args[0];
          const targetOrigin = resolveExpr(tokens, ta, tb, env);
          const tps = (targetOrigin?.ps || []).filter(p => p && p !== 'db');
          if (tps.length) {
            addAccess(tps, t.line, 'write', null, { method: 'Object.assign' });
            for (let a = 1; a < args.length; a++) {
              const [sa, sb] = args[a];
              const objOrig = resolveExpr(tokens, sa, sb, env);
              if (objOrig?.props) {
                for (const k of Object.keys(objOrig.props)) {
                  for (const tp of tps) addAccess([`${tp}.${k}`], t.line, 'write', null, { method: 'Object.assign' });
                }
              }
            }
          }
        }
      }

      // return origin collection
      if (opts.collectReturns && t.t === 'id' && t.v === 'return' && tokens[i - 1]?.v !== '.') {
        const rEnd = findStmtEnd(tokens, i + 1, endIdx);
        if (rEnd > i + 1 && tokens[i + 1]?.line <= tokens[i].line + 1) {
          const o = resolveExpr(tokens, i + 1, rEnd, env);
          if (o && (o.ps?.length || o.props)) {
            const key = JSON.stringify(o);
            if (!returnsSeen.has(key)) { returnsSeen.add(key); returns.push(o); }
          }
        }
      }

      // store chain reads/writes
      if (opts.collectAccesses && t.t === 'id' && tokens[i - 1]?.v !== '.' && tokens[i - 1]?.v !== '?.' && !['const', 'let', 'var'].includes(tokens[i - 1]?.v || '')) {
        const isRoot = t.v === 'db' || (t.v !== 'Object' && env.has(t.v));
        const followedColonKey = tokens[i + 1]?.v === ':' && (tokens[i - 1]?.v === '{' || tokens[i - 1]?.v === ',');
        const isBareAssignLhs = tokens[i + 1]?.v === '=' || ASSIGN_OPS.has(tokens[i + 1]?.v);
        if (isRoot && !followedColonKey && !isBareAssignLhs) {
          const res = resolveChain(tokens, i, endIdx, env, 0, true, addAccess, { fromId: opts.fromId });
          if (res && res.endIdx > i) {
            const endIdxChain = res.endIdx;
            const curPs = (res.origin?.ps || []).map(normalizePath).filter(Boolean);
            if (curPs.length && res.chainCurIsStoreRef) {
              const nextV = tokens[endIdxChain]?.v;
              const prevV = tokens[i - 1]?.v;
              let mode = 'read';
              if (ASSIGN_OPS.has(nextV) || nextV === '++' || nextV === '--' || prevV === 'delete' || isObjectAssignTarget(tokens, i)) mode = 'write';
              // reassigning a bare local alias variable does not write through to the underlying store
              if (mode === 'write' && res.fromLocalVar && !res.hadSegmentAfterRoot && prevV !== 'delete') mode = 'read';
              addAccess(curPs, res.lastLine, mode, null, null);
              // object literal RHS assigned to a path: record subfield writes (e.g. rules[did] = {editScope...})
              if (mode === 'write' && nextV === '=' && tokens[endIdxChain + 1]?.v === '{') {
                const objOpen = endIdxChain + 1, objClose = tokens[objOpen].m ?? objOpen;
                for (const [ks, ke] of splitTopLevel(tokens, objOpen + 1, objClose, ',')) {
                  const kt = tokens[ks];
                  if ((kt?.t === 'id' || kt?.t === 'str') && tokens[ks + 1]?.v === ':') {
                    const subPaths = curPs.map(p => `${p}.${kt.v}`);
                    addAccess(subPaths, t.line, 'write', null, null);
                  }
                }
              }
            }
          }
        }
      }
    }

    return { accesses, returns };
  }

  return { runScope, resolveExpr, resolveChain };
}
