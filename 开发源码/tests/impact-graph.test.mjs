// Item 45 — Impact Graph 自动构建、查询 CLI、5 类吹哨检查器测试
//
// 前向兼容原则（Item 46 修复存量问题后本文件仍须 100% 绿灯）：
// 1. 对真实仓库只断言：图谱构建确定性成功、结构与非空完整性、5 层核心节点齐全、
//    0 死按钮 / 0 死表单 / 0 无效路由、查询 CLI 返回结构准确且上下游/兄弟提醒/权限/测试锁字段齐全。
//    不对真实仓库的存量 P0/P1 数量或具体 bug 是否存在做断言（避免 Item 46 修完后误红）。
// 2. 对「检测器必须能揪出某类 bug、且修复后不误报」的能力断言，一律使用内存合成微夹具
//    （正向夹具 + 负例对照夹具）驱动真实的 analyzer + detectors 代码路径。

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { analyzeProject } from '../scripts/lib/analyzer.mjs';
import { buildGraph } from '../scripts/lib/graph.mjs';
import { runChecks, CATEGORIES } from '../scripts/lib/detectors.mjs';
import { exitCodeFor } from '../scripts/check-impact-graph.mjs';
import { queryImpact } from '../scripts/impact.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const SRC_DIR = path.join(ROOT, '开发源码');
const JSON_PATH = path.join(SRC_DIR, 'impact-graph.json');
const MD_PATH = path.join(SRC_DIR, 'IMPACT_GRAPH.md');

const BUILD_CLI = path.join(SRC_DIR, 'scripts', 'build-impact-graph.mjs');
const IMPACT_CLI = path.join(SRC_DIR, 'scripts', 'impact.mjs');
const CHECK_CLI = path.join(SRC_DIR, 'scripts', 'check-impact-graph.mjs');

if (!fs.existsSync(JSON_PATH)) {
  execFileSync(process.execPath, [BUILD_CLI], { cwd: ROOT, stdio: 'pipe', timeout: 180000 });
}

function sha256File(p) {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

function runNodeCli(script, args = []) {
  return execFileSync(process.execPath, [script, ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 96 * 1024 * 1024,
    timeout: 180000,
  });
}

function runJsonCli(script, args = []) {
  const out = runNodeCli(script, args);
  const trimmed = out.trim();
  assert.ok(trimmed.startsWith('{'), `${path.basename(script)} --json stdout 必须是纯 JSON，实际开头：${trimmed.slice(0, 80)}`);
  return JSON.parse(trimmed);
}

// 内存合成夹具检测辅助：跑真实静态分析 + 真实检测器
function runFixture(sources, tests = {}) {
  const analysis = analyzeProject({ sources, tests });
  const graph = buildGraph(analysis, []);
  return runChecks(analysis, graph);
}

// ---------------------------------------------------------------------------
// 一、真实仓库构建与图谱完整性、确定性
// ---------------------------------------------------------------------------

test('build-impact-graph.mjs 确定性运行成功，生成合法非空 JSON 与 Markdown', () => {
  const stdout1 = runNodeCli(BUILD_CLI, []);
  assert.ok(stdout1.includes('Impact Graph 构建完成'));
  assert.ok(fs.existsSync(JSON_PATH), 'impact-graph.json 应存在');
  assert.ok(fs.existsSync(MD_PATH), 'IMPACT_GRAPH.md 应存在');

  const raw1 = fs.readFileSync(JSON_PATH, 'utf8');
  const md1 = fs.readFileSync(MD_PATH, 'utf8');
  const g = JSON.parse(raw1);

  assert.equal(g.schemaVersion, 1);
  assert.ok(typeof g.sourceHash === 'string' && g.sourceHash.length >= 16);
  assert.ok(Array.isArray(g.nodes) && g.nodes.length > 1000);
  assert.ok(Array.isArray(g.edges) && g.edges.length > 5000);
  assert.equal(g.stats.nodes, g.nodes.length);
  assert.equal(g.stats.edges, g.edges.length);

  // 5 层节点类型均存在
  for (const t of ['module', 'route', 'subtab', 'modal', 'action', 'form', 'store', 'field', 'permission', 'test', 'file']) {
    assert.ok(g.nodes.some(n => n.type === t), `缺少节点类型 ${t}`);
  }

  // 核心锚点节点（Item 46 后仍稳定存在的核心主数据与页面）
  const nodeIds = new Set(g.nodes.map(n => n.id));
  for (const id of [
    'route:kbConfig', 'route:vehAdmin', 'route:catalogCfg', 'route:stats', 'route:projects', 'route:trainConfig',
    'store:vehicleFieldTemplates', 'store:kps', 'store:vehicles',
  ]) {
    assert.ok(nodeIds.has(id), `核心节点应存在：${id}`);
  }

  // 每条边都带精确 file:line 且两端点可解析
  for (const e of g.edges) {
    assert.ok(nodeIds.has(e.from), `边 from 未解析：${e.from}`);
    assert.ok(nodeIds.has(e.to), `边 to 未解析：${e.to}`);
    assert.equal(typeof e.file, 'string');
    assert.ok(e.file.length > 0);
    assert.ok(Number.isInteger(e.line) && e.line >= 1, `边行号非法：${JSON.stringify(e).slice(0, 120)}`);
    assert.equal(typeof e.type, 'string');
  }
  assert.ok((g.stats.edgesByType.reads || 0) > 500, '应有 READ 边');
  assert.ok((g.stats.edgesByType.writes || 0) > 300, '应有 WRITE 边');
  assert.ok((g.stats.edgesByType.tests || 0) > 100, '应有测试锁定边');

  // Markdown 关键章节
  for (const needle of ['# 「知识与培训」影响依赖图谱', '一级模块', '读写矩阵', '双轨', '```mermaid', '吹哨检出摘要']) {
    assert.ok(md1.includes(needle), `IMPACT_GRAPH.md 缺少内容：${needle}`);
  }

  // 再次运行必须字节级一致
  const hashJson1 = sha256File(JSON_PATH);
  const hashMd1 = sha256File(MD_PATH);
  runNodeCli(BUILD_CLI, []);
  assert.equal(sha256File(JSON_PATH), hashJson1, 'impact-graph.json 两次构建必须字节一致（确定性）');
  assert.equal(sha256File(MD_PATH), hashMd1, 'IMPACT_GRAPH.md 两次构建必须字节一致（确定性）');
});

test('package.json 包含 graph:* 脚本且 test 焊死图谱构建与 --strict 门禁', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(SRC_DIR, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts['graph:build'], 'node scripts/build-impact-graph.mjs');
  assert.equal(pkg.scripts['graph:impact'], 'node scripts/impact.mjs');
  assert.equal(pkg.scripts['graph:check'], 'node scripts/check-impact-graph.mjs');
  assert.equal(pkg.scripts.build, 'node build.mjs');
  assert.equal(pkg.scripts.test, 'npm run build && node scripts/build-impact-graph.mjs && node scripts/check-impact-graph.mjs --strict && node --test tests/*.mjs');
});

// ---------------------------------------------------------------------------
// 二、impact.mjs --json 查询准确性（结构与前向兼容断言）
// ---------------------------------------------------------------------------

test('impact.mjs --json 对 5 个必测目标均返回准确上下游、兄弟提醒、权限与测试锁', () => {
  const cases = [
    { q: 'vehicleFieldTemplates', expectMatchId: 'store:vehicleFieldTemplates' },
    { q: 'kbConfig', expectMatchId: 'route:kbConfig' },
    { q: 'tagTrees', expectMatchId: 'store:tagTrees' },
    { q: 'kps', expectMatchId: 'store:kps' },
    { q: 'vehRenameTrim', expectMatchFn: 'vehRenameTrim' },
  ];

  for (const c of cases) {
    const r = runJsonCli(IMPACT_CLI, [c.q, '--json']);
    assert.equal(r.query, c.q);
    assert.equal(r.matchMode, 'exact', `${c.q} 应精确命中`);
    assert.ok(Array.isArray(r.matched) && r.matched.length >= 1);
    if (c.expectMatchId) {
      assert.ok(r.matched.some(m => m.id === c.expectMatchId), `${c.q} 应命中节点 ${c.expectMatchId}，实际：${r.matched.map(m => m.id).join(',')}`);
    }
    if (c.expectMatchFn) {
      assert.ok(r.matched.some(m => m.name === c.expectMatchFn), `${c.q} 应命中同名节点`);
    }

    // 写方 / 读方
    assert.ok(Array.isArray(r.writers) && Array.isArray(r.readers));
    assert.ok(r.writers.length >= 1, `${c.q} 应返回写入方`);
    assert.ok(r.readers.length >= 1, `${c.q} 应返回读取方`);
    for (const w of r.writers) {
      assert.ok(w.file && Number.isInteger(w.line) && w.line >= 1);
      assert.ok(w.id && w.name);
    }

    // 兄弟表提醒：数组齐全；双轨/同域兄弟提醒合计非空
    assert.ok(Array.isArray(r.siblingTables));
    assert.ok(Array.isArray(r.siblings?.dualTracks) && Array.isArray(r.siblings?.domainSiblings) && Array.isArray(r.siblings?.all));
    assert.ok(r.siblingTables.length >= 1 || r.siblings.dualTracks.length >= 1, `${c.q} 应给出兄弟表/双轨提醒`);

    // 上游 UI 入口
    assert.ok(Array.isArray(r.uiEntries) && r.uiEntries.length >= 1, `${c.q} 应有上游 UI 入口`);

    // 权限口径
    assert.ok(r.permissions && Array.isArray(r.permissions.routes) && Array.isArray(r.permissions.functions) && Array.isArray(r.permissions.warnings));
    for (const f of r.permissions.functions) assert.equal(typeof f.guardTier, 'string');

    // 测试锁
    assert.ok(Array.isArray(r.tests) && r.tests.length >= 1, `${c.q} 应返回受影响测试锁`);
    for (const t of r.tests) {
      assert.ok(t.file.endsWith('.mjs') && Number.isInteger(t.line) && t.line >= 1);
      assert.ok(typeof t.name === 'string' && t.name.length > 0);
    }

    // 关联坏味道数组（不断言具体存量数量）
    assert.ok(Array.isArray(r.checks));
  }

  // 专项准确性细查
  const vft = runJsonCli(IMPACT_CLI, ['vehicleFieldTemplates', '--json']);
  const sibText = JSON.stringify(vft.siblings);
  assert.ok(sibText.includes('vehicleTemplates'), '查 vehicleFieldTemplates 必须提醒旧车型模板兄弟表 vehicleTemplates');
  assert.ok(sibText.includes('powertrainTypes'), '查 vehicleFieldTemplates 必须提醒能源字典 powertrainTypes');

  const kb = runJsonCli(IMPACT_CLI, ['kbConfig', '--json']);
  assert.ok(kb.permissions.routes.some(r => r.route === 'kbConfig'));
  assert.ok(kb.uiEntries.some(e => e.route === 'kbConfig'), 'kbConfig 上游入口应包含 kbConfig 页面链路');

  // 中文别名匹配
  const cn = runJsonCli(IMPACT_CLI, ['参数字段主表', '--json']);
  assert.ok(cn.matched.some(m => m.name === 'vehicleFieldTemplates'), '中文别名「参数字段主表」应匹配 vehicleFieldTemplates');

  // --domains 单独使用
  const dom = runJsonCli(IMPACT_CLI, ['--domains', '--json']);
  assert.ok(Array.isArray(dom.domains) && dom.domains.length >= 4);
  assert.ok(Array.isArray(dom.dualTracks) && dom.dualTracks.length >= 3);
});

test('query.mjs 直接函数查询：knowledgeTemplates 与 dicts.trainTypes 兄弟表提醒正确', async () => {
  const graph = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));
  const kt = queryImpact(graph, 'knowledgeTemplates');
  assert.ok(JSON.stringify(kt.siblings).includes('customTemplates'), 'knowledgeTemplates 应提醒 customTemplates');
  const tt = queryImpact(graph, 'dicts.trainTypes');
  assert.ok(JSON.stringify(tt.siblings).includes('customTrainTypes'), 'dicts.trainTypes 应提醒 customTrainTypes');
});

// ---------------------------------------------------------------------------
// 三、check-impact-graph.mjs 真实仓库门禁（只锁健康指标与退出码契约）
// ---------------------------------------------------------------------------

test('check-impact-graph.mjs --json：0 死按钮 / 0 死表单 / 0 无效路由，退出码契约正确', () => {
  const r = runJsonCli(CHECK_CLI, ['--json']);
  const dw = r.summary.deadWiring;
  assert.ok(dw, 'summary.deadWiring 必须存在');
  assert.equal(dw.deadActions, 0, '真实仓库 deadActions 必须为 0');
  assert.equal(dw.deadForms, 0, '真实仓库 deadForms 必须为 0');
  assert.equal(dw.invalidRoutes, 0, '真实仓库 invalidRoutes 必须为 0');

  assert.deepEqual(Object.keys(r.summary.byCategory).sort(), [...CATEGORIES].sort());
  for (const cat of CATEGORIES) assert.ok(Number.isInteger(r.summary.byCategory[cat]) && r.summary.byCategory[cat] >= 0);
  const sevSum = (r.summary.bySeverity.P0 || 0) + (r.summary.bySeverity.P1 || 0) + (r.summary.bySeverity.P2 || 0);
  assert.equal(sevSum, r.summary.total);
  for (const f of r.findings) {
    assert.ok(f.id && f.category && ['P0', 'P1', 'P2'].includes(f.severity));
    assert.ok(f.file && Number.isInteger(f.line) && f.line >= 1);
    assert.equal(typeof f.detail, 'string');
  }

  // 默认非严格模式即便有 P0 退出码也必须为 0（runJsonCli 成功返回已证明退出码为 0）
  // --strict 实际进程退出码必须与当前 P0 状态严格一致（P0>0 => 1，P0=0 => 0）
  const strictRun = spawnSync(process.execPath, [CHECK_CLI, '--strict', '--json'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 96 * 1024 * 1024, timeout: 180000 });
  assert.equal(strictRun.error, undefined);
  const strictJson = JSON.parse(strictRun.stdout);
  const expected = (strictJson.summary.bySeverity.P0 || 0) > 0 ? 1 : 0;
  assert.equal(strictRun.status, expected, '--strict 进程退出码与 P0 存在性不符');

  // dead-wiring 类别当前无 P0（只有 P2 僵尸名），开启 --strict --category dead-wiring 必须退出码 0
  const dwStrict = runJsonCli(CHECK_CLI, ['--strict', '--category', 'dead-wiring', '--json']);
  assert.ok(dwStrict.findings.every(f => f.category === 'dead-wiring'));
  assert.equal(dwStrict.summary.bySeverity.P0 || 0, 0);
  assert.equal(exitCodeFor(dwStrict.summary, true), 0);
  assert.equal(exitCodeFor({ bySeverity: { P0: 1 } }, true), 1);
  assert.equal(exitCodeFor({ bySeverity: { P0: 1 } }, false), 0);
});

// ---------------------------------------------------------------------------
// 四、合成微夹具：5 类检测器正例 + 负例对照（绝不退化、Item 46 修完也不误报）
// ---------------------------------------------------------------------------

test('合成夹具 [dead-wiring]：精准检出死按钮/死表单/无效路由/僵尸守卫，干净夹具 0 误报', () => {
  const bad = runFixture({
    'shell.js': [
      'const renderers={home};',
      'function home(){ return `<button data-a="realAction">ok</button><button data-a="ghostAction">bad</button><form data-f="ghostForm"></form><form data-f="realForm"></form>` }',
      'nav("noSuchRoute");',
      'function nav(p){}',
    ].join('\n'),
    'events.js': [
      'function handle(act,v){ switch(act){ case "realAction": return doReal(v) } }',
      'function doReal(v){}',
      'function guardAction(act){ if(["realAction","realForm","zombieName"].includes(act)) return true; return true }',
      'document.addEventListener("submit",e=>{ const f=e.target.dataset.f; if(f=="realForm"){ return saveReal({}) } })',
      'function saveReal(x){}',
    ].join('\n'),
  });
  const dw = bad.summary.deadWiring;
  assert.equal(dw.deadActions, 1);
  assert.equal(dw.deadForms, 1);
  assert.equal(dw.invalidRoutes, 1);
  assert.equal(dw.zombieGuards, 1);
  assert.deepEqual(dw.zombieGuardNames, ['zombieName']);
  const dwFindings = bad.findings.filter(f => f.category === 'dead-wiring');
  assert.ok(dwFindings.some(f => f.kind === 'dead-action' && f.action === 'ghostAction'));
  assert.ok(dwFindings.some(f => f.kind === 'dead-form' && f.form === 'ghostForm'));
  assert.ok(dwFindings.some(f => f.kind === 'invalid-route' && f.route === 'noSuchRoute'));
  assert.ok(!dwFindings.some(f => f.action === 'realAction' || f.form === 'realForm'), '正常动作/表单不得误报');

  // 负例：去掉坏接线后必须全部归 0
  const good = runFixture({
    'shell.js': [
      'const renderers={home};',
      'function home(){ return `<button data-a="realAction">ok</button><form data-f="realForm"></form>` }',
      'nav("home"); function nav(p){}',
    ].join('\n'),
    'events.js': [
      'function handle(act,v){ switch(act){ case "realAction": return doReal(v) } }',
      'function doReal(v){}',
      'function guardAction(act){ if(["realAction","realForm"].includes(act)) return true; return true }',
      'document.addEventListener("submit",e=>{ const f=e.target.dataset.f; if(f=="realForm"){ return saveReal({}) } })',
      'function saveReal(x){}',
    ].join('\n'),
  });
  assert.equal(good.summary.deadWiring.deadActions, 0);
  assert.equal(good.summary.deadWiring.deadForms, 0);
  assert.equal(good.summary.deadWiring.invalidRoutes, 0);
  assert.equal(good.summary.deadWiring.zombieGuards, 0);
});

test('合成夹具 [shell-config]：揪出零消费配置、energyKpis、僵尸子字典，接入业务消费后不报', () => {
  const makeSources = homeBody => ({
    'data.js': [
      'const DEFAULT_DICTS={ docTypes:[{id:"a",label:"甲"}], powertrainTypes:[{id:"bev",energyKpis:[{k:"cltc"}]}] };',
      'const DEFAULT_TAG_TREES=[{id:"t1",name:"专题",children:[]}];',
      'function ensureTagTrees(){ db.tagTrees||=structuredClone(DEFAULT_TAG_TREES); return db.tagTrees }',
      'function ensureDicts(){ db.dicts||=structuredClone(DEFAULT_DICTS); return db.dicts }',
    ].join('\n'),
    'config_page.js': [
      'function tagPanel(){ const t=ensureTagTrees(); return `<form data-f="saveTagCfg"></form><form data-f="saveEnergyDict"></form>` + t.length }',
      'function saveTagCfg(f){ const t=ensureTagTrees(); t.push({id:f.name,name:f.name}) }',
      'function saveEnergyDict(f){ const item={id:f.id,energyKpis:[]}; const dicts=ensureDicts(); dicts.powertrainTypes=[item] }',
      'function kbConfigPage(){ return tagPanel() }',
      'const renderers={ kbConfig: kbConfigPage };',
    ].join('\n'),
    'home.js': `function homePage(){ ${homeBody} }`,
    'events.js': [
      'function handle(act,v){ switch(act){} }',
      'document.addEventListener("submit",e=>{ const f=e.target.dataset.f; if(f=="saveTagCfg")return saveTagCfg(x); if(f=="saveEnergyDict")return saveEnergyDict(x); })',
    ].join('\n'),
  });

  const bad = runFixture(makeSources('return "<div>前台页</div>"'));
  const sc = bad.findings.filter(f => f.category === 'shell-config');
  assert.ok(sc.some(f => f.kind === 'zero-consumption' && f.path === 'db.tagTrees'), 'tagTrees 零消费必须被检出');
  assert.ok(sc.some(f => f.kind === 'zero-consumption' && f.field === 'energyKpis'), 'energyKpis 零消费必须被检出');
  assert.ok(sc.some(f => f.kind === 'zombie-dict' && f.field === 'docTypes'), '僵尸子字典 docTypes 必须被检出');
  assert.ok(!sc.some(f => f.path === 'dirRule.editScope'), '夹具中不存在的 dirRule 字段不得凭空报警');

  // 负例：业务首页真正消费了 db.tagTrees 后，tagTrees 空壳告警必须消失（其余未消费项仍报）
  const wired = runFixture(makeSources('const t=db.tagTrees||[]; return t.map(x=>x.name).join(",")'));
  const wiredSc = wired.findings.filter(f => f.category === 'shell-config');
  assert.ok(!wiredSc.some(f => f.path === 'db.tagTrees'), 'tagTrees 接入运行时消费后不得再报零消费');
  assert.ok(wiredSc.some(f => f.field === 'energyKpis'), 'energyKpis 未接通时仍应报零消费');
});

test('合成夹具 [dual-track]：揪出双轨表、BASE_CATALOG/状态硬编码，单轨后消失', () => {
  const bad = runFixture({
    'data.js': "const BASE_CATALOG=[{id:'a'}]; const DEFAULT_DICTS={vehicleStatuses:['预热草稿','在售主力','历史保有']}; function catalogTree(){ return db.customPrimaryFolders } function ensureVehicleTemplates(){ return db.vehicleTemplates }",
    'veh_tpl_cfg.js': 'function vehTplConfigPanel(){ const t=ensureVehicleTemplates(); t.push({a:1}); return "" }',
    'operations.js': 'function vehTplMgrPage(){ db.vehicleFieldTemplates.push({k:1}); return "" } function vehAdminPage(){ const arr=["预热草稿","在售主力","历史保有","已下线"]; return arr.join(",") }',
    'stats_page.js': 'function statsEffectPage(){ return BASE_CATALOG.map(g=>g.id).join(",") } const renderers={stats:statsEffectPage,vehAdmin:vehAdminPage};',
  });
  const dt = bad.findings.filter(f => f.category === 'dual-track');
  assert.ok(dt.some(f => f.kind === 'store-dual-track' && f.pairId === 'vehicle-template-tracks' && f.stores.includes('vehicleTemplates') && f.stores.includes('vehicleFieldTemplates')));
  assert.ok(dt.some(f => f.kind === 'hardcoded-vs-dynamic' && f.constants.includes('BASE_CATALOG')));
  assert.ok(dt.some(f => f.kind === 'hardcoded-vs-dict' && f.field === 'vehicleStatuses'));

  // 负例：只有新主表单轨写入 + 状态读取字典 + 动态目录统计时不得报上述双轨项
  const good = runFixture({
    'data.js': "const DEFAULT_DICTS={vehicleStatuses:['预热草稿','在售主力','历史保有']}; function catalogTree(){ return db.customPrimaryFolders }",
    'operations.js': 'function vehTplMgrPage(){ db.vehicleFieldTemplates.push({k:1}); return "" }',
    'stats_page.js': 'function statsEffectPage(){ return catalogTree().map(g=>g.id).join(",") } function vehAdminPage(){ return ensureDicts().vehicleStatuses.map(x=>x).join(",") } function ensureDicts(){ return db.dicts } const renderers={stats:statsEffectPage,vehAdmin:vehAdminPage};',
  });
  const goodDt = good.findings.filter(f => f.category === 'dual-track');
  assert.ok(!goodDt.some(f => f.pairId === 'vehicle-template-tracks' && f.kind === 'store-dual-track'));
  assert.ok(!goodDt.some(f => f.kind === 'hardcoded-vs-dynamic'));
  assert.ok(!goodDt.some(f => f.kind === 'hardcoded-vs-dict'));
});

test('合成夹具 [perm-split]：揪出配置/任务写函数裸奔与页面权限分裂，补守卫后不报', () => {
  const makeSources = guarded => ({
    'data.js': 'db.tagTrees=[{name:"a"}]; db.tasks=[{status:"open"}];',
    'catalog.js': [
      'function catalogCfgPage(){ return `<form data-f="saveTagNodeDetail"></form>` }',
      `function saveTagNodeDetail(f){ ${guarded ? "if(!isHQ())return toast('仅总部');" : ''} db.tagTrees[0].name=f.name }`,
      'function kbConfigPage(){ const tabs=[["vehTpl","车型中台映射"]].map(([k,l])=>btn("kbCfgSub",l,"","","chip",k)); return tabs.join("") }',
      'function btn(a,l,i,c,v){ return `<button data-a="${a}" data-v="${v}">${l}</button>` }',
      'function vehAdminPage(){ return "<div>车型</div>" }',
      'const renderers={ kbConfig:kbConfigPage, catalogCfg:catalogCfgPage, vehAdmin:vehAdminPage };',
    ].join('\n'),
    'task_center.js': 'function taskListHtml(){ return btn("taskStart","开始处理") } function btn(a,l){ return `<button data-a="${a}">${l}</button>` }',
    'task_engine.js': `function startTask(id){ ${guarded ? 'if(!isHQ())return toast("仅总部");' : ''} db.tasks[0].status="in_progress" }`,
    'visibility.js': 'const maySeePage=p=>{ if(["kbConfig"].includes(p))return isHQ(); if(["vehAdmin"].includes(p))return isOwner(); return true }; function isHQ(){return true} function isOwner(){return true}',
    'events.js': [
      'function handle(act,v){ switch(act){ case "taskStart": return startTask(v); case "kbCfgSub": view.kbCfgSub=v; break } }',
      'document.addEventListener("submit",e=>{ const f=e.target.dataset.f; if(f=="saveTagNodeDetail")return saveTagNodeDetail(x) })',
    ].join('\n'),
  });

  const bad = runFixture(makeSources(false));
  const bare = bad.findings.filter(f => f.category === 'perm-split' && f.kind === 'perm-bare').map(f => f.fn);
  assert.ok(bare.includes('saveTagNodeDetail'), 'saveTagNodeDetail 权限裸奔必须检出');
  assert.ok(bare.includes('startTask'), 'startTask 任务流转权限裸奔必须检出');
  assert.ok(bad.findings.some(f => f.category === 'perm-split' && f.kind === 'page-perm-split' && f.routes.includes('kbConfig') && f.routes.includes('vehAdmin')));

  // 负例：补齐 isHQ() 守卫后，对应 perm-bare 告警必须清零
  const good = runFixture(makeSources(true));
  const goodBare = good.findings.filter(f => f.category === 'perm-split' && f.kind === 'perm-bare').map(f => f.fn);
  assert.deepEqual(goodBare, [], `补守卫后不应再有 perm-bare，实际：${goodBare.join(',')}`);
});

test('合成夹具 [code-hazards]：揪出 v.model 错配、ABC[q.ans]、渲染改 db.actor、黑话；修复后归零', () => {
  const bad = runFixture({
    'data.js': "const seed=[{name:'SU7',powertrain:'纯电',bodyType:'轿车',trims:[{trim:'标准'}]}];",
    'task_engine.js': [
      'function computeImpact(){ const vehs=(db.vehicles||[]).filter(v=>v.templateId); return vehs.map(v=>({id:v.id||v.model, model:v.model})) }',
      'function applyRules(impact){ impact.vehicles.forEach(v=>{ title(`${v.model}`) }) } function title(x){}',
    ].join('\n'),
    'render.js': [
      'function renderQ(q){ return `${\'ABC\'[q.ans]}` }',
      'function renderOk(q){ return typeof qAnsLabel===\'function\'?qAnsLabel(q):\'ABC\'[q.ans] }',
      'function rolePermOverviewHtml(){ const orig=db.actor; db.actor="hq"; db.actor=orig; return "" }',
      'function jargonUi(){ return `<small>版型列（scope=trim）：</small><option>按版型 trim</option><option>车系共性 series</option>` }',
    ].join('\n'),
  });
  const ch = bad.findings.filter(f => f.category === 'code-hazards');
  const fmLines = ch.filter(f => f.kind === 'field-mismatch').map(f => f.line);
  assert.ok(fmLines.includes(1) && fmLines.includes(2), `v.model 两处行号都应检出，实际 ${fmLines}`);
  assert.ok(ch.filter(f => f.kind === 'hardcoded-answer-index').some(f => f.line === 1), '裸 ABC[q.ans] 必须检出');
  assert.ok(!ch.filter(f => f.kind === 'hardcoded-answer-index').some(f => f.line === 2), '已有 qAnsLabel 三元兜底不得误报');
  assert.ok(ch.some(f => f.kind === 'render-side-effect' && f.fn === 'rolePermOverviewHtml'));
  for (const label of ['scope=trim', '按版型 trim', '车系共性 series']) {
    assert.ok(ch.some(f => f.kind === 'ux-jargon' && f.jargon === label), `黑话「${label}」必须检出`);
  }

  // 负例：Item 46 修复后（v.name + qAnsLabel + 纯函数不改 db.actor + 中文文案），全部 0 检出
  const good = runFixture({
    'data.js': "const seed=[{name:'SU7',powertrain:'纯电',bodyType:'轿车',trims:[{trim:'标准'}]}];",
    'task_engine.js': [
      'function computeImpact(){ const vehs=(db.vehicles||[]).filter(v=>v.templateId); return vehs.map(v=>({id:v.id||v.name, model:v.name})) }',
      'function applyRules(impact){ impact.vehicles.forEach(v=>{ title(`${v.name}`) }) } function title(x){}',
    ].join('\n'),
    'render.js': [
      'function renderQ(q){ return `${qAnsLabel(q)}` } function qAnsLabel(q){ return "A" }',
      'function rolePermOverviewHtml(){ const actor="hq"; return actor }',
      'function jargonUi(){ return `<small>版型参数列：</small><option>按版型独立配置</option><option>全车系共用</option>` }',
    ].join('\n'),
  });
  const goodCh = good.findings.filter(f => f.category === 'code-hazards');
  assert.equal(goodCh.filter(f => f.kind === 'field-mismatch').length, 0);
  assert.equal(goodCh.filter(f => f.kind === 'hardcoded-answer-index').length, 0);
  assert.equal(goodCh.filter(f => f.kind === 'render-side-effect').length, 0);
  assert.equal(goodCh.filter(f => f.kind === 'ux-jargon').length, 0);
});
