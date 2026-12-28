#!/usr/bin/env node
// Pre-change impact query CLI ("改前影响面一键查询").
// Usage: node 开发源码/scripts/impact.mjs <目标> [--json] [--rebuild] [--domains]
//   node 开发源码/scripts/impact.mjs --domains          # list domain groupings

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DEFAULT_SOURCE_DIR } from './lib/analyzer.mjs';
import { generateGraphArtifacts } from './lib/build.mjs';
import { sortKeysDeep } from './lib/graph.mjs';
import { queryImpact, listDomains } from './lib/query.mjs';

export { queryImpact, listDomains };

export function parseImpactArgs(argv) {
  const opts = { json: false, rebuild: false, domains: false, help: false, target: null };
  for (const a of argv) {
    if (a === '--json') opts.json = true;
    else if (a === '--rebuild') opts.rebuild = true;
    else if (a === '--domains') opts.domains = true;
    else if (a === '--help' || a === '-h') opts.help = true;
    else if (!a.startsWith('--') && opts.target === null) opts.target = a;
  }
  return opts;
}

export function loadOrBuildGraph(opts, sourceDir = DEFAULT_SOURCE_DIR) {
  const jsonPath = path.join(sourceDir, 'impact-graph.json');
  if (opts.rebuild || !fs.existsSync(jsonPath)) {
    const out = generateGraphArtifacts({ sourceDir, write: true });
    if (!opts.json) console.log(`[impact-graph] 已${opts.rebuild ? '按 --rebuild 重建' : '自动生成'} impact-graph.json 与 IMPACT_GRAPH.md（sourceHash=${out.graph.sourceHash}）`);
    return out.graph;
  }
  return JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
}

const RED = '\x1b[31m', YEL = '\x1b[33m', CYAN = '\x1b[36m', BOLD = '\x1b[1m', RST = '\x1b[0m';

function groupBy(arr, keyFn) {
  const m = new Map();
  for (const x of arr) {
    const k = keyFn(x);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(x);
  }
  return m;
}

function fmtAccessLine(w) {
  const pagePart = w.routes?.length ? `所属页面: ${w.routes.slice(0, 4).join('/')}` : '';
  const actPart = w.actions?.length ? `动作: ${w.actions.slice(0, 4).join('/')}` : '';
  const formPart = w.forms?.length ? `表单: ${w.forms.slice(0, 4).join('/')}` : '';
  const lineRange = w.lines?.length > 1 ? `写/读行: ${w.lines.slice(0, 6).join(',')}${w.lines.length > 6 ? '…' : ''}` : '';
  const meta = [pagePart, actPart || formPart, `守卫: ${w.guardTier || 'NONE'}`, lineRange].filter(Boolean).join(' | ');
  return `    - [${w.type}] ${w.name} @ ${w.file}:${w.line}${w.endLine && w.endLine !== w.line ? '-' + w.endLine : ''}  (${meta})`;
}

function printPartyGroups(title, list, limit = 30, kindWord = '关联') {
  console.log(`  ${title}（共 ${list.length} 个独立${kindWord}来源，按文件分组展示前 ${Math.min(limit, list.length)} 个）：`);
  if (!list.length) { console.log('    （无记录）'); return; }
  const byFile = groupBy(list.slice(0, limit), x => x.file);
  for (const [file, items] of byFile) {
    console.log(`    【${file}】`);
    for (const w of items) console.log(fmtAccessLine(w));
  }
  if (list.length > limit) console.log(`    …… 其余 ${list.length - limit} 个来源请用 --json 查看完整列表`);
}

export function printDomainOverview(dom) {
  console.log('══ 业务域分组总览（--domains） ══');
  for (const d of dom.domains) {
    console.log(`\n【${d.label}】(\`${d.id}\`) — 路由 ${d.routes.length} 个、顶层表 ${d.stores.length} 张、字段节点 ${d.fieldsCount} 个`);
    if (d.routes.length) console.log(`  路由: ${d.routes.map(r => `${r.label}(${r.route} @${r.file}:${r.line})`).join('、')}`);
    if (d.stores.length) console.log(`  数据表: ${d.stores.map(s => `db.${s.store}（写${s.writerCount}/读${s.readerCount}）`).join('、')}`);
  }
  console.log('\n── 双轨 / 域重叠分组 ──');
  for (const t of dom.dualTracks) console.log(`  [${t.severity}] ${t.title}: ${t.members.join(' ↔ ')}`);
}

export function printImpactReport(res, graph, opts) {
  console.log('══════════════════════════════════════════════════════════════');
  console.log(`  改前影响面清单：${res.query}   （匹配模式: ${res.matchMode}）`);
  console.log('══════════════════════════════════════════════════════════════');

  // 1
  console.log(`\n${BOLD}1) 命中节点概览${RST}`);
  if (!res.matched.length) {
    console.log('  未精确命中任何节点。可尝试查询英文名（如 tagTrees、kbConfig）或中文别名（如 自定义标签），或加 --domains 浏览域分组。');
    if (res.suggestions?.length) console.log(`  相近名称候选: ${res.suggestions.join(', ')}`);
    return;
  }
  for (const n of res.matched.slice(0, 12)) {
    console.log(`  - [${n.type}] ${n.name}（${n.label || n.name}） @ ${n.file}:${n.line}${n.endLine ? '-' + n.endLine : ''}  业务域: ${n.domain || '-'}  依据: ${n.matchReason || ''}`);
  }
  if (res.matched.length > 12) console.log(`  …… 共 ${res.matched.length} 个精确命中节点（--json 查看全部）`);
  console.log(`  关联规模: 写方 ${res.stats.writerCount}、读方 ${res.stats.readerCount}、关联路由 ${res.stats.routeCount}、动作 ${res.stats.actionCount}、表单 ${res.stats.formCount}、弹窗 ${res.stats.modalCount}、测试锁 ${res.stats.testCount}、关联告警 ${res.stats.checkCount}（其中 P0=${res.stats.p0CheckCount}）`);

  // 2
  console.log(`\n${BOLD}2) 谁在写（Writers） & 谁在读（Readers）${RST}`);
  printPartyGroups('谁在写 Writers', res.writers, 30, '写入');
  console.log('');
  printPartyGroups('谁在读 Readers', res.readers, 25, '读取');

  // 3
  console.log(`\n${BOLD}3) 同域关联 / 双轨兄弟表提醒${RST}`);
  if (res.siblings.dualTracks.length) {
    for (const d of res.siblings.dualTracks) {
      console.log(`  🔀 [${d.severity}][${d.id}] ${d.title}`);
      console.log(`     兄弟轨/关联项: ${d.siblings.map(s => `${s.ref || s.id}（${s.label}）`).join('、')}`);
      console.log(`     风险说明: ${d.note}`);
    }
  }
  if (res.siblings.domainSiblings.length) {
    for (const d of res.siblings.domainSiblings.slice(0, 4)) {
      console.log(`  🧩 [同域关联] ${d.title}: ${d.siblings.slice(0, 12).map(s => s.id).join('、')}`);
    }
  }
  if (!res.siblings.dualTracks.length && !res.siblings.domainSiblings.length) console.log('  （未命中双轨/同域兄弟分组）');

  // 4
  console.log(`\n${BOLD}4) 上游 UI 入口（一级模块 → 侧栏 → 子 Tab → 按钮/表单）${RST}`);
  if (!res.uiEntries.length) console.log('  （未追踪到上游路由入口，可能为底层工具函数或直接脚本调用）');
  for (const e of res.uiEntries.slice(0, 20)) {
    const refs = [];
    const rNode = graph.nodes.find(n => n.id === `route:${e.route}`);
    if (rNode) refs.push(`${rNode.file}:${rNode.line}`);
    if (e.subtabs[0]) refs.push(`${e.subtabs[0].file}:${e.subtabs[0].line}`);
    if (e.actions[0]) refs.push(`${e.actions[0].file}:${e.actions[0].line}`);
    else if (e.forms[0]) refs.push(`${e.forms[0].file}:${e.forms[0].line}`);
    console.log(`  - ${e.text}`);
    console.log(`      出处: ${refs.slice(0, 4).join('、')}`);
  }
  if (res.uiEntries.length > 20) console.log(`  …… 其余 ${res.uiEntries.length - 20} 条入口见 --json`);

  // 5
  console.log(`\n${BOLD}5) 权限口径核对（页面可见性 & 写守卫档位）${RST}`);
  const perm = res.permissions;
  console.log(`  关联路由可见性（maySeePage，共 ${perm.routes.length}）：`);
  for (const r of perm.routes.slice(0, 12)) {
    const warn = r.tier === 'all' ? '' : r.tier === 'hq' ? ' [HQ]' : r.tier === 'owner' ? ' [OWNER含tech/support]' : '';
    console.log(`    - ${r.route}（${r.label}）: ${r.expr} -> 档位 ${r.tier}${warn}  @ ${r.file}:${r.line}`);
  }
  const tCount = {};
  for (const f of perm.functions) tCount[f.guardTier] = (tCount[f.guardTier] || 0) + 1;
  console.log(`  关联写/读函数守卫档位分布: ${Object.entries(tCount).map(([k, v]) => `${k}=${v}`).join(', ') || '无'}`);
  const noneFns = perm.functions.filter(f => f.guardTier === 'NONE').slice(0, 12);
  if (noneFns.length) {
    console.log('  NONE 档（函数体无角色前置守卫）函数样例:');
    for (const f of noneFns) console.log(`    - ${f.fn}() @ ${f.file}:${f.line}`);
  }
  const guardedForms = perm.forms.filter(f => f.effectiveTier !== 'NONE').slice(0, 6);
  console.log(`  关联表单 ${perm.forms.length} 个（有显式守卫的如: ${guardedForms.map(f => `${f.form}(${f.effectiveTier})`).join('、') || '无'}）`);
  for (const w of perm.warnings) {
    const tag = w.level === 'P0' ? `${RED}🔴 [P0 权限警示]${RST}` : `${RED}🟠 [P1 口径分裂]${RST}`;
    console.log(`  ${tag}${RED}${w.text}${RST}`);
  }

  // 6
  console.log(`\n${BOLD}6) 受影响测试锁（Tests，盲改前必查）${RST}`);
  if (!res.tests.length) console.log('  （未找到显式引用该目标的测试块）');
  for (const t of res.tests.slice(0, 25)) {
    console.log(`  - ${t.direct ? '【直接锁定】' : '【间接关联】'}${t.name} · ${t.label}  @ ${t.file}:${t.line}-${t.endLine}  (测试内引用行: ${t.refLines.slice(0, 5).join(',')})`);
    if (!t.direct && t.via[0]) console.log(`      关联链路: ${t.via[0]}`);
  }
  if (res.tests.length > 25) console.log(`  …… 共 ${res.tests.length} 个测试块，其余见 --json`);

  // 7
  console.log(`\n${BOLD}7) 当前关联坏味道告警${RST}`);
  if (!res.checks.length) console.log('  ✅ 当前未检出与该目标直接关联的坏味道告警。');
  for (const c of res.checks.slice(0, 20)) {
    const col = c.severity === 'P0' ? RED : c.severity === 'P1' ? YEL : '';
    console.log(`  ${col}[${c.severity}][${c.category}/${c.kind}]${RST} ${c.file}:${c.line} — ${c.detail}`);
  }
  if (res.checks.length > 20 || res.stats.checkCount > res.checks.length) {
    console.log(`  …… 匹配告警共 ${res.stats.checkCount} 条，运行 node 开发源码/scripts/check-impact-graph.mjs 查看全部`);
  }
  void CYAN;

  if (opts.domains && res.domains) {
    console.log('');
    printDomainOverview(res.domains);
  }
}

export function mainImpact(argv = process.argv.slice(2)) {
  const opts = parseImpactArgs(argv);
  if (opts.help) {
    console.log(`用法: node 开发源码/scripts/impact.mjs <目标> [--json] [--rebuild] [--domains]\n\n支持目标类型：\n  数据表/子字段: vehicleFieldTemplates, tagTrees, kps, energyKpis, cfg.expWarn, dicts.trainTypes\n  页面/路由/Tab: kbConfig, vehAdmin, vehTplMgr, stats, projects\n  动作/写函数:   compDelete, vehRenameTrim, saveTagNodeDetail, deleteKp\n  源码文件:      vehicle_tpl.js, roi_plan.js, task_engine.js\n  中文/模糊:     自定义标签, 参数字段主表, 能源指标\n\n--json      输出结构化 JSON 到 stdout\n--rebuild   先重建 impact-graph.json 与 IMPACT_GRAPH.md 再查询\n--domains   显示业务域与双轨分组总览（可单独使用）`);
    return { exitCode: 0 };
  }
  if (!opts.target && !opts.domains) {
    console.error('请提供查询目标（例如 vehicleFieldTemplates / kbConfig / tagTrees），或使用 --domains 查看域分组。--help 查看帮助。');
    return { exitCode: 2 };
  }

  const graph = loadOrBuildGraph(opts, DEFAULT_SOURCE_DIR);
  if (!opts.target && opts.domains) {
    const dom = listDomains(graph);
    if (opts.json) process.stdout.write(JSON.stringify(sortKeysDeep(dom), null, 2) + '\n');
    else printDomainOverview(dom);
    return { exitCode: 0 };
  }

  const res = queryImpact(graph, opts.target, { domains: opts.domains });
  if (opts.json) process.stdout.write(JSON.stringify(sortKeysDeep(res), null, 2) + '\n');
  else printImpactReport(res, graph, opts);
  return { exitCode: 0, result: res };
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const r = mainImpact();
  process.exitCode = r.exitCode || 0;
}
