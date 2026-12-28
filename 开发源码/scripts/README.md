# 影响依赖图谱工具（Item 45）

零业务代码侵入、零第三方依赖（仅 Node.js 内置模块）的静态影响面与架构体检工具集。以后改动「知识与培训」任何页面、Tab、弹窗、动作、表单、`db.*` 表/字段或权限守卫前，先跑本工具查清上下游影响面。

## 常用命令

```bash
# 1. 构建结构化图谱与总览文档（生成 开发源码/impact-graph.json 与 开发源码/IMPACT_GRAPH.md）
node 开发源码/scripts/build-impact-graph.mjs
# 或在 开发源码/ 下：npm run graph:build

# 2. 改前影响面一键查询（支持精确名、db.路径、字段短路径、中文别名、模糊匹配）
node 开发源码/scripts/impact.mjs vehicleFieldTemplates
node 开发源码/scripts/impact.mjs tagTrees
node 开发源码/scripts/impact.mjs kbConfig
node 开发源码/scripts/impact.mjs cfg.expWarn
node 开发源码/scripts/impact.mjs vehRenameTrim --json
node 开发源码/scripts/impact.mjs 参数字段主表
node 开发源码/scripts/impact.mjs --domains            # 查看业务域与双轨分组总览
node 开发源码/scripts/impact.mjs kbConfig --rebuild   # 先重建图谱再查询

# 3. 5 类坏味道自动吹哨体检
node 开发源码/scripts/check-impact-graph.mjs
node 开发源码/scripts/check-impact-graph.mjs --json
node 开发源码/scripts/check-impact-graph.mjs --category shell-config
node 开发源码/scripts/check-impact-graph.mjs --strict  # 存在 P0 时退出码为 1（Item 46 清零 P0 后可接入 CI）

# 4. 运行图谱自测（含合成微夹具正反例回归，Item 46 修完存量 bug 后依然绿灯）
node --test 开发源码/tests/impact-graph.test.mjs
```

## 产物与目录结构

- `build-impact-graph.mjs`：CLI 入口。默认输出确定性的 `impact-graph.json`（深排序键、固定数组顺序、无时间戳，重复运行字节一致）与人读的 `IMPACT_GRAPH.md`（含一级模块→侧栏→子 Tab 树、读写矩阵、双轨表、Mermaid 架构图与当前吹哨摘要）。
- `impact.mjs`：查询 CLI，默认输出 7 段「改前影响面清单」（命中节点 / Writers & Readers / 双轨与同域兄弟提醒 / 上游 UI 入口链 / 权限口径核对与标红警示 / 受影响测试锁 / 当前关联坏味道告警）。
- `check-impact-graph.mjs`：检查器 CLI。默认退出码恒为 `0`（方便巡检期写报告）；`--strict` 在筛选范围内存在 P0 时返回 `1`；`--category` 支持 5 类之一过滤；`--json` 输出机器可读汇总与明细。
- `lib/`
  - `lexer.mjs`：手写 JS 词法扫描器（支持注释、正则字面量、字符串与嵌套模板字面量 `` `${...}` ``），维护括号配对与起止行号。
  - `literals.mjs`：Token 切片、调用参数切分、静态字面量解析（不执行代码）、ASI 语句边界。
  - `dataflow.mjs`：局部别名/解构/回调参数/`for..of`/`ensure*` 返回值/对象返回形状的轻量数据流推导，区分容器引用与标量值、READ 与 WRITE。
  - `permissions.mjs`：`maySeePage`、`guardAction` 白名单/比较分支、函数前置守卫档位解析。
  - `analyzer.mjs`：提取 5 层节点要素（入口、动作表单、数据表字段/localStorage、权限、测试块锁），构建调用图与测试块索引。支持 `analyzeProject({ sources, tests })` 传入内存源码夹具。
  - `graph.mjs`：组装节点与边（所有边带精确 `file`/`line`，合并重复关系并保留 `lines` 列表）、双轨/域分组索引与僵尸守卫计算。
  - `detectors.mjs`：5 类检测器纯函数 `detectDeadWiring` / `detectShellConfig` / `detectDualTrack` / `detectPermSplit` / `detectCodeHazards` 与 `runChecks`。
  - `query.mjs`：查询引擎（精确/别名/模糊匹配、上下游与 UI 链路回溯、权限汇总、测试锁优先级聚合、告警关联）。
  - `rules.mjs`：业务域字典、中文别名与已知双轨/域分组规则（成员匹配用实时源码证据判定，不写死行号）。
  - `markdown.mjs` / `build.mjs`：Markdown 渲染与产物落盘。

## 5 类检查口径速览

1. `dead-wiring`：`data-a`/`btn`/`mini` 是否在 `handle()` 有 case；`data-f` 是否有 submit 分支；`nav/go/changePage` 等跳转是否在 `renderers`；`guardAction` 中既非 case、非表单、无 UI 引用的僵尸名。
2. `shell-config`：配置侧有写入但在非配置运行时业务函数中零读取的字段/表（排除 `ensure*` 初始化、`data.js` 默认规范化、配置页自身展示读取，故不会误伤 `dirRule.viewScope`）；无独立引用的僵尸子字典；模板版本只发不回写的闭环断裂；仅模拟推送的假联动。
3. `dual-track`：双轨存储（`vehicleTemplates` vs `vehicleFieldTemplates`、`knowledgeTemplates` vs `customTemplates`、`dicts.trainTypes/typeDef` vs `customTrainTypes` 等）、`kbConfig/vehTpl` 与 `vehAdmin` 入口重叠、`BASE_CATALOG` 硬编码统计、状态芯片硬编码、旧字段与 `blocks` 双水合。
4. `perm-split`：函数层 `guardTier=NONE` 且直接入口（`guardAction`/表单内联）也为 `NONE` 的配置与任务流转写函数（P0 裸奔）；`guardAction` / UI 按钮 `isHQ()` 与下游函数 `isOwner()`/`NONE` 不一致；`kbConfig` (`isHQ`) vs `vehAdmin` (`isOwner`) 及对应动作档位分裂。
5. `code-hazards`：`db.vehicles` 对象读取不存在的 `.model`（数据流推导 + 车系列表回调精确传播，种子主键为 `name`）、`'ABC'[x.ans]`（跳过 `qAnsLabel` 三元兜底）、渲染函数内改写 `db.actor`、面向用户漏网英文黑话（`scope=trim`/`按版型 trim`/`Owner`/`SLA`/`IAM`/`PII` 等）。

## 前向兼容设计（配合 Item 46）

- 检测器判定基于源码结构、数据流与配置证据，**不写死行号**。
- 测试分两层：
  - 对真实仓库只断言图谱结构完整、确定性、0 死按钮 / 0 死表单 / 0 无效路由、CLI 查询可用且字段齐全；
  - 对「必须能揪出某类 bug」的能力断言全部使用**内存合成微夹具（含负例对照）**，因此 Item 46 把真 bug 修完后测试依然全绿，同时保证检测器不会退化。
- Item 46 清零 P0 后，可在 CI 开启 `node 开发源码/scripts/check-impact-graph.mjs --strict`（开启前先用 `npm run graph:build` 或直接跑 `--strict` 核对当前 P0 数）。
