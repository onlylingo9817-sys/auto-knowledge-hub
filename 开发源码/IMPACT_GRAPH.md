# 「知识与培训」影响依赖图谱（Impact Graph）总览

> **本文件由 `开发源码/scripts/build-impact-graph.mjs` 自动生成，请勿手工编辑。**
>
> 定位：改动任何页面 / Tab / 动作 / 表单 / `db.*` 表或字段 / 权限守卫前，先用本图谱与 `impact.mjs` 查询上下游影响面，并用 `check-impact-graph.mjs` 做 5 类坏味道体检。
>
> 源码内容指纹：`b707ee7a5d148676ddbfc0b6a2c6fc70`（确定性生成，不含时间戳；扫描文件 25 个业务 JS + 4 个测试文件，未执行 build、未修改任何业务代码）。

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

- 节点总数：**4190**；边总数：**21060**（每条边均携带精确 `file` / `line`，`lines` 记录合并后的多处行号）。
- 函数总数：**1462**（其中弹窗/抽屉打开函数 **136** 个）；渲染路由 **44** 个；一级模块 **3** 个。

| 节点类型 | 数量 | 含义 |
|---|---:|---|
| `action` | 793 | UI 动作（data-a / btn / mini） |
| `constant` | 18 | DEFAULT_* 等常量 |
| `field` | 1308 | 子字段 / 嵌套字典路径 |
| `file` | 29 | 源码/测试文件 |
| `form` | 139 | 表单提交（data-f） |
| `function` | 1326 | 普通函数 |
| `modal` | 136 | 弹窗 / 抽屉函数（与函数同 ID 命名空间 fn:<name>） |
| `module` | 3 | 一级模块（TOP_MODULES） |
| `permission` | 2 | 权限守卫函数（maySeePage / guardAction） |
| `route` | 44 | 路由页面（renderers） |
| `storage` | 17 | localStorage 键 |
| `store` | 83 | 顶层数据表（db.<store>） |
| `subtab` | 104 | 页内子 Tab / 子视图 |
| `test` | 188 | 测试用例块 |

| 边类型 | 数量 | 含义 |
|---|---:|---|
| `calls` | 6690 | 函数间调用 |
| `contains` | 1777 | 包含关系（模块→侧栏路由、路由→子 Tab、文件→定义项） |
| `controlled-by` | 103 | 子 Tab 由对应动作控制 |
| `dual-track` | 11 | 双轨表关联提醒 |
| `guards` | 355 | 权限守卫约束（maySeePage / guardAction） |
| `handles` | 964 | 事件处理分发（动作/表单 → 下游函数） |
| `initializes` | 5 | 默认值常量初始化数据表 |
| `navigates` | 95 | 路由跳转（nav / go / changePage） |
| `opens` | 253 | 打开弹窗/抽屉（调用方 → 弹窗函数） |
| `reads` | 4896 | 读取数据表/字段/localStorage |
| `renders` | 331 | 渲染实现（路由/子 Tab → 渲染/面板函数） |
| `tests` | 2823 | 测试锁定（测试块 → 路由/动作/表单/表/字段/函数） |
| `ui-action` | 1084 | 界面产出动作（容器函数 → 动作） |
| `ui-form` | 136 | 界面产出表单（容器函数 → 表单） |
| `writes` | 1537 | 写入数据表/字段/localStorage（赋值/突变方法/Object.assign/delete） |

## 2. 一级模块 → 侧栏分组 → 菜单/隐藏页 → 子 Tab 树

### 工作台（`workhub` · 默认首页 `home` · data.js:3818）

- **侧栏分组：查与比**
  - **工作台** (`home` → `home()`) — shell.js:410；可见性 `true` (`all`)；侧栏分组「查与比」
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
    - 子 Tab：全部 (`pubTab=all` · train_pages.js:1131)
    - 子 Tab：首页推荐位 (`pubTab=feat` · train_pages.js:1131)
    - 子 Tab：已上架 (`pubTab=on` · train_pages.js:1131)
    - …… 其余 9 个子视图略（见 JSON）
  - **AI 搜问** (`ai` → `chat()`) — read.js:543；可见性 `true` (`all`)；侧栏分组「查与比」
  - **知识中心** (`lib` → `library()`) — read.js:386；可见性 `true` (`all`)；侧栏分组「查与比」
  - **车型库** (`models` → `catalog()`) — operations.js:3876；可见性 `true` (`all`)；侧栏分组「查与比」
    - 子 Tab：竞品对标 (`vehTab=comp` · operations.js:3719)
    - 子 Tab：选装与试驾 (`vehTab=delivery` · operations.js:3719)
    - 子 Tab：关联知识与 KP (`vehTab=kb` · operations.js:3719)
    - 子 Tab：卖点与话术 (`vehTab=sell` · operations.js:3719)
    - 子 Tab：维保与备件 (`vehTab=service` · operations.js:3719)
    - 子 Tab：版型与参数 (`vehTab=spec` · operations.js:3719)
  - **车型对比** (`compare` → `compare()`) — operations.js:4489；可见性 `true` (`all`)；侧栏分组「查与比」
    - 子 Tab：内部视角 <button type="button" cla… (`cmpViewMode=internal` · operations.js:4665)
    - 子 Tab：可对客视角 (`cmpViewMode=public` · operations.js:4666)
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
  - **模拟交付实操** (`check` → `checklist()`) — operations.js:4693；可见性 `true` (`all`)；侧栏分组「查与比」
  - **场景训练** (`course` → `coursePage()`) — training.js:393；可见性 `true` (`all`)；侧栏分组「学与练」
  - **知识详情** (`detail` → `article()`) — read.js:524；可见性 `true` (`all`)；侧栏分组「查与比」
  - **我的收藏** (`fav` → `library()`) — read.js:386；可见性 `true` (`all`)；侧栏分组「查与比」
  - **演示指南** (`guide` → `guide()`) — shell.js:433；可见性 `true` (`all`)；侧栏分组「查与比」
  - **消息中心** (`inbox` → `inbox()`) — shell.js:430；可见性 `true` (`all`)；侧栏分组「查与比」
  - **方案说明** (`plan` → `planPage()`) — shell.js:431；可见性 `isHQ()` (`hq`)；侧栏分组「查与比」
  - **最近浏览** (`recent` → `library()`) — read.js:386；可见性 `true` (`all`)；侧栏分组「查与比」
  - **搜索结果** (`search` → `library()`) — read.js:386；可见性 `true` (`all`)；侧栏分组「查与比」
  - **服务排查** (`trouble` → `trouble()`) — tools.js:2；可见性 `true` (`all`)；侧栏分组「查与比」
  - **业务专区** (`zone` → `library()`) — read.js:386；可见性 `true` (`all`)；侧栏分组「查与比」

### 知识管理（`gov` · 默认首页 `manage` · data.js:3818）

- - **可见范围** (`access` → `accessPage()`) — visibility.js:498；可见性 `isOwner()||isManager()||isRegional()` (`custom`)
-   - 子 Tab：岗位 × 地区透视矩阵 (`sub=matrix` · visibility.js:500)
-   - 子 Tab：资料与对外发布 (`sub=scope` · visibility.js:500)
- - **目录与标签** (`catalogCfg` → `catalogCfgPage()`) — train_pages.js:501；可见性 `isHQ()` (`hq`)
-   - 子 Tab：目录管理 (`dirTab=dirs` · train_pages.js:890)
-   - 子 Tab：自定义标签 (`dirTab=tags` · train_pages.js:891)
-   - 子 Tab：岗位权限反查 (`dirTab=pos` · train_pages.js:892)
- - **检索与配置** (`kbConfig` → `kbConfigPage()`) — train_pages.js:1985；可见性 `isHQ()` (`hq`)
-   - 子 Tab：知识模板配置 (`kbCfgSub=knowTpl` · train_pages.js:1988)
-   - 子 Tab：AI 语料与检索评测 (`kbCfgSub=searchCfg` · train_pages.js:1989)
- - **知识库管理** (`manage` → `desk()`) — manage.js:74；可见性 `isOwner()` (`owner`)
-   - 子 Tab：低覆盖 (`readFilter=low` · manage.js:120)
-   - 子 Tab：零浏览沉睡文档 (`readFilter=zero` · manage.js:120)
-   - 子 Tab：card (`layout=card` · manage.js:121)
-   - 子 Tab：table (`layout=table` · manage.js:121)
- - **审核发布** (`review` → `desk()`) — manage.js:74；可见性 `isOwner()` (`owner`)
- - **必签管理** (`signoff` → `signoffPage()`) — signoff_governance.js:332；可见性 `isOwner()||isManager()||isRegional()` (`custom`)
- - **反馈与工单** (`ticket` → `tickets()`) — signoff_governance.js:471；可见性 `isHQ()||isManager()||isRegional()||isExpert()` (`custom`)
- - **车型与竞品** (`vehAdmin` → `vehAdminPage()`) — operations.js:3961；可见性 `isOwner()` (`owner`)
-   - 子 Tab：自家车型档案 (`vehAdminTab=own` · operations.js:3970)
-   - 子 Tab：竞品对标 (`vehAdminTab=comp` · operations.js:3971)
- **隐藏/子页路由（不在左侧主菜单直接列出，按 moduleOfPage 归属本模块）**：
  - **AI 导入竞品** (`cmpAiImport` → `cmpAiImportPage()`) — operations.js:5671；可见性 `isOwner()` (`owner`)
  - **编辑竞品对标** (`cmpEdit` → `cmpEditPage()`) — operations.js:5652；可见性 `isOwner()` (`owner`)
  - **全局设置** (`config` → `configPage()`) — train_pages.js:2086；可见性 `isHQ()` (`hq`)
    - 子 Tab：自动化任务流转规则 (`cfgSub=taskRules` · shell.js:165)
    - 子 Tab：系统状态与角色权限 (`cfgSub=data` · shell.js:166)
  - **编辑知识** (`edit` → `editor()`) — manage.js:1457；可见性 `isOwner()` (`owner`)
    - 子 Tab：文档属性 <button type="button" cla… (`edRightTab=props` · manage.js:1667)
    - 子 Tab：审核意见 (`edRightTab=comments` · manage.js:1668)
  - **参数字段管理** (`vehTplMgr` → `vehTplMgrPage()`) — operations.js:6831；可见性 `isOwner()` (`owner`)
    - 子 Tab：能源与车身字典 (`vehTplMgrTab=dicts` · operations.js:6836)
    - 子 Tab：参数字段主表 (`vehTplMgrTab=fields` · operations.js:6836)

### 培训管理（`train` · 默认首页 `trainHome` · data.js:3818）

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
- - **学习项目** (`projects` → `projectsPage()`) — kp_projects.js:1205；可见性 `isOwner()||isManager()||isRegional()` (`custom`)
-   - 子 Tab：认证内训师 (`resTab=lecturers` · roi_plan.js:554)
-   - 子 Tab：年度计划与预算 (`resTab=plan` · roi_plan.js:554)
-   - 子 Tab：教室与试驾车 (`resTab=resources` · roi_plan.js:554)
- - **学情与效果** (`stats` → `statsPage()`) — kp_projects.js:1734；可见性 `isHQ()||isManager()||isRegional()||isExpert()` (`custom`)
-   - 子 Tab：全部活跃知识点 (`statKpFilter=active` · kp_projects.js:1787)
-   - 子 Tab：最薄弱 Top (`statKpFilter=weak` · kp_projects.js:1788)
-   - 子 Tab：训战 ROI 对照 (`statSub=roi` · kp_projects.js:1818)
-   - 子 Tab：对比全国均值 (`radarBase=national` · kp_projects.js:1946)
-   - 子 Tab：全部 (`statCorpusQuad=all` · kp_projects.js:1949)
-   - 子 Tab：标杆示范 (`statCorpusQuad=benchmark` · kp_projects.js:1949)
-   - 子 Tab：待复核误判 (`statCorpusQuad=reviewing` · kp_projects.js:1949)
-   - 子 Tab：按掌握度 (`statPplRank=mastery` · kp_projects.js:1949)
-   - 子 Tab：按实战能力分 (`statPplRank=practice` · kp_projects.js:1949)
-   - 子 Tab：按知识点 (`statSub=kp` · kp_projects.js:1965)
-   - 子 Tab：知识运营通晒 (`statSub=kbops` · kp_projects.js:1967)
-   - 子 Tab：项目效果走势 (`statSub=effect` · kp_projects.js:1979)
- - **门店辅导** (`storeCoach` → `storeCoachPage()`) — training.js:680；可见性 `isOwner()||isManager()||isRegional()` (`custom`)
-   - 子 Tab：入店辅导档案 (`scMain=coach` · training.js:691)
-   - 子 Tab：日常带教与晨会 (`scMain=daily` · training.js:692)
-   - 子 Tab：卡片 (`caseView=card` · training.js:775)
-   - 子 Tab：表格 (`caseView=table` · training.js:775)
-   - 子 Tab：30 天入店辅导 (`scTab=cases` · training.js:798)
-   - 子 Tab：巡店随手记 (`scTab=logs` · training.js:798)
- - **培训配置** (`trainConfig` → `trainConfigPage()`) — train_pages.js:2000；可见性 `isHQ()` (`hq`)
- - **培训总览** (`trainHome` → `trainHomePage()`) — train_pages.js:900；可见性 `isOwner()||isManager()||isRegional()` (`custom`)
-   - 子 Tab：总览与待办 (`thMain=home` · train_pages.js:927)
-   - 子 Tab：课题池 (`thMain=topics` · train_pages.js:928)
- **隐藏/子页路由（不在左侧主菜单直接列出，按 moduleOfPage 归属本模块）**：
  - **智能出题工作台** (`kpAiGen` → `kpAiGenPage()`) — train_ai.js:572；可见性 `isOwner()` (`owner`)
  - **新建学习项目** (`projectForm` → `projectFormPage()`) — train_pages.js:1611；可见性 `isHQ()` (`hq`)
  - **上架发布** (`publish` → `publishPage()`) — train_pages.js:1134；可见性 `isOwner()` (`owner`)
  - **课题池** (`topics` → `topicsPage()`) — train_pages.js:997；可见性 `isOwner()||isManager()||isRegional()` (`custom`)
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
| `renderLinkerModal` | renderLinker | kp_projects.js:459 | - | `lkPage` |
| `newKpModal` | 新增知识点 | kp_projects.js:558 | `addKp` | `newKpModal` |
| `editKpModal` | 编辑知识点 · | kp_projects.js:575 | `saveEditKp` | `editKpModal`, `editKpSubModal` |
| `newDiagQModal` | newDiagQ | kp_projects.js:612 | `addDiagQ` | `editDiagQ`, `newDiagQModal` |
| `manageClassesModal` | 管理班次 · | kp_projects.js:846 | `classAdd`, `classCapSave`, `classRename` | `manageClassesModal` |
| `renderBatchAssignModal` | renderBatchAssign | kp_projects.js:1106 | `batchAssignSubmit` | (函数内打开) |
| `newRemModal` | 指派补训任务（人 × 知识点） | kp_projects.js:1374 | `addRem` | `newRemForPerson`, `newRemModal` |
| `closeProjModal` | 项目结项与调优 · | kp_projects.js:1410 | `closeProject` | `closeProjModal` |
| `viewProjectDetail` | 学习项目详情 · | kp_projects.js:1417 | - | `viewProjDetail` |
| `openDiagModal` | Diag | kp_projects.js:1451 | `submitDiag` | `fixMistake`, `openDiag`, `openDocQuiz`, `openSignQuiz`, `startDiagForPerson` |
| `openMistakesModal` | 错题本单题自测巩固 | kp_projects.js:1494 | - | `ackStaleMistake`, `openMistakes`, `pickMistakeOpt`, `revealMistakeOne`, `submitMistakeRetry` |
| `openPersonModal` | Person | kp_projects.js:1664 | - | `openPerson`, `personRadarBase` |
| `delKpModal` | delKp | kp_projects.js:2012 | - | `delKpModal`, `kpDelModal`, `promptDeleteKp` |
| `openDelKpModal` | DelKp | kp_projects.js:2031 | - | (函数内打开) |
| `bulkMoveModal` | 批量迁移归属目录（ | manage.js:141 | `bulkMove` | `bulkMoveModal` |
| `openTemplateGalleryModal` | 套用知识模板 | manage.js:192 | - | `openTemplateGallery` |
| `saveAsDirTemplate` | 设为本目录模板 | manage.js:231 | `saveDirCustomTpl` | `saveAsDirTemplate` |
| `openSlimImportModal` | SlimImport | manage.js:261 | - | `openImportModal` |
| `renderNewKnowledgeModal` | 导入文件 / 飞书（仅预览） | manage.js:289 | - | `newModalMode`, `newModalRemoveAtt`, `pickNewAuthority`, `pickNewTpl` |
| `edit` | 已归档知识不可直接编辑 | manage.js:575 | - | `createWithTpl`, `edit`, `newQa`, `restore`, `restoreArchived` |
| `renderUnifiedPreviewModal` | 预览 · | manage.js:933 | - | `probeAddSimQ`, `pvProofIdx`, `pvTab`, `pvViewport` |
| `renderSwitchTypeModal` | renderSwitchType | manage.js:1067 | - | (函数内打开) |
| `openApplyTypeSkeletonModal` | 套用知识类型骨架（覆盖整个编辑框） | manage.js:1157 | - | `openApplyTypeSkeletonModal` |
| `exemptPiiModal` | 说明为示例数据并放行 | manage.js:1314 | `exemptPii` | `exemptPiiPrompt` |
| `openRevDiffDrawer` | 左右对照改动比对 · v | manage.js:1432 | - | `openRevDiffDrawer` |
| `openRevImpactDrawer` | 下游影响范围 · 共 | manage.js:1438 | - | `openRevImpactDrawer` |
| `newFolderModal` | 新增二级知识目录 | manage.js:1786 | `addFolder` | `newFolderInParent`, `newFolderModal` |
| `preflight` | preflight | manage.js:1806 | - | `pfAcceptCars`, `pfNarrowInternal`, `preflight` |
| `audit` | 审核发布 · KB- | manage.js:2009 | - | `advanceApprovalStep`, `audit`, `saveAuditComment`, `switchReviewerIdentity` |
| `decide` | 发布成功 · 后续任务 | manage.js:2066 | - | `publish`, `reject` |
| `versions` | 版本记录 · KB- | manage.js:2138 | - | `versions` |
| `feedback` | 提交反馈 / 搜问盲区 / 合规举报 | manage.js:2149 | `feedback` | `dislike`, `fb`, `gap`, `serviceTicket`, `trainFeedback` |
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
| `openVehTplSettingModal` | VehTplSetting | operations.js:3426 | - | `vehTplSetting`, `vehTplSettingTab` |
| `blockForm` | blockForm | operations.js:4713 | `block` | `handoff`, `resolveTask` |
| `openCompAiImportModal` | CompAiImport | operations.js:5061 | - | `compAiImport`, `compBackToStep1` |
| `delCompTrimPrompt` | 确认删除竞品版型 | operations.js:5218 | - | `compTrimDel` |
| `openCompEditModal` | CompEdit | operations.js:5262 | - | `compEdit`, `compNew` |
| `promptDeleteCompetitor` | promptDeleteCompetitor | operations.js:6030 | - | `compDelete` |
| `openVehAnchorModal` | VehAnchor | operations.js:6428 | - | `vehAnchorModal` |
| `openL1OverrideModal` | L1Override | operations.js:6448 | - | `vehL1OverrideModal` |
| `openL2FieldModal` | L2Field | operations.js:6545 | - | `vehL2EditModal` |
| `openAddL3FieldModal` | AddL3Field | operations.js:6580 | - | `vehAddL3FieldModal` |
| `openL3RowEditModal` | L3RowEdit | operations.js:6678 | `saveL3RowEdit` | `vehL3EditRow`, `vehL3RowEdit` |
| `openL3RowDeleteModal` | L3RowDelete | operations.js:6726 | - | `vehL3DelRow`, `vehL3RowDel` |
| `openFieldTplMgrModal` | FieldTplMgr | operations.js:6748 | - | `vehFieldTplMgr` |
| `cityNoteModal` | 添加城市贴士 | read.js:492 | `addCityNote` | `addCityNote` |
| `jsonView` | 结构化知识 · KB- | read.js:549 | - | `json` |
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
| `feishuDigestModal` | 飞书待办反馈摘要预览（演示模拟） | signoff_governance.js:456 | - | `feishuDigest` |
| `newTopicModal` | 提报新培训课题 | signoff_governance.js:514 | `addTopic` | `newTopicModal` |
| `openDocReadDrawer` | DocRead | stats_views.js:814 | - | `openDocReadDrawer` |
| `openTaskNewModal` | 新建任务 | task_center.js:257 | `taskNew` | `taskNewModal` |
| `openTaskCompleteModal` | 完成任务 · | task_center.js:291 | `taskComplete` | `taskCompleteModal` |
| `openTaskAssignModal` | 指派任务 · | task_center.js:303 | `taskAssign` | `taskAssignModal` |
| `openTaskDismissModal` | 忽略任务 · | task_center.js:317 | `taskDismiss` | `taskDismissModal` |
| `newPrimaryFolderModal` | 新增一级目录 | train_pages.js:151 | `addPrimaryFolder` | `newPrimaryFolderModal` |
| `openDirImpactModal` | 目录变更影响面预览 · | train_pages.js:179 | - | `dirImpactModal` |
| `openDelFolderModal` | 删除目录影响面确认 · | train_pages.js:196 | `confirmDelFolder` | `delCustomFolder` |
| `renderPosScopePickerModal` | renderPosScopePicker | train_pages.js:271 | - | `ppChannel`, `ppClearAll`, `ppClearQ`, `ppRemoveChip`, `ppSelectAll` |
| `newTagNodeModal` | newTagNode | train_pages.js:407 | `addTagNode` | `newTagChild`, `newTagRoot` |
| `viewOrgPosDirsModal` | viewOrgPosDirs | train_pages.js:487 | - | `viewOrgPosDirs` |
| `viewTopicModal` | viewTopic | train_pages.js:1002 | - | `viewTopic` |
| `assignTopicKpModal` | assignTopicKp | train_pages.js:1008 | `saveTopicKp` | `assignTopicKpModal`, `topicAdopt`, `topicToQa` |
| `openPushScopeModal` | 配置推送可见范围 · | train_pages.js:1081 | `savePushScope` | `openPushScope` |
| `openSaveProjTplModal` | 将当前项目配置存为可复用模板 | train_pages.js:1445 | `saveProjTpl` | `saveProjTplModal` |
| `newTypeModal` | newType | train_pages.js:2120 | `addTrainType` | `editTrainType`, `newTypeModal` |
| `openNodeKindModal` | NodeKind | train_pages.js:2160 | `saveNodeKind` | `editNodeKindModal`, `newNodeKindModal` |
| `openRelMethodModal` | RelMethod | train_pages.js:2194 | `saveRelMethod` | `editRelMethodModal`, `newRelMethodModal` |
| `newIndicatorModal` | 新增业务评估指标 | train_pages.js:2243 | `addIndicator` | `newIndicatorModal` |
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
| `openDictAddModal` | 新增车身形态字典 | vehicle_tpl.js:127 | `dictAdd` | `dictAddModal` |
| `openTaskRuleEditModal` | 编辑任务规则 · | vehicle_tpl.js:288 | `taskRuleSave` | `taskRuleEditModal` |
| `openKnowTplModal` | 背景与适用范围 | vehicle_tpl.js:365 | `knowTplSave` | `knowTplEditModal`, `knowTplNewModal` |
| `openSearchRuleModal` | SearchRule | vehicle_tpl.js:589 | `searchRuleSave` | `searchRuleEditModal`, `searchRuleNewModal` |
| `roleDialog` | 切换演示身份 | visibility.js:450 | - | `roleDialog` |
| `recallModal` | 🚨 紧急熔断下架 · KB- | visibility.js:478 | `recallDoc` | `recall` |
| `publicEdit` | 制作对外卡片 | visibility.js:562 | `card` | `publicEdit` |
| `cardCheck` | cardCheck | visibility.js:576 | - | `publicAudit`, `withdraw` |
| `grantCourse` | 调整学员与讲义范围 | visibility.js:777 | `grant` | `grant` |
| `openCancelEnrollModal` | 申请取消参训 · | workflow.js:273 | `submitCancelEnroll` | `reqCancelEnroll` |
| `openProjectExamModal` | 项目在线考核 · | workflow.js:313 | `submitProjExam` | `openProjExam` |
| `enrollmentForm` | enrollmentForm | workflow.js:411 | `enrollment` | `assignClass`, `gradeEnroll`, `reassignClass` |
| `submitDiag` | submitDiag | workflow.js:686 | - | (函数内打开) |
| `openLearningPoint` | LearningPoint | workflow.js:753 | - | `openKp` |
| `openAssignReviewModal` | 分派换版复核责任人 · KB- | workflow.js:810 | `assignReviewSave` | `assignReviewModal` |
| `previewLegacy` | 旧版工作区预览 | workspace.js:157 | - | `legacyPreview` |

## 4. 核心 `db.*` 表读写矩阵（按写入方/读取方函数去重）

> “写方”含函数直接写入、表单/动作分支写入；字段级读写已向上汇总到所属 `db.<store>`。完整逐行记录见 `impact-graph.json` 的 `writes` / `reads` 边，或用 `impact.mjs <表名>` 查看。

| 表 (`db.*`) | 中文名 | 业务域 | 写函数数 | 读函数数 | 代表写方（file:line） | 代表读方（file:line） |
|---|---|---|---:|---:|---|---|
| `db._deletedVehicleFieldKeys` | _deletedVehicleFieldKeys | 基础框架与通用状态 | 1 | 5 | deleteUnifiedVehicleField(operations.js:7043) | collectUnifiedVehicleRowDefs(operations.js:2276)<br>deleteUnifiedVehicleField(operations.js:7043)<br>dynamicTrimAddFieldsForVehicle(operations.js:2836)<br>ensureVehicleFieldTemplates(data.js:2494)<br>listUnifiedVehicleFields(data.js:2784) |
| `db._erevSeeded` | _erevSeeded | 基础框架与通用状态 | 1 | 1 | ensureVehicles(operations.js:288) | ensureVehicles(operations.js:287) |
| `db._item23Seeded` | _item23Seeded | 基础框架与通用状态 | 0 | 1 | - | ensureVehicles(operations.js:339) |
| `db._item42R3Migrated` | _item42R3Migrated | 基础框架与通用状态 | 0 | 1 | - | ensureVehicles(operations.js:366) |
| `db._migratedFromV7` | _migratedFromV7 | 基础框架与通用状态 | 1 | 1 | startApp(data.js:3798) | startApp(data.js:3798) |
| `db._yu7gtL2Seeded` | _yu7gtL2Seeded | 基础框架与通用状态 | 1 | 1 | ensureVehicles(operations.js:350) | ensureVehicles(operations.js:349) |
| `db._yu7gtTaglineSeeded` | _yu7gtTaglineSeeded | 基础框架与通用状态 | 1 | 1 | ensureVehicles(operations.js:341) | ensureVehicles(operations.js:340) |
| `db.actor` | actor | 基础框架与通用状态 | 2 | 3 | accessInit(visibility.js:422)<br>switchActor(visibility.js:465) | acceptWorkspace(workspace.js:62)<br>receiveWorkspace(workspace.js:24)<br>whoAmI(visibility.js:35) |
| `db.attemptLog` | attemptLog | 基础框架与通用状态 | 7 | 9 | enrollmentChange(workflow.js:513)<br>prepareAssets(workflow.js:34)<br>quiz(training.js:448)<br>recordPractice(workflow.js:604)<br>submitCoach(coach.js:109) | enrollmentAllowed(workflow.js:234)<br>enrollmentChange(workflow.js:513)<br>projectEffectMetrics(kp_projects.js:786)<br>quiz(training.js:448)<br>recordPractice(workflow.js:604) |
| `db.cfg` | 全局运行参数 | 配置中心与系统字典 | 3 | 22 | toggleAi(events.js:282)<br>saveCfg(events.js:2221)<br>saveKbGovCfg(events.js:2222) | toggleAi(events.js:282)<br>defaultModulesForType(train_pages.js:1236)<br>diagnosticItems(workflow.js:650)<br>feishuDigestModal(signoff_governance.js:466)<br>getReadinessChecks(manage.js:1250) |
| `db.changeEvents` | changeEvents | 自动化任务流转与规则 | 2 | 1 | emitChangeEvent(task_engine.js:295)<br>ensureTaskStore(task_engine.js:4) | emitChangeEvent(task_engine.js:295) |
| `db.classes` | 课程/班次表 | 培训项目、学习与效果 | 3 | 45 | accessInit(visibility.js:438)<br>makeCourse(training.js:1249)<br>saveLinker(kp_projects.js:514) | accessInit(visibility.js:437)<br>audit(manage.js:2048)<br>badgeFor(shell.js:128)<br>classOf(training.js:13)<br>computeDirImpact(train_pages.js:174) |
| `db.coaching` | 情景演练点评记录 | 门店辅导与日常带教 | 1 | 5 | submitCoach(coach.js:100) | coaching(coach.js:3)<br>guardAction(visibility.js:667)<br>kpSignalDiagnosis(corpus_diag.js:255)<br>statsPersonDrillState(stats_views.js:59)<br>submitCoach(coach.js:100) |
| `db.commodityCatalog` | 商品中台车型池 | 基础框架与通用状态 | 1 | 13 | ensureCommodityCatalog(operations.js:228) | applyVehCommoditySync(operations.js:1310)<br>commodityByName(operations.js:238)<br>commodityBySpu(operations.js:235)<br>computeCommoditySyncChanges(operations.js:1238)<br>deleteVehicle(operations.js:1577) |
| `db.competitors` | 竞品对标库 | 车型主数据、参数字段与能源 | 3 | 20 | deleteCompetitor(operations.js:6023)<br>saveCompetitorFromModal(operations.js:5989)<br>toggleCompetitorStatus(operations.js:6006) | cmpPickerOpen(events.js:568)<br>compareWithComp(events.js:384)<br>allCompetitors(operations.js:4736)<br>cmpEditPage(operations.js:5655)<br>compByCol(operations.js:4157) |
| `db.corpusRichProfiles` | corpusRichProfiles | 基础框架与通用状态 | 0 | 2 | - | personTenureInfo(corpus_diag.js:918)<br>statsPersonPageHtml(corpus_diag.js:1136) |
| `db.corpusSignals` | corpusSignals | 基础框架与通用状态 | 4 | 18 | importExternalCorpusJson(corpus_diag.js:633)<br>resolveCorpusDispute(corpus_diag.js:369)<br>saveCorpusSignalIngest(corpus_diag.js:474)<br>submitCorpusDispute(corpus_diag.js:354) | corpusEscalateHq(corpus_diag.js:432)<br>corpusPromoteShowcase(corpus_diag.js:454)<br>corpusSignalsList(corpus_diag.js:204)<br>findCorpusSignal(corpus_diag.js:208)<br>guardAction(visibility.js:702) |
| `db.customFolders` | 自定义二级目录 | 知识库、模板与目录治理 | 2 | 5 | confirmDelFolder(train_pages.js:226)<br>saveNewFolder(manage.js:1793) | catalogCfgPage(train_pages.js:584)<br>catalogTree(data.js:469)<br>confirmDelFolder(train_pages.js:219)<br>openDelFolderModal(train_pages.js:198)<br>saveNewFolder(manage.js:1793) |
| `db.customPrimaryFolders` | 自定义一级目录 | 知识库、模板与目录治理 | 1 | 2 | saveNewPrimaryFolder(train_pages.js:157) | catalogTree(data.js:470)<br>saveNewPrimaryFolder(train_pages.js:157) |
| `db.customTemplates` | 自定义目录模板表 | 知识库、模板与目录治理 | 2 | 2 | ensureCustomTemplates(data.js:782)<br>ensureKnowledgeTemplates(data.js:287) | ensureCustomTemplates(data.js:783)<br>ensureKnowledgeTemplates(data.js:271) |
| `db.customTrainTypes` | 历史自定义培训类型表 | 培训项目、学习与效果 | 1 | 2 | clearLegacyCustomTrainTypes(data.js:1624) | clearLegacyCustomTrainTypes(data.js:1624)<br>ensureTrainDicts(data.js:1613) |
| `db.diagQuestions` | 诊断题库 | 知识点、题库与演练备料 | 12 | 57 | confirmAllKpQs(events.js:880)<br>confirmKpQ(events.js:874)<br>confirmPaperPendingQs(events.js:1431)<br>unbindKpQ(events.js:1325)<br>addDiagQ(kp_projects.js:637) | confirmAllKpQs(events.js:880)<br>confirmKpQ(events.js:873)<br>confirmPaperPendingQs(events.js:1430)<br>pickMistakeOpt(events.js:1710)<br>submitMistakeRetry(events.js:1741) |
| `db.dicts` | 全局字典集合 | 配置中心与系统字典 | 14 | 39 | addTrainType(train_pages.js:2134)<br>delNodeKind(train_pages.js:2190)<br>delRelMethod(train_pages.js:2222)<br>delSearchRule(vehicle_tpl.js:648)<br>delTrainType(train_pages.js:2154) | addTrainType(train_pages.js:2135)<br>applyPfType(train_pages.js:1501)<br>buildCompareEnergyKpiRows(operations.js:4421)<br>buildFieldVehicleTypeDefs(data.js:2598)<br>catalog(operations.js:3885) |
| `db.dirRules` | 目录权限与审批规则表 | 知识库、模板与目录治理 | 11 | 30 | setDirFlow(events.js:1173)<br>setDirViewScope(events.js:1188)<br>toggleDirCoOwner(events.js:1168)<br>toggleDirReviewRole(events.js:1180)<br>confirmPosScopePicker(train_pages.js:389) | setDirFlow(events.js:1173)<br>setDirViewScope(events.js:1187)<br>toggleDirCoOwner(events.js:1167)<br>toggleDirDefScene(events.js:1193)<br>toggleDirReviewRole(events.js:1178) |
| `db.dislikes` | dislikes | 基础框架与通用状态 | 1 | 2 | dislike(events.js:84) | dislike(events.js:85)<br>articleBodyHtml(read.js:518) |
| `db.docs` | 知识文档主表 | 知识库、模板与目录治理 | 8 | 53 | accessInit(visibility.js:423)<br>cascadeVehicleName(operations.js:1587)<br>confirmDelFolder(train_pages.js:224)<br>decide(manage.js:2110)<br>deleteVehicle(operations.js:1563) | aiGenDrillScript(events.js:258)<br>newDrillAiModal(events.js:249)<br>pfOpenAiWorkbench(events.js:140)<br>pfPaperDoGen(events.js:1468)<br>accessInit(visibility.js:423) |
| `db.drills` | 情景演练库 | 知识点、题库与演练备料 | 2 | 32 | saveDrill(kp_projects.js:728)<br>saveLinker(kp_projects.js:529) | allDrills(coach.js:1)<br>badgeFor(shell.js:128)<br>computeDirImpact(train_pages.js:175)<br>computeImpact(task_engine.js:81)<br>configPage(train_pages.js:2112) |
| `db.editLocks` | editLocks | 基础框架与通用状态 | 4 | 4 | cleanExpiredLocks(manage.js:529)<br>edit(manage.js:649)<br>releaseMyEditLock(manage.js:547)<br>startLockHeartbeat(manage.js:541) | cleanExpiredLocks(manage.js:531)<br>edit(manage.js:599)<br>releaseMyEditLock(manage.js:545)<br>startLockHeartbeat(manage.js:540) |
| `db.enrollments` | enrollments | 基础框架与通用状态 | 13 | 44 | markProjDocRead(events.js:631)<br>enrollProject(workflow.js:197)<br>enrollmentChange(workflow.js:463)<br>markProjectDocRead(workflow.js:86)<br>markProjectDrillDone(workflow.js:108) | markProjDocRead(events.js:628)<br>startProjDrill(events.js:624)<br>badgeFor(shell.js:131)<br>batchAdminSign(workflow.js:524)<br>batchAssignModal(kp_projects.js:1090) |
| `db.evalDims` | 能力评价维度 | 培训项目、学习与效果 | 1 | 11 | saveEvalDims(events.js:2218) | aggregatePersonDiagnosis(training.js:541)<br>evalDimsOf(kp_projects.js:1559)<br>groupRadarItems(kp_projects.js:1587)<br>personBaselineInfo(kp_projects.js:1633)<br>personRadarItems(kp_projects.js:1568) |
| `db.fav` | 收藏记录 | 基础框架与通用状态 | 0 | 5 | - | fav(events.js:97)<br>favBtn(shell.js:429)<br>home(shell.js:413)<br>library(read.js:394)<br>switchActor(visibility.js:464) |
| `db.fieldScores` | fieldScores | 基础框架与通用状态 | 1 | 4 | submitCoach(coach.js:101) | aggregatePersonDiagnosis(training.js:537)<br>personRadarItems(kp_projects.js:1563)<br>statsKpRows(stats_views.js:230)<br>submitCoach(coach.js:106) |
| `db.focus` | focus | 基础框架与通用状态 | 5 | 4 | vehClearFocus(events.js:521)<br>confirmVehOffline(operations.js:1227)<br>deleteVehicle(operations.js:1568)<br>setFocus(operations.js:482)<br>switchActor(visibility.js:467) | actionFor(read.js:483)<br>comparisonCols(operations.js:4297)<br>contextPicker(operations.js:480)<br>focusCar(operations.js:479) |
| `db.folderOverrides` | folderOverrides | 基础框架与通用状态 | 3 | 4 | moveChildFolder(train_pages.js:128)<br>reorderChildFolder(train_pages.js:145)<br>saveDirRule(train_pages.js:21) | catalogTree(data.js:471)<br>moveChildFolder(train_pages.js:129)<br>reorderChildFolder(train_pages.js:146)<br>saveDirRule(train_pages.js:22) |
| `db.groupRegistry` | groupRegistry | 基础框架与通用状态 | 1 | 3 | ensureGroupRegistry(data.js:521) | allDirGroupNames(data.js:525)<br>ensureGroupRegistry(data.js:522)<br>groupInfoByName(data.js:528) |
| `db.huddleVotes` | huddleVotes | 基础框架与通用状态 | 2 | 1 | huddleVote(events.js:668)<br>huddle(training.js:1291) | huddle(training.js:1292) |
| `db.indicators` | 业务评估指标库 | 培训项目、学习与效果 | 2 | 5 | toggleIndicator(events.js:1378)<br>addIndicator(train_pages.js:2249) | toggleIndicator(events.js:1378)<br>addIndicator(train_pages.js:2250)<br>newTypeModal(train_pages.js:2123)<br>projectFormPage(train_pages.js:1654)<br>trainConfigPage(train_pages.js:2013) |
| `db.knowledgeTemplates` | 知识模板配置表 | 知识库、模板与目录治理 | 5 | 24 | copyKnowTpl(vehicle_tpl.js:459)<br>ensureKnowledgeTemplates(data.js:268)<br>publishKnowTpl(vehicle_tpl.js:469)<br>saveDirCustomTemplate(manage.js:256)<br>saveKnowTpl(vehicle_tpl.js:428) | applySkeletonTypeDirect(manage.js:1166)<br>applyTemplateFromGallery(manage.js:215)<br>applyTypeChangeToDraft(manage.js:1150)<br>catalogCfgPage(train_pages.js:724)<br>confirmSwitchType(manage.js:1114) |
| `db.kps` | 知识点表 | 知识点、题库与演练备料 | 7 | 82 | adoptSubPoint(events.js:832)<br>addKp(kp_projects.js:571)<br>cascadeVehicleName(operations.js:1594)<br>deleteKp(kp_projects.js:2056)<br>deleteVehicle(operations.js:1566) | adoptSubPoint(events.js:832)<br>newDrillAiModal(events.js:247)<br>newQaForKp(events.js:1112)<br>newStdForKp(events.js:1113)<br>pfOpenAiWorkbench(events.js:142) |
| `db.largeKB` | largeKB | 基础框架与通用状态 | 0 | 1 | - | startApp(data.js:3787) |
| `db.lecturers` | 讲师库 | 培训项目、学习与效果 | 3 | 19 | deleteLecturer(roi_plan.js:1238)<br>saveLecturer(roi_plan.js:1125)<br>toggleLecturerStatus(roi_plan.js:1160) | lecViewSchedule(events.js:1573)<br>affectedScheduleCount(roi_plan.js:1146)<br>confirmDeleteLecturer(roi_plan.js:1262)<br>deleteKp(kp_projects.js:2047)<br>deleteLecturer(roi_plan.js:1231) |
| `db.likes` | 点赞记录 | 基础框架与通用状态 | 0 | 4 | - | helpful(events.js:82)<br>articleBodyHtml(read.js:518)<br>switchActor(visibility.js:464)<br>tickets(signoff_governance.js:492) |
| `db.logs` | logs | 基础框架与通用状态 | 1 | 2 | logAnswer(read.js:269) | logAnswer(read.js:269)<br>statsPage(kp_projects.js:1798) |
| `db.mistakes` | mistakes | 基础框架与通用状态 | 3 | 16 | ackStaleMistake(events.js:1758)<br>submitMistakeRetry(events.js:1746)<br>recordMistakesRemedialsAndClose(workflow.js:653) | ackStaleMistake(events.js:1756)<br>submitMistakeRetry(events.js:1740)<br>aggregatePersonDiagnosis(training.js:551)<br>diagnosticItems(workflow.js:622)<br>kpSignalDiagnosis(corpus_diag.js:234) |
| `db.next` | next | 自动化任务流转与规则 | 2 | 1 | makeTaskId(task_engine.js:111)<br>saveDraft(manage.js:1942) | makeTaskId(task_engine.js:110) |
| `db.notices` | 消息通知 | 反馈工单、复核与消息 | 28 | 30 | dispatchPersonDiag(events.js:703)<br>dispatchStoreDiag(events.js:697)<br>notice(events.js:1779)<br>readAll(events.js:1778)<br>remind(events.js:673) | dispatchPersonDiag(events.js:703)<br>dispatchStoreDiag(events.js:697)<br>notice(events.js:1779)<br>readAll(events.js:1778)<br>remind(events.js:673) |
| `db.permissionsV5` | permissionsV5 | 基础框架与通用状态 | 1 | 1 | accessInit(visibility.js:422) | accessInit(visibility.js:421) |
| `db.person` | person | 基础框架与通用状态 | 5 | 83 | asPerson(events.js:663)<br>notice(events.js:1779)<br>switchLearnDemo(events.js:1772)<br>switchReviewerIdentity(events.js:1136)<br>ensureLearnerInScope(training.js:39) | ackStaleMistake(events.js:1756)<br>markProjDocRead(events.js:631)<br>openPersonPage(events.js:1512)<br>openSelfAbility(events.js:1524)<br>readCourse(events.js:650) |
| `db.personWeakNotes` | personWeakNotes | 基础框架与通用状态 | 2 | 6 | delPersonWeakNote(events.js:756)<br>savePersonWeakNote(training.js:971) | delPersonWeakNote(events.js:755)<br>aggregatePersonDiagnosis(training.js:573)<br>editPersonWeakModal(training.js:955)<br>openPersonModal(kp_projects.js:1687)<br>savePersonWeakNote(training.js:973) |
| `db.privateState` | privateState | 基础框架与通用状态 | 1 | 1 | switchActor(visibility.js:463) | switchActor(visibility.js:466) |
| `db.projects` | 学习项目表 | 培训项目、学习与效果 | 20 | 66 | markProjDocRead(events.js:631)<br>addProject(kp_projects.js:1404)<br>addProjectClass(kp_projects.js:905)<br>batchAdminSign(workflow.js:541)<br>closeProject(kp_projects.js:1436) | markProjDocRead(events.js:628)<br>startProjDrill(events.js:623)<br>addProject(kp_projects.js:1402)<br>addProjectClass(kp_projects.js:895)<br>applyProjectTemplate(train_pages.js:1421) |
| `db.projectTemplates` | 项目模板表 | 培训项目、学习与效果 | 4 | 10 | delProjTpl(events.js:861)<br>projectTemplatesAll(data.js:1637)<br>saveProjectTemplate(train_pages.js:1475)<br>editProjTpl(events.js:2294) | delProjTpl(events.js:858)<br>editProjTpl(events.js:866)<br>applyProjectTemplate(train_pages.js:1415)<br>initProjectForm(train_pages.js:1369)<br>projectFormPage(train_pages.js:1661) |
| `db.readiness` | readiness | 基础框架与通用状态 | 4 | 12 | enrollmentChange(workflow.js:509)<br>quiz(training.js:444)<br>submitDiag(workflow.js:709)<br>submitProjectExam(workflow.js:374) | calcReadiness(training.js:72)<br>corpusEscalateHq(corpus_diag.js:432)<br>enrollmentChange(workflow.js:514)<br>kpSignalDiagnosis(corpus_diag.js:232)<br>learnCorpusKpCardExtra(corpus_diag.js:764) |
| `db.recent` | recent | 基础框架与通用状态 | 2 | 7 | wikiDoc(events.js:110)<br>readDoc(read.js:473) | wikiDoc(events.js:110)<br>globalSearch(events.js:9)<br>home(shell.js:413)<br>library(read.js:394)<br>readDoc(read.js:473) |
| `db.remedials` | remedials | 基础框架与通用状态 | 8 | 35 | remindRem(events.js:1635)<br>addRem(kp_projects.js:1391)<br>closeRemedials(workflow.js:591)<br>confirmDispatchPdca(training.js:1162)<br>corpusDispatchDrill(corpus_diag.js:397) | remindCaseTasks(events.js:818)<br>remindRem(events.js:1627)<br>addRem(kp_projects.js:1385)<br>aggregatePersonDiagnosis(training.js:552)<br>badgeFor(shell.js:124) |
| `db.resources` | 培训资源库 | 培训项目、学习与效果 | 3 | 16 | cycleResourceStatus(roi_plan.js:1206)<br>deleteResource(roi_plan.js:1276)<br>saveResource(roi_plan.js:1178) | resViewSchedule(events.js:1585)<br>affectedScheduleCount(roi_plan.js:1146)<br>confirmDeleteResource(roi_plan.js:1300)<br>cycleResourceStatus(roi_plan.js:1201)<br>deleteResource(roi_plan.js:1271) |
| `db.review` | 审核发布队列 | 知识库、模板与目录治理 | 7 | 18 | abandonRevision(events.js:1010)<br>deleteMyDraft(events.js:1018)<br>restoreArchived(events.js:1005)<br>confirmDelFolder(train_pages.js:225)<br>decide(manage.js:2111) | abandonRevision(events.js:1010)<br>deleteMyDraft(events.js:1018)<br>restoreArchived(events.js:1005)<br>badgeFor(shell.js:125)<br>byId(data.js:3801) |
| `db.revision` | revision | 基础框架与通用状态 | 3 | 5 | ackRevision(workspace.js:59)<br>prepareAssets(workflow.js:33)<br>save(data.js:3749) | acceptWorkspace(workspace.js:61)<br>importLegacy(workspace.js:178)<br>previewLegacy(workspace.js:167)<br>receiveWorkspace(workspace.js:23)<br>save(data.js:3749) |
| `db.richV4` | richV4 | 基础框架与通用状态 | 1 | 1 | richInit(rich.js:6) | richInit(rich.js:5) |
| `db.roiSlots` | roiSlots | 基础框架与通用状态 | 2 | 6 | deleteRoiSlot(roi_plan.js:997)<br>saveRoiSlot(roi_plan.js:971) | deleteRoiSlot(roi_plan.js:996)<br>exportRoiCsv(roi_plan.js:1026)<br>getScopedRoiSlots(roi_plan.js:215)<br>promptDeleteRoiSlot(roi_plan.js:1003)<br>saveRoiSlot(roi_plan.js:971) |
| `db.schemaVersion` | schemaVersion | 基础框架与通用状态 | 0 | 1 | - | configPage(train_pages.js:2112) |
| `db.searchEval` | 检索评测集 | 基础框架与通用状态 | 2 | 4 | addProbeToEval(vehicle_tpl.js:515)<br>searchEvalAll(data.js:1642) | addProbeToEval(vehicle_tpl.js:511)<br>runSearchEval(vehicle_tpl.js:477)<br>searchConfigPanel(vehicle_tpl.js:575)<br>searchEvalAll(data.js:1642) |
| `db.securityLog` | securityLog | 基础框架与通用状态 | 2 | 2 | accessInit(visibility.js:422)<br>recordSecurityEvent(visibility.js:475) | accessPage(visibility.js:512)<br>recordSecurityEvent(visibility.js:475) |
| `db.serviceLogs` | serviceLogs | 基础框架与通用状态 | 4 | 3 | clearServiceLogs(events.js:840)<br>delServiceLog(events.js:839)<br>doneIssue(events.js:838)<br>ensureTaskStore(task_engine.js:7) | delServiceLog(events.js:839)<br>ensureTaskStore(task_engine.js:7)<br>trouble(tools.js:11) |
| `db.sessions` | sessions | 基础框架与通用状态 | 2 | 4 | startCoach(coach.js:78)<br>submitCoach(coach.js:88) | coachCard(coach.js:35)<br>coachingPage(coach.js:60)<br>startCoach(coach.js:78)<br>submitCoach(coach.js:82) |
| `db.signLogs` | signLogs | 基础框架与通用状态 | 3 | 14 | confirmSign(signoff_governance.js:93)<br>prepareAssets(workflow.js:22)<br>verifyTaskSignoff(signoff_governance.js:243) | confirmSign(signoff_governance.js:91)<br>managerCockpitHtml(shell.js:328)<br>myLearningTodoSummary(training.js:87)<br>myPendingSignoffs(signoff_governance.js:20)<br>mySignoffPage(signoff_governance.js:303) |
| `db.signoffs` | 必签记录 | 必签与合规签收 | 4 | 34 | closeSignoff(signoff_governance.js:261)<br>createSignoff(signoff_governance.js:220)<br>signoffDocUnread(stats_views.js:699)<br>submitTaskSignoff(signoff_governance.js:232) | openSignQuiz(events.js:1286)<br>signToProject(events.js:1302)<br>buildKbOpsRows(kp_projects.js:1716)<br>closeSignoff(signoff_governance.js:257)<br>computeDirImpact(train_pages.js:176) |
| `db.stats` | stats | 基础框架与通用状态 | 3 | 1 | decide(manage.js:2111)<br>publishMinorFast(manage.js:1975)<br>readDoc(read.js:473) | statsPage(kp_projects.js:1807) |
| `db.storeCases` | 入店辅导档案 | 门店辅导与日常带教 | 15 | 36 | advanceCaseStage(events.js:724)<br>confirmCloseCoachCase(events.js:778)<br>delPdca(events.js:767)<br>extendCoachCase(events.js:807)<br>promoteCoachShowcase(events.js:799) | advanceCaseStage(events.js:721)<br>checkToPdca(events.js:762)<br>confirmCloseCoachCase(events.js:775)<br>delPdca(events.js:766)<br>dispatchStoreDiag(events.js:692) |
| `db.storeCoaching` | 巡店随手记 | 门店辅导与日常带教 | 4 | 15 | coachLogStatus(events.js:641)<br>promoteCoachShowcase(events.js:789)<br>deleteKp(kp_projects.js:2048)<br>saveCoachLog(training.js:1067) | coachLogStatus(events.js:638)<br>promoteCoachShowcase(events.js:789)<br>addCoachLogModal(training.js:1022)<br>aggregatePersonDiagnosis(training.js:565)<br>collectUnadoptedSubs(training.js:808) |
| `db.stores` | stores | 基础框架与通用状态 | 0 | 12 | - | grantCourse(visibility.js:785)<br>lecturerInlineFormHtml(roi_plan.js:854)<br>matchCorpusPersonByStoreAndId(corpus_diag.js:599)<br>newCoachCaseModal(training.js:1089)<br>regionOfStore(roi_plan.js:68) |
| `db.tagTrees` | 自定义标签树 | 知识库、模板与目录治理 | 5 | 9 | addInlineChildTag(train_pages.js:449)<br>deleteTagNode(train_pages.js:459)<br>ensureTagTrees(data.js:693)<br>saveTagNode(train_pages.js:425)<br>saveTagNodeDetail(train_pages.js:440) | addInlineChildTag(train_pages.js:451)<br>catalogCfgPage(train_pages.js:508)<br>countTagNodes(data.js:708)<br>deleteTagNode(train_pages.js:458)<br>ensureTagTrees(data.js:694) |
| `db.taskRules` | 任务流转规则 | 自动化任务流转与规则 | 4 | 7 | applyTaskRulePreset(vehicle_tpl.js:225)<br>ensureTaskStore(task_engine.js:11)<br>saveTaskRuleEdit(vehicle_tpl.js:310)<br>toggleTaskRule(vehicle_tpl.js:284) | applyTaskRulePreset(vehicle_tpl.js:222)<br>applyTaskRules(task_engine.js:160)<br>ensureTaskStore(task_engine.js:11)<br>openTaskRuleEditModal(vehicle_tpl.js:291)<br>saveTaskRuleEdit(vehicle_tpl.js:306) |
| `db.tasks` | 待办任务表 | 自动化任务流转与规则 | 20 | 33 | remindCaseTasks(events.js:825)<br>remindRem(events.js:1634)<br>applyTaskRules(task_engine.js:253)<br>assignTask(task_engine.js:380)<br>completeTask(task_engine.js:368) | remindCaseTasks(events.js:824)<br>remindRem(events.js:1629)<br>applyTaskRules(task_engine.js:179)<br>assignTask(task_engine.js:375)<br>completeTask(task_engine.js:361) |
| `db.tickets` | 反馈工单 | 反馈工单、复核与消息 | 6 | 15 | corpusEscalateHq(corpus_diag.js:424)<br>decide(manage.js:2115)<br>saveDraft(manage.js:1944)<br>saveTicketAssign(signoff_governance.js:444)<br>submitTicket(manage.js:2163) | articleBodyHtml(read.js:520)<br>badgeFor(shell.js:126)<br>buildKbOpsRows(kp_projects.js:1715)<br>corpusEscalateHq(corpus_diag.js:425)<br>decide(manage.js:2113) |
| `db.topicsPool` | 培训课题池 | 知识点、题库与演练备料 | 9 | 19 | topicIgnore(events.js:1308)<br>addProject(kp_projects.js:1405)<br>addTopic(signoff_governance.js:521)<br>closeProject(kp_projects.js:1444)<br>decide(manage.js:2112) | topicAdopt(events.js:1306)<br>topicIgnore(events.js:1308)<br>topicToQa(events.js:1307)<br>addProject(kp_projects.js:1405)<br>addTopic(signoff_governance.js:520) |
| `db.trainingBudgetPlan` | trainingBudgetPlan | 基础框架与通用状态 | 1 | 2 | saveBudgetPlan(roi_plan.js:1093) | planSubHtml(roi_plan.js:583)<br>saveBudgetPlan(roi_plan.js:1093) |
| `db.trainingSchedules` | 培训排期 | 培训项目、学习与效果 | 5 | 22 | cancelSchedule(roi_plan.js:1083)<br>deleteLecturer(roi_plan.js:1235)<br>deleteResource(roi_plan.js:1274)<br>deleteSchedule(roi_plan.js:1310)<br>saveSchedule(roi_plan.js:1054) | affectedScheduleCount(roi_plan.js:1146)<br>cancelSchedule(roi_plan.js:1080)<br>confirmDeleteSchedule(roi_plan.js:1333)<br>deleteLecturer(roi_plan.js:1234)<br>deleteResource(roi_plan.js:1274) |
| `db.vehicleFieldTemplates` | 参数字段主表 | 车型主数据、参数字段与能源 | 8 | 24 | addManualCompExtraField(operations.js:5475)<br>deleteUnifiedVehicleField(operations.js:7042)<br>ensureVehicleFieldTemplates(data.js:2484)<br>promoteCustomFieldToTemplate(operations.js:6182)<br>saveCompetitorFromModal(operations.js:5853) | addAiExtraRow(operations.js:5498)<br>addManualCompExtraField(operations.js:5473)<br>applyTrimFieldToAll(operations.js:2676)<br>buildCompDynamicFieldsHtml(operations.js:5412)<br>buildCompEditorInnerHtml(operations.js:5566) |
| `db.vehicleL1Fields` | 中台 L1 字段表 | 基础框架与通用状态 | 8 | 26 | addManualCompExtraField(operations.js:5475)<br>deleteUnifiedVehicleField(operations.js:7042)<br>ensureVehicleL1Fields(data.js:2735)<br>promoteCustomFieldToTemplate(operations.js:6182)<br>saveCompetitorFromModal(operations.js:5853) | addAiExtraRow(operations.js:5498)<br>addManualCompExtraField(operations.js:5473)<br>applyTrimFieldToAll(operations.js:2676)<br>buildCompDynamicFieldsHtml(operations.js:5412)<br>buildCompEditorInnerHtml(operations.js:5566) |
| `db.vehicles` | 车型档案表 | 车型主数据、参数字段与能源 | 44 | 95 | vehPriceAuto(events.js:530)<br>addCustomSpecRow(operations.js:2984)<br>addVehTrim(operations.js:2886)<br>adoptL1PendingMaster(operations.js:6511)<br>applyExcelPaste(operations.js:3014) | vehPriceAuto(events.js:528)<br>vehReadinessModal(events.js:508)<br>vehToggleEditMode(events.js:442)<br>addCustomSpecRow(operations.js:2977)<br>addVehTrim(operations.js:2882) |
| `db.vehicleTemplates` | 旧车型模板表 | 车型主数据、参数字段与能源 | 1 | 7 | ensureVehicleTemplates(vehicle_tpl.js:18) | ensureVehicleFieldTemplates(data.js:2533)<br>ensureVehicleTemplates(vehicle_tpl.js:17)<br>ensureVehicles(operations.js:269)<br>saveNewVehicle(operations.js:1142)<br>templateOfPowertrain(vehicle_tpl.js:46) |
| `db.viewLogs` | viewLogs | 基础框架与通用状态 | 1 | 8 | recordDocView(read.js:449) | docReadCoverage(stats_views.js:462)<br>docReadLogsAll(stats_views.js:454)<br>docReadSummary(stats_views.js:506)<br>nextViewLogId(read.js:439)<br>personReadHistoryRows(stats_views.js:881) |

## 5. 重点子字段读写消费矩阵（细粒度追踪）

覆盖 `vehicleTemplates.*`、`vehicleFieldTemplates.*`、`dicts.powertrainTypes.*`（含 `energyKpis`）、`dirRule.*`（`editScope`/`reviewRoles`/`coOwners`/`viewScope*`）、`cfg.*` 等配置与高频字段：

| 字段路径 | 写方（前 6） | 非配置业务读方 / 读方（前 8） | 查询命令 |
|---|---|---|---|
| `db.cfg.diagCount` | saveCfg(events.js:2221) | diagnosticItems(workflow.js:650)<br>trainConfigPage(train_pages.js:2012) | `node 开发源码/scripts/impact.mjs cfg.diagCount` |
| `db.cfg.expWarn` | saveKbGovCfg(events.js:2222) | getReadinessChecks(manage.js:1250)<br>isExpiring(visibility.js:288)<br>kbConfigPage(train_pages.js:1992) | `node 开发源码/scripts/impact.mjs cfg.expWarn` |
| `db.cfg.feishuDigest` | saveKbGovCfg(events.js:2222) | feishuDigestModal(signoff_governance.js:466)<br>kbConfigPage(train_pages.js:1992) | `node 开发源码/scripts/impact.mjs cfg.feishuDigest` |
| `db.cfg.limit` | saveCfg(events.js:2221) | projectFormPage(train_pages.js:1637)<br>projectsPage(kp_projects.js:1304)<br>trainConfigPage(train_pages.js:2012) | `node 开发源码/scripts/impact.mjs cfg.limit` |
| `db.cfg.passScore` | saveCfg(events.js:2221) | defaultModulesForType(train_pages.js:1236)<br>newKpModal(kp_projects.js:561)<br>projExamPassScore(workflow.js:297)<br>quiz(training.js:447)<br>renderCoachCaseDetail(training.js:904)<br>statsPage(kp_projects.js:1953)<br>statsPeopleRows(stats_views.js:89)<br>statsPersonDrillState(stats_views.js:58) | `node 开发源码/scripts/impact.mjs cfg.passScore` |
| `db.cfg.useAi` | toggleAi(events.js:282) | toggleAi(events.js:282)<br>globalSearch(events.js:9)<br>library(read.js:390) | `node 开发源码/scripts/impact.mjs cfg.useAi` |
| `db.dicts.powertrainTypes` | ensureDicts(vehicle_tpl.js:5) | buildCompareEnergyKpiRows(operations.js:4421)<br>dictsConfigPanel(vehicle_tpl.js:95)<br>enabledPowertrainTypeDefs(data.js:2591)<br>normalizeLegacyPowertrain(data.js:2143) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes` |
| `db.dicts.powertrainTypes[]` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4459)<br>enabledPowertrainTypeDefs(data.js:2592)<br>normalizeLegacyPowertrain(data.js:2144)<br>normalizeOneFieldVehicleType(data.js:2622)<br>openVehTplSettingModal(operations.js:3430)<br>powertrainMeta(vehicle_tpl.js:26)<br>renderVehicleDetail(operations.js:3733) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[]` |
| `db.dicts.powertrainTypes[].badge` | （无直接字段写边/字面量写入） | catalog(operations.js:3916)<br>commodityPreviewHtml(operations.js:1057)<br>renderVehicleDetail(operations.js:3661)<br>vehAdminPage(operations.js:4031) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].badge` |
| `db.dicts.powertrainTypes[].combCltc` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4466) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].combCltc` |
| `db.dicts.powertrainTypes[].enabled` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4459)<br>catalog(operations.js:3885)<br>dictsConfigPanel(vehicle_tpl.js:107)<br>enabledPowertrainTypeDefs(data.js:2592)<br>vehAdminPage(operations.js:3985) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].enabled` |
| `db.dicts.powertrainTypes[].energyKpis` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4460)<br>dictsConfigPanel(vehicle_tpl.js:106) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].energyKpis` |
| `db.dicts.powertrainTypes[].energyKpis[]` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4479) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].energyKpis[]` |
| `db.dicts.powertrainTypes[].energyKpis[].k` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4479) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].energyKpis[].k` |
| `db.dicts.powertrainTypes[].energyKpis[].label` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4479)<br>dictsConfigPanel(vehicle_tpl.js:106) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].energyKpis[].label` |
| `db.dicts.powertrainTypes[].energyKpis[].unit` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4483)<br>dictsConfigPanel(vehicle_tpl.js:106) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].energyKpis[].unit` |
| `db.dicts.powertrainTypes[].engineSpec` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4471) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].engineSpec` |
| `db.dicts.powertrainTypes[].fuelCons` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4467) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].fuelCons` |
| `db.dicts.powertrainTypes[].id` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4459)<br>buildFieldVehicleTypeDefs(data.js:2598)<br>catalog(operations.js:3916)<br>dictsConfigPanel(vehicle_tpl.js:103)<br>enabledPowertrainTypeDefs(data.js:2592)<br>normalizeFieldVehicleTypes(data.js:2629)<br>normalizeLegacyPowertrain(data.js:2144)<br>normalizeOneFieldVehicleType(data.js:2621) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].id` |
| `db.dicts.powertrainTypes[].label` | （无直接字段写边/字面量写入） | catalog(operations.js:3916)<br>commodityPreviewHtml(operations.js:1057)<br>dictsConfigPanel(vehicle_tpl.js:104)<br>normalizeOneFieldVehicleType(data.js:2621)<br>openDictAddModal(vehicle_tpl.js:137)<br>openVehBaseModal(operations.js:1432)<br>powertrainMeta(vehicle_tpl.js:26)<br>renderVehicleDetail(operations.js:3661) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].label` |
| `db.dicts.powertrainTypes[].order` | （无直接字段写边/字面量写入） | **0（疑似零消费）** | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].order` |
| `db.dicts.powertrainTypes[].pt` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4466) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].pt` |
| `db.dicts.powertrainTypes[].short` | （无直接字段写边/字面量写入） | dictsConfigPanel(vehicle_tpl.js:105)<br>normalizeOneFieldVehicleType(data.js:2621)<br>powertrainMeta(vehicle_tpl.js:26)<br>relatedVehicleQuickCardHtml(read.js:350) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].short` |
| `db.dicts.powertrainTypes[].tankVolume` | （无直接字段写边/字面量写入） | buildCompareEnergyKpiRows(operations.js:4473) | `node 开发源码/scripts/impact.mjs dicts.powertrainTypes[].tankVolume` |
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
| `dirRule.approvalFlow` | setDirFlow(events.js:1173)<br>setDirViewScope(events.js:1188)<br>toggleDirCoOwner(events.js:1168)<br>toggleDirReviewRole(events.js:1180)<br>confirmPosScopePicker(train_pages.js:389)<br>enableDirCustomRule(train_pages.js:78) | setDirViewScope(events.js:1188)<br>toggleDirCoOwner(events.js:1168)<br>toggleDirReviewRole(events.js:1180)<br>catalogCfgPage(train_pages.js:520)<br>confirmPosScopePicker(train_pages.js:395)<br>enableDirCustomRule(train_pages.js:82)<br>patchDirAuthRule(train_pages.js:102)<br>removeDirScopeChip(train_pages.js:252) | `node 开发源码/scripts/impact.mjs dirRule.approvalFlow` |
| `dirRule.coOwners` | setDirFlow(events.js:1173)<br>setDirViewScope(events.js:1188)<br>toggleDirCoOwner(events.js:1168)<br>toggleDirReviewRole(events.js:1180)<br>confirmPosScopePicker(train_pages.js:389)<br>enableDirCustomRule(train_pages.js:78) | setDirFlow(events.js:1173)<br>setDirViewScope(events.js:1188)<br>toggleDirCoOwner(events.js:1167)<br>toggleDirReviewRole(events.js:1180)<br>_effectiveRawDirRule(visibility.js:212)<br>catalogCfgPage(train_pages.js:615)<br>confirmPosScopePicker(train_pages.js:394)<br>enableDirCustomRule(train_pages.js:81) | `node 开发源码/scripts/impact.mjs dirRule.coOwners` |
| `dirRule.coOwners[]` | （无直接字段写边/字面量写入） | toggleDirCoOwner(events.js:1167) | `node 开发源码/scripts/impact.mjs dirRule.coOwners[]` |
| `dirRule.customRule` | enableDirCustomRule(train_pages.js:78)<br>saveDirRule(train_pages.js:34) | _effectiveRawDirRule(visibility.js:212)<br>dirRuleOf(data.js:831) | `node 开发源码/scripts/impact.mjs dirRule.customRule` |
| `dirRule.defaultAuthority` | enableDirCustomRule(train_pages.js:78)<br>patchDirAuthRule(train_pages.js:99)<br>saveDirRule(train_pages.js:34) | catalogCfgPage(train_pages.js:715)<br>edit(manage.js:614)<br>enableDirCustomRule(train_pages.js:87)<br>patchDirAuthRule(train_pages.js:105)<br>saveDirRule(train_pages.js:44) | `node 开发源码/scripts/impact.mjs dirRule.defaultAuthority` |
| `dirRule.defaultReviewCycle` | enableDirCustomRule(train_pages.js:78)<br>patchDirAuthRule(train_pages.js:99)<br>saveDirRule(train_pages.js:34) | catalogCfgPage(train_pages.js:720)<br>edit(manage.js:615)<br>enableDirCustomRule(train_pages.js:88)<br>patchDirAuthRule(train_pages.js:106)<br>saveDirRule(train_pages.js:45) | `node 开发源码/scripts/impact.mjs dirRule.defaultReviewCycle` |
| `dirRule.defaultScenes` | enableDirCustomRule(train_pages.js:78)<br>patchDirAuthRule(train_pages.js:99)<br>saveDirRule(train_pages.js:34) | toggleDirDefScene(events.js:1193)<br>catalogCfgPage(train_pages.js:709)<br>edit(manage.js:613)<br>enableDirCustomRule(train_pages.js:86)<br>patchDirAuthRule(train_pages.js:104)<br>saveDirRule(train_pages.js:43) | `node 开发源码/scripts/impact.mjs dirRule.defaultScenes` |
| `dirRule.defaultScenes[]` | （无直接字段写边/字面量写入） | toggleDirDefScene(events.js:1193) | `node 开发源码/scripts/impact.mjs dirRule.defaultScenes[]` |
| `dirRule.dept` | setDirFlow(events.js:1173)<br>setDirViewScope(events.js:1188)<br>toggleDirCoOwner(events.js:1168)<br>toggleDirReviewRole(events.js:1180)<br>confirmPosScopePicker(train_pages.js:389)<br>removeDirScopeChip(train_pages.js:252) | setDirFlow(events.js:1173)<br>setDirViewScope(events.js:1188)<br>toggleDirCoOwner(events.js:1168)<br>toggleDirReviewRole(events.js:1180)<br>confirmPosScopePicker(train_pages.js:392)<br>dirRuleOf(data.js:831)<br>removeDirScopeChip(train_pages.js:252) | `node 开发源码/scripts/impact.mjs dirRule.dept` |
| `dirRule.editScope` | setDirFlow(events.js:1173)<br>setDirViewScope(events.js:1188)<br>toggleDirCoOwner(events.js:1168)<br>toggleDirReviewRole(events.js:1180)<br>confirmPosScopePicker(train_pages.js:389)<br>enableDirCustomRule(train_pages.js:78) | setDirFlow(events.js:1173)<br>setDirViewScope(events.js:1188)<br>toggleDirCoOwner(events.js:1168)<br>toggleDirReviewRole(events.js:1180)<br>_effectiveRawDirRule(visibility.js:212)<br>canEditDir(visibility.js:248)<br>catalogCfgPage(train_pages.js:518)<br>confirmPosScopePicker(train_pages.js:396) | `node 开发源码/scripts/impact.mjs dirRule.editScope` |
| `dirRule.editScope[]` | （无直接字段写边/字面量写入） | canEditDir(visibility.js:252) | `node 开发源码/scripts/impact.mjs dirRule.editScope[]` |
| `dirRule.enableCars` | enableDirCustomRule(train_pages.js:78)<br>patchDirAuthRule(train_pages.js:99)<br>saveDirRule(train_pages.js:34) | catalogCfgPage(train_pages.js:606)<br>editor(manage.js:1463)<br>enableDirCustomRule(train_pages.js:91)<br>getReadinessChecks(manage.js:1198)<br>patchDirAuthRule(train_pages.js:109)<br>saveDirRule(train_pages.js:49) | `node 开发源码/scripts/impact.mjs dirRule.enableCars` |
| `dirRule.inherited` | （无直接字段写边/字面量写入） | audit(manage.js:2023)<br>catalogCfgPage(train_pages.js:521)<br>saveDirRule(train_pages.js:32) | `node 开发源码/scripts/impact.mjs dirRule.inherited` |
| `dirRule.isChild` | （无直接字段写边/字面量写入） | setDirFlow(events.js:1173)<br>setDirViewScope(events.js:1188)<br>toggleDirCoOwner(events.js:1168)<br>toggleDirReviewRole(events.js:1180)<br>confirmPosScopePicker(train_pages.js:391)<br>patchDirAuthRule(train_pages.js:101)<br>removeDirScopeChip(train_pages.js:252) | `node 开发源码/scripts/impact.mjs dirRule.isChild` |
| `dirRule.knowledgeTemplateId` | saveDirRule(train_pages.js:34) | catalogCfgPage(train_pages.js:723)<br>saveDirRule(train_pages.js:46) | `node 开发源码/scripts/impact.mjs dirRule.knowledgeTemplateId` |
| `dirRule.minorAutoPublish` | enableDirCustomRule(train_pages.js:78)<br>patchDirAuthRule(train_pages.js:99)<br>saveDirRule(train_pages.js:34) | catalogCfgPage(train_pages.js:606)<br>editor(manage.js:1653)<br>enableDirCustomRule(train_pages.js:92)<br>patchDirAuthRule(train_pages.js:110)<br>preflight(manage.js:1839)<br>saveDirRule(train_pages.js:50) | `node 开发源码/scripts/impact.mjs dirRule.minorAutoPublish` |
| `dirRule.owner` | setDirFlow(events.js:1173)<br>setDirViewScope(events.js:1188)<br>toggleDirCoOwner(events.js:1168)<br>toggleDirReviewRole(events.js:1180)<br>confirmPosScopePicker(train_pages.js:389)<br>enableDirCustomRule(train_pages.js:78) | setDirFlow(events.js:1173)<br>setDirViewScope(events.js:1188)<br>toggleDirCoOwner(events.js:1168)<br>toggleDirReviewRole(events.js:1180)<br>audit(manage.js:2023)<br>buildKbOpsRows(kp_projects.js:1721)<br>canReviewDir(visibility.js:276)<br>catalogCfgPage(train_pages.js:534) | `node 开发源码/scripts/impact.mjs dirRule.owner` |
| `dirRule.parentName` | （无直接字段写边/字面量写入） | catalogCfgPage(train_pages.js:596) | `node 开发源码/scripts/impact.mjs dirRule.parentName` |
| `dirRule.requireEndDate` | enableDirCustomRule(train_pages.js:78)<br>patchDirAuthRule(train_pages.js:99)<br>saveDirRule(train_pages.js:34) | applyPreflightModalInputs(manage.js:1913)<br>catalogCfgPage(train_pages.js:606)<br>editor(manage.js:1469)<br>enableDirCustomRule(train_pages.js:89)<br>getReadinessChecks(manage.js:1215)<br>patchDirAuthRule(train_pages.js:107)<br>saveDirRule(train_pages.js:47) | `node 开发源码/scripts/impact.mjs dirRule.requireEndDate` |
| `dirRule.requireRef` | enableDirCustomRule(train_pages.js:78)<br>patchDirAuthRule(train_pages.js:99)<br>saveDirRule(train_pages.js:34) | catalogCfgPage(train_pages.js:740)<br>enableDirCustomRule(train_pages.js:90)<br>patchDirAuthRule(train_pages.js:108)<br>saveDirRule(train_pages.js:48) | `node 开发源码/scripts/impact.mjs dirRule.requireRef` |
| `dirRule.reviewGroup` | （无直接字段写边/字面量写入） | audit(manage.js:2023) | `node 开发源码/scripts/impact.mjs dirRule.reviewGroup` |
| `dirRule.reviewRoles` | setDirFlow(events.js:1173)<br>setDirViewScope(events.js:1188)<br>toggleDirCoOwner(events.js:1168)<br>toggleDirReviewRole(events.js:1180)<br>confirmPosScopePicker(train_pages.js:389)<br>enableDirCustomRule(train_pages.js:78) | setDirFlow(events.js:1173)<br>setDirViewScope(events.js:1188)<br>toggleDirCoOwner(events.js:1168)<br>toggleDirReviewRole(events.js:1178)<br>_effectiveRawDirRule(visibility.js:212)<br>canReviewDir(visibility.js:269)<br>catalogCfgPage(train_pages.js:661)<br>confirmPosScopePicker(train_pages.js:397) | `node 开发源码/scripts/impact.mjs dirRule.reviewRoles` |
| `dirRule.reviewRoles[]` | （无直接字段写边/字面量写入） | toggleDirReviewRole(events.js:1178)<br>canReviewDir(visibility.js:273) | `node 开发源码/scripts/impact.mjs dirRule.reviewRoles[]` |
| `dirRule.viewPositions` | （无直接字段写边/字面量写入） | canActorReadDoc(visibility.js:183) | `node 开发源码/scripts/impact.mjs dirRule.viewPositions` |
| `dirRule.viewScope` | （无直接字段写边/字面量写入） | setDirViewScope(events.js:1187)<br>canActorReadDoc(visibility.js:181)<br>catalogCfgPage(train_pages.js:678)<br>dirRuleOf(data.js:831) | `node 开发源码/scripts/impact.mjs dirRule.viewScope` |
| `dirRule.viewScopeObj` | setDirFlow(events.js:1173)<br>setDirViewScope(events.js:1188)<br>toggleDirCoOwner(events.js:1168)<br>toggleDirReviewRole(events.js:1180)<br>confirmPosScopePicker(train_pages.js:389)<br>enableDirCustomRule(train_pages.js:78) | setDirFlow(events.js:1173)<br>setDirViewScope(events.js:1187)<br>toggleDirCoOwner(events.js:1168)<br>toggleDirReviewRole(events.js:1180)<br>catalogCfgPage(train_pages.js:519)<br>confirmPosScopePicker(train_pages.js:398)<br>dirRuleOf(data.js:831)<br>enableDirCustomRule(train_pages.js:85) | `node 开发源码/scripts/impact.mjs dirRule.viewScopeObj` |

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
| `isOwner()` | `owner` | `manage`、`review`、`edit`、`publish`、`vehAdmin`、`cmpEdit`、`cmpAiImport`、`vehTplMgr`、`kpAiGen` | visibility.js:293 |
| `isOwner()\|\|isManager()\|\|isRegional()` | `custom` | `kp`、`projects`、`signoff`、`access`、`training`、`storeCoach`、`trainHome`、`topics` | visibility.js:294 |
| `isHQ()\|\|isManager()\|\|isRegional()\|\|isExpert()` | `custom` | `stats`、`ticket` | visibility.js:295 |
| `isHQ()` | `hq` | `plan`、`config`、`kbConfig`、`trainConfig`、`catalogCfg`、`projectForm` | visibility.js:296 |
| `return true`（默认放行） | `all` | 其余前台/公开路由 | visibility.js |

### 7.2 `guardAction` 僵尸动作名（自动检出）

共检出 **0** 个僵尸名称（不在 `handle()` case、不是 `data-f` 表单名、也无 UI 引用）：

- 无

### 7.3 无函数层守卫（`guardTier=NONE`）的写函数统计

共 **82** 个函数自身含 `db.*` 写边但函数体无 `isHQ()/isOwner()` 等角色前置守卫（其中部分由 `guardAction` 或页面权限兜底，具体口径见 `check-impact-graph.mjs` 的 `perm-split` 告警）：

` accessInit(visibility.js:420)、ackRevision(workspace.js:59)、addProbeToEval(vehicle_tpl.js:507)、addProject(kp_projects.js:1398)、applyTaskRules(task_engine.js:158)、batchAdminSign(workflow.js:523)、cascadeVehicleName(operations.js:1582)、cleanExpiredLocks(manage.js:528)、clearEdAutoDraft(manage.js:572)、clearLegacyCustomTrainTypes(data.js:1623)、closeRemedials(workflow.js:585)、commitPaperQuestionsToBank(train_pages.js:1208)、confirmAllVehFlags(operations.js:617)、confirmVehReviewFlag(operations.js:2808)、createTaskRecord(task_engine.js:115)、emitChangeEvent(task_engine.js:285)、enrollmentChange(workflow.js:442)、enrollProject(workflow.js:188)、ensureCoachData(training.js:611)、ensureCommodityCatalog(operations.js:225)、ensureCustomTemplates(data.js:781)、ensureDicts(vehicle_tpl.js:3)、ensureDirRules(data.js:777)、ensureGroupRegistry(data.js:520)、ensureKnowledgeTemplates(data.js:266)、ensureLearnerInScope(training.js:34)、ensureTagTrees(data.js:692)、ensureTaskStore(task_engine.js:3)、ensureTrainDicts(data.js:1599)、ensureVehicleFieldTemplates(data.js:2480)、ensureVehicleL1Fields(data.js:2732)、ensureVehicles(operations.js:257)、ensureVehicleTemplates(vehicle_tpl.js:16)、huddle(training.js:1284)、logAnswer(read.js:267)、makeTaskId(task_engine.js:108)、markProjectDocRead(workflow.js:80)、markProjectDrillDone(workflow.js:100)、markProjectExtDone(workflow.js:89)、migrateWorkspace(data.js:3604)、moveChildFolder(train_pages.js:121)、prepareAssets(workflow.js:11)、projectFormPage(train_pages.js:1611)、projectTemplatesAll(data.js:1635)、recordDocView(read.js:442)、recordMistakesRemedialsAndClose(workflow.js:652)、recordNotice(data.js:3802)、recordPractice(workflow.js:600)、recordSecurityEvent(visibility.js:475)、refreshOverdueTasks(task_engine.js:307)、releaseMyEditLock(manage.js:544)、reorderChildFolder(train_pages.js:140)、richInit(rich.js:4)、save(data.js:3746)、saveEdAutoDraft(manage.js:552)、saveNewFolder(manage.js:1789)、saveNewPrimaryFolder(train_pages.js:154)、saveNewVehicle(operations.js:1127)、searchEvalAll(data.js:1640)、setFocus(operations.js:481)、setLastUsedTpl(manage.js:171)、signoffDocUnread(stats_views.js:662)、startApp(data.js:3785)、startCoach(coach.js:74)、startLockHeartbeat(manage.js:536)、submitCoach(coach.js:81)、submitDiag(workflow.js:686)、submitProjectExam(workflow.js:338)、submitTicket(manage.js:2153)、switchActor(visibility.js:460)、syncDocReviewTaskDone(task_engine.js:439)、syncDocReviewTasksAssignee(task_engine.js:457)、syncProjectAssignments(workflow.js:200)、syncRemedialTask(task_engine.js:647)、syncRemedialTaskDone(task_engine.js:710)、syncTicketTaskAssignee(task_engine.js:424)、syncTicketTaskStatus(task_engine.js:406)、syncTrainingTasks(task_engine.js:495)、tickets(signoff_governance.js:471)、vehSaveDraftExit(operations.js:769) …… `

## 8. 测试锁定层摘要

| 测试文件 | 用例块数 | 锁定关系数（tests 边） | 位置范围 |
|---|---:|---:|---|
| `iteration.mjs` | 105 | 2224 | iteration.mjs:31–14150 |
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
  r_compare -->|读写| s_dicts
  r_compare -->|读取| s_vehicleTemplates
  r_home -->|读取| s_tasks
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
  r_learn -->|读取| s_docs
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
| `dead-wiring` | 0 | 0 | 0 | 0 | 死按钮 / 死表单 / 无效路由 / guardAction 僵尸动作名 |
| `shell-config` | 0 | 0 | 0 | 0 | 空壳配置（写入配置但业务运行时零消费）、僵尸子字典、版本闭环断裂、仅模拟推送 |
| `dual-track` | 0 | 2 | 0 | 2 | 双轨并行表、三处重叠配置入口、BASE_CATALOG/状态硬编码、旧字段水合双轨 |
| `perm-split` | 0 | 0 | 0 | 0 | 权限裸奔（无函数层与入口守卫的写函数）、UI 与函数档位分裂、同域配置页/动作权限分裂 |
| `code-hazards` | 0 | 0 | 0 | 0 | 字段错配（v.model）、硬编码答案索引（ABC[q.ans]）、渲染期改写 db.actor、用户文案英文黑话 |
| **合计** | **0** | **2** | **0** | **2** | 详见下方明细与 `--json` 输出 |

### 10.1 P0 告警清单（共 0 条）


### 10.2 P1 告警清单（共 2 条）

- **[dual-track / store-split]** `kp_projects.js:2049` — 门店辅导数据分散在三张并行表：db.storeCases、db.storeCoaching、db.coaching，门店字段缺乏强外键关联，依赖推断函数兜底。
- **[dual-track / schema-hydration-track]** `structure_rules.js:134` — 知识正文双轨水合：历史 docs 旧字段（tplData/steps/answer/say/redline）与 canonical blocks 通过 resolvedDocBlocks、extractFieldsFromBlocks 双向兼容转换，切换模板/导入易残留。

> P2 共 0 条（含 7 个僵尸守卫名与面向用户黑话等），完整列表请运行 `node 开发源码/scripts/check-impact-graph.mjs` 或加 `--json` 查看。

