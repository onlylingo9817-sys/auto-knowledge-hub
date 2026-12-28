// Impact query engine over the generated graph. Pure functions (used by CLI and tests).

import { DOMAINS, STORE_ALIASES } from './rules.mjs';
import { tierRank } from './permissions.mjs';

const FLOW_TYPES = new Set(['renders', 'calls', 'opens', 'handles', 'ui-action', 'ui-form', 'controlled-by']);
const REV_FLOW_TYPES = new Set([...FLOW_TYPES, 'contains']); // contains filtered to subtab edges only

function norm(s) {
  return String(s || '').trim().toLowerCase();
}
function stripIdx(s) {
  return String(s || '').replace(/\[\]/g, '');
}

function subsequenceScore(query, target) {
  if (!query || !target) return 0;
  let qi = 0, qMatches = 0;
  for (let ti = 0; ti < target.length && qi < query.length; ti++) {
    if (target[ti] === query[qi]) { qi++; qMatches++; }
  }
  return qi === query.length ? Math.round(25 * (query.length / Math.max(1, target.length))) : 0;
}

const cacheByGraph = new WeakMap();
function getIndexes(graph) {
  if (cacheByGraph.has(graph)) return cacheByGraph.get(graph);
  const nodesById = new Map();
  const inEdges = new Map(), outEdges = new Map();
  const storeByLower = new Map(), fieldByPathLower = new Map(), fieldByShortLower = new Map(), fieldByNameLower = new Map();
  const routesByLower = new Map(), actionsByLower = new Map(), formsByLower = new Map(), fnsByLower = new Map();
  const filesByLower = new Map(), constByLower = new Map(), subtabByValueLower = new Map();
  const labelExact = new Map();

  for (const n of graph.nodes) {
    nodesById.set(n.id, n);
    const lname = norm(n.name);
    if (n.type === 'store') storeByLower.set(lname, n);
    else if (n.type === 'field') {
      fieldByPathLower.set(norm(n.path), n);
      fieldByShortLower.set(norm(n.shortPath), n);
      if (!fieldByNameLower.has(lname)) fieldByNameLower.set(lname, []);
      fieldByNameLower.get(lname).push(n);
    } else if (n.type === 'route') routesByLower.set(lname, n);
    else if (n.type === 'action') actionsByLower.set(lname, n);
    else if (n.type === 'form') formsByLower.set(lname, n);
    else if (n.type === 'function' || n.type === 'modal') {
      if (!fnsByLower.has(lname)) fnsByLower.set(lname, []);
      fnsByLower.get(lname).push(n);
    } else if (n.type === 'file') filesByLower.set(lname, n);
    else if (n.type === 'constant') constByLower.set(lname, n);
    if (n.type === 'subtab') {
      const key = `${n.stateKey}:${n.value}`.toLowerCase();
      subtabByValueLower.set(key, n);
      if (!subtabByValueLower.has(lname)) subtabByValueLower.set(lname, n);
    }
    if (n.label && hasCJK(n.label)) {
      const lk = norm(n.label);
      if (!labelExact.has(lk)) labelExact.set(lk, []);
      labelExact.get(lk).push(n);
    }
  }
  for (const e of graph.edges) {
    if (!inEdges.has(e.to)) inEdges.set(e.to, []);
    inEdges.get(e.to).push(e);
    if (!outEdges.has(e.from)) outEdges.set(e.from, []);
    outEdges.get(e.from).push(e);
  }
  const idx = { nodesById, inEdges, outEdges, storeByLower, fieldByPathLower, fieldByShortLower, fieldByNameLower, routesByLower, actionsByLower, formsByLower, fnsByLower, filesByLower, constByLower, subtabByValueLower, labelExact };
  cacheByGraph.set(graph, idx);
  return idx;
}

function hasCJK(s) {
  return /[\u3400-\u9fff]/.test(String(s || ''));
}

function matchTarget(graph, rawQuery) {
  const idx = getIndexes(graph);
  const q = String(rawQuery || '').trim();
  const ql = norm(q);
  const qNoIdx = norm(stripIdx(q));
  const qStoreName = ql.startsWith('db.') ? ql.slice(3) : ql;
  const exactMap = new Map();
  const addExact = (node, score, reason) => {
    if (!node) return;
    const prev = exactMap.get(node.id);
    if (!prev || score > prev.score) exactMap.set(node.id, { node, score, reason });
  };

  // Direct node ID
  const byId = idx.nodesById.get(q);
  if (byId) addExact(byId, 130, 'node id 精确匹配');

  // Path-like queries (db.vehicleTemplates[].trimColumns, cfg.expWarn, dicts.trainTypes, dirRule.editScope)
  if (ql.startsWith('db.')) {
    const storePart = qStoreName.split('.')[0].split('[')[0];
    if (qStoreName.includes('.')) {
      const f = idx.fieldByPathLower.get(norm(stripIdx(q))) || idx.fieldByPathLower.get(qNoIdx);
      if (f) addExact(f, 118, '字段路径精确匹配');
      else {
        // match non-array path e.g. db.vehicleTemplates.trimColumns
        for (const n of graph.nodes) if (n.type === 'field' && norm(stripIdx(n.path)) === qNoIdx) addExact(n, 115, '字段路径匹配');
      }
    }
    if (idx.storeByLower.has(storePart) && !qStoreName.includes('.')) addExact(idx.storeByLower.get(storePart), 118, 'db 表精确匹配');
  } else {
    // shortPath exact e.g. cfg.expWarn / dicts.powertrainTypes
    const sf = idx.fieldByShortLower.get(qNoIdx);
    if (sf) addExact(sf, 116, '字段路径精确匹配');
    // dirRule.<field> handled by path below
    for (const n of graph.nodes) {
      if (n.type === 'field' && n.path.toLowerCase() === ql) addExact(n, 117, '字段路径精确匹配');
    }
  }

  // Store exact by name
  const stExact = idx.storeByLower.get(qStoreName.includes('.') ? qStoreName.split('.')[0] : qStoreName);
  if (stExact && (!ql.startsWith('db.') || qStoreName === stExact.name.toLowerCase())) {
    if (!q.includes('.') || ql.startsWith('db.')) addExact(stExact, 112, '数据表名精确匹配');
  }

  // Field name exact (energyKpis, editScope, trimColumns) — only if no store of this exact name exists
  if (!stExact) {
    for (const f of idx.fieldByNameLower.get(qNoIdx) || []) addExact(f, 106, '字段名精确匹配');
  }

  // Route exact
  const rExact = idx.routesByLower.get(ql);
  if (rExact) addExact(rExact, 112, '路由精确匹配');

  // Action & Form exact
  const aExact = idx.actionsByLower.get(ql);
  if (aExact) addExact(aExact, 110, '动作精确匹配');
  const fExact = idx.formsByLower.get(ql);
  if (fExact) addExact(fExact, 110, '表单精确匹配');

  // Function / Modal exact
  for (const fn of idx.fnsByLower.get(ql) || []) addExact(fn, 110, fn.type === 'modal' ? '弹窗/抽屉函数精确匹配' : '函数精确匹配');

  // Subtab value / stateKey exact
  if (idx.subtabByValueLower.has(ql)) addExact(idx.subtabByValueLower.get(ql), 108, '子 Tab 值精确匹配');
  for (const n of graph.nodes) {
    if (n.type === 'subtab' && n.stateKey.toLowerCase() === ql) addExact(n, 104, `子 Tab 组 ${n.stateKey} 匹配`);
  }

  // File exact
  const fileExact = idx.filesByLower.get(ql) || idx.filesByLower.get(ql + '.js') || idx.filesByLower.get(ql + '.mjs');
  if (fileExact) addExact(fileExact, 112, '源码文件精确匹配');

  // Constant exact
  if (idx.constByLower.has(ql)) addExact(idx.constByLower.get(ql), 112, '常量精确匹配');

  // Permission function exact
  for (const n of graph.nodes) if (n.type === 'permission' && n.name.toLowerCase() === ql) addExact(n, 110, '权限守卫函数匹配');

  // Label / alias exact (Chinese aliases)
  if (!exactMap.size) {
    for (const n of graph.nodes) {
      if (n.label && n.label.toLowerCase() === ql && (n.type === 'route' || n.type === 'store' || n.type === 'field' || n.type === 'modal')) {
        addExact(n, n.type === 'route' ? 109 : 101, `中文标签「${n.label}」匹配`);
      }
      if (Array.isArray(n.aliases) && n.aliases.some(a => norm(a) === ql || norm(a) === qNoIdx)) {
        if (!exactMap.has(n.id)) addExact(n, 96, `别名「${q}」匹配`);
      }
    }
  }

  if (exactMap.size) {
    const arr = [...exactMap.values()].sort((a, b) => b.score - a.score || a.node.id.localeCompare(b.node.id));
    return { mode: arr.some(x => x.score >= 106) ? 'exact' : 'alias', items: arr };
  }

  // Fuzzy fallback
  const scored = new Map();
  const addFuzzy = (node, score, reason) => {
    if (!node || score <= 0) return;
    if (!scored.has(node.id) || scored.get(node.id).score < score) scored.set(node.id, { node, score, reason });
  };
  for (const n of graph.nodes) {
    if (!['store', 'field', 'route', 'subtab', 'modal', 'function', 'action', 'form', 'file', 'constant'].includes(n.type)) continue;
    const hay = [n.name, n.label, n.shortPath, n.path, ...(n.aliases || [])].filter(Boolean).map(x => String(x).toLowerCase());
    let best = 0, why = '';
    for (const h of hay) {
      if (h === ql) { best = Math.max(best, 95); why = '模糊精确'; }
      else if (h.includes(ql)) { best = Math.max(best, 70 - Math.min(20, h.length - ql.length) / 2); why = `包含「${q}」`; }
      else if (/^[\x20-\x7e]+$/.test(q)) {
        const sq = subsequenceScore(ql, h);
        if (sq > best) { best = sq + 15; why = '标识符模糊匹配'; }
      }
    }
    if (best > 0) addFuzzy(n, best + (n.type === 'store' || n.type === 'route' || n.type === 'field' ? 4 : 0), why);
  }
  const fArr = [...scored.values()].sort((a, b) => b.score - a.score || a.node.id.localeCompare(b.node.id)).slice(0, 10);
  return { mode: fArr.length ? 'fuzzy' : 'none', items: fArr };
}

function briefNode(n, extra = {}) {
  if (!n) return null;
  return {
    id: n.id, type: n.type, name: n.name, label: n.label,
    file: n.file, line: n.line, ...(n.endLine ? { endLine: n.endLine } : {}),
    ...(n.domain ? { domain: n.domain } : {}),
    ...(n.guardTier ? { guardTier: n.guardTier } : {}),
    ...extra,
  };
}

function storePathFromTargetNode(n) {
  if (n.type === 'store') return n.path;
  if (n.type === 'field') return n.path;
  return null;
}

export function queryImpact(graph, rawTarget, options = {}) {
  const idx = getIndexes(graph);
  const target = String(rawTarget || '').trim();
  const m = matchTarget(graph, target);
  const matchSlice = m.mode === 'fuzzy' ? m.items.slice(0, 4) : m.items.slice(0, 30);
  const matchedNodes = matchSlice.map(x => x.node);

  const result = {
    query: target,
    matchMode: m.mode,
    matched: m.items.slice(0, 30).map(x => briefNode(x.node, { matchReason: x.reason, score: Math.round(x.score) })),
    writers: [],
    readers: [],
    siblingTables: [],
    siblings: { dualTracks: [], domainSiblings: [], all: [] },
    uiEntries: [],
    permissions: { routes: [], actions: [], forms: [], functions: [], warnings: [] },
    tests: [],
    checks: [],
    related: { routes: [], subtabs: [], modals: [], functions: [], actions: [], forms: [], stores: [], fields: [], constants: [] },
    domains: null,
    stats: {},
  };

  if (options.domains || m.mode === 'none') result.domains = listDomains(graph);
  if (m.mode === 'none') {
    result.suggestions = graph.nodes.filter(n => ['route', 'store', 'field', 'action', 'function', 'modal'].includes(n.type) && n.name.toLowerCase().includes(target.toLowerCase().slice(0, 3))).slice(0, 10).map(n => n.name);
    return result;
  }

  const seedIds = new Set(matchedNodes.map(n => n.id));
  const isStoreQuery = matchedNodes.every(n => n.type === 'store' || n.type === 'field');
  const scopeStoreFieldIds = new Set();
  const scopeStoreNames = new Set();

  for (const n of matchedNodes) {
    if (n.type === 'store') {
      scopeStoreNames.add(n.name);
      scopeStoreFieldIds.add(n.id);
      for (const fn of graph.nodes) if (fn.type === 'field' && fn.store === n.name) scopeStoreFieldIds.add(fn.id);
    } else if (n.type === 'field') {
      scopeStoreNames.add(n.store);
      scopeStoreFieldIds.add(n.id);
    }
  }

  const relFnIds = new Set(), relActionIds = new Set(), relFormIds = new Set(), relRouteIds = new Set(), relSubtabIds = new Set(), relConstIds = new Set();

  // Forward flow expansion from seeds to collect related functions/actions/forms/routes
  {
    const initialExpand = new Set(seedIds);
    for (const n of matchedNodes) {
      if (n.type === 'file' && !n.isTestFile) {
        for (const fn of graph.nodes) if ((fn.type === 'function' || fn.type === 'modal') && fn.file === n.name) initialExpand.add(fn.id);
      }
      if (n.type === 'route') relRouteIds.add(n.name);
      if (n.type === 'subtab' && n.route) relRouteIds.add(n.route);
    }
    const visited = new Set(initialExpand);
    const queue = [...initialExpand].map(id => ({ id, depth: 0 }));
    const maxDepth = matchedNodes.some(n => n.type === 'route' || n.type === 'file') ? 6 : 4;
    let steps = 0;
    while (queue.length && steps < 20000) {
      const { id, depth } = queue.shift();
      steps++;
      const n = idx.nodesById.get(id);
      if (!n) continue;
      if (n.type === 'subtab') { relSubtabIds.add(n.id); if (n.route) relRouteIds.add(n.route); }
      if (n.type === 'function' || n.type === 'modal') relFnIds.add(n.id);
      if (n.type === 'action') relActionIds.add(n.id);
      if (n.type === 'form') relFormIds.add(n.id);
      if (n.type === 'constant') relConstIds.add(n.id);
      if (n.type === 'route') relRouteIds.add(n.name);
      if (depth >= maxDepth) continue;
      if (n.type === 'function' && ['render', 'save', 'toast', 'openModal', 'closeModal', 'esc', 'btn', 'mini', 'row', 'section', 'tag', 'ic'].includes(n.name)) continue;
      for (const e of idx.outEdges.get(id) || []) {
        const okType = FLOW_TYPES.has(e.type) || (e.type === 'contains' && e.subtab);
        if (!okType) continue;
        if (!visited.has(e.to)) { visited.add(e.to); queue.push({ id: e.to, depth: depth + 1 }); }
      }
    }
    // files rendered in file target
    for (const n of matchedNodes) {
      if (n.type === 'file' && !n.isTestFile) {
        for (const r of graph.routes) {
          const rFn = graph.nodes.find(fn => fn.id === `fn:${r.renderer}`);
          if (rFn && rFn.file === n.name) relRouteIds.add(r.route);
        }
      }
    }
  }

  // Writers & Readers
  if (isStoreQuery) {
    result.writers = collectPartiesByIncoming(scopeStoreFieldIds, 'writes');
    result.readers = collectPartiesByIncoming(scopeStoreFieldIds, 'reads');
    // Supplement field writers with config writers recorded in shell-config check refs (object-literal writes into parent dict)
    if (matchedNodes.some(n => n.type === 'field') && result.writers.length === 0) {
      const extra = new Map();
      for (const c of graph.checks || []) {
        if (c.category !== 'shell-config' || !c.refs) continue;
        const cMatch = matchedNodes.some(n => (c.path && (c.path === n.path || c.path === `db.${n.shortPath}`)) || (c.field && c.field === n.name) || (c.store && c.store === n.store && n.type === 'store'));
        if (!cMatch) continue;
        for (const r of c.refs) {
          const mm = String(r.label || '').match(/^配置写入 (\S+)/);
          if (!mm) continue;
          const fnName = mm[1];
          const fnNode = idx.nodesById.get(`fn:${fnName}`);
          if (!fnNode || extra.has(fnNode.id)) continue;
          extra.set(fnNode.id, {
            id: fnNode.id, type: fnNode.type, name: fnNode.name, label: fnNode.label,
            file: r.file || fnNode.file, line: r.line || fnNode.line, lines: [r.line || fnNode.line],
            guardTier: fnNode.guardTier || 'NONE', routes: fnNode.routes || [], actions: [], forms: [],
            paths: matchedNodes.filter(n => n.type === 'field').map(n => n.path), domain: fnNode.domain || '', viaObjectLiteral: true,
          });
        }
      }
      result.writers = [...extra.values()].sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
    }
  } else {
    // Non-store target: show store writes/reads performed by context functions (up to depth 2-3 of flow)
    const contextWritersSources = new Set();
    const contextReadersSources = new Set();
    const contextScopes = new Set(relFnIds);
    // limit context functions for function query to closest callers/callees (avoid unrelated broad fanout)
    const closeFnIds = new Set(seedIds);
    for (const id of relFnIds) {
      const n = idx.nodesById.get(id);
      if (!n) continue;
      // keep seed functions + direct handles/calls targets + modal form handlers (up to 80)
      if (seedIds.has(id)) closeFnIds.add(id);
    }
    for (const id of relFnIds) {
      if (closeFnIds.size >= 90) break;
      // add fn if it is a handles target of a seed action/form or within depth 2 via calls
      for (const e of idx.outEdges.get(id) || []) if ((e.type === 'handles' || e.type === 'calls') && seedIds.has(e.from)) closeFnIds.add(e.to);
      for (const e of idx.inEdges.get(id) || []) if (e.type === 'handles' && seedIds.has(e.from)) closeFnIds.add(id);
    }
    void closeFnIds; void contextScopes;
    const scopeForEdges = new Set([...relFnIds, ...relActionIds, ...relFormIds]);
    for (const id of scopeForEdges) {
      for (const e of idx.outEdges.get(id) || []) {
        if (e.type !== 'writes' && e.type !== 'reads') continue;
        if (e.type === 'writes') contextWritersSources.add(e.from + '|' + e.to); else contextReadersSources.add(e.from + '|' + e.to);
        const t = idx.nodesById.get(e.to);
        if (t?.type === 'store') { scopeStoreNames.add(t.name); scopeStoreFieldIds.add(t.id); }
        if (t?.type === 'field') { scopeStoreNames.add(t.store); scopeStoreFieldIds.add(`store:${t.store}`); }
      }
    }
    const collectByOutEdges = () => {
      const edgeSet = arguments;
      void edgeSet;
    };
    void collectByOutEdges;
    result.writers = collectPartiesBySourcePredicate(src => src.type !== 'file' && hasEdgeToSources(scopeForEdges, src.id, 'writes'), scopeForEdges, 'writes');
    result.readers = collectPartiesBySourcePredicate(src => src.type !== 'file' && hasEdgeToSources(scopeForEdges, src.id, 'reads'), scopeForEdges, 'reads');
  }

  function hasEdgeToSources(sourceSet, id, type) {
    if (!sourceSet.has(id)) return false;
    return (idx.outEdges.get(id) || []).some(e => e.type === type && (idx.nodesById.get(e.to)?.type === 'store' || idx.nodesById.get(e.to)?.type === 'field'));
  }

  function collectPartiesByIncoming(targetIds, type) {
    const bySource = new Map();
    for (const targetId of targetIds) {
      for (const e of idx.inEdges.get(targetId) || []) {
        if (e.type !== type) continue;
        const src = idx.nodesById.get(e.from);
        if (!src || src.type === 'file') continue;
        if (!bySource.has(src.id)) bySource.set(src.id, { src, lines: [], paths: new Set() });
        const rec = bySource.get(src.id);
        if (!rec.lines.includes(e.line)) rec.lines.push(e.line);
        if (e.path) rec.paths.add(e.path);
      }
    }
    return formatParties(bySource);
  }

  function collectPartiesBySourcePredicate(pred, sourceSet, type) {
    const bySource = new Map();
    for (const id of sourceSet) {
      const src = idx.nodesById.get(id);
      if (!src || !pred(src)) continue;
      for (const e of idx.outEdges.get(id) || []) {
        if (e.type !== type) continue;
        const t = idx.nodesById.get(e.to);
        if (!t || (t.type !== 'store' && t.type !== 'field')) continue;
        if (!bySource.has(src.id)) bySource.set(src.id, { src, lines: [], paths: new Set() });
        const rec = bySource.get(src.id);
        if (!rec.lines.includes(e.line)) rec.lines.push(e.line);
        rec.paths.add(e.path || t.path);
      }
    }
    return formatParties(bySource);
  }

  function formatParties(bySource) {
    const out = [];
    for (const rec of bySource.values()) {
      const { src } = rec;
      const file = src.file;
      const line = Math.min(...rec.lines.filter(l => l > 0), src.line || 1e9);
      const routes = (src.type === 'route' ? [src.name] : (src.routes?.length ? src.routes : upstreamRoutesForNode(idx, src.id))).slice(0, 8);
      const relatedActions = (src.type === 'action' ? [src.name] : upstreamUiOfType(idx, src.id, 'action')).slice(0, 8).map(n => n.name);
      const relatedForms = (src.type === 'form' ? [src.name] : upstreamUiOfType(idx, src.id, 'form')).slice(0, 8).map(n => n.name);
      let guardTier = src.guardTier || 'NONE';
      if (src.type === 'form') guardTier = (src.inlineGuardTier && src.inlineGuardTier !== 'NONE') ? src.inlineGuardTier : (src.guardActionTier || 'NONE');
      out.push({
        id: src.id, type: src.type, name: src.name, label: src.label,
        file, line: Number.isFinite(line) ? line : src.line,
        lines: rec.lines.slice().sort((a, b) => a - b).slice(0, 30),
        ...(src.endLine ? { endLine: src.endLine } : {}),
        guardTier, routes, actions: relatedActions, forms: relatedForms,
        paths: [...rec.paths].sort().slice(0, 12),
        domain: src.domain || '', isInitializer: src.name.startsWith('ensure'),
      });
    }
    out.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.name.localeCompare(b.name));
    return out;
  }

  // Enrich related route/action/form sets with upstream routes/actions/forms of writers & readers
  const isRouteOrFileQuery = matchedNodes.some(n => n.type === 'route' || n.type === 'file');
  for (const p of [...result.writers, ...result.readers]) {
    if (!isRouteOrFileQuery || isStoreQuery) for (const r of p.routes || []) relRouteIds.add(r);
    for (const a of p.actions || []) relActionIds.add(`action:${a}`);
    for (const f of p.forms || []) relFormIds.add(`form:${f}`);
  }
  // route targets: direct navigation edges + dual-track sibling routes sharing config entry group
  for (const n of matchedNodes) {
    if (n.type !== 'route') continue;
    for (const e of idx.outEdges.get(n.id) || []) {
      const fn = idx.nodesById.get(e.to);
      if (fn && e.type === 'renders') {
        for (const ne of idx.outEdges.get(fn.id) || []) {
          if (ne.type === 'navigates') relRouteIds.add(ne.to.replace(/^route:/, ''));
          if (ne.type === 'ui-action') {
            for (const ae of idx.outEdges.get(ne.to) || []) if (ae.type === 'handles' || ae.type === 'opens') {
              const af = idx.nodesById.get(ae.to);
              if (af) for (const ne2 of idx.outEdges.get(af.id) || []) if (ne2.type === 'navigates') relRouteIds.add(ne2.to.replace(/^route:/, ''));
            }
          }
        }
      }
    }
  }
  for (const id of relActionIds) {
    const a = idx.nodesById.get(id);
    for (const e of idx.inEdges.get(id) || []) {
      if (e.type === 'ui-action') {
        const fn = idx.nodesById.get(e.from);
        if (fn && (fn.routes || []).length) for (const r of fn.routes) relRouteIds.add(r);
        else {
          const ur = upstreamRoutesForNode(idx, id).slice(0, 6);
          for (const r of ur) relRouteIds.add(r);
        }
      }
    }
    if (a && !relActionIds.has(a.id)) relActionIds.add(a.id);
  }
  for (const st of graph.nodes) if (st.type === 'subtab' && relRouteIds.has(st.route) && matchedNodes.some(mn => mn.type === 'route' && mn.name === st.route)) relSubtabIds.add(st.id);

  // Related lists
  const addRelatedList = (key, ids) => {
    result.related[key] = [...ids].map(id => idx.nodesById.get(id)).filter(Boolean).map(n => briefNode(n, n.type === 'subtab' ? { stateKey: n.stateKey, value: n.value, route: n.route } : n.type === 'modal' ? { modalKind: n.modalKind, guardTier: n.guardTier } : n.guardTier ? { guardTier: n.guardTier } : {})).sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
  };
  addRelatedList('functions', graph.nodes.filter(n => n.type === 'function' && (relFnIds.has(n.id) || result.writers.some(w => w.id === n.id) || result.readers.some(r => r.id === n.id))).map(n => n.id).slice(0, 400));
  addRelatedList('modals', graph.nodes.filter(n => n.type === 'modal' && (relFnIds.has(n.id) || seedIds.has(n.id) || result.writers.some(w => w.id === n.id))).map(n => n.id));
  addRelatedList('actions', relActionIds);
  addRelatedList('forms', relFormIds);
  addRelatedList('routes', new Set([...relRouteIds].map(r => `route:${r}`)));
  addRelatedList('subtabs', relSubtabIds);
  addRelatedList('constants', relConstIds);
  addRelatedList('stores', [...scopeStoreNames].map(s => `store:${s}`));
  addRelatedList('fields', matchedNodes.filter(n => n.type === 'field').map(n => n.id));

  // Siblings / dual-track reminders
  const siblingMap = new Map();
  const matchedStoreOrFieldRefs = new Set();
  for (const n of matchedNodes) {
    matchedStoreOrFieldRefs.add(n.id);
    matchedStoreOrFieldRefs.add(n.name);
    if (n.shortPath) matchedStoreOrFieldRefs.add(n.shortPath);
    if (n.path) matchedStoreOrFieldRefs.add(n.path);
  }
  for (const st of scopeStoreNames) matchedStoreOrFieldRefs.add(st);

  const hitRouteIds = new Set([...relRouteIds].map(r => `route:${r}`));
  for (const g of graph.dualTracks || []) {
    const memberHit = g.members.some(mm => mm.id && (matchedStoreOrFieldRefs.has(mm.id) || (isStoreQuery && matchedStoreOrFieldRefs.has(mm.ref)))) ||
      g.resolvedEntries.some(e => (e.routeId && matchedNodes.some(n => (n.type === 'route' && `route:${n.name}` === e.routeId) || (n.type === 'subtab' && `route:${n.route}` === e.routeId))) || (e.subtabId && seedIds.has(e.subtabId)));
    if (!memberHit) continue;
    const siblings = g.members.filter(mm => mm.id && !seedIds.has(mm.id)).map(mm => ({ id: mm.id, label: mm.label, resolvedLabel: mm.resolvedLabel, type: mm.type, ref: mm.ref }));
    result.siblings.dualTracks.push({
      id: g.id, title: g.title, severity: g.severity, note: g.note, kind: g.kind,
      siblings, members: g.members.map(mm => ({ id: mm.id, ref: mm.ref, label: mm.label, type: mm.type })), entries: g.resolvedEntries,
    });
    for (const mm of siblings) {
      const k = `${g.id}|${mm.id || mm.ref}`;
      if (!siblingMap.has(k)) siblingMap.set(k, { groupId: g.id, groupTitle: g.title, kind: 'dual-track', severity: g.severity, id: mm.id, label: mm.label, ref: mm.ref, reason: g.note });
    }
  }
  void hitRouteIds;
  for (const dg of graph.domainGroups || []) {
    const overlap = dg.nodes.some(id => scopeStoreFieldIds.has(id) || seedIds.has(id) || scopeStoreNames.has(id.replace(/^store:/, '')));
    const isRouteDomainHit = matchedNodes.some(n => n.type === 'route' && n.domainId === dg.domain && dg.nodes.length);
    if (!overlap && !isRouteDomainHit) continue;
    const siblings = dg.nodes.filter(id => !seedIds.has(id) && !scopeStoreFieldIds.has(id)).map(id => {
      const n = idx.nodesById.get(id);
      return n ? { id: n.id, type: n.type, name: n.name, label: n.label } : null;
    }).filter(Boolean);
    result.siblings.domainSiblings.push({ id: dg.id, title: dg.title, domain: dg.domain, siblings });
    for (const s of siblings.slice(0, 8)) {
      if (!siblingMap.has(`dom|${s.id}`)) siblingMap.set(`dom|${s.id}`, { groupId: dg.id, groupTitle: dg.title, kind: 'domain-sibling', severity: null, id: s.id, label: s.label, reason: '同业务域关联存储/字段（非缺陷提醒，仅提示联动影响）' });
    }
  }
  result.siblings.all = [...siblingMap.values()].slice(0, 40);
  result.siblingTables = result.siblings.all;

  // Focus related routes & deep spans for crisp, directly relevant summaries
  {
    const focusRoutes = new Set();
    for (const n of matchedNodes) {
      if (n.type === 'route') focusRoutes.add(n.name);
      if (n.type === 'subtab' && n.route) focusRoutes.add(n.route);
      if (n.type === 'file') {
        for (const r of graph.routes) {
          const fn = idx.nodesById.get(`fn:${r.renderer}`);
          if (fn && fn.file === n.name) focusRoutes.add(r.route);
        }
      }
    }
    for (const r of [...focusRoutes]) {
      const rid = `route:${r}`;
      for (const e of idx.outEdges.get(rid) || []) {
        if (e.type === 'renders') {
          for (const ne of idx.outEdges.get(e.to) || []) if (ne.type === 'navigates') focusRoutes.add(ne.to.replace(/^route:/, ''));
        }
      }
    }
    // direct UI containers of matched actions / forms / seeds
    for (const sid of seedIds) {
      for (const r of upstreamRoutesForNode(idx, sid).slice(0, 8)) focusRoutes.add(r);
      for (const e of idx.inEdges.get(sid) || []) {
        if (e.type !== 'ui-action' && e.type !== 'ui-form') continue;
        const container = idx.nodesById.get(e.from);
        if (container?.routes) for (const r of container.routes) focusRoutes.add(r);
        for (const r of upstreamRoutesForNode(idx, e.from).slice(0, 4)) focusRoutes.add(r);
      }
    }
    // dual-track resolved entries related to current target
    for (const d of result.siblings.dualTracks) {
      for (const en of d.entries || []) {
        if (en.routeId) focusRoutes.add(en.routeId.replace(/^route:/, ''));
      }
    }
    // top writer routes for store/field targets (cap 8)
    if (isStoreQuery) {
      const wrCount = new Map();
      for (const w of result.writers) for (const r of w.routes || []) wrCount.set(r, (wrCount.get(r) || 0) + 1);
      for (const [r] of [...wrCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)) focusRoutes.add(r);
    }
    relRouteIds.clear();
    for (const r of focusRoutes) if (graph.routes.some(r0 => r0.route === r)) relRouteIds.add(r);
  }

  // depth <= 2 direct context functions for non-store check span matching (avoid deep unrelated transitive helpers)
  const directContextFnIds = new Set(seedIds);
  {
    let frontier = [...seedIds];
    for (let depth = 0; depth < 2; depth++) {
      const next = [];
      for (const id of frontier) {
        for (const e of idx.outEdges.get(id) || []) {
          if (!FLOW_TYPES.has(e.type)) continue;
          const t = idx.nodesById.get(e.to);
          if (t && (t.type === 'function' || t.type === 'modal')) {
            if (!directContextFnIds.has(e.to)) { directContextFnIds.add(e.to); next.push(e.to); }
          }
        }
      }
      frontier = next;
    }
  }

  // UI entries (pass relevant route weights so store-target queries show closest routes first)
  result.uiEntries = computeUiEntries(graph, idx, matchedNodes, seedIds, relRouteIds, result.writers.map(w => w.id).slice(0, 35), relFnIds, relActionIds, relFormIds, result.writers, result.readers);

  // Permissions
  result.permissions = computePermissionsSummary(graph, idx, relRouteIds, relActionIds, relFormIds, result.writers, result.readers, scopeStoreFieldIds, seedIds);

  // Tests
  result.tests = computeTestsSummary(graph, idx, seedIds, scopeStoreFieldIds, relFnIds, relActionIds, relFormIds, relRouteIds);

  // Checks
  const relatedSpans = [];
  for (const n of matchedNodes) if (n.file) relatedSpans.push({ file: n.file, a: n.line, b: n.endLine || n.line });
  for (const id of relFnIds) {
    const n = idx.nodesById.get(id);
    if (n && n.file && n.type === 'modal') relatedSpans.push({ file: n.file, a: n.line, b: n.endLine || n.line });
  }
  const matchedFieldNames = new Set(matchedNodes.filter(n => n.type === 'field' || n.type === 'store').map(n => n.name));
  const contextFnSpans = [];
  for (const id of directContextFnIds) {
    const n = idx.nodesById.get(id);
    if (n && (n.type === 'function' || n.type === 'modal') && n.file) contextFnSpans.push({ file: n.file, a: n.line, b: n.endLine || n.line });
  }
  const relatedDualGroupIds = new Set(result.siblings.dualTracks.map(d => d.id));
  const checkMatches = [];
  for (const c of graph.checks || []) {
    let hit = false;
    if (isStoreQuery) {
      if (c.store && scopeStoreNames.has(c.store)) hit = true;
      if (Array.isArray(c.stores) && c.stores.some(s => scopeStoreNames.has(String(s).replace(/^db\./, '')))) hit = true;
    } else if (c.pairId && relatedDualGroupIds.has(c.pairId)) {
      hit = true;
    }
    if (c.field && matchedFieldNames.has(c.field)) hit = true;
    if (c.fn && ((isStoreQuery && relFnIds.has(`fn:${c.fn}`)) || (!isStoreQuery && directContextFnIds.has(`fn:${c.fn}`)) || matchedNodes.some(n => n.name === c.fn))) hit = true;
    if (c.action && relActionIds.has(`action:${c.action}`)) hit = true;
    if (c.category !== 'code-hazards' && Array.isArray(c.routes) && c.routes.some(r => relRouteIds.has(r))) hit = true;
    if (!hit && c.file) {
      for (const sp of (isStoreQuery ? relatedSpans : contextFnSpans)) {
        if (sp.file === c.file && c.line >= sp.a && c.line <= sp.b) { hit = true; break; }
      }
    }
    if (hit) checkMatches.push(c);
  }
  result.checks = checkMatches.slice(0, 40).map(c => ({ id: c.id, severity: c.severity, category: c.category, kind: c.kind, file: c.file, line: c.line, detail: c.detail }));

  result.stats = {
    writerCount: result.writers.length,
    readerCount: result.readers.length,
    dualTrackGroupCount: result.siblings.dualTracks.length,
    siblingReminderCount: result.siblings.all.length,
    uiEntryCount: result.uiEntries.length,
    routeCount: relRouteIds.size,
    actionCount: relActionIds.size,
    formCount: relFormIds.size,
    modalCount: result.related.modals.length,
    functionCount: result.related.functions.length,
    testCount: result.tests.length,
    checkCount: checkMatches.length,
    p0CheckCount: checkMatches.filter(c => c.severity === 'P0').length,
  };
  return result;
}

function matchedRouteOrUpstreamIds(idx, seedIds, relRouteIds) {
  const out = new Set();
  for (const r of relRouteIds) out.add(`route:${r}`);
  for (const id of seedIds) out.add(id);
  return out;
}

function upstreamRoutesForNode(idx, startId, maxDepth = 8) {
  const out = new Set();
  const queue = [{ id: startId, depth: 0 }];
  const seen = new Set([startId]);
  let budget = 1500;
  while (queue.length && budget-- > 0) {
    const { id, depth } = queue.shift();
    const n = idx.nodesById.get(id);
    if (n?.type === 'route') out.add(n.name);
    if (depth >= maxDepth) continue;
    const preds = (idx.inEdges.get(id) || []).slice().sort(predSort);
    for (const e of preds) {
      if (e.type === 'contains' && !e.subtab) continue;
      if (!REV_FLOW_TYPES.has(e.type)) continue;
      if (!seen.has(e.from)) { seen.add(e.from); queue.push({ id: e.from, depth: depth + 1 }); }
    }
  }
  return [...out].sort();
}

function predSort(a, b) {
  const order = { renders: 0, handles: 1, opens: 2, 'ui-action': 3, 'ui-form': 4, 'controlled-by': 5, calls: 6, contains: 7 };
  return (order[a.type] ?? 8) - (order[b.type] ?? 8);
}

function upstreamUiOfType(idx, startId, type, maxDepth = 6) {
  const out = new Map();
  const queue = [{ id: startId, depth: 0 }];
  const seen = new Set([startId]);
  let budget = 800;
  while (queue.length && budget-- > 0) {
    const { id, depth } = queue.shift();
    if (depth > 0) {
      const n = idx.nodesById.get(id);
      if (n?.type === type && !out.has(n.id)) out.set(n.id, n);
    }
    if (depth >= maxDepth) continue;
    for (const e of (idx.inEdges.get(id) || []).slice().sort(predSort)) {
      if (e.type === 'contains' && !e.subtab) continue;
      if (!REV_FLOW_TYPES.has(e.type)) continue;
      if (!seen.has(e.from)) { seen.add(e.from); queue.push({ id: e.from, depth: depth + 1 }); }
    }
  }
  return [...out.values()];
}

function computeUiEntries(graph, idx, matchedNodes, seedIds, relRouteIds, writerIds, relFnIds, relActionIds, relFormIds, writersList = [], readersList = []) {
  const entries = new Map();
  const moduleLabel = mid => graph.modules.find(m => m.name === mid || m.id === `module:${mid}`)?.label || mid;

  const formatChain = (chainIds) => {
    // chainIds ordered root route -> ... -> source
    const nodes = chainIds.map(id => idx.nodesById.get(id)).filter(Boolean);
    const route = nodes.find(n => n.type === 'route');
    if (!route) return null;
    const subtabs = [];
    const actions = [];
    const modals = [];
    const forms = [];
    for (const n of nodes) {
      if (n.type === 'subtab' && !subtabs.some(x => x.id === n.id)) subtabs.push(n);
      if (n.type === 'action' && !actions.some(x => x.id === n.id)) actions.push(n);
      if (n.type === 'modal' && !modals.some(x => x.id === n.id)) modals.push(n);
      if (n.type === 'form' && !forms.some(x => x.id === n.id)) forms.push(n);
    }
    const parts = [];
    parts.push(`【${moduleLabel(route.moduleId)}】`);
    parts.push(`${route.label || route.name} (${route.name})`);
    if (subtabs.length) parts.push(...subtabs.map(s => `Tab: ${s.label} (${s.stateKey}=${s.value})`));
    if (actions.length) parts.push(`按钮: ${actions.slice(0, 3).map(a => `${a.label && a.label !== a.name ? a.label + ' ' : ''}[${a.name}]`).join(' / ')}`);
    if (modals.length) parts.push(`弹窗/抽屉: ${modals.slice(0, 2).map(m => `${m.modalTitle || m.name}`).join(' / ')}`);
    if (forms.length) parts.push(`表单: ${forms.map(f => `data-f="${f.name}"`).join(' / ')}`);
    const tail = nodes[nodes.length - 1];
    if (tail && (tail.type === 'function' || tail.type === 'modal')) parts.push(`${tail.name}()`);
    return {
      text: parts.join(' → '),
      module: moduleLabel(route.moduleId),
      route: route.name, routeLabel: route.label,
      subtabs: subtabs.map(s => ({ stateKey: s.stateKey, value: s.value, label: s.label, file: s.file, line: s.line })),
      actions: actions.slice(0, 6).map(a => ({ name: a.name, label: a.label, file: a.file, line: a.line })),
      modals: modals.slice(0, 4).map(m => ({ name: m.name, title: m.modalTitle, file: m.file, line: m.line })),
      forms: forms.map(f => ({ name: f.name, file: f.file, line: f.line })),
    };
  };

  // Reverse paths from source ids (writers + action/form/modal seeds) to routes
  const sources = new Set([...writerIds, ...[...seedIds].filter(id => id.startsWith('fn:') || id.startsWith('action:') || id.startsWith('form:'))]);
  for (const srcId of sources) {
    if (entries.size > 220) break;
    // BFS backwards collecting up to 3 route-reaching paths per source
    const foundPaths = [];
    const queue = [[srcId]];
    const seenDepth = new Map([[srcId, 0]]);
    let budget = 1200;
    while (queue.length && budget-- > 0 && foundPaths.length < 4) {
      const path = queue.shift();
      const cur = path[path.length - 1];
      const curNode = idx.nodesById.get(cur);
      if (path.length > 1 && curNode?.type === 'route') {
        foundPaths.push(path.slice().reverse()); // root route -> ... -> source
        continue;
      }
      if (path.length >= 11) continue;
      const preds = (idx.inEdges.get(cur) || []).slice().sort(predSort);
      for (const e of preds) {
        if (e.type === 'contains' && !e.subtab) continue;
        if (!REV_FLOW_TYPES.has(e.type)) continue;
        if (path.includes(e.from)) continue; // no cycles within a path
        // prune generic framework functions in reverse call chain
        const pn = idx.nodesById.get(e.from);
        if (pn?.type === 'function' && ['render', 'save', 'toast', 'esc', 'btn', 'mini', 'row', 'section', 'openModal', 'closeModal', 'nav', 'go'].includes(pn.name)) continue;
        const nextPath = [...path, e.from];
        const k = `${e.from}|${path.length}`;
        if ((seenDepth.get(e.from) ?? 99) > path.length + 1) seenDepth.set(e.from, path.length);
        void k;
        queue.push(nextPath);
      }
    }
    for (const p of foundPaths) {
      const e = formatChain(p);
      if (e && !entries.has(e.text)) entries.set(e.text, e);
    }
  }

  // Route / subtab targets: also enumerate explicit tab -> action/form entries so every tab of kbConfig etc is visible
  const routeIdsForExplicit = [...new Set([...relRouteIds].filter(r => matchedNodes.some(n => n.type === 'route' && n.name === r || n.type === 'subtab' && n.route === r)))];
  for (const rk of routeIdsForExplicit.slice(0, 5)) {
    const rNode = idx.nodesById.get(`route:${rk}`);
    if (!rNode) continue;
    const subtabs = graph.nodes.filter(n => n.type === 'subtab' && n.route === rk && !n.hidden).sort((a, b) => a.line - b.line);
    const stList = subtabs.length ? subtabs : [null];
    // collect actions/forms emitted directly by renderer and panel fns
    for (const st of stList.slice(0, 12)) {
      const fnScope = new Set();
      if (st) {
        for (const e of idx.outEdges.get(st.id) || []) if (e.type === 'renders') fnScope.add(e.to);
      } else {
        for (const e of idx.outEdges.get(rNode.id) || []) if (e.type === 'renders') fnScope.add(e.to);
      }
      const acts = [], frms = [];
      for (const fid of fnScope) {
        for (const e of idx.outEdges.get(fid) || []) {
          if (e.type === 'ui-action') acts.push(idx.nodesById.get(e.to));
          if (e.type === 'ui-form') frms.push(idx.nodesById.get(e.to));
        }
      }
      if (!acts.length && !frms.length) continue;
      const uniqActs = [...new Map(acts.filter(Boolean).map(a => [a.id, a])).values()].slice(0, 8);
      const uniqFrms = [...new Map(frms.filter(Boolean).map(f => [f.id, f])).values()].slice(0, 8);
      const parts = [`【${moduleLabel(rNode.moduleId)}】`, `${rNode.label} (${rk})`];
      if (st) parts.push(`Tab: ${st.label} (${st.stateKey}=${st.value})`);
      if (uniqActs.length) parts.push(`按钮: ${uniqActs.map(a => `[${a.name}]`).join(' / ')}`);
      if (uniqFrms.length) parts.push(`表单: ${uniqFrms.map(f => `data-f="${f.name}"`).join(' / ')}`);
      const text = parts.join(' → ');
      if (!entries.has(text)) entries.set(text, {
        text, module: moduleLabel(rNode.moduleId), route: rk, routeLabel: rNode.label,
        subtabs: st ? [{ stateKey: st.stateKey, value: st.value, label: st.label, file: st.file, line: st.line }] : [],
        actions: uniqActs.map(a => ({ name: a.name, label: a.label, file: a.file, line: a.line })),
        modals: [], forms: uniqFrms.map(f => ({ name: f.name, file: f.file, line: f.line })),
      });
    }
  }

  const routeWeight = new Map();
  for (const w of writersList) for (const r of w.routes || []) routeWeight.set(r, (routeWeight.get(r) || 0) + 3);
  for (const r of readersList.slice(0, 40)) for (const rr of r.routes || []) routeWeight.set(rr, (routeWeight.get(rr) || 0) + 1);
  for (const n of matchedNodes) if (n.type === 'route') routeWeight.set(n.name, (routeWeight.get(n.name) || 0) + 100);
  for (const n of matchedNodes) if (n.type === 'subtab' && n.route) routeWeight.set(n.route, (routeWeight.get(n.route) || 0) + 80);
  const arr = [...entries.values()].sort((a, b) => {
    const wa = routeWeight.get(a.route) || 0, wb = routeWeight.get(b.route) || 0;
    if (wb !== wa) return wb - wa;
    const richA = (a.actions.length || a.forms.length || a.modals.length) ? 0 : 1;
    const richB = (b.actions.length || b.forms.length || b.modals.length) ? 0 : 1;
    return richA - richB || a.route.localeCompare(b.route) || a.text.localeCompare(b.text);
  });
  // deduplicate near-identical entries sharing (route, subtabs, actions, forms)
  const seenSig = new Set();
  const out = [];
  for (const e of arr) {
    const sig = `${e.route}|${e.subtabs.map(s => s.value).join(',')}|${e.actions.map(a => a.name).slice(0, 3).join(',')}|${e.forms.map(f => f.name).join(',')}`;
    if (seenSig.has(sig)) continue;
    seenSig.add(sig);
    out.push(e);
    if (out.length >= 45) break;
  }
  return out;
}

function computePermissionsSummary(graph, idx, relRouteIds, relActionIds, relFormIds, writers, readers, scopeStoreFieldIds, seedIds) {
  const routes = [...relRouteIds].map(r => idx.nodesById.get(`route:${r}`)).filter(Boolean).map(r => ({
    route: r.name, label: r.label, tier: r.permission?.tier || 'all', expr: r.permission?.expr || 'true',
    file: r.permission?.file || 'visibility.js', line: r.permission?.line || r.line,
  })).sort((a, b) => a.route.localeCompare(b.route));

  const actions = [...relActionIds].map(id => idx.nodesById.get(id)).filter(Boolean).map(a => {
    // direct callee guard tiers via handles edges
    const fnTiers = [];
    for (const e of idx.outEdges.get(a.id) || []) {
      if (e.type !== 'handles' && e.type !== 'opens') continue;
      const fn = idx.nodesById.get(e.to);
      if (fn?.guardTier && fn.guardTier !== 'NONE') fnTiers.push({ fn: fn.name, tier: fn.guardTier });
    }
    return {
      action: a.name, label: a.label, hasCase: a.hasCase, guardTier: a.guardTier || 'NONE', guardExpr: a.guardExpr || '',
      guardLine: a.guardLine || null, file: a.file, line: a.line, caseLines: a.caseLines || [],
      downstreamGuardTiers: fnTiers.slice(0, 8),
      effectiveTier: [a.guardTier || 'NONE', ...fnTiers.map(x => x.tier)].sort((x, y) => tierRank(y) - tierRank(x))[0] || 'NONE',
    };
  }).sort((a, b) => a.guardTier === 'NONE' && b.guardTier !== 'NONE' ? -1 : b.guardTier === 'NONE' && a.guardTier !== 'NONE' ? 1 : a.line - b.line).slice(0, 120);

  const forms = [...relFormIds].map(id => idx.nodesById.get(id)).filter(Boolean).map(f => {
    const fnTiers = [];
    for (const e of idx.outEdges.get(f.id) || []) {
      if (e.type !== 'handles' && e.type !== 'opens') continue;
      const fn = idx.nodesById.get(e.to);
      if (fn?.guardTier) fnTiers.push({ fn: fn.name, tier: fn.guardTier });
    }
    const nonNone = fnTiers.filter(x => x.tier !== 'NONE');
    return {
      form: f.name, hasHandler: f.hasHandler, inlineGuardTier: f.inlineGuardTier || 'NONE', guardActionTier: f.guardActionTier || 'NONE',
      handlerGuardTiers: fnTiers.slice(0, 10),
      line: f.line, file: f.file,
      effectiveTier: [f.inlineGuardTier || 'NONE', f.guardActionTier || 'NONE', ...nonNone.map(x => x.tier)].sort((x, y) => tierRank(y) - tierRank(x))[0] || 'NONE',
    };
  }).sort((a, b) => a.form.localeCompare(b.form)).slice(0, 100);

  const functions = [...new Map([...writers, ...readers].filter(w => w.type === 'function' || w.type === 'modal').map(w => [w.id, w])).values()].map(w => {
    const n = idx.nodesById.get(w.id);
    return { fn: w.name, type: w.type, guardTier: w.guardTier || 'NONE', guardExpr: n?.guardExpr || '', guardLine: n?.guardLine || null, file: w.file, line: n?.line || w.line, routes: w.routes };
  }).sort((a, b) => tierRank(a.guardTier) - tierRank(b.guardTier) || a.file.localeCompare(b.file) || a.line - b.line);

  const warnings = [];
  // Unguarded writers among writer list
  const noneWriters = functions.filter(f => f.guardTier === 'NONE' && !f.fn.startsWith('ensure') && writers.some(w => w.id === `fn:${f.fn}`));
  if (noneWriters.length) {
    warnings.push({
      level: 'P0',
      text: `存在 ${noneWriters.length} 个关联写入函数无函数层权限守卫（guardTier=NONE）：${noneWriters.slice(0, 6).map(f => `${f.fn}() (${f.file}:${f.line})`).join('、')}${noneWriters.length > 6 ? ' 等' : ''}。`,
    });
  }
  // Route tier split within related routes
  const tiersByRoute = new Set(routes.map(r => r.tier).filter(t => t !== 'all'));
  if (tiersByRoute.size > 1) {
    warnings.push({
      level: 'P1',
      text: `关联页面可见性档位不一致：${routes.filter(r => r.tier !== 'all').slice(0, 8).map(r => `${r.route}(${r.expr})`).join(' vs ')}。`,
    });
  }
  // Writer guard split on same scope store
  const byStore = new Map();
  for (const w of writers) {
    for (const p of w.paths || []) {
      const st = w.paths.length ? (p.startsWith('db.') ? p.slice(3).split('.')[0].split('[')[0] : 'dirRules') : '';
      if (!st) continue;
      if (!byStore.has(st)) byStore.set(st, new Set());
      byStore.get(st).add(w.guardTier);
    }
  }
  for (const [st, tset] of byStore) {
    if (tset.has('hq') && (tset.has('NONE') || tset.has('owner'))) {
      warnings.push({
        level: 'P1',
        text: `同一存储 db.${st} 写入方守卫档位分裂：同时存在 hq 与 ${[...tset].filter(t => t !== 'hq').join('/')} 档写入函数。`,
      });
    }
  }

  return { routes, actions, forms, functions: functions.slice(0, 120), warnings };
}

function computeTestsSummary(graph, idx, seedIds, scopeStoreFieldIds, relFnIds, relActionIds, relFormIds, relRouteIds) {
  const priorityTargets = new Map(); // targetId -> {prio, viaLabel}
  for (const id of seedIds) priorityTargets.set(id, { prio: 1, via: '直接锁定目标' });
  for (const id of scopeStoreFieldIds) if (!priorityTargets.has(id)) priorityTargets.set(id, { prio: 1, via: '直接锁定关联表/字段' });
  // Direct writers/readers of scope stores (functions that touch the target stores) -> strong functional locks
  for (const e of graph.edges) {
    if (e.type !== 'writes' && e.type !== 'reads') continue;
    if (!scopeStoreFieldIds.has(e.to)) continue;
    if (priorityTargets.has(e.from)) continue;
    const n = idx.nodesById.get(e.from);
    if (!n) continue;
    if (n.type === 'function' || n.type === 'modal') priorityTargets.set(e.from, { prio: 2, via: `经由${e.type === 'writes' ? '写' : '读'}函数 ${n.name}()` });
    else if (n.type === 'form') priorityTargets.set(e.from, { prio: 2, via: `经由表单 ${n.name}` });
    else if (n.type === 'action') priorityTargets.set(e.from, { prio: 2, via: `经由动作 ${n.name}` });
  }
  for (const id of relFnIds) if (!priorityTargets.has(id)) priorityTargets.set(id, { prio: 3, via: `经由关联函数 ${idx.nodesById.get(id)?.name || id}()` });
  for (const id of relActionIds) if (!priorityTargets.has(id)) priorityTargets.set(id, { prio: 3, via: `经由关联动作 ${idx.nodesById.get(id)?.name || id}` });
  for (const id of relFormIds) if (!priorityTargets.has(id)) priorityTargets.set(id, { prio: 3, via: `经由关联表单 ${idx.nodesById.get(id)?.name || id}` });
  for (const r of relRouteIds) {
    const id = `route:${r}`;
    if (!priorityTargets.has(id)) priorityTargets.set(id, { prio: 4, via: `经由页面路由 ${r}` });
  }

  const testMap = new Map();
  for (const [targetId, meta] of priorityTargets) {
    for (const e of idx.inEdges.get(targetId) || []) {
      if (e.type !== 'tests') continue;
      const t = idx.nodesById.get(e.from);
      if (!t || t.type !== 'test') continue;
      if (!testMap.has(t.id)) testMap.set(t.id, { t, bestPrio: meta.prio, direct: meta.prio === 1, viaSet: new Set(), lines: new Set(), refKinds: new Set(), score: 0 });
      const rec = testMap.get(t.id);
      rec.bestPrio = Math.min(rec.bestPrio, meta.prio);
      if (meta.prio === 1) rec.direct = true;
      rec.viaSet.add(`${meta.via} @${e.file}:${e.line}`);
      rec.refKinds.add(e.refKind || '');
      for (const l of e.lines || [e.line]) rec.lines.add(l);
      rec.score += (5 - meta.prio) * 10;
    }
  }
  // If we already have concrete function/store/form/action locks, limit pure page-level route locks to top 8
  const nonRouteTestIds = new Set();
  for (const [id, rec] of testMap) if (rec.bestPrio <= 3) nonRouteTestIds.add(id);
  if (nonRouteTestIds.size >= 3) {
    let keptRouteOnly = 0;
    const sortedEntries = [...testMap.entries()].sort((a, b) => a[1].bestPrio - b[1].bestPrio || b[1].score - a[1].score);
    for (const [id, rec] of sortedEntries) {
      if (rec.bestPrio >= 4) {
        keptRouteOnly++;
        if (keptRouteOnly > 8) testMap.delete(id);
      }
    }
  }
  const arr = [...testMap.values()].map(rec => ({
    id: rec.t.id, name: rec.t.name, label: rec.t.label, file: rec.t.file, line: rec.t.line, endLine: rec.t.endLine,
    direct: rec.direct, priority: rec.bestPrio,
    via: [...rec.viaSet].slice(0, 5),
    refLines: [...rec.lines].sort((a, b) => a - b).slice(0, 12),
    refKinds: [...rec.refKinds].sort(),
    score: rec.score + Math.min(20, rec.lines.size),
  }));
  arr.sort((a, b) => a.priority - b.priority || b.score - a.score || a.file.localeCompare(b.file) || a.line - b.line);
  return arr.slice(0, 60).map(({ score, ...rest }) => { void score; return rest; });
}

export function listDomains(graph) {
  const domains = Object.values(DOMAINS).map(d => ({ id: d.id, label: d.label, routes: [], stores: [], fieldsCount: 0 }));
  const byId = new Map(domains.map(d => [d.id, d]));
  for (const r of graph.routes) {
    const n = graph.nodes.find(x => x.id === r.id);
    const dId = n?.domainId || 'general';
    if (byId.has(dId)) byId.get(dId).routes.push({ route: r.route, label: r.label, file: r.file, line: r.line });
  }
  for (const s of graph.storesSummary) {
    const n = graph.nodes.find(x => x.id === s.id);
    const dId = n?.domainId || 'general';
    if (byId.has(dId)) byId.get(dId).stores.push({ store: s.store, label: s.label, writerCount: s.writerCount, readerCount: s.readerCount });
  }
  for (const n of graph.nodes) if (n.type === 'field' && byId.has(n.domainId)) byId.get(n.domainId).fieldsCount++;
  return {
    domains: domains.filter(d => d.routes.length || d.stores.length),
    dualTracks: (graph.dualTracks || []).map(g => ({ id: g.id, title: g.title, severity: g.severity, members: g.members.map(m => m.label), note: g.note })),
  };
}

export { STORE_ALIASES };
