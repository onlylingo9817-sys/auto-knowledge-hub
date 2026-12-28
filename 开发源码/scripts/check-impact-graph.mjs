#!/usr/bin/env node
// Five-category smell / impact guard checker.
// Usage: node 开发源码/scripts/check-impact-graph.mjs [--json] [--strict] [--category <name>]
// Default exit code: 0 (so it can be used for daily patrol reports during remediation).
// With --strict: exit code 1 if any P0 finding exists in the selected scope.

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { analyzeProject, DEFAULT_SOURCE_DIR } from './lib/analyzer.mjs';
import { buildGraph, sortKeysDeep } from './lib/graph.mjs';
import { generateGraphArtifacts } from './lib/build.mjs';
import { runChecks, CATEGORIES } from './lib/detectors.mjs';

export { runChecks, CATEGORIES };

export function parseCheckArgs(argv) {
  const opts = { json: false, strict: false, category: null, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') opts.json = true;
    else if (a === '--strict') opts.strict = true;
    else if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--category') opts.category = argv[++i] || null;
    else if (a.startsWith('--category=')) opts.category = a.slice('--category='.length);
  }
  return opts;
}

export function ensureImpactGraphJson(sourceDir = DEFAULT_SOURCE_DIR) {
  const jsonPath = path.join(sourceDir, 'impact-graph.json');
  if (!fs.existsSync(jsonPath)) generateGraphArtifacts({ sourceDir, write: true });
  return jsonPath;
}

export function checkSource(options = {}) {
  const analysis = analyzeProject({ sourceDir: options.sourceDir });
  const graphBase = buildGraph(analysis, []);
  const r = runChecks(analysis, graphBase, options.category || null);
  return r;
}

function fmtFinding(f) {
  return `[${f.severity}][${f.category}/${f.kind}] ${f.file}:${f.line} — ${f.detail}`;
}

export function exitCodeFor(summary, strict) {
  return strict && ((summary?.bySeverity?.P0 || 0) > 0) ? 1 : 0;
}

export function mainCheck(argv = process.argv.slice(2)) {
  const opts = parseCheckArgs(argv);
  if (opts.help) {
    console.log(`用法: node 开发源码/scripts/check-impact-graph.mjs [--json] [--strict] [--category <name>]\n\n5 类 category:\n  ${CATEGORIES.join('\n  ')}\n\n默认退出码 0；--strict 时若所选范围存在 P0 告警则退出码为 1。`);
    return { exitCode: 0 };
  }
  if (opts.category && !CATEGORIES.includes(opts.category)) {
    console.error(`未知 --category "${opts.category}"，可选值：${CATEGORIES.join(', ')}`);
    return { exitCode: 2 };
  }

  ensureImpactGraphJson();
  const r = checkSource({ category: opts.category });
  const p0Count = r.summary.bySeverity.P0 || 0;
  const exitCode = exitCodeFor(r.summary, opts.strict);

  const payload = {
    ok: exitCode === 0,
    strict: opts.strict,
    categoryFilter: opts.category,
    summary: r.summary,
    deadWiring: r.summary.deadWiring,
    categoryMetrics: r.categoryMetrics,
    findings: r.findings,
  };

  if (opts.json) {
    process.stdout.write(JSON.stringify(sortKeysDeep(payload), null, 2) + '\n');
    return { exitCode, result: payload };
  }

  console.log('══ 「知识与培训」影响依赖 5 类坏味道自动吹哨报告 ══');
  console.log(`模式：${opts.strict ? '严格模式 --strict（P0>0 时退出码 1）' : '日常巡检模式（默认退出码 0）'}${opts.category ? ` · 类别过滤=${opts.category}` : ''}`);
  console.log(`汇总：共 ${r.summary.total} 条告警（P0=${r.summary.bySeverity.P0 || 0} / P1=${r.summary.bySeverity.P1 || 0} / P2=${r.summary.bySeverity.P2 || 0}）`);
  const dw = r.summary.deadWiring;
  console.log(`死接线正面核查：deadActions=${dw.deadActions} / deadForms=${dw.deadForms} / invalidRoutes=${dw.invalidRoutes}（UI 动作 ${dw.uiActionCount} 个、handler case ${dw.handlerCaseCount} 个、表单 ${dw.uiFormCount} 个、有效路由 ${dw.routeCount} 个），僵尸守卫 ${dw.zombieGuards} 个`);
  console.log('');
  console.log('分类统计：');
  for (const cat of CATEGORIES) {
    if (opts.category && opts.category !== cat) continue;
    const list = r.findings.filter(f => f.category === cat);
    const p0 = list.filter(x => x.severity === 'P0').length;
    const p1 = list.filter(x => x.severity === 'P1').length;
    const p2 = list.filter(x => x.severity === 'P2').length;
    console.log(`  ${cat.padEnd(14)} 合计 ${String(list.length).padStart(3)}（P0=${p0}, P1=${p1}, P2=${p2}）`);
  }

  for (const cat of CATEGORIES) {
    if (opts.category && opts.category !== cat) continue;
    const list = r.findings.filter(f => f.category === cat);
    console.log(`\n── ${cat}（${list.length} 条） ──`);
    if (!list.length) { console.log('  （无告警）'); continue; }
    for (const f of list) {
      console.log('  ' + fmtFinding(f));
      if (Array.isArray(f.refs) && f.refs.length && f.severity !== 'P2') {
        const refText = f.refs.slice(0, 3).map(ref => `${ref.label} @ ${ref.file}:${ref.line}`).join('；');
        console.log(`       证据: ${refText}`);
      }
    }
  }

  if (opts.strict) console.log(`\n--strict 结果：P0 数量 ${p0Count}，退出码 ${exitCode}`);
  return { exitCode, result: payload };
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const r = mainCheck();
  process.exitCode = r.exitCode || 0;
}
