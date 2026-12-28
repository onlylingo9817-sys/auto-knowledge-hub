# 「知识与培训」影响依赖图谱（Impact Graph）总览

> **本文件由 `开发源码/scripts/build-impact-graph.mjs` 自动生成，请勿手工编辑。**
>
> 定位：改动任何页面 / Tab / 动作 / 表单 / `db.*` 表或字段 / 权限守卫前，先用本图谱与 `impact.mjs` 查询上下游影响面，并用 `check-impact-graph.mjs` 做 5 类坏味道体检。
>
> 源码内容指纹：`bf40408d8be5e1f94e569e2ed9dbc873`（确定性生成，不含时间戳；扫描文件 25 个业务 JS + 4 个测试文件，未执行 build、未修改任何业务代码）。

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

- 节点总数：**4093**；边总数：**20327**（每条边均携带精确 `file` / `line`，`lines` 记录合并后的多处行号）。
- 函数总数：**1448**（其中弹窗/抽屉打开函数 **136** 个）；渲染路由 **44** 个；一级模块 **3** 个。

| 节点类型 | 数量 | 含义 |
|---|---:|---|
| `action` | 792 | UI 动作（data-a / btn / mini） |
| `constant` | 17 | DEFAULT_* 等常量 |
| `field` | 1243 | 子字段 / 嵌套字典路径 |
| `file` | 29 | 源码/测试文件 |
| `form` | 138 | 表单提交（data-f） |
| `function` | 1312 | 普通函数 |
| `modal` | 136 | 弹窗 / 抽屉函数（与函数同 ID 命名空间 fn:<name>） |
| `module` | 3 | 一级模块（TOP_MODULES） |
| `permission` | 2 | 权限守卫函数（maySeePage / guardAction） |
| `route` | 44 | 路由页面（renderers） |
| `storage` | 17 | localStorage 键 |
| `store` | 83 | 顶层数据表（db.<store>） |
| `subtab` | 108 | 页内子 Tab / 子视图 |
| `test` | 169 | 测试用例块 |

| 边类型 | 数量 | 含义 |
|---|---:|---|
| `calls` | 6586 | 函数间调用 |
| `contains` | 1748 | 包含关系（模块→侧栏路由、路由→子 Tab、文件→定义项） |
| `controlled-by` | 107 | 子 Tab 由对应动作控制 |
| `dual-track` | 11 | 双轨表关联提醒 |
| `guards` | 337 | 权限守卫约束（maySeePage / guardAction） |
| `handles` | 962 | 事件处理分发（动作/表单 → 下游函数） |
| `initializes` | 5 | 默认值常量初始化数据表 |
| `navigates` | 95 | 路由跳转（nav / go / changePage） |
| `opens` | 254 | 打开弹窗/抽屉（调用方 → 弹窗函数） |
| `reads` | 4662 | 读取数据表/字段/localStorage |
| `renders` | 333 | 渲染实现（路由/子 Tab → 渲染/面板函数） |
| `tests` | 2513 | 测试锁定（测试块 → 路由/动作/表单/表/字段/函数） |
| `ui-action` | 1079 | 界面产出动作（容器函数 → 动作） |
| `ui-form` | 135 | 界面产出表单（容器函数 → 表单） |
| `writes` | 1500 | 写入数据表/字段/localStorage（赋值/突变方法/Object.assign/delete） |

## 2. 一级模块 → 侧栏分组 → 菜单/隐藏页 → 子 Tab 树

### 工作台（`workhub` · 默认首页 `home` · data.js:3762）

- **侧栏分组：查与比**
  - **工作台** (`home` → `home()`) — shell.js:398；可见性 `true` (`all`)；侧栏分组「查与比」
    - 子 Tab：示例指标维护 (`roiTab=slots` · roi_plan.js:324)
    - 子 Tab：按门店对照 (`roiTab=store` · roi_plan.js:324)
    - 子 Tab：按专题对照 (`roiTab=topic` · roi_plan.js:324)
    - 子 Tab：按省份汇总 (`docReadView=province` · stats_views.js:780)
    - 子 Tab：已读人员明细 (`docReadView=read` · stats_views.js:780)
    - 子 Tab：按门店汇总 (`docReadView=store` · stats_views.js:780)
    - 子 Tab：未读人员名单 (`docReadView=unread` · stats_views.js:780)
    - 子 Tab：教室与工位 (`resKind=classroom` · roi_plan.js:901)
    - 子 Tab：试驾培训车 (`resKind=vehicle` · roi_plan.js:901)
    - 子 Tab：场景课程与晨会 (`trSub=courses` · training.js:991)
    - 子 Tab：学员演练点评 (`trSub=review` · training.js:991)
    - 子 Tab：全部 (`pubTab=all` · train_pages.js:1122)
    - 子 Tab：首页推荐位 (`pubTab=feat` · train_pages.js:1122)
    - 子 Tab：已上架 (`pubTab=on` · train_pages.js:1122)
    - …… 其余 3 个子视图略（见 JSON）
  - **AI 搜问** (`ai` → `chat()`) — read.js:512；可见性 `true` (`all`)；侧栏分组「查与比」
  - **知识中心** (`lib` → `library()`) — read.js:356；可见性 `true` (`all`)；侧栏分组「查与比」
  - **车型库** (`models` → `catalog()`) — operations.js:3871；可见性 `true` (`all`)；侧栏分组「查与比」
    - 子 Tab：竞品对标 (`vehTab=comp` · operations.js:3714)
    - 子 Tab：选装与试驾 (`vehTab=delivery` · operations.js:3714)
    - 子 Tab：关联知识与 KP (`vehTab=kb` · operations.js:3714)
    - 子 Tab：卖点与话术 (`vehTab=sell` · operations.js:3714)
    - 子 Tab：维保与备件 (`vehTab=service` · operations.js:3714)
    - 子 Tab：版型与参数 (`vehTab=spec` · operations.js:3714)
  - **车型对比** (`compare` → `compare()`) — operations.js:4416；可见性 `true` (`all`)；侧栏分组「查与比」
    - 子 Tab：内部视角 <button type="button" cla… (`cmpViewMode=internal` · operations.js:4600)
    - 子 Tab：可对客视角 (`cmpViewMode=public` · operations.js:4601)
- **侧栏分组：学与练**
  - **情景演练** (`coach` → `coachingPage()`) — coach.js:59；可见性 `true` (`all`)；侧栏分组「学与练」
  - **我的必签** (`mySignoff` → `mySignoffPage()`) — signoff_governance.js:301；可见性 `true` (`all`)；侧栏分组「学与练」
  - **我的学习** (`learn` → `learning()`) — training.js:150；可见性 `true` (`all`)；侧栏分组「学与练」
    - 子 Tab：进行中 (`learnProjFilter=active` · training.js:293)
    - 子 Tab：全部 (`learnProjFilter=all` · training.js:293)
    - 子 Tab：已结业/截止 (`learnProjFilter=done` · training.js:293)
    - 子 Tab：审批/候补 (`learnProjFilter=pending` · training.js:293)
    - 子 Tab：全部概览 (`learnTab=all` · training.js:318)
    - 子 Tab：今日待办 (`learnTab=todo` · training.js:319)
    - 子 Tab：我的项目 (`learnTab=projects` · training.js:320)
    - 子 Tab：必修与错题 (`learnTab=courses` · training.js:321)
    - 子 Tab：能力档案 (`learnTab=profile` · training.js:322)
    - 子 Tab：全部 (`learnCourseFilter=all` · training.js:376)
    - 子 Tab：已通过 (`learnCourseFilter=passed` · training.js:376)
    - 子 Tab：待学 (`learnCourseFilter=pending` · training.js:376)
- **侧栏分组：待办**
  - **任务中心** (`tasks` → `taskCenterPage()`) — task_center.js:131；可见性 `true` (`all`)；侧栏分组「待办」
    - 子 Tab：待我处理 (`taskTab=mine` · task_center.js:144)
    - 子 Tab：我发起与关注 (`taskTab=follow` · task_center.js:145)
    - 子 Tab：已闭环 (`taskTab=done` · task_center.js:146)
- **隐藏/子页路由（不在左侧主菜单直接列出，按 moduleOfPage 归属本模块）**：
  - **模拟交付实操** (`check` → `checklist()`) — operations.js:4628；可见性 `true` (`all`)；侧栏分组「查与比」
  - **场景训练** (`course` → `coursePage()`) — training.js:393；可见性 `true` (`all`)；侧栏分组「学与练」
  - **知识详情** (`detail` → `article()`) — read.js:493；可见性 `true` (`all`)；侧栏分组「查与比」
  - **我的收藏** (`fav` → `library()`) — read.js:356；可见性 `true` (`all`)；侧栏分组「查与比」
  - **演示指南** (`guide` → `guide()`) — shell.js:421；可见性 `true` (`all`)；侧栏分组「查与比」
  - **消息中心** (`inbox` → `inbox()`) — shell.js:418；可见性 `true` (`all`)；侧栏分组「查与比」
  - **方案说明** (`plan` → `planPage()`) — shell.js:419；可见性 `isHQ()` (`hq`)；侧栏分组「查与比」
  - **最近浏览** (`recent` → `library()`) — read.js:356；可见性 `true` (`all`)；侧栏分组「查与比」
  - **搜索结果** (`search` → `library()`) — read.js:356；可见性 `true` (`all`)；侧栏分组「查与比」
  - **服务排查** (`trouble` → `trouble()`) — tools.js:2；可见性 `true` (`all`)；侧栏分组「查与比」
  - **业务专区** (`zone` → `library()`) — read.js:356；可见性 `true` (`all`)；侧栏分组「查与比」

### 知识管理（`gov` · 默认首页 `manage` · data.js:3762）

- - **可见范围** (`access` → `accessPage()`) — visibility.js:417；可见性 `isOwner()||isManager()||isRegional()` (`custom`)
-   - 子 Tab：岗位 × 地区透视矩阵 (`sub=matrix` · visibility.js:419)
-   - 子 Tab：资料与对外发布 (`sub=scope` · visibility.js:419)
- - **目录与标签** (`catalogCfg` → `catalogCfgPage()`) — train_pages.js:492；可见性 `isHQ()` (`hq`)
-   - 子 Tab：目录管理 (`dirTab=dirs` · train_pages.js:881)
-   - 子 Tab：自定义标签 (`dirTab=tags` · train_pages.js:882)
-   - 子 Tab：岗位权限反查 (`dirTab=pos` · train_pages.js:883)
- - **检索与配置** (`kbConfig` → `kbConfigPage()`) — train_pages.js:1976；可见性 `isHQ()` (`hq`)
-   - 子 Tab：知识模板配置 (`kbCfgSub=knowTpl` · train_pages.js:1979)
-   - 子 Tab：AI 语料与检索评测 (`kbCfgSub=searchCfg` · train_pages.js:1980)
-   - 子 Tab：车型中台映射与能源字典 (`kbCfgSub=vehTpl` · train_pages.js:1981)
- - **知识库管理** (`manage` → `desk()`) — manage.js:74；可见性 `isOwner()` (`owner`)
-   - 子 Tab：低覆盖 (`readFilter=low` · manage.js:118)
-   - 子 Tab：零浏览沉睡文档 (`readFilter=zero` · manage.js:118)
-   - 子 Tab：card (`layout=card` · manage.js:119)
-   - 子 Tab：table (`layout=table` · manage.js:119)
- - **审核发布** (`review` → `desk()`) — manage.js:74；可见性 `isOwner()` (`owner`)
- - **必签管理** (`signoff` → `signoffPage()`) — signoff_governance.js:332；可见性 `isOwner()||isManager()||isRegional()` (`custom`)
- - **反馈与工单** (`ticket` → `tickets()`) — signoff_governance.js:471；可见性 `isHQ()||isManager()||isRegional()||isExpert()` (`custom`)
- - **车型与竞品** (`vehAdmin` → `vehAdminPage()`) — operations.js:3956；可见性 `isOwner()` (`owner`)
-   - 子 Tab：自家车型档案 (`vehAdminTab=own` · operations.js:3965)
-   - 子 Tab：竞品对标 (`vehAdminTab=comp` · operations.js:3966)
- **隐藏/子页路由（不在左侧主菜单直接列出，按 moduleOfPage 归属本模块）**：
  - **AI 导入竞品** (`cmpAiImport` → `cmpAiImportPage()`) — operations.js:5606；可见性 `isOwner()` (`owner`)
  - **编辑竞品对标** (`cmpEdit` → `cmpEditPage()`) — operations.js:5587；可见性 `isOwner()` (`owner`)
  - **全局设置** (`config` → `configPage()`) — train_pages.js:2079；可见性 `isHQ()` (`hq`)
    - 子 Tab：自动化任务流转规则 (`cfgSub=taskRules` · train_pages.js:2082)
    - 子 Tab：系统状态与角色权限概览 (`cfgSub=data` · train_pages.js:2083)
  - **编辑知识** (`edit` → `editor()`) — manage.js:1440；可见性 `isOwner()` (`owner`)
    - 子 Tab：文档属性 <button type="button" cla… (`edRightTab=props` · manage.js:1640)
    - 子 Tab：审核意见 (`edRightTab=comments` · manage.js:1641)
  - **参数字段管理** (`vehTplMgr` → `vehTplMgrPage()`) — operations.js:6764；可见性 `isOwner()` (`owner`)
    - 子 Tab：全部 (`fieldDictVt=all` · operations.js:6779)
    - 子 Tab：纯电 BEV (`fieldDictVt=bev` · operations.js:6779)
    - 子 Tab：增程 EREV (`fieldDictVt=erev` · operations.js:6779)
    - 子 Tab：燃油 ICE (`fieldDictVt=ice` · operations.js:6779)
    - 子 Tab：性能版 (`fieldDictVt=perf` · operations.js:6779)
    - 子 Tab：全部通用 (`fieldDictVt=universal` · operations.js:6779)
    - 子 Tab：全部 (`fieldDictSrc=all` · operations.js:6781)
    - 子 Tab：全部 (`fieldDictScope=all` · operations.js:6782)
    - 子 Tab：车系共性 (`fieldDictScope=series` · operations.js:6782)
    - 子 Tab：按版型配置 (`fieldDictScope=trim` · operations.js:6782)

### 培训管理（`train` · 默认首页 `trainHome` · data.js:3762）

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
-   - 子 Tab：上架发布队列 (`kpView=publish` · kp_projects.js:306)
- - **学习项目** (`projects` → `projectsPage()`) — kp_projects.js:1186；可见性 `isOwner()||isManager()||isRegional()` (`custom`)
-   - 子 Tab：认证内训师 (`resTab=lecturers` · roi_plan.js:554)
-   - 子 Tab：年度计划与预算 (`resTab=plan` · roi_plan.js:554)
-   - 子 Tab：教室与试驾车 (`resTab=resources` · roi_plan.js:554)
- - **学情与效果** (`stats` → `statsPage()`) — kp_projects.js:1715；可见性 `isHQ()||isManager()||isRegional()||isExpert()` (`custom`)
-   - 子 Tab：全部活跃知识点 (`statKpFilter=active` · kp_projects.js:1768)
-   - 子 Tab：最薄弱 Top (`statKpFilter=weak` · kp_projects.js:1769)
-   - 子 Tab：训战 ROI 对照 (`statSub=roi` · kp_projects.js:1799)
-   - 子 Tab：对比全国均值 (`radarBase=national` · kp_projects.js:1927)
-   - 子 Tab：全部 (`statCorpusQuad=all` · kp_projects.js:1930)
-   - 子 Tab：标杆示范 (`statCorpusQuad=benchmark` · kp_projects.js:1930)
-   - 子 Tab：待复核误判 (`statCorpusQuad=reviewing` · kp_projects.js:1930)
-   - 子 Tab：按掌握度 (`statPplRank=mastery` · kp_projects.js:1930)
-   - 子 Tab：按实战能力分 (`statPplRank=practice` · kp_projects.js:1930)
-   - 子 Tab：知识运营通晒 (`statSub=kbops` · kp_projects.js:1945)
-   - 子 Tab：按知识点 (`statSub=kp` · kp_projects.js:1945)
-   - 子 Tab：项目效果走势 (`statSub=effect` · kp_projects.js:1949)
- - **门店辅导** (`storeCoach` → `storeCoachPage()`) — training.js:680；可见性 `isOwner()||isManager()||isRegional()` (`custom`)
-   - 子 Tab：入店辅导档案 (`scMain=coach` · training.js:691)
-   - 子 Tab：日常带教与晨会 (`scMain=daily` · training.js:692)
-   - 子 Tab：卡片 (`caseView=card` · training.js:775)
-   - 子 Tab：表格 (`caseView=table` · training.js:775)
-   - 子 Tab：30 天入店辅导 (`scTab=cases` · training.js:798)
-   - 子 Tab：巡店随手记 (`scTab=logs` · training.js:798)
- - **培训配置** (`trainConfig` → `trainConfigPage()`) — train_pages.js:1998；可见性 `isHQ()` (`hq`)
- - **培训总览** (`trainHome` → `trainHomePage()`) — train_pages.js:891；可见性 `isOwner()||isManager()||isRegional()` (`custom`)
-   - 子 Tab：总览与待办 (`thMain=home` · train_pages.js:918)
-   - 子 Tab：课题池 (`thMain=topics` · train_pages.js:919)
- **隐藏/子页路由（不在左侧主菜单直接列出，按 moduleOfPage 归属本模块）**：
  - **智能出题工作台** (`kpAiGen` → `kpAiGenPage()`) — train_ai.js:572；可见性 `isOwner()` (`owner`)
  - **新建学习项目** (`projectForm` → `projectFormPage()`) — train_pages.js:1602；可见性 `isHQ()` (`hq`)
  - **上架发布** (`publish` → `publishPage()`) — train_pages.js:1125；可见性 `isOwner()` (`owner`)
  - **课题池** (`topics` → `topicsPage()`) — train_pages.js:988；可见性 `isOwner()||isManager()||isRegional()` (`custom`)
  - **门店日常带教** (`training` → `training()`) — training.js:1005；可见性 `isOwner()||isManager()||isRegional()` (`custom`)

## 3. 弹窗与抽屉索引（open*Modal / *Modal / open*Drawer）

> 弹窗函数与函数共用节点 ID `fn:<函数名>`（节点 `type` 为 `modal`），下表列出函数位置、标题、内部表单与触发动作。

| 弹窗/抽屉函数 | 标题 | 位置 | 内部表单 (data-f) | 上游动作 (case 直达/间接) |
|---|---|---|---|---|
| `recordCoach` | 历史演练 | coach.js:132 | `coachReply` | `recordCoach` |
| `copyText` | 长按或选中文本复制 | events.js:1 | - | `compCopyScript`, `copy` |
| `customer` | 对客展示 | events.js:5 | - | `customer`, `showCompare` |
| `globalSearch` | ⌘K 全局速搜（支持双模检索与过期拦截） | events.js:8 | - | `find` |
| `archive` | 确认归档 | events.js:17 | - | `archive` |
| `handle` | handle | events.js:33 | `editProjTpl`, `saveCoachSummary`, `saveVehicleBase` | (函数内打开) |
| `openIngest` | Ingest | ingest.js:25 | - | `newModalDemoCsv`, `replaceImportedFile` |
| `renderLinkerModal` | renderLinker | kp_projects.js:457 | - | `lkPage` |
| `newKpModal` | 新增知识点 | kp_projects.js:556 | `addKp` | `newKpModal` |
| `editKpModal` | 编辑知识点 · | kp_projects.js:573 | `saveEditKp` | `editKpModal`, `editKpSubModal` |
| `newDiagQModal` | newDiagQ | kp_projects.js:610 | `addDiagQ` | `editDiagQ`, `newDiagQModal` |
| `manageClassesModal` | 管理班次 · | kp_projects.js:827 | `classAdd`, `classCapSave`, `classRename` | `manageClassesModal` |
| `renderBatchAssignModal` | renderBatchAssign | kp_projects.js:1087 | `batchAssignSubmit` | (函数内打开) |
| `newRemModal` | 指派补训任务（人 × 知识点） | kp_projects.js:1355 | `addRem` | `newRemForPerson`, `newRemModal` |
| `closeProjModal` | 项目结项与调优 · | kp_projects.js:1391 | `closeProject` | `closeProjModal` |
| `viewProjectDetail` | 学习项目详情 · | kp_projects.js:1398 | - | `viewProjDetail` |
| `openDiagModal` | Diag | kp_projects.js:1432 | `submitDiag` | `fixMistake`, `openDiag`, `openDocQuiz`, `openSignQuiz`, `startDiagForPerson` |
| `openMistakesModal` | 错题本单题自测巩固 | kp_projects.js:1475 | - | `ackStaleMistake`, `openMistakes`, `pickMistakeOpt`, `revealMistakeOne`, `submitMistakeRetry` |
| `openPersonModal` | Person | kp_projects.js:1645 | - | `openPerson`, `personRadarBase` |
| `delKpModal` | delKp | kp_projects.js:1982 | - | `delKpModal`, `kpDelModal`, `promptDeleteKp` |
| `openDelKpModal` | DelKp | kp_projects.js:2001 | - | (函数内打开) |
| `bulkMoveModal` | 批量迁移归属目录（ | manage.js:139 | `bulkMove` | `bulkMoveModal` |
| `openTemplateGalleryModal` | 套用知识模板 | manage.js:190 | - | `openTemplateGallery` |
| `openSlimImportModal` | SlimImport | manage.js:246 | - | `openImportModal` |
| `renderNewKnowledgeModal` | 导入文件 / 飞书（仅预览） | manage.js:274 | - | `newModalMode`, `newModalRemoveAtt`, `pickNewAuthority`, `pickNewTpl` |
| `edit` | 已归档知识不可直接编辑 | manage.js:560 | - | `createWithTpl`, `edit`, `newQa`, `restore`, `restoreArchived` |
| `renderUnifiedPreviewModal` | 预览 · | manage.js:916 | - | `probeAddSimQ`, `pvProofIdx`, `pvTab`, `pvViewport` |
| `renderSwitchTypeModal` | renderSwitchType | manage.js:1050 | - | (函数内打开) |
| `openApplyTypeSkeletonModal` | 套用知识类型骨架（覆盖整个编辑框） | manage.js:1140 | - | `openApplyTypeSkeletonModal` |
| `exemptPiiModal` | 说明为示例数据并放行 | manage.js:1297 | `exemptPii` | `exemptPiiPrompt` |
| `openRevDiffDrawer` | 左右对照改动比对 · v | manage.js:1415 | - | `openRevDiffDrawer` |
| `openRevImpactDrawer` | 下游影响范围 · 共 | manage.js:1421 | - | `openRevImpactDrawer` |
| `newFolderModal` | 新增二级知识目录 | manage.js:1757 | `addFolder` | `newFolderInParent`, `newFolderModal` |
| `preflight` | preflight | manage.js:1777 | - | `pfAcceptCars`, `pfNarrowInternal`, `preflight` |
| `audit` | 审核发布 · KB- | manage.js:1974 | - | `advanceApprovalStep`, `audit`, `saveAuditComment`, `switchReviewerIdentity` |
| `decide` | 发布成功 · 后续任务 | manage.js:2029 | - | `publish`, `reject` |
| `versions` | 版本记录 · KB- | manage.js:2099 | - | `versions` |
| `feedback` | 提交反馈 / 搜问盲区 / 合规举报 | manage.js:2110 | `feedback` | `dislike`, `fb`, `gap`, `serviceTicket`, `trainFeedback` |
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
| `openVehCalloutDrawer` | VehCallout | operations.js:3359 | - | `vehOpenCallout` |
| `openVehTimelineDrawer` | VehTimeline | operations.js:3364 | - | `vehOpenTimeline` |
| `openVehSourceDrawer` | VehSource | operations.js:3369 | - | `vehPreviewSrc` |
| `openVehQuickRedlineModal` | VehQuickRedline | operations.js:3378 | - | `vehQuickRedline` |
| `openVehTplSettingModal` | VehTplSetting | operations.js:3422 | - | `vehTplSetting`, `vehTplSettingTab` |
| `blockForm` | blockForm | operations.js:4648 | `block` | `handoff`, `resolveTask` |
| `openCompAiImportModal` | CompAiImport | operations.js:4996 | - | `compAiImport`, `compBackToStep1` |
| `delCompTrimPrompt` | 确认删除竞品版型 | operations.js:5153 | - | `compTrimDel` |
| `openCompEditModal` | CompEdit | operations.js:5197 | - | `compEdit`, `compNew` |
| `promptDeleteCompetitor` | promptDeleteCompetitor | operations.js:5965 | - | `compDelete` |
| `openVehAnchorModal` | VehAnchor | operations.js:6363 | - | `vehAnchorModal` |
| `openL1OverrideModal` | L1Override | operations.js:6383 | - | `vehL1OverrideModal` |
| `openL2FieldModal` | L2Field | operations.js:6480 | - | `vehL2EditModal` |
| `openAddL3FieldModal` | AddL3Field | operations.js:6515 | - | `vehAddL3FieldModal` |
| `openL3RowEditModal` | L3RowEdit | operations.js:6613 | `saveL3RowEdit` | `vehL3EditRow`, `vehL3RowEdit` |
| `openL3RowDeleteModal` | L3RowDelete | operations.js:6661 | - | `vehL3DelRow`, `vehL3RowDel` |
| `openFieldTplMgrModal` | FieldTplMgr | operations.js:6683 | - | `vehFieldTplMgr` |
| `cityNoteModal` | 添加城市贴士 | read.js:462 | `addCityNote` | `addCityNote` |
| `jsonView` | 结构化知识 · KB- | read.js:518 | - | `json` |
| `openFlowchartDesigner` | 可视化流程图编辑 | rich.js:545 | - | (函数内打开) |
| `richAction` | 身份预览 · 当前草稿 | rich.js:1000 | - | (函数内打开) |
| `promptDeleteRoiSlot` | promptDeleteRoiSlot | roi_plan.js:1001 | - | `roiDelSlot` |
| `promptDeleteLecturer` | promptDeleteLecturer | roi_plan.js:1243 | - | `lecDelete` |
| `promptDeleteResource` | promptDeleteResource | roi_plan.js:1281 | - | `resDelete` |
| `promptDeleteSchedule` | promptDeleteSchedule | roi_plan.js:1315 | - | `planDelSchedule` |
| `openSignQuizPrompt` | 签收完成 · 随堂小测巩固 | signoff_governance.js:57 | - | (函数内打开) |
| `openSignRead` | SignRead | signoff_governance.js:70 | `submitTaskSignoff` | `notice`, `openSignRead` |
| `openSignCreateModal` | SignCreate | signoff_governance.js:146 | - | `openSignCreate` |
| `openAssignTicketModal` | 指派工单负责人 · # | signoff_governance.js:421 | `assignTicketSave` | `assignTicketModal` |
| `feishuDigestModal` | 飞书待办反馈摘要预览 | signoff_governance.js:456 | - | `feishuDigest` |
| `newTopicModal` | 提报新培训课题 | signoff_governance.js:514 | `addTopic` | `newTopicModal` |
| `openDocReadDrawer` | DocRead | stats_views.js:814 | - | `openDocReadDrawer` |
| `openTaskNewModal` | 新建任务 | task_center.js:257 | `taskNew` | `taskNewModal` |
| `openTaskCompleteModal` | 完成任务 · | task_center.js:287 | `taskComplete` | `taskCompleteModal` |
| `openTaskAssignModal` | 指派任务 · | task_center.js:299 | `taskAssign` | `taskAssignModal` |
| `openTaskDismissModal` | 忽略任务 · | task_center.js:312 | `taskDismiss` | `taskDismissModal` |
| `newPrimaryFolderModal` | 新增一级目录 | train_pages.js:148 | `addPrimaryFolder` | `newPrimaryFolderModal` |
| `openDirImpactModal` | 目录变更影响面预览 · | train_pages.js:176 | - | `dirImpactModal` |
| `openDelFolderModal` | 删除目录影响面确认 · | train_pages.js:193 | `confirmDelFolder` | `delCustomFolder` |
| `renderPosScopePickerModal` | renderPosScopePicker | train_pages.js:267 | - | `ppChannel`, `ppClearAll`, `ppClearQ`, `ppRemoveChip`, `ppSelectAll` |
| `newTagNodeModal` | newTagNode | train_pages.js:402 | `addTagNode` | `newTagChild`, `newTagRoot` |
| `viewOrgPosDirsModal` | viewOrgPosDirs | train_pages.js:478 | - | `viewOrgPosDirs` |
| `viewTopicModal` | viewTopic | train_pages.js:993 | - | `viewTopic` |
| `assignTopicKpModal` | assignTopicKp | train_pages.js:999 | `saveTopicKp` | `assignTopicKpModal`, `topicAdopt`, `topicToQa` |
| `openPushScopeModal` | 配置推送可见范围 · | train_pages.js:1072 | `savePushScope` | `openPushScope` |
| `openSaveProjTplModal` | 将当前项目配置存为可复用模板 | train_pages.js:1436 | `saveProjTpl` | `saveProjTplModal` |
| `newTypeModal` | newType | train_pages.js:2112 | `addTrainType` | `editTrainType`, `newTypeModal` |
| `openNodeKindModal` | NodeKind | train_pages.js:2143 | `saveNodeKind` | `editNodeKindModal`, `newNodeKindModal` |
| `openRelMethodModal` | RelMethod | train_pages.js:2177 | `saveRelMethod` | `editRelMethodModal`, `newRelMethodModal` |
| `newIndicatorModal` | 新增业务评估指标 | train_pages.js:2226 | `addIndicator` | `newIndicatorModal` |
| `editPersonWeakModal` | editPersonWeak | training.js:951 | `savePersonWeakNote` | `delPersonWeakNote`, `editPersonWeakModal` |
| `viewCoachLog` | 入店辅导观察详情 · | training.js:1010 | - | `viewCoachLog` |
| `addCoachLogModal` | addCoachLog | training.js:1018 | `addCoachLog` | `addCoachLogModal`, `coachForPerson`, `editCoachLog` |
| `newCoachCaseModal` | 新建门店 30 天入店辅导档案 | training.js:1076 | `saveNewCoachCase` | `newCoachCaseModal` |
| `addPdcaModal` | addPdca | training.js:1115 | `saveAddPdca` | `addPdcaModal`, `checkToPdca`, `editPdcaModal` |
| `dispatchPdcaModal` | 一键派发补训任务 · | training.js:1140 | `confirmDispatchPdca` | `dispatchPdca` |
| `addWeekReviewModal` | 记录周复盘与更新过程指标 · | training.js:1169 | `saveWeekReview` | `addWeekReviewModal` |
| `coachSummaryModal` | 入店辅导复盘与结项 · | training.js:1194 | `saveCoachSummary` | `coachSummaryModal` |
| `roster` | 学习明细 · | training.js:1214 | - | `roster` |
| `buildCourse` | buildCourse | training.js:1223 | `makeCourse` | `buildCourse`, `renewCourse` |
| `huddle` | ☀️ 门店 10 分钟晨会 · 投屏带教模式（不记个人成绩） | training.js:1284 | - | `huddleVote`, `showSlide` |
| `openDictAddModal` | 新增车身形态字典 | vehicle_tpl.js:97 | `dictAdd` | `dictAddModal` |
| `openVehTplModal` | VehTpl | vehicle_tpl.js:213 | `vehTplSave` | `vehTplEditModal`, `vehTplNewModal` |
| `openTaskRuleEditModal` | 编辑任务规则 · | vehicle_tpl.js:438 | `taskRuleSave` | `taskRuleEditModal` |
| `openKnowTplModal` | 背景与适用范围 | vehicle_tpl.js:515 | `knowTplSave` | `knowTplEditModal`, `knowTplNewModal` |
| `openSearchRuleModal` | SearchRule | vehicle_tpl.js:739 | `searchRuleSave` | `searchRuleEditModal`, `searchRuleNewModal` |
| `roleDialog` | 切换演示身份 | visibility.js:369 | - | `roleDialog` |
| `recallModal` | 🚨 紧急熔断下架 · KB- | visibility.js:397 | `recallDoc` | `recall` |
| `publicEdit` | 制作对外卡片 | visibility.js:481 | `card` | `publicEdit` |
| `cardCheck` | cardCheck | visibility.js:495 | - | `publicAudit`, `withdraw` |
| `grantCourse` | 调整学员与讲义范围 | visibility.js:689 | `grant` | `grant` |
| `openCancelEnrollModal` | 申请取消参训 · | workflow.js:279 | `submitCancelEnroll` | `reqCancelEnroll` |
| `openProjectExamModal` | 项目在线考核 · | workflow.js:319 | `submitProjExam` | `openProjExam` |
| `enrollmentForm` | enrollmentForm | workflow.js:417 | `enrollment` | `assignClass`, `gradeEnroll`, `reassignClass` |
| `submitDiag` | submitDiag | workflow.js:692 | - | (函数内打开) |
| `openLearningPoint` | LearningPoint | workflow.js:759 | - | `openKp` |
| `openAssignReviewModal` | 分派换版复核责任人 · KB- | workflow.js:816 | `assignReviewSave` | `assignReviewModal` |
| `previewLegacy` | 旧版工作区预览 | workspace.js:157 | - | `legacyPreview` |

## 4. 核心 `db.*` 表读写矩阵（按写入方/读取方函数去重）

> “写方”含函数直接写入、表单/动作分支写入；字段级读写已向上汇总到所属 `db.<store>`。完整逐行记录见 `impact-graph.json` 的 `writes` / `reads` 边，或用 `impact.mjs <表名>` 查看。

| 表 (`db.*`) | 中文名 | 业务域 | 写函数数 | 读函数数 | 代表写方（file:line） | 代表读方（file:line） |
|---|---|---|---:|---:|---|---|
| `db._deletedVehicleFieldKeys` | _deletedVehicleFieldKeys | 基础框架与通用状态 | 1 | 5 | deleteUnifiedVehicleField(operations.js:6962) | collectUnifiedVehicleRowDefs(operations.js:2276)<br>deleteUnifiedVehicleField(operations.js:6962)<br>dynamicTrimAddFieldsForVehicle(operations.js:2836)<br>ensureVehicleFieldTemplates(data.js:2491)<br>listUnifiedVehicleFields(data.js:2728) |
| `db._erevSeeded` | _erevSeeded | 基础框架与通用状态 | 1 | 1 | ensureVehicles(operations.js:288) | ensureVehicles(operations.js:287) |
| `db._item23Seeded` | _item23Seeded | 基础框架与通用状态 | 0 | 1 | - | ensureVehicles(operations.js:339) |
| `db._item42R3Migrated` | _item42R3Migrated | 基础框架与通用状态 | 0 | 1 | - | ensureVehicles(operations.js:366) |
| `db._migratedFromV7` | _migratedFromV7 | 基础框架与通用状态 | 1 | 1 | startApp(data.js:3742) | startApp(data.js:3742) |
| `db._yu7gtL2Seeded` | _yu7gtL2Seeded | 基础框架与通用状态 | 1 | 1 | ensureVehicles(operations.js:350) | ensureVehicles(operations.js:349) |
| `db._yu7gtTaglineSeeded` | _yu7gtTaglineSeeded | 基础框架与通用状态 | 1 | 1 | ensureVehicles(operations.js:341) | ensureVehicles(operations.js:340) |
| `db.actor` | actor | 基础框架与通用状态 | 3 | 4 | accessInit(visibility.js:341)<br>rolePermOverviewHtml(train_pages.js:2059)<br>switchActor(visibility.js:384) | acceptWorkspace(workspace.js:62)<br>receiveWorkspace(workspace.js:24)<br>rolePermOverviewHtml(train_pages.js:2057)<br>whoAmI(visibility.js:35) |
| `db.attemptLog` | attemptLog | 基础框架与通用状态 | 7 | 9 | enrollmentChange(workflow.js:519)<br>prepareAssets(workflow.js:40)<br>quiz(training.js:448)<br>recordPractice(workflow.js:610)<br>submitCoach(coach.js:109) | enrollmentAllowed(workflow.js:240)<br>enrollmentChange(workflow.js:519)<br>projectEffectMetrics(kp_projects.js:767)<br>quiz(training.js:448)<br>recordPractice(workflow.js:610) |
| `db.cfg` | 全局运行参数 | 配置中心与系统字典 | 2 | 21 | toggleAi(events.js:282)<br>saveCfg(events.js:2208) | toggleAi(events.js:282)<br>defaultModulesForType(train_pages.js:1227)<br>diagnosticItems(workflow.js:656)<br>feishuDigestModal(signoff_governance.js:466)<br>getReadinessChecks(manage.js:1233) |
| `db.changeEvents` | changeEvents | 自动化任务流转与规则 | 2 | 1 | emitChangeEvent(task_engine.js:294)<br>ensureTaskStore(task_engine.js:4) | emitChangeEvent(task_engine.js:294) |
| `db.classes` | 课程/班次表 | 培训项目、学习与效果 | 3 | 45 | accessInit(visibility.js:357)<br>makeCourse(training.js:1249)<br>saveLinker(kp_projects.js:512) | accessInit(visibility.js:356)<br>audit(manage.js:2011)<br>badgeFor(shell.js:128)<br>classOf(training.js:13)<br>computeDirImpact(train_pages.js:171) |
| `db.coaching` | 情景演练点评记录 | 门店辅导与日常带教 | 1 | 5 | submitCoach(coach.js:100) | coaching(coach.js:3)<br>guardAction(visibility.js:585)<br>kpSignalDiagnosis(corpus_diag.js:255)<br>statsPersonDrillState(stats_views.js:59)<br>submitCoach(coach.js:100) |
| `db.commodityCatalog` | 商品中台车型池 | 基础框架与通用状态 | 1 | 13 | ensureCommodityCatalog(operations.js:228) | applyVehCommoditySync(operations.js:1310)<br>commodityByName(operations.js:238)<br>commodityBySpu(operations.js:235)<br>computeCommoditySyncChanges(operations.js:1238)<br>deleteVehicle(operations.js:1577) |
| `db.competitors` | 竞品对标库 | 车型主数据、参数字段与能源 | 3 | 20 | deleteCompetitor(operations.js:5958)<br>saveCompetitorFromModal(operations.js:5924)<br>toggleCompetitorStatus(operations.js:5941) | cmpPickerOpen(events.js:567)<br>compareWithComp(events.js:383)<br>allCompetitors(operations.js:4671)<br>cmpEditPage(operations.js:5590)<br>compByCol(operations.js:4154) |
| `db.corpusRichProfiles` | corpusRichProfiles | 基础框架与通用状态 | 0 | 2 | - | personTenureInfo(corpus_diag.js:918)<br>statsPersonPageHtml(corpus_diag.js:1136) |
| `db.corpusSignals` | corpusSignals | 基础框架与通用状态 | 4 | 18 | importExternalCorpusJson(corpus_diag.js:633)<br>resolveCorpusDispute(corpus_diag.js:369)<br>saveCorpusSignalIngest(corpus_diag.js:474)<br>submitCorpusDispute(corpus_diag.js:354) | corpusEscalateHq(corpus_diag.js:432)<br>corpusPromoteShowcase(corpus_diag.js:454)<br>corpusSignalsList(corpus_diag.js:204)<br>findCorpusSignal(corpus_diag.js:208)<br>guardAction(visibility.js:620) |
| `db.customFolders` | 自定义二级目录 | 知识库、模板与目录治理 | 2 | 5 | confirmDelFolder(train_pages.js:223)<br>saveNewFolder(manage.js:1764) | catalogCfgPage(train_pages.js:575)<br>catalogTree(data.js:451)<br>confirmDelFolder(train_pages.js:216)<br>openDelFolderModal(train_pages.js:195)<br>saveNewFolder(manage.js:1764) |
| `db.customPrimaryFolders` | 自定义一级目录 | 知识库、模板与目录治理 | 1 | 2 | saveNewPrimaryFolder(train_pages.js:154) | catalogTree(data.js:452)<br>saveNewPrimaryFolder(train_pages.js:154) |
| `db.customTemplates` | 自定义目录模板表 | 知识库、模板与目录治理 | 2 | 4 | ensureCustomTemplates(data.js:764)<br>saveAsDirTemplate(manage.js:234) | applyTemplateFromGallery(manage.js:211)<br>ensureCustomTemplates(data.js:765)<br>openTemplateGalleryModal(manage.js:194)<br>saveAsDirTemplate(manage.js:234) |
| `db.customTrainTypes` | 历史自定义培训类型表 | 培训项目、学习与效果 | 2 | 4 | delTrainType(events.js:847)<br>addTrainType(train_pages.js:2125) | delTrainType(events.js:847)<br>addTrainType(train_pages.js:2125)<br>ensureTrainDicts(data.js:1619)<br>prepareAssets(workflow.js:33) |
| `db.diagQuestions` | 诊断题库 | 知识点、题库与演练备料 | 12 | 57 | confirmAllKpQs(events.js:886)<br>confirmKpQ(events.js:880)<br>confirmPaperPendingQs(events.js:1430)<br>unbindKpQ(events.js:1335)<br>addDiagQ(kp_projects.js:622) | confirmAllKpQs(events.js:886)<br>confirmKpQ(events.js:879)<br>confirmPaperPendingQs(events.js:1429)<br>pickMistakeOpt(events.js:1704)<br>submitMistakeRetry(events.js:1735) |
| `db.dicts` | 全局字典集合 | 配置中心与系统字典 | 14 | 32 | delTrainType(events.js:848)<br>addTrainType(train_pages.js:2126)<br>delNodeKind(train_pages.js:2173)<br>delRelMethod(train_pages.js:2205)<br>delSearchRule(vehicle_tpl.js:798) | delTrainType(events.js:849)<br>addTrainType(train_pages.js:2127)<br>applyPfType(train_pages.js:1492)<br>catalog(operations.js:3880)<br>commodityPreviewHtml(operations.js:1057) |
| `db.dirRules` | 目录权限与审批规则表 | 知识库、模板与目录治理 | 11 | 26 | setDirFlow(events.js:1183)<br>setDirViewScope(events.js:1198)<br>toggleDirCoOwner(events.js:1178)<br>toggleDirReviewRole(events.js:1190)<br>confirmPosScopePicker(train_pages.js:384) | setDirFlow(events.js:1183)<br>setDirViewScope(events.js:1197)<br>toggleDirCoOwner(events.js:1177)<br>toggleDirDefScene(events.js:1203)<br>toggleDirReviewRole(events.js:1188) |
| `db.dislikes` | dislikes | 基础框架与通用状态 | 1 | 2 | dislike(events.js:84) | dislike(events.js:85)<br>articleBodyHtml(read.js:487) |
| `db.docs` | 知识文档主表 | 知识库、模板与目录治理 | 8 | 53 | accessInit(visibility.js:342)<br>cascadeVehicleName(operations.js:1587)<br>confirmDelFolder(train_pages.js:221)<br>decide(manage.js:2071)<br>deleteVehicle(operations.js:1563) | aiGenDrillScript(events.js:258)<br>newDrillAiModal(events.js:249)<br>pfOpenAiWorkbench(events.js:140)<br>pfPaperDoGen(events.js:1467)<br>accessInit(visibility.js:342) |
| `db.drills` | 情景演练库 | 知识点、题库与演练备料 | 2 | 32 | saveDrill(kp_projects.js:709)<br>saveLinker(kp_projects.js:527) | allDrills(coach.js:1)<br>badgeFor(shell.js:128)<br>computeDirImpact(train_pages.js:172)<br>computeImpact(task_engine.js:81)<br>configPage(train_pages.js:2105) |
| `db.editLocks` | editLocks | 基础框架与通用状态 | 4 | 4 | cleanExpiredLocks(manage.js:514)<br>edit(manage.js:632)<br>releaseMyEditLock(manage.js:532)<br>startLockHeartbeat(manage.js:526) | cleanExpiredLocks(manage.js:516)<br>edit(manage.js:582)<br>releaseMyEditLock(manage.js:530)<br>startLockHeartbeat(manage.js:525) |
| `db.enrollments` | enrollments | 基础框架与通用状态 | 13 | 44 | markProjDocRead(events.js:630)<br>enrollProject(workflow.js:203)<br>enrollmentChange(workflow.js:469)<br>markProjectDocRead(workflow.js:92)<br>markProjectDrillDone(workflow.js:114) | markProjDocRead(events.js:627)<br>startProjDrill(events.js:623)<br>badgeFor(shell.js:131)<br>batchAdminSign(workflow.js:530)<br>batchAssignModal(kp_projects.js:1071) |
| `db.evalDims` | 能力评价维度 | 培训项目、学习与效果 | 1 | 11 | saveEvalDims(events.js:2205) | aggregatePersonDiagnosis(training.js:541)<br>evalDimsOf(kp_projects.js:1540)<br>groupRadarItems(kp_projects.js:1568)<br>personBaselineInfo(kp_projects.js:1614)<br>personRadarItems(kp_projects.js:1549) |
| `db.fav` | 收藏记录 | 基础框架与通用状态 | 0 | 5 | - | fav(events.js:97)<br>favBtn(shell.js:417)<br>home(shell.js:401)<br>library(read.js:364)<br>switchActor(visibility.js:383) |
| `db.fieldScores` | fieldScores | 基础框架与通用状态 | 1 | 4 | submitCoach(coach.js:101) | aggregatePersonDiagnosis(training.js:537)<br>personRadarItems(kp_projects.js:1544)<br>statsKpRows(stats_views.js:230)<br>submitCoach(coach.js:106) |
| `db.focus` | focus | 基础框架与通用状态 | 5 | 4 | vehClearFocus(events.js:520)<br>confirmVehOffline(operations.js:1227)<br>deleteVehicle(operations.js:1568)<br>setFocus(operations.js:482)<br>switchActor(visibility.js:386) | actionFor(read.js:453)<br>comparisonCols(operations.js:4294)<br>contextPicker(operations.js:480)<br>focusCar(operations.js:479) |
| `db.folderOverrides` | folderOverrides | 基础框架与通用状态 | 3 | 4 | moveChildFolder(train_pages.js:125)<br>reorderChildFolder(train_pages.js:142)<br>saveDirRule(train_pages.js:21) | catalogTree(data.js:453)<br>moveChildFolder(train_pages.js:126)<br>reorderChildFolder(train_pages.js:143)<br>saveDirRule(train_pages.js:22) |
| `db.groupRegistry` | groupRegistry | 基础框架与通用状态 | 1 | 3 | ensureGroupRegistry(data.js:503) | allDirGroupNames(data.js:507)<br>ensureGroupRegistry(data.js:504)<br>groupInfoByName(data.js:510) |
| `db.huddleVotes` | huddleVotes | 基础框架与通用状态 | 2 | 1 | huddleVote(events.js:667)<br>huddle(training.js:1291) | huddle(training.js:1292) |
| `db.indicators` | 业务评估指标库 | 培训项目、学习与效果 | 2 | 5 | toggleIndicator(events.js:1377)<br>addIndicator(train_pages.js:2231) | toggleIndicator(events.js:1377)<br>addIndicator(train_pages.js:2232)<br>newTypeModal(train_pages.js:2115)<br>projectFormPage(train_pages.js:1645)<br>trainConfigPage(train_pages.js:2011) |
| `db.knowledgeTemplates` | 知识模板配置表 | 知识库、模板与目录治理 | 4 | 23 | copyKnowTpl(vehicle_tpl.js:609)<br>ensureKnowledgeTemplates(data.js:268)<br>publishKnowTpl(vehicle_tpl.js:619)<br>saveKnowTpl(vehicle_tpl.js:578) | applySkeletonTypeDirect(manage.js:1149)<br>applyTemplateFromGallery(manage.js:221)<br>applyTypeChangeToDraft(manage.js:1133)<br>catalogCfgPage(train_pages.js:715)<br>confirmSwitchType(manage.js:1097) |
| `db.kps` | 知识点表 | 知识点、题库与演练备料 | 7 | 82 | adoptSubPoint(events.js:831)<br>addKp(kp_projects.js:569)<br>cascadeVehicleName(operations.js:1594)<br>deleteKp(kp_projects.js:2026)<br>deleteVehicle(operations.js:1566) | adoptSubPoint(events.js:831)<br>newDrillAiModal(events.js:247)<br>newQaForKp(events.js:1123)<br>newStdForKp(events.js:1124)<br>pfOpenAiWorkbench(events.js:142) |
| `db.largeKB` | largeKB | 基础框架与通用状态 | 0 | 1 | - | startApp(data.js:3731) |
| `db.lecturers` | 讲师库 | 培训项目、学习与效果 | 3 | 19 | deleteLecturer(roi_plan.js:1238)<br>saveLecturer(roi_plan.js:1125)<br>toggleLecturerStatus(roi_plan.js:1160) | lecViewSchedule(events.js:1572)<br>affectedScheduleCount(roi_plan.js:1146)<br>confirmDeleteLecturer(roi_plan.js:1262)<br>deleteKp(kp_projects.js:2017)<br>deleteLecturer(roi_plan.js:1231) |
| `db.likes` | 点赞记录 | 基础框架与通用状态 | 0 | 4 | - | helpful(events.js:82)<br>articleBodyHtml(read.js:487)<br>switchActor(visibility.js:383)<br>tickets(signoff_governance.js:492) |
| `db.logs` | logs | 基础框架与通用状态 | 1 | 2 | logAnswer(read.js:239) | logAnswer(read.js:239)<br>statsPage(kp_projects.js:1779) |
| `db.mistakes` | mistakes | 基础框架与通用状态 | 3 | 16 | ackStaleMistake(events.js:1752)<br>submitMistakeRetry(events.js:1740)<br>recordMistakesRemedialsAndClose(workflow.js:659) | ackStaleMistake(events.js:1750)<br>submitMistakeRetry(events.js:1734)<br>aggregatePersonDiagnosis(training.js:551)<br>diagnosticItems(workflow.js:628)<br>kpSignalDiagnosis(corpus_diag.js:234) |
| `db.next` | next | 自动化任务流转与规则 | 2 | 1 | makeTaskId(task_engine.js:111)<br>saveDraft(manage.js:1909) | makeTaskId(task_engine.js:110) |
| `db.notices` | 消息通知 | 反馈工单、复核与消息 | 28 | 30 | dispatchPersonDiag(events.js:702)<br>dispatchStoreDiag(events.js:696)<br>notice(events.js:1773)<br>readAll(events.js:1772)<br>remind(events.js:672) | dispatchPersonDiag(events.js:702)<br>dispatchStoreDiag(events.js:696)<br>notice(events.js:1773)<br>readAll(events.js:1772)<br>remind(events.js:672) |
| `db.permissionsV5` | permissionsV5 | 基础框架与通用状态 | 1 | 1 | accessInit(visibility.js:341) | accessInit(visibility.js:340) |
| `db.person` | person | 基础框架与通用状态 | 5 | 81 | asPerson(events.js:662)<br>notice(events.js:1773)<br>switchLearnDemo(events.js:1766)<br>switchReviewerIdentity(events.js:1147)<br>ensureLearnerInScope(training.js:39) | ackStaleMistake(events.js:1750)<br>markProjDocRead(events.js:630)<br>openPersonPage(events.js:1511)<br>openSelfAbility(events.js:1523)<br>readCourse(events.js:649) |
| `db.personWeakNotes` | personWeakNotes | 基础框架与通用状态 | 2 | 6 | delPersonWeakNote(events.js:755)<br>savePersonWeakNote(training.js:971) | delPersonWeakNote(events.js:754)<br>aggregatePersonDiagnosis(training.js:573)<br>editPersonWeakModal(training.js:955)<br>openPersonModal(kp_projects.js:1668)<br>savePersonWeakNote(training.js:973) |
| `db.privateState` | privateState | 基础框架与通用状态 | 1 | 1 | switchActor(visibility.js:382) | switchActor(visibility.js:385) |
| `db.projects` | 学习项目表 | 培训项目、学习与效果 | 20 | 66 | markProjDocRead(events.js:630)<br>addProject(kp_projects.js:1385)<br>addProjectClass(kp_projects.js:886)<br>batchAdminSign(workflow.js:547)<br>closeProject(kp_projects.js:1417) | markProjDocRead(events.js:627)<br>startProjDrill(events.js:622)<br>addProject(kp_projects.js:1383)<br>addProjectClass(kp_projects.js:876)<br>applyProjectTemplate(train_pages.js:1412) |
| `db.projectTemplates` | 项目模板表 | 培训项目、学习与效果 | 4 | 10 | delProjTpl(events.js:867)<br>projectTemplatesAll(data.js:1638)<br>saveProjectTemplate(train_pages.js:1466)<br>editProjTpl(events.js:2280) | delProjTpl(events.js:864)<br>editProjTpl(events.js:872)<br>applyProjectTemplate(train_pages.js:1406)<br>initProjectForm(train_pages.js:1360)<br>projectFormPage(train_pages.js:1652) |
| `db.readiness` | readiness | 基础框架与通用状态 | 4 | 12 | enrollmentChange(workflow.js:515)<br>quiz(training.js:444)<br>submitDiag(workflow.js:715)<br>submitProjectExam(workflow.js:380) | calcReadiness(training.js:72)<br>corpusEscalateHq(corpus_diag.js:432)<br>enrollmentChange(workflow.js:520)<br>kpSignalDiagnosis(corpus_diag.js:232)<br>learnCorpusKpCardExtra(corpus_diag.js:764) |
| `db.recent` | recent | 基础框架与通用状态 | 2 | 7 | wikiDoc(events.js:110)<br>readDoc(read.js:443) | wikiDoc(events.js:110)<br>globalSearch(events.js:9)<br>home(shell.js:401)<br>library(read.js:364)<br>readDoc(read.js:443) |
| `db.remedials` | remedials | 基础框架与通用状态 | 8 | 35 | remindRem(events.js:1634)<br>addRem(kp_projects.js:1372)<br>closeRemedials(workflow.js:597)<br>confirmDispatchPdca(training.js:1162)<br>corpusDispatchDrill(corpus_diag.js:397) | remindCaseTasks(events.js:817)<br>remindRem(events.js:1626)<br>addRem(kp_projects.js:1366)<br>aggregatePersonDiagnosis(training.js:552)<br>badgeFor(shell.js:124) |
| `db.resources` | 培训资源库 | 培训项目、学习与效果 | 3 | 16 | cycleResourceStatus(roi_plan.js:1206)<br>deleteResource(roi_plan.js:1276)<br>saveResource(roi_plan.js:1178) | resViewSchedule(events.js:1584)<br>affectedScheduleCount(roi_plan.js:1146)<br>confirmDeleteResource(roi_plan.js:1300)<br>cycleResourceStatus(roi_plan.js:1201)<br>deleteResource(roi_plan.js:1271) |
| `db.review` | 审核发布队列 | 知识库、模板与目录治理 | 7 | 18 | abandonRevision(events.js:1021)<br>deleteMyDraft(events.js:1029)<br>restoreArchived(events.js:1016)<br>confirmDelFolder(train_pages.js:222)<br>decide(manage.js:2072) | abandonRevision(events.js:1021)<br>deleteMyDraft(events.js:1029)<br>restoreArchived(events.js:1016)<br>badgeFor(shell.js:125)<br>byId(data.js:3745) |
| `db.revision` | revision | 基础框架与通用状态 | 3 | 5 | ackRevision(workspace.js:59)<br>prepareAssets(workflow.js:39)<br>save(data.js:3693) | acceptWorkspace(workspace.js:61)<br>importLegacy(workspace.js:178)<br>previewLegacy(workspace.js:167)<br>receiveWorkspace(workspace.js:23)<br>save(data.js:3693) |
| `db.richV4` | richV4 | 基础框架与通用状态 | 1 | 1 | richInit(rich.js:6) | richInit(rich.js:5) |
| `db.roiSlots` | roiSlots | 基础框架与通用状态 | 2 | 6 | deleteRoiSlot(roi_plan.js:997)<br>saveRoiSlot(roi_plan.js:971) | deleteRoiSlot(roi_plan.js:996)<br>exportRoiCsv(roi_plan.js:1026)<br>getScopedRoiSlots(roi_plan.js:215)<br>promptDeleteRoiSlot(roi_plan.js:1003)<br>saveRoiSlot(roi_plan.js:971) |
| `db.schemaVersion` | schemaVersion | 基础框架与通用状态 | 0 | 1 | - | configPage(train_pages.js:2105) |
| `db.searchEval` | 检索评测集 | 基础框架与通用状态 | 2 | 4 | addProbeToEval(vehicle_tpl.js:665)<br>searchEvalAll(data.js:1643) | addProbeToEval(vehicle_tpl.js:661)<br>runSearchEval(vehicle_tpl.js:627)<br>searchConfigPanel(vehicle_tpl.js:725)<br>searchEvalAll(data.js:1643) |
| `db.securityLog` | securityLog | 基础框架与通用状态 | 2 | 2 | accessInit(visibility.js:341)<br>recordSecurityEvent(visibility.js:394) | accessPage(visibility.js:431)<br>recordSecurityEvent(visibility.js:394) |
| `db.serviceLogs` | serviceLogs | 基础框架与通用状态 | 4 | 3 | clearServiceLogs(events.js:839)<br>delServiceLog(events.js:838)<br>doneIssue(events.js:837)<br>ensureTaskStore(task_engine.js:7) | delServiceLog(events.js:838)<br>ensureTaskStore(task_engine.js:7)<br>trouble(tools.js:11) |
| `db.sessions` | sessions | 基础框架与通用状态 | 2 | 4 | startCoach(coach.js:78)<br>submitCoach(coach.js:88) | coachCard(coach.js:35)<br>coachingPage(coach.js:60)<br>startCoach(coach.js:78)<br>submitCoach(coach.js:82) |
| `db.signLogs` | signLogs | 基础框架与通用状态 | 3 | 14 | confirmSign(signoff_governance.js:93)<br>prepareAssets(workflow.js:22)<br>verifyTaskSignoff(signoff_governance.js:243) | confirmSign(signoff_governance.js:91)<br>managerCockpitHtml(shell.js:316)<br>myLearningTodoSummary(training.js:87)<br>myPendingSignoffs(signoff_governance.js:20)<br>mySignoffPage(signoff_governance.js:303) |
| `db.signoffs` | 必签记录 | 必签与合规签收 | 4 | 34 | closeSignoff(signoff_governance.js:261)<br>createSignoff(signoff_governance.js:220)<br>signoffDocUnread(stats_views.js:699)<br>submitTaskSignoff(signoff_governance.js:232) | openSignQuiz(events.js:1296)<br>signToProject(events.js:1312)<br>buildKbOpsRows(kp_projects.js:1697)<br>closeSignoff(signoff_governance.js:257)<br>computeDirImpact(train_pages.js:173) |
| `db.stats` | stats | 基础框架与通用状态 | 3 | 1 | decide(manage.js:2072)<br>publishMinorFast(manage.js:1940)<br>readDoc(read.js:443) | statsPage(kp_projects.js:1788) |
| `db.storeCases` | 入店辅导档案 | 门店辅导与日常带教 | 15 | 36 | advanceCaseStage(events.js:723)<br>confirmCloseCoachCase(events.js:777)<br>delPdca(events.js:766)<br>extendCoachCase(events.js:806)<br>promoteCoachShowcase(events.js:798) | advanceCaseStage(events.js:720)<br>checkToPdca(events.js:761)<br>confirmCloseCoachCase(events.js:774)<br>delPdca(events.js:765)<br>dispatchStoreDiag(events.js:691) |
| `db.storeCoaching` | 巡店随手记 | 门店辅导与日常带教 | 4 | 15 | coachLogStatus(events.js:640)<br>promoteCoachShowcase(events.js:788)<br>deleteKp(kp_projects.js:2018)<br>saveCoachLog(training.js:1067) | coachLogStatus(events.js:637)<br>promoteCoachShowcase(events.js:788)<br>addCoachLogModal(training.js:1022)<br>aggregatePersonDiagnosis(training.js:565)<br>collectUnadoptedSubs(training.js:808) |
| `db.stores` | stores | 基础框架与通用状态 | 0 | 12 | - | grantCourse(visibility.js:697)<br>lecturerInlineFormHtml(roi_plan.js:854)<br>matchCorpusPersonByStoreAndId(corpus_diag.js:599)<br>newCoachCaseModal(training.js:1089)<br>regionOfStore(roi_plan.js:68) |
| `db.tagTrees` | 自定义标签树 | 知识库、模板与目录治理 | 5 | 8 | addInlineChildTag(train_pages.js:441)<br>deleteTagNode(train_pages.js:450)<br>ensureTagTrees(data.js:675)<br>saveTagNode(train_pages.js:419)<br>saveTagNodeDetail(train_pages.js:433) | addInlineChildTag(train_pages.js:443)<br>catalogCfgPage(train_pages.js:499)<br>countTagNodes(data.js:690)<br>deleteTagNode(train_pages.js:449)<br>ensureTagTrees(data.js:676) |
| `db.taskRules` | 任务流转规则 | 自动化任务流转与规则 | 4 | 7 | applyTaskRulePreset(vehicle_tpl.js:375)<br>ensureTaskStore(task_engine.js:11)<br>saveTaskRuleEdit(vehicle_tpl.js:460)<br>toggleTaskRule(vehicle_tpl.js:434) | applyTaskRulePreset(vehicle_tpl.js:372)<br>applyTaskRules(task_engine.js:160)<br>ensureTaskStore(task_engine.js:11)<br>openTaskRuleEditModal(vehicle_tpl.js:441)<br>saveTaskRuleEdit(vehicle_tpl.js:456) |
| `db.tasks` | 待办任务表 | 自动化任务流转与规则 | 20 | 32 | remindCaseTasks(events.js:824)<br>remindRem(events.js:1633)<br>applyTaskRules(task_engine.js:252)<br>assignTask(task_engine.js:362)<br>completeTask(task_engine.js:351) | remindCaseTasks(events.js:823)<br>remindRem(events.js:1628)<br>applyTaskRules(task_engine.js:179)<br>assignTask(task_engine.js:357)<br>completeTask(task_engine.js:345) |
| `db.tickets` | 反馈工单 | 反馈工单、复核与消息 | 6 | 15 | corpusEscalateHq(corpus_diag.js:424)<br>decide(manage.js:2076)<br>saveDraft(manage.js:1911)<br>saveTicketAssign(signoff_governance.js:444)<br>submitTicket(manage.js:2124) | articleBodyHtml(read.js:489)<br>badgeFor(shell.js:126)<br>buildKbOpsRows(kp_projects.js:1696)<br>corpusEscalateHq(corpus_diag.js:425)<br>decide(manage.js:2074) |
| `db.topicsPool` | 培训课题池 | 知识点、题库与演练备料 | 9 | 19 | topicIgnore(events.js:1318)<br>addProject(kp_projects.js:1386)<br>addTopic(signoff_governance.js:521)<br>closeProject(kp_projects.js:1425)<br>decide(manage.js:2073) | topicAdopt(events.js:1316)<br>topicIgnore(events.js:1318)<br>topicToQa(events.js:1317)<br>addProject(kp_projects.js:1386)<br>addTopic(signoff_governance.js:520) |
| `db.trainingBudgetPlan` | trainingBudgetPlan | 基础框架与通用状态 | 1 | 2 | saveBudgetPlan(roi_plan.js:1093) | planSubHtml(roi_plan.js:583)<br>saveBudgetPlan(roi_plan.js:1093) |
| `db.trainingSchedules` | 培训排期 | 培训项目、学习与效果 | 5 | 22 | cancelSchedule(roi_plan.js:1083)<br>deleteLecturer(roi_plan.js:1235)<br>deleteResource(roi_plan.js:1274)<br>deleteSchedule(roi_plan.js:1310)<br>saveSchedule(roi_plan.js:1054) | affectedScheduleCount(roi_plan.js:1146)<br>cancelSchedule(roi_plan.js:1080)<br>confirmDeleteSchedule(roi_plan.js:1333)<br>deleteLecturer(roi_plan.js:1234)<br>deleteResource(roi_plan.js:1274) |
| `db.vehicleFieldTemplates` | 参数字段主表 | 车型主数据、参数字段与能源 | 8 | 24 | addManualCompExtraField(operations.js:5410)<br>deleteUnifiedVehicleField(operations.js:6961)<br>ensureVehicleFieldTemplates(data.js:2481)<br>promoteCustomFieldToTemplate(operations.js:6117)<br>saveCompetitorFromModal(operations.js:5788) | addAiExtraRow(operations.js:5433)<br>addManualCompExtraField(operations.js:5408)<br>applyTrimFieldToAll(operations.js:2676)<br>buildCompDynamicFieldsHtml(operations.js:5347)<br>buildCompEditorInnerHtml(operations.js:5501) |
| `db.vehicleL1Fields` | 中台 L1 字段表 | 基础框架与通用状态 | 2 | 7 | ensureVehicleL1Fields(data.js:2679)<br>saveUnifiedVehicleField(operations.js:6886) | ensureVehicleL1Fields(data.js:2679)<br>fieldMatchesVehicle(data.js:2652)<br>fieldVehicleTypesOf(data.js:2608)<br>listUnifiedVehicleFields(data.js:2709)<br>saveUnifiedVehicleField(operations.js:6884) |
| `db.vehicles` | 车型档案表 | 车型主数据、参数字段与能源 | 44 | 95 | vehPriceAuto(events.js:529)<br>addCustomSpecRow(operations.js:2984)<br>addVehTrim(operations.js:2886)<br>adoptL1PendingMaster(operations.js:6446)<br>applyExcelPaste(operations.js:3014) | vehPriceAuto(events.js:527)<br>vehReadinessModal(events.js:507)<br>vehToggleEditMode(events.js:441)<br>addCustomSpecRow(operations.js:2977)<br>addVehTrim(operations.js:2882) |
| `db.vehicleTemplates` | 旧车型模板表 | 车型主数据、参数字段与能源 | 4 | 22 | copyVehTpl(vehicle_tpl.js:298)<br>ensureVehicleTemplates(vehicle_tpl.js:13)<br>publishVehTpl(vehicle_tpl.js:309)<br>saveVehTpl(vehicle_tpl.js:272) | buildVehSampleConfigText(operations.js:1730)<br>collectUnifiedVehicleRowDefs(operations.js:2228)<br>copyVehTpl(vehicle_tpl.js:291)<br>dynamicTrimAddFieldsForVehicle(operations.js:2829)<br>ensureVehicleTemplates(vehicle_tpl.js:12) |
| `db.viewLogs` | viewLogs | 基础框架与通用状态 | 1 | 8 | recordDocView(read.js:419) | docReadCoverage(stats_views.js:462)<br>docReadLogsAll(stats_views.js:454)<br>docReadSummary(stats_views.js:506)<br>nextViewLogId(read.js:409)<br>personReadHistoryRows(stats_views.js:881) |

## 5. 重点子字段读写消费矩阵（细粒度追踪）

覆盖 `vehicleTemplates.*`、`vehicleFieldTemplates.*`、`dicts.powertrainTypes.*`（含 `energyKpis`）、`dirRule.*`（`editScope`/`reviewRoles`/`coOwners`/`viewScope*`）、`cfg.*` 等配置与高频字段：

| 字段路径 | 写方（前 6） | 非配置业务读方 / 读方（前 8） | 查询命令 |
|---|---|---|---|
| `db.cfg.diagCount` | saveCfg(events.js:2208) | diagnosticItems(workflow.js:656)<br>trainConfigPage(train_pages.js:2010) | `node 开发源码/scripts/impact.mjs cfg.diagCount` |
| `db.cfg.expWarn` | saveCfg(events.js:2208) | getReadinessChecks(manage.js:1233)<br>isExpiring(visibility.js:207)<br>trainConfigPage(train_pages.js:2010) | `node 开发源码/scripts/impact.mjs cfg.expWarn` |
| `db.cfg.feishuDigest` | saveCfg(events.js:2208) | feishuDigestModal(signoff_governance.js:466)<br>trainConfigPage(train_pages.js:2010) | `node 开发源码/scripts/impact.mjs cfg.feishuDigest` |
| `db.cfg.limit` | saveCfg(events.js:2208) | projectFormPage(train_pages.js:1628)<br>projectsPage(kp_projects.js:1285)<br>trainConfigPage(train_pages.js:2010) | `node 开发源码/scripts/impact.mjs cfg.limit` |
| `db.cfg.passScore` | saveCfg(events.js:2208) | defaultModulesForType(train_pages.js:1227)<br>newKpModal(kp_projects.js:559)<br>projExamPassScore(workflow.js:303)<br>quiz(training.js:447)<br>renderCoachCaseDetail(training.js:904)<br>statsPage(kp_projects.js:1934)<br>statsPeopleRows(stats_views.js:89)<br>statsPersonDrillState(stats_views.js:58) | `node 开发源码/scripts/impact.mjs cfg.passScore` |
| `db.cfg.useAi` | toggleAi(events.js:282) | toggleAi(events.js:282)<br>globalSearch(events.js:9)<br>library(read.js:360) | `node 开发源码/scripts/impact.mjs cfg.useAi` |
| `db.dicts.powertrainTypes` | ensureDicts(vehicle_tpl.js:5) | dictsConfigPanel(vehicle_tpl.js:65) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes` |
| `db.dicts.powertrainTypes[]` | （无直接字段写边/字面量写入） | powertrainMeta(vehicle_tpl.js:21)<br>renderVehicleDetail(operations.js:3728) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[]` |
| `db.dicts.powertrainTypes[].badge` | （无直接字段写边/字面量写入） | catalog(operations.js:3911)<br>commodityPreviewHtml(operations.js:1057)<br>renderVehicleDetail(operations.js:3656)<br>vehAdminPage(operations.js:4028) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].badge` |
| `db.dicts.powertrainTypes[].enabled` | （无直接字段写边/字面量写入） | catalog(operations.js:3880)<br>dictsConfigPanel(vehicle_tpl.js:77)<br>openVehTplModal(vehicle_tpl.js:217)<br>vehAdminPage(operations.js:3980) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].enabled` |
| `db.dicts.powertrainTypes[].energyKpis` | （无直接字段写边/字面量写入） | dictsConfigPanel(vehicle_tpl.js:76) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].energyKpis` |
| `db.dicts.powertrainTypes[].energyKpis[].label` | （无直接字段写边/字面量写入） | dictsConfigPanel(vehicle_tpl.js:76) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].energyKpis[].label` |
| `db.dicts.powertrainTypes[].energyKpis[].unit` | （无直接字段写边/字面量写入） | dictsConfigPanel(vehicle_tpl.js:76) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].energyKpis[].unit` |
| `db.dicts.powertrainTypes[].id` | （无直接字段写边/字面量写入） | catalog(operations.js:3911)<br>dictsConfigPanel(vehicle_tpl.js:73)<br>openDictAddModal(vehicle_tpl.js:107)<br>openVehTplModal(vehicle_tpl.js:225)<br>powertrainMeta(vehicle_tpl.js:21)<br>renderVehicleDetail(operations.js:3656)<br>vehAdminPage(operations.js:4028) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].id` |
| `db.dicts.powertrainTypes[].label` | （无直接字段写边/字面量写入） | catalog(operations.js:3911)<br>commodityPreviewHtml(operations.js:1057)<br>dictsConfigPanel(vehicle_tpl.js:74)<br>openDictAddModal(vehicle_tpl.js:107)<br>openVehTplModal(vehicle_tpl.js:225)<br>powertrainMeta(vehicle_tpl.js:21)<br>renderVehicleDetail(operations.js:3656)<br>vehAdminPage(operations.js:4028) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].label` |
| `db.dicts.powertrainTypes[].order` | （无直接字段写边/字面量写入） | **0（疑似零消费）** | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].order` |
| `db.dicts.powertrainTypes[].short` | （无直接字段写边/字面量写入） | dictsConfigPanel(vehicle_tpl.js:75)<br>powertrainMeta(vehicle_tpl.js:21)<br>relatedVehicleQuickCardHtml(read.js:320) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].short` |
| `db.vehicleTemplates[].desc` | saveVehTpl(vehicle_tpl.js:275) | openVehTplModal(vehicle_tpl.js:227)<br>vehTplConfigPanel(vehicle_tpl.js:185) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].desc` |
| `db.vehicleTemplates[].id` | saveVehTpl(vehicle_tpl.js:279) | copyVehTpl(vehicle_tpl.js:291)<br>ensureVehicles(operations.js:269)<br>generateVehTplUpgradeTasks(vehicle_tpl.js:326)<br>openVehTplModal(vehicle_tpl.js:216)<br>publishVehTpl(vehicle_tpl.js:305)<br>saveNewVehicle(operations.js:1142)<br>saveVehTpl(vehicle_tpl.js:269)<br>templateOfVehicle(vehicle_tpl.js:50) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].id` |
| `db.vehicleTemplates[].isDefault` | saveVehTpl(vehicle_tpl.js:272) | openVehTplModal(vehicle_tpl.js:234)<br>templateOfPowertrain(vehicle_tpl.js:41)<br>vehTplConfigPanel(vehicle_tpl.js:176) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].isDefault` |
| `db.vehicleTemplates[].modules` | saveVehTpl(vehicle_tpl.js:279) | vehTplConfigPanel(vehicle_tpl.js:191) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].modules` |
| `db.vehicleTemplates[].modules[].label` | （无直接字段写边/字面量写入） | vehTplConfigPanel(vehicle_tpl.js:191) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].modules[].label` |
| `db.vehicleTemplates[].name` | saveVehTpl(vehicle_tpl.js:275) | copyVehTpl(vehicle_tpl.js:296)<br>generateVehTplUpgradeTasks(vehicle_tpl.js:335)<br>openVehTplModal(vehicle_tpl.js:221)<br>publishVehTpl(vehicle_tpl.js:316)<br>vehTplConfigPanel(vehicle_tpl.js:172) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].name` |
| `db.vehicleTemplates[].powertrain` | saveVehTpl(vehicle_tpl.js:275) | openVehTplModal(vehicle_tpl.js:225)<br>saveVehTpl(vehicle_tpl.js:272)<br>templateOfPowertrain(vehicle_tpl.js:41)<br>vehTplConfigPanel(vehicle_tpl.js:173) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].powertrain` |
| `db.vehicleTemplates[].requiredFields` | saveVehTpl(vehicle_tpl.js:276) | openVehTplModal(vehicle_tpl.js:220)<br>vehTplConfigPanel(vehicle_tpl.js:191) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].requiredFields` |
| `db.vehicleTemplates[].status` | publishVehTpl(vehicle_tpl.js:310)<br>saveVehTpl(vehicle_tpl.js:279) | templateOfPowertrain(vehicle_tpl.js:41)<br>vehTplConfigPanel(vehicle_tpl.js:175) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].status` |
| `db.vehicleTemplates[].trimColumns` | saveVehTpl(vehicle_tpl.js:276) | openVehTplModal(vehicle_tpl.js:218)<br>trimColumnsOf(vehicle_tpl.js:58)<br>vehTplConfigPanel(vehicle_tpl.js:188) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns` |
| `db.vehicleTemplates[].trimColumns.length[]` | （无直接字段写边/字面量写入） | openVehTplModal(vehicle_tpl.js:219) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns.length[]` |
| `db.vehicleTemplates[].trimColumns.length[].key` | （无直接字段写边/字面量写入） | openVehTplModal(vehicle_tpl.js:219) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns.length[].key` |
| `db.vehicleTemplates[].trimColumns.length[].label` | （无直接字段写边/字面量写入） | openVehTplModal(vehicle_tpl.js:219) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns.length[].label` |
| `db.vehicleTemplates[].trimColumns.length[].ph` | （无直接字段写边/字面量写入） | openVehTplModal(vehicle_tpl.js:219) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns.length[].ph` |
| `db.vehicleTemplates[].trimColumns.length[].required` | （无直接字段写边/字面量写入） | openVehTplModal(vehicle_tpl.js:219) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns.length[].required` |
| `db.vehicleTemplates[].trimColumns[]` | （无直接字段写边/字面量写入） | dynamicTrimAddFieldsForVehicle(operations.js:2829)<br>hasUnifiedLabelCollision(operations.js:3303)<br>openAddTrimModal(operations.js:2866)<br>openVehTplModal(vehicle_tpl.js:219)<br>parseVehicleConfigSheet(operations.js:1811)<br>vehTplConfigPanel(vehicle_tpl.js:188) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns[]` |
| `db.vehicleTemplates[].trimColumns[].key` | （无直接字段写边/字面量写入） | buildVehSampleConfigText(operations.js:1751)<br>collectUnifiedVehicleRowDefs(operations.js:2228)<br>hasUnifiedLabelCollision(operations.js:3303)<br>openAddTrimModal(operations.js:2871)<br>openVehTplModal(vehicle_tpl.js:219)<br>parseVehicleConfigSheet(operations.js:1802)<br>trimFieldLabelOf(operations.js:2198)<br>vehicleReadiness(operations.js:495) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns[].key` |
| `db.vehicleTemplates[].trimColumns[].label` | （无直接字段写边/字面量写入） | buildVehSampleConfigText(operations.js:1730)<br>hasUnifiedLabelCollision(operations.js:3303)<br>openAddTrimModal(operations.js:2871)<br>openExcelPasteModal(operations.js:2996)<br>openVehAiUploadModal(operations.js:1864)<br>openVehTplModal(vehicle_tpl.js:219)<br>parseVehicleConfigSheet(operations.js:1802)<br>trimFieldLabelOf(operations.js:2201) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns[].label` |
| `db.vehicleTemplates[].trimColumns[].ph` | （无直接字段写边/字面量写入） | buildVehSampleConfigText(operations.js:1751)<br>openAddTrimModal(operations.js:2871)<br>openExcelPasteModal(operations.js:2998)<br>openVehTplModal(vehicle_tpl.js:219) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns[].ph` |
| `db.vehicleTemplates[].trimColumns[].required` | （无直接字段写边/字面量写入） | openVehTplModal(vehicle_tpl.js:219)<br>vehTplConfigPanel(vehicle_tpl.js:188) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].trimColumns[].required` |
| `db.vehicleTemplates[].version` | publishVehTpl(vehicle_tpl.js:309)<br>saveVehTpl(vehicle_tpl.js:279) | generateVehTplUpgradeTasks(vehicle_tpl.js:335)<br>publishVehTpl(vehicle_tpl.js:309)<br>saveNewVehicle(operations.js:1142)<br>vehTplConfigPanel(vehicle_tpl.js:168) | `node 开发源码/scripts/impact.mjs vehicleTemplates[].version` |
| `dirRule.approvalFlow` | setDirFlow(events.js:1183)<br>setDirViewScope(events.js:1198)<br>toggleDirCoOwner(events.js:1178)<br>toggleDirReviewRole(events.js:1190)<br>confirmPosScopePicker(train_pages.js:384)<br>enableDirCustomRule(train_pages.js:77) | setDirViewScope(events.js:1198)<br>toggleDirCoOwner(events.js:1178)<br>toggleDirReviewRole(events.js:1190)<br>catalogCfgPage(train_pages.js:511)<br>confirmPosScopePicker(train_pages.js:390)<br>enableDirCustomRule(train_pages.js:81)<br>patchDirAuthRule(train_pages.js:100)<br>removeDirScopeChip(train_pages.js:248) | `node 开发源码/scripts/impact.mjs dirRule.approvalFlow` |
| `dirRule.coOwners` | setDirFlow(events.js:1183)<br>setDirViewScope(events.js:1198)<br>toggleDirCoOwner(events.js:1178)<br>toggleDirReviewRole(events.js:1190)<br>confirmPosScopePicker(train_pages.js:384)<br>enableDirCustomRule(train_pages.js:77) | setDirFlow(events.js:1183)<br>setDirViewScope(events.js:1198)<br>toggleDirCoOwner(events.js:1177)<br>toggleDirReviewRole(events.js:1190)<br>catalogCfgPage(train_pages.js:606)<br>confirmPosScopePicker(train_pages.js:389)<br>enableDirCustomRule(train_pages.js:80)<br>patchDirAuthRule(train_pages.js:100) | `node 开发源码/scripts/impact.mjs dirRule.coOwners` |
| `dirRule.coOwners[]` | （无直接字段写边/字面量写入） | toggleDirCoOwner(events.js:1177) | `node 开发源码/scripts/impact.mjs dirRule.coOwners[]` |
| `dirRule.customRule` | enableDirCustomRule(train_pages.js:77)<br>saveDirRule(train_pages.js:34) | dirRuleOf(data.js:813) | `node 开发源码/scripts/impact.mjs dirRule.customRule` |
| `dirRule.defaultAuthority` | enableDirCustomRule(train_pages.js:77)<br>patchDirAuthRule(train_pages.js:97)<br>saveDirRule(train_pages.js:34) | catalogCfgPage(train_pages.js:706)<br>edit(manage.js:597)<br>enableDirCustomRule(train_pages.js:86)<br>patchDirAuthRule(train_pages.js:103)<br>saveDirRule(train_pages.js:44) | `node 开发源码/scripts/impact.mjs dirRule.defaultAuthority` |
| `dirRule.defaultReviewCycle` | enableDirCustomRule(train_pages.js:77)<br>patchDirAuthRule(train_pages.js:97)<br>saveDirRule(train_pages.js:34) | catalogCfgPage(train_pages.js:711)<br>edit(manage.js:598)<br>enableDirCustomRule(train_pages.js:87)<br>patchDirAuthRule(train_pages.js:104)<br>saveDirRule(train_pages.js:45) | `node 开发源码/scripts/impact.mjs dirRule.defaultReviewCycle` |
| `dirRule.defaultScenes` | enableDirCustomRule(train_pages.js:77)<br>patchDirAuthRule(train_pages.js:97)<br>saveDirRule(train_pages.js:34) | toggleDirDefScene(events.js:1203)<br>catalogCfgPage(train_pages.js:700)<br>edit(manage.js:596)<br>enableDirCustomRule(train_pages.js:85)<br>patchDirAuthRule(train_pages.js:102)<br>saveDirRule(train_pages.js:43) | `node 开发源码/scripts/impact.mjs dirRule.defaultScenes` |
| `dirRule.defaultScenes[]` | （无直接字段写边/字面量写入） | toggleDirDefScene(events.js:1203) | `node 开发源码/scripts/impact.mjs dirRule.defaultScenes[]` |
| `dirRule.dept` | setDirFlow(events.js:1183)<br>setDirViewScope(events.js:1198)<br>toggleDirCoOwner(events.js:1178)<br>toggleDirReviewRole(events.js:1190)<br>confirmPosScopePicker(train_pages.js:384)<br>removeDirScopeChip(train_pages.js:248) | setDirFlow(events.js:1183)<br>setDirViewScope(events.js:1198)<br>toggleDirCoOwner(events.js:1178)<br>toggleDirReviewRole(events.js:1190)<br>confirmPosScopePicker(train_pages.js:387)<br>dirRuleOf(data.js:813)<br>removeDirScopeChip(train_pages.js:248) | `node 开发源码/scripts/impact.mjs dirRule.dept` |
| `dirRule.editScope` | setDirFlow(events.js:1183)<br>setDirViewScope(events.js:1198)<br>toggleDirCoOwner(events.js:1178)<br>toggleDirReviewRole(events.js:1190)<br>confirmPosScopePicker(train_pages.js:384)<br>enableDirCustomRule(train_pages.js:77) | setDirFlow(events.js:1183)<br>setDirViewScope(events.js:1198)<br>toggleDirCoOwner(events.js:1178)<br>toggleDirReviewRole(events.js:1190)<br>catalogCfgPage(train_pages.js:509)<br>confirmPosScopePicker(train_pages.js:391)<br>dirRuleOf(data.js:813)<br>enableDirCustomRule(train_pages.js:82) | `node 开发源码/scripts/impact.mjs dirRule.editScope` |
| `dirRule.enableCars` | enableDirCustomRule(train_pages.js:77)<br>patchDirAuthRule(train_pages.js:97)<br>saveDirRule(train_pages.js:34) | catalogCfgPage(train_pages.js:597)<br>editor(manage.js:1446)<br>enableDirCustomRule(train_pages.js:90)<br>getReadinessChecks(manage.js:1181)<br>patchDirAuthRule(train_pages.js:107)<br>saveDirRule(train_pages.js:49) | `node 开发源码/scripts/impact.mjs dirRule.enableCars` |
| `dirRule.inherited` | （无直接字段写边/字面量写入） | audit(manage.js:1986)<br>catalogCfgPage(train_pages.js:512)<br>saveDirRule(train_pages.js:32) | `node 开发源码/scripts/impact.mjs dirRule.inherited` |
| `dirRule.isChild` | （无直接字段写边/字面量写入） | setDirFlow(events.js:1183)<br>setDirViewScope(events.js:1198)<br>toggleDirCoOwner(events.js:1178)<br>toggleDirReviewRole(events.js:1190)<br>confirmPosScopePicker(train_pages.js:386)<br>patchDirAuthRule(train_pages.js:99)<br>removeDirScopeChip(train_pages.js:248) | `node 开发源码/scripts/impact.mjs dirRule.isChild` |
| `dirRule.knowledgeTemplateId` | saveDirRule(train_pages.js:34) | catalogCfgPage(train_pages.js:714)<br>saveDirRule(train_pages.js:46) | `node 开发源码/scripts/impact.mjs dirRule.knowledgeTemplateId` |
| `dirRule.minorAutoPublish` | enableDirCustomRule(train_pages.js:77)<br>patchDirAuthRule(train_pages.js:97)<br>saveDirRule(train_pages.js:34) | catalogCfgPage(train_pages.js:597)<br>editor(manage.js:1626)<br>enableDirCustomRule(train_pages.js:91)<br>patchDirAuthRule(train_pages.js:108)<br>preflight(manage.js:1808)<br>saveDirRule(train_pages.js:50) | `node 开发源码/scripts/impact.mjs dirRule.minorAutoPublish` |
| `dirRule.owner` | setDirFlow(events.js:1183)<br>setDirViewScope(events.js:1198)<br>toggleDirCoOwner(events.js:1178)<br>toggleDirReviewRole(events.js:1190)<br>confirmPosScopePicker(train_pages.js:384)<br>enableDirCustomRule(train_pages.js:77) | setDirFlow(events.js:1183)<br>setDirViewScope(events.js:1198)<br>toggleDirCoOwner(events.js:1178)<br>toggleDirReviewRole(events.js:1190)<br>audit(manage.js:1986)<br>buildKbOpsRows(kp_projects.js:1702)<br>catalogCfgPage(train_pages.js:525)<br>confirmPosScopePicker(train_pages.js:388) | `node 开发源码/scripts/impact.mjs dirRule.owner` |
| `dirRule.parentName` | （无直接字段写边/字面量写入） | catalogCfgPage(train_pages.js:587) | `node 开发源码/scripts/impact.mjs dirRule.parentName` |
| `dirRule.requireEndDate` | enableDirCustomRule(train_pages.js:77)<br>patchDirAuthRule(train_pages.js:97)<br>saveDirRule(train_pages.js:34) | applyPreflightModalInputs(manage.js:1882)<br>catalogCfgPage(train_pages.js:597)<br>editor(manage.js:1452)<br>enableDirCustomRule(train_pages.js:88)<br>getReadinessChecks(manage.js:1198)<br>patchDirAuthRule(train_pages.js:105)<br>saveDirRule(train_pages.js:47) | `node 开发源码/scripts/impact.mjs dirRule.requireEndDate` |
| `dirRule.requireRef` | enableDirCustomRule(train_pages.js:77)<br>patchDirAuthRule(train_pages.js:97)<br>saveDirRule(train_pages.js:34) | catalogCfgPage(train_pages.js:731)<br>enableDirCustomRule(train_pages.js:89)<br>patchDirAuthRule(train_pages.js:106)<br>saveDirRule(train_pages.js:48) | `node 开发源码/scripts/impact.mjs dirRule.requireRef` |
| `dirRule.reviewGroup` | （无直接字段写边/字面量写入） | audit(manage.js:1986) | `node 开发源码/scripts/impact.mjs dirRule.reviewGroup` |
| `dirRule.reviewRoles` | setDirFlow(events.js:1183)<br>setDirViewScope(events.js:1198)<br>toggleDirCoOwner(events.js:1178)<br>toggleDirReviewRole(events.js:1190)<br>confirmPosScopePicker(train_pages.js:384)<br>enableDirCustomRule(train_pages.js:77) | setDirFlow(events.js:1183)<br>setDirViewScope(events.js:1198)<br>toggleDirCoOwner(events.js:1178)<br>toggleDirReviewRole(events.js:1188)<br>catalogCfgPage(train_pages.js:652)<br>confirmPosScopePicker(train_pages.js:392)<br>dirRuleOf(data.js:813)<br>enableDirCustomRule(train_pages.js:83) | `node 开发源码/scripts/impact.mjs dirRule.reviewRoles` |
| `dirRule.reviewRoles[]` | （无直接字段写边/字面量写入） | toggleDirReviewRole(events.js:1188) | `node 开发源码/scripts/impact.mjs dirRule.reviewRoles[]` |
| `dirRule.viewPositions` | （无直接字段写边/字面量写入） | canActorReadDoc(visibility.js:183) | `node 开发源码/scripts/impact.mjs dirRule.viewPositions` |
| `dirRule.viewScope` | （无直接字段写边/字面量写入） | setDirViewScope(events.js:1197)<br>canActorReadDoc(visibility.js:181)<br>catalogCfgPage(train_pages.js:669)<br>dirRuleOf(data.js:813) | `node 开发源码/scripts/impact.mjs dirRule.viewScope` |
| `dirRule.viewScopeObj` | setDirFlow(events.js:1183)<br>setDirViewScope(events.js:1198)<br>toggleDirCoOwner(events.js:1178)<br>toggleDirReviewRole(events.js:1190)<br>confirmPosScopePicker(train_pages.js:384)<br>enableDirCustomRule(train_pages.js:77) | setDirFlow(events.js:1183)<br>setDirViewScope(events.js:1197)<br>toggleDirCoOwner(events.js:1178)<br>toggleDirReviewRole(events.js:1190)<br>catalogCfgPage(train_pages.js:510)<br>confirmPosScopePicker(train_pages.js:393)<br>dirRuleOf(data.js:813)<br>enableDirCustomRule(train_pages.js:84) | `node 开发源码/scripts/impact.mjs dirRule.viewScopeObj` |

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
| `isOwner()` | `owner` | `manage`、`review`、`edit`、`publish`、`vehAdmin`、`cmpEdit`、`cmpAiImport`、`vehTplMgr`、`kpAiGen` | visibility.js:212 |
| `isOwner()\|\|isManager()\|\|isRegional()` | `custom` | `kp`、`projects`、`signoff`、`access`、`training`、`storeCoach`、`trainHome`、`topics` | visibility.js:213 |
| `isHQ()\|\|isManager()\|\|isRegional()\|\|isExpert()` | `custom` | `stats`、`ticket` | visibility.js:214 |
| `isHQ()` | `hq` | `plan`、`config`、`kbConfig`、`trainConfig`、`catalogCfg`、`projectForm` | visibility.js:215 |
| `return true`（默认放行） | `all` | 其余前台/公开路由 | visibility.js |

### 7.2 `guardAction` 僵尸动作名（自动检出）

共检出 **7** 个僵尸名称（不在 `handle()` case、不是 `data-f` 表单名、也无 UI 引用）：

- `fieldDictEditToggle`
- `fieldDictSaveField`
- `fieldDictToggleDelConfirm`
- `pfPaperSmartParse`
- `taskRuleEdit`
- `vehTplEdit`
- `vehTplNew`

### 7.3 无函数层守卫（`guardTier=NONE`）的写函数统计

共 **101** 个函数自身含 `db.*` 写边但函数体无 `isHQ()/isOwner()` 等角色前置守卫（其中部分由 `guardAction` 或页面权限兜底，具体口径见 `check-impact-graph.mjs` 的 `perm-split` 告警）：

` accessInit(visibility.js:339)、ackRevision(workspace.js:59)、addIndicator(train_pages.js:2229)、addInlineChildTag(train_pages.js:437)、addProbeToEval(vehicle_tpl.js:657)、addProject(kp_projects.js:1379)、addTrainType(train_pages.js:2117)、applyTaskRules(task_engine.js:158)、assignTask(task_engine.js:356)、batchAdminSign(workflow.js:529)、cascadeVehicleName(operations.js:1582)、cleanExpiredLocks(manage.js:513)、clearEdAutoDraft(manage.js:557)、closeRemedials(workflow.js:591)、commitPaperQuestionsToBank(train_pages.js:1199)、completeTask(task_engine.js:344)、confirmAllVehFlags(operations.js:617)、confirmPosScopePicker(train_pages.js:377)、confirmVehReviewFlag(operations.js:2808)、createTaskRecord(task_engine.js:115)、deleteTagNode(train_pages.js:447)、dismissTask(task_engine.js:376)、emitChangeEvent(task_engine.js:284)、enableDirCustomRule(train_pages.js:74)、enrollmentChange(workflow.js:448)、enrollProject(workflow.js:194)、ensureCoachData(training.js:611)、ensureCommodityCatalog(operations.js:225)、ensureCustomTemplates(data.js:763)、ensureDicts(vehicle_tpl.js:3)、ensureDirRules(data.js:759)、ensureGroupRegistry(data.js:502)、ensureKnowledgeTemplates(data.js:266)、ensureLearnerInScope(training.js:34)、ensureTagTrees(data.js:674)、ensureTaskStore(task_engine.js:3)、ensureTrainDicts(data.js:1605)、ensureVehicleFieldTemplates(data.js:2477)、ensureVehicleL1Fields(data.js:2676)、ensureVehicles(operations.js:257)、ensureVehicleTemplates(vehicle_tpl.js:11)、huddle(training.js:1284)、logAnswer(read.js:237)、makeTaskId(task_engine.js:108)、markProjectDocRead(workflow.js:86)、markProjectDrillDone(workflow.js:106)、markProjectExtDone(workflow.js:95)、migrateWorkspace(data.js:3548)、moveChildFolder(train_pages.js:118)、nudgeTask(task_engine.js:367)、patchDirAuthRule(train_pages.js:95)、prepareAssets(workflow.js:11)、projectFormPage(train_pages.js:1602)、projectTemplatesAll(data.js:1636)、publishMinorFast(manage.js:1921)、recordDocView(read.js:412)、recordMistakesRemedialsAndClose(workflow.js:658)、recordNotice(data.js:3746)、recordPractice(workflow.js:606)、recordSecurityEvent(visibility.js:394)、refreshOverdueTasks(task_engine.js:306)、releaseMyEditLock(manage.js:529)、removeDirScopeChip(train_pages.js:234)、reorderChildFolder(train_pages.js:137)、resetDirInherit(train_pages.js:113)、richInit(rich.js:4)、rolePermOverviewHtml(train_pages.js:2056)、save(data.js:3690)、saveAsDirTemplate(manage.js:226)、saveDraft(manage.js:1887)、saveEdAutoDraft(manage.js:537)、saveNewFolder(manage.js:1760)、saveNewPrimaryFolder(train_pages.js:151)、saveNewVehicle(operations.js:1127)、saveTagNode(train_pages.js:414)、saveTagNodeDetail(train_pages.js:430)、searchEvalAll(data.js:1641)、setFocus(operations.js:481)、setLastUsedTpl(manage.js:169)、signoffDocUnread(stats_views.js:662) …… `

## 8. 测试锁定层摘要

| 测试文件 | 用例块数 | 锁定关系数（tests 边） | 位置范围 |
|---|---:|---:|---|
| `iteration.mjs` | 86 | 1914 | iteration.mjs:31–376 |
| `review.mjs` | 9 | 45 | review.mjs:26–164 |
| `search-eval.mjs` | 2 | 7 | search-eval.mjs:32–81 |
| `workflows.mjs` | 72 | 547 | workflows.mjs:50–151 |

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
  r_compare -->|读取| s_vehicleTemplates
  r_home -->|读取| s_tasks
  r_home -->|读取| s_docs
  r_kbConfig -->|读取| s_dicts
  r_kbConfig -->|读取| s_docs
  r_kbConfig -->|读取| s_knowledgeTemplates
  r_kbConfig -->|读取| s_vehicles
  r_kbConfig -->|读取| s_vehicleTemplates
  r_kp -->|读取| s_docs
  r_kp -->|读写| s_kps
  r_kp -->|读取| s_projects
  r_kp -->|读取| s_review
  r_learn -->|读取| s_projects
  r_learn -->|读取| s_kps
  r_learn -->|读取| s_docs
  r_lib -->|读取| s_docs
  r_manage -->|读取| s_knowledgeTemplates
  r_manage -->|读取| s_docs
  r_manage -->|读取| s_review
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
  r_signoff -->|读取| s_docs
  r_stats -->|读取| s_kps
  r_stats -->|读取| s_projects
  r_stats -->|读取| s_docs
  r_stats -->|读取| s_dirRules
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
  r_vehAdmin -->|读取| s_docs
  r_vehAdmin -->|读取| s_vehicleTemplates
  s_vehicleTemplates -. 双轨 .-> s_vehicleFieldTemplates
  s_knowledgeTemplates -. 双轨 .-> s_customTemplates
```

## 10. 当前自动吹哨检出摘要（5 类坏味道）

> 由 `scripts/check-impact-graph.mjs` 同源检查器在构建时运行生成。默认退出码 0（存量治理期巡检用）；传 `--strict` 时存在 P0 则退出码非 0。

| 类别 | P0 | P1 | P2 | 小计 | 检查重点 |
|---|---:|---:|---:|---:|---|
| `dead-wiring` | 0 | 0 | 7 | 7 | 死按钮 / 死表单 / 无效路由 / guardAction 僵尸动作名 |
| `shell-config` | 8 | 5 | 0 | 13 | 空壳配置（写入配置但业务运行时零消费）、僵尸子字典、版本闭环断裂、仅模拟推送 |
| `dual-track` | 4 | 5 | 0 | 9 | 双轨并行表、三处重叠配置入口、BASE_CATALOG/状态硬编码、旧字段水合双轨 |
| `perm-split` | 17 | 3 | 0 | 20 | 权限裸奔（无函数层与入口守卫的写函数）、UI 与函数档位分裂、同域配置页/动作权限分裂 |
| `code-hazards` | 9 | 4 | 32 | 45 | 字段错配（v.model）、硬编码答案索引（ABC[q.ans]）、渲染期改写 db.actor、用户文案英文黑话 |
| **合计** | **38** | **17** | **39** | **94** | 详见下方明细与 `--json` 输出 |

### 10.1 P0 告警清单（共 38 条）

- **[code-hazards / hardcoded-answer-index]** `kp_projects.js:418` — 硬编码答案索引 'ABC'[...ans]：未走 qAnsLabel()，遇到多选题（ans 为数组）或第 4 个选项（ans===3）会直接渲染 undefined。
- **[code-hazards / hardcoded-answer-index]** `kp_projects.js:421` — 硬编码答案索引 'ABC'[...ans]：未走 qAnsLabel()，遇到多选题（ans 为数组）或第 4 个选项（ans===3）会直接渲染 undefined。
- **[code-hazards / hardcoded-answer-index]** `kp_projects.js:613` — 硬编码答案索引 'ABC'[...ans]：未走 qAnsLabel()，遇到多选题（ans 为数组）或第 4 个选项（ans===3）会直接渲染 undefined。
- **[code-hazards / hardcoded-answer-index]** `train_pages.js:1733` — 硬编码答案索引 'ABC'[...ans]：未走 qAnsLabel()，遇到多选题（ans 为数组）或第 4 个选项（ans===3）会直接渲染 undefined。
- **[code-hazards / hardcoded-answer-index]** `train_pages.js:1762` — 硬编码答案索引 'ABC'[...ans]：未走 qAnsLabel()，遇到多选题（ans 为数组）或第 4 个选项（ans===3）会直接渲染 undefined。
- **[code-hazards / field-mismatch]** `task_engine.js:189` — 高危字段错配：读取车型对象 .model（如 v.model），而 db.vehicles 主键字段为 name（种子/主数据无 model 字段），生成标题/ID 会变成 undefined，任务跳转按钮消失。应改用 v.name（或 v.name || v.id）。
- **[code-hazards / field-mismatch]** `task_engine.js:190` — 高危字段错配：读取车型对象 .model（如 v.model），而 db.vehicles 主键字段为 name（种子/主数据无 model 字段），生成标题/ID 会变成 undefined，任务跳转按钮消失。应改用 v.name（或 v.name || v.id）。
- **[code-hazards / field-mismatch]** `task_engine.js:191` — 高危字段错配：读取车型对象 .model（如 v.model），而 db.vehicles 主键字段为 name（种子/主数据无 model 字段），生成标题/ID 会变成 undefined，任务跳转按钮消失。应改用 v.name（或 v.name || v.id）。
- **[code-hazards / field-mismatch]** `task_engine.js:72` — 高危字段错配：读取车型对象 .model（如 v.model），而 db.vehicles 主键字段为 name（种子/主数据无 model 字段），生成标题/ID 会变成 undefined，任务跳转按钮消失。应改用 v.name（或 v.name || v.id）。
- **[dual-track / entry-overlap]** `train_pages.js:1981` — 入口撞车/职责重叠：「检索与配置 kbConfig → 车型中台映射与能源字典 (vehTpl)」与「车型与竞品 vehAdmin → 参数补录与中台映射弹窗 + 参数字段管理 (vehTplMgr)」三处管同一类参数与中台映射，名称高度相似且底层数据双轨。
- **[dual-track / store-dual-track]** `vehicle_tpl.js:465` — 知识模板两套并行表：检索与配置「知识模板配置」读写 db.knowledgeTemplates（写入函数 saveKnowTpl、copyKnowTpl、publishKnowTpl），编辑器“另存为模板/套用目录模板”读写 db.customTemplates（saveAsDirTemplate），两处模板互不可见。
- **[dual-track / store-dual-track]** `train_pages.js:2117` — 培训类型字典双写：addTrainType 同时写入 db.dicts.trainTypes/typeDef 与遗留表 db.customTrainTypes（另有 ensureTrainDicts 兼容回填），两侧删除/改名不同步会导致旧值复活。
- **[dual-track / store-dual-track]** `vehicle_tpl.js:161` — 车型模板双轨并存：旧表 db.vehicleTemplates（3 个非初始化写入函数，如 saveVehTpl、copyVehTpl、publishVehTpl）与新单一主表 db.vehicleFieldTemplates（7 个写入函数）同时维护字段/版型/必填/单位，互不同步。
- **[perm-split / perm-bare]** `train_pages.js:2229` — 权限裸奔（P0）：写函数 addIndicator() 直接/委托修改 db.indicators 并经 UI 入口触发（表单 addIndicator / 动作 -），但函数体内无 isHQ()/isOwner()/范围守卫，guardAction 与表单分支也未设角色门禁。
- **[perm-split / perm-bare]** `train_pages.js:437` — 权限裸奔（P0）：写函数 addInlineChildTag() 直接/委托修改 db.tagTrees 并经 UI 入口触发（表单 addInlineChildTag / 动作 -），但函数体内无 isHQ()/isOwner()/范围守卫，guardAction 与表单分支也未设角色门禁。
- **[perm-split / perm-bare]** `train_pages.js:2117` — 权限裸奔（P0）：写函数 addTrainType() 直接/委托修改 db.customTrainTypes、db.dicts 并经 UI 入口触发（表单 addTrainType / 动作 -），但函数体内无 isHQ()/isOwner()/范围守卫，guardAction 与表单分支也未设角色门禁。
- **[perm-split / perm-bare]** `task_engine.js:356` — 权限裸奔（P0）：写函数 assignTask() 直接/委托修改 db.tasks 并经 UI 入口触发（表单 taskAssign / 动作 -），但函数体内无 isHQ()/isOwner()/范围守卫，guardAction 与表单分支也未设角色门禁。
- **[perm-split / perm-bare]** `task_engine.js:344` — 权限裸奔（P0）：写函数 completeTask() 直接/委托修改 db.tasks 并经 UI 入口触发（表单 taskComplete / 动作 -），但函数体内无 isHQ()/isOwner()/范围守卫，guardAction 与表单分支也未设角色门禁。
- **[perm-split / perm-bare]** `train_pages.js:377` — 权限裸奔（P0）：写函数 confirmPosScopePicker() 直接/委托修改 db.dirRules 并经 UI 入口触发（表单 - / 动作 ppConfirm），但函数体内无 isHQ()/isOwner()/范围守卫，guardAction 与表单分支也未设角色门禁。
- **[perm-split / perm-bare]** `train_pages.js:447` — 权限裸奔（P0）：写函数 deleteTagNode() 直接/委托修改 db.tagTrees 并经 UI 入口触发（表单 - / 动作 delTagNode），但函数体内无 isHQ()/isOwner()/范围守卫，guardAction 与表单分支也未设角色门禁。
- **[perm-split / perm-bare]** `task_engine.js:376` — 权限裸奔（P0）：写函数 dismissTask() 直接/委托修改 db.tasks 并经 UI 入口触发（表单 taskDismiss / 动作 -），但函数体内无 isHQ()/isOwner()/范围守卫，guardAction 与表单分支也未设角色门禁。
- **[perm-split / perm-bare]** `train_pages.js:74` — 权限裸奔（P0）：写函数 enableDirCustomRule() 直接/委托修改 db.dirRules 并经 UI 入口触发（表单 - / 动作 enableDirCustomRule），但函数体内无 isHQ()/isOwner()/范围守卫，guardAction 与表单分支也未设角色门禁。
- **[perm-split / perm-bare]** `task_engine.js:367` — 权限裸奔（P0）：写函数 nudgeTask() 直接/委托修改 db.tasks 并经 UI 入口触发（表单 - / 动作 taskNudge），但函数体内无 isHQ()/isOwner()/范围守卫，guardAction 与表单分支也未设角色门禁。
- **[perm-split / perm-bare]** `train_pages.js:95` — 权限裸奔（P0）：写函数 patchDirAuthRule() 直接/委托修改 db.dirRules 并经 UI 入口触发（表单 - / 动作 toggleDirDefScene, toggleDirAuthFlag），但函数体内无 isHQ()/isOwner()/范围守卫，guardAction 与表单分支也未设角色门禁。
- **[perm-split / perm-bare]** `train_pages.js:234` — 权限裸奔（P0）：写函数 removeDirScopeChip() 直接/委托修改 db.dirRules 并经 UI 入口触发（表单 - / 动作 rmDirScopeChip），但函数体内无 isHQ()/isOwner()/范围守卫，guardAction 与表单分支也未设角色门禁。
- **[perm-split / perm-bare]** `train_pages.js:113` — 权限裸奔（P0）：写函数 resetDirInherit() 直接/委托修改 db.dirRules 并经 UI 入口触发（表单 - / 动作 resetDirInherit），但函数体内无 isHQ()/isOwner()/范围守卫，guardAction 与表单分支也未设角色门禁。
- **[perm-split / perm-bare]** `task_center.js:271` — 权限裸奔（P0）：写函数 saveNewManualTask() 直接/委托修改 db.tasks 并经 UI 入口触发（表单 taskNew / 动作 -），但函数体内无 isHQ()/isOwner()/范围守卫，guardAction 与表单分支也未设角色门禁。
- **[perm-split / perm-bare]** `train_pages.js:414` — 权限裸奔（P0）：写函数 saveTagNode() 直接/委托修改 db.tagTrees 并经 UI 入口触发（表单 addTagNode / 动作 -），但函数体内无 isHQ()/isOwner()/范围守卫，guardAction 与表单分支也未设角色门禁。
- **[perm-split / perm-bare]** `train_pages.js:430` — 权限裸奔（P0）：写函数 saveTagNodeDetail() 直接/委托修改 db.tagTrees 并经 UI 入口触发（表单 saveTagNodeDetail / 动作 -），但函数体内无 isHQ()/isOwner()/范围守卫，guardAction 与表单分支也未设角色门禁。
- **[perm-split / perm-bare]** `task_engine.js:336` — 权限裸奔（P0）：写函数 startTask() 直接/委托修改 db.tasks 并经 UI 入口触发（表单 - / 动作 taskStart），但函数体内无 isHQ()/isOwner()/范围守卫，guardAction 与表单分支也未设角色门禁。
- **[shell-config / zero-consumption]** `train_pages.js:38` — 空壳配置：目录规则 coOwners（dirRule.coOwners）在配置侧可写入/维护，但在非配置业务模块中运行时消费读取为 0。除配置页自身展示/编辑外，业务权限链路（manage.js / visibility.js 权限校验等）零运行时读取，配置不生效（对比 viewScope 已被 visibility.js 消费）。
- **[shell-config / zero-consumption]** `train_pages.js:40` — 空壳配置：目录规则 editScope（dirRule.editScope）在配置侧可写入/维护，但在非配置业务模块中运行时消费读取为 0。除配置页自身展示/编辑外，业务权限链路（manage.js / visibility.js 权限校验等）零运行时读取，配置不生效（对比 viewScope 已被 visibility.js 消费）。
- **[shell-config / zero-consumption]** `train_pages.js:41` — 空壳配置：目录规则 reviewRoles（dirRule.reviewRoles）在配置侧可写入/维护，但在非配置业务模块中运行时消费读取为 0。除配置页自身展示/编辑外，业务权限链路（manage.js / visibility.js 权限校验等）零运行时读取，配置不生效（对比 viewScope 已被 visibility.js 消费）。
- **[shell-config / zero-consumption]** `vehicle_tpl.js:139` — 空壳配置：能源类型关键指标 energyKpis（db.dicts.powertrainTypes[].energyKpis）在配置侧可写入/维护，但在非配置业务模块中运行时消费读取为 0。compare() 车型对比指标硬编码 CLTC/WLTC/油箱行，未读取字典配置的 energyKpis。
- **[shell-config / zero-consumption]** `train_pages.js:419` — 空壳配置：自定义标签树 db.tagTrees（db.tagTrees）在配置侧可写入/维护，但在非配置业务模块中运行时消费读取为 0。配置页承诺“可直接在知识编辑时按完整路径打标”，但知识编辑/检索/阅读业务链路（manage/read/events 等）均未消费。
- **[shell-config / closed-loop-broken]** `vehicle_tpl.js:309` — 模板版本闭环断裂：发布模板（publishVehTpl）会递增模板版本并派发补齐任务，但车型保存/补齐后从不回写 v.templateVersion（业务更新写入为 0），落后标记无法自动核销。
- **[shell-config / zero-consumption]** `vehicle_tpl.js:282` — 空壳配置：车型模板字段 modules（db.vehicleTemplates[].modules）在配置侧可写入/维护，但在非配置业务模块中运行时消费读取为 0。旧车型模板配置承诺“驱动就绪度校验/模块结构”，但车型完备度/业务模块（operations.js 等）零消费该子字段。
- **[shell-config / zero-consumption]** `vehicle_tpl.js:282` — 空壳配置：车型模板字段 requiredFields（db.vehicleTemplates[].requiredFields）在配置侧可写入/维护，但在非配置业务模块中运行时消费读取为 0。旧车型模板配置承诺“驱动就绪度校验/模块结构”，但车型完备度/业务模块（operations.js 等）零消费该子字段。

### 10.2 P1 告警清单（共 17 条）

- **[code-hazards / ux-jargon]** `vehicle_tpl.js:187` — 面向用户文案漏网黑话/瑕疵「scope=trim」：建议改为「版型参数列」（内部字段/英文缩写穿帮或错别字）。
- **[code-hazards / ux-jargon]** `vehicle_tpl.js:206` — 面向用户文案漏网黑话/瑕疵「车系共性 series」：建议改为「全车系共用」（内部字段/英文缩写穿帮或错别字）。
- **[code-hazards / ux-jargon]** `operations.js:6752` — 面向用户文案漏网黑话/瑕疵「按版型 trim」：建议改为「按版型独立配置」（内部字段/英文缩写穿帮或错别字）。
- **[code-hazards / ux-jargon]** `vehicle_tpl.js:205` — 面向用户文案漏网黑话/瑕疵「按版型 trim」：建议改为「按版型独立配置」（内部字段/英文缩写穿帮或错别字）。
- **[dual-track / hardcoded-vs-dynamic]** `kp_projects.js:1689` — 统计/展示硬编码静态常量 BASE_CATALOG（在 buildKbOpsRows 中直接遍历），未走 catalogTree() 动态目录合并，自定义目录在图表中隐身。
- **[dual-track / hardcoded-vs-dynamic]** `kp_projects.js:1750` — 统计/展示硬编码静态常量 BASE_CATALOG（在 statsPage 中直接遍历），未走 catalogTree() 动态目录合并，自定义目录在图表中隐身。
- **[dual-track / hardcoded-vs-dynamic]** `kp_projects.js:1794` — 统计/展示硬编码静态常量 BASE_CATALOG（在 statsPage 中直接遍历），未走 catalogTree() 动态目录合并，自定义目录在图表中隐身。
- **[dual-track / store-split]** `kp_projects.js:2019` — 门店辅导数据分散在三张并行表：db.storeCases、db.storeCoaching、db.coaching，门店字段缺乏强外键关联，依赖推断函数兜底。
- **[dual-track / schema-hydration-track]** `structure_rules.js:134` — 知识正文双轨水合：历史 docs 旧字段（tplData/steps/answer/say/redline）与 canonical blocks 通过 resolvedDocBlocks、extractFieldsFromBlocks 双向兼容转换，切换模板/导入易残留。
- **[perm-split / page-perm-split]** `visibility.js:212` — 同域配置页可见性口径分裂：kbConfig（检索与配置 → 车型中台映射/车型模板）要求 isHQ()（hq），而 vehAdmin（车型与竞品 → 参数字段管理/参数补录）仅要求 isOwner()（owner，含 tech/support）。
- **[perm-split / ui-fn-perm-split]** `signoff_governance.js:518` — 入口与函数权限分裂：按钮 "newTopicModal" 在界面层仅对 isHQ() 展示（总部运营），但下游写函数 addTopic() 函数内守卫为 isOwner()（含技术/客服专员），越权口径不一致。
- **[perm-split / action-guard-split]** `visibility.js:665` — 同类车型主数据写动作权限档位分裂：旧车型模板动作（vehTplNewModal、vehTplEditModal、vehTplCopy）限 isHQ()，新参数字段动作（vehFieldTplMgr、vehFieldTplTab、vehFieldTplToggleAdd）放宽到 isOwner()。
- **[shell-config / simulated-only]** `events.js:1686` — 飞书推送频率配置（db.cfg.feishuDigest）仅回显于弹窗文字，点击推送只写入本地消息并提示“已模拟推送”，无真实外部联动（且配置错放在培训配置页）。
- **[shell-config / zombie-dict]** `data.js:1491` — 僵尸子字典 DEFAULT_DICTS.authorityLevels：完整定义并随 db.dicts 落盘，但全站无 UI 管理项、无独立字段引用、运行时业务消费为 0（业务直接读全局常量 types/KNOWLEDGE_SCENES/AUTHORITY_LEVELS 等）。
- **[shell-config / zombie-dict]** `data.js:1491` — 僵尸子字典 DEFAULT_DICTS.docTypes：完整定义并随 db.dicts 落盘，但全站无 UI 管理项、无独立字段引用、运行时业务消费为 0（业务直接读全局常量 types/KNOWLEDGE_SCENES/AUTHORITY_LEVELS 等）。
- **[shell-config / zombie-dict]** `data.js:1491` — 僵尸子字典 DEFAULT_DICTS.knowledgeScenes：完整定义并随 db.dicts 落盘，但全站无 UI 管理项、无独立字段引用、运行时业务消费为 0（业务直接读全局常量 types/KNOWLEDGE_SCENES/AUTHORITY_LEVELS 等）。
- **[shell-config / zombie-dict]** `data.js:1491` — 僵尸子字典 DEFAULT_DICTS.priorities：完整定义并随 db.dicts 落盘，但全站无 UI 管理项、无独立字段引用、运行时业务消费为 0（业务直接读全局常量 types/KNOWLEDGE_SCENES/AUTHORITY_LEVELS 等）。

> P2 共 39 条（含 7 个僵尸守卫名与面向用户黑话等），完整列表请运行 `node 开发源码/scripts/check-impact-graph.mjs` 或加 `--json` 查看。

