# 「知识与培训」影响依赖图谱（Impact Graph）总览

> **本文件由 `开发源码/scripts/build-impact-graph.mjs` 自动生成，请勿手工编辑。**
>
> 定位：改动任何页面 / Tab / 动作 / 表单 / `db.*` 表或字段 / 权限守卫前，先用本图谱与 `impact.mjs` 查询上下游影响面，并用 `check-impact-graph.mjs` 做 5 类坏味道体检。
>
> 源码内容指纹：`d5bd848d888894184e4cdb54aee80ea9`（确定性生成，不含时间戳；扫描文件 25 个业务 JS + 5 个测试文件，未执行 build、未修改任何业务代码）。

## 0. 常用命令速查

| 用途 | 命令 |
|---|---|
| 重建图谱 JSON 与本文档 | `node 开发源码/scripts/build-impact-graph.mjs`（或 `cd 开发源码 && npm run graph:build`） |
| 改前影响面一键查询 | `node 开发源码/scripts/impact.mjs <目标>`（支持 `--json` / `--rebuild` / `--domains`） |
| 按表/字段/子字段查询 | `node 开发源码/scripts/impact.mjs vehicleFieldTemplates`、`... tagTrees`、`... cfg.expWarn`、`... energyKpis` |
| 按路由/子 Tab 查询 | `node 开发源码/scripts/impact.mjs kbConfig`、`... vehAdmin`、`... kbCfgSub` |
| 按动作/写函数/文件查询 | `node 开发源码/scripts/impact.mjs compDelete`、`... vehRenameTrim`、`... task_engine.js` |
| 中文别名/模糊查询 | `node 开发源码/scripts/impact.mjs 自定义标签`、`... 参数字段主表`、`... 能源指标` |
| 5 类坏味道巡检 | `node 开发源码/scripts/check-impact-graph.mjs`（`--json`、`--category <5类之一>`、`--strict` 存在 P0 时退出码非 0） |

## 1. 图谱规模与节点/边构成

- 节点总数：**4493**；边总数：**23485**（每条边均携带精确 `file` / `line`，`lines` 记录合并后的多处行号）。
- 函数总数：**1581**（其中弹窗/抽屉打开函数 **147** 个）；渲染路由 **45** 个；一级模块 **3** 个。

| 节点类型 | 数量 | 含义 |
|---|---:|---|
| `action` | 875 | UI 动作（data-a / btn / mini） |
| `constant` | 13 | DEFAULT_* 等常量 |
| `field` | 1374 | 子字段 / 嵌套字典路径 |
| `file` | 30 | 源码/测试文件 |
| `form` | 142 | 表单提交（data-f） |
| `function` | 1434 | 普通函数 |
| `modal` | 147 | 弹窗 / 抽屉函数（与函数同 ID 命名空间 fn:<name>） |
| `module` | 3 | 一级模块（TOP_MODULES） |
| `permission` | 2 | 权限守卫函数（maySeePage / guardAction） |
| `route` | 45 | 路由页面（renderers） |
| `storage` | 19 | localStorage 键 |
| `store` | 84 | 顶层数据表（db.<store>） |
| `subtab` | 103 | 页内子 Tab / 子视图 |
| `test` | 222 | 测试用例块 |

| 边类型 | 数量 | 含义 |
|---|---:|---|
| `calls` | 7220 | 函数间调用 |
| `contains` | 1929 | 包含关系（模块→侧栏路由、路由→子 Tab、文件→定义项） |
| `controlled-by` | 102 | 子 Tab 由对应动作控制 |
| `dual-track` | 11 | 双轨表关联提醒 |
| `guards` | 376 | 权限守卫约束（maySeePage / guardAction） |
| `handles` | 1129 | 事件处理分发（动作/表单 → 下游函数） |
| `initializes` | 2 | 默认值常量初始化数据表 |
| `navigates` | 101 | 路由跳转（nav / go / changePage） |
| `opens` | 271 | 打开弹窗/抽屉（调用方 → 弹窗函数） |
| `reads` | 5276 | 读取数据表/字段/localStorage |
| `renders` | 353 | 渲染实现（路由/子 Tab → 渲染/面板函数） |
| `tests` | 3794 | 测试锁定（测试块 → 路由/动作/表单/表/字段/函数） |
| `ui-action` | 1226 | 界面产出动作（容器函数 → 动作） |
| `ui-form` | 144 | 界面产出表单（容器函数 → 表单） |
| `writes` | 1551 | 写入数据表/字段/localStorage（赋值/突变方法/Object.assign/delete） |

## 2. 一级模块 → 侧栏分组 → 菜单/隐藏页 → 子 Tab 树

### 工作台（`workhub` · 默认首页 `home` · data.js:4295）

- **侧栏分组：查与比**
  - **工作台** (`home` → `home()`) — shell.js:433；可见性 `true` (`all`)；侧栏分组「查与比」
    - 子 Tab：示例指标维护 (`roiTab=slots` · roi_plan.js:324)
    - 子 Tab：按门店对照 (`roiTab=store` · roi_plan.js:324)
    - 子 Tab：按专题对照 (`roiTab=topic` · roi_plan.js:324)
    - 子 Tab：未巩固 (`misTab=open` · training.js:403)
    - 子 Tab：已巩固历史 (`misTab=fixed` · training.js:404)
    - 子 Tab：按省份汇总 (`docReadView=province` · stats_views.js:780)
    - 子 Tab：已读人员明细 (`docReadView=read` · stats_views.js:780)
    - 子 Tab：按门店汇总 (`docReadView=store` · stats_views.js:780)
    - 子 Tab：未读人员名单 (`docReadView=unread` · stats_views.js:780)
    - 子 Tab：教室与工位 (`resKind=classroom` · roi_plan.js:918)
    - 子 Tab：试驾培训车 (`resKind=vehicle` · roi_plan.js:918)
    - 子 Tab：全部 (`pubTab=all` · train_pages.js:1183)
    - 子 Tab：首页推荐位 (`pubTab=feat` · train_pages.js:1183)
    - 子 Tab：已上架 (`pubTab=on` · train_pages.js:1183)
    - …… 其余 10 个子视图略（见 JSON）
  - **AI 搜问** (`ai` → `chat()`) — read.js:587；可见性 `true` (`all`)；侧栏分组「查与比」
  - **知识中心** (`lib` → `library()`) — read.js:407；可见性 `true` (`all`)；侧栏分组「查与比」
  - **车型库** (`models` → `catalog()`) — operations.js:3874；可见性 `true` (`all`)；侧栏分组「查与比」
    - 子 Tab：竞品对标 (`vehTab=comp` · operations.js:3717)
    - 子 Tab：选装试驾 (`vehTab=delivery` · operations.js:3717)
    - 子 Tab：知识/KP (`vehTab=kb` · operations.js:3717)
    - 子 Tab：卖点话术 (`vehTab=sell` · operations.js:3717)
    - 子 Tab：维保备件 (`vehTab=service` · operations.js:3717)
    - 子 Tab：版型参数 (`vehTab=spec` · operations.js:3717)
  - **车型对比** (`compare` → `compare()`) — operations.js:4496；可见性 `true` (`all`)；侧栏分组「查与比」
    - 子 Tab：内部视角 <button type="button" cla… (`cmpViewMode=internal` · operations.js:4672)
    - 子 Tab：可对客视角 (`cmpViewMode=public` · operations.js:4673)
- **侧栏分组：学与练**
  - **情景演练** (`coach` → `coachingPage()`) — coach.js:59；可见性 `true` (`all`)；侧栏分组「学与练」
  - **我的必签** (`mySignoff` → `mySignoffPage()`) — signoff_governance.js:305；可见性 `true` (`all`)；侧栏分组「学与练」
  - **我的学习** (`learn` → `learning()`) — training.js:414；可见性 `true` (`all`)；侧栏分组「学与练」
    - 子 Tab：进行中 (`learnProjFilter=active` · training.js:563)
    - 子 Tab：全部 (`learnProjFilter=all` · training.js:563)
    - 子 Tab：已结业/截止 (`learnProjFilter=done` · training.js:563)
    - 子 Tab：审批/候补 (`learnProjFilter=pending` · training.js:563)
    - 子 Tab：全部 (`learnCourseFilter=all` · training.js:624)
    - 子 Tab：已通过 (`learnCourseFilter=passed` · training.js:624)
    - 子 Tab：待学 (`learnCourseFilter=pending` · training.js:624)
- **侧栏分组：待办**
  - **任务中心** (`tasks` → `taskCenterPage()`) — task_center.js:156；可见性 `true` (`all`)；侧栏分组「待办」
    - 子 Tab：待我处理 (`taskTab=mine` · task_center.js:169)
    - 子 Tab：我发起与关注 (`taskTab=follow` · task_center.js:170)
    - 子 Tab：已闭环 (`taskTab=done` · task_center.js:171)
- **隐藏/子页路由（不在左侧主菜单直接列出，按 moduleOfPage 归属本模块）**：
  - **模拟交付实操** (`check` → `checklist()`) — operations.js:4700；可见性 `true` (`all`)；侧栏分组「查与比」
  - **场景训练** (`course` → `coursePage()`) — training.js:646；可见性 `true` (`all`)；侧栏分组「学与练」
  - **知识详情** (`detail` → `article()`) — read.js:554；可见性 `true` (`all`)；侧栏分组「查与比」
  - **我的收藏** (`fav` → `library()`) — read.js:407；可见性 `true` (`all`)；侧栏分组「查与比」
  - **演示指南** (`guide` → `guide()`) — shell.js:456；可见性 `true` (`all`)；侧栏分组「查与比」
  - **消息中心** (`inbox` → `inbox()`) — shell.js:453；可见性 `true` (`all`)；侧栏分组「查与比」
  - **方案说明** (`plan` → `planPage()`) — shell.js:454；可见性 `isHQ()` (`hq`)；侧栏分组「查与比」
  - **最近浏览** (`recent` → `library()`) — read.js:407；可见性 `true` (`all`)；侧栏分组「查与比」
  - **搜索结果** (`search` → `library()`) — read.js:407；可见性 `true` (`all`)；侧栏分组「查与比」
  - **服务排查** (`trouble` → `trouble()`) — tools.js:2；可见性 `true` (`all`)；侧栏分组「查与比」
  - **业务专区** (`zone` → `library()`) — read.js:407；可见性 `true` (`all`)；侧栏分组「查与比」

### 知识管理（`gov` · 默认首页 `manage` · data.js:4295）

- - **可见范围** (`access` → `accessPage()`) — visibility.js:543；可见性 `isOwner()||isManager()||isRegional()` (`custom`)
-   - 子 Tab：岗位 × 地区透视矩阵 (`sub=matrix` · visibility.js:545)
-   - 子 Tab：资料与对外发布 (`sub=scope` · visibility.js:545)
- - **目录与标签** (`catalogCfg` → `catalogCfgPage()`) — train_pages.js:543；可见性 `isHQ()` (`hq`)
-   - 子 Tab：目录管理 (`dirTab=dirs` · train_pages.js:935)
-   - 子 Tab：自定义标签 (`dirTab=tags` · train_pages.js:936)
-   - 子 Tab：岗位权限反查 (`dirTab=pos` · train_pages.js:937)
- - **检索与配置** (`kbConfig` → `kbConfigPage()`) — train_pages.js:2036；可见性 `isHQ()` (`hq`)
-   - 子 Tab：知识模板配置 (`kbCfgSub=knowTpl` · train_pages.js:2039)
-   - 子 Tab：AI 语料与检索评测 (`kbCfgSub=searchCfg` · train_pages.js:2040)
- - **知识库管理** (`manage` → `desk()`) — manage.js:78；可见性 `isOwner()` (`owner`)
-   - 子 Tab：低覆盖 (`readFilter=low` · manage.js:127)
-   - 子 Tab：零浏览沉睡文档 (`readFilter=zero` · manage.js:127)
-   - 子 Tab：card (`layout=card` · manage.js:128)
-   - 子 Tab：table (`layout=table` · manage.js:128)
- - **审核发布** (`review` → `desk()`) — manage.js:78；可见性 `isOwner()` (`owner`)
- - **必签管理** (`signoff` → `signoffPage()`) — signoff_governance.js:346；可见性 `isOwner()||isManager()||isRegional()` (`custom`)
- - **反馈与工单** (`ticket` → `tickets()`) — signoff_governance.js:498；可见性 `isHQ()||isManager()||isRegional()||isExpert()` (`custom`)
- - **车型与竞品** (`vehAdmin` → `vehAdminPage()`) — operations.js:3971；可见性 `isOwner()` (`owner`)
-   - 子 Tab：自家车型档案 (`vehAdminTab=own` · operations.js:3980)
-   - 子 Tab：竞品对标 (`vehAdminTab=comp` · operations.js:3981)
- **隐藏/子页路由（不在左侧主菜单直接列出，按 moduleOfPage 归属本模块）**：
  - **AI 导入竞品** (`cmpAiImport` → `cmpAiImportPage()`) — operations.js:6332；可见性 `isOwner()` (`owner`)
  - **编辑竞品对标** (`cmpEdit` → `cmpEditPage()`) — operations.js:6304；可见性 `isOwner()` (`owner`)
  - **全局设置** (`config` → `configPage()`) — train_pages.js:2136；可见性 `isHQ()` (`hq`)
    - 子 Tab：自动化任务流转规则 (`cfgSub=taskRules` · shell.js:168)
    - 子 Tab：系统状态与角色权限 (`cfgSub=data` · shell.js:169)
  - **编辑知识** (`edit` → `editor()`) — manage.js:1498；可见性 `isOwner()` (`owner`)
    - 子 Tab：文档属性 <button type="button" cla… (`edRightTab=props` · manage.js:1717)
    - 子 Tab：审核意见 (`edRightTab=comments` · manage.js:1718)
  - **知识运营通晒** (`kbOps` → `kbOpsPage()`) — kp_projects.js:2023；可见性 `isHQ()||isManager()||isRegional()||isExpert()` (`custom`)
  - **参数字段管理** (`vehTplMgr` → `vehTplMgrPage()`) — operations.js:7497；可见性 `isOwner()` (`owner`)
    - 子 Tab：能源与车身字典 (`vehTplMgrTab=dicts` · operations.js:7502)
    - 子 Tab：参数字段主表 (`vehTplMgrTab=fields` · operations.js:7502)

### 培训管理（`train` · 默认首页 `trainHome` · data.js:4295）

- - **知识点与备料** (`kp` → `kpPage()`) — kp_projects.js:25；可见性 `isOwner()||isManager()||isRegional()` (`custom`)
-   - 子 Tab：全部 (`kpTreeFilter=all` · kp_projects.js:56)
-   - 子 Tab：仅看待补 (`kpTreeFilter=gap` · kp_projects.js:57)
-   - 子 Tab：全部业务线 (`kpBizFilter=all` · kp_projects.js:60)
-   - 子 Tab：全部 (`kpDocType=all` · kp_projects.js:117)
-   - 子 Tab：微知识 QA (`kpDocType=qa` · kp_projects.js:118)
-   - 子 Tab：标准知识 (`kpDocType=std` · kp_projects.js:119)
-   - 子 Tab：全部 (`kpQStatus=all` · kp_projects.js:178)
-   - 子 Tab：待确认 (`kpQStatus=pending` · kp_projects.js:179)
-   - 子 Tab：已入库 (`kpQStatus=confirmed` · kp_projects.js:180)
-   - 子 Tab：去关联知识 (`kpDocType=docs` · kp_projects.js:205)
-   - 子 Tab：知识点备料库 (`kpView=kb` · kp_projects.js:305)
-   - 子 Tab：课程与演练上架队列 (`kpView=publish` · kp_projects.js:306)
- - **学习项目** (`projects` → `projectsPage()`) — kp_projects.js:1412；可见性 `isOwner()||isManager()||isRegional()` (`custom`)
-   - 子 Tab：认证内训师 (`resTab=lecturers` · roi_plan.js:558)
-   - 子 Tab：门店负荷 (`resTab=load` · roi_plan.js:558)
-   - 子 Tab：排期与预算 (`resTab=plan` · roi_plan.js:558)
-   - 子 Tab：教室与试驾车 (`resTab=resources` · roi_plan.js:558)
- - **学情与效果** (`stats` → `statsPage()`) — kp_projects.js:2037；可见性 `isHQ()||isManager()||isRegional()||isExpert()` (`custom`)
-   - 子 Tab：全部活跃知识点 (`statKpFilter=active` · kp_projects.js:2069)
-   - 子 Tab：最薄弱 Top (`statKpFilter=weak` · kp_projects.js:2070)
-   - 子 Tab：训战 ROI 对照 (`statSub=roi` · kp_projects.js:2100)
-   - 子 Tab：对比全国均值 (`radarBase=national` · kp_projects.js:2228)
-   - 子 Tab：全部 (`statCorpusQuad=all` · kp_projects.js:2231)
-   - 子 Tab：标杆示范 (`statCorpusQuad=benchmark` · kp_projects.js:2231)
-   - 子 Tab：待复核误判 (`statCorpusQuad=reviewing` · kp_projects.js:2231)
-   - 子 Tab：按掌握度 (`statPplRank=mastery` · kp_projects.js:2231)
-   - 子 Tab：按实战能力分 (`statPplRank=practice` · kp_projects.js:2231)
-   - 子 Tab：按知识点 (`statSub=kp` · kp_projects.js:2258)
- - **门店辅导** (`storeCoach` → `storeCoachPage()`) — training.js:933；可见性 `isOwner()||isManager()||isRegional()` (`custom`)
-   - 子 Tab：入店辅导档案 (`scMain=coach` · training.js:944)
-   - 子 Tab：日常带教与晨会 (`scMain=daily` · training.js:945)
-   - 子 Tab：卡片 (`caseView=card` · training.js:1033)
-   - 子 Tab：表格 (`caseView=table` · training.js:1033)
-   - 子 Tab：30 天入店辅导 (`scTab=cases` · training.js:1056)
-   - 子 Tab：巡店随手记 (`scTab=logs` · training.js:1056)
- - **培训配置** (`trainConfig` → `trainConfigPage()`) — train_pages.js:2050；可见性 `isHQ()` (`hq`)
- - **培训总览** (`trainHome` → `trainHomePage()`) — train_pages.js:945；可见性 `isOwner()||isManager()||isRegional()` (`custom`)
-   - 子 Tab：总览与待办 (`thMain=home` · train_pages.js:974)
-   - 子 Tab：课题池 (`thMain=topics` · train_pages.js:975)
- **隐藏/子页路由（不在左侧主菜单直接列出，按 moduleOfPage 归属本模块）**：
  - **智能出题工作台** (`kpAiGen` → `kpAiGenPage()`) — train_ai.js:572；可见性 `isOwner()` (`owner`)
  - **新建学习项目** (`projectForm` → `projectFormPage()`) — train_pages.js:1663；可见性 `isHQ()` (`hq`)
  - **上架发布** (`publish` → `publishPage()`) — train_pages.js:1186；可见性 `isOwner()` (`owner`)
  - **课题池** (`topics` → `topicsPage()`) — train_pages.js:1049；可见性 `isOwner()||isManager()||isRegional()` (`custom`)
  - **门店日常带教** (`training` → `training()`) — training.js:1263；可见性 `isOwner()||isManager()||isRegional()` (`custom`)

## 3. 弹窗与抽屉索引（open*Modal / *Modal / open*Drawer）

> 弹窗函数与函数共用节点 ID `fn:<函数名>`（节点 `type` 为 `modal`），下表列出函数位置、标题、内部表单与触发动作。

| 弹窗/抽屉函数 | 标题 | 位置 | 内部表单 (data-f) | 上游动作 (case 直达/间接) |
|---|---|---|---|---|
| `recordCoach` | 历史演练 | coach.js:136 | `coachReply` | `recordCoach` |
| `openCorpusIngestModal` | CorpusIngest | corpus_diag.js:1826 | `saveCorpusSignalIngest` | `openCorpusIngestModal` |
| `copyText` | 长按或选中文本复制 | events.js:1 | - | `compCopyScript`, `copy`, `tsCopyScript`, `tsCopyTrace` |
| `customer` | 对客展示 | events.js:5 | - | `customer`, `showCompare` |
| `globalSearch` | ⌘K 全局速搜（支持双模检索与过期拦截） | events.js:8 | - | `find` |
| `archive` | 确认归档 | events.js:27 | - | `archive` |
| `handle` | 图卡大图预览 · | events.js:43 | `editProjTpl`, `saveCoachSummary`, `saveVehicleBase`, `tsEdAddOptionSubmit` | (函数内打开) |
| `openIngest` | Ingest | ingest.js:25 | - | `newModalDemoCsv`, `replaceImportedFile` |
| `renderLinkerModal` | renderLinker | kp_projects.js:459 | - | `lkPage` |
| `newKpModal` | 新增知识点 | kp_projects.js:568 | `addKp` | `newKpModal` |
| `editKpModal` | 编辑知识点 · | kp_projects.js:587 | `saveEditKp` | `editKpModal`, `editKpSubModal` |
| `newDiagQModal` | newDiagQ | kp_projects.js:653 | `addDiagQ` | `editDiagQ`, `newDiagQModal` |
| `manageClassesModal` | 管理班次 · | kp_projects.js:962 | `classAdd`, `classRowSave` | `manageClassesModal` |
| `renderBatchAssignModal` | renderBatchAssign | kp_projects.js:1252 | `batchAssignSubmit` | (函数内打开) |
| `newRemModal` | 指派补训任务（人 × 知识点） | kp_projects.js:1552 | `addRem` | `newRemForPerson`, `newRemModal` |
| `openVerifyRemModal` | 线下带教验收核销 · | kp_projects.js:1575 | `confirmVerifyRem` | `openVerifyRemModal` |
| `closeProjModal` | 项目结项与调优 · | kp_projects.js:1603 | `closeProject` | `closeProjModal` |
| `viewProjectDetail` | 学习项目详情 · | kp_projects.js:1610 | - | `viewProjDetail` |
| `openDiagModal` | Diag | kp_projects.js:1644 | `submitDiag` | `fixMistake`, `openDiag`, `openDocQuiz`, `openSignQuiz`, `startDiagForPerson` |
| `openMistakesModal` | 错题本单题自测巩固 | kp_projects.js:1691 | - | `ackStaleMistake`, `openMistakes`, `pickMistakeOpt`, `revealMistakeOne`, `submitMistakeRetry` |
| `openPersonModal` | Person | kp_projects.js:1929 | - | `openPerson`, `personRadarBase` |
| `delKpModal` | delKp | kp_projects.js:2305 | - | `delKpModal`, `kpDelModal`, `promptDeleteKp` |
| `openDelKpModal` | DelKp | kp_projects.js:2324 | - | (函数内打开) |
| `bulkMoveModal` | 批量迁移归属目录（ | manage.js:148 | `bulkMove` | `bulkMoveModal` |
| `openTemplateGalleryModal` | 套用知识模板 | manage.js:199 | - | `openTemplateGallery` |
| `saveAsDirTemplate` | 设为本目录模板 | manage.js:238 | `saveDirCustomTpl` | `saveAsDirTemplate` |
| `openSlimImportModal` | SlimImport | manage.js:268 | - | `openImportModal` |
| `renderNewKnowledgeModal` | 导入文件 / 飞书（仅预览） | manage.js:296 | - | `newModalMode`, `newModalRemoveAtt`, `pickNewAuthority`, `pickNewTpl` |
| `edit` | 已归档知识不可直接编辑 | manage.js:582 | - | `createWithTpl`, `edit`, `editScopeAcl`, `newQa`, `restore` |
| `renderUnifiedPreviewModal` | 预览 · | manage.js:940 | - | `probeAddSimQ`, `pvProofIdx`, `pvTab`, `pvViewport` |
| `renderSwitchTypeModal` | renderSwitchType | manage.js:1075 | - | (函数内打开) |
| `openApplyTypeSkeletonModal` | 套用知识类型骨架（覆盖整个编辑框） | manage.js:1170 | - | `openApplyTypeSkeletonModal` |
| `exemptPiiModal` | 说明为示例数据并放行 | manage.js:1355 | `exemptPii` | `exemptPiiPrompt` |
| `openRevDiffDrawer` | 左右对照改动比对 · v | manage.js:1473 | - | `openRevDiffDrawer` |
| `openRevImpactDrawer` | 下游影响范围 · 共 | manage.js:1479 | - | `openRevImpactDrawer` |
| `newFolderModal` | 新增二级知识目录 | manage.js:1838 | `addFolder` | `newFolderInParent`, `newFolderModal` |
| `preflight` | preflight | manage.js:2178 | - | `pfAcceptCars`, `pfNarrowInternal`, `preflight`, `tsEdFixCoverage` |
| `audit` | 审核发布 · KB- | manage.js:2424 | - | `advanceApprovalStep`, `audit`, `saveAuditComment`, `switchReviewerIdentity` |
| `decide` | 发布成功 · 后续任务 | manage.js:2488 | - | `publish`, `reject` |
| `versions` | 版本记录 · KB- | manage.js:2560 | - | `versions` |
| `feedback` | 提交反馈 / 搜问盲区 / 合规举报 | manage.js:2571 | `feedback` | `dislike`, `fb`, `gap`, `serviceTicket`, `trainFeedback` |
| `openVehDiffModal` | VehDiff | operations.js:799 | - | `vehOpenDiff` |
| `openVehPublishModal` | VehPublish | operations.js:814 | `submitVehPublish` | `vehOpenPublish` |
| `openVehAuditModal` | VehAudit | operations.js:947 | - | `vehOpenAudit` |
| `openVehicleWizardModal` | 从商品中台引入车型 | operations.js:1081 | `saveNewVehicle` | `newVehicleWizard`, `vehWizardPreset` |
| `openVehOfflineModal` | VehOffline | operations.js:1193 | `saveVehOffline` | `vehOfflineModal` |
| `openVehCommoditySyncModal` | VehCommoditySync | operations.js:1281 | `confirmVehCommoditySync` | `vehSyncCommodity` |
| `openVehBaseModal` | VehBase | operations.js:1414 | `saveVehicleBase` | `vehEditBase` |
| `openVehDelModal` | VehDel | operations.js:1532 | - | `vehDelModal` |
| `setVehicleStatus` | setVehicleStatus | operations.js:1657 | - | `setVehStatus` |
| `openVehAiUploadModal` | VehAiUpload | operations.js:1861 | `parseVehConfigSheet` | `vehAiUpload` |
| `openVehInheritModal` | VehInherit | operations.js:2063 | `applyVehInherit` | `vehInheritOpen` |
| `openRowScopeSeriesModal` | RowScopeSeries | operations.js:2726 | `confirmRowScopeToSeries` | (函数内打开) |
| `openAddTrimModal` | AddTrim | operations.js:2862 | `addVehTrim` | `vehAddTrim` |
| `delVehTrim` | delVehTrim | operations.js:2936 | - | `confirmDelVehTrim`, `vehDelTrim` |
| `openAddCustomSpecRowModal` | AddCustomSpecRow | operations.js:2964 | `addCustomSpecRow` | `vehAddCustomRow` |
| `openExcelPasteModal` | ExcelPaste | operations.js:2993 | `applyExcelPaste` | `vehExcelPaste` |
| `openVehFixedDrawer` | VehFixed | operations.js:3032 | - | `vehFixedDrawer` |
| `promptDeleteVehItem` | promptDeleteVehItem | operations.js:3140 | - | `vehFixedDrawerDel`, `vehItemDel`, `vehItemDelPrompt` |
| `openVehTextEditModal` | VehTextEdit | operations.js:3187 | `saveVehTextField` | `vehTextEdit` |
| `openVehTrimRenameModal` | VehTrimRename | operations.js:3276 | `saveVehTrimRename` | `vehRenameTrim`, `vehRenameTrimModal`, `vehRenameTrimOpen` |
| `openVehCalloutDrawer` | VehCallout | operations.js:3357 | - | `vehOpenCallout` |
| `openVehTimelineDrawer` | VehTimeline | operations.js:3362 | - | `vehOpenTimeline` |
| `openVehSourceDrawer` | VehSource | operations.js:3367 | - | `vehPreviewSrc` |
| `openVehQuickRedlineModal` | VehQuickRedline | operations.js:3376 | - | `vehQuickRedline` |
| `openVehTplSettingModal` | VehTplSetting | operations.js:3424 | - | `vehTplSetting`, `vehTplSettingTab` |
| `blockForm` | blockForm | operations.js:4720 | `block` | `handoff`, `resolveTask` |
| `openCompAddWizardModal` | 添加竞品 | operations.js:5326 | - | `compNew` |
| `openCompAiImportModal` | CompAiImport | operations.js:5556 | - | `compAiImport` |
| `delCompTrimPrompt` | 确认删除竞品版型 | operations.js:5836 | - | `compTrimDel` |
| `openCompEditModal` | CompEdit | operations.js:5886 | - | `compEdit` |
| `promptDeleteCompetitor` | promptDeleteCompetitor | operations.js:6697 | - | `compDelete` |
| `openVehAnchorModal` | VehAnchor | operations.js:7095 | - | `vehAnchorModal` |
| `openL1OverrideModal` | L1Override | operations.js:7115 | - | `vehL1OverrideModal` |
| `openL2FieldModal` | L2Field | operations.js:7212 | - | `vehL2EditModal` |
| `openAddL3FieldModal` | AddL3Field | operations.js:7247 | - | `vehAddL3FieldModal` |
| `openL3RowEditModal` | L3RowEdit | operations.js:7345 | `saveL3RowEdit` | `vehL3EditRow`, `vehL3RowEdit` |
| `openL3RowDeleteModal` | L3RowDelete | operations.js:7393 | - | `vehL3DelRow`, `vehL3RowDel` |
| `openFieldTplMgrModal` | FieldTplMgr | operations.js:7415 | - | `vehFieldTplMgr` |
| `cityNoteModal` | 添加城市贴士 | read.js:516 | `addCityNote` | `addCityNote` |
| `jsonView` | 结构化知识 · KB- | read.js:893 | - | `json` |
| `openFlowchartDesigner` | 可视化流程图编辑 | rich.js:545 | - | (函数内打开) |
| `richAction` | 身份预览 · 当前草稿 | rich.js:1000 | - | (函数内打开) |
| `promptDeleteRoiSlot` | promptDeleteRoiSlot | roi_plan.js:1018 | - | `roiDelSlot` |
| `promptDeleteLecturer` | promptDeleteLecturer | roi_plan.js:1261 | - | `lecDelete` |
| `promptDeleteResource` | promptDeleteResource | roi_plan.js:1299 | - | `resDelete` |
| `promptDeleteSchedule` | promptDeleteSchedule | roi_plan.js:1333 | - | `planDelSchedule` |
| `openSignQuizPrompt` | 签收完成 · 随堂小测巩固 | signoff_governance.js:54 | - | (函数内打开) |
| `openSignRead` | SignRead | signoff_governance.js:69 | `submitTaskSignoff` | `notice`, `openSignRead` |
| `openSignCreateModal` | SignCreate | signoff_governance.js:150 | - | `openSignCreate` |
| `openAssignTicketModal` | 指派工单负责人 · # | signoff_governance.js:435 | `assignTicketSave` | `assignTicketModal` |
| `feishuDigestModal` | 飞书待办反馈摘要预览（演示模拟） | signoff_governance.js:470 | `saveKbGovCfg` | `feishuDigest` |
| `newTopicModal` | 提报新培训课题 | signoff_governance.js:541 | `addTopic` | `newTopicModal` |
| `openDocReadDrawer` | DocRead | stats_views.js:814 | - | `openDocReadDrawer` |
| `renderReadHistoryModal` | renderReadHistory | stats_views.js:958 | - | `clearReadHistQ`, `readHistPg` |
| `openReadHistoryModal` | ReadHistory | stats_views.js:982 | - | `openReadHistoryModal` |
| `openTaskNewModal` | 新建任务 | task_center.js:282 | `taskNew` | `taskNewModal` |
| `openTaskCompleteModal` | 完成任务 · | task_center.js:316 | `taskComplete` | `taskCompleteModal` |
| `openTaskAssignModal` | 指派任务 · | task_center.js:328 | `taskAssign` | `taskAssignModal` |
| `openTaskDismissModal` | 忽略任务 · | task_center.js:342 | `taskDismiss` | `taskDismissModal` |
| `newPrimaryFolderModal` | 新增一级目录 | train_pages.js:151 | `addPrimaryFolder` | `newPrimaryFolderModal` |
| `openDirImpactModal` | 目录变更影响面预览 · | train_pages.js:179 | - | `dirImpactModal` |
| `openDelFolderModal` | 删除目录影响面确认 · | train_pages.js:196 | `confirmDelFolder` | `delCustomFolder` |
| `renderPosScopePickerModal` | renderPosScopePicker | train_pages.js:271 | - | `ppChannel`, `ppClearAll`, `ppClearQ`, `ppRemoveChip`, `ppSelectAll` |
| `newTagNodeModal` | newTagNode | train_pages.js:407 | `addTagNode` | `newTagChild`, `newTagRoot` |
| `deleteTagNode` | 删除标签确认 · | train_pages.js:476 | - | `delTagNode` |
| `viewOrgPosDirsModal` | viewOrgPosDirs | train_pages.js:529 | - | `viewOrgPosDirs` |
| `trainRulesModal` | 三层边界与规则 · 口径说明 | train_pages.js:1030 | - | `trainRulesModal` |
| `viewTopicModal` | viewTopic | train_pages.js:1054 | - | `viewTopic` |
| `assignTopicKpModal` | assignTopicKp | train_pages.js:1060 | `saveTopicKp` | `assignTopicKpModal`, `topicAdopt`, `topicToQa` |
| `openPushScopeModal` | 配置推送可见范围 · | train_pages.js:1133 | `savePushScope` | `openPushScope` |
| `openSaveProjTplModal` | 将当前项目配置存为可复用模板 | train_pages.js:1497 | `saveProjTpl` | `saveProjTplModal` |
| `newTypeModal` | newType | train_pages.js:2157 | `addTrainType` | `editTrainType`, `newTypeModal` |
| `delTrainType` | 删除培训类型确认 · | train_pages.js:2187 | - | `delTrainType` |
| `openNodeKindModal` | NodeKind | train_pages.js:2217 | `saveNodeKind` | `editNodeKindModal`, `newNodeKindModal` |
| `delNodeKind` | 删除节点种类确认 · | train_pages.js:2244 | - | `delNodeKind` |
| `openRelMethodModal` | RelMethod | train_pages.js:2271 | `saveRelMethod` | `editRelMethodModal`, `newRelMethodModal` |
| `delRelMethod` | 删除对照方式确认 · | train_pages.js:2296 | - | `delRelMethod` |
| `newIndicatorModal` | 新增业务评估指标 | train_pages.js:2340 | `addIndicator` | `newIndicatorModal` |
| `openLearnerProjDetailModal` | 学习项目详情 · | training.js:186 | - | `openLearnerProjDetail` |
| `editPersonWeakModal` | editPersonWeak | training.js:1209 | `savePersonWeakNote` | `delPersonWeakNote`, `editPersonWeakModal` |
| `viewCoachLog` | 入店辅导观察详情 · | training.js:1268 | - | `viewCoachLog` |
| `addCoachLogModal` | addCoachLog | training.js:1276 | `addCoachLog` | `addCoachLogModal`, `coachForPerson`, `editCoachLog` |
| `newCoachCaseModal` | 新建门店 30 天入店辅导档案 | training.js:1334 | `saveNewCoachCase` | `newCoachCaseModal` |
| `addPdcaModal` | addPdca | training.js:1373 | `saveAddPdca` | `addPdcaModal`, `checkToPdca`, `editPdcaModal` |
| `dispatchPdcaModal` | 一键派发补训任务 · | training.js:1398 | `confirmDispatchPdca` | `dispatchPdca` |
| `addWeekReviewModal` | 记录周复盘与更新过程指标 · | training.js:1428 | `saveWeekReview` | `addWeekReviewModal` |
| `coachSummaryModal` | 入店辅导复盘与结项 · | training.js:1453 | `saveCoachSummary` | `coachSummaryModal` |
| `roster` | 学习明细 · | training.js:1473 | - | `roster` |
| `buildCourse` | buildCourse | training.js:1482 | `makeCourse` | `buildCourse`, `renewCourse` |
| `huddle` | ☀️ 门店 10 分钟晨会 · 投屏带教模式（不记个人成绩） | training.js:1598 | - | `huddleVote`, `showSlide` |
| `openDictAddModal` | 新增车身形态字典 | vehicle_tpl.js:127 | `dictAdd` | `dictAddModal` |
| `openTaskRuleEditModal` | 编辑任务规则 · | vehicle_tpl.js:288 | `taskRuleSave` | `taskRuleEditModal` |
| `openKnowTplModal` | 背景与适用范围 | vehicle_tpl.js:365 | `knowTplSave` | `knowTplEditModal`, `knowTplNewModal` |
| `openSearchRuleModal` | SearchRule | vehicle_tpl.js:600 | `searchRuleSave` | `searchRuleEditModal`, `searchRuleNewModal` |
| `roleDialog` | 切换演示身份 | visibility.js:495 | - | `roleDialog` |
| `recallModal` | 🚨 紧急熔断下架 · KB- | visibility.js:523 | `recallDoc` | `recall` |
| `publicEdit` | 制作对外卡片 | visibility.js:607 | `card` | `publicEdit` |
| `cardCheck` | cardCheck | visibility.js:621 | - | `publicAudit`, `withdraw` |
| `grantCourse` | 调整学员与讲义范围 | visibility.js:833 | `grant` | `grant` |
| `openCancelEnrollModal` | 申请取消参训 · | workflow.js:279 | `submitCancelEnroll` | `reqCancelEnroll` |
| `openProjectExamModal` | 项目在线考核 · | workflow.js:319 | `submitProjExam` | `openProjExam` |
| `enrollmentForm` | enrollmentForm | workflow.js:464 | `enrollment` | `assignClass`, `gradeEnroll`, `reassignClass` |
| `submitDiag` | submitDiag | workflow.js:764 | - | (函数内打开) |
| `openLearningPoint` | LearningPoint | workflow.js:858 | - | `openKp` |
| `openAssignReviewModal` | 分派换版复核责任人 · KB- | workflow.js:916 | `assignReviewSave` | `assignReviewModal` |
| `previewLegacy` | 旧版工作区预览 | workspace.js:162 | - | `legacyPreview` |

## 4. 核心 `db.*` 表读写矩阵（按写入方/读取方函数去重）

> “写方”含函数直接写入、表单/动作分支写入；字段级读写已向上汇总到所属 `db.<store>`。完整逐行记录见 `impact-graph.json` 的 `writes` / `reads` 边，或用 `impact.mjs <表名>` 查看。

| 表 (`db.*`) | 中文名 | 业务域 | 写函数数 | 读函数数 | 代表写方（file:line） | 代表读方（file:line） |
|---|---|---|---:|---:|---|---|
| `db._deletedVehicleFieldKeys` | _deletedVehicleFieldKeys | 基础框架与通用状态 | 1 | 5 | deleteUnifiedVehicleField(operations.js:7712) | collectUnifiedVehicleRowDefs(operations.js:2276)<br>deleteUnifiedVehicleField(operations.js:7712)<br>dynamicTrimAddFieldsForVehicle(operations.js:2836)<br>ensureVehicleFieldTemplates(data.js:2898)<br>listUnifiedVehicleFields(data.js:3188) |
| `db._erevSeeded` | _erevSeeded | 基础框架与通用状态 | 1 | 1 | ensureVehicles(operations.js:288) | ensureVehicles(operations.js:287) |
| `db._item23Seeded` | _item23Seeded | 基础框架与通用状态 | 0 | 1 | - | ensureVehicles(operations.js:339) |
| `db._item42R3Migrated` | _item42R3Migrated | 基础框架与通用状态 | 0 | 1 | - | ensureVehicles(operations.js:366) |
| `db._migratedFromV7` | _migratedFromV7 | 基础框架与通用状态 | 1 | 1 | startApp(data.js:4264) | startApp(data.js:4264) |
| `db._yu7gtL2Seeded` | _yu7gtL2Seeded | 基础框架与通用状态 | 1 | 1 | ensureVehicles(operations.js:350) | ensureVehicles(operations.js:349) |
| `db._yu7gtTaglineSeeded` | _yu7gtTaglineSeeded | 基础框架与通用状态 | 1 | 1 | ensureVehicles(operations.js:341) | ensureVehicles(operations.js:340) |
| `db.actor` | actor | 基础框架与通用状态 | 2 | 3 | accessInit(visibility.js:467)<br>switchActor(visibility.js:510) | acceptWorkspace(workspace.js:62)<br>receiveWorkspace(workspace.js:24)<br>whoAmI(visibility.js:35) |
| `db.attemptLog` | attemptLog | 基础框架与通用状态 | 7 | 10 | enrollmentChange(workflow.js:566)<br>prepareAssets(workflow.js:36)<br>quiz(training.js:701)<br>recordPractice(workflow.js:679)<br>submitCoach(coach.js:101) | enrollmentAllowed(workflow.js:239)<br>enrollmentChange(workflow.js:566)<br>personEvalIssuesOf(corpus_diag.js:1686)<br>projectEffectMetrics(kp_projects.js:902)<br>quiz(training.js:701) |
| `db.cfg` | 全局运行参数 | 配置中心与系统字典 | 3 | 22 | toggleAi(events.js:887)<br>saveCfg(events.js:2956)<br>saveKbGovCfg(events.js:2957) | toggleAi(events.js:887)<br>defaultModulesForType(train_pages.js:1288)<br>diagnosticItems(workflow.js:728)<br>feishuDigestModal(signoff_governance.js:480)<br>getReadinessChecks(manage.js:1288) |
| `db.changeEvents` | changeEvents | 自动化任务流转与规则 | 2 | 1 | emitChangeEvent(task_engine.js:301)<br>ensureTaskStore(task_engine.js:4) | emitChangeEvent(task_engine.js:301) |
| `db.classes` | 课程/班次表 | 培训项目、学习与效果 | 3 | 45 | accessInit(visibility.js:483)<br>makeCourse(training.js:1540)<br>saveLinker(kp_projects.js:514) | accessInit(visibility.js:482)<br>audit(manage.js:2463)<br>badgeFor(shell.js:128)<br>classOf(training.js:13)<br>computeDirImpact(train_pages.js:174) |
| `db.coaching` | 情景演练点评记录 | 门店辅导与日常带教 | 1 | 7 | submitCoach(coach.js:100) | coaching(coach.js:3)<br>guardAction(visibility.js:714)<br>kpSignalDiagnosis(corpus_diag.js:255)<br>personEvalIssuesOf(corpus_diag.js:1685)<br>personRadarItems(kp_projects.js:1792) |
| `db.commodityCatalog` | 商品中台车型池 | 基础框架与通用状态 | 1 | 13 | ensureCommodityCatalog(operations.js:228) | applyVehCommoditySync(operations.js:1310)<br>commodityByName(operations.js:238)<br>commodityBySpu(operations.js:235)<br>computeCommoditySyncChanges(operations.js:1238)<br>deleteVehicle(operations.js:1577) |
| `db.competitors` | 竞品对标库 | 车型主数据、参数字段与能源 | 3 | 25 | deleteCompetitor(operations.js:6690)<br>saveCompetitorFromModal(operations.js:6656)<br>toggleCompetitorStatus(operations.js:6673) | cmpPickerOpen(events.js:1180)<br>compareWithComp(events.js:996)<br>allCompetitors(operations.js:4743)<br>cmpEditPage(operations.js:6307)<br>compByCol(operations.js:4164) |
| `db.corpusRichProfiles` | corpusRichProfiles | 基础框架与通用状态 | 0 | 2 | - | personTenureInfo(corpus_diag.js:1069)<br>statsPersonPageHtml(corpus_diag.js:1294) |
| `db.corpusSignals` | corpusSignals | 基础框架与通用状态 | 4 | 19 | importExternalCorpusJson(corpus_diag.js:641)<br>resolveCorpusDispute(corpus_diag.js:370)<br>saveCorpusSignalIngest(corpus_diag.js:475)<br>submitCorpusDispute(corpus_diag.js:355) | corpusEscalateHq(corpus_diag.js:433)<br>corpusPromoteShowcase(corpus_diag.js:455)<br>corpusSignalsList(corpus_diag.js:204)<br>findCorpusSignal(corpus_diag.js:208)<br>guardAction(visibility.js:758) |
| `db.customFolders` | 自定义二级目录 | 知识库、模板与目录治理 | 2 | 5 | confirmDelFolder(train_pages.js:226)<br>saveNewFolder(manage.js:1845) | catalogCfgPage(train_pages.js:629)<br>catalogTree(data.js:504)<br>confirmDelFolder(train_pages.js:219)<br>openDelFolderModal(train_pages.js:198)<br>saveNewFolder(manage.js:1845) |
| `db.customPrimaryFolders` | 自定义一级目录 | 知识库、模板与目录治理 | 1 | 2 | saveNewPrimaryFolder(train_pages.js:157) | catalogTree(data.js:505)<br>saveNewPrimaryFolder(train_pages.js:157) |
| `db.customTemplates` | 自定义目录模板表 | 知识库、模板与目录治理 | 2 | 2 | ensureCustomTemplates(data.js:817)<br>ensureKnowledgeTemplates(data.js:309) | ensureCustomTemplates(data.js:818)<br>ensureKnowledgeTemplates(data.js:293) |
| `db.customTrainTypes` | 历史自定义培训类型表 | 培训项目、学习与效果 | 1 | 2 | clearLegacyCustomTrainTypes(data.js:2027) | clearLegacyCustomTrainTypes(data.js:2027)<br>ensureTrainDicts(data.js:2016) |
| `db.diagQuestions` | 诊断题库 | 知识点、题库与演练备料 | 12 | 59 | confirmAllKpQs(events.js:1496)<br>confirmKpQ(events.js:1490)<br>confirmPaperPendingQs(events.js:2071)<br>unbindKpQ(events.js:1965)<br>addDiagQ(kp_projects.js:753) | confirmAllKpQs(events.js:1496)<br>confirmKpQ(events.js:1489)<br>confirmPaperPendingQs(events.js:2070)<br>pickMistakeOpt(events.js:2349)<br>submitMistakeRetry(events.js:2380) |
| `db.dicts` | 全局字典集合 | 配置中心与系统字典 | 14 | 47 | addTrainType(train_pages.js:2171)<br>confirmDelNodeKind(train_pages.js:2266)<br>confirmDelRelMethod(train_pages.js:2318)<br>confirmDelTrainType(train_pages.js:2211)<br>delSearchRule(vehicle_tpl.js:659) | addTrainType(train_pages.js:2172)<br>applyPfType(train_pages.js:1553)<br>buildCompSeriesBandHtml(operations.js:6142)<br>buildCompareEnergyKpiRows(operations.js:4428)<br>buildFieldVehicleTypeDefs(data.js:3002) |
| `db.dirRules` | 目录权限与审批规则表 | 知识库、模板与目录治理 | 11 | 30 | setDirFlow(events.js:1811)<br>setDirViewScope(events.js:1826)<br>toggleDirCoOwner(events.js:1806)<br>toggleDirReviewRole(events.js:1818)<br>confirmPosScopePicker(train_pages.js:389) | setDirFlow(events.js:1811)<br>setDirViewScope(events.js:1825)<br>toggleDirCoOwner(events.js:1805)<br>toggleDirDefScene(events.js:1831)<br>toggleDirReviewRole(events.js:1816) |
| `db.dislikes` | dislikes | 基础框架与通用状态 | 1 | 2 | dislike(events.js:691) | dislike(events.js:692)<br>articleBodyHtml(read.js:548) |
| `db.docs` | 知识文档主表 | 知识库、模板与目录治理 | 8 | 57 | accessInit(visibility.js:468)<br>cascadeVehicleName(operations.js:1587)<br>confirmDelFolder(train_pages.js:224)<br>decide(manage.js:2532)<br>deleteVehicle(operations.js:1563) | aiGenDrillScript(events.js:865)<br>newDrillAiModal(events.js:856)<br>pfOpenAiWorkbench(events.js:747)<br>pfPaperDoGen(events.js:2108)<br>accessInit(visibility.js:468) |
| `db.drills` | 情景演练库 | 知识点、题库与演练备料 | 2 | 41 | saveDrill(kp_projects.js:844)<br>saveLinker(kp_projects.js:529) | allDrills(coach.js:1)<br>badgeFor(shell.js:128)<br>computeDirImpact(train_pages.js:175)<br>computeImpact(task_engine.js:81)<br>configPage(train_pages.js:2150) |
| `db.editLocks` | editLocks | 基础框架与通用状态 | 4 | 4 | cleanExpiredLocks(manage.js:536)<br>edit(manage.js:656)<br>releaseMyEditLock(manage.js:554)<br>startLockHeartbeat(manage.js:548) | cleanExpiredLocks(manage.js:538)<br>edit(manage.js:606)<br>releaseMyEditLock(manage.js:552)<br>startLockHeartbeat(manage.js:547) |
| `db.enrollments` | enrollments | 基础框架与通用状态 | 14 | 46 | markProjDocRead(events.js:1243)<br>enrollProject(workflow.js:201)<br>enrollmentChange(workflow.js:516)<br>markProjectDocRead(workflow.js:88)<br>markProjectDrillDone(workflow.js:111) | markProjDocRead(events.js:1240)<br>startProjDrill(events.js:1236)<br>badgeFor(shell.js:131)<br>batchAdminSign(workflow.js:578)<br>batchAssignModal(kp_projects.js:1236) |
| `db.evalDims` | 能力评价维度 | 培训项目、学习与效果 | 1 | 15 | saveEvalDims(events.js:2953) | aggregatePersonDiagnosis(training.js:794)<br>confirmIssueVerified(corpus_diag.js:1862)<br>evalDimsOf(kp_projects.js:1772)<br>evalIssueDocAndDrill(corpus_diag.js:1547)<br>groupRadarItems(kp_projects.js:1816) |
| `db.fav` | 收藏记录 | 基础框架与通用状态 | 0 | 5 | - | fav(events.js:704)<br>favBtn(shell.js:452)<br>home(shell.js:436)<br>library(read.js:415)<br>switchActor(visibility.js:509) |
| `db.fieldScores` | fieldScores | 基础框架与通用状态 | 0 | 3 | - | aggregatePersonDiagnosis(training.js:790)<br>personRadarItems(kp_projects.js:1785)<br>statsKpRows(stats_views.js:230) |
| `db.focus` | focus | 基础框架与通用状态 | 5 | 4 | vehClearFocus(events.js:1133)<br>confirmVehOffline(operations.js:1227)<br>deleteVehicle(operations.js:1568)<br>setFocus(operations.js:482)<br>switchActor(visibility.js:512) | actionFor(read.js:507)<br>comparisonCols(operations.js:4304)<br>contextPicker(operations.js:480)<br>focusCar(operations.js:479) |
| `db.folderOverrides` | folderOverrides | 基础框架与通用状态 | 3 | 4 | moveChildFolder(train_pages.js:128)<br>reorderChildFolder(train_pages.js:145)<br>saveDirRule(train_pages.js:21) | catalogTree(data.js:506)<br>moveChildFolder(train_pages.js:129)<br>reorderChildFolder(train_pages.js:146)<br>saveDirRule(train_pages.js:22) |
| `db.groupRegistry` | groupRegistry | 基础框架与通用状态 | 1 | 3 | ensureGroupRegistry(data.js:556) | allDirGroupNames(data.js:560)<br>ensureGroupRegistry(data.js:557)<br>groupInfoByName(data.js:563) |
| `db.huddleVotes` | huddleVotes | 基础框架与通用状态 | 2 | 1 | huddleVote(events.js:1284)<br>huddle(training.js:1605) | huddle(training.js:1606) |
| `db.indicators` | 业务评估指标库 | 培训项目、学习与效果 | 2 | 5 | toggleIndicator(events.js:2012)<br>addIndicator(train_pages.js:2346) | toggleIndicator(events.js:2012)<br>addIndicator(train_pages.js:2347)<br>newTypeModal(train_pages.js:2160)<br>projectFormPage(train_pages.js:1706)<br>trainConfigPage(train_pages.js:2063) |
| `db.issueVerifications` | issueVerifications | 基础框架与通用状态 | 1 | 2 | confirmIssueVerified(corpus_diag.js:1872) | confirmIssueVerified(corpus_diag.js:1872)<br>personEvalIssuesOf(corpus_diag.js:1693) |
| `db.knowledgeTemplates` | 知识模板配置表 | 知识库、模板与目录治理 | 5 | 24 | copyKnowTpl(vehicle_tpl.js:459)<br>ensureKnowledgeTemplates(data.js:290)<br>publishKnowTpl(vehicle_tpl.js:469)<br>saveDirCustomTemplate(manage.js:263)<br>saveKnowTpl(vehicle_tpl.js:428) | applySkeletonTypeDirect(manage.js:1179)<br>applyTemplateFromGallery(manage.js:222)<br>applyTypeChangeToDraft(manage.js:1158)<br>catalogCfgPage(train_pages.js:769)<br>confirmSwitchType(manage.js:1122) |
| `db.kps` | 知识点表 | 知识点、题库与演练备料 | 7 | 92 | adoptSubPoint(events.js:1448)<br>addKp(kp_projects.js:583)<br>cascadeVehicleName(operations.js:1594)<br>deleteKp(kp_projects.js:2349)<br>deleteVehicle(operations.js:1566) | adoptSubPoint(events.js:1448)<br>newDrillAiModal(events.js:854)<br>newQaForKp(events.js:1750)<br>newStdForKp(events.js:1751)<br>pfOpenAiWorkbench(events.js:749) |
| `db.largeKB` | largeKB | 基础框架与通用状态 | 0 | 1 | - | startApp(data.js:4225) |
| `db.lecturers` | 讲师库 | 培训项目、学习与效果 | 3 | 19 | deleteLecturer(roi_plan.js:1256)<br>saveLecturer(roi_plan.js:1143)<br>toggleLecturerStatus(roi_plan.js:1178) | lecViewSchedule(events.js:2215)<br>affectedScheduleCount(roi_plan.js:1164)<br>confirmDeleteLecturer(roi_plan.js:1280)<br>deleteKp(kp_projects.js:2340)<br>deleteLecturer(roi_plan.js:1249) |
| `db.likes` | 点赞记录 | 基础框架与通用状态 | 0 | 4 | - | helpful(events.js:689)<br>articleBodyHtml(read.js:548)<br>switchActor(visibility.js:509)<br>tickets(signoff_governance.js:519) |
| `db.logs` | logs | 基础框架与通用状态 | 1 | 2 | logAnswer(read.js:269) | logAnswer(read.js:269)<br>statsPage(kp_projects.js:2080) |
| `db.mistakes` | mistakes | 基础框架与通用状态 | 3 | 17 | ackStaleMistake(events.js:2401)<br>submitMistakeRetry(events.js:2385)<br>recordMistakesRemedialsAndClose(workflow.js:731) | ackStaleMistake(events.js:2399)<br>submitMistakeRetry(events.js:2379)<br>aggregatePersonDiagnosis(training.js:804)<br>diagnosticItems(workflow.js:697)<br>kpSignalDiagnosis(corpus_diag.js:234) |
| `db.next` | next | 自动化任务流转与规则 | 2 | 1 | makeTaskId(task_engine.js:111)<br>saveDraft(manage.js:2356) | makeTaskId(task_engine.js:110) |
| `db.notices` | 消息通知 | 反馈工单、复核与消息 | 29 | 31 | dispatchPersonDiag(events.js:1319)<br>dispatchStoreDiag(events.js:1313)<br>notice(events.js:2457)<br>readAll(events.js:2456)<br>remind(events.js:1289) | dispatchPersonDiag(events.js:1319)<br>dispatchStoreDiag(events.js:1313)<br>notice(events.js:2457)<br>readAll(events.js:2456)<br>remind(events.js:1289) |
| `db.permissionsV5` | permissionsV5 | 基础框架与通用状态 | 1 | 1 | accessInit(visibility.js:467) | accessInit(visibility.js:466) |
| `db.person` | person | 基础框架与通用状态 | 5 | 100 | asPerson(events.js:1279)<br>notice(events.js:2457)<br>switchLearnDemo(events.js:2450)<br>switchReviewerIdentity(events.js:1774)<br>ensureLearnerInScope(training.js:39) | ackStaleMistake(events.js:2399)<br>clearLearnReadsQ(events.js:2444)<br>learnReadsPg(events.js:2443)<br>markProjDocRead(events.js:1243)<br>openPersonPage(events.js:2154) |
| `db.personWeakNotes` | personWeakNotes | 基础框架与通用状态 | 2 | 6 | delPersonWeakNote(events.js:1372)<br>savePersonWeakNote(training.js:1229) | delPersonWeakNote(events.js:1371)<br>aggregatePersonDiagnosis(training.js:826)<br>editPersonWeakModal(training.js:1213)<br>openPersonModal(kp_projects.js:1951)<br>savePersonWeakNote(training.js:1231) |
| `db.privateState` | privateState | 基础框架与通用状态 | 1 | 1 | switchActor(visibility.js:508) | switchActor(visibility.js:511) |
| `db.projects` | 学习项目表 | 培训项目、学习与效果 | 20 | 73 | markProjDocRead(events.js:1243)<br>addProjectClass(kp_projects.js:1022)<br>batchAdminSign(workflow.js:595)<br>closeProject(kp_projects.js:1629)<br>deleteProjectClass(kp_projects.js:1110) | markProjDocRead(events.js:1240)<br>startProjDrill(events.js:1235)<br>addProjectClass(kp_projects.js:1012)<br>applyProjectTemplate(train_pages.js:1473)<br>article(read.js:581) |
| `db.projectTemplates` | 项目模板表 | 培训项目、学习与效果 | 4 | 11 | delProjTpl(events.js:1477)<br>projectTemplatesAll(data.js:2040)<br>saveProjectTemplate(train_pages.js:1527)<br>editProjTpl(events.js:3029) | delProjTpl(events.js:1474)<br>editProjTpl(events.js:1482)<br>applyProjectTemplate(train_pages.js:1467)<br>delTrainType(train_pages.js:2193)<br>initProjectForm(train_pages.js:1421) |
| `db.readiness` | readiness | 基础框架与通用状态 | 4 | 17 | enrollmentChange(workflow.js:562)<br>quiz(training.js:697)<br>submitDiag(workflow.js:792)<br>submitProjectExam(workflow.js:424) | calcReadiness(training.js:72)<br>corpusEscalateHq(corpus_diag.js:433)<br>enrollmentChange(workflow.js:567)<br>kpDomainGroupsOf(training.js:227)<br>kpPositionFullMapHtml(training.js:261) |
| `db.recent` | recent | 基础框架与通用状态 | 2 | 7 | wikiDoc(events.js:717)<br>readDoc(read.js:497) | wikiDoc(events.js:717)<br>globalSearch(events.js:9)<br>home(shell.js:436)<br>library(read.js:415)<br>readDoc(read.js:497) |
| `db.remedials` | remedials | 基础框架与通用状态 | 10 | 43 | remindRem(events.js:2283)<br>addRem(kp_projects.js:1569)<br>closeRemedials(workflow.js:647)<br>confirmDispatchPdca(training.js:1421)<br>confirmVerifyRem(kp_projects.js:1596) | remindCaseTasks(events.js:1434)<br>remindRem(events.js:2275)<br>addRem(kp_projects.js:1563)<br>aggregatePersonDiagnosis(training.js:805)<br>badgeFor(shell.js:124) |
| `db.resources` | 培训资源库 | 培训项目、学习与效果 | 3 | 16 | cycleResourceStatus(roi_plan.js:1224)<br>deleteResource(roi_plan.js:1294)<br>saveResource(roi_plan.js:1196) | resViewSchedule(events.js:2230)<br>affectedScheduleCount(roi_plan.js:1164)<br>confirmDeleteResource(roi_plan.js:1318)<br>cycleResourceStatus(roi_plan.js:1219)<br>deleteResource(roi_plan.js:1289) |
| `db.review` | 审核发布队列 | 知识库、模板与目录治理 | 8 | 21 | abandonRevision(events.js:1626)<br>deleteMyDraft(events.js:1634)<br>mgDeleteDraftConfirm(events.js:1673)<br>restoreArchived(events.js:1621)<br>confirmDelFolder(train_pages.js:225) | abandonRevision(events.js:1626)<br>deleteMyDraft(events.js:1634)<br>mgDeleteDraftConfirm(events.js:1673)<br>restoreArchived(events.js:1621)<br>badgeFor(shell.js:125) |
| `db.revision` | revision | 基础框架与通用状态 | 3 | 5 | ackRevision(workspace.js:59)<br>prepareAssets(workflow.js:35)<br>save(data.js:4184) | acceptWorkspace(workspace.js:61)<br>importLegacy(workspace.js:183)<br>previewLegacy(workspace.js:172)<br>receiveWorkspace(workspace.js:23)<br>save(data.js:4184) |
| `db.richV4` | richV4 | 基础框架与通用状态 | 1 | 1 | richInit(rich.js:6) | richInit(rich.js:5) |
| `db.roiSlots` | roiSlots | 基础框架与通用状态 | 2 | 6 | deleteRoiSlot(roi_plan.js:1014)<br>saveRoiSlot(roi_plan.js:988) | deleteRoiSlot(roi_plan.js:1013)<br>exportRoiCsv(roi_plan.js:1043)<br>getScopedRoiSlots(roi_plan.js:215)<br>promptDeleteRoiSlot(roi_plan.js:1020)<br>saveRoiSlot(roi_plan.js:988) |
| `db.schemaVersion` | schemaVersion | 基础框架与通用状态 | 0 | 1 | - | configPage(train_pages.js:2150) |
| `db.searchEval` | 检索评测集 | 基础框架与通用状态 | 2 | 4 | addProbeToEval(vehicle_tpl.js:515)<br>searchEvalAll(data.js:2045) | addProbeToEval(vehicle_tpl.js:511)<br>runSearchEval(vehicle_tpl.js:477)<br>searchConfigPanel(vehicle_tpl.js:586)<br>searchEvalAll(data.js:2045) |
| `db.securityLog` | securityLog | 基础框架与通用状态 | 2 | 2 | accessInit(visibility.js:467)<br>recordSecurityEvent(visibility.js:520) | accessPage(visibility.js:557)<br>recordSecurityEvent(visibility.js:520) |
| `db.serviceLogs` | serviceLogs | 基础框架与通用状态 | 4 | 3 | clearServiceLogs(events.js:1456)<br>delServiceLog(events.js:1455)<br>doneIssue(events.js:1454)<br>ensureTaskStore(task_engine.js:7) | delServiceLog(events.js:1455)<br>ensureTaskStore(task_engine.js:7)<br>trouble(tools.js:11) |
| `db.sessions` | sessions | 基础框架与通用状态 | 2 | 4 | startCoach(coach.js:78)<br>submitCoach(coach.js:88) | coachCard(coach.js:35)<br>coachingPage(coach.js:60)<br>startCoach(coach.js:78)<br>submitCoach(coach.js:82) |
| `db.signLogs` | signLogs | 基础框架与通用状态 | 4 | 15 | confirmSign(signoff_governance.js:97)<br>prepareAssets(workflow.js:22)<br>submitDiag(workflow.js:814)<br>verifyTaskSignoff(signoff_governance.js:247) | confirmSign(signoff_governance.js:95)<br>managerCockpitHtml(shell.js:351)<br>myLearningTodoSummary(training.js:87)<br>myPendingSignoffs(signoff_governance.js:20)<br>mySignoffPage(signoff_governance.js:307) |
| `db.signoffs` | 必签记录 | 必签与合规签收 | 4 | 34 | closeSignoff(signoff_governance.js:265)<br>createSignoff(signoff_governance.js:224)<br>signoffDocUnread(stats_views.js:699)<br>submitTaskSignoff(signoff_governance.js:236) | openSignQuiz(events.js:1924)<br>signToProject(events.js:1940)<br>buildKbOpsRows(kp_projects.js:1983)<br>closeSignoff(signoff_governance.js:261)<br>computeDirImpact(train_pages.js:176) |
| `db.stats` | stats | 基础框架与通用状态 | 3 | 1 | decide(manage.js:2533)<br>publishMinorFast(manage.js:2389)<br>readDoc(read.js:497) | statsPage(kp_projects.js:2089) |
| `db.storeCases` | 入店辅导档案 | 门店辅导与日常带教 | 16 | 38 | advanceCaseStage(events.js:1340)<br>confirmCloseCoachCase(events.js:1394)<br>delPdca(events.js:1383)<br>extendCoachCase(events.js:1423)<br>promoteCoachShowcase(events.js:1415) | advanceCaseStage(events.js:1337)<br>checkToPdca(events.js:1378)<br>confirmCloseCoachCase(events.js:1391)<br>delPdca(events.js:1382)<br>dispatchStoreDiag(events.js:1308) |
| `db.storeCoaching` | 巡店随手记 | 门店辅导与日常带教 | 4 | 16 | coachLogStatus(events.js:1253)<br>promoteCoachShowcase(events.js:1405)<br>deleteKp(kp_projects.js:2341)<br>saveCoachLog(training.js:1325) | coachLogStatus(events.js:1250)<br>promoteCoachShowcase(events.js:1405)<br>addCoachLogModal(training.js:1280)<br>aggregatePersonDiagnosis(training.js:818)<br>collectUnadoptedSubs(training.js:1066) |
| `db.stores` | stores | 基础框架与通用状态 | 0 | 13 | - | grantCourse(visibility.js:841)<br>lecturerInlineFormHtml(roi_plan.js:870)<br>matchCorpusPersonByStoreAndId(corpus_diag.js:607)<br>newCoachCaseModal(training.js:1347)<br>regionOfStore(roi_plan.js:68) |
| `db.tagTrees` | 自定义标签树 | 知识库、模板与目录治理 | 5 | 12 | addInlineChildTag(train_pages.js:449)<br>confirmDeleteTagNode(train_pages.js:498)<br>ensureTagTrees(data.js:728)<br>saveTagNode(train_pages.js:425)<br>saveTagNodeDetail(train_pages.js:440) | addInlineChildTag(train_pages.js:451)<br>catalogCfgPage(train_pages.js:550)<br>confirmDeleteTagNode(train_pages.js:496)<br>countTagNodes(data.js:743)<br>deleteTagNode(train_pages.js:480) |
| `db.taskRules` | 任务流转规则 | 自动化任务流转与规则 | 4 | 7 | applyTaskRulePreset(vehicle_tpl.js:225)<br>ensureTaskStore(task_engine.js:11)<br>saveTaskRuleEdit(vehicle_tpl.js:310)<br>toggleTaskRule(vehicle_tpl.js:284) | applyTaskRulePreset(vehicle_tpl.js:222)<br>applyTaskRules(task_engine.js:160)<br>ensureTaskStore(task_engine.js:11)<br>openTaskRuleEditModal(vehicle_tpl.js:291)<br>saveTaskRuleEdit(vehicle_tpl.js:306) |
| `db.tasks` | 待办任务表 | 自动化任务流转与规则 | 20 | 33 | remindCaseTasks(events.js:1441)<br>remindRem(events.js:2282)<br>applyTaskRules(task_engine.js:253)<br>assignTask(task_engine.js:402)<br>completeTask(task_engine.js:390) | remindCaseTasks(events.js:1440)<br>remindRem(events.js:2277)<br>applyTaskRules(task_engine.js:179)<br>assignTask(task_engine.js:397)<br>completeTask(task_engine.js:383) |
| `db.tickets` | 反馈工单 | 反馈工单、复核与消息 | 6 | 15 | corpusEscalateHq(corpus_diag.js:425)<br>decide(manage.js:2537)<br>saveDraft(manage.js:2358)<br>saveTicketAssign(signoff_governance.js:458)<br>submitTicket(manage.js:2585) | articleBodyHtml(read.js:550)<br>badgeFor(shell.js:126)<br>buildKbOpsRows(kp_projects.js:1982)<br>corpusEscalateHq(corpus_diag.js:426)<br>decide(manage.js:2535) |
| `db.topicsPool` | 培训课题池 | 知识点、题库与演练备料 | 8 | 18 | topicIgnore(events.js:1946)<br>addTopic(signoff_governance.js:548)<br>closeProject(kp_projects.js:1637)<br>decide(manage.js:2534)<br>saveDraft(manage.js:2361) | topicAdopt(events.js:1944)<br>topicIgnore(events.js:1946)<br>topicToQa(events.js:1945)<br>addTopic(signoff_governance.js:547)<br>assignTopicKpModal(train_pages.js:1062) |
| `db.trainingBudgetPlan` | trainingBudgetPlan | 基础框架与通用状态 | 1 | 2 | saveBudgetPlan(roi_plan.js:1111) | planSubHtml(roi_plan.js:590)<br>saveBudgetPlan(roi_plan.js:1111) |
| `db.trainingSchedules` | 培训排期 | 培训项目、学习与效果 | 5 | 23 | cancelSchedule(roi_plan.js:1101)<br>deleteLecturer(roi_plan.js:1253)<br>deleteResource(roi_plan.js:1292)<br>deleteSchedule(roi_plan.js:1328)<br>saveSchedule(roi_plan.js:1071) | affectedScheduleCount(roi_plan.js:1164)<br>cancelSchedule(roi_plan.js:1098)<br>confirmDeleteSchedule(roi_plan.js:1351)<br>deleteLecturer(roi_plan.js:1252)<br>deleteResource(roi_plan.js:1292) |
| `db.vehicleFieldTemplates` | 参数字段主表 | 车型主数据、参数字段与能源 | 8 | 24 | addManualCompExtraField(operations.js:6089)<br>deleteUnifiedVehicleField(operations.js:7711)<br>ensureVehicleFieldTemplates(data.js:2888)<br>promoteCustomFieldToTemplate(operations.js:6849)<br>saveCompetitorFromModal(operations.js:6515) | addAiExtraRow(operations.js:6112)<br>addManualCompExtraField(operations.js:6087)<br>applyTrimFieldToAll(operations.js:2676)<br>buildCompDynamicFieldsHtml(operations.js:6023)<br>buildCompEditorInnerHtml(operations.js:6239) |
| `db.vehicleL1Fields` | 中台 L1 字段表 | 基础框架与通用状态 | 8 | 26 | addManualCompExtraField(operations.js:6089)<br>deleteUnifiedVehicleField(operations.js:7711)<br>ensureVehicleL1Fields(data.js:3139)<br>promoteCustomFieldToTemplate(operations.js:6849)<br>saveCompetitorFromModal(operations.js:6515) | addAiExtraRow(operations.js:6112)<br>addManualCompExtraField(operations.js:6087)<br>applyTrimFieldToAll(operations.js:2676)<br>buildCompDynamicFieldsHtml(operations.js:6023)<br>buildCompEditorInnerHtml(operations.js:6239) |
| `db.vehicles` | 车型档案表 | 车型主数据、参数字段与能源 | 44 | 95 | vehPriceAuto(events.js:1142)<br>addCustomSpecRow(operations.js:2984)<br>addVehTrim(operations.js:2886)<br>adoptL1PendingMaster(operations.js:7178)<br>applyExcelPaste(operations.js:3014) | vehPriceAuto(events.js:1140)<br>vehReadinessModal(events.js:1120)<br>vehToggleEditMode(events.js:1054)<br>addCustomSpecRow(operations.js:2977)<br>addVehTrim(operations.js:2882) |
| `db.vehicleTemplates` | 旧车型模板表 | 车型主数据、参数字段与能源 | 1 | 7 | ensureVehicleTemplates(vehicle_tpl.js:18) | ensureVehicleFieldTemplates(data.js:2937)<br>ensureVehicleTemplates(vehicle_tpl.js:17)<br>ensureVehicles(operations.js:269)<br>saveNewVehicle(operations.js:1142)<br>templateOfPowertrain(vehicle_tpl.js:46) |
| `db.viewLogs` | viewLogs | 基础框架与通用状态 | 1 | 8 | recordDocView(read.js:473) | docReadCoverage(stats_views.js:462)<br>docReadLogsAll(stats_views.js:454)<br>docReadSummary(stats_views.js:506)<br>nextViewLogId(read.js:463)<br>personReadHistoryRows(stats_views.js:881) |

## 5. 重点子字段读写消费矩阵（细粒度追踪）

覆盖 `vehicleTemplates.*`、`vehicleFieldTemplates.*`、`dicts.powertrainTypes.*`（含 `energyKpis`）、`dirRule.*`（`editScope`/`reviewRoles`/`coOwners`/`viewScope*`）、`cfg.*` 等配置与高频字段：

| 字段路径 | 写方（前 6） | 非配置业务读方 / 读方（前 8） | 查询命令 |
|---|---|---|---|
| `db.cfg.diagCount` | saveCfg(events.js:2956) | diagnosticItems(workflow.js:728)<br>trainConfigPage(train_pages.js:2062) | `node 开发源码/scripts/impact.mjs cfg.diagCount` |
| `db.cfg.expWarn` | saveKbGovCfg(events.js:2957) | feishuDigestModal(signoff_governance.js:484)<br>getReadinessChecks(manage.js:1288)<br>isExpiring(visibility.js:309) | `node 开发源码/scripts/impact.mjs cfg.expWarn` |
| `db.cfg.feishuDigest` | saveKbGovCfg(events.js:2957) | feishuDigestModal(signoff_governance.js:480) | `node 开发源码/scripts/impact.mjs cfg.feishuDigest` |
| `db.cfg.limit` | saveCfg(events.js:2956) | projectFormPage(train_pages.js:1689)<br>projectLoadSubHtml(kp_projects.js:1353)<br>trainConfigPage(train_pages.js:2062) | `node 开发源码/scripts/impact.mjs cfg.limit` |
| `db.cfg.passScore` | saveCfg(events.js:2956) | defaultModulesForType(train_pages.js:1288)<br>newKpModal(kp_projects.js:571)<br>openLearnerProjDetailModal(training.js:201)<br>projExamPassScore(workflow.js:303)<br>quiz(training.js:700)<br>renderCoachCaseDetail(training.js:1162)<br>statsPage(kp_projects.js:2235)<br>statsPeopleRows(stats_views.js:89) | `node 开发源码/scripts/impact.mjs cfg.passScore` |
| `db.cfg.useAi` | toggleAi(events.js:887) | toggleAi(events.js:887)<br>globalSearch(events.js:9)<br>library(read.js:411) | `node 开发源码/scripts/impact.mjs cfg.useAi` |
| `db.dicts.powertrainTypes` | ensureDicts(vehicle_tpl.js:5) | buildCompareEnergyKpiRows(operations.js:4428)<br>compPowerLabel(operations.js:4751)<br>compPowertrainDefs(operations.js:5151)<br>dictsConfigPanel(vehicle_tpl.js:95)<br>enabledPowertrainTypeDefs(data.js:2995)<br>normalizeLegacyPowertrain(data.js:2547) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes` |
| `db.dicts.powertrainTypes[]` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4466)<br>compPowerLabel(operations.js:4752)<br>compPowertrainDefs(operations.js:5152)<br>enabledPowertrainTypeDefs(data.js:2996)<br>normalizeLegacyPowertrain(data.js:2548)<br>normalizeOneFieldVehicleType(data.js:3026)<br>openVehTplSettingModal(operations.js:3428)<br>powertrainMeta(vehicle_tpl.js:26) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[]` |
| `db.dicts.powertrainTypes[].badge` | （无直接字段写边/字面量写入） | catalog(operations.js:3914)<br>commodityPreviewHtml(operations.js:1057)<br>renderVehicleDetail(operations.js:3659)<br>vehAdminPage(operations.js:4038) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].badge` |
| `db.dicts.powertrainTypes[].combCltc` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4473) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].combCltc` |
| `db.dicts.powertrainTypes[].enabled` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4466)<br>catalog(operations.js:3883)<br>compPowertrainDefs(operations.js:5152)<br>dictsConfigPanel(vehicle_tpl.js:107)<br>enabledPowertrainTypeDefs(data.js:2996)<br>vehAdminPage(operations.js:3992) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].enabled` |
| `db.dicts.powertrainTypes[].energyKpis` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4467)<br>dictsConfigPanel(vehicle_tpl.js:106) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].energyKpis` |
| `db.dicts.powertrainTypes[].energyKpis[]` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4486) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].energyKpis[]` |
| `db.dicts.powertrainTypes[].energyKpis[].k` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4486) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].energyKpis[].k` |
| `db.dicts.powertrainTypes[].energyKpis[].label` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4486)<br>dictsConfigPanel(vehicle_tpl.js:106) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].energyKpis[].label` |
| `db.dicts.powertrainTypes[].energyKpis[].unit` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4490)<br>dictsConfigPanel(vehicle_tpl.js:106) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].energyKpis[].unit` |
| `db.dicts.powertrainTypes[].engineSpec` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4478) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].engineSpec` |
| `db.dicts.powertrainTypes[].fuelCons` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4474) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].fuelCons` |
| `db.dicts.powertrainTypes[].id` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4466)<br>buildCompSeriesBandHtml(operations.js:6142)<br>buildFieldVehicleTypeDefs(data.js:3002)<br>catalog(operations.js:3914)<br>compPowerLabel(operations.js:4752)<br>compPowertrainDefs(operations.js:5152)<br>compWizBodyHtml(operations.js:5392)<br>dictsConfigPanel(vehicle_tpl.js:103) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].id` |
| `db.dicts.powertrainTypes[].label` | （无直接字段写边/字面量写入） | buildCompSeriesBandHtml(operations.js:6153)<br>catalog(operations.js:3914)<br>commodityPreviewHtml(operations.js:1057)<br>compPowerLabel(operations.js:4753)<br>compWizBodyHtml(operations.js:5392)<br>dictsConfigPanel(vehicle_tpl.js:104)<br>normalizeOneFieldVehicleType(data.js:3025)<br>openDictAddModal(vehicle_tpl.js:137) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].label` |
| `db.dicts.powertrainTypes[].pt` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4473) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].pt` |
| `db.dicts.powertrainTypes[].short` | （无直接字段写边/字面量写入） | dictsConfigPanel(vehicle_tpl.js:105)<br>normalizeOneFieldVehicleType(data.js:3025)<br>powertrainMeta(vehicle_tpl.js:26)<br>relatedVehicleQuickCardHtml(read.js:368) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].short` |
| `db.dicts.powertrainTypes[].tankVolume` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4480) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].tankVolume` |
| `db.vehicleTemplates[].desc` | （无直接字段写边/字面量写入） | **0（疑似零消费）** | `node 开发源码/scripts/impact.mjs vehicleTemplates[].desc` |
| `db.vehicleTemplates[].id` | （无直接字段写边/字面量写入） | ensureVehicles(operations.js:269)<br>saveNewVehicle(operations.js:1142)<br>templateOfVehicle(vehicle_tpl.js:55) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].id` |
| `db.vehicleTemplates[].isDefault` | （无直接字段写边/字面量写入） | templateOfPowertrain(vehicle_tpl.js:46) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].isDefault` |
| `db.vehicleTemplates[].modules` | （无直接字段写边/字面量写入） | **0（疑似零消费）** | `node 开发源码/scripts/impact.mjs vehicleTemplates[].modules` |
| `db.vehicleTemplates[].name` | （无直接字段写边/字面量写入） | **0（疑似零消费）** | `node 开发源码/scripts/impact.mjs vehicleTemplates[].name` |
| `db.vehicleTemplates[].powertrain` | （无直接字段写边/字面量写入） | templateOfPowertrain(vehicle_tpl.js:46) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].powertrain` |
| `db.vehicleTemplates[].requiredFields` | （无直接字段写边/字面量写入） | **0（疑似零消费）** | `node 开发源码/scripts/impact.mjs vehicleTemplates[].requiredFields` |
| `db.vehicleTemplates[].status` | （无直接字段写边/字面量写入） | templateOfPowertrain(vehicle_tpl.js:46) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].status` |
| `db.vehicleTemplates[].trimColumns` | （无直接字段写边/字面量写入） | trimColumnsOf(vehicle_tpl.js:80) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns` |
| `db.vehicleTemplates[].trimColumns.length[]` | （无直接字段写边/字面量写入） | trimColumnsOf(vehicle_tpl.js:80) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns.length[]` |
| `db.vehicleTemplates[].trimColumns.length[].key` | （无直接字段写边/字面量写入） | trimColumnsOf(vehicle_tpl.js:80) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns.length[].key` |
| `db.vehicleTemplates[].trimColumns.length[].label` | （无直接字段写边/字面量写入） | trimColumnsOf(vehicle_tpl.js:83) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns.length[].label` |
| `db.vehicleTemplates[].trimColumns.length[].ph` | （无直接字段写边/字面量写入） | trimColumnsOf(vehicle_tpl.js:87) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns.length[].ph` |
| `db.vehicleTemplates[].trimColumns.length[].required` | （无直接字段写边/字面量写入） | trimColumnsOf(vehicle_tpl.js:87) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns.length[].required` |
| `db.vehicleTemplates[].trimColumns.length[].unit` | （无直接字段写边/字面量写入） | trimColumnsOf(vehicle_tpl.js:87) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns.length[].unit` |
| `db.vehicleTemplates[].trimColumns[]` | （无直接字段写边/字面量写入） | trimColumnsOf(vehicle_tpl.js:80) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns[]` |
| `db.vehicleTemplates[].trimColumns[].key` | （无直接字段写边/字面量写入） | trimColumnsOf(vehicle_tpl.js:80) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns[].key` |
| `db.vehicleTemplates[].trimColumns[].label` | （无直接字段写边/字面量写入） | trimColumnsOf(vehicle_tpl.js:83) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns[].label` |
| `db.vehicleTemplates[].trimColumns[].ph` | （无直接字段写边/字面量写入） | trimColumnsOf(vehicle_tpl.js:87) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns[].ph` |
| `db.vehicleTemplates[].trimColumns[].required` | （无直接字段写边/字面量写入） | trimColumnsOf(vehicle_tpl.js:87) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns[].required` |
| `db.vehicleTemplates[].trimColumns[].unit` | （无直接字段写边/字面量写入） | trimColumnsOf(vehicle_tpl.js:87) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns[].unit` |
| `db.vehicleTemplates[].version` | （无直接字段写边/字面量写入） | saveNewVehicle(operations.js:1142) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].version` |
| `dirRule.approvalFlow` | setDirFlow(events.js:1811)<br>setDirViewScope(events.js:1826)<br>toggleDirCoOwner(events.js:1806)<br>toggleDirReviewRole(events.js:1818)<br>confirmPosScopePicker(train_pages.js:389)<br>enableDirCustomRule(train_pages.js:78) | setDirViewScope(events.js:1826)<br>toggleDirCoOwner(events.js:1806)<br>toggleDirReviewRole(events.js:1818)<br>catalogCfgPage(train_pages.js:562)<br>confirmPosScopePicker(train_pages.js:395)<br>enableDirCustomRule(train_pages.js:82)<br>patchDirAuthRule(train_pages.js:102)<br>removeDirScopeChip(train_pages.js:252) | `node 开发源码/scripts/impact.mjs dirRule.approvalFlow` |
| `dirRule.coOwners` | setDirFlow(events.js:1811)<br>setDirViewScope(events.js:1826)<br>toggleDirCoOwner(events.js:1806)<br>toggleDirReviewRole(events.js:1818)<br>confirmPosScopePicker(train_pages.js:389)<br>enableDirCustomRule(train_pages.js:78) | setDirFlow(events.js:1811)<br>setDirViewScope(events.js:1826)<br>toggleDirCoOwner(events.js:1805)<br>toggleDirReviewRole(events.js:1818)<br>_effectiveRawDirRule(visibility.js:233)<br>catalogCfgPage(train_pages.js:660)<br>confirmPosScopePicker(train_pages.js:394)<br>enableDirCustomRule(train_pages.js:81) | `node 开发源码/scripts/impact.mjs dirRule.coOwners` |
| `dirRule.coOwners[]` | （无直接字段写边/字面量写入） | toggleDirCoOwner(events.js:1805) | `node 开发源码/scripts/impact.mjs dirRule.coOwners[]` |
| `dirRule.customRule` | enableDirCustomRule(train_pages.js:78)<br>saveDirRule(train_pages.js:34) | _effectiveRawDirRule(visibility.js:233)<br>dirRuleOf(data.js:866) | `node 开发源码/scripts/impact.mjs dirRule.customRule` |
| `dirRule.defaultAuthority` | enableDirCustomRule(train_pages.js:78)<br>patchDirAuthRule(train_pages.js:99)<br>saveDirRule(train_pages.js:34) | catalogCfgPage(train_pages.js:760)<br>edit(manage.js:621)<br>enableDirCustomRule(train_pages.js:87)<br>patchDirAuthRule(train_pages.js:105)<br>saveDirRule(train_pages.js:44) | `node 开发源码/scripts/impact.mjs dirRule.defaultAuthority` |
| `dirRule.defaultReviewCycle` | enableDirCustomRule(train_pages.js:78)<br>patchDirAuthRule(train_pages.js:99)<br>saveDirRule(train_pages.js:34) | catalogCfgPage(train_pages.js:765)<br>edit(manage.js:622)<br>enableDirCustomRule(train_pages.js:88)<br>patchDirAuthRule(train_pages.js:106)<br>saveDirRule(train_pages.js:45) | `node 开发源码/scripts/impact.mjs dirRule.defaultReviewCycle` |
| `dirRule.defaultScenes` | enableDirCustomRule(train_pages.js:78)<br>patchDirAuthRule(train_pages.js:99)<br>saveDirRule(train_pages.js:34) | toggleDirDefScene(events.js:1831)<br>catalogCfgPage(train_pages.js:754)<br>edit(manage.js:620)<br>enableDirCustomRule(train_pages.js:86)<br>patchDirAuthRule(train_pages.js:104)<br>saveDirRule(train_pages.js:43) | `node 开发源码/scripts/impact.mjs dirRule.defaultScenes` |
| `dirRule.defaultScenes[]` | （无直接字段写边/字面量写入） | toggleDirDefScene(events.js:1831) | `node 开发源码/scripts/impact.mjs dirRule.defaultScenes[]` |
| `dirRule.dept` | setDirFlow(events.js:1811)<br>setDirViewScope(events.js:1826)<br>toggleDirCoOwner(events.js:1806)<br>toggleDirReviewRole(events.js:1818)<br>confirmPosScopePicker(train_pages.js:389)<br>removeDirScopeChip(train_pages.js:252) | setDirFlow(events.js:1811)<br>setDirViewScope(events.js:1826)<br>toggleDirCoOwner(events.js:1806)<br>toggleDirReviewRole(events.js:1818)<br>confirmPosScopePicker(train_pages.js:392)<br>dirRuleOf(data.js:866)<br>removeDirScopeChip(train_pages.js:252) | `node 开发源码/scripts/impact.mjs dirRule.dept` |
| `dirRule.editScope` | setDirFlow(events.js:1811)<br>setDirViewScope(events.js:1826)<br>toggleDirCoOwner(events.js:1806)<br>toggleDirReviewRole(events.js:1818)<br>confirmPosScopePicker(train_pages.js:389)<br>enableDirCustomRule(train_pages.js:78) | setDirFlow(events.js:1811)<br>setDirViewScope(events.js:1826)<br>toggleDirCoOwner(events.js:1806)<br>toggleDirReviewRole(events.js:1818)<br>_effectiveRawDirRule(visibility.js:233)<br>canEditDir(visibility.js:269)<br>catalogCfgPage(train_pages.js:560)<br>confirmPosScopePicker(train_pages.js:396) | `node 开发源码/scripts/impact.mjs dirRule.editScope` |
| `dirRule.editScope[]` | （无直接字段写边/字面量写入） | canEditDir(visibility.js:273) | `node 开发源码/scripts/impact.mjs dirRule.editScope[]` |
| `dirRule.enableCars` | enableDirCustomRule(train_pages.js:78)<br>patchDirAuthRule(train_pages.js:99)<br>saveDirRule(train_pages.js:34) | catalogCfgPage(train_pages.js:651)<br>editor(manage.js:1504)<br>enableDirCustomRule(train_pages.js:91)<br>getReadinessChecks(manage.js:1211)<br>patchDirAuthRule(train_pages.js:109)<br>saveDirRule(train_pages.js:49) | `node 开发源码/scripts/impact.mjs dirRule.enableCars` |
| `dirRule.inherited` | （无直接字段写边/字面量写入） | audit(manage.js:2438)<br>catalogCfgPage(train_pages.js:563)<br>saveDirRule(train_pages.js:32) | `node 开发源码/scripts/impact.mjs dirRule.inherited` |
| `dirRule.isChild` | （无直接字段写边/字面量写入） | setDirFlow(events.js:1811)<br>setDirViewScope(events.js:1826)<br>toggleDirCoOwner(events.js:1806)<br>toggleDirReviewRole(events.js:1818)<br>confirmPosScopePicker(train_pages.js:391)<br>patchDirAuthRule(train_pages.js:101)<br>removeDirScopeChip(train_pages.js:252) | `node 开发源码/scripts/impact.mjs dirRule.isChild` |
| `dirRule.knowledgeTemplateId` | saveDirRule(train_pages.js:34) | catalogCfgPage(train_pages.js:768)<br>saveDirRule(train_pages.js:46) | `node 开发源码/scripts/impact.mjs dirRule.knowledgeTemplateId` |
| `dirRule.minorAutoPublish` | enableDirCustomRule(train_pages.js:78)<br>patchDirAuthRule(train_pages.js:99)<br>saveDirRule(train_pages.js:34) | catalogCfgPage(train_pages.js:651)<br>editor(manage.js:1696)<br>enableDirCustomRule(train_pages.js:92)<br>patchDirAuthRule(train_pages.js:110)<br>preflight(manage.js:2211)<br>saveDirRule(train_pages.js:50) | `node 开发源码/scripts/impact.mjs dirRule.minorAutoPublish` |
| `dirRule.owner` | setDirFlow(events.js:1811)<br>setDirViewScope(events.js:1826)<br>toggleDirCoOwner(events.js:1806)<br>toggleDirReviewRole(events.js:1818)<br>confirmPosScopePicker(train_pages.js:389)<br>enableDirCustomRule(train_pages.js:78) | setDirFlow(events.js:1811)<br>setDirViewScope(events.js:1826)<br>toggleDirCoOwner(events.js:1806)<br>toggleDirReviewRole(events.js:1818)<br>audit(manage.js:2438)<br>buildKbOpsRows(kp_projects.js:1992)<br>canReviewDir(visibility.js:297)<br>catalogCfgPage(train_pages.js:576) | `node 开发源码/scripts/impact.mjs dirRule.owner` |
| `dirRule.parentName` | （无直接字段写边/字面量写入） | catalogCfgPage(train_pages.js:641) | `node 开发源码/scripts/impact.mjs dirRule.parentName` |
| `dirRule.requireEndDate` | enableDirCustomRule(train_pages.js:78)<br>patchDirAuthRule(train_pages.js:99)<br>saveDirRule(train_pages.js:34) | applyPreflightModalInputs(manage.js:2293)<br>catalogCfgPage(train_pages.js:651)<br>editor(manage.js:1510)<br>enableDirCustomRule(train_pages.js:89)<br>getReadinessChecks(manage.js:1253)<br>patchDirAuthRule(train_pages.js:107)<br>saveDirRule(train_pages.js:47) | `node 开发源码/scripts/impact.mjs dirRule.requireEndDate` |
| `dirRule.requireRef` | enableDirCustomRule(train_pages.js:78)<br>patchDirAuthRule(train_pages.js:99)<br>saveDirRule(train_pages.js:34) | catalogCfgPage(train_pages.js:785)<br>enableDirCustomRule(train_pages.js:90)<br>patchDirAuthRule(train_pages.js:108)<br>saveDirRule(train_pages.js:48) | `node 开发源码/scripts/impact.mjs dirRule.requireRef` |
| `dirRule.reviewGroup` | （无直接字段写边/字面量写入） | audit(manage.js:2438) | `node 开发源码/scripts/impact.mjs dirRule.reviewGroup` |
| `dirRule.reviewRoles` | setDirFlow(events.js:1811)<br>setDirViewScope(events.js:1826)<br>toggleDirCoOwner(events.js:1806)<br>toggleDirReviewRole(events.js:1818)<br>confirmPosScopePicker(train_pages.js:389)<br>enableDirCustomRule(train_pages.js:78) | setDirFlow(events.js:1811)<br>setDirViewScope(events.js:1826)<br>toggleDirCoOwner(events.js:1806)<br>toggleDirReviewRole(events.js:1816)<br>_effectiveRawDirRule(visibility.js:233)<br>canReviewDir(visibility.js:290)<br>catalogCfgPage(train_pages.js:706)<br>confirmPosScopePicker(train_pages.js:397) | `node 开发源码/scripts/impact.mjs dirRule.reviewRoles` |
| `dirRule.reviewRoles[]` | （无直接字段写边/字面量写入） | toggleDirReviewRole(events.js:1816)<br>canReviewDir(visibility.js:294) | `node 开发源码/scripts/impact.mjs dirRule.reviewRoles[]` |
| `dirRule.viewPositions` | （无直接字段写边/字面量写入） | canActorReadDoc(visibility.js:204) | `node 开发源码/scripts/impact.mjs dirRule.viewPositions` |
| `dirRule.viewScope` | （无直接字段写边/字面量写入） | setDirViewScope(events.js:1825)<br>canActorReadDoc(visibility.js:202)<br>catalogCfgPage(train_pages.js:723)<br>dirRuleOf(data.js:866) | `node 开发源码/scripts/impact.mjs dirRule.viewScope` |
| `dirRule.viewScopeObj` | setDirFlow(events.js:1811)<br>setDirViewScope(events.js:1826)<br>toggleDirCoOwner(events.js:1806)<br>toggleDirReviewRole(events.js:1818)<br>confirmPosScopePicker(train_pages.js:389)<br>enableDirCustomRule(train_pages.js:78) | setDirFlow(events.js:1811)<br>setDirViewScope(events.js:1825)<br>toggleDirCoOwner(events.js:1806)<br>toggleDirReviewRole(events.js:1818)<br>catalogCfgPage(train_pages.js:561)<br>confirmPosScopePicker(train_pages.js:398)<br>dirRuleOf(data.js:866)<br>enableDirCustomRule(train_pages.js:85) | `node 开发源码/scripts/impact.mjs dirRule.viewScopeObj` |

## 6. 双轨并行与域分组提醒表

### 6.1 双轨 / 半迁移架构分组（查询任一成员自动提醒兄弟项）

| 组 | 级别 | 成员/轨道 | 关联入口 | 风险说明 |
|---|---|---|---|---|
| **车型模板 / 参数字段双轨与三处入口**<br>`vehicle-template-tracks` | P0 | `vehicleTemplates`（db.vehicleTemplates（旧车型模板表））<br>`vehicleFieldTemplates`（db.vehicleFieldTemplates（新参数字段主表））<br>`dicts.powertrainTypes`（db.dicts.powertrainTypes（能源类型字典）） | 检索与配置 → 车型中台映射与能源字典 (kbCfgSub=vehTpl)<br>车型与竞品 → 参数补录与中台映射弹窗 / 参数字段管理入口<br>车型与竞品 → 参数字段管理 (vehTplMgr) | 两套结构同时维护“按版型/车系共性、必填、标签、单位”，互不同步；kbConfig/vehTpl 与 vehAdmin 的弹窗及 vehTplMgr 三个入口职责重叠且权限不同（isHQ vs isOwner）。 |
| **知识模板双轨存储（knowledgeTemplates vs customTemplates）**<br>`knowledge-template-tracks` | P0 | `knowledgeTemplates`（db.knowledgeTemplates（知识模板配置表））<br>`customTemplates`（db.customTemplates（目录自定义模板表）） | 检索与配置 → 知识模板配置 (knowTpl)<br>知识库管理 / 编辑器 → 套用模板与另存为模板 | 知识模板配置页读写 knowledgeTemplates；编辑器另存/套用目录模板读写 customTemplates，两处新建的模板互不可见。 |
| **培训类型字典双写（dicts.trainTypes/typeDef vs customTrainTypes）**<br>`train-type-tracks` | P0 | `dicts.trainTypes`（db.dicts.trainTypes）<br>`dicts.typeDef`（db.dicts.typeDef）<br>`customTrainTypes`（db.customTrainTypes（遗留自定义培训类型表）） | 培训配置 → 培训类型与模块字典 (trainDict) | addTrainType 同时写 dicts.typeDef/trainTypes 与 customTrainTypes，ensureTrainDicts 又做回填；删除若漏一侧会死灰复燃。 |
| **目录统计硬编码 BASE_CATALOG vs catalogTree() 动态目录**<br>`catalog-hardcode-track` | P1 | `BASE_CATALOG`（BASE_CATALOG（静态一级目录常量））<br>`customFolders`（db.customFolders（自定义二级目录））<br>`customPrimaryFolders`（db.customPrimaryFolders（自定义一级目录）） | 学情与效果 → 项目效果走势（知识分布柱状图） | 学情统计仍遍历静态常量 BASE_CATALOG，而目录管理新增/改名写入动态目录（catalogTree / customFolders）。 |
| **车型状态字典 vehicleStatuses vs 硬编码状态筛选**<br>`vehicle-status-track` | P1 | `dicts.vehicleStatuses`（db.dicts.vehicleStatuses（字典定义 3 态）） | 车型与竞品 → 状态筛选芯片 | DEFAULT_DICTS.vehicleStatuses 仅 3 项且缺「已下线」，vehAdminPage 直接硬编码 4 个状态芯片，不消费字典。 |
| **门店辅导分散三表（storeCases / storeCoaching / coaching）**<br>`coaching-stores-track` | P1 | `storeCases`（db.storeCases（30 天入店辅导档案））<br>`storeCoaching`（db.storeCoaching（巡店随手记））<br>`coaching`（db.coaching（一线情景演练点评）） | 门店辅导 (storeCoach) / 教练 (coach) | 辅导数据分散在 3 张表，storeCoaching 与 storeCases 的门店字段缺乏强外键关联，依赖 storeCityInferred() 推断。 |
| **知识正文旧结构化字段 (tplData/steps/answer) 与 blocks 双轨水合**<br>`doc-legacy-fields-track` | P1 | `docs`（db.docs（知识主表）） | 编辑知识 (editor) / 阅读详情 | 为兼容种子数据保留双向水合与抽取层，历史文档与新文档走不同分支，类型切换或导入易字段残留。 |

### 6.2 同业务域关联兄弟表分组（非缺陷，提示联动）

| 分组 | 业务域 | 关联存储 / 字段 |
|---|---|---|
| 车型主数据同域关联表 | `vehicle` | `store:vehicles`、`store:vehicleTemplates`、`store:vehicleFieldTemplates`、`store:vehicleL1Fields`、`store:competitors`、`field:db.dicts.powertrainTypes`、`field:db.dicts.bodyTypes` |
| 知识治理同域关联表 | `knowledge` | `store:docs`、`store:review`、`store:dirRules`、`store:tagTrees`、`store:customFolders`、`store:customPrimaryFolders`、`store:knowledgeTemplates`、`store:customTemplates` |
| 知识点、题库与演练同域关联表 | `kp` | `store:kps`、`store:topicsPool`、`store:diagQuestions`、`store:drills`、`store:classes` |
| 任务闭环同域关联表 | `task` | `store:tasks`、`store:taskRules`、`store:changeEvents`、`store:notices` |
| 培训运营同域关联表 | `training` | `store:projects`、`store:projectTemplates`、`store:classes`、`store:indicators`、`store:evalDims`、`field:db.dicts.trainTypes` |

## 7. 权限守卫层（`maySeePage` / `guardAction` / 函数守卫档位）

- 权限档位口径：`hq`（仅总部运营 `isHQ()`）/ `owner`（总部+技术+客服 `isOwner()`）/ `regional-scope`（区域或含区域范围判定）/ `custom`（多角色组合或业务自定义范围函数）/ `NONE`（无对应守卫）。
- 注意：`isOwner()` 在本系统中 = `["hq","tech","support"].includes(whoAmI())`，**不等于**“目录负责人”或“仅总部”。

### 7.1 `maySeePage` 页面可见性规则（visibility.js）

| 条件表达式 | 档位 | 覆盖路由 | 位置 |
|---|---|---|---|
| `isOwner()` | `owner` | `manage`、`review`、`edit`、`publish`、`vehAdmin`、`cmpEdit`、`cmpAiImport`、`vehTplMgr`、`kpAiGen` | visibility.js:314 |
| `isOwner()\|\|isManager()\|\|isRegional()` | `custom` | `kp`、`projects`、`signoff`、`access`、`training`、`storeCoach`、`trainHome`、`topics` | visibility.js:315 |
| `isHQ()\|\|isManager()\|\|isRegional()\|\|isExpert()` | `custom` | `stats`、`ticket`、`kbOps` | visibility.js:316 |
| `isHQ()` | `hq` | `plan`、`config`、`kbConfig`、`trainConfig`、`catalogCfg`、`projectForm` | visibility.js:317 |
| `return true`（默认放行） | `all` | 其余前台/公开路由 | visibility.js |

### 7.2 `guardAction` 僵尸动作名（自动检出）

共检出 **0** 个僵尸名称（不在 `handle()` case、不是 `data-f` 表单名、也无 UI 引用）：

- 无

### 7.3 无函数层守卫（`guardTier=NONE`）的写函数统计

共 **82** 个函数自身含 `db.*` 写边但函数体无 `isHQ()/isOwner()` 等角色前置守卫（其中部分由 `guardAction` 或页面权限兜底，具体口径见 `check-impact-graph.mjs` 的 `perm-split` 告警）：

` accessInit(visibility.js:465)、ackRevision(workspace.js:59)、addDiagQ(kp_projects.js:718)、addProbeToEval(vehicle_tpl.js:507)、applyTaskRules(task_engine.js:158)、batchAdminSign(workflow.js:577)、cascadeVehicleName(operations.js:1582)、cleanExpiredLocks(manage.js:535)、clearEdAutoDraft(manage.js:579)、clearLegacyCustomTrainTypes(data.js:2026)、closeRemedials(workflow.js:639)、commitPaperQuestionsToBank(train_pages.js:1260)、confirmAllVehFlags(operations.js:617)、confirmVehReviewFlag(operations.js:2808)、createTaskRecord(task_engine.js:115)、emitChangeEvent(task_engine.js:291)、enrollmentChange(workflow.js:495)、enrollProject(workflow.js:192)、ensureCoachData(training.js:864)、ensureCommodityCatalog(operations.js:225)、ensureCustomTemplates(data.js:816)、ensureDicts(vehicle_tpl.js:3)、ensureDirRules(data.js:812)、ensureGroupRegistry(data.js:555)、ensureKnowledgeTemplates(data.js:288)、ensureLearnerInScope(training.js:34)、ensureTagTrees(data.js:727)、ensureTaskStore(task_engine.js:3)、ensureTrainDicts(data.js:2002)、ensureVehicleFieldTemplates(data.js:2884)、ensureVehicleL1Fields(data.js:3136)、ensureVehicles(operations.js:257)、ensureVehicleTemplates(vehicle_tpl.js:16)、huddle(training.js:1598)、logAnswer(read.js:267)、makeTaskId(task_engine.js:108)、markProjectDocRead(workflow.js:82)、markProjectDrillDone(workflow.js:103)、markProjectExtDone(workflow.js:92)、migrateWorkspace(data.js:4016)、moveChildFolder(train_pages.js:121)、prepareAssets(workflow.js:11)、projectFormPage(train_pages.js:1663)、projectTemplatesAll(data.js:2038)、recordDocView(read.js:466)、recordMistakesRemedialsAndClose(workflow.js:730)、recordNotice(data.js:4269)、recordPractice(workflow.js:675)、recordSecurityEvent(visibility.js:520)、refreshOverdueTasks(task_engine.js:313)、releaseMyEditLock(manage.js:551)、reorderChildFolder(train_pages.js:140)、richInit(rich.js:4)、save(data.js:4183)、saveEdAutoDraft(manage.js:559)、saveNewFolder(manage.js:1841)、saveNewPrimaryFolder(train_pages.js:154)、saveNewVehicle(operations.js:1127)、searchEvalAll(data.js:2043)、setFocus(operations.js:481)、setLastUsedTpl(manage.js:178)、signoffDocUnread(stats_views.js:662)、startApp(data.js:4223)、startCoach(coach.js:74)、startLockHeartbeat(manage.js:543)、submitCoach(coach.js:81)、submitDiag(workflow.js:764)、submitProjectExam(workflow.js:384)、submitTicket(manage.js:2575)、switchActor(visibility.js:505)、syncDocReviewTaskDone(task_engine.js:465)、syncDocReviewTasksAssignee(task_engine.js:483)、syncProjectAssignments(workflow.js:204)、syncRemedialTask(task_engine.js:700)、syncRemedialTaskDone(task_engine.js:768)、syncTicketTaskAssignee(task_engine.js:450)、syncTicketTaskStatus(task_engine.js:432)、syncTrainingTasks(task_engine.js:521)、tickets(signoff_governance.js:498)、vehSaveDraftExit(operations.js:769) …… `

## 8. 测试锁定层摘要

| 测试文件 | 用例块数 | 锁定关系数（tests 边） | 位置范围 |
|---|---:|---:|---|
| `iteration.mjs` | 130 | 3136 | iteration.mjs:31–14249 |
| `memory-storage.test.mjs` | 8 | 50 | memory-storage.test.mjs:42–391 |
| `review.mjs` | 9 | 45 | review.mjs:26–164 |
| `search-eval.mjs` | 2 | 7 | search-eval.mjs:32–81 |
| `workflows.mjs` | 73 | 556 | workflows.mjs:57–159 |

## 9. Mermaid 全站主链路架构图

```mermaid
flowchart LR
  subgraph MODS["一级模块与侧栏主入口"]
    m_workhub["工作台"]
    m_gov["知识管理"]
    m_train["培训管理"]
  end
  subgraph ROUTES["核心路由（renderers）"]
    r_access["可见范围 (access)"]
    r_ai["AI 搜问 (ai)"]
    r_catalogCfg["目录与标签 (catalogCfg)"]
    r_coach["情景演练 (coach)"]
    r_compare["车型对比 (compare)"]
    r_home["工作台 (home)"]
    r_kbConfig["检索与配置 (kbConfig)"]
    r_kp["知识点与备料 (kp)"]
    r_learn["我的学习 (learn)"]
    r_lib["知识中心 (lib)"]
    r_manage["知识库管理 (manage)"]
    r_models["车型库 (models)"]
    r_mySignoff["我的必签 (mySignoff)"]
    r_projects["学习项目 (projects)"]
    r_review["审核发布 (review)"]
    r_signoff["必签管理 (signoff)"]
    r_stats["学情与效果 (stats)"]
    r_storeCoach["门店辅导 (storeCoach)"]
    r_tasks["任务中心 (tasks)"]
    r_ticket["反馈与工单 (ticket)"]
    r_trainConfig["培训配置 (trainConfig)"]
    r_trainHome["培训总览 (trainHome)"]
    r_vehAdmin["车型与竞品 (vehAdmin)"]
  end
  subgraph STORES["核心数据存储（db.*）"]
    s_docs["db.docs"]
    s_review["db.review"]
    s_vehicles["db.vehicles"]
    s_vehicleFieldTemplates["db.vehicleFieldTemplates"]
    s_vehicleTemplates["db.vehicleTemplates"]
    s_knowledgeTemplates["db.knowledgeTemplates"]
    s_customTemplates["db.customTemplates"]
    s_tagTrees["db.tagTrees"]
    s_dirRules["db.dirRules"]
    s_dicts["db.dicts"]
    s_kps["db.kps"]
    s_projects["db.projects"]
    s_tasks["db.tasks"]
    s_customTrainTypes["db.customTrainTypes"]
    s_indicators["db.indicators"]
  end
  m_workhub --> r_ai
  m_workhub --> r_coach
  m_workhub --> r_compare
  m_workhub --> r_home
  m_workhub --> r_learn
  m_workhub --> r_lib
  m_workhub --> r_models
  m_workhub --> r_mySignoff
  m_gov --> r_access
  m_gov --> r_catalogCfg
  m_gov --> r_kbConfig
  m_gov --> r_manage
  m_gov --> r_review
  m_gov --> r_signoff
  m_gov --> r_ticket
  m_gov --> r_vehAdmin
  m_train --> r_kp
  m_train --> r_projects
  m_train --> r_stats
  m_train --> r_storeCoach
  m_train --> r_trainConfig
  m_train --> r_trainHome
  r_access -->|读取| s_docs
  r_catalogCfg -->|读取| s_docs
  r_catalogCfg -->|读取| s_knowledgeTemplates
  r_catalogCfg -->|读取| s_review
  r_catalogCfg -->|读写| s_tagTrees
  r_catalogCfg -->|读取| s_dirRules
  r_coach -->|读取| s_kps
  r_compare -->|读写| s_vehicles
  r_compare -->|读写| s_dicts
  r_compare -->|读取| s_vehicleTemplates
  r_home -->|读取| s_tasks
  r_home -->|读取| s_kps
  r_home -->|读取| s_projects
  r_home -->|读取| s_docs
  r_kbConfig -->|读取| s_docs
  r_kbConfig -->|读取| s_knowledgeTemplates
  r_kbConfig -->|读取| s_dicts
  r_kp -->|读取| s_docs
  r_kp -->|读写| s_kps
  r_kp -->|读取| s_projects
  r_kp -->|读取| s_review
  r_learn -->|读取| s_projects
  r_learn -->|读取| s_kps
  r_lib -->|读取| s_docs
  r_manage -->|读取| s_knowledgeTemplates
  r_manage -->|读取| s_docs
  r_manage -->|读取| s_review
  r_manage -->|读取| s_dirRules
  r_models -->|读写| s_dicts
  r_models -->|读写| s_vehicles
  r_models -->|读取| s_vehicleTemplates
  r_models -->|读取| s_docs
  r_mySignoff -->|读取| s_docs
  r_projects -->|读取| s_kps
  r_projects -->|读取| s_projects
  r_review -->|读取| s_knowledgeTemplates
  r_review -->|读取| s_docs
  r_review -->|读取| s_review
  r_review -->|读取| s_dirRules
  r_signoff -->|读取| s_docs
  r_stats -->|读取| s_kps
  r_stats -->|读取| s_projects
  r_stats -->|读取| s_docs
  r_storeCoach -->|读写| s_kps
  r_tasks -->|读写| s_tasks
  r_ticket -->|读写| s_docs
  r_ticket -->|读取| s_tasks
  r_trainConfig -->|读取| s_dicts
  r_trainConfig -->|读取| s_indicators
  r_trainHome -->|读取| s_kps
  r_trainHome -->|读取| s_projects
  r_trainHome -->|读取| s_tasks
  r_trainHome -->|读取| s_docs
  r_vehAdmin -->|读写| s_dicts
  r_vehAdmin -->|读写| s_vehicles
  r_vehAdmin -->|读取| s_vehicleTemplates
  s_vehicleTemplates -. 双轨 .-> s_vehicleFieldTemplates
  s_knowledgeTemplates -. 双轨 .-> s_customTemplates
```

## 10. 当前自动吹哨检出摘要（5 类坏味道）

> 由 `scripts/check-impact-graph.mjs` 同源检查器在构建时运行生成。默认退出码 0（存量治理期巡检用）；传 `--strict` 时存在 P0 则退出码非 0。

| 类别 | P0 | P1 | P2 | 小计 | 检查重点 |
|---|---:|---:|---:|---:|---|
| `dead-wiring` | 0 | 0 | 0 | 0 | 死按钮 / 死表单 / 无效路由 / guardAction 僵尸动作名 |
| `shell-config` | 0 | 0 | 0 | 0 | 空壳配置（写入配置但业务运行时零消费）、僵尸子字典、版本闭环断裂、仅模拟推送 |
| `dual-track` | 0 | 2 | 0 | 2 | 双轨并行表、三处重叠配置入口、BASE_CATALOG/状态硬编码、旧字段水合双轨 |
| `perm-split` | 0 | 0 | 0 | 0 | 权限裸奔（无函数层与入口守卫的写函数）、UI 与函数档位分裂、同域配置页/动作权限分裂 |
| `code-hazards` | 0 | 0 | 0 | 0 | 字段错配（v.model）、硬编码答案索引（ABC[q.ans]）、渲染期改写 db.actor、用户文案英文黑话 |
| **合计** | **0** | **2** | **0** | **2** | 详见下方明细与 `--json` 输出 |

### 10.1 P0 告警清单（共 0 条）


### 10.2 P1 告警清单（共 2 条）

- **[dual-track / store-split]** `kp_projects.js:2342` — 门店辅导数据分散在三张并行表：db.storeCases、db.storeCoaching、db.coaching，门店字段缺乏强外键关联，依赖推断函数兜底。
- **[dual-track / schema-hydration-track]** `structure_rules.js:144` — 知识正文双轨水合：历史 docs 旧字段（tplData/steps/answer/say/redline）与 canonical blocks 通过 resolvedDocBlocks、extractFieldsFromBlocks 双向兼容转换，切换模板/导入易残留。

> P2 共 0 条（含 7 个僵尸守卫名与面向用户黑话等），完整列表请运行 `node 开发源码/scripts/check-impact-graph.mjs` 或加 `--json` 查看。

