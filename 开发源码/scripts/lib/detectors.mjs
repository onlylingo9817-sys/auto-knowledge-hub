// Five categories of architecture / impact smell detectors.
// Pure functions over static analysis + graph. No file modification, no third-party deps.

import { DUAL_TRACK_GROUPS } from './rules.mjs';
import { computeZombieGuardNames } from './graph.mjs';
import { tierRank, classifyPermExpr } from './permissions.mjs';
import { hasCJK } from './literals.mjs';

export const CATEGORIES = ['dead-wiring', 'shell-config', 'dual-track', 'perm-split', 'code-hazards'];

const CONFIG_ROUTE_SET = new Set(['catalogCfg', 'kbConfig', 'trainConfig', 'config', 'vehTplMgr']);

const BFS_STOP_FN_NAMES = new Set([
  'render', 'save', 'toast', 'openModal', 'closeModal', 'nav', 'go', 'changePage', 'back',
  'esc', 'btn', 'mini', 'row', 'section', 'pageHead', 'field', 'input', 'area', 'select', 'tag', 'ic',
  'empty', 'tagRow', 'pill', 'chip', 'runTaskMutation', 'commitWorkflow', 'recordNotice', 'notify',
]);

function makeIdGen() {
  const seen = new Set();
  return base => {
    let id = base;
    let n = 2;
    while (seen.has(id)) id = `${base}~${n++}`;
    seen.add(id);
    return id;
  };
}

function storeNodeDomainId(analysis, store) {
  return analysis.stores.find(s => s.store === store)?.domainId || 'general';
}

// Build a forward control-flow adjacency among functions via direct calls, UI actions, and forms.
function buildFlowAdj(analysis) {
  const adj = new Map();
  const link = (a, b) => {
    if (!a || !b || a === b) return;
    if (!adj.has(a)) adj.set(a, new Set());
    adj.get(a).add(b);
  };
  for (const [caller, calls] of analysis.callsMap) {
    if (BFS_STOP_FN_NAMES.has(caller)) continue;
    for (const c of calls) {
      if (BFS_STOP_FN_NAMES.has(c.callee)) continue;
      link(`fn:${caller}`, `fn:${c.callee}`);
    }
  }
  // fn rendering UI -> action handler fns / modal fns
  for (const r of analysis.uiActionRefs) {
    if (!r.fn || BFS_STOP_FN_NAMES.has(r.fn)) continue;
    const a = analysis.actions.get(r.name);
    if (!a || a.missingCase) continue;
    for (const c of a.calls || []) link(`fn:${r.fn}`, `fn:${c.callee}`);
  }
  // fn rendering form -> form submit handler fns
  for (const r of analysis.uiFormRefs) {
    if (!r.fn || BFS_STOP_FN_NAMES.has(r.fn)) continue;
    const f = analysis.forms.get(r.name);
    if (!f) continue;
    for (const c of f.calls || []) link(`fn:${r.fn}`, `fn:${c.callee}`);
  }
  return adj;
}

function bfsReach(adj, seedNodeIds) {
  const seen = new Set();
  const q = [];
  for (const s of seedNodeIds) {
    if (s && !seen.has(s)) { seen.add(s); q.push(s); }
  }
  while (q.length) {
    const cur = q.shift();
    for (const nxt of adj.get(cur) || []) {
      if (!seen.has(nxt)) { seen.add(nxt); q.push(nxt); }
    }
  }
  return seen;
}

function computeConfigOnlyFns(analysis) {
  const adj = buildFlowAdj(analysis);
  const configSeeds = [];
  const bizSeeds = [];
  for (const r of analysis.routes) {
    const fid = `fn:${r.renderer}`;
    if (CONFIG_ROUTE_SET.has(r.route)) configSeeds.push(fid);
    else bizSeeds.push(fid);
  }
  const cfgReach = bfsReach(adj, configSeeds);
  const bizReach = bfsReach(adj, bizSeeds);
  const configOnly = new Set();
  for (const id of cfgReach) {
    if (!id.startsWith('fn:')) continue;
    if (!bizReach.has(id)) configOnly.add(id.slice(3));
  }
  return configOnly;
}

// ---------------- 1. dead-wiring ----------------

export function detectDeadWiring(analysis) {
  const nextId = makeIdGen();
  const findings = [];
  const handlerActions = new Set();
  for (const [name, a] of analysis.actions) if (!a.missingCase && a.caseLines?.length) handlerActions.add(name);

  const uiActNames = new Set(analysis.uiActionRefs.map(r => r.name));
  const deadActionDetails = [];
  for (const name of [...uiActNames].sort()) {
    if (handlerActions.has(name)) continue;
    const refs = analysis.uiActionRefs.filter(r => r.name === name);
    const first = refs[0];
    deadActionDetails.push({ name, refs });
    findings.push({
      id: nextId(`dead-wiring:dead-action:${name}`), severity: 'P0', category: 'dead-wiring', kind: 'dead-action',
      file: first.file, line: first.line, action: name,
      detail: `界面动作 data-a/btn/mini "${name}" 在 events.js handle() 中不存在对应 case 分支（死按钮/死交互）。`,
      refs: refs.slice(0, 10).map(r => ({ label: `${r.kind} 引用`, file: r.file, line: r.line })),
    });
  }

  const uiFormNames = new Set(analysis.uiFormRefs.map(r => r.name));
  const deadFormDetails = [];
  for (const name of [...uiFormNames].sort()) {
    const f = analysis.forms.get(name);
    const handled = f && !f.missingHandler && f.branches?.length;
    if (handled) continue;
    const refs = analysis.uiFormRefs.filter(r => r.name === name);
    const first = refs[0];
    deadFormDetails.push({ name, refs });
    findings.push({
      id: nextId(`dead-wiring:dead-form:${name}`), severity: 'P0', category: 'dead-wiring', kind: 'dead-form',
      file: first.file, line: first.line, form: name,
      detail: `表单 data-f="${name}" 在 events.js submit 处理器中无匹配分支（死表单，提交后无响应）。`,
      refs: refs.slice(0, 10).map(r => ({ label: 'data-f 位置', file: r.file, line: r.line })),
    });
  }

  // Invalid routes: nav()/go()/changePage() static literals + btn('go')/mini('go') + page:'...' + data-a="go" tags
  const validRoutes = analysis.validRouteKeys;
  const routeTargets = [];
  for (const [file, fc] of Object.entries(analysis.files)) {
    const { tokens } = fc;
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (t.t === 'id' && (t.v === 'nav' || t.v === 'changePage' || t.v === 'go') && tokens[i + 1]?.v === '(' && tokens[i + 2]?.t === 'str' && tokens[i - 1]?.v !== '.') {
        if (fc.ownerAt[i] === 'go') continue;
        const val = tokens[i + 2].v;
        if (/^(effect|projects)\|/.test(val)) continue;
        routeTargets.push({ method: `${t.v}()`, target: val, file, line: tokens[i + 2].line });
      }
      if (t.t === 'id' && t.v === 'page' && tokens[i + 1]?.v === ':' && tokens[i + 2]?.t === 'str' && (tokens[i - 1]?.v === '{' || tokens[i - 1]?.v === ',')) {
        const val = tokens[i + 2].v;
        if (/^[A-Za-z][A-Za-z0-9_]*$/.test(val)) routeTargets.push({ method: "page:'...'", target: val, file, line: tokens[i + 2].line });
      }
      if (t.t === 'id' && (t.v === 'btn' || t.v === 'mini') && tokens[i + 1]?.v === '(' && tokens[i + 2]?.t === 'str' && tokens[i + 2].v === 'go' && typeof tokens[i + 1].m === 'number') {
        // split args and inspect data position
        const close = tokens[i + 1].m;
        const argStarts = [];
        let cur = i + 2;
        for (let k = i + 2; k < close; k++) {
          const tk = tokens[k];
          if (tk.t === 'punct' && (tk.v === '(' || tk.v === '[' || tk.v === '{') && typeof tk.m === 'number') { k = tk.m; continue; }
          if (tk.v === ',') { argStarts.push([cur, k]); cur = k + 1; }
        }
        if (cur < close) argStarts.push([cur, close]);
        const dataIdx = t.v === 'btn' ? 4 : 3;
        if (argStarts[dataIdx]) {
          const [da, db] = argStarts[dataIdx];
          if (db === da + 1 && tokens[da].t === 'str' && /^[A-Za-z][A-Za-z0-9_]*$/.test(tokens[da].v)) {
            routeTargets.push({ method: `${t.v}('go')`, target: tokens[da].v, file, line: tokens[da].line });
          }
        }
      }
      if ((t.t === 'str' || t.t === 'quasi') && /data-a/.test(String(t.v))) {
        const s = String(t.v);
        const tagRe = /<[^>]*data-a=["']go["'][^>]*>/g;
        let m;
        while ((m = tagRe.exec(s))) {
          const vm = m[0].match(/data-v=["']([^"']+)["']/);
          if (vm && !vm[1].includes('$') && /^[A-Za-z][A-Za-z0-9_]*$/.test(vm[1])) {
            routeTargets.push({ method: 'data-a="go"', target: vm[1], file, line: t.line });
          }
        }
      }
    }
  }
  const invalidDetails = [];
  for (const rt of routeTargets) {
    if (validRoutes.has(rt.target)) continue;
    // page:'...' non-route values: only flag if it resembles page or used in nav? Already regex identifier; on real repo 0.
    invalidDetails.push(rt);
    findings.push({
      id: nextId(`dead-wiring:invalid-route:${rt.file}:${rt.line}:${rt.target}`), severity: 'P0', category: 'dead-wiring', kind: 'invalid-route',
      file: rt.file, line: rt.line, route: rt.target,
      detail: `跳转目标路由 "${rt.target}"（来自 ${rt.method}）不在 shell.js renderers 映射表中（无效路由/白屏）。`,
      refs: [],
    });
  }

  const zombies = computeZombieGuardNames(analysis);
  for (const z of zombies) {
    const rule = analysis.guardRules.find(g => g.action === z);
    findings.push({
      id: nextId(`dead-wiring:zombie-guard:${z}`), severity: 'P2', category: 'dead-wiring', kind: 'zombie-guard',
      file: rule?.file || 'visibility.js', line: rule?.line || 1, action: z,
      detail: `guardAction() 白名单中残留僵尸动作名 "${z}"：既无 handle() case 分支、非 data-f 表单名，也无 UI 引用（重构改名后未清理）。`,
      refs: (analysis.guardRules || []).filter(g => g.action === z).map(g => ({ label: `guardAction 规则 (${g.tier})`, file: 'visibility.js', line: g.line })),
    });
  }

  return {
    findings,
    metrics: {
      deadActions: deadActionDetails.length,
      deadForms: deadFormDetails.length,
      invalidRoutes: invalidDetails.length,
      zombieGuards: zombies.length,
      zombieGuardNames: zombies,
      uiActionCount: uiActNames.size,
      handlerCaseCount: handlerActions.size,
      uiFormCount: uiFormNames.size,
      routeCount: validRoutes.size,
      checkedRouteTargets: routeTargets.length,
    },
  };
}

// ---------------- 2. shell-config ----------------

export function detectShellConfig(analysis, graph) {
  const nextId = makeIdGen();
  const findings = [];
  const configOnlyFns = computeConfigOnlyFns(analysis);

  // managed dict kinds from dictAddModal/dictToggle UI literal arguments
  const managedDictKinds = new Set();
  for (const fc of Object.values(analysis.files)) {
    const { tokens } = fc;
    for (let i = 0; i < tokens.length - 5; i++) {
      if (tokens[i].v === 'btn' && tokens[i + 1]?.v === '(' && tokens[i + 2]?.t === 'str' && ['dictAddModal', 'dictToggle'].includes(tokens[i + 2].v)) {
        for (let k = i + 3; k < Math.min(tokens.length - 1, i + 25); k++) {
          if (tokens[k].v === ')' ) break;
          if (tokens[k].t === 'str' && /^[A-Za-z][A-Za-z0-9_]*$/.test(tokens[k].v) && !['dictAddModal', 'dictToggle'].includes(tokens[k].v) && tokens[k].v !== 'powertrainTypes:') {
            // last plain string arg for dictAddModal is kind; for dictToggle data-v is 'kind:id'
          }
        }
        for (let k = i + 3; k < Math.min(tokens.length - 1, i + 30); k++) {
          const s = tokens[k].t === 'str' ? tokens[k].v : null;
          if (tokens[k].v === 'powertrainTypes' || tokens[k].v === 'bodyTypes') managedDictKinds.add(tokens[k].v);
          if (s && /^[A-Za-z]+:[a-z0-9_-]+$/.test(s)) managedDictKinds.add(s.split(':')[0]);
        }
      }
    }
  }

  // Non-config runtime readers: only reads performed by business functions (not ensure*, not data.js meta normalizers,
  // not config-only pages/modals) on the exact path or its descendant element fields.
  function nonConfigReadersFor(matchFn) {
    const map = new Map();
    for (const a of analysis.storeAccesses) {
      if (a.mode !== 'read' || a.fromType !== 'fn') continue;
      const fnName = a.fromId.slice(3);
      if (fnName.startsWith('ensure')) continue;
      if (a.file === 'data.js') continue;
      if (configOnlyFns.has(fnName)) continue;
      if (!matchFn(a.path)) continue;
      const key = `${a.fromId}|${a.path}`;
      if (!map.has(key)) map.set(key, { fromId: a.fromId, fn: fnName, file: a.file, line: a.line, lines: [], paths: new Set() });
      const r = map.get(key);
      if (!r.lines.includes(a.line)) r.lines.push(a.line);
      r.paths.add(a.path);
    }
    return [...map.values()].sort((x, y) => x.file.localeCompare(y.file) || x.line - y.line);
  }

  function configWritersFor(matchFn, fieldKeyHint = null) {
    const map = new Map();
    for (const a of analysis.storeAccesses) {
      if (a.mode !== 'write') continue;
      if (a.fromType === 'fn' && a.fromId.slice(3).startsWith('ensure')) continue;
      if (a.file === 'data.js') continue;
      const ok = matchFn(a.path);
      if (!ok) continue;
      const key = `${a.fromId}|${a.line}`;
      if (!map.has(key)) map.set(key, { fromId: a.fromId, fn: a.fromId.split(':')[1] || a.fromId, file: a.file, line: a.line, isConfigOnly: a.fromType !== 'fn' || configOnlyFns.has(a.fromId.slice(3)) });
    }
    // Object literal key hint (e.g. energyKpis: ... inside saveDictAdd writing dicts[kind])
    if (fieldKeyHint) {
      for (const fn of analysis.allFunctions) {
        if (fn.file === 'data.js' || fn.name.startsWith('ensure')) continue;
        const isCfgWriter = configOnlyFns.has(fn.name);
        if (!isCfgWriter) continue;
        for (let i = fn.bodyStart + 1; i < fn.bodyEnd - 1; i++) {
          const t = fn.tokens[i];
          if ((t.t === 'id' || t.t === 'str') && t.v === fieldKeyHint && fn.tokens[i + 1]?.v === ':') {
            const key = `fn:${fn.name}|${t.line}`;
            if (!map.has(key)) map.set(key, { fromId: `fn:${fn.name}`, fn: fn.name, file: fn.file, line: t.line, isConfigOnly: true, viaKey: true });
          }
        }
      }
    }
    return [...map.values()].sort((x, y) => x.file.localeCompare(y.file) || x.line - y.line);
  }

  const emitZero = ({ slug, label, targetPath, store, field, matchFn, writersMatchFn, severity = 'P0', kind = 'zero-consumption', extraDetail = '', fieldKeyHint = null }) => {
    const readers = nonConfigReadersFor(matchFn);
    if (readers.length > 0) return null;
    const rawWriters = configWritersFor(writersMatchFn || matchFn, fieldKeyHint);
    rawWriters.sort((a, b) => {
      const ka = (a.viaKey ? 0 : 1) * 10 + (a.file === 'events.js' ? 2 : 0) + (a.isConfigOnly ? 0 : 1);
      const kb = (b.viaKey ? 0 : 1) * 10 + (b.file === 'events.js' ? 2 : 0) + (b.isConfigOnly ? 0 : 1);
      return ka - kb || a.file.localeCompare(b.file) || a.line - b.line;
    });
    const writers = rawWriters;
    if (!writers.length) return null; // 必须有真实配置写入证据，不能给不存在的字段凭空报警
    const anchor = writers[0];
    const file = anchor ? anchor.file : (analysis.defaultFieldCatalog.get(targetPath)?.file || 'data.js');
    const line = anchor ? anchor.line : (analysis.defaultFieldCatalog.get(targetPath)?.line || 1);
    const f = {
      id: nextId(`shell-config:${slug}`), severity, category: 'shell-config', kind,
      file, line, store, field: field || undefined, path: targetPath, label,
      detail: `空壳配置：${label}（${targetPath}）在配置侧可写入/维护，但在非配置业务模块中运行时消费读取为 0。${extraDetail}`,
      refs: [
        ...writers.slice(0, 6).map(w => ({ label: `配置写入 ${w.fn || w.fromId}`, file: w.file, line: w.line })),
        ...(analysis.constants.get('DEFAULT_DICTS') && targetPath.startsWith('db.dicts.') ? [{ label: '字典默认定义', file: 'data.js', line: analysis.defaultFieldCatalog.get(targetPath)?.line || analysis.constants.get('DEFAULT_DICTS').line }] : []),
      ],
      nonConfigReaderCount: 0,
      configWriterCount: writers.length,
    };
    findings.push(f);
    return f;
  };

  const emitted = [];
  // 1) tagTrees whole tree unconsumed by business editor/search
  const t1 = emitZero({
    slug: 'tagTrees', label: '自定义标签树 db.tagTrees', targetPath: 'db.tagTrees', store: 'tagTrees',
    matchFn: p => p === 'db.tagTrees' || p.startsWith('db.tagTrees[') || p.startsWith('db.tagTrees.'),
    writersMatchFn: p => p === 'db.tagTrees' || p.startsWith('db.tagTrees[') || p.startsWith('db.tagTrees.'),
    extraDetail: '配置页承诺“可直接在知识编辑时按完整路径打标”，但知识编辑/检索/阅读业务链路（manage/read/events 等）均未消费。',
  });
  if (t1) emitted.push('tagTrees');

  // 2) energyKpis
  const t2 = emitZero({
    slug: 'energyKpis', label: '能源类型关键指标 energyKpis', targetPath: 'db.dicts.powertrainTypes[].energyKpis', store: 'dicts', field: 'energyKpis',
    matchFn: p => p === 'db.dicts.powertrainTypes[].energyKpis' || p.startsWith('db.dicts.powertrainTypes[].energyKpis.'),
    writersMatchFn: p => p === 'db.dicts' || p.startsWith('db.dicts.') || p.startsWith('db.dicts['),
    fieldKeyHint: 'energyKpis',
    extraDetail: 'compare() 车型对比指标硬编码 CLTC/WLTC/油箱行，未读取字典配置的 energyKpis。',
  });
  if (t2) emitted.push('energyKpis');

  // 3) vehicleTemplates requiredFields & modules
  for (const sub of ['requiredFields', 'modules']) {
    const target = `db.vehicleTemplates[].${sub}`;
    const r = emitZero({
      slug: `vehicleTemplates-${sub}`, label: `车型模板字段 ${sub}`, targetPath: target, store: 'vehicleTemplates', field: sub,
      matchFn: p => p === target,
      writersMatchFn: p => p === target || p === 'db.vehicleTemplates',
      extraDetail: '旧车型模板配置承诺“驱动就绪度校验/模块结构”，但车型完备度/业务模块（operations.js 等）零消费该子字段。',
      fieldKeyHint: sub,
    });
    if (r) emitted.push(`vehicleTemplates.${sub}`);
  }

  // 4) dirRule.editScope / reviewRoles / coOwners
  for (const sub of ['editScope', 'reviewRoles', 'coOwners']) {
    const target = `dirRule.${sub}`;
    const r = emitZero({
      slug: `dirRule-${sub}`, label: `目录规则 ${sub}`, targetPath: target, store: 'dirRules', field: sub,
      matchFn: p => p === `dirRule.${sub}` || p.startsWith(`dirRule.${sub}.`),
      writersMatchFn: p => p === `dirRule.${sub}` || p.startsWith(`dirRule.${sub}.`) || p === 'db.dirRules' || p.startsWith('db.dirRules'),
      fieldKeyHint: sub,
      extraDetail: '除配置页自身展示/编辑外，业务权限链路（manage.js / visibility.js 权限校验等）零运行时读取，配置不生效（对比 viewScope 已被 visibility.js 消费）。',
    });
    if (r) emitted.push(`dirRule.${sub}`);
  }

  // 5) 4 zombie sub-dicts: defined in DEFAULT_DICTS, zero runtime reads AND zero explicit member access outside data.js
  const zombieDicts = [];
  const dd = analysis.constants.get('DEFAULT_DICTS');
  if (dd && dd.value && typeof dd.value === 'object') {
    const explicitRefKeys = new Set();
    for (const fc of Object.values(analysis.files)) {
      if (fc.file === 'data.js') continue;
      const { tokens } = fc;
      for (let i = 0; i < tokens.length - 2; i++) {
        if ((tokens[i].v === 'dicts' || tokens[i].v === 'ensureDicts') && tokens[i + 1]?.v === '.' && tokens[i + 2]?.t === 'id') {
          explicitRefKeys.add(tokens[i + 2].v);
        }
      }
    }
    for (const key of Object.keys(dd.value)) {
      if (managedDictKinds.has(key) || explicitRefKeys.has(key)) continue;
      const readers = nonConfigReadersFor(p => p === `db.dicts.${key}` || p.startsWith(`db.dicts.${key}[].`) || p.startsWith(`db.dicts.${key}.`));
      if (readers.length) continue;
      zombieDicts.push(key);
      findings.push({
        id: nextId(`shell-config:zombie-dict:${key}`), severity: 'P1', category: 'shell-config', kind: 'zombie-dict',
        file: dd.file, line: analysis.defaultFieldCatalog.get(`db.dicts.${key}`)?.line || dd.line,
        store: 'dicts', field: key, path: `db.dicts.${key}`,
        detail: `僵尸子字典 DEFAULT_DICTS.${key}：完整定义并随 db.dicts 落盘，但全站无 UI 管理项、无独立字段引用、运行时业务消费为 0（业务直接读全局常量 types/KNOWLEDGE_SCENES/AUTHORITY_LEVELS 等）。`,
        refs: [{ label: 'DEFAULT_DICTS 定义', file: dd.file, line: dd.line }],
      });
    }
  }

  // 6) templateVersion closed-loop break: publishVehTpl bumps template version, vehicle saves never update vehicle.templateVersion
  const tplVersionWrites = analysis.storeAccesses.filter(a => a.mode === 'write' && a.path === 'db.vehicleTemplates[].version' && a.fromType === 'fn' && !a.fromId.slice(3).startsWith('ensure'));
  const vehTplVerWrites = analysis.storeAccesses.filter(a => a.mode === 'write' && a.path === 'db.vehicles[].templateVersion' && a.fromType === 'fn' && !a.fromId.slice(3).startsWith('ensure'));
  const tplVersionBump = analysis.storeAccesses.find(a => a.path === 'db.vehicleTemplates[].version' && a.fromId === 'fn:publishVehTpl');
  if (tplVersionWrites.length && !vehTplVerWrites.length) {
    const refWrite = vehTplVerWrites[0];
    findings.push({
      id: nextId('shell-config:templateVersion-never-synced'), severity: 'P0', category: 'shell-config', kind: 'closed-loop-broken',
      file: tplVersionBump?.file || tplVersionWrites[0].file, line: tplVersionBump?.line || tplVersionWrites[0].line,
      store: 'vehicles', field: 'templateVersion', path: 'db.vehicles[].templateVersion',
      detail: `模板版本闭环断裂：发布模板（publishVehTpl）会递增模板版本并派发补齐任务，但车型保存/补齐后从不回写 v.templateVersion（业务更新写入为 0），落后标记无法自动核销。`,
      refs: [
        { label: '模板版本递增处', file: tplVersionBump?.file || tplVersionWrites[0].file, line: tplVersionBump?.line || tplVersionWrites[0].line },
        ...analysis.storeAccesses.filter(a => a.path === 'db.vehicles[].templateVersion' && a.mode === 'read').slice(0, 4).map(a => ({ label: `滞后比对读取 ${a.fromId}`, file: a.file, line: a.line })),
      ],
      nonConfigWriterCount: vehTplVerWrites.length,
    });
    void refWrite;
  }

  // 7) Simulated-only config (feishuDigest only echoed into simulated push toast)
  const simToastLines = [];
  for (const fc of Object.values(analysis.files)) {
    const idx = fc.src.indexOf('已模拟推送');
    if (idx !== -1) simToastLines.push({ file: fc.file, line: fc.src.slice(0, idx).split('\n').length });
  }
  const feishuReaders = nonConfigReadersFor(p => p === 'db.cfg.feishuDigest');
  if (simToastLines.length && feishuReaders.length) {
    findings.push({
      id: nextId('shell-config:feishuDigest-simulated-only'), severity: 'P1', category: 'shell-config', kind: 'simulated-only',
      file: simToastLines[0].file, line: simToastLines[0].line, store: 'cfg', field: 'feishuDigest', path: 'db.cfg.feishuDigest',
      detail: `飞书推送频率配置（db.cfg.feishuDigest）仅回显于弹窗文字，点击推送只写入本地消息并提示“已模拟推送”，无真实外部联动（且配置错放在培训配置页）。`,
      refs: feishuReaders.map(r => ({ label: `回显读取 ${r.fn}`, file: r.file, line: r.line })),
    });
  }

  return {
    findings,
    metrics: {
      zeroConsumptionCount: findings.filter(f => f.kind === 'zero-consumption').length,
      flaggedTargets: emitted,
      zombieDicts: zombieDicts.sort(),
      configOnlyFnCount: configOnlyFns.size,
    },
  };
}

// ---------------- 3. dual-track ----------------

export function detectDualTrack(analysis, graph) {
  const nextId = makeIdGen();
  const findings = [];
  const fnByName = analysis.functionsByName;

  function activeWriters(store, exactPath = null) {
    return analysis.storeAccesses.filter(a => a.mode === 'write' && a.fromType === 'fn'
      && !a.fromId.slice(3).startsWith('ensure') && a.file !== 'data.js'
      && (exactPath ? a.path === exactPath : a.store === store));
  }

  // Group definitions evaluated against live source evidence (no line hardcoding)
  // DT-01 vehicleTemplates vs vehicleFieldTemplates
  const wOldVeh = activeWriters('vehicleTemplates');
  const wNewVeh = activeWriters('vehicleFieldTemplates');
  if (wOldVeh.length && wNewVeh.length && fnByName.has('vehTplConfigPanel') && fnByName.has('vehTplMgrPage')) {
    const kbVehSub = analysis.subtabs.find(s => s.stateKey === 'kbCfgSub' && s.value === 'vehTpl');
    findings.push({
      id: nextId('dual-track:vehicleTemplates-vs-vehicleFieldTemplates'), severity: 'P0', category: 'dual-track', kind: 'store-dual-track',
      file: fnByName.get('vehTplConfigPanel')?.file || wOldVeh[0].file, line: fnByName.get('vehTplConfigPanel')?.line || wOldVeh[0].line,
      stores: ['vehicleTemplates', 'vehicleFieldTemplates'], pairId: 'vehicle-template-tracks',
      detail: `车型模板双轨并存：旧表 db.vehicleTemplates（${new Set(wOldVeh.map(w => w.fromId)).size} 个非初始化写入函数，如 ${[...new Set(wOldVeh.map(w => w.fromId.slice(3)))].slice(0, 3).join('、')}）与新单一主表 db.vehicleFieldTemplates（${new Set(wNewVeh.map(w => w.fromId)).size} 个写入函数）同时维护字段/版型/必填/单位，互不同步。`,
      refs: [
        { label: 'kbConfig/vehTpl 旧模板面板入口', file: kbVehSub?.file || 'train_pages.js', line: kbVehSub?.line || wOldVeh[0].line },
        { label: `旧表写入 ${wOldVeh[0].fromId.slice(3)}`, file: wOldVeh[0].file, line: wOldVeh[0].line },
        { label: `新表写入 ${wNewVeh[0].fromId.slice(3)}`, file: wNewVeh[0].file, line: wNewVeh[0].line },
        { label: 'vehTplMgrPage（参数字段管理页）', file: fnByName.get('vehTplMgrPage').file, line: fnByName.get('vehTplMgrPage').line },
      ],
    });
  }

  // IA-01 kbConfig/vehTpl vs vehAdmin 入口重叠（参数补录/中台映射/参数字段三处撞车）
  const kbVehSub = analysis.subtabs.find(s => s.stateKey === 'kbCfgSub' && s.value === 'vehTpl');
  const vehTplMgrFn = fnByName.get('vehTplMgrPage');
  const vehAdminFn = fnByName.get('vehAdminPage');
  const openSettingFn = analysis.allFunctions.find(f => /VehTplSettingModal$/.test(f.name) && f.isModal);
  if (kbVehSub && vehTplMgrFn && vehAdminFn) {
    // locate vehTplSetting button or openSettingModal call in vehAdmin
    let settingLine = vehAdminFn.line;
    if (openSettingFn) {
      const ref = analysis.uiActionRefs.find(r => r.name === 'vehTplSetting');
      if (ref) settingLine = ref.line;
    }
    findings.push({
      id: nextId('dual-track:entry-overlap-kbConfig-vehAdmin'), severity: 'P0', category: 'dual-track', kind: 'entry-overlap',
      file: kbVehSub.file, line: kbVehSub.line,
      routes: ['kbConfig', 'vehAdmin', 'vehTplMgr'], pairId: 'vehicle-template-tracks',
      detail: `入口撞车/职责重叠：「检索与配置 kbConfig → 车型中台映射与能源字典 (vehTpl)」与「车型与竞品 vehAdmin → 参数补录与中台映射弹窗 + 参数字段管理 (vehTplMgr)」三处管同一类参数与中台映射，名称高度相似且底层数据双轨。`,
      refs: [
        { label: '入口① kbConfig/vehTpl 面板渲染', file: 'train_pages.js', line: fnByName.get('kbConfigPage')?.line || kbVehSub.line },
        { label: '入口② vehAdmin 参数补录与中台映射按钮', file: vehAdminFn.file, line: settingLine },
        { label: '入口③ 参数字段管理 vehTplMgrPage', file: vehTplMgrFn.file, line: vehTplMgrFn.line },
      ],
    });
  }

  // DT-02 knowledgeTemplates vs customTemplates
  const wKnow = activeWriters('knowledgeTemplates');
  const wCust = activeWriters('customTemplates');
  if (wKnow.length && wCust.length) {
    const knowRouteSub = analysis.subtabs.find(s => s.value === 'knowTpl' && s.page === 'kbConfig');
    findings.push({
      id: nextId('dual-track:knowledgeTemplates-vs-customTemplates'), severity: 'P0', category: 'dual-track', kind: 'store-dual-track',
      file: fnByName.get('knowTplConfigPanel')?.file || wKnow[0].file, line: fnByName.get('knowTplConfigPanel')?.line || wKnow[0].line,
      stores: ['knowledgeTemplates', 'customTemplates'], pairId: 'knowledge-template-tracks',
      detail: `知识模板两套并行表：检索与配置「知识模板配置」读写 db.knowledgeTemplates（写入函数 ${[...new Set(wKnow.map(w => w.fromId.slice(3)))].slice(0, 4).join('、')}），编辑器“另存为模板/套用目录模板”读写 db.customTemplates（${[...new Set(wCust.map(w => w.fromId.slice(3)))].slice(0, 3).join('、')}），两处模板互不可见。`,
      refs: [
        { label: `knowledgeTemplates 写入 ${wKnow[0].fromId.slice(3)}`, file: wKnow[0].file, line: wKnow[0].line },
        { label: `customTemplates 写入 ${wCust[0].fromId.slice(3)}`, file: wCust[0].file, line: wCust[0].line },
      ],
    });
  }

  // DT-03 dicts.trainTypes/typeDef vs customTrainTypes (detect dual-write within functions too)
  const dualWriteFns = new Map();
  for (const fn of analysis.allFunctions) {
    const writes = analysis.storeAccesses.filter(a => a.mode === 'write' && a.fromType === 'fn' && a.fromId === `fn:${fn.name}`);
    const touchesDicts = writes.some(a => a.store === 'dicts' && (a.path.includes('trainTypes') || a.path.includes('typeDef')));
    const touchesCustom = writes.some(a => a.store === 'customTrainTypes');
    if (touchesDicts && touchesCustom) {
      dualWriteFns.set(fn.name, { fn, writes });
    }
  }
  if (dualWriteFns.size) {
    const first = [...dualWriteFns.values()][0];
    const dictW = first.writes.find(w => w.path.includes('trainTypes') || w.path.includes('typeDef'));
    const custW = first.writes.find(w => w.store === 'customTrainTypes');
    findings.push({
      id: nextId('dual-track:trainTypes-vs-customTrainTypes'), severity: 'P0', category: 'dual-track', kind: 'store-dual-track',
      file: first.fn.file, line: first.fn.line,
      stores: ['dicts.trainTypes', 'dicts.typeDef', 'customTrainTypes'], pairId: 'train-type-tracks',
      detail: `培训类型字典双写：${[...dualWriteFns.keys()].join('、')} 同时写入 db.dicts.trainTypes/typeDef 与遗留表 db.customTrainTypes（另有 ensureTrainDicts 兼容回填），两侧删除/改名不同步会导致旧值复活。`,
      refs: [
        { label: '同函数写入 dicts.trainTypes/typeDef', file: dictW.file, line: dictW.line },
        { label: '同函数写入 customTrainTypes', file: custW.file, line: custW.line },
      ],
    });
  }

  // DT-06 BASE_CATALOG hardcoded stats vs catalogTree()
  if (fnByName.has('catalogTree') || analysis.storeSet.has('customPrimaryFolders')) {
    for (const fn of analysis.allFunctions) {
      if (fn.file === 'data.js') continue;
      const isStatsFn = (analysis.routesForFn(fn.name) || []).includes('stats') || /stats|Stat|stat/.test(fn.name);
      if (!isStatsFn) continue;
      const tk = fn.tokens;
      for (let i = fn.bodyStart; i < fn.bodyEnd - 3; i++) {
        if (tk[i].t === 'id' && tk[i].v === 'BASE_CATALOG' && tk[i - 1]?.v !== '.' && tk[i - 1]?.v !== 'const') {
          // check that catalogTree not used to replace this specific reference (same line)
          findings.push({
            id: nextId(`dual-track:BASE_CATALOG-stats:${fn.file}:${tk[i].line}`), severity: 'P1', category: 'dual-track', kind: 'hardcoded-vs-dynamic',
            file: fn.file, line: tk[i].line, stores: ['customPrimaryFolders', 'customFolders'], constants: ['BASE_CATALOG'],
            pairId: 'catalog-hardcode-track',
            detail: `统计/展示硬编码静态常量 BASE_CATALOG（在 ${fn.name} 中直接遍历），未走 catalogTree() 动态目录合并，自定义目录在图表中隐身。`,
            refs: [
              { label: `${fn.name} 中的 BASE_CATALOG`, file: fn.file, line: tk[i].line },
              { label: '动态目录函数 catalogTree', file: fnByName.get('catalogTree')?.file || 'data.js', line: fnByName.get('catalogTree')?.line || 1 },
            ],
          });
        }
      }
    }
  }

  // DT-04 vehicleStatuses hardcoded chip list vs DEFAULT_DICTS.vehicleStatuses
  const dd = analysis.constants.get('DEFAULT_DICTS');
  const dictStatuses = dd?.value?.vehicleStatuses;
  if (Array.isArray(dictStatuses)) {
    for (const [file, fc] of Object.entries(analysis.files)) {
      if (file === 'data.js') continue;
      const { tokens } = fc;
      for (let i = 0; i < tokens.length; i++) {
        if (tokens[i].v !== '[' || typeof tokens[i].m !== 'number') continue;
        const close = tokens[i].m;
        const vals = [];
        for (let k = i + 1; k < close; k++) if (tokens[k].t === 'str') vals.push(tokens[k].v);
        if (vals.includes('历史保有') && (vals.includes('在售主力') || vals.includes('已下线')) && vals.some(v => dictStatuses.includes(v))) {
          findings.push({
            id: nextId(`dual-track:vehicleStatuses-hardcode:${file}:${tokens[i].line}`), severity: 'P1', category: 'dual-track', kind: 'hardcoded-vs-dict',
            file, line: tokens[i].line, stores: ['dicts'], field: 'vehicleStatuses', pairId: 'vehicle-status-track',
            detail: `车型状态筛选硬编码数组 [${vals.join(', ')}] 未消费 db.dicts.vehicleStatuses（字典默认仅 ${dictStatuses.length} 项：${dictStatuses.join('、')}，存在字典缺项/状态不同步）。`,
            refs: [
              { label: '硬编码状态数组', file, line: tokens[i].line },
              { label: 'DEFAULT_DICTS.vehicleStatuses 定义', file: dd.file, line: analysis.defaultFieldCatalog.get('db.dicts.vehicleStatuses')?.line || dd.line },
            ],
          });
        }
      }
    }
  }

  // DT-07 storeCases / storeCoaching / coaching split
  const coachingStores = ['storeCases', 'storeCoaching', 'coaching'].map(st => ({ st, writers: activeWriters(st) })).filter(x => x.writers.length);
  if (coachingStores.length >= 3) {
    findings.push({
      id: nextId('dual-track:coaching-three-stores'), severity: 'P1', category: 'dual-track', kind: 'store-split',
      file: coachingStores[0].writers[0].file, line: coachingStores[0].writers[0].line,
      stores: coachingStores.map(x => x.st), pairId: 'coaching-stores-track',
      detail: `门店辅导数据分散在三张并行表：${coachingStores.map(x => `db.${x.st}`).join('、')}，门店字段缺乏强外键关联，依赖推断函数兜底。`,
      refs: coachingStores.map(x => ({ label: `db.${x.st} 写入处`, file: x.writers[0].file, line: x.writers[0].line })),
    });
  }

  // DT-08 tplData/legacy structured fields vs blocks hydration
  const legacyFns = ['resolvedDocBlocks', 'extractFieldsFromBlocks'].map(n => fnByName.get(n)).filter(Boolean);
  if (legacyFns.length || analysis.files['structure_rules.js']) {
    const anchor = legacyFns[0] || analysis.functionsByName.get('hydrateSpecialSections');
    if (anchor) {
      findings.push({
        id: nextId('dual-track:doc-tplData-vs-blocks'), severity: 'P1', category: 'dual-track', kind: 'schema-hydration-track',
        file: anchor.file, line: anchor.line, stores: ['docs'], pairId: 'doc-legacy-fields-track',
        detail: `知识正文双轨水合：历史 docs 旧字段（tplData/steps/answer/say/redline）与 canonical blocks 通过 ${legacyFns.map(f => f.name).join('、') || 'hydrateSpecialSections'} 双向兼容转换，切换模板/导入易残留。`,
        refs: legacyFns.map(f => ({ label: f.name, file: f.file, line: f.line })),
      });
    }
  }

  // Generic store-pair rule groups not covered above (for external rule extensions)
  void DUAL_TRACK_GROUPS;

  return { findings, metrics: { dualTrackCount: findings.length } };
}

// ---------------- 4. perm-split ----------------

const PRIVILEGED_WRITE_STORES = new Set([
  'tagTrees', 'dirRules', 'indicators', 'vehicleTemplates', 'vehicleFieldTemplates', 'knowledgeTemplates',
  'customTrainTypes', 'taskRules', 'cfg', 'evalDims', 'dicts',
]);

export function detectPermSplit(analysis, graph) {
  const nextId = makeIdGen();
  const findings = [];

  // Pre-index store writes per fn from storeAccesses (fn sources only)
  const fnStoreWrites = new Map();
  for (const a of analysis.storeAccesses) {
    if (a.mode !== 'write' || a.fromType !== 'fn') continue;
    const fnName = a.fromId.slice(3);
    if (!fnStoreWrites.has(fnName)) fnStoreWrites.set(fnName, []);
    fnStoreWrites.get(fnName).push(a);
  }

  // Effective store writes via direct delegation (up to depth 2, for perm-bare responsibility)
  const fnEffectiveWrites = new Map();
  function collectEffectiveWrites(fnName, depth, seen) {
    if (seen.has(fnName) || depth > 2) return [];
    seen.add(fnName);
    const out = [...(fnStoreWrites.get(fnName) || [])];
    for (const c of analysis.callsMap.get(fnName) || []) {
      if (BFS_STOP_FN_NAMES.has(c.callee) || c.callee.startsWith('ensure')) continue;
      for (const w of collectEffectiveWrites(c.callee, depth + 1, seen)) out.push({ ...w, viaDelegate: c.callee });
    }
    return out;
  }

  // Direct action/form callers per function
  const fnActionCallers = new Map(), fnFormCallers = new Map();
  for (const [act, a] of analysis.actions) {
    for (const c of a.calls || []) {
      if (!fnActionCallers.has(c.callee)) fnActionCallers.set(c.callee, new Set());
      fnActionCallers.get(c.callee).add(act);
    }
  }
  for (const [fnm, f] of analysis.forms) {
    for (const c of f.calls || []) {
      if (!fnFormCallers.has(c.callee)) fnFormCallers.set(c.callee, new Set());
      fnFormCallers.get(c.callee).add(fnm);
    }
  }
  function entryGuardInfoForFn(fnName) {
    const acts = new Set(fnActionCallers.get(fnName) || []);
    const frms = new Set(fnFormCallers.get(fnName) || []);
    // 1-level non-modal wrapper expansion (e.g. helper called by modal action)
    for (const caller of analysis.fnCallers?.get(fnName) || []) {
      const cf = analysis.functionsByName.get(caller);
      if (!cf || cf.isModal || cf.name === 'handle') continue;
      for (const act of fnActionCallers.get(caller) || []) acts.add(act);
      for (const f of fnFormCallers.get(caller) || []) frms.add(f);
    }
    let maxGuard = 'NONE';
    const actionTiers = [];
    for (const act of acts) {
      const a = analysis.actions.get(act);
      const gt = a?.guardTier || 'NONE';
      actionTiers.push({ act, tier: gt, line: a?.guardLine || a?.line, file: gt !== 'NONE' ? 'visibility.js' : (a?.file || 'events.js') });
      if (tierRank(gt) > tierRank(maxGuard)) maxGuard = gt;
    }
    const formInfos = [];
    for (const fm of frms) {
      const f = analysis.forms.get(fm);
      const ft = f ? (f.inlineGuardTier !== 'NONE' ? f.inlineGuardTier : f.guardActionTier) : 'NONE';
      formInfos.push({ form: fm, tier: ft, line: f?.line || 1, file: f?.file || 'events.js' });
      if (tierRank(ft) > tierRank(maxGuard)) maxGuard = ft;
    }
    return { acts: [...acts], frms: [...frms], maxGuard, actionTiers, formInfos, hasUiEntry: acts.size > 0 || frms.size > 0 };
  }

  for (const fn of analysis.allFunctions) {
    const fg = analysis.fnGuards.get(fn.name) || { tier: 'NONE', guards: [] };
    if (fg.tier !== 'NONE') continue;
    const directWrites = fnStoreWrites.get(fn.name) || [];
    const writes = directWrites.length ? directWrites : collectEffectiveWrites(fn.name, 1, new Set());
    if (!writes.length) continue;
    const info = entryGuardInfoForFn(fn.name);
    if (fn.name.startsWith('ensure') || fn.isModal || fn.file === 'data.js') continue;
    // direct UI triggers only (avoid blaming internal system side-effect helpers like sync* / apply*)
    const directActs = fnActionCallers.get(fn.name) || new Set();
    const directFrms = fnFormCallers.get(fn.name) || new Set();
    if ((directActs.size + directFrms.size) === 0) continue;
    // inline / guardAction coverage check on direct callers
    let directEntryGuard = 'NONE';
    for (const act of directActs) {
      const gt = analysis.actions.get(act)?.guardTier || 'NONE';
      if (tierRank(gt) > tierRank(directEntryGuard)) directEntryGuard = gt;
    }
    for (const fm of directFrms) {
      const fo = analysis.forms.get(fm);
      const ft = fo ? (fo.inlineGuardTier !== 'NONE' ? fo.inlineGuardTier : fo.guardActionTier) : 'NONE';
      if (tierRank(ft) > tierRank(directEntryGuard)) directEntryGuard = ft;
    }
    if (directEntryGuard !== 'NONE') continue;

    const storeNames = [...new Set(writes.map(w => w.store))];
    const isConfigWrite = storeNames.some(st => PRIVILEGED_WRITE_STORES.has(st)) || writes.some(w => w.path.startsWith('db.dicts.') || w.path.startsWith('dirRule'));
    // task-management UI actions/forms (derived from task_center.js UI refs)
    if (!analysis.taskUiTriggers) {
      const t = new Set();
      for (const r of analysis.uiActionRefs) if (r.file === 'task_center.js') t.add('act:' + r.name);
      for (const r of analysis.uiFormRefs) if (r.file === 'task_center.js') t.add('frm:' + r.name);
      analysis.taskUiTriggers = t;
    }
    const touchesTaskUi = [...directActs].some(a => analysis.taskUiTriggers.has('act:' + a)) || [...directFrms].some(f => analysis.taskUiTriggers.has('frm:' + f));
    const isTaskFlowWrite = storeNames.includes('tasks') && touchesTaskUi && (fn.file === 'task_engine.js' || fn.file === 'task_center.js' || /Task$/.test(fn.name));
    if (!isConfigWrite && !isTaskFlowWrite) continue;
    if (!isConfigWrite && storeNames.includes('customTrainTypes') && !isConfigWrite) continue;

    findings.push({
      id: nextId(`perm-split:perm-bare:${fn.name}`), severity: 'P0', category: 'perm-split', kind: 'perm-bare',
      file: fn.file, line: fn.line, fn: fn.name, stores: storeNames,
      guardTier: 'NONE', entryGuardTier: 'NONE',
      detail: `权限裸奔（P0）：写函数 ${fn.name}() 直接/委托修改 ${storeNames.map(s => 'db.' + s).join('、')} 并经 UI 入口触发（表单 ${[...directFrms].join(', ') || '-'} / 动作 ${[...directActs].join(', ') || '-'}），但函数体内无 isHQ()/isOwner()/范围守卫，guardAction 与表单分支也未设角色门禁。`,
      refs: [
        { label: `${fn.name} 函数定义（无守卫）`, file: fn.file, line: fn.line },
        ...[...directFrms].slice(0, 5).map(fm => ({ label: `表单提交入口 data-f="${fm}"`, file: 'events.js', line: analysis.forms.get(fm)?.line || fn.line })),
        ...[...directActs].slice(0, 5).map(act => ({ label: `动作入口 case '${act}'`, file: 'events.js', line: analysis.actions.get(act)?.line || fn.line })),
      ],
      uiForms: [...directFrms], uiActions: [...directActs],
    });
  }

  // Layer mismatch: guardAction hq stricter than function isOwner (e.g. handler functions behind hq actions with isOwner body)
  const mismatchSeen = new Set();
  for (const [act, a] of analysis.actions) {
    if (a.guardTier !== 'hq') continue;
    for (const c of a.calls || []) {
      const fn = analysis.functionsByName.get(c.callee);
      if (!fn) continue;
      const fg = analysis.fnGuards.get(fn.name);
      if (fg && fg.tier === 'owner') {
        const key = `guard-fn:${act}:${fn.name}`;
        if (mismatchSeen.has(key)) continue;
        mismatchSeen.add(key);
        findings.push({
          id: nextId(`perm-split:guard-fn-mismatch:${act}:${fn.name}`), severity: 'P1', category: 'perm-split', kind: 'guard-tier-mismatch',
          file: fn.file, line: fn.guardLine || fn.line, fn: fn.name, action: act,
          detail: `权限口径分裂：动作 "${act}" 在 guardAction 中要求 isHQ()（hq），但下游函数 ${fn.name}() 内部仅校验 isOwner()（允许 tech/support 写入，直达/控制台调用时口径穿透）。`,
          refs: [
            { label: `guardAction 中 ${act} 为 isHQ`, file: 'visibility.js', line: a.guardLine || a.line },
            { label: `${fn.name} 内部 isOwner 守卫`, file: fn.file, line: fg.guards[0]?.line || fn.line },
          ],
        });
      }
    }
  }

  // UI button role ternary (isHQ()?btn('openModal'...)) vs modal form submit handler guard (catches PM-04 newTopicModal vs addTopic)
  for (const [file, fc] of Object.entries(analysis.files)) {
    if (file === 'events.js' || file === 'visibility.js') continue;
    const { tokens } = fc;
    for (let i = 0; i < tokens.length - 6; i++) {
      if (tokens[i].t !== 'id' || tokens[i].v !== 'isHQ' || tokens[i + 1]?.v !== '(' || tokens[i + 2]?.v !== ')' || tokens[i + 3]?.v !== '?') continue;
      // scan forward up to ':' or 35 tokens for btn('act')
      for (let k = i + 4; k < Math.min(tokens.length - 2, i + 35); k++) {
        if (tokens[k].v === ':') break;
        if (tokens[k].t === 'id' && tokens[k].v === 'btn' && tokens[k + 1]?.v === '(' && tokens[k + 2]?.t === 'str') {
          const act = tokens[k + 2].v;
          const a = analysis.actions.get(act);
          if (!a) break;
          const targetFns = (a.calls || []).map(c => analysis.functionsByName.get(c.callee)).filter(Boolean);
          const checkFns = [];
          for (const tf of targetFns) {
            if (tf.isModal) {
              const modalForms = analysis.uiFormRefs.filter(r => r.fn === tf.name).map(r => r.name);
              for (const fm of modalForms) {
                const fObj = analysis.forms.get(fm);
                for (const fcCall of fObj?.calls || []) {
                  const hfn = analysis.functionsByName.get(fcCall.callee);
                  if (hfn) checkFns.push({ hfn, formName: fm, formLine: fObj.line });
                }
              }
            } else {
              checkFns.push({ hfn: tf });
            }
          }
          for (const { hfn, formName, formLine } of checkFns) {
            if (!fnStoreWrites.has(hfn.name) || !fnStoreWrites.get(hfn.name).length) continue;
            const hg = analysis.fnGuards.get(hfn.name);
            if (hg && tierRank(hg.tier) < tierRank('hq')) {
              const key = `ui-btn:${act}:${hfn.name}`;
              if (mismatchSeen.has(key)) continue;
              mismatchSeen.add(key);
              findings.push({
                id: nextId(`perm-split:ui-fn-mismatch:${act}:${hfn.name}`), severity: 'P1', category: 'perm-split', kind: 'ui-fn-perm-split',
                file: hfn.file, line: hg.guards[0]?.line || hfn.line, fn: hfn.name, action: act,
                detail: `入口与函数权限分裂：按钮 "${act}" 在界面层仅对 isHQ() 展示（总部运营），但下游写函数 ${hfn.name}() 函数内守卫为 ${hg.tier === 'NONE' ? 'NONE（无守卫）' : 'isOwner()（含技术/客服专员）'}，越权口径不一致。`,
                refs: [
                  { label: `UI 按钮 isHQ() 条件渲染`, file, line: tokens[i].line },
                  ...(formName ? [{ label: `表单 ${formName} 提交分发`, file: 'events.js', line: formLine }] : []),
                  { label: `${hfn.name} 函数内守卫`, file: hfn.file, line: hg.guards[0]?.line || hfn.line },
                ],
              });
            }
          }
          break;
        }
      }
    }
  }

  // Config page visibility split: kbConfig (isHQ) vs vehAdmin (isOwner) for vehicle template/field domain
  const rKb = analysis.routeMap.get('kbConfig');
  const rVeh = analysis.routeMap.get('vehAdmin');
  const pKb = analysis.routePerms.get('kbConfig'), pVeh = analysis.routePerms.get('vehAdmin');
  if (rKb && rVeh && pKb && pVeh && pKb.tier !== pVeh.tier && analysis.subtabs.some(s => s.page === 'kbConfig' && s.value === 'vehTpl')) {
    findings.push({
      id: nextId('perm-split:kbConfig-vehAdmin-page-tier'), severity: 'P1', category: 'perm-split', kind: 'page-perm-split',
      file: 'visibility.js', line: pVeh.line || 212,
      routes: ['kbConfig', 'vehAdmin'],
      detail: `同域配置页可见性口径分裂：kbConfig（检索与配置 → 车型中台映射/车型模板）要求 ${pKb.expr}（${pKb.tier}），而 vehAdmin（车型与竞品 → 参数字段管理/参数补录）仅要求 ${pVeh.expr}（${pVeh.tier}，含 tech/support）。`,
      refs: [
        { label: `maySeePage kbConfig = ${pKb.expr}`, file: 'visibility.js', line: pKb.line },
        { label: `maySeePage vehAdmin = ${pVeh.expr}`, file: 'visibility.js', line: pVeh.line },
        { label: `kbConfig vehTpl Tab`, file: rKb.file, line: analysis.subtabs.find(s => s.page === 'kbConfig' && s.value === 'vehTpl')?.line || rKb.line },
      ],
    });
  }

  // Action-level guard tier split between legacy vehicleTemplates actions and new vehicleFieldTemplates actions
  const nonZombies = new Set(analysis.actions.keys());
  const hqTplActions = [...analysis.actions.values()].filter(a => a.guardTier === 'hq' && /^vehTpl(?!Setting)/.test(a.name) && !a.missingCase).slice(0, 5);
  const ownerFieldActions = [...analysis.actions.values()].filter(a => a.guardTier === 'owner' && (/^fieldDict/.test(a.name) || /^vehFieldTpl/.test(a.name) || a.name === 'vehTplSetting') && !a.missingCase && nonZombies.has(a.name)).slice(0, 5);
  if (hqTplActions.length && ownerFieldActions.length) {
    findings.push({
      id: nextId('perm-split:vehicle-template-action-guard-split'), severity: 'P1', category: 'perm-split', kind: 'action-guard-split',
      file: 'visibility.js', line: ownerFieldActions[0].guardLine || ownerFieldActions[0].line,
      detail: `同类车型主数据写动作权限档位分裂：旧车型模板动作（${hqTplActions.slice(0, 3).map(a => a.name).join('、')}）限 isHQ()，新参数字段动作（${ownerFieldActions.slice(0, 3).map(a => a.name).join('、')}）放宽到 isOwner()。`,
      refs: [
        ...hqTplActions.slice(0, 2).map(a => ({ label: `hq: ${a.name}`, file: 'visibility.js', line: a.guardLine || a.line })),
        ...ownerFieldActions.slice(0, 2).map(a => ({ label: `owner: ${a.name}`, file: 'visibility.js', line: a.guardLine || a.line })),
      ],
    });
  }

  return {
    findings,
    metrics: {
      permBareCount: findings.filter(f => f.kind === 'perm-bare').length,
      permBareFunctions: findings.filter(f => f.kind === 'perm-bare').map(f => f.fn).sort(),
      splitCount: findings.filter(f => f.kind !== 'perm-bare').length,
    },
  };
}

// ---------------- 5. code-hazards ----------------

function findVehicleModelMismatchLines(analysis) {
  const byFileLine = new Map();
  const hasModelField = analysis.seedVehicleKeys.has('model');

  for (const a of analysis.storeAccesses) {
    if (a.path === 'db.vehicles[].model' || a.path.startsWith('db.vehicles[].model.')) {
      const key = `${a.file}:${a.line}`;
      if (!byFileLine.has(key)) byFileLine.set(key, { file: a.file, line: a.line, snippet: a.fnName || a.fromId });
    }
  }
  if (hasModelField) return [...byFileLine.values()];

  // Precise token callback propagation: receiver immediately before .map/.forEach is .vehicles or a vehicle-collection var
  for (const [file, fc] of Object.entries(analysis.files)) {
    const { tokens } = fc;
    const vehVars = new Set();
    for (let i = 0; i < tokens.length - 5; i++) {
      if (tokens[i].t === 'id' && (tokens[i].v === 'const' || tokens[i].v === 'let') && tokens[i + 1]?.t === 'id' && tokens[i + 2]?.v === '=') {
        const varName = tokens[i + 1].v;
        for (let k = i + 3; k < Math.min(tokens.length, i + 40); k++) {
          if (tokens[k].line > tokens[i].line + 3) break;
          if (tokens[k].v === 'db' && tokens[k + 1]?.v === '.' && tokens[k + 2]?.v === 'vehicles') { vehVars.add(varName); break; }
          if (tokens[k].t === 'id' && vehVars.has(tokens[k].v)) { vehVars.add(varName); break; }
          if (tokens[k].v === ';') break;
        }
      }
    }
    for (let i = 0; i < tokens.length - 5; i++) {
      if (tokens[i].v !== '=>') continue;
      const prev = tokens[i - 1];
      let paramName = null, afterParamsIdx = -1;
      if (prev?.t === 'id') { paramName = prev.v; afterParamsIdx = i; }
      else if (prev?.v === ')' && typeof prev.m === 'number') {
        const inner = tokens[prev.m + 1];
        if (inner?.t === 'id') { paramName = inner.v; afterParamsIdx = i; }
      }
      if (!paramName) continue;
      // find enclosing method call '(' before =>
      let callOpen = -1;
      for (let k = i - 1; k >= Math.max(0, i - 20); k--) {
        if (tokens[k].v === '(' && typeof tokens[k].m === 'number' && tokens[k].m > i) { callOpen = k; break; }
      }
      if (callOpen < 0) continue;
      const mIdx = callOpen - 1;
      const methodName = tokens[mIdx]?.v;
      if (!['map', 'forEach', 'filter'].includes(methodName)) continue;
      if (!(tokens[mIdx - 1]?.v === '.' || tokens[mIdx - 1]?.v === '?.')) continue;
      const recvTok = tokens[mIdx - 2];
      const recvName = recvTok?.t === 'id' ? recvTok.v : '';
      const isVehRecv = recvName === 'vehicles' || vehVars.has(recvName);
      if (!isVehRecv) continue;

      const endTok = Math.min(tokens[callOpen].m ?? i, tokens.length);
      for (let k = afterParamsIdx + 1; k < endTok - 2; k++) {
        // skip nested arrow with same param name
        if (tokens[k].v === '=>' && tokens[k - 1]?.t === 'id' && tokens[k - 1].v === paramName) {
          let nk = tokens[k + 1]?.v === '{' ? tokens[k + 1].m : -1;
          if (typeof nk === 'number') { k = nk; continue; }
        }
        if (tokens[k].t === 'id' && tokens[k].v === paramName && (tokens[k + 1]?.v === '.' || tokens[k + 1]?.v === '?.') && tokens[k + 2]?.v === 'model') {
          const key = `${file}:${tokens[k + 2].line}`;
          if (!byFileLine.has(key)) byFileLine.set(key, { file, line: tokens[k + 2].line, snippet: `${paramName}.model in ${recvName}.${methodName}` });
        }
      }
    }
  }
  return [...byFileLine.values()].sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
}

export function detectCodeHazards(analysis) {
  const nextId = makeIdGen();
  const findings = [];

  // A) db.vehicles field mismatch (v.model where primary key is name)
  for (const loc of findVehicleModelMismatchLines(analysis)) {
    findings.push({
      id: nextId(`code-hazards:vehicle-model-mismatch:${loc.file}:${loc.line}`), severity: 'P0', category: 'code-hazards', kind: 'field-mismatch',
      file: loc.file, line: loc.line, field: 'model', store: 'vehicles',
      detail: `高危字段错配：读取车型对象 .model（如 v.model），而 db.vehicles 主键字段为 name（种子/主数据无 model 字段），生成标题/ID 会变成 undefined，任务跳转按钮消失。应改用 v.name（或 v.name || v.id）。`,
      refs: [{ label: `命中位置（${loc.snippet}）`, file: loc.file, line: loc.line }],
    });
  }

  // B) 'ABC'[q.ans] hardcoded index on .ans (skip guarded qAnsLabel fallback ternary)
  for (const [file, fc] of Object.entries(analysis.files)) {
    const { tokens } = fc;
    for (let i = 0; i < tokens.length - 4; i++) {
      if (!(tokens[i].t === 'str' && tokens[i].v === 'ABC')) continue;
      if (tokens[i + 1]?.v !== '[' || typeof tokens[i + 1].m !== 'number') continue;
      const close = tokens[i + 1].m;
      let hasDotAns = false;
      for (let k = i + 2; k < close - 1; k++) {
        if ((tokens[k].v === '.' || tokens[k].v === '?.') && tokens[k + 1]?.t === 'id' && tokens[k + 1].v === 'ans') { hasDotAns = true; break; }
      }
      if (!hasDotAns) continue;
      // skip fallback `: 'ABC'[...]` guarded by `typeof qAnsLabel==='function'? qAnsLabel(x) : ...` on same line/expression
      let guarded = false;
      for (let k = i - 1; k >= Math.max(0, i - 45); k--) {
        if (tokens[k].t === 'id' && tokens[k].v === 'qAnsLabel') {
          // ensure a ':' occurs after qAnsLabel call and before 'ABC'
          for (let m = k + 1; m < i; m++) if (tokens[m].v === ':') { guarded = true; break; }
          if (guarded) break;
        }
        if (tokens[k].v === ';' || (tokens[k].line < tokens[i].line - 2)) break;
      }
      if (guarded) continue;
      findings.push({
        id: nextId(`code-hazards:hardcoded-answer-index:${file}:${tokens[i].line}:${tokens[i].s}`), severity: 'P0', category: 'code-hazards', kind: 'hardcoded-answer-index',
        file, line: tokens[i].line, pattern: "'ABC'[...ans]",
        detail: `硬编码答案索引 '${'ABC'}'[...ans]：未走 qAnsLabel()，遇到多选题（ans 为数组）或第 4 个选项（ans===3）会直接渲染 undefined。`,
        refs: [{ label: '直接索引渲染点', file, line: tokens[i].line }],
      });
    }
  }

  // C) Render-time mutation of global db.actor (rolePermOverviewHtml)
  for (const fn of analysis.allFunctions) {
    const isRenderLike = /Html$/.test(fn.name) || /^render/.test(fn.name) || /Page$/.test(fn.name) || analysis.routes.some(r => r.renderer === fn.name);
    if (!isRenderLike || fn.isModal) continue;
    const tk = fn.tokens;
    const hits = [];
    for (let i = fn.bodyStart + 1; i < fn.bodyEnd - 3; i++) {
      if (tk[i].v === 'db' && tk[i + 1]?.v === '.' && tk[i + 2]?.v === 'actor' && tk[i + 3]?.v === '=') {
        hits.push(tk[i].line);
      }
    }
    if (hits.length) {
      findings.push({
        id: nextId(`code-hazards:render-global-mutation:${fn.name}`), severity: 'P2', category: 'code-hazards', kind: 'render-side-effect',
        file: fn.file, line: hits[0], fn: fn.name,
        detail: `渲染副作用风险：${fn.name}() 在渲染期间直接改写全局身份 db.actor（${hits.join('、')} 行赋值），若循环内抛异常将导致当前登录身份卡死在遍历角色。应改为传参计算纯函数。`,
        refs: hits.map(l => ({ label: '改写 db.actor', file: fn.file, line: l })),
      });
    }
  }

  // D) User-facing jargon / English internal terms leakage
  const jargonRules = [
    { key: 'scope-trim', re: /scope\s*=\s*trim/g, sev: 'P1', label: 'scope=trim', suggest: '版型参数列' },
    { key: 'trim-word', re: /按版型(?:\s*配置\s*·\s*|\s+)trim\b/g, sev: 'P1', label: '按版型 trim', suggest: '按版型独立配置' },
    { key: 'series-word', re: /车系共性\s+series\b/g, sev: 'P1', label: '车系共性 series', suggest: '全车系共用' },
    { key: 'dot-key-placeholder', re: /power\.platform/g, sev: 'P2', label: 'power.platform 字段键名', suggest: '中文多选标签（如 电压平台与架构）' },
    { key: 'l1-l4-label', re: /L1\s*→\s*L4/g, sev: 'P2', label: 'L1 → L4 层级代号', suggest: '一级～四级' },
    { key: 'owner-word', re: /\bOwner\b/g, sev: 'P2', label: 'Owner', suggest: '负责人', needCJK: true },
    { key: 'sla-word', re: /\bSLA\b/g, sev: 'P2', label: 'SLA', suggest: '处理时限 / 超期', needCJK: true },
    { key: 'mid-word', re: /\bMID\b/g, sev: 'P2', label: 'MID', suggest: '工号 / 人员名单', needCJK: true },
    { key: 'iam-word', re: /\bIAM\b/g, sev: 'P2', label: 'IAM', suggest: '系统权限中心', needCJK: true },
    { key: 'pii-word', re: /\bPII\b/g, sev: 'P2', label: 'PII', suggest: '个人敏感信息', needCJK: true },
    { key: 'slot-word', re: /槽位/g, sev: 'P2', label: '槽位', suggest: '对照指标', needCJK: true },
    { key: 'typo-effect', re: /交时生效/g, sev: 'P2', label: '交时生效（错别字）', suggest: '即时生效', needCJK: true },
    { key: 'pipe-format', re: /key:名称:单位/g, sev: 'P2', label: 'key:名称:单位 管道格式', suggest: '可视化表单自动生成编码' },
    { key: 'english-code-label', re: /编码（唯一英文）/g, sev: 'P2', label: '编码（唯一英文）', suggest: '自动生成内部编码' },
  ];

  const uxEmittedLines = new Set();
  const uiFnNames = new Set(['field', 'input', 'area', 'select', 'openModal', 'section', 'pageHead', 'toast', 'tag', 'confirm', 'prompt', 'alert', 'label', 'btn', 'mini']);
  for (const [file, fc] of Object.entries(analysis.files)) {
    const { tokens } = fc;
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      let text = null;
      if (t.t === 'quasi') text = String(t.v);
      else if (t.t === 'str') {
        const v = t.v;
        // consider UI strings: CJK strings or strings inside placeholder/user label functions
        const inUiCall = (() => {
          for (let k = i - 1; k >= Math.max(0, i - 12); k--) {
            const tk = tokens[k];
            if (tk.v === ';' || tk.v === '{') break;
            if (tk.t === 'id' && uiFnNames.has(tk.v) && tokens[k + 1]?.v === '(') return true;
          }
          return false;
        })();
        if (!hasCJK(v) && !inUiCall) continue;
        text = v;
      }
      if (!text) continue;
      for (const rule of jargonRules) {
        if (rule.needCJK && !hasCJK(text)) continue;
        if (rule.key === 'dot-key-placeholder') {
          // only flag when in placeholder= attribute or user string (avoid JS code access — we already filter str/quasi)
          if (t.t === 'quasi' && !text.includes('placeholder=')) continue;
        }
        rule.re.lastIndex = 0;
        let m;
        const matchedLines = new Set();
        while ((m = rule.re.exec(text))) {
          // compute exact line offset in raw token value
          const before = text.slice(0, m.index);
          let nl = 0;
          for (let z = 0; z < before.length; z++) if (before.charCodeAt(z) === 10) nl++;
          const line = t.line + nl;
          if (matchedLines.has(line)) continue;
          const uxKey = `${rule.key}|${file}|${line}`;
          if (uxEmittedLines.has(uxKey)) continue;
          uxEmittedLines.add(uxKey);
          matchedLines.add(line);
          findings.push({
            id: nextId(`code-hazards:ux-jargon:${rule.key}:${file}:${line}`), severity: rule.sev, category: 'code-hazards', kind: 'ux-jargon',
            file, line, jargon: rule.label,
            detail: `面向用户文案漏网黑话/瑕疵「${rule.label}」：建议改为「${rule.suggest}」（内部字段/英文缩写穿帮或错别字）。`,
            refs: [{ label: `片段：${text.slice(Math.max(0, m.index - 15), Math.min(text.length, m.index + 25)).replace(/\n/g, ' ').trim()}`, file, line }],
          });
        }
      }
      // ['L1','中台同步'] style layer code labels
      if (t.t === 'str' && ['L1', 'L2', 'L3'].includes(t.v) && tokens[i - 1]?.v === '[' && tokens[i + 1]?.v === ',' && tokens[i + 2]?.t === 'str' && hasCJK(tokens[i + 2].v)) {
        findings.push({
          id: nextId(`code-hazards:ux-jargon:layer-chip:${file}:${t.line}:${t.v}`), severity: 'P2', category: 'code-hazards', kind: 'ux-jargon',
          file, line: t.line, jargon: `${t.v} 层级标签`,
          detail: `面向用户层级代号「${t.v}」（与 ${tokens[i + 2].v} 并列展示）：建议直接展示中文层名（如 中台同步 / 车型模板 / 本车专属），避免 L1-L4 与权限层级撞名。`,
          refs: [],
        });
      }
    }
  }

  return {
    findings,
    metrics: {
      fieldMismatchCount: findings.filter(f => f.kind === 'field-mismatch').length,
      answerIndexCount: findings.filter(f => f.kind === 'hardcoded-answer-index').length,
      renderSideEffectCount: findings.filter(f => f.kind === 'render-side-effect').length,
      jargonCount: findings.filter(f => f.kind === 'ux-jargon').length,
    },
  };
}

export function runChecks(analysis, graph, categoryFilter = null) {
  const graphBase = graph || null;
  const all = [];
  const byCategoryMetrics = {};

  const dw = detectDeadWiring(analysis);
  byCategoryMetrics['dead-wiring'] = dw.metrics;
  all.push(...dw.findings);

  const sc = detectShellConfig(analysis, graphBase);
  byCategoryMetrics['shell-config'] = sc.metrics;
  all.push(...sc.findings);

  const dt = detectDualTrack(analysis, graphBase);
  byCategoryMetrics['dual-track'] = dt.metrics;
  all.push(...dt.findings);

  const ps = detectPermSplit(analysis, graphBase);
  byCategoryMetrics['perm-split'] = ps.metrics;
  all.push(...ps.findings);

  const ch = detectCodeHazards(analysis);
  byCategoryMetrics['code-hazards'] = ch.metrics;
  all.push(...ch.findings);

  const filtered = categoryFilter ? all.filter(f => f.category === categoryFilter) : all;
  const sevRank = { P0: 0, P1: 1, P2: 2 };
  filtered.sort((a, b) => (sevRank[a.severity] ?? 9) - (sevRank[b.severity] ?? 9) || a.category.localeCompare(b.category) || a.file.localeCompare(b.file) || a.line - b.line || a.id.localeCompare(b.id));

  const summaryByCategory = {};
  for (const c of CATEGORIES) summaryByCategory[c] = filtered.filter(f => f.category === c).length;
  const summaryBySeverity = { P0: 0, P1: 0, P2: 0 };
  for (const f of filtered) summaryBySeverity[f.severity] = (summaryBySeverity[f.severity] || 0) + 1;

  return {
    summary: {
      total: filtered.length,
      byCategory: summaryByCategory,
      bySeverity: summaryBySeverity,
      deadWiring: dw.metrics,
    },
    categoryMetrics: byCategoryMetrics,
    findings: filtered,
    allFindingsUnfiltered: all,
  };
}

export { classifyPermExpr, storeNodeDomainId };
