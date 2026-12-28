// Human-readable IMPACT_GRAPH.md renderer (deterministic).

function escCell(v) {
  return String(v ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}
function mmdLabel(s) {
  return String(s ?? '').replace(/"/g, "'").replace(/\[/g, '【').replace(/\]/g, '】').replace(/\(/g, '（').replace(/\)/g, '）').replace(/`/g, '');
}

export function renderMarkdown(analysis, graph) {
  const L = [];
  const p = (...lines) => { for (const l of lines) L.push(l); };
  const outEdgesByFrom = new Map();
  const inEdgesByTo = new Map();
  for (const e of graph.edges) {
    if (!outEdgesByFrom.has(e.from)) outEdgesByFrom.set(e.from, []);
    outEdgesByFrom.get(e.from).push(e);
    if (!inEdgesByTo.has(e.to)) inEdgesByTo.set(e.to, []);
    inEdgesByTo.get(e.to).push(e);
  }

  p('# 「知识与培训」影响依赖图谱（Impact Graph）总览', '');
  p('> **本文件由 `开发源码/scripts/build-impact-graph.mjs` 自动生成，请勿手工编辑。**', '>');
  p('> 定位：改动任何页面 / Tab / 动作 / 表单 / `db.*` 表或字段 / 权限守卫前，先用本图谱与 `impact.mjs` 查询上下游影响面，并用 `check-impact-graph.mjs` 做 5 类坏味道体检。', '>');
  p(`> 源码内容指纹：\`${graph.sourceHash}\`（确定性生成，不含时间戳；扫描文件 ${graph.stats.files} 个业务 JS + ${graph.stats.testFiles} 个测试文件，未执行 build、未修改任何业务代码）。`, '');
  p('## 0. 常用命令速查', '');
  p('| 用途 | 命令 |', '|---|---|');
  p('| 重建图谱 JSON 与本文档 | `node 开发源码/scripts/build-impact-graph.mjs`（或 `cd 开发源码 && npm run graph:build`） |');
  p('| 改前影响面一键查询 | `node 开发源码/scripts/impact.mjs <目标>`（支持 `--json` / `--rebuild` / `--domains`） |');
  p('| 按表/字段/子字段查询 | `node 开发源码/scripts/impact.mjs vehicleFieldTemplates`、`... tagTrees`、`... cfg.expWarn`、`... energyKpis` |');
  p('| 按路由/子 Tab 查询 | `node 开发源码/scripts/impact.mjs kbConfig`、`... vehAdmin`、`... kbCfgSub` |');
  p('| 按动作/写函数/文件查询 | `node 开发源码/scripts/impact.mjs compDelete`、`... vehRenameTrim`、`... task_engine.js` |');
  p('| 中文别名/模糊查询 | `node 开发源码/scripts/impact.mjs 自定义标签`、`... 参数字段主表`、`... 能源指标` |');
  p('| 5 类坏味道巡检 | `node 开发源码/scripts/check-impact-graph.mjs`（`--json`、`--category <5类之一>`、`--strict` 存在 P0 时退出码非 0） |', '');

  // Stats cards
  p('## 1. 图谱规模与节点/边构成', '');
  p('- 节点总数：**' + graph.stats.nodes + '**；边总数：**' + graph.stats.edges + '**（每条边均携带精确 `file` / `line`，`lines` 记录合并后的多处行号）。');
  p('- 函数总数：**' + graph.stats.functions + '**（其中弹窗/抽屉打开函数 **' + graph.stats.modals + '** 个）；渲染路由 **' + graph.routes.length + '** 个；一级模块 **' + graph.modules.length + '** 个。', '');
  p('| 节点类型 | 数量 | 含义 |', '|---|---:|---|');
  const typeDesc = {
    module: '一级模块（TOP_MODULES）', route: '路由页面（renderers）', subtab: '页内子 Tab / 子视图',
    modal: '弹窗 / 抽屉函数（与函数同 ID 命名空间 fn:<name>）', function: '普通函数', action: 'UI 动作（data-a / btn / mini）',
    form: '表单提交（data-f）', store: '顶层数据表（db.<store>）', field: '子字段 / 嵌套字典路径',
    constant: 'DEFAULT_* 等常量', storage: 'localStorage 键', permission: '权限守卫函数（maySeePage / guardAction）',
    test: '测试用例块', file: '源码/测试文件',
  };
  for (const [k, v] of Object.entries(graph.stats.nodesByType).sort(([a], [b]) => a.localeCompare(b))) {
    p(`| \`${k}\` | ${v} | ${typeDesc[k] || ''} |`);
  }
  p('', '| 边类型 | 数量 | 含义 |', '|---|---:|---|');
  const edgeDesc = {
    contains: '包含关系（模块→侧栏路由、路由→子 Tab、文件→定义项）', renders: '渲染实现（路由/子 Tab → 渲染/面板函数）',
    'ui-action': '界面产出动作（容器函数 → 动作）', 'ui-form': '界面产出表单（容器函数 → 表单）',
    handles: '事件处理分发（动作/表单 → 下游函数）', opens: '打开弹窗/抽屉（调用方 → 弹窗函数）',
    calls: '函数间调用', navigates: '路由跳转（nav / go / changePage）', reads: '读取数据表/字段/localStorage',
    writes: '写入数据表/字段/localStorage（赋值/突变方法/Object.assign/delete）', guards: '权限守卫约束（maySeePage / guardAction）',
    'controlled-by': '子 Tab 由对应动作控制', tests: '测试锁定（测试块 → 路由/动作/表单/表/字段/函数）',
    initializes: '默认值常量初始化数据表', 'dual-track': '双轨表关联提醒',
  };
  for (const [k, v] of Object.entries(graph.stats.edgesByType).sort(([a], [b]) => a.localeCompare(b))) {
    p(`| \`${k}\` | ${v} | ${edgeDesc[k] || ''} |`);
  }
  p('');

  // 2. IA tree
  p('## 2. 一级模块 → 侧栏分组 → 菜单/隐藏页 → 子 Tab 树', '');
  for (const m of graph.modules) {
    p(`### ${m.label}（\`${m.name}\` · 默认首页 \`${m.home}\` · ${m.file}:${m.line}）`, '');
    const items = graph.routes.filter(r => m.items.includes(r.route) && r.inSidebar);
    // print groups first (workhub) then flat items
    if (m.groups && m.groups.length) {
      for (const g of m.groups) {
        p(`- **侧栏分组：${g.label}**`);
        for (const rk of g.items) emitRouteLine(L, graph, rk, '  ');
      }
      const ungrouped = items.filter(r => !m.groups.some(g => g.items.includes(r.route)));
      for (const r of ungrouped) emitRouteLine(L, graph, r.route, '- ');
    } else {
      for (const r of items) emitRouteLine(L, graph, r.route, '- ');
    }
    // hidden / sub-pages mapped into this module via moduleId (not in sidebar items)
    const hidden = graph.routes.filter(r => r.moduleId === m.name && !r.inSidebar);
    if (hidden.length) {
      p('- **隐藏/子页路由（不在左侧主菜单直接列出，按 moduleOfPage 归属本模块）**：');
      for (const r of hidden) emitRouteLine(L, graph, r.route, '  ');
    }
    p('');
  }

  // 3. Modals & drawers
  p('## 3. 弹窗与抽屉索引（open*Modal / *Modal / open*Drawer）', '');
  p('> 弹窗函数与函数共用节点 ID `fn:<函数名>`（节点 `type` 为 `modal`），下表列出函数位置、标题、内部表单与触发动作。', '');
  p('| 弹窗/抽屉函数 | 标题 | 位置 | 内部表单 (data-f) | 上游动作 (case 直达/间接) |', '|---|---|---|---|---|');
  const modals = graph.nodes.filter(n => n.type === 'modal').sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
  for (const m of modals) {
    const forms = graph.edges.filter(e => e.type === 'ui-form' && e.from === m.id).map(e => graph.nodes.find(n => n.id === e.to)?.name).filter(Boolean);
    const openActions = graph.edges.filter(e => e.type === 'opens' && e.to === m.id).map(e => e.from).filter(id => id.startsWith('action:')).map(id => id.slice(7));
    const directActions = [...new Set(openActions)].slice(0, 5);
    p(`| \`${escCell(m.name)}\` | ${escCell(m.modalTitle || m.label)} | ${m.file}:${m.line} | ${forms.slice(0, 4).map(f => '`' + f + '`').join(', ') || '-'} | ${directActions.map(a => '`' + a + '`').join(', ') || '(函数内打开)'} |`);
  }
  p('');

  // 4. Store read/write matrix
  p('## 4. 核心 `db.*` 表读写矩阵（按写入方/读取方函数去重）', '');
  p('> “写方”含函数直接写入、表单/动作分支写入；字段级读写已向上汇总到所属 `db.<store>`。完整逐行记录见 `impact-graph.json` 的 `writes` / `reads` 边，或用 `impact.mjs <表名>` 查看。', '');
  p('| 表 (`db.*`) | 中文名 | 业务域 | 写函数数 | 读函数数 | 代表写方（file:line） | 代表读方（file:line） |', '|---|---|---|---:|---:|---|---|');
  for (const s of graph.storesSummary) {
    const wStr = s.writers.slice(0, 5).map(w => `${w.name}(${w.file}:${w.line})`).join('<br>');
    const rStr = s.readers.slice(0, 5).map(r => `${r.name}(${r.file}:${r.line})`).join('<br>');
    p(`| \`db.${s.store}\` | ${escCell(s.label)} | ${escCell(s.domain)} | ${s.writerCount} | ${s.readerCount} | ${wStr || '-'} | ${rStr || '-'} |`);
  }
  p('');

  // 5. Key subfields matrix
  p('## 5. 重点子字段读写消费矩阵（细粒度追踪）', '');
  p('覆盖 `vehicleTemplates.*`、`vehicleFieldTemplates.*`、`dicts.powertrainTypes.*`（含 `energyKpis`）、`dirRule.*`（`editScope`/`reviewRoles`/`coOwners`/`viewScope*`）、`cfg.*` 等配置与高频字段：', '');
  const interestingFields = graph.nodes.filter(n => n.type === 'field' && (
    n.path.startsWith('dirRule.') || n.path.includes('energyKpis') || n.path.includes('powertrainTypes') ||
    n.path.startsWith('db.vehicleTemplates[].') || n.path.startsWith('db.cfg.')
  )).sort((a, b) => a.path.localeCompare(b.path));
  p('| 字段路径 | 写方（前 6） | 非配置业务读方 / 读方（前 8） | 查询命令 |', '|---|---|---|---|');
  const nodeById = new Map(graph.nodes.map(n => [n.id, n]));
  for (const f of interestingFields) {
    const wEdges = (inEdgesByTo.get(f.id) || []).filter(e => e.type === 'writes' && nodeById.get(e.from)?.type !== 'file');
    const rEdges = (inEdgesByTo.get(f.id) || []).filter(e => e.type === 'reads' && nodeById.get(e.from)?.type !== 'file');
    const wTxt = [...new Set(wEdges.map(e => `${e.from.split(':')[1]}(${e.file}:${e.line})`))].slice(0, 6).join('<br>');
    const rTxt = [...new Set(rEdges.map(e => `${e.from.split(':')[1]}(${e.file}:${e.line})`))].slice(0, 8).join('<br>');
    p(`| \`${escCell(f.path)}\` | ${wTxt || '（无直接字段写边/字面量写入）'} | ${rTxt || '**0（疑似零消费）**'} | \`node 开发源码/scripts/impact.mjs ${f.path.startsWith('dirRule.') ? f.path : f.path.replace(/^db\./, '')}\` |`);
  }
  p('');

  // 6. Dual-track & domain groups
  p('## 6. 双轨并行与域分组提醒表', '');
  p('### 6.1 双轨 / 半迁移架构分组（查询任一成员自动提醒兄弟项）', '');
  p('| 组 | 级别 | 成员/轨道 | 关联入口 | 风险说明 |', '|---|---|---|---|---|');
  for (const g of graph.dualTracks) {
    const members = g.members.map(m => `\`${m.ref}\`（${m.label}）`).join('<br>');
    const entries = g.resolvedEntries.map(e => e.label).join('<br>');
    p(`| **${escCell(g.title)}**<br>\`${g.id}\` | ${g.severity} | ${members} | ${escCell(entries)} | ${escCell(g.note)} |`);
  }
  p('', '### 6.2 同业务域关联兄弟表分组（非缺陷，提示联动）', '');
  p('| 分组 | 业务域 | 关联存储 / 字段 |', '|---|---|---|');
  for (const g of graph.domainGroups) {
    p(`| ${escCell(g.title)} | \`${g.domain}\` | ${g.nodes.map(id => '`' + id + '`').join('、')} |`);
  }
  p('');

  // 7. Permissions
  p('## 7. 权限守卫层（`maySeePage` / `guardAction` / 函数守卫档位）', '');
  p('- 权限档位口径：`hq`（仅总部运营 `isHQ()`）/ `owner`（总部+技术+客服 `isOwner()`）/ `regional-scope`（区域或含区域范围判定）/ `custom`（多角色组合或业务自定义范围函数）/ `NONE`（无对应守卫）。');
  p('- 注意：`isOwner()` 在本系统中 = `["hq","tech","support"].includes(whoAmI())`，**不等于**“目录负责人”或“仅总部”。', '');
  p('### 7.1 `maySeePage` 页面可见性规则（visibility.js）', '');
  p('| 条件表达式 | 档位 | 覆盖路由 | 位置 |', '|---|---|---|---|');
  for (const r of graph.permissions.maySeePage.rules) {
    p(`| \`${escCell(r.expr)}\` | \`${r.tier}\` | ${r.routes.map(x => '`' + x + '`').join('、')} | ${r.file}:${r.line} |`);
  }
  p(`| \`return true\`（默认放行） | \`all\` | 其余前台/公开路由 | visibility.js |`, '');
  p('### 7.2 `guardAction` 僵尸动作名（自动检出）', '');
  const zombies = graph.permissions.guardAction.zombies;
  p(`共检出 **${zombies.length}** 个僵尸名称（不在 \`handle()\` case、不是 \`data-f\` 表单名、也无 UI 引用）：`, '');
  p(zombies.map(z => `- \`${z}\``).join('\n') || '- 无');
  p('');
  const noneGuardWriters = graph.nodes.filter(n => (n.type === 'function' || n.type === 'modal') && n.guardTier === 'NONE').filter(n => graph.edges.some(e => e.type === 'writes' && e.from === n.id));
  p(`### 7.3 无函数层守卫（\`guardTier=NONE\`）的写函数统计`, '');
  p(`共 **${noneGuardWriters.length}** 个函数自身含 \`db.*\` 写边但函数体无 \`isHQ()/isOwner()\` 等角色前置守卫（其中部分由 \`guardAction\` 或页面权限兜底，具体口径见 \`check-impact-graph.mjs\` 的 \`perm-split\` 告警）：`, '');
  p('` ' + noneGuardWriters.slice(0, 80).map(n => `${n.name}(${n.file}:${n.line})`).join('、') + (noneGuardWriters.length > 80 ? ' ……' : '') + ' `', '');

  // 8. Tests
  p('## 8. 测试锁定层摘要', '');
  p('| 测试文件 | 用例块数 | 锁定关系数（tests 边） | 位置范围 |', '|---|---:|---:|---|');
  for (const tf of graph.testFiles) {
    const blocks = graph.nodes.filter(n => n.type === 'test' && n.file === tf);
    const tEdges = graph.edges.filter(e => e.type === 'tests' && e.file === tf);
    p(`| \`${tf}\` | ${blocks.length} | ${tEdges.length} | ${tf}:${blocks[0]?.line || 1}–${blocks[blocks.length - 1]?.endLine || 1} |`);
  }
  p('');

  // 9. Mermaid
  p('## 9. Mermaid 全站主链路架构图', '');
  p('```mermaid', 'flowchart LR');
  p('  subgraph MODS["一级模块与侧栏主入口"]');
  for (const m of graph.modules) p(`    m_${m.name}["${mmdLabel(m.label)}"]`);
  p('  end');
  p('  subgraph ROUTES["核心路由（renderers）"]');
  for (const r of graph.routes.filter(r => r.inSidebar)) p(`    r_${r.route}["${mmdLabel(r.label)} (${r.route})"]`);
  p('  end');
  p('  subgraph STORES["核心数据存储（db.*）"]');
  const coreStoreNames = ['docs', 'review', 'vehicles', 'vehicleFieldTemplates', 'vehicleTemplates', 'knowledgeTemplates', 'customTemplates', 'tagTrees', 'dirRules', 'dicts', 'kps', 'projects', 'tasks', 'customTrainTypes', 'indicators'];
  for (const st of coreStoreNames) if (graph.storesSummary.some(s => s.store === st)) p(`    s_${st}["db.${st}"]`);
  p('  end');
  for (const m of graph.modules) {
    const inMods = graph.routes.filter(r => r.inSidebar && r.moduleId === m.name).slice(0, 8);
    for (const r of inMods) p(`  m_${m.name} --> r_${r.route}`);
  }
  // Route -> store writes/reads via its renderer functions (aggregated, top links)
  const storeSet = new Set(coreStoreNames);
  let mmdEdges = 0;
  for (const r of graph.routes.filter(r => r.inSidebar)) {
    const fnIds = new Set([`fn:${r.renderer}`]);
    // expand one hop of called functions from this route renderer
    for (const e of outEdgesByFrom.get(`fn:${r.renderer}`) || []) if (e.type === 'calls' && fnIds.size < 15) fnIds.add(e.to);
    const targetStores = new Map();
    for (const fid of fnIds) {
      for (const e of outEdgesByFrom.get(fid) || []) {
        if (e.type === 'reads' || e.type === 'writes') {
          const tNode = nodeById.get(e.to);
          const st = tNode?.type === 'store' ? tNode.name : tNode?.store;
          if (st && storeSet.has(st)) {
            if (!targetStores.has(st)) targetStores.set(st, { read: false, write: false });
            const o = targetStores.get(st);
            if (e.type === 'writes') o.write = true; else o.read = true;
          }
        }
      }
    }
    for (const [st, o] of targetStores) {
      if (mmdEdges > 90) break;
      p(`  r_${r.route} -->|${o.write ? '读写' : '读取'}| s_${st}`);
      mmdEdges++;
    }
  }
  p('  s_vehicleTemplates -. 双轨 .-> s_vehicleFieldTemplates', '  s_knowledgeTemplates -. 双轨 .-> s_customTemplates', '```', '');

  // 10. Checks summary
  p('## 10. 当前自动吹哨检出摘要（5 类坏味道）', '');
  p('> 由 `scripts/check-impact-graph.mjs` 同源检查器在构建时运行生成。默认退出码 0（存量治理期巡检用）；传 `--strict` 时存在 P0 则退出码非 0。', '');
  p('| 类别 | P0 | P1 | P2 | 小计 | 检查重点 |', '|---|---:|---:|---:|---:|---|');
  const catFocus = {
    'dead-wiring': '死按钮 / 死表单 / 无效路由 / guardAction 僵尸动作名',
    'shell-config': '空壳配置（写入配置但业务运行时零消费）、僵尸子字典、版本闭环断裂、仅模拟推送',
    'dual-track': '双轨并行表、三处重叠配置入口、BASE_CATALOG/状态硬编码、旧字段水合双轨',
    'perm-split': '权限裸奔（无函数层与入口守卫的写函数）、UI 与函数档位分裂、同域配置页/动作权限分裂',
    'code-hazards': '字段错配（v.model）、硬编码答案索引（ABC[q.ans]）、渲染期改写 db.actor、用户文案英文黑话',
  };
  for (const cat of ['dead-wiring', 'shell-config', 'dual-track', 'perm-split', 'code-hazards']) {
    const list = graph.checks.filter(c => c.category === cat);
    p(`| \`${cat}\` | ${list.filter(c => c.severity === 'P0').length} | ${list.filter(c => c.severity === 'P1').length} | ${list.filter(c => c.severity === 'P2').length} | ${list.length} | ${catFocus[cat]} |`);
  }
  const total = graph.checks.length;
  const p0 = graph.checks.filter(c => c.severity === 'P0').length;
  const p1 = graph.checks.filter(c => c.severity === 'P1').length;
  const p2 = graph.checks.filter(c => c.severity === 'P2').length;
  p(`| **合计** | **${p0}** | **${p1}** | **${p2}** | **${total}** | 详见下方明细与 \`--json\` 输出 |`, '');

  p('### 10.1 P0 告警清单（共 ' + p0 + ' 条）', '');
  for (const c of graph.checks.filter(x => x.severity === 'P0')) {
    p(`- **[${c.category} / ${c.kind}]** \`${c.file}:${c.line}\` — ${c.detail}`);
  }
  p('');
  p('### 10.2 P1 告警清单（共 ' + p1 + ' 条）', '');
  for (const c of graph.checks.filter(x => x.severity === 'P1')) {
    p(`- **[${c.category} / ${c.kind}]** \`${c.file}:${c.line}\` — ${c.detail}`);
  }
  p('');
  p(`> P2 共 ${p2} 条（含 7 个僵尸守卫名与面向用户黑话等），完整列表请运行 \`node 开发源码/scripts/check-impact-graph.mjs\` 或加 \`--json\` 查看。`, '');

  return L.join('\n') + '\n';
}

function emitRouteLine(L, graph, rk, prefix) {
  const r = graph.routes.find(x => x.route === rk);
  if (!r) return;
  const subs = graph.nodes.filter(n => n.type === 'subtab' && n.route === rk && !n.hidden).sort((a, b) => a.line - b.line);
  const tier = r.permission?.tier || 'all';
  const expr = r.permission?.expr || 'true';
  L.push(`${prefix}- **${r.label}** (\`${r.route}\` → \`${r.renderer}()\`) — ${r.file}:${r.line}；可见性 \`${expr}\` (\`${tier}\`)${r.group ? `；侧栏分组「${r.group}」` : ''}`);
  for (const s of subs.slice(0, 14)) {
    L.push(`${prefix}  - 子 Tab：${s.label} (\`${s.stateKey}=${s.value}\` · ${s.file}:${s.line})`);
  }
  if (subs.length > 14) L.push(`${prefix}  - …… 其余 ${subs.length - 14} 个子视图略（见 JSON）`);
}
