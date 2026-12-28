#!/usr/bin/env node
// Build impact-graph.json and IMPACT_GRAPH.md deterministically from source.
// Usage: node 开发源码/scripts/build-impact-graph.mjs

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { generateGraphArtifacts } from './lib/build.mjs';

export { generateGraphArtifacts };

export function mainBuild(argv = process.argv.slice(2)) {
  const jsonOnly = argv.includes('--json');
  const out = generateGraphArtifacts();
  const g = out.graph;
  const dw = g.meta.deadWiringBaseline;
  const summary = {
    ok: true,
    jsonPath: out.jsonPath,
    mdPath: out.mdPath,
    sourceHash: g.sourceHash,
    stats: g.stats,
    deadWiring: dw,
    jsonBytes: Buffer.byteLength(out.jsonText, 'utf8'),
    mdBytes: Buffer.byteLength(out.mdText, 'utf8'),
  };
  if (jsonOnly) {
    process.stdout.write(JSON.stringify(summary, null, 2) + '\n');
    return summary;
  }
  console.log('══ Impact Graph 构建完成 ══');
  console.log(`源码指纹 sourceHash : ${g.sourceHash}`);
  console.log(`输出 JSON           : ${out.jsonPath}（${(summary.jsonBytes / 1024).toFixed(1)} KB）`);
  console.log(`输出 Markdown       : ${out.mdPath}（${(summary.mdBytes / 1024).toFixed(1)} KB）`);
  console.log(`节点总数            : ${g.stats.nodes}（模块 ${g.stats.nodesByType.module || 0}、路由 ${g.stats.nodesByType.route || 0}、子Tab ${g.stats.nodesByType.subtab || 0}、弹窗 ${g.stats.nodesByType.modal || 0}、函数 ${g.stats.nodesByType.function || 0}、动作 ${g.stats.nodesByType.action || 0}、表单 ${g.stats.nodesByType.form || 0}、表 ${g.stats.nodesByType.store || 0}、字段 ${g.stats.nodesByType.field || 0}、测试块 ${g.stats.nodesByType.test || 0} 等）`);
  console.log(`边总数              : ${g.stats.edges}（读 ${g.stats.edgesByType.reads || 0} / 写 ${g.stats.edgesByType.writes || 0} / 测试锁定 ${g.stats.edgesByType.tests || 0} / 调用 ${(g.stats.edgesByType.calls || 0) + (g.stats.edgesByType.handles || 0)} 等）`);
  console.log(`死接线实测          : deadActions=${dw.deadActions}, deadForms=${dw.deadForms}, invalidRoutes=${dw.invalidRoutes}, zombieGuards=${dw.zombieGuards}`);
  console.log(`5 类吹哨告警        : 合计 ${g.stats.checksTotal}（P0=${g.stats.checksBySeverity.P0} / P1=${g.stats.checksBySeverity.P1} / P2=${g.stats.checksBySeverity.P2}）`);
  for (const [cat, count] of Object.entries(g.stats.checksByCategory)) console.log(`  - ${cat}: ${count}`);
  return summary;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  mainBuild();
}
