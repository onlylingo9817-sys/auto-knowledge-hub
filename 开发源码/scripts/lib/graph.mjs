// Build deterministic machine-readable graph object from analysis + check findings.

import crypto from 'node:crypto';
import { DOMAINS, STORE_LABELS, DUAL_TRACK_GROUPS, DOMAIN_SIBLING_GROUPS, STORE_ALIASES, FIELD_EXTRA_ALIASES } from './rules.mjs';
import { storeOfPath } from './dataflow.mjs';

export function computeSourceHash(analysis) {
  const h = crypto.createHash('sha256');
  for (const [file, fc] of Object.entries(analysis.files).sort(([a], [b]) => a.localeCompare(b))) {
    h.update(file + '\0' + fc.src + '\n');
  }
  for (const b of analysis.testBlocks.slice().sort((a, b) => a.id.localeCompare(b.id))) {
    h.update(b.id + ':' + b.line + '\n');
  }
  return h.digest('hex').slice(0, 32);
}

export function computeZombieGuardNames(analysis) {
  const valid = new Set();
  for (const [name, a] of analysis.actions) if (!a.missingCase) valid.add(name);
  for (const name of analysis.forms.keys()) valid.add(name);
  for (const r of analysis.uiActionRefs) valid.add(r.name);
  const guardNames = new Set(analysis.guardRules.map(g => g.action));
  return [...guardNames].filter(n => !valid.has(n)).sort();
}

function domainLabel(id) {
  return DOMAINS[id]?.label || DOMAINS.general.label;
}

function isFieldNodePath(p) {
  if (!p || p.includes('*')) return false;
  if (p.startsWith('dirRule.')) return p.split('.').length >= 2;
  if (!p.startsWith('db.')) return false;
  return (p.slice(3).match(/\./g) || []).length >= 1;
}

function fieldShortPath(p) {
  return p.startsWith('db.') ? p.slice(3) : p;
}

export function buildGraph(analysis, checks = [], extraMeta = {}) {
  const nodesMap = new Map();
  const nodeList = [];
  const addNode = node => {
    if (!node || !node.id) return;
    if (nodesMap.has(node.id)) return;
    nodesMap.set(node.id, node);
    nodeList.push(node);
  };

  // 1. File nodes (business + tests)
  for (const file of Object.keys(analysis.files).sort()) {
    addNode({ id: `file:${file}`, type: 'file', name: file, label: file, file, line: 1, domain: '源码文件', isTestFile: false });
  }
  const testFiles = [...new Set(analysis.testBlocks.map(b => b.file))].sort();
  for (const tf of testFiles) {
    const first = analysis.testBlocks.find(b => b.file === tf);
    addNode({ id: `file:${tf}`, type: 'file', name: tf, label: `${tf}（测试）`, file: tf, line: 1, domain: '测试门禁', isTestFile: true, testCount: analysis.testBlocks.filter(b => b.file === tf).length });
    if (first && !analysis.testBlocks.length) { /* noop */ }
  }

  // 2. Module nodes
  for (const m of analysis.topModules) {
    addNode({
      id: `module:${m.id}`, type: 'module', name: m.id, label: m.label, home: m.home,
      items: m.items, groups: m.groups, domain: m.label, domainId: 'general', file: m.file, line: m.line, endLine: m.endLine,
      permission: { tier: 'module', expr: m.id === 'workhub' ? 'visibleTopModules()' : 'visibleTopModules()' },
    });
  }

  // 3. Route nodes
  for (const r of analysis.routes) {
    const mod = analysis.topModules.find(m => m.id === r.moduleId);
    const perm = analysis.routePerms.get(r.route) || { expr: 'true', tier: 'all', file: 'visibility.js', line: 1 };
    addNode({
      id: `route:${r.route}`, type: 'route', name: r.route, label: r.label, renderer: r.renderer,
      module: r.moduleId, moduleId: r.moduleId, moduleLabel: mod ? mod.label : '未归组', sidebarGroup: r.group,
      inSidebar: Boolean(mod && mod.items.includes(r.route)),
      permission: perm, file: r.file, line: r.line, endLine: r.endLine,
      domain: domainLabel(routeDomainFromNode(r)), domainId: routeDomainFromNode(r),
      aliases: [r.label, r.renderer, r.route].filter(Boolean),
    });
  }
  function routeDomainFromNode(r) {
    return r.domainId || analysis.routeMap.get(r.route)?.domainId || inferRouteDomain(r.route);
  }
  function inferRouteDomain(rk) {
    if (['vehAdmin', 'vehTplMgr', 'models', 'compare', 'check', 'cmpEdit', 'cmpAiImport'].includes(rk)) return 'vehicle';
    if (['kbConfig', 'catalogCfg', 'config', 'trainConfig'].includes(rk)) return 'config';
    if (['manage', 'review', 'edit', 'lib', 'detail', 'search', 'zone', 'recent', 'fav', 'trouble'].includes(rk)) return 'knowledge';
    if (['kp', 'kpAiGen'].includes(rk)) return 'kp';
    if (['trainHome', 'topics', 'projects', 'projectForm', 'stats', 'learn', 'course'].includes(rk)) return 'training';
    if (['coach', 'storeCoach', 'training'].includes(rk)) return 'coach';
    if (['signoff', 'mySignoff'].includes(rk)) return 'signoff';
    if (rk === 'access') return 'permission';
    if (rk === 'ticket') return 'ticket';
    if (['tasks', 'inbox'].includes(rk)) return 'task';
    return 'workhub';
  }

  // 4. Subtab nodes
  for (const s of analysis.subtabs) {
    const r = analysis.routeMap.get(s.page);
    const perm = analysis.routePerms.get(s.page) || { expr: 'true', tier: 'all' };
    addNode({
      id: `subtab:${s.stateKey}:${s.value}`, type: 'subtab', name: s.value, label: s.label,
      stateKey: s.stateKey, value: s.value, route: s.page, page: `route:${s.page}`, action: s.actions[0] || null,
      actions: s.actions, hidden: !!s.hidden, file: s.file, line: s.line, lines: s.lines,
      domain: r ? (r.domainId === 'config' && s.page === 'kbConfig' ? domainLabel('knowledge') : r.domain || domainLabel(inferRouteDomain(s.page))) : domainLabel('general'),
      domainId: s.page === 'kbConfig' && (s.value === 'vehTpl') ? 'vehicle' : inferRouteDomain(s.page),
      permission: perm, aliases: [s.value, `${s.stateKey}=${s.value}`, `${s.stateKey}:${s.value}`, s.label, s.stateKey].filter(Boolean),
    });
  }

  // 5. Function & Modal nodes (shared id namespace fn:<name>)
  for (const fn of analysis.allFunctions) {
    const g = analysis.fnGuards.get(fn.name) || { tier: 'NONE', guards: [] };
    const domainId = fn.domainId || 'general';
    addNode({
      id: `fn:${fn.name}`, type: fn.isModal ? 'modal' : 'function', name: fn.name,
      label: fn.isModal ? (fn.modalTitle || fn.name) : fn.name, fn: fn.name,
      isModal: !!fn.isModal, modalKind: fn.modalKind || null, modalTitle: fn.modalTitle || null,
      file: fn.file, line: fn.line, endLine: fn.endLine, domain: domainLabel(domainId), domainId,
      guardTier: g.tier, guardExpr: g.guards[0]?.expr || '', guardLine: g.guards[0]?.line || null,
      routes: (analysis.routesForFn(fn.name) || []).slice(0, 12),
      aliases: fn.isModal && fn.modalTitle ? [fn.name, fn.modalTitle] : [fn.name],
    });
  }

  // 6. Action nodes
  for (const [name, a] of [...analysis.actions.entries()].sort(([x], [y]) => x.localeCompare(y))) {
    const dId = a.domainId || 'general';
    addNode({
      id: `action:${name}`, type: 'action', name, label: a.label || name, action: name,
      hasCase: !a.missingCase, handler: a.handler || null, caseLines: a.caseLines || [],
      file: a.file, line: a.line, endLine: a.endLine || a.line,
      calls: (a.calls || []).map(c => c.callee),
      guardTier: a.guardTier || 'NONE', guardExpr: a.guardExpr || '', guardLine: a.guardLine || null,
      uiRefCount: a.uiRefs?.length || 0,
      domain: domainLabel(dId), domainId: dId,
      aliases: [name, a.label].filter(Boolean),
    });
  }

  // 7. Form nodes
  for (const [name, f] of [...analysis.forms.entries()].sort(([x], [y]) => x.localeCompare(y))) {
    const dId = f.domainId || 'general';
    addNode({
      id: `form:${name}`, type: 'form', name, label: f.name, form: name,
      hasHandler: !f.missingHandler, file: f.file, line: f.line, endLine: f.endLine,
      calls: (f.calls || []).map(c => c.callee),
      inlineGuardTier: f.inlineGuardTier || 'NONE', inlineGuardExpr: f.inlineGuardExpr || '', inlineGuardLine: f.inlineGuardLine || null,
      guardActionTier: f.guardActionTier || 'NONE',
      uiRefCount: f.uiRefs?.length || 0, domain: domainLabel(dId), domainId: dId,
      aliases: [name],
    });
  }

  // 8. Store & Field nodes
  const storeAccessByName = new Map();
  for (const a of analysis.storeAccesses) {
    if (!storeAccessByName.has(a.store)) storeAccessByName.set(a.store, []);
    storeAccessByName.get(a.store).push(a);
  }
  for (const st of analysis.stores) {
    const accs = storeAccessByName.get(st.store) || [];
    const inData = accs.filter(a => a.file === 'data.js').sort((a, b) => a.line - b.line)[0];
    const first = inData || accs.slice().sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line)[0];
    const domainId = st.domainId || 'general';
    addNode({
      id: `store:${st.store}`, type: 'store', name: st.store, label: st.label || STORE_LABELS[st.store] || st.store,
      path: st.path, store: st.store, domain: domainLabel(domainId), domainId,
      file: first ? first.file : 'data.js', line: first ? first.line : 1,
      aliases: [st.store, `db.${st.store}`, `dicts.${st.store}`, STORE_LABELS[st.store], ...(STORE_ALIASES[st.store] || [])].filter(Boolean),
    });
  }

  const fieldMap = new Map();
  for (const f of analysis.fieldPaths) fieldMap.set(f.path, { ...f, fromDefault: analysis.defaultFieldCatalog.has(f.path) });
  for (const [p, meta] of analysis.defaultFieldCatalog) {
    if (!fieldMap.has(p)) fieldMap.set(p, { path: p, store: storeOfPath(p), domainId: 'config', fromDefault: true, file: meta.file, line: meta.line });
  }
  const firstFieldAccess = new Map();
  for (const a of analysis.storeAccesses) {
    if (!isFieldNodePath(a.path)) continue;
    if (!firstFieldAccess.has(a.path)) firstFieldAccess.set(a.path, a);
  }
  for (const [p, f] of [...fieldMap.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const store = f.store || storeOfPath(p);
    if (!store) continue;
    const acc = firstFieldAccess.get(p);
    const meta = analysis.defaultFieldCatalog.get(p);
    const lastSeg = p.split('.').pop();
    const shortPath = fieldShortPath(p);
    const noIdx = shortPath.replace(/\[\]/g, '');
    const dId = f.domainId || storeNodeDomainId(store);
    addNode({
      id: `field:${p}`, type: 'field', name: lastSeg, label: noIdx, path: p, shortPath,
      store, storeId: `store:${store}`, fromDefault: !!(meta || f.fromDefault),
      file: meta?.file || f.file || acc?.file || 'data.js',
      line: meta?.line || f.line || acc?.line || 1,
      domain: domainLabel(dId), domainId: dId,
      aliases: [...new Set([lastSeg, shortPath, noIdx, p, ...(STORE_ALIASES[lastSeg] || []), ...(FIELD_EXTRA_ALIASES[p] || [])].filter(Boolean))],
    });
  }
  function storeNodeDomainId(st) {
    const s = analysis.stores.find(x => x.store === st);
    return s?.domainId || 'general';
  }

  // 9. Constants, storage, permission nodes
  for (const [name, c] of [...analysis.constants.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    addNode({
      id: `const:${name}`, type: 'constant', name, label: name, kind: c.kind, keys: c.keys || [], length: c.length,
      file: c.file, line: c.line, endLine: c.endLine, domain: '配置与默认常量', domainId: 'config', aliases: [name],
    });
  }
  const storageGroups = new Map();
  for (const s of analysis.storageAccesses) {
    if (!storageGroups.has(s.key)) storageGroups.set(s.key, { ...s, lines: [s.line], modes: new Set([s.mode]) });
    else {
      const g = storageGroups.get(s.key);
      if (!g.lines.includes(s.line)) g.lines.push(s.line);
      g.modes.add(s.mode);
    }
  }
  for (const [key, g] of [...storageGroups.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    addNode({
      id: `storage:${key}`, type: 'storage', name: key, label: `localStorage: ${key}`, path: key, modes: [...g.modes].sort(),
      file: g.file, line: g.line, domain: '本地持久化存储', domainId: 'config', aliases: [key, 'localStorage'],
    });
  }
  addNode({ id: 'perm:maySeePage', type: 'permission', name: 'maySeePage', label: '页面可见性守卫 maySeePage(p)', file: 'visibility.js', line: analysis.maySeeRules[0]?.line || 211, domain: domainLabel('permission'), domainId: 'permission' });
  const gFn = analysis.functionsByName.get('guardAction');
  addNode({ id: 'perm:guardAction', type: 'permission', name: 'guardAction', label: '动作级守卫 guardAction(act,...)', file: gFn?.file || 'visibility.js', line: gFn?.line || 553, domain: domainLabel('permission'), domainId: 'permission' });

  // Test block nodes
  for (const b of analysis.testBlocks.slice().sort((a, c) => a.id.localeCompare(c.id))) {
    addNode({
      id: b.id, type: 'test', name: b.name, label: b.label || b.name, testFile: b.file, kind: b.kind,
      file: b.file, line: b.line, endLine: b.endLine, domain: '测试门禁', domainId: 'general', aliases: [b.name, b.label].filter(Boolean),
    });
  }

  // ---------------- Edges ----------------
  const edgeMap = new Map();
  const addEdge = (from, to, type, info = {}) => {
    if (!nodesMap.has(from) || !nodesMap.has(to) || from === to) return;
    const key = `${type}|${from}|${to}`;
    const line = info.line || nodesMap.get(from)?.line || 1;
    if (!edgeMap.has(key)) {
      const e = { from, to, type, file: info.file || nodesMap.get(from)?.file || 'data.js', line, lines: [line], count: 1 };
      for (const [k, v] of Object.entries(info)) {
        if (['line', 'file', 'lines', 'count'].includes(k) || v === undefined || v === null || v === '') continue;
        e[k] = v;
      }
      edgeMap.set(key, e);
    } else {
      const e = edgeMap.get(key);
      e.count++;
      if (!e.lines.includes(line)) { e.lines.push(line); e.lines.sort((a, b) => a - b); }
      if (info.file && line < e.line) { e.file = info.file; e.line = line; }
      for (const [k, v] of Object.entries(info)) {
        if (['line', 'file', 'lines', 'count'].includes(k) || v === undefined || v === null || v === '') continue;
        if (e[k] === undefined) e[k] = v;
      }
    }
  };

  // module -> route sidebar tree
  for (const m of analysis.topModules) {
    for (const rKey of m.items) {
      const r = analysis.routeMap.get(rKey);
      if (!r) continue;
      addEdge(`module:${m.id}`, `route:${rKey}`, 'contains', { file: m.file, line: m.line, sidebar: true, group: r.group || m.label, moduleLabel: m.label });
    }
  }

  // route -> renderer, subtabs, subtab -> panels
  for (const r of analysis.routes) {
    if (nodesMap.has(`fn:${r.renderer}`)) {
      addEdge(`route:${r.route}`, `fn:${r.renderer}`, 'renders', { file: r.file, line: r.line, endLine: r.endLine, label: r.label });
    }
    const rp = analysis.routePerms.get(r.route) || { file: 'visibility.js', line: 211, expr: 'true', tier: 'all' };
    addEdge('perm:maySeePage', `route:${r.route}`, 'guards', { file: rp.file, line: rp.line, tier: rp.tier, expr: rp.expr });
  }
  for (const s of analysis.subtabs) {
    if (!nodesMap.has(`subtab:${s.stateKey}:${s.value}`)) continue;
    addEdge(`route:${s.page}`, `subtab:${s.stateKey}:${s.value}`, 'contains', { file: s.file, line: s.line, subtab: true, stateKey: s.stateKey, label: s.label });
    for (const act of s.actions || []) addEdge(`subtab:${s.stateKey}:${s.value}`, `action:${act}`, 'controlled-by', { file: s.file, line: s.line });
    for (const pf of s.panelFns || []) addEdge(`subtab:${s.stateKey}:${s.value}`, `fn:${pf}`, 'renders', { file: s.file, line: s.line, viaSubtab: true });
  }

  // file -> function / test containment
  for (const fn of analysis.allFunctions) {
    addEdge(`file:${fn.file}`, `fn:${fn.name}`, 'contains', { file: fn.file, line: fn.line, definition: true });
  }
  for (const b of analysis.testBlocks) {
    if (nodesMap.has(`file:${b.file}`)) addEdge(`file:${b.file}`, b.id, 'contains', { file: b.file, line: b.line, definition: true });
  }

  // ui-action & ui-form edges
  for (const r of analysis.uiActionRefs) {
    const from = r.fn && nodesMap.has(`fn:${r.fn}`) ? `fn:${r.fn}` : `file:${r.file}`;
    addEdge(from, `action:${r.name}`, 'ui-action', { file: r.file, line: r.line, label: r.label || '', refKind: r.kind });
  }
  for (const r of analysis.uiFormRefs) {
    const from = r.fn && nodesMap.has(`fn:${r.fn}`) ? `fn:${r.fn}` : `file:${r.file}`;
    addEdge(from, `form:${r.name}`, 'ui-form', { file: r.file, line: r.line, refKind: r.kind });
  }

  // action / form handlers & downstream calls
  for (const [name, a] of analysis.actions) {
    for (const c of a.calls || []) {
      if (!nodesMap.has(`fn:${c.callee}`)) continue;
      const targetFn = analysis.functionsByName.get(c.callee);
      const isModal = targetFn?.isModal;
      addEdge(`action:${name}`, `fn:${c.callee}`, isModal ? 'opens' : 'handles', { file: a.file, line: c.line });
    }
  }
  for (const [name, f] of analysis.forms) {
    for (const c of f.calls || []) {
      if (!nodesMap.has(`fn:${c.callee}`)) continue;
      const targetFn = analysis.functionsByName.get(c.callee);
      addEdge(`form:${name}`, `fn:${c.callee}`, targetFn?.isModal ? 'opens' : 'handles', { file: f.file, line: c.line });
    }
  }

  // fn -> fn calls (and fn -> modal opens)
  for (const [caller, calls] of analysis.callsMap) {
    const callerFn = analysis.functionsByName.get(caller);
    if (!callerFn || !nodesMap.has(`fn:${caller}`)) continue;
    for (const c of calls) {
      if (!nodesMap.has(`fn:${c.callee}`)) continue;
      const targetFn = analysis.functionsByName.get(c.callee);
      addEdge(`fn:${caller}`, `fn:${c.callee}`, targetFn?.isModal ? 'opens' : 'calls', { file: callerFn.file, line: c.line });
    }
  }

  // navigation edges from nav()/go()/changePage() static targets and data-a="go" data-v="..."
  for (const [file, fc] of Object.entries(analysis.files)) {
    const { tokens, ownerAt } = fc;
    for (let i = 0; i < tokens.length - 2; i++) {
      const t = tokens[i];
      if (t.t === 'id' && (t.v === 'nav' || t.v === 'go' || t.v === 'changePage') && tokens[i + 1]?.v === '(' && tokens[i + 2]?.t === 'str' && tokens[i - 1]?.v !== '.' && !(t.v === 'go' && ownerAt[i] === 'go')) {
        const target = tokens[i + 2].v;
        if (nodesMap.has(`route:${target}`)) {
          const from = ownerAt[i] && nodesMap.has(`fn:${ownerAt[i]}`) ? `fn:${ownerAt[i]}` : `file:${file}`;
          addEdge(from, `route:${target}`, 'navigates', { file, line: t.line, via: t.v });
        }
      }
    }
  }

  // store & field READ/WRITE edges (non-file sources grouped)
  for (const a of analysis.storeAccesses) {
    if (!nodesMap.has(a.fromId)) continue;
    let targetId;
    if (isFieldNodePath(a.path) && nodesMap.has(`field:${a.path}`)) targetId = `field:${a.path}`;
    else targetId = `store:${a.store}`;
    if (!nodesMap.has(targetId)) continue;
    addEdge(a.fromId, targetId, a.mode === 'write' ? 'writes' : 'reads', {
      file: a.file, line: a.line, store: a.store, path: a.path, viaMethod: a.method || undefined, viaCall: a.viaCall || undefined,
    });
  }

  // localStorage edges
  for (const s of analysis.storageAccesses) {
    const tid = `storage:${s.key}`;
    if (!nodesMap.has(tid)) continue;
    addEdge(s.fromId, tid, s.mode === 'write' ? 'writes' : 'reads', { file: s.file, line: s.line, viaMethod: `localStorage.${s.method}` });
  }

  // constant initializes edges from writes whose lines reference DEFAULT_ constants
  for (const [name, c] of analysis.constants) {
    if (!name.startsWith('DEFAULT_')) continue;
    for (const a of analysis.storeAccesses) {
      if (a.mode !== 'write' || a.file !== c.file) continue;
      const lineText = analysis.files[c.file]?.src.split('\n')[a.line - 1] || '';
      if (lineText.includes(name)) {
        addEdge(`const:${name}`, `store:${a.store}`, 'initializes', { file: c.file, line: a.line });
      }
    }
  }

  // guardAction permission edges (non-zombie actions)
  for (const g of analysis.guardRules) {
    if (nodesMap.has(`action:${g.action}`)) {
      addEdge('perm:guardAction', `action:${g.action}`, 'guards', { file: 'visibility.js', line: g.line, tier: g.tier, expr: g.expr });
    }
  }

  // tests lock edges
  for (const r of analysis.testRefs) {
    if (!nodesMap.has(r.blockId) || !nodesMap.has(r.targetId)) continue;
    addEdge(r.blockId, r.targetId, 'tests', { file: r.blockFile, line: r.line, refKind: r.kind, label: r.detail });
  }

  // Sibling / dual-track metadata resolved against node registry
  const resolveMember = m => {
    let id = null;
    if (m.type === 'store') id = `store:${m.ref}`;
    else if (m.type === 'constant') id = `const:${m.ref}`;
    else if (m.type === 'field') {
      const p = m.ref.startsWith('db.') || m.ref.startsWith('dirRule.') ? m.ref : `db.${m.ref}`;
      const exact = `field:${p}`;
      if (nodesMap.has(exact)) id = exact;
      else {
        const hit = nodeList.find(n => n.type === 'field' && (n.aliases || []).includes(m.ref));
        if (hit) id = hit.id;
      }
    }
    return id && nodesMap.has(id) ? { ...m, id, resolvedLabel: nodesMap.get(id).label, domain: nodesMap.get(id).domain } : { ...m, id: null };
  };
  const dualTracks = DUAL_TRACK_GROUPS.map(g => ({
    ...g,
    members: g.members.map(resolveMember),
    resolvedEntries: (g.entries || []).map(e => {
      const routeId = `route:${e.ref}`;
      let subtabId = null;
      if (e.subtab && nodesMap.has(routeId)) {
        const st = analysis.subtabs.find(s => s.page === e.ref && s.value === e.subtab);
        if (st) subtabId = `subtab:${st.stateKey}:${st.value}`;
      }
      return { ...e, routeId: nodesMap.has(routeId) ? routeId : null, subtabId: subtabId && nodesMap.has(subtabId) ? subtabId : null };
    }),
  }));

  // dual-track edges between resolved member nodes (store <-> store)
  for (const g of dualTracks) {
    const ids = g.members.map(m => m.id).filter(Boolean);
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        addEdge(ids[i], ids[j], 'dual-track', { file: nodesMap.get(ids[i]).file, line: nodesMap.get(ids[i]).line, pairId: g.id, label: g.title });
      }
    }
  }

  const domainGroups = DOMAIN_SIBLING_GROUPS.map(g => ({
    ...g,
    label: g.title,
    nodes: [
      ...g.stores.map(s => `store:${s}`).filter(id => nodesMap.has(id)),
      ...(g.fields || []).map(f => {
        const p = f.startsWith('db.') ? f : `db.${f}`;
        return nodesMap.has(`field:${p}`) ? `field:${p}` : null;
      }).filter(Boolean),
    ],
  }));

  const zombies = computeZombieGuardNames(analysis);

  // Sort all arrays deterministically
  const sortNode = (a, b) => a.id.localeCompare(b.id);
  nodeList.sort(sortNode);
  for (const n of nodeList) {
    if (n.lines && Array.isArray(n.lines)) n.lines = [...new Set(n.lines)].sort((a, b) => a - b);
    if (n.aliases) n.aliases = [...new Set(n.aliases.map(String))].sort();
  }
  const edges = [...edgeMap.values()].map(e => {
    e.lines = e.lines.slice().sort((a, b) => a - b).slice(0, 50);
    return e;
  }).sort((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to) || a.type.localeCompare(b.type));

  const sortedChecks = checks.slice().sort((a, b) => {
    const sevRank = { P0: 0, P1: 1, P2: 2 };
    return (sevRank[a.severity] ?? 9) - (sevRank[b.severity] ?? 9) || a.category.localeCompare(b.category) || a.id.localeCompare(b.id);
  });

  const nodesByType = {};
  for (const n of nodeList) nodesByType[n.type] = (nodesByType[n.type] || 0) + 1;
  const edgesByType = {};
  for (const e of edges) edgesByType[e.type] = (edgesByType[e.type] || 0) + 1;
  const checksByCategory = {};
  const checksBySeverity = { P0: 0, P1: 0, P2: 0 };
  for (const c of sortedChecks) {
    checksByCategory[c.category] = (checksByCategory[c.category] || 0) + 1;
    checksBySeverity[c.severity] = (checksBySeverity[c.severity] || 0) + 1;
  }

  return {
    schemaVersion: 1,
    tool: 'impact-graph',
    generator: '开发源码/scripts/build-impact-graph.mjs',
    sourceHash: computeSourceHash(analysis),
    sourceFiles: Object.keys(analysis.files).sort(),
    testFiles,
    stats: {
      files: Object.keys(analysis.files).length,
      testFiles: testFiles.length,
      functions: analysis.allFunctions.length,
      modals: analysis.allFunctions.filter(f => f.isModal).length,
      nodes: nodeList.length,
      edges: edges.length,
      nodesByType,
      edgesByType,
      checksTotal: sortedChecks.length,
      checksByCategory,
      checksBySeverity,
    },
    modules: analysis.topModules.map(m => ({
      id: `module:${m.id}`, name: m.id, label: m.label, home: m.home, items: m.items, groups: m.groups, file: m.file, line: m.line,
    })),
    routes: analysis.routes.map(r => ({
      id: `route:${r.route}`, route: r.route, label: r.label, renderer: r.renderer, moduleId: r.moduleId, group: r.group,
      inSidebar: Boolean(analysis.topModules.find(m => m.id === r.moduleId)?.items.includes(r.route)),
      file: r.file, line: r.line, endLine: r.endLine, permission: analysis.routePerms.get(r.route),
    })),
    permissions: {
      maySeePage: {
        file: 'visibility.js', line: analysis.maySeeRules[0]?.line || 211, rules: analysis.maySeeRules,
        routeTiers: Object.fromEntries([...analysis.routePerms.entries()].map(([k, v]) => [k, { tier: v.tier, expr: v.expr, line: v.line }])),
      },
      guardAction: {
        file: gFn?.file || 'visibility.js', line: gFn?.line || 553, ruleCount: analysis.guardRules.length,
        rules: analysis.guardRules.slice().sort((a, b) => a.line - b.line || a.action.localeCompare(b.action)),
        zombies,
      },
    },
    dualTracks,
    domainGroups,
    storesSummary: analysis.stores.map(st => {
      const stNodeId = `store:${st.store}`;
      const fieldIds = nodeList.filter(n => n.type === 'field' && n.store === st.store).map(n => n.id);
      const targetSet = new Set([stNodeId, ...fieldIds]);
      const writerEdges = edges.filter(e => e.type === 'writes' && targetSet.has(e.to));
      const readerEdges = edges.filter(e => e.type === 'reads' && targetSet.has(e.to));
      const writerIds = [...new Set(writerEdges.map(e => e.from))].sort();
      const readerIds = [...new Set(readerEdges.map(e => e.from))].sort();
      return {
        store: st.store, label: st.label, id: stNodeId, domain: domainLabel(st.domainId),
        writerCount: writerIds.length, readerCount: readerIds.length,
        writers: writerIds.map(id => ({ id, name: nodesMap.get(id)?.name || id, file: nodesMap.get(id)?.file, line: writerEdges.filter(e => e.from === id).map(e => e.line).sort((a, b) => a - b)[0] })).slice(0, 40),
        readers: readerIds.map(id => ({ id, name: nodesMap.get(id)?.name || id, file: nodesMap.get(id)?.file, line: readerEdges.filter(e => e.from === id).map(e => e.line).sort((a, b) => a - b)[0] })).slice(0, 40),
      };
    }).sort((a, b) => a.store.localeCompare(b.store)),
    nodes: nodeList,
    edges,
    checks: sortedChecks,
    meta: {
      deterministic: true,
      note: '由静态扫描自动生成，零业务侵入；所有 file/line 均指向当前开发源码快照。',
      ...extraMeta,
    },
  };
}

export function sortKeysDeep(val) {
  if (Array.isArray(val)) return val.map(sortKeysDeep);
  if (val && typeof val === 'object') {
    const out = {};
    for (const k of Object.keys(val).sort()) out[k] = sortKeysDeep(val[k]);
    return out;
  }
  return val;
}

export { domainLabel };
