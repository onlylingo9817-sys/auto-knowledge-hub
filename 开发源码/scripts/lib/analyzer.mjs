// Static analyzer for the knowledge & training codebase.
// Pure Node.js built-ins only; does not execute business code.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tokenize } from './lexer.mjs';
import { splitTopLevel, callArgs, evalStatic, cleanLabel, hasCJK, offsetLine, arrowExpressionEnd } from './literals.mjs';
import { createDataflowRunner, makeOrigin, mergeOrigins, findStmtEnd, storeOfPath } from './dataflow.mjs';
import { STORE_LABELS, DOMAINS } from './rules.mjs';
import { extractFunctionGuards, parseMaySeePage, parseGuardAction, classifyPermExpr, compactSource, tierRank } from './permissions.mjs';

export const DEFAULT_SOURCE_DIR = fileURLToPath(new URL('../../', import.meta.url));
const DEFAULT_TEST_DIR = fileURLToPath(new URL('../../tests/', import.meta.url));

const TAB_ROUTE_HINTS = {
  vehTab: 'models',
  vehAdminTab: 'vehAdmin',
  kbCfgSub: 'kbConfig',
  trainCfgSub: 'trainConfig',
  cfgSub: 'config',
  statSub: 'stats',
  resTab: 'projects',
  thMain: 'trainHome',
  kpView: 'kp',
  scMain: 'storeCoach',
  dirTab: 'catalogCfg',
  learnSub: 'learn',
  learnTab: 'learn',
};


const STORE_DOMAIN_MAP = {
  vehicleTemplates: 'vehicle', vehicleFieldTemplates: 'vehicle', vehicles: 'vehicle', competitors: 'vehicle',
  knowledgeTemplates: 'knowledge', customTemplates: 'knowledge', docs: 'knowledge', review: 'knowledge',
  tagTrees: 'knowledge', dirRules: 'knowledge', customFolders: 'knowledge', customPrimaryFolders: 'knowledge',
  kps: 'kp', topicsPool: 'kp', drills: 'kp', diagQuestions: 'kp', classes: 'training',
  projects: 'training', projectTemplates: 'training', indicators: 'training', evalDims: 'training',
  trainingSchedules: 'training', lecturers: 'training', resources: 'training', customTrainTypes: 'training',
  tasks: 'task', taskRules: 'task', changeEvents: 'task', next: 'task',
  storeCases: 'coach', storeCoaching: 'coach', coaching: 'coach',
  signoffs: 'signoff', tickets: 'ticket', notices: 'ticket',
  dicts: 'config', cfg: 'config',
};


function routeDomainId(routeKey) {
  if (['vehAdmin', 'vehTplMgr', 'models', 'compare', 'check', 'cmpEdit', 'cmpAiImport'].includes(routeKey)) return 'vehicle';
  if (['kbConfig', 'catalogCfg', 'config', 'trainConfig'].includes(routeKey)) return 'config';
  if (['manage', 'review', 'edit', 'lib', 'detail', 'search', 'zone', 'recent', 'fav', 'trouble'].includes(routeKey)) return 'knowledge';
  if (['kp', 'kpAiGen'].includes(routeKey)) return 'kp';
  if (['trainHome', 'topics', 'kp', 'projects', 'projectForm', 'stats', 'learn', 'course'].includes(routeKey)) return 'training';
  if (['coach', 'storeCoach', 'training'].includes(routeKey)) return 'coach';
  if (['signoff', 'mySignoff'].includes(routeKey)) return 'signoff';
  if (['access'].includes(routeKey)) return 'permission';
  if (['ticket'].includes(routeKey)) return 'ticket';
  if (['tasks', 'inbox'].includes(routeKey)) return 'task';
  if (['home', 'ai', 'plan', 'guide'].includes(routeKey)) return 'workhub';
  return 'general';
}

function storeDomainId(store) {
  return STORE_DOMAIN_MAP[store] || 'general';
}

// Find named functions in a token stream (function declarations and named const arrows).
function extractFunctionCandidates(tokens, src, file) {
  const cands = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.t === 'id' && t.v === 'function') {
      let j = i + 1;
      if (tokens[j]?.v === '*') j++;
      let name = null;
      if (tokens[j]?.t === 'id') { name = tokens[j].v; j++; }
      while (j < tokens.length && tokens[j].v !== '(' && tokens[j].line <= t.line + 3) j++;
      if (tokens[j]?.v !== '(' || typeof tokens[j].m !== 'number') continue;
      const closeP = tokens[j].m;
      const openB = closeP + 1;
      if (tokens[openB]?.v !== '{' || typeof tokens[openB].m !== 'number') continue;
      const closeB = tokens[openB].m;
      if (!name) {
        const eqIdx = tokens[i - 1]?.v === '=' ? i - 1 : (tokens[i - 2]?.v === '=' ? i - 2 : -1);
        if (eqIdx > 0 && tokens[eqIdx - 1]?.t === 'id') name = tokens[eqIdx - 1].v;
        else if (tokens[i - 1]?.v === ':' && tokens[i - 2]?.t === 'id') name = tokens[i - 2].v;
      }
      const startIdx = tokens[i - 1]?.v === 'async' ? i - 1 : i;
      if (name) cands.push({ name, declType: 'function', startIdx, endIdx: closeB, bodyStart: openB, bodyEnd: closeB, paramA: j + 1, paramB: closeP, line: tokens[startIdx].line, endLine: tokens[closeB].line, file, src, tokens });
    } else if (t.t === 'punct' && t.v === '=>') {
      const prev = tokens[i - 1];
      let pA, pB, p0;
      if (prev?.v === ')' && typeof prev.m === 'number') {
        pA = prev.m + 1; pB = i - 1; p0 = prev.m;
      } else if (prev?.t === 'id') {
        pA = i - 1; pB = i; p0 = i - 1;
      } else continue;
      if (tokens[p0 - 1]?.v === 'async') p0--;
      let name = null;
      if (tokens[p0 - 1]?.v === '=' && tokens[p0 - 2]?.t === 'id') name = tokens[p0 - 2].v;
      if (!name) continue;
      const openNext = tokens[i + 1];
      let closeB, bodyStart, bodyEnd;
      if (openNext?.v === '{' && typeof openNext.m === 'number') {
        bodyStart = i + 1; bodyEnd = openNext.m; closeB = openNext.m;
      } else {
        const k = arrowExpressionEnd(tokens, i + 1, tokens.length);
        closeB = Math.max(i + 1, k - 1);
        bodyStart = i; bodyEnd = closeB + 1;
      }
      cands.push({ name, declType: 'arrow', startIdx: p0, endIdx: closeB, bodyStart, bodyEnd, paramA: pA, paramB: pB, line: tokens[p0].line, endLine: tokens[closeB]?.line || t.line, file, src, tokens });
    }
  }
  return cands;
}

function selectTopLevelFunctions(cands) {
  const sorted = cands.slice().sort((a, b) => a.file.localeCompare(b.file) || a.startIdx - b.startIdx || b.endIdx - a.endIdx || (a.declType === 'function' ? -1 : 1));
  const selected = [];
  for (const c of sorted) {
    let inside = false;
    for (const s of selected) {
      if (s.file !== c.file) continue;
      if (c.startIdx >= s.startIdx && c.endIdx <= s.endIdx) { inside = true; break; }
    }
    if (!inside) selected.push(c);
  }
  return selected;
}

function getKnownCallsInRange(tokens, a, b, knownFns) {
  const map = new Map();
  for (let i = a; i < b; i++) {
    const t = tokens[i];
    if (t.t !== 'id' || !knownFns.has(t.v)) continue;
    if (tokens[i + 1]?.v !== '(') continue;
    if (tokens[i - 1]?.v === '.' || tokens[i - 1]?.v === '?.' || tokens[i - 1]?.v === 'function') continue;
    if (!map.has(t.v)) map.set(t.v, { callee: t.v, line: t.line, lines: [] });
    const e = map.get(t.v);
    if (!e.lines.includes(t.line)) e.lines.push(t.line);
  }
  return [...map.values()].sort((x, y) => x.line - y.line || x.callee.localeCompare(y.callee));
}

function staticLabelFromTokens(tokens, a, b) {
  const vals = [];
  for (let i = a; i < b; i++) {
    const t = tokens[i];
    if (t.t === 'str' || t.t === 'quasi') vals.push(t.v);
  }
  return cleanLabel(vals.join(''), 48);
}

function firstMatchingIfBranches(tokens, bodyA, bodyB, predicateName) {
  // Find `if (...)` conditions referencing identifier `predicateName` inside submit listener body
  const matches = [];
  for (let i = bodyA; i < bodyB; i++) {
    const t = tokens[i];
    if (t.t !== 'id' || t.v !== 'if' || tokens[i + 1]?.v !== '(') continue;
    const open = i + 1, close = tokens[open].m;
    if (typeof close !== 'number' || close > bodyB) continue;
    const names = new Set();
    let negatedOnly = false;
    for (let k = open + 1; k < close; k++) {
      const tk = tokens[k];
      if (tk.t === 'id' && tk.v === predicateName) {
        const next = tokens[k + 1]?.v, next2 = tokens[k + 2];
        if ((next === '==' || next === '===') && next2?.t === 'str') {
          names.add(next2.v);
          // skip negation-only checks: check if there is a `!` immediately before f and no positive equality elsewhere
        } else if ((next === '!=' || next === '!==') && next2?.t === 'str') {
          negatedOnly = true;
        }
      } else if (tk.t === 'str' && (tokens[k + 1]?.v === '==' || tokens[k + 1]?.v === '===') && tokens[k + 2]?.t === 'id' && tokens[k + 2].v === predicateName) {
        names.add(tk.v);
      }
    }
    if (!names.size) continue;
    // Skip pure negation-only condition unless positive names exist in separate equality tests
    if (negatedOnly && !/\|\||&&/.test(tokens.slice(open + 1, close).map(x => x.v).join(''))) {
      // e.g. if(f!=='x')... unusual in submit handler
    }
    let bs = close + 1, be;
    if (tokens[bs]?.v === '{') { be = tokens[bs].m ?? bs; bs += 1; }
    else be = findStmtEnd(tokens, bs, bodyB);
    // trim trailing else part not included (stmtSpan stops at `}` for block)
    matches.push({ names: [...names], branchA: bs, branchB: be, line: t.line, endLine: tokens[Math.max(bs, be - 1)]?.line || t.line });
    // don't jump i past block so nested `if(f...)` not typical; jump to close so conditions not double-scanned
    i = close;
  }
  return matches;
}

function scoreBranch(tokens, branchA, branchB, knownFns) {
  let score = 0;
  let hasBusinessCall = false;
  for (let i = branchA; i < branchB; i++) {
    const t = tokens[i];
    if (t.t === 'id' && knownFns.has(t.v) && tokens[i + 1]?.v === '(') {
      hasBusinessCall = true;
      if (['toast', 'render'].includes(t.v)) score += 1;
      else score += 10;
    }
    if (t.t === 'id' && t.v === 'return') score += 3;
  }
  if (hasBusinessCall) score += 20;
  if (branchB - branchA > 15) score += 5;
  return score;
}

function switchCaseGroups(tokens, fn, switchArgName = 'act') {
  if (!fn) return [];
  let swIdx = -1;
  for (let i = fn.bodyStart + 1; i < fn.bodyEnd; i++) {
    if (tokens[i].t === 'id' && tokens[i].v === 'switch' && tokens[i + 1]?.v === '(') {
      const argTok = tokens[i + 2];
      if (!switchArgName || argTok?.v === switchArgName) { swIdx = i; break; }
    }
  }
  if (swIdx === -1) return [];
  const open = swIdx + 1;
  const closeParen = tokens[open].m;
  const braceOpen = closeParen + 1;
  if (tokens[braceOpen]?.v !== '{') return [];
  const braceClose = tokens[braceOpen].m;
  const labels = [];
  for (let i = braceOpen + 1; i < braceClose; i++) {
    const t = tokens[i];
    if (t.t === 'punct' && (t.v === '(' || t.v === '[' || t.v === '{') && typeof t.m === 'number') { i = t.m; continue; }
    if (t.t === 'id' && (t.v === 'case' || t.v === 'default')) {
      const valTok = tokens[i + 1];
      const colon = t.v === 'case' && valTok?.t === 'str' && tokens[i + 2]?.v === ':' ? i + 2 : (t.v === 'default' && valTok?.v === ':' ? i + 1 : -1);
      if (colon !== -1) labels.push({ kind: t.v, value: t.v === 'case' ? valTok.v : null, caseIdx: i, colonIdx: colon, line: t.line });
      i = colon !== -1 ? colon : i;
    }
  }
  // group consecutive labels that share a body
  const groups = [];
  let cur = null;
  for (let li = 0; li < labels.length; li++) {
    const L = labels[li];
    const next = labels[li + 1];
    const consecutive = next && L.colonIdx + 1 === next.caseIdx;
    if (!cur) cur = { labels: [], startTok: L.colonIdx + 1, endTok: L.colonIdx + 1 };
    if (L.kind === 'case') cur.labels.push(L);
    cur.endTok = next ? next.caseIdx : braceClose;
    if (!consecutive) {
      if (cur.labels.length) groups.push(cur);
      cur = null;
    }
  }
  return groups;
}

function parseTopModulesAndNames(analysis) {
  const { files, functionsByName } = analysis;
  // names object from data.js
  const names = {};
  for (const fc of Object.values(files)) {
    const { tokens, src } = fc;
    for (let i = 0; i < tokens.length - 3; i++) {
      if (tokens[i].t === 'id' && tokens[i].v === 'const' && tokens[i + 1]?.v === 'names' && tokens[i + 2]?.v === '=' && tokens[i + 3]?.v === '{') {
        const close = tokens[i + 3].m;
        const val = evalStatic(tokens, i + 3, close + 1, src);
        if (val && typeof val === 'object' && !Array.isArray(val)) Object.assign(names, Object.fromEntries(Object.entries(val).filter(([, v]) => typeof v === 'string')));
      }
    }
  }
  analysis.names = names;

  // TOP_MODULES
  const topModules = [];
  for (const fc of Object.values(files)) {
    const { tokens, src } = fc;
    for (let i = 0; i < tokens.length - 3; i++) {
      if (tokens[i].t === 'id' && tokens[i].v === 'const' && tokens[i + 1]?.v === 'TOP_MODULES' && tokens[i + 2]?.v === '=' && tokens[i + 3]?.v === '[') {
        const close = tokens[i + 3].m;
        const arr = evalStatic(tokens, i + 3, close + 1, src);
        if (Array.isArray(arr)) {
          for (const m of arr) {
            if (!m || typeof m.id !== 'string') continue;
            const items = Array.isArray(m.items) ? m.items.map(x => Array.isArray(x) ? x[0] : x).filter(x => typeof x === 'string') : [];
            const groups = Array.isArray(m.groups) ? m.groups.map(g => ({ label: g.label, items: (g.items || []).filter(x => typeof x === 'string') })) : [];
            topModules.push({ id: m.id, label: m.label || m.id, home: m.home || items[0] || '', icon: m.icon || '', items, groups, file: fc.file, line: tokens[i].line, endLine: tokens[close].line });
          }
        }
      }
    }
  }
  analysis.topModules = topModules;

  // renderers map from any file (shell.js)
  const renderers = [];
  const rendererMap = new Map();
  for (const fc of Object.values(files)) {
    const { tokens, src } = fc;
    for (let i = 0; i < tokens.length - 3; i++) {
      if (tokens[i].t === 'id' && tokens[i].v === 'const' && tokens[i + 1]?.v === 'renderers' && tokens[i + 2]?.v === '=' && tokens[i + 3]?.v === '{') {
        const open = i + 3, close = tokens[open].m;
        for (const [a, b] of splitTopLevel(tokens, open + 1, close, ',')) {
          if (a >= b) continue;
          const keyTok = tokens[a];
          if (keyTok.t !== 'id' && keyTok.t !== 'str') continue;
          const route = String(keyTok.v);
          let fnName = route;
          if (tokens[a + 1]?.v === ':') {
            fnName = tokens[a + 2]?.t === 'id' ? tokens[a + 2].v : fnName;
          }
          rendererMap.set(route, { route, renderer: fnName, file: fc.file, line: keyTok.line, declLine: tokens[i].line });
        }
      }
    }
  }

  // module mapping via TOP_MODULES items and moduleOfPage map
  const routeModule = new Map();
  const routeGroup = new Map();
  for (const m of topModules) {
    for (const r of m.items) if (!routeModule.has(r)) routeModule.set(r, m.id);
    for (const g of m.groups) for (const r of g.items) { if (!routeGroup.has(r)) routeGroup.set(r, g.label); if (!routeModule.has(r)) routeModule.set(r, m.id); }
  }
  // parse moduleOfPage mapping object and special config return
  const aliasToRoute = {};
  for (const fn of functionsByName.values()) {
    if (fn.name !== 'moduleOfPage') continue;
    const { tokens, src } = fn;
    for (let i = fn.bodyStart; i < fn.bodyEnd; i++) {
      if (tokens[i].v === '{') {
        const close = tokens[i].m;
        const val = evalStatic(tokens, i, close + 1, src);
        if (val && typeof val === 'object' && !Array.isArray(val) && Object.keys(val).some(k => k === 'zone' || k === 'publish')) {
          for (const [k, v] of Object.entries(val)) if (typeof v === 'string') aliasToRoute[k] = v;
        }
      }
      if (tokens[i].t === 'str' && tokens[i].v === 'gov' && tokens[i + 1]?.v === ';') {
        aliasToRoute.__configModule = 'gov';
      }
    }
  }
  for (const [alias, target] of Object.entries(aliasToRoute)) {
    if (alias === '__configModule') { routeModule.set('config', target); continue; }
    if (routeModule.has(target) && !routeModule.has(alias)) routeModule.set(alias, routeModule.get(target));
    if (routeGroup.has(target) && !routeGroup.has(alias)) routeGroup.set(alias, routeGroup.get(target));
  }
  for (const r of rendererMap.keys()) {
    if (!routeModule.has(r)) routeModule.set(r, r === 'config' ? 'gov' : 'workhub');
  }

  for (const [route, info] of rendererMap) {
    const fn = functionsByName.get(info.renderer);
    const modId = routeModule.get(route) || 'workhub';
    renderers.push({
      route, label: names[route] || route, renderer: info.renderer,
      file: fn ? fn.file : info.file, line: fn ? fn.line : info.line, endLine: fn ? fn.endLine : info.line,
      mapLine: info.line, mapFile: info.file, moduleId: modId, group: routeGroup.get(route) || null,
    });
  }
  renderers.sort((a, b) => a.route.localeCompare(b.route));
  analysis.routes = renderers;
  analysis.routeMap = new Map(renderers.map(r => [r.route, r]));
  analysis.validRouteKeys = new Set(renderers.map(r => r.route));

  // route constants array key objects (e.g. tab defs)
}

function extractConstants(analysis) {
  const constants = new Map();
  for (const fc of Object.values(analysis.files)) {
    const { tokens, src } = fc;
    for (let i = 0; i < tokens.length - 3; i++) {
      const t = tokens[i];
      if (t.t === 'id' && (t.v === 'const' || t.v === 'let') && tokens[i + 1]?.t === 'id' && tokens[i + 2]?.v === '=') {
        const name = tokens[i + 1].v;
        if (analysis.ownerAt[i] != null) continue; // top-level only
        if (!name.startsWith('DEFAULT_') && !['BASE_CATALOG', 'TEMPLATES', 'TOP_MODULES', 'STATS_TAB_DEFS', 'VEH_TABS', 'NODE_KINDS', 'TYPE_DEF', 'REL_METHOD'].includes(name)) continue;
        const rhsA = i + 3;
        const stmtEnd = findStmtEnd(tokens, rhsA, tokens.length);
        const rhsEnd = tokens[stmtEnd]?.v === ';' ? stmtEnd : stmtEnd;
        const val = evalStatic(tokens, rhsA, rhsEnd, src);
        if (constants.has(name)) continue;
        constants.set(name, {
          name, file: fc.file, line: t.line, endLine: tokens[Math.max(rhsA, rhsEnd - 1)]?.line || t.line,
          kind: Array.isArray(val) ? 'array' : (val && typeof val === 'object' ? 'object' : 'scalar'),
          value: val,
          keys: val && !Array.isArray(val) && typeof val === 'object' ? Object.keys(val) : (Array.isArray(val) && val[0] && typeof val[0] === 'object' ? Object.keys(val[0]) : []),
          length: Array.isArray(val) ? val.length : null,
        });
      }
    }
  }
  analysis.constants = constants;
}

function extractDefaultFieldCatalog(analysis) {
  const paths = new Map(); // canonical field path -> {path, line, file}
  const add = (p, fc, line) => { if (!paths.has(p)) paths.set(p, { path: p, line, file: typeof fc === 'string' ? fc : fc.file }); };

  const dd = analysis.constants.get('DEFAULT_DICTS');
  if (dd && dd.value && typeof dd.value === 'object' && !Array.isArray(dd.value)) {
    const fc = analysis.files[dd.file];
    for (const [k, v] of Object.entries(dd.value)) {
      add(`db.dicts.${k}`, fc, dd.line);
      if (Array.isArray(v) && v[0] && typeof v[0] === 'object' && !Array.isArray(v[0])) {
        for (const ik of Object.keys(v[0])) add(`db.dicts.${k}[].${ik}`, fc, dd.line);
      }
    }
  }
  const vt = analysis.constants.get('DEFAULT_VEHICLE_TEMPLATES');
  if (vt && Array.isArray(vt.value) && vt.value[0]) {
    for (const k of Object.keys(vt.value[0])) add(`db.vehicleTemplates[].${k}`, analysis.files[vt.file], vt.line);
  }
  const vft = analysis.constants.get('DEFAULT_VEHICLE_FIELD_TEMPLATES');
  if (vft && Array.isArray(vft.value) && vft.value[0]) {
    for (const k of Object.keys(vft.value[0])) add(`db.vehicleFieldTemplates[].${k}`, analysis.files[vft.file], vft.line);
  }
  const dr = analysis.constants.get('DEFAULT_DIR_RULES');
  if (dr && dr.value && typeof dr.value === 'object') {
    const first = Object.values(dr.value).find(x => x && typeof x === 'object');
    if (first) for (const k of Object.keys(first)) add(`dirRule.${k}`, analysis.files[dr.file], dr.line);
  }
  analysis.defaultFieldCatalog = paths;

  // seed vehicle keys from initial db seed object (look for objects with name + trims + powertrain or bodyType)
  const seedVehicleKeys = new Set(['name']);
  for (const fc of Object.values(analysis.files)) {
    const { tokens } = fc;
    for (let i = 0; i < tokens.length - 20; i++) {
      if (tokens[i].v === '{' && typeof tokens[i].m === 'number') {
        const close = tokens[i].m;
        if (close - i > 500) continue;
        const text = fc.src.slice(tokens[i].s, tokens[close].e);
        if (/\bname\s*:\s*['"][^'"]+['"]/.test(text) && /\b(bodyType|powertrain|spuCode)\b/.test(text) && /\btrims\s*:/.test(text)) {
          const obj = evalStatic(tokens, i, close + 1, fc.src);
          if (obj && typeof obj === 'object' && !Array.isArray(obj) && typeof obj.name === 'string') {
            for (const k of Object.keys(obj)) seedVehicleKeys.add(k);
          }
        }
      }
    }
  }
  analysis.seedVehicleKeys = seedVehicleKeys;
}

export function analyzeProject(options = {}) {
  const sourceDir = options.sourceDir || DEFAULT_SOURCE_DIR;
  const testDir = options.testDir || DEFAULT_TEST_DIR;
  const sourceMap = options.sources || Object.fromEntries(
    fs.readdirSync(sourceDir).filter(f => f.endsWith('.js') && f !== 'vendor.js' && f !== 'app.js').sort()
      .map(f => [f, fs.readFileSync(path.join(sourceDir, f), 'utf8')])
  );
  const testMap = options.tests || (fs.existsSync(testDir)
    ? Object.fromEntries(fs.readdirSync(testDir).filter(f => f.endsWith('.mjs')).sort().map(f => [f, fs.readFileSync(path.join(testDir, f), 'utf8')]))
    : {});

  const files = {};
  for (const [file, src] of Object.entries(sourceMap).sort(([a], [b]) => a.localeCompare(b))) {
    if (file === 'vendor.js' || file === 'app.js' || !file.endsWith('.js')) continue;
    files[file] = { file, src, tokens: tokenize(src) };
  }

  const analysis = {
    files, tests: {}, functionsByName: new Map(), allFunctions: [], topModules: [], names: {},
  };

  // 1. functions
  const candidates = [];
  for (const fc of Object.values(files)) candidates.push(...extractFunctionCandidates(fc.tokens, fc.src, fc.file));
  const topSelected = selectTopLevelFunctions(candidates);
  for (const fn of topSelected) {
    if (!analysis.functionsByName.has(fn.name)) analysis.functionsByName.set(fn.name, fn);
  }
  analysis.allFunctions = [...analysis.functionsByName.values()].sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);

  // owner function per token index in each file (null outside named functions)
  for (const [file, fc] of Object.entries(files)) {
    const ownerAt = new Array(fc.tokens.length).fill(null);
    for (const fn of analysis.allFunctions) {
      if (fn.file !== file) continue;
      for (let k = fn.bodyStart + 1; k < Math.min(fn.bodyEnd, fc.tokens.length); k++) ownerAt[k] = fn.name;
    }
    fc.ownerAt = ownerAt;
  }
  analysis.ownerAt = files['events.js'] ? files['events.js'].ownerAt : [];

  // 2. constants & constStrings
  const constStrings = new Map();
  for (const fc of Object.values(files)) {
    const { tokens } = fc;
    for (let i = 0; i < tokens.length - 3; i++) {
      if (tokens[i].v === 'const' && tokens[i + 1]?.t === 'id' && tokens[i + 2]?.v === '=' && tokens[i + 3]?.t === 'str' && fc.ownerAt[i] == null) {
        if (!constStrings.has(tokens[i + 1].v)) constStrings.set(tokens[i + 1].v, tokens[i + 3].v);
      }
    }
  }
  extractConstants(analysis);
  extractDefaultFieldCatalog(analysis);
  parseTopModulesAndNames(analysis);

  // 3. permissions
  const visFn = analysis.functionsByName.get('maySeePage');
  analysis.maySeeRules = visFn ? parseMaySeePage(visFn.tokens, visFn.src, visFn) : [];
  analysis.routePerms = new Map();
  for (const rule of analysis.maySeeRules) {
    for (const r of rule.routes) {
      if (!analysis.routePerms.has(r)) analysis.routePerms.set(r, { expr: rule.expr, tier: rule.tier, file: rule.file, line: rule.line });
    }
  }
  for (const r of analysis.routes) {
    if (!analysis.routePerms.has(r.route)) analysis.routePerms.set(r.route, { expr: 'true', tier: 'all', file: 'visibility.js', line: visFn ? visFn.line : 1 });
  }

  const guardFn = analysis.functionsByName.get('guardAction');
  analysis.guardRules = guardFn ? parseGuardAction(guardFn.tokens, guardFn.src, guardFn) : [];
  analysis.actionGuard = new Map();
  for (const g of analysis.guardRules) {
    if (!analysis.actionGuard.has(g.action)) analysis.actionGuard.set(g.action, []);
    analysis.actionGuard.get(g.action).push(g);
  }
  // direct guardAction('literal') calls outside definition
  const directGuardActions = new Set();
  for (const fc of Object.values(files)) {
    const { tokens } = fc;
    for (let i = 0; i < tokens.length - 2; i++) {
      if (tokens[i].t === 'id' && tokens[i].v === 'guardAction' && tokens[i + 1]?.v === '(' && tokens[i + 2]?.t === 'str' && fc.ownerAt[i] !== 'guardAction') {
        directGuardActions.add(tokens[i + 2].v);
      }
    }
  }

  // function permission guards
  analysis.fnGuards = new Map();
  for (const fn of analysis.allFunctions) {
    analysis.fnGuards.set(fn.name, extractFunctionGuards(fn.tokens, fn));
  }

  // 4. knownFns & call graph
  const knownFns = new Set(analysis.functionsByName.keys());
  analysis.knownFns = knownFns;
  analysis.callsMap = new Map();
  analysis.callersMap = new Map();
  for (const fn of analysis.allFunctions) {
    if (fn.name === 'handle') { analysis.callsMap.set(fn.name, []); continue; }
    const calls = getKnownCallsInRange(fn.tokens, fn.bodyStart + 1, fn.bodyEnd, knownFns);
    analysis.callsMap.set(fn.name, calls);
  }

  // 5. handle switch cases -> actions
  const handleFn = analysis.functionsByName.get('handle');
  const caseGroups = switchCaseGroups(handleFn?.tokens || [], handleFn, 'act');
  const actions = new Map();
  for (const g of caseGroups) {
    const toks = handleFn.tokens;
    const calls = getKnownCallsInRange(toks, g.startTok, g.endTok, knownFns);
    for (const L of g.labels) {
      const name = L.value;
      if (!actions.has(name)) {
        actions.set(name, {
          name, file: handleFn.file, line: L.line, endLine: toks[Math.max(g.startTok, g.endTok - 1)]?.line || L.line,
          caseLines: [], branchA: g.startTok, branchB: g.endTok, calls, handler: 'handle',
        });
      }
      analysis.actionsMetaGroup = analysis.actionsMetaGroup || new Map();
      actions.get(name).caseLines.push(L.line);
      if (!analysis.actionsMetaGroup.has(name)) analysis.actionsMetaGroup.set(name, []);
      analysis.actionsMetaGroup.get(name).push({ branchA: g.startTok, branchB: g.endTok });
    }
  }

  // UI action refs (data-a, btn, mini)
  const uiActionRefs = [];
  for (const fc of Object.values(files)) {
    const { tokens, src, ownerAt } = fc;
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (t.t === 'str' || t.t === 'quasi') {
        const s = String(t.v);
        let m;
        const re1 = /\bdata-a\s*=\s*["']([A-Za-z_][A-Za-z0-9_]*)["']/g;
        while ((m = re1.exec(s))) uiActionRefs.push({ name: m[1], file: fc.file, line: offsetLine(t, m.index), fn: ownerAt[i], kind: 'data-a', lineText: src.split('\n')[offsetLine(t, m.index) - 1]?.trim().slice(0, 160) || '' });
        const re2 = /\[data-a=([A-Za-z_][A-Za-z0-9_]*)\]/g;
        while ((m = re2.exec(s))) uiActionRefs.push({ name: m[1], file: fc.file, line: offsetLine(t, m.index), fn: ownerAt[i], kind: 'selector', lineText: '' });
      }
      if (t.t === 'id' && (t.v === 'btn' || t.v === 'mini') && tokens[i + 1]?.v === '(' && tokens[i - 1]?.v !== '.' && tokens[i - 1]?.v !== '?.' && typeof tokens[i + 1].m === 'number') {
        const { args } = callArgs(tokens, i + 1);
        if (!args.length) continue;
        const [a0, b0] = args[0];
        const names = new Set();
        const hasTernary = tokens.slice(a0, b0).some(tk => tk.v === '?');
        for (let k = a0; k < b0; k++) {
          const tk = tokens[k];
          // for ternary conditions like p=='more'?'menu':'go', skip strings in condition position
          let valuePos = !hasTernary;
          if (hasTernary) {
            const pv = tokens[k - 1]?.v;
            valuePos = pv === '?' || pv === ':';
          }
          if (!valuePos) continue;
          if (tk.t === 'str' && /^[A-Za-z_][A-Za-z0-9_]*$/.test(tk.v)) names.add(tk.v);
          if (tk.t === 'quasi' && b0 === a0 + 1 && /^[A-Za-z_][A-Za-z0-9_]*$/.test(tk.v)) names.add(tk.v);
        }
        const label = args[1] ? staticLabelFromTokens(tokens, args[1][0], args[1][1]) : '';
        for (const name of names) uiActionRefs.push({ name, file: fc.file, line: t.line, fn: ownerAt[i], kind: t.v, label });
      }
    }
  }
  analysis.uiActionRefs = uiActionRefs;
  for (const ref of uiActionRefs) {
    if (!actions.has(ref.name)) {
      actions.set(ref.name, { name: ref.name, file: ref.file, line: ref.line, endLine: ref.line, caseLines: [], branchA: -1, branchB: -1, calls: [], handler: null, missingCase: true });
    }
    const a = actions.get(ref.name);
    a.uiRefs = a.uiRefs || [];
    if (!a.uiRefs.some(u => u.file === ref.file && u.line === ref.line)) a.uiRefs.push({ file: ref.file, line: ref.line, fn: ref.fn, kind: ref.kind, label: ref.label || '' });
    if (ref.label && !a.label && hasCJK(ref.label)) a.label = ref.label;
  }
  for (const [name, a] of actions) {
    a.uiRefs = a.uiRefs || [];
    a.caseLines = [...new Set(a.caseLines)].sort((x, y) => x - y);
    // action guard info
    const gr = analysis.actionGuard.get(name) || [];
    let gTier = 'NONE', gBest = null;
    for (const g of gr) if (tierRank(g.tier) > tierRank(gTier)) { gTier = g.tier; gBest = g; }
    a.guardTier = gTier;
    a.guardExpr = gBest ? gBest.expr : '';
    a.guardLine = gBest ? gBest.line : null;
    // labels from refs if none
    if (!a.label) {
      const labeled = a.uiRefs.find(r => r.label && hasCJK(r.label));
      if (labeled) a.label = labeled.label;
    }
    // domain from enclosing fn or file
    const firstFn = a.uiRefs.find(r => r.fn)?.fn;
    a.domainId = routeDomainIdForFn(analysis, firstFn) || 'general';
  }
  analysis.actions = actions;

  // 6. forms from submit listener + UI refs
  const forms = new Map();
  let submitBody = null;
  for (const fc of Object.values(files)) {
    if (fc.file !== 'events.js') {
      // only submit listener in events.js, still search all to be generic
    }
    const { tokens } = fc;
    for (let i = 0; i < tokens.length - 5; i++) {
      if (tokens[i].t === 'id' && tokens[i].v === 'addEventListener' && tokens[i + 1]?.v === '(' && tokens[i + 2]?.t === 'str' && tokens[i + 2].v === 'submit') {
        const openCall = i + 1, closeCall = tokens[openCall].m;
        let brace = -1;
        for (let k = i + 3; k < closeCall; k++) if (tokens[k].v === '{') { brace = k; break; }
        if (brace !== -1) submitBody = { fc, a: brace + 1, b: tokens[brace].m };
      }
    }
  }
  analysis.submitBody = submitBody;
  if (submitBody) {
    const { fc, a: ba, b: bb } = submitBody;
    const branches = firstMatchingIfBranches(fc.tokens, ba, bb, 'f');
    for (const br of branches) {
      for (const fname of br.names) {
        if (!forms.has(fname)) forms.set(fname, { name: fname, branches: [] });
        const bObj = br;
        if (!forms.get(fname).branches.some(x => x.branchA === bObj.branchA && x.branchB === bObj.branchB)) {
          forms.get(fname).branches.push({
            branchA: bObj.branchA, branchB: bObj.branchB, line: bObj.line, endLine: bObj.endLine,
            score: scoreBranch(fc.tokens, bObj.branchA, bObj.branchB, knownFns),
            calls: getKnownCallsInRange(fc.tokens, bObj.branchA, bObj.branchB, knownFns),
          });
        }
      }
    }
  }
  const uiFormRefs = [];
  for (const fc of Object.values(files)) {
    const { tokens, ownerAt } = fc;
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (t.t !== 'str' && t.t !== 'quasi') continue;
      const s = String(t.v);
      let m;
      const r1 = /\bdata-f\s*=\s*["']([A-Za-z_][A-Za-z0-9_]*)["']/g;
      while ((m = r1.exec(s))) uiFormRefs.push({ name: m[1], file: fc.file, line: offsetLine(t, m.index), fn: ownerAt[i], kind: 'data-f' });
      const r2 = /\[data-f=([A-Za-z_][A-Za-z0-9_]*)\]/g;
      while ((m = r2.exec(s))) uiFormRefs.push({ name: m[1], file: fc.file, line: offsetLine(t, m.index), fn: ownerAt[i], kind: 'selector' });
    }
  }
  analysis.uiFormRefs = uiFormRefs;
  for (const ref of uiFormRefs) {
    if (!forms.has(ref.name)) forms.set(ref.name, { name: ref.name, branches: [], missingHandler: true });
    const f = forms.get(ref.name);
    f.uiRefs = f.uiRefs || [];
    if (!f.uiRefs.some(u => u.file === ref.file && u.line === ref.line)) f.uiRefs.push({ file: ref.file, line: ref.line, fn: ref.fn, kind: ref.kind });
  }
  for (const [name, f] of forms) {
    f.uiRefs = f.uiRefs || [];
    f.branches.sort((x, y) => y.score - x.score || x.line - y.line);
    const primary = f.branches[0] || null;
    f.primary = primary;
    f.line = primary ? primary.line : (f.uiRefs[0]?.line || 1);
    f.endLine = primary ? primary.endLine : f.line;
    f.file = primary ? 'events.js' : (f.uiRefs[0]?.file || 'events.js');
    f.calls = primary ? primary.calls : [];
    // inline guard from all branches (prefer primary + sibling branches with guards)
    let inlineTier = 'NONE', inlineExpr = '', inlineLine = null;
    if (submitBody && primary) {
      const tk = submitBody.fc.tokens;
      // inspect from `if` start (primary.line) through branch end
      const startTok = Math.max(0, primary.branchA - 12);
      const sliceToks = tk.slice(startTok, primary.branchB);
      const fakeFn = { tokens: sliceToks, src: submitBody.fc.src, bodyStart: 0, bodyEnd: sliceToks.length, line: primary.line };
      // simpler: check conditions directly via regex on branch + condition prefix
      const prefixSrc = submitBody.fc.src.slice(tk[startTok].s, tk[Math.min(tk.length - 1, primary.branchB)].e);
      // check guard patterns `!isHQ()` or `!(isHQ()...)` with early return
      const gm = prefixSrc.match(/if\s*\(([^{]*(?:isHQ|isOwner|isRegional|canManage)\s*\([^)]*\)[^{]*)\)\s*(?:\{\s*)?return/);
      if (gm && /!/.test(gm[1])) {
        inlineTier = classifyPermExpr(gm[1]);
        inlineExpr = gm[1].replace(/\s+/g, '');
        inlineLine = primary.line;
      }
      void fakeFn;
    }
    f.inlineGuardTier = inlineTier;
    f.inlineGuardExpr = inlineExpr;
    f.inlineGuardLine = inlineLine;
    // guardAction may list form name too
    const gr = analysis.actionGuard.get(name) || [];
    let gaTier = 'NONE';
    for (const g of gr) if (tierRank(g.tier) > tierRank(gaTier)) gaTier = g.tier;
    f.guardActionTier = gaTier;
    f.domainId = routeDomainIdForFn(analysis, f.uiRefs.find(r => r.fn)?.fn) || 'general';
  }
  analysis.forms = forms;

  // 7. Modals & drawers
  for (const fn of analysis.allFunctions) {
    const { tokens } = fn;
    let openModalLine = null, title = '';
    for (let i = fn.bodyStart + 1; i < fn.bodyEnd; i++) {
      if (tokens[i].t === 'id' && tokens[i].v === 'openModal' && tokens[i + 1]?.v === '(') {
        openModalLine = tokens[i].line;
        const t1 = tokens[i + 2];
        if (t1?.t === 'str') title = t1.v;
        break;
      }
    }
    const nameModal = /^open[A-Za-z0-9]*Modal/.test(fn.name) || (/Modal$/.test(fn.name) && openModalLine);
    const nameDrawer = /^open[A-Za-z0-9]*Drawer/.test(fn.name) || (/Drawer/.test(fn.name) && openModalLine);
    fn.isModal = Boolean(openModalLine || nameModal || nameDrawer) && !['openModal', 'closeModal'].includes(fn.name);
    fn.modalKind = fn.isModal ? (nameDrawer || /Drawer/.test(fn.name) ? 'drawer' : 'modal') : null;
    if (fn.isModal) {
      if (!title) {
        for (let i = fn.bodyStart + 1; i < fn.bodyEnd; i++) {
          if (tokens[i].t === 'quasi' || tokens[i].t === 'str') {
            const hm = String(tokens[i].v).match(/<h3[^>]*>([^<]{1,40})<\/h3>/);
            if (hm) { title = cleanLabel(hm[1]); break; }
          }
        }
      }
      fn.modalTitle = title || cleanLabel(fn.name.replace(/^open/, '').replace(/(Modal|Drawer)$/, '')) || fn.name;
    }
  }

  // 8. Subtabs from tab actions & view state keys
  const actionToState = new Map();
  if (handleFn) {
    const tk = handleFn.tokens;
    for (const [name, a] of actions) {
      if (a.branchA < 0) continue;
      for (let i = a.branchA; i < a.branchB; i++) {
        // view . key = v
        if (tk[i].v === 'view' && tk[i + 1]?.v === '.' && tk[i + 2]?.t === 'id' && tk[i + 3]?.v === '=' && tk[i + 4]?.t === 'id' && tk[i + 4].v === 'v') {
          const key = tk[i + 2].v;
          if (!actionToState.has(name)) actionToState.set(name, key);
        }
      }
    }
  }
  const subtabs = new Map(); // key `${stateKey}::${value}`
  const isPlausibleTabValue = v => /^[a-z][a-zA-Z0-9]{0,23}$/.test(String(v || ''));
  const addSubtab = (stateKey, value, label, info) => {
    if (!isPlausibleTabValue(value)) return;
    const key = `${stateKey}::${value}`;
    if (!subtabs.has(key)) subtabs.set(key, { key, stateKey, value, label: label || '', labels: [], lines: [], actions: [], page: info.page || TAB_ROUTE_HINTS[stateKey] || null, hidden: Boolean(info.hidden), file: info.file, line: info.line });
    const s = subtabs.get(key);
    if (label && !s.label) s.label = label;
    if (label && hasCJK(label) && !s.labels.includes(label)) s.labels.push(label);
    if (!s.lines.includes(info.line)) s.lines.push(info.line);
    if (info.action && !s.actions.includes(info.action)) s.actions.push(info.action);
    if (!info.hidden) s.hidden = false;
    if (!s.page && info.page) s.page = info.page;
  };

  const candidateTabStateKeys = new Set([...Object.keys(TAB_ROUTE_HINTS), ...actionToState.values()]);
  // gather direct `view.KEY === 'value'` strings and btn calls with state key action
  for (const [act, stateKey] of actionToState) {
    if (!candidateTabStateKeys.has(stateKey)) continue;
    for (const fc of Object.values(files)) {
      const { tokens, ownerAt } = fc;
      for (let i = 0; i < tokens.length; i++) {
        const t = tokens[i];
        if (t.t === 'id' && t.v === 'btn' && tokens[i + 1]?.v === '(' && tokens[i + 2]?.t === 'str' && tokens[i + 2].v === act) {
          const { args } = callArgs(tokens, i + 1);
          const page = routeKeyForFn(analysis, ownerAt[i]);
          if (args[0] && args[4]) {
            const v = evalStatic(tokens, args[4][0], args[4][1], fc.src);
            if (typeof v === 'string') {
              const lbl = args[1] ? staticLabelFromTokens(tokens, args[1][0], args[1][1]) : '';
              addSubtab(stateKey, v, lbl, { file: fc.file, line: t.line, action: act, page });
            }
          }
        }
        // data-a="act" ... data-v="val" in quasi
        if ((t.t === 'quasi' || t.t === 'str')) {
          const s = String(t.v);
          const re = new RegExp(`data-a=["']${act.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`, 'g');
          let m;
          while ((m = re.exec(s))) {
            const around = s.slice(Math.max(0, m.index - 40), Math.min(s.length, m.index + 220));
            const vm = around.match(/data-v\s*=\s*["']([A-Za-z][A-Za-z0-9_-]*)["']/);
            if (vm && isPlausibleTabValue(vm[1])) {
              const gtIdx = s.indexOf('>', m.index);
              const after = gtIdx !== -1 ? s.slice(gtIdx + 1, gtIdx + 160) : '';
              let lbl = cleanLabel(after, 30).split('(')[0].trim();
              // look into subsequent quasi tokens of same template for label text
              if (!hasCJK(lbl) && t.tp) {
                let extra = '';
                for (let k = i + 1; k < Math.min(tokens.length, i + 30) && tokens[k].tp === t.tp; k++) {
                  if (tokens[k].t === 'quasi') extra += ' ' + tokens[k].v;
                }
                lbl = cleanLabel(lbl + ' ' + extra, 40).split('(')[0].trim() || lbl;
              }
              const line = offsetLine(t, m.index);
              if (hasCJK(lbl)) addSubtab(stateKey, vm[1], lbl, { file: fc.file, line, action: act, page: routeKeyForFn(analysis, ownerAt[i]) });
            }
          }
        }
      }
    }
  }
  // array-of-pairs and object arrays mapped directly to tab buttons
  const findActionInMapBody = (tokens, openParen, closeParen) => {
    for (let k = openParen + 1; k < Math.min(closeParen, tokens.length); k++) {
      const tk = tokens[k];
      if (tk.t === 'id' && (tk.v === 'btn' || tk.v === 'mini') && tokens[k + 1]?.v === '(' && tokens[k + 2]?.t === 'str') {
        return { action: tokens[k + 2].v, line: tk.line };
      }
      if ((tk.t === 'quasi' || tk.t === 'str') && /data-a=/.test(String(tk.v))) {
        const m = String(tk.v).match(/data-a=["']([A-Za-z_][A-Za-z0-9_]*)["']/);
        if (m) return { action: m[1], line: tk.line };
      }
    }
    return null;
  };
  const pageForStateKey = (stateKey, fn) => TAB_ROUTE_HINTS[stateKey] || routeKeyForFn(analysis, fn.name) || 'home';

  for (const fn of analysis.allFunctions) {
    const { tokens, src } = fn;
    const handledArrays = new Set();
    for (let i = fn.bodyStart; i < fn.bodyEnd; i++) {
      if (tokens[i].v !== '[' || typeof tokens[i].m !== 'number') continue;
      const close = tokens[i].m;
      let mapOpenParen = -1;
      if (tokens[close + 1]?.v === '.' && tokens[close + 2]?.v === 'map' && tokens[close + 3]?.v === '(') {
        mapOpenParen = close + 3;
      } else if (tokens[i - 1]?.v === '=' && tokens[i - 2]?.t === 'id' && /tab/i.test(tokens[i - 2].v)) {
        const varName = tokens[i - 2].v;
        for (let k = close + 1; k < Math.min(fn.bodyEnd, close + 600); k++) {
          if (tokens[k].t === 'id' && tokens[k].v === varName && tokens[k + 1]?.v === '.' && tokens[k + 2]?.v === 'map' && tokens[k + 3]?.v === '(') {
            mapOpenParen = k + 3; break;
          }
        }
      }
      if (mapOpenParen < 0 || handledArrays.has(i)) continue;
      const mapCloseParen = tokens[mapOpenParen]?.m;
      if (typeof mapCloseParen !== 'number') continue;
      const hit = findActionInMapBody(tokens, mapOpenParen, mapCloseParen);
      if (!hit || !actionToState.has(hit.action)) continue;
      const stateKey = actionToState.get(hit.action);
      handledArrays.add(i);

      // array of pairs
      const firstInner = tokens[i + 1]?.v === '[' ? i + 1 : -1;
      if (firstInner !== -1) {
        const pairs = [];
        for (const [pa, pb] of splitTopLevel(tokens, i + 1, close, ',')) {
          if (pa >= pb || tokens[pa].v !== '[' || typeof tokens[pa].m !== 'number') continue;
          const inner = splitTopLevel(tokens, pa + 1, tokens[pa].m, ',');
          if (!inner.length) continue;
          const v0 = evalStatic(tokens, inner[0][0], inner[0][1], src);
          if (typeof v0 !== 'string' || !isPlausibleTabValue(v0)) continue;
          let lbl = '';
          for (const part of inner.slice(1)) {
            const cand = staticLabelFromTokens(tokens, part[0], part[1]).replace(/\s*[(（].*$/, '').trim();
            if (cand && hasCJK(cand)) { lbl = cand; break; }
          }
          pairs.push({ v: v0, lbl, line: tokens[pa].line });
        }
        if (pairs.length) {
          for (const p of pairs) addSubtab(stateKey, p.v, p.lbl, { file: fn.file, line: p.line || tokens[i].line, action: hit.action, page: pageForStateKey(stateKey, fn) });
          continue;
        }
      }
      // array of {id,label} objects
      const val = evalStatic(tokens, i, close + 1, src);
      if (Array.isArray(val) && val.length && val.length <= 30 && val[0] && typeof val[0] === 'object' && !Array.isArray(val[0]) && typeof val[0].id === 'string') {
        for (const item of val) {
          if (typeof item?.id !== 'string' || !isPlausibleTabValue(item.id)) continue;
          const lbl = typeof item.label === 'string' ? item.label : (typeof item.name === 'string' ? item.name : '');
          addSubtab(stateKey, item.id, lbl, { file: fn.file, line: tokens[i].line, action: hit.action, page: pageForStateKey(stateKey, fn) });
        }
      }
    }

    // named constants like STATS_TAB_DEFS / VEH_TABS mapped to tab buttons
    for (let i = fn.bodyStart; i < fn.bodyEnd; i++) {
      const tk = tokens[i];
      if (tk.t !== 'id' || !analysis.constants.has(tk.v) || tokens[i + 1]?.v !== '.' || tokens[i + 2]?.v !== 'map' || tokens[i + 3]?.v !== '(') continue;
      const cObj = analysis.constants.get(tk.v);
      if (!Array.isArray(cObj.value) || !cObj.value.length || cObj.value.length > 30) continue;
      const mapClose = tokens[i + 3].m;
      if (typeof mapClose !== 'number') continue;
      const hit = findActionInMapBody(tokens, i + 3, mapClose);
      if (!hit || !actionToState.has(hit.action)) continue;
      const stateKey = actionToState.get(hit.action);
      for (const item of cObj.value) {
        if (Array.isArray(item)) {
          const v = item[0];
          if (typeof v !== 'string' || !isPlausibleTabValue(v)) continue;
          const lbl = item.slice(1).find(x => typeof x === 'string' && hasCJK(x)) || '';
          addSubtab(stateKey, v, lbl, { file: fn.file, line: tokens[i].line, action: hit.action, page: pageForStateKey(stateKey, fn) });
        } else if (item && typeof item === 'object' && typeof item.id === 'string' && isPlausibleTabValue(item.id)) {
          addSubtab(stateKey, item.id, item.label || item.name || '', { file: fn.file, line: tokens[i].line, action: hit.action, page: pageForStateKey(stateKey, fn) });
        }
      }
    }
  }

  // hidden sub-view values via view.<stateKey> === 'value' in page renderers
  const allStateKeys = new Set([...candidateTabStateKeys, ...Object.keys(TAB_ROUTE_HINTS)]);
  for (const stateKey of allStateKeys) {
    const actionsForKey = [...actionToState.entries()].filter(([, k]) => k === stateKey).map(([a]) => a);
    for (const fn of analysis.allFunctions) {
      const { tokens } = fn;
      for (let i = fn.bodyStart; i < fn.bodyEnd; i++) {
        if (tokens[i].v === 'view' && tokens[i + 1]?.v === '.' && tokens[i + 2]?.v === stateKey && (tokens[i + 3]?.v === '===' || tokens[i + 3]?.v === '==') && tokens[i + 4]?.t === 'str') {
          const v = tokens[i + 4].v;
          if (isPlausibleTabValue(v)) {
            addSubtab(stateKey, v, '', { file: fn.file, line: tokens[i].line, action: actionsForKey[0], page: pageForStateKey(stateKey, fn), hidden: true });
          }
        }
      }
    }
  }

  // attach labels & page fallbacks, pick primary label (prefer CJK short)
  analysis.subtabs = [...subtabs.values()].map(s => {
    if (!s.page) s.page = TAB_ROUTE_HINTS[s.stateKey] || 'home';
    const cands = [s.label, ...s.labels].filter(x => x && hasCJK(x)).map(x => x.replace(/\s*[(（].*$/, '').replace(/\s*↗.*$/, '').replace(/^返回/, '').replace(/^前往/, '').trim());
    const pool = cands.length ? cands : [s.label || s.value];
    pool.sort((a, b) => a.length - b.length);
    s.label = pool[0].replace(/\s+/g, ' ').trim();
    const r = analysis.routeMap.get(s.page);
    s.file = s.file || r?.file || 'shell.js';
    return s;
  }).sort((a, b) => a.stateKey.localeCompare(b.stateKey) || a.value.localeCompare(b.value));

  // 9. route -> subtab panel functions (for breadcrumb context)
  for (const s of analysis.subtabs) {
    const r = analysis.routeMap.get(s.page);
    if (!r) continue;
    const fn = analysis.functionsByName.get(r.renderer);
    s.panelFns = [];
    if (!fn) continue;
    const tk = fn.tokens;
    // scan if/else-if chains comparing identifier (sub, mainTab, kpView, activeTab etc) to tab value strings
    const matchedRanges = [];
    const assignedValues = new Set();
    for (let i = fn.bodyStart + 1; i < fn.bodyEnd; i++) {
      if (tk[i].t === 'id' && tk[i].v === 'if' && tk[i + 1]?.v === '(') {
        const open = i + 1, close = tk[open].m;
        if (typeof close !== 'number') continue;
        const vals = [];
        for (let k = open + 1; k < close; k++) {
          if (tk[k].t === 'str' && analysis.subtabs.some(x => x.stateKey === s.stateKey && x.value === tk[k].v)) vals.push(tk[k].v);
        }
        if (!vals.length) continue;
        let bs = close + 1, be;
        if (tk[bs]?.v === '{') { be = tk[bs].m; bs++; } else be = findStmtEnd(tk, bs, fn.bodyEnd);
        const fns = getKnownCallsInRange(tk, bs, be, knownFns).map(c => c.callee).filter(c => c !== fn.name);
        for (const v of vals) {
          assignedValues.add(v);
          if (v === s.value) s.panelFns.push(...fns.filter(x => x !== 'row' && x !== 'btn' && x !== 'pageHead' && x !== 'section'));
        }
        matchedRanges.push([bs, be]);
        i = close;
      }
    }
    // final else branches -> remaining values
    for (let i = fn.bodyStart + 1; i < fn.bodyEnd; i++) {
      if (tk[i].t === 'id' && tk[i].v === 'else' && tk[i + 1]?.v === '{') {
        const be = tk[i + 1].m;
        const fns = getKnownCallsInRange(tk, i + 2, be, knownFns).map(c => c.callee).filter(c => !['row', 'btn', 'pageHead', 'section'].includes(c));
        // if s.value not explicitly matched by any if, attach
        if (!assignedValues.has(s.value)) s.panelFns.push(...fns);
        i = be;
      }
    }
    s.panelFns = [...new Set(s.panelFns)].slice(0, 12);
  }

  // 10. localStorage accesses
  const storageAccesses = [];
  for (const fc of Object.values(files)) {
    const { tokens, ownerAt } = fc;
    for (let i = 0; i < tokens.length - 3; i++) {
      if (tokens[i].t === 'id' && tokens[i].v === 'localStorage' && tokens[i + 1]?.v === '.' && ['getItem', 'setItem', 'removeItem'].includes(tokens[i + 2]?.v) && tokens[i + 3]?.v === '(') {
        const method = tokens[i + 2].v, open = i + 3, close = tokens[open].m ?? open;
        // resolve key expression parts joined by '+'
        const parts = [];
        for (let k = open + 1; k < close; k++) {
          const tk = tokens[k];
          if (tk.t === 'str') parts.push(tk.v);
          else if (tk.t === 'id' && constStrings.has(tk.v)) parts.push(constStrings.get(tk.v));
          else if (tk.t === 'id') parts.push('${' + tk.v + '}');
        }
        const keyExpr = parts.length ? parts.join('') : compactSource(fc.src, tokens, open + 1, close);
        storageAccesses.push({
          key: keyExpr, method, mode: method === 'getItem' ? 'read' : 'write', file: fc.file, line: tokens[i].line,
          fromId: ownerAt[i] ? `fn:${ownerAt[i]}` : `file:${fc.file}`, fromType: ownerAt[i] ? 'fn' : 'file', fnName: ownerAt[i],
        });
      }
    }
  }
  analysis.storageAccesses = storageAccesses;

  // 11. Dataflow store accesses
  const fnReturns = new Map();
  const specialReturns = new Map([['dirRuleOf', makeOrigin(['dirRule'])]]);
  const runner = createDataflowRunner({ functionsByName: analysis.functionsByName, fnReturns, constStrings, specialReturns, knownFns: analysis.knownFns });
  for (let pass = 0; pass < 4; pass++) {
    let changed = 0;
    const keyOf = o => o ? JSON.stringify(o) : 'null';
    const prevSnapshot = new Map([...fnReturns.entries()].map(([k, v]) => [k, keyOf(v)]));
    for (const fn of analysis.allFunctions) {
      if (fn.name === 'handle') continue;
      const res = runner.runScope({
        tokens: fn.tokens, startIdx: fn.bodyStart + 1, endIdx: fn.bodyEnd, src: fn.src,
        paramRange: [fn.paramA, fn.paramB], currentFnName: fn.name, collectAccesses: false, collectReturns: true,
      });
      const merged = mergeOrigins(res.returns);
      if (keyOf(merged) !== prevSnapshot.get(fn.name)) changed++;
      fnReturns.set(fn.name, merged);
    }
    if (changed === 0) break;
  }
  analysis.fnReturns = fnReturns;

  const rawAccesses = [];
  for (const fn of analysis.allFunctions) {
    if (fn.name === 'handle') continue; // handled per-action below
    const res = runner.runScope({
      tokens: fn.tokens, startIdx: fn.bodyStart + 1, endIdx: fn.bodyEnd, src: fn.src,
      paramRange: [fn.paramA, fn.paramB], collectAccesses: true, collectReturns: false,
      fromId: `fn:${fn.name}`, fromType: 'fn', file: fn.file, scopeLabel: fn.name, currentFnName: fn.name,
    });
    rawAccesses.push(...res.accesses);
  }
  // per-action branch accesses
  const actionBranches = analysis.actionsMetaGroup || new Map();
  for (const [act, groups] of actionBranches) {
    const fc = handleFn;
    for (const g of groups) {
      const res = runner.runScope({
        tokens: fc.tokens, startIdx: g.branchA, endIdx: g.branchB, src: fc.src,
        collectAccesses: true, collectReturns: false, fromId: `action:${act}`, fromType: 'action', file: fc.file, scopeLabel: act,
      });
      rawAccesses.push(...res.accesses);
    }
  }
  // per-form primary branch accesses (inline submit handlers)
  for (const f of forms.values()) {
    if (!f.primary || !submitBody) continue;
    const fc = submitBody.fc;
    const res = runner.runScope({
      tokens: fc.tokens, startIdx: f.primary.branchA, endIdx: f.primary.branchB, src: fc.src,
      collectAccesses: true, collectReturns: false, fromId: `form:${f.name}`, fromType: 'form', file: fc.file, scopeLabel: `submit:${f.name}`,
    });
    rawAccesses.push(...res.accesses);
  }
  // dedupe accesses globally by (fromId, path, line, mode)
  const accessSeen = new Set();
  analysis.storeAccesses = [];
  for (const a of rawAccesses) {
    if (!a.path || !a.store) continue;
    if (a.path.split('.').length > 8) continue;
    const key = `${a.fromId}|${a.path}|${a.line}|${a.mode}`;
    if (accessSeen.has(key)) continue;
    accessSeen.add(key);
    analysis.storeAccesses.push(a);
  }

  // Build stores & fields sets
  const storesSet = new Set();
  const fieldsSet = new Map();
  for (const fc of Object.values(files)) {
    const { tokens } = fc;
    for (let i = 0; i < tokens.length - 2; i++) {
      if (tokens[i].t === 'id' && tokens[i].v === 'db' && tokens[i + 1]?.v === '.' && tokens[i + 2]?.t === 'id') {
        if (!['actor', 'person'].includes(tokens[i + 2].v) || true) storesSet.add(tokens[i + 2].v);
      }
    }
  }
  for (const a of analysis.storeAccesses) {
    storesSet.add(a.store);
    if (isFieldPath(a.path)) fieldsSet.set(a.path, { path: a.path, store: a.store });
  }
  for (const [p] of analysis.defaultFieldCatalog) {
    const st = storeOfPath(p);
    if (st) storesSet.add(st);
    if (isFieldPath(p)) fieldsSet.set(p, { path: p, store: storeOfPath(p) });
  }
  analysis.stores = [...storesSet].sort().map(s => ({ store: s, path: `db.${s}`, label: STORE_LABELS[s] || s, domainId: storeDomainId(s) }));
  analysis.storeSet = storesSet;
  analysis.fieldPaths = [...fieldsSet.values()].sort((a, b) => a.path.localeCompare(b.path)).map(f => ({
    ...f,
    domainId: fieldDomainId(f.path),
  }));

  // function domain based on route callers
  computeRouteAssociations(analysis);
  for (const fn of analysis.allFunctions) {
    fn.domainId = routeDomainIdForFn(analysis, fn.name) || domainByNameHint(fn.name) || 'general';
  }

  // 12. Seed vehicle fields inventory & local constants cleanup
  delete analysis.actionsMetaGroup;
  delete analysis.ownerAt;

  // 13. Tests
  analyzeTests(analysis, testMap);

  return analysis;
}

function isFieldPath(p) {
  if (!p) return false;
  if (p.includes('*')) return false;
  if (p.startsWith('dirRule.')) return p.split('.').length >= 2;
  if (!p.startsWith('db.')) return false;
  const rest = p.slice(3);
  // must contain property after store, ignoring [] element markers
  const dotCount = (rest.match(/\./g) || []).length;
  return dotCount >= 1;
}

function fieldDomainId(path) {
  if (path.includes('powertrainTypes') || path.includes('energyKpis') || path.startsWith('db.vehicleTemplates')) return 'vehicle';
  if (path.startsWith('dirRule') || path.startsWith('db.dirRules')) return 'knowledge';
  if (path.startsWith('db.cfg.')) return path.includes('expWarn') || path.includes('feishuDigest') ? 'knowledge' : 'config';
  const st = storeOfPath(path);
  return storeDomainId(st);
}

function domainByNameHint(name) {
  if (/^(save|add|del|edit|update|create|toggle|publish|copy).*Tpl/i.test(name)) return 'config';
  if (/Task/i.test(name)) return 'task';
  if (/Veh|Vehicle|Trim|Comp/i.test(name)) return 'vehicle';
  if (/Tag|Dir|Catalog/i.test(name)) return 'knowledge';
  if (/Kp|Drill|Question/i.test(name)) return 'kp';
  return null;
}

function routeKeyForFn(analysis, fnName) {
  if (!fnName) return null;
  for (const r of analysis.routes) if (r.renderer === fnName) return r.route;
  return null;
}

function routeDomainIdForFn(analysis, fnName) {
  if (!fnName) return null;
  const rk = routeKeyForFn(analysis, fnName);
  if (rk) return routeDomainId(rk);
  const callers = analysis.fnCallers ? analysis.fnCallers.get(fnName) : null;
  if (callers && callers.size) {
    const domains = new Map();
    for (const c of callers) {
      const d = routeDomainIdForFnDepth(analysis, c, new Set());
      if (d) domains.set(d, (domains.get(d) || 0) + 1);
    }
    const sorted = [...domains.entries()].sort((a, b) => b[1] - a[1]);
    if (sorted.length) return sorted[0][0];
  }
  return null;
}

function routeDomainIdForFnDepth(analysis, fnName, seen) {
  if (!fnName || seen.has(fnName) || seen.size > 8) return null;
  seen.add(fnName);
  const rk = routeKeyForFn(analysis, fnName);
  if (rk) return routeDomainId(rk);
  const callers = analysis.fnCallers?.get(fnName);
  if (!callers) return null;
  for (const c of callers) {
    const d = routeDomainIdForFnDepth(analysis, c, seen);
    if (d) return d;
  }
  return null;
}

function computeRouteAssociations(analysis) {
  const callers = new Map();
  for (const [caller, calls] of analysis.callsMap) {
    for (const c of calls) {
      if (!callers.has(c.callee)) callers.set(c.callee, new Set());
      callers.get(c.callee).add(caller);
    }
  }
  analysis.fnCallers = callers;
  // compute nearest enclosing routes for every function via reverse BFS through callers, modals, forms
  const routeByRenderer = new Map(analysis.routes.map(r => [r.renderer, r.route]));
  const routesForFnCache = new Map();
  function routesForFn(fnName, depth = 0, seen = new Set()) {
    if (!fnName) return [];
    if (routesForFnCache.has(fnName)) return routesForFnCache.get(fnName);
    if (depth > 7 || seen.has(fnName)) return [];
    seen = new Set(seen); seen.add(fnName);
    const out = new Set();
    if (routeByRenderer.has(fnName)) out.add(routeByRenderer.get(fnName));
    // callers in call graph
    for (const c of analysis.fnCallers?.get(fnName) || []) {
      if (routeByRenderer.has(c)) out.add(routeByRenderer.get(c));
      else if (depth < 4) for (const r of routesForFn(c, depth + 1, seen)) out.add(r);
    }
    const list = [...out];
    routesForFnCache.set(fnName, list);
    return list;
  }
  analysis.routesForFn = routesForFn;
}

// ---------------- Tests extraction ----------------

function analyzeTests(analysis, testMap) {
  const testBlocks = [];
  const testRefs = [];
  const routeKeys = analysis.validRouteKeys;
  const actionNames = new Set(analysis.actions.keys());
  const formNames = new Set(analysis.forms.keys());
  const fnNames = analysis.knownFns;
  const storeNames = analysis.storeSet;
  const SKIP_FN = new Set(['handle', 'nav', 'go', 'changePage', 'render', 'save', 'toast', 'evaluate', 'click', 'fill', 'locator', 'open', 'test', 'check', 'pass', 'fail', 'assert', 'String', 'Number', 'Boolean', 'Array', 'Object', 'JSON', 'Math', 'Date', 'Set', 'Map', 'Promise', 'RegExp', 'Error', 'structuredClone', 'setTimeout', 'clearTimeout']);

  const storeFieldHint = {
    trimColumns: 'db.vehicleTemplates[].trimColumns',
    requiredFields: 'db.vehicleTemplates[].requiredFields',
    energyKpis: 'db.dicts.powertrainTypes[].energyKpis',
    editScope: 'dirRule.editScope',
    reviewRoles: 'dirRule.reviewRoles',
    coOwners: 'dirRule.coOwners',
  };

  for (const [file, src] of Object.entries(testMap).sort(([a], [b]) => a.localeCompare(b))) {
    // 图谱工具自身的测试包含合成微夹具字符串，不作为业务回归测试锁统计，避免自引用噪音
    if (file === 'impact-graph.test.mjs') continue;
    const tokens = tokenize(src);
    const blocks = [];
    // iteration-style pass('ID', 'title')
    for (let i = 0; i < tokens.length - 3; i++) {
      if (tokens[i].t === 'id' && tokens[i].v === 'pass' && tokens[i + 1]?.v === '(' && tokens[i + 2]?.t === 'str') {
        const id = tokens[i + 2].v;
        // title = second arg string
        let title = '';
        const { args } = callArgs(tokens, i + 1);
        if (args[1] && tokens[args[1][0]]?.t === 'str') title = tokens[args[1][0]].v;
        // enclosing try block
        let bestOpen = -1;
        for (let j = i - 1; j >= 0; j--) {
          if (tokens[j].t === 'id' && tokens[j].v === 'try' && tokens[j + 1]?.v === '{') {
            const close = tokens[j + 1].m;
            if (close && close > i) { bestOpen = j + 1; break; }
          }
        }
        const a = bestOpen !== -1 ? bestOpen + 1 : Math.max(0, i - 30);
        const b = bestOpen !== -1 ? tokens[bestOpen].m : i + 30;
        blocks.push({ name: id, label: title || id, a, b, line: tokens[bestOpen !== -1 ? bestOpen - 1 : i].line, endLine: tokens[Math.min(tokens.length - 1, b)]?.line || tokens[i].line });
      } else if (tokens[i].t === 'id' && (tokens[i].v === 'test' || tokens[i].v === 'check') && tokens[i + 1]?.v === '(') {
        const { args } = callArgs(tokens, i + 1);
        if (!args.length) continue;
        const [a0, b0] = args[0];
        let title = '';
        if (b0 === a0 + 1 && (tokens[a0].t === 'str' || tokens[a0].t === 'quasi')) title = tokens[a0].v;
        else if (tokens[a0]?.t === 'str') title = tokens[a0].v;
        if (!title) continue;
        let a = i + 1, b = (tokens[i + 1].m ?? i + 1);
        if (args[1]) { a = args[1][0]; b = args[1][1]; }
        blocks.push({ name: title.split(/[ ·:：]/)[0].slice(0, 40) || title.slice(0, 24), label: title, a, b, line: tokens[i].line, endLine: tokens[Math.min(tokens.length - 1, b)]?.line || tokens[i].line, kind: tokens[i].v });
      }
    }

    for (let bi = 0; bi < blocks.length; bi++) {
      const blk = blocks[bi];
      const id = `test:${file}:${bi + 1}:${blk.name}`.replace(/\s+/g, '_');
      const refMap = new Map();
      const addRef = (targetId, kind, line, detail) => {
        if (!targetId) return;
        const key = `${kind}|${targetId}`;
        if (!refMap.has(key)) refMap.set(key, { targetId, kind, line, lines: [line], detail: detail || '', count: 1 });
        else {
          const r = refMap.get(key);
          if (!r.lines.includes(line)) r.lines.push(line);
          r.count++;
        }
      };

      for (let k = Math.max(0, blk.a); k < Math.min(tokens.length, blk.b); k++) {
        const t = tokens[k];
        const line = t.line;
        if (t.t === 'str' || t.t === 'quasi') {
          const s = String(t.v);
          let m;
          const ra = /\bdata-a\s*=\s*["']?([A-Za-z_][A-Za-z0-9_]*)["']?/g;
          while ((m = ra.exec(s))) if (actionNames.has(m[1])) addRef(`action:${m[1]}`, 'action', line, m[1]);
          const rf = /\bdata-f\s*=\s*["']?([A-Za-z_][A-Za-z0-9_]*)["']?/g;
          while ((m = rf.exec(s))) if (formNames.has(m[1])) addRef(`form:${m[1]}`, 'form', line, m[1]);

          const v = s.trim();
          if (routeKeys.has(v)) addRef(`route:${v}`, 'route', line, v);
          if (v.includes('|')) {
            const [p0, p1] = v.split('|');
            if (routeKeys.has(p0)) {
              addRef(`route:${p0}`, 'route', line, p0);
              const subHit = analysis.subtabs.find(s => s.page === p0 && s.value === p1);
              if (subHit) addRef(`subtab:${subHit.stateKey}:${subHit.value}`, 'subtab', line, `${subHit.stateKey}=${p1}`);
            }
          }
          if (actionNames.has(v)) addRef(`action:${v}`, 'action', line, v);
          if (formNames.has(v)) addRef(`form:${v}`, 'form', line, v);
          // `kbConfigSub` object literal keys like kbCfgSub:'vehTpl'
          if (/^(kbCfgSub|trainCfgSub|vehAdminTab|statSub|thMain|kpView|scMain|dirTab|vehTab)$/.test(v)) { /* handled via object key below */ }
        }
        if (t.t === 'id') {
          // object literal key kbCfgSub:'vehTpl' or {vehTab:'spec'}
          if (tokens[k + 1]?.v === ':' && tokens[k + 2]?.t === 'str' && (tokens[k - 1]?.v === '{' || tokens[k - 1]?.v === ',')) {
            const keyName = t.v, val = tokens[k + 2].v;
            if (/Sub$|Tab$|Main$|^kpView$/.test(keyName)) {
              const stateKey = keyName === 'dirTab' ? 'dirTab' : keyName;
              const hit = analysis.subtabs.find(s => s.stateKey === stateKey && s.value === val);
              if (hit) addRef(`subtab:${hit.stateKey}:${hit.value}`, 'subtab', line, `${stateKey}=${val}`);
            }
          }
          // function refs (calls)
          if (fnNames.has(t.v) && !SKIP_FN.has(t.v) && tokens[k + 1]?.v === '(' && tokens[k - 1]?.v !== '.' && tokens[k - 1]?.v !== 'function') {
            addRef(`fn:${t.v}`, 'function', line, t.v);
          }
          // direct db.<store>
          if (t.v === 'db' && tokens[k + 1]?.v === '.' && tokens[k + 2]?.t === 'id') {
            const st = tokens[k + 2].v;
            if (storeNames.has(st)) addRef(`store:${st}`, 'store', line, `db.${st}`);
            if (tokens[k + 3]?.v === '.' && tokens[k + 4]?.t === 'id') {
              const sub = tokens[k + 4].v;
              const p1 = `db.${st}.${sub}`;
              const matchField = analysis.fieldPaths.find(f => f.path === p1 || f.path.startsWith(`db.${st}.[].${sub}`) || f.path === `db.${st}[].${sub}`);
              if (matchField) addRef(`field:${matchField.path}`, 'field', line, matchField.path);
            }
          }
        }
        // property `.storeName` on local variables inside tests
        if (t.t === 'id' && tokens[k - 1]?.v === '.' && (storeNames.has(t.v) || storeFieldHint[t.v])) {
          if (storeNames.has(t.v)) addRef(`store:${t.v}`, 'store', line, t.v);
          if (storeFieldHint[t.v]) {
            const fp = storeFieldHint[t.v];
            addRef(`field:${fp}`, 'field', line, fp);
          }
        }
      }

      testBlocks.push({
        id, file, name: blk.name, label: blk.label, line: blk.line, endLine: blk.endLine,
        kind: blk.kind || 'iteration',
      });
      for (const r of refMap.values()) {
        r.lines.sort((x, y) => x - y);
        testRefs.push({ blockId: id, blockFile: file, ...r });
      }
    }
  }
  analysis.testBlocks = testBlocks;
  analysis.testRefs = testRefs;
}

// Exported helpers for tests / external consumers
export { classifyPermExpr, storeOfPath, STORE_LABELS, DOMAINS };
