// Domain knowledge rules and catalogs shared by graph builder, query CLI, and detectors.
// These are architectural invariants / known domain relationships, NOT line-number hardcoding.
// Line numbers in findings always come from live static analysis.

export const DOMAINS = {
  workhub: { id: 'workhub', label: '工作台与 AI 搜问' },
  knowledge: { id: 'knowledge', label: '知识库、模板与目录治理' },
  vehicle: { id: 'vehicle', label: '车型主数据、参数字段与能源' },
  kp: { id: 'kp', label: '知识点、题库与演练备料' },
  training: { id: 'training', label: '培训项目、学习与效果' },
  coach: { id: 'coach', label: '门店辅导与日常带教' },
  signoff: { id: 'signoff', label: '必签与合规签收' },
  ticket: { id: 'ticket', label: '反馈工单、复核与消息' },
  task: { id: 'task', label: '自动化任务流转与规则' },
  permission: { id: 'permission', label: '权限、可见范围与角色' },
  config: { id: 'config', label: '配置中心与系统字典' },
  general: { id: 'general', label: '基础框架与通用状态' },
};

export const STORE_LABELS = {
  docs: '知识文档主表', review: '审核发布队列', vehicles: '车型档案表', vehicleTemplates: '旧车型模板表',
  vehicleFieldTemplates: '参数字段主表', competitors: '竞品对标库', knowledgeTemplates: '知识模板配置表',
  customTemplates: '自定义目录模板表', tagTrees: '自定义标签树', dirRules: '目录权限与审批规则表',
  dicts: '全局字典集合', cfg: '全局运行参数', kps: '知识点表', customTrainTypes: '历史自定义培训类型表',
  indicators: '业务评估指标库', evalDims: '能力评价维度', tasks: '待办任务表', taskRules: '任务流转规则',
  projects: '学习项目表', classes: '课程/班次表', drills: '情景演练库', diagQuestions: '诊断题库',
  storeCases: '入店辅导档案', storeCoaching: '巡店随手记', coaching: '情景演练点评记录', signoffs: '必签记录',
  tickets: '反馈工单', notices: '消息通知', customFolders: '自定义二级目录', customPrimaryFolders: '自定义一级目录',
  projectTemplates: '项目模板表', searchEval: '检索评测集', topicsPool: '培训课题池', likes: '点赞记录', fav: '收藏记录',
  trainingSchedules: '培训排期', lecturers: '讲师库', resources: '培训资源库', vehicleL1Fields: '中台 L1 字段表',
  commodityCatalog: '商品中台车型池', defaultDirRules: '默认目录规则',
};

// Dual-track groups: members are store names, field paths (with or without db.), or constant names.
export const DUAL_TRACK_GROUPS = [
  {
    id: 'vehicle-template-tracks',
    title: '车型模板 / 参数字段双轨与三处入口',
    severity: 'P0',
    kind: 'store-track',
    members: [
      { ref: 'vehicleTemplates', type: 'store', label: 'db.vehicleTemplates（旧车型模板表）' },
      { ref: 'vehicleFieldTemplates', type: 'store', label: 'db.vehicleFieldTemplates（新参数字段主表）' },
      { ref: 'dicts.powertrainTypes', type: 'field', label: 'db.dicts.powertrainTypes（能源类型字典）' },
    ],
    relatedFields: ['db.vehicleTemplates[].trimColumns', 'db.vehicleTemplates[].requiredFields', 'db.vehicleTemplates[].modules'],
    entries: [
      { kind: 'route', ref: 'kbConfig', subtab: 'vehTpl', label: '检索与配置 → 车型中台映射与能源字典 (kbCfgSub=vehTpl)' },
      { kind: 'route', ref: 'vehAdmin', label: '车型与竞品 → 参数补录与中台映射弹窗 / 参数字段管理入口' },
      { kind: 'route', ref: 'vehTplMgr', label: '车型与竞品 → 参数字段管理 (vehTplMgr)' },
    ],
    extraTargets: { modalNames: ['openVehTplSettingModal'] },
    note: '两套结构同时维护“按版型/车系共性、必填、标签、单位”，互不同步；kbConfig/vehTpl 与 vehAdmin 的弹窗及 vehTplMgr 三个入口职责重叠且权限不同（isHQ vs isOwner）。',
  },
  {
    id: 'knowledge-template-tracks',
    title: '知识模板双轨存储（knowledgeTemplates vs customTemplates）',
    severity: 'P0',
    kind: 'store-track',
    members: [
      { ref: 'knowledgeTemplates', type: 'store', label: 'db.knowledgeTemplates（知识模板配置表）' },
      { ref: 'customTemplates', type: 'store', label: 'db.customTemplates（目录自定义模板表）' },
    ],
    entries: [
      { kind: 'route', ref: 'kbConfig', subtab: 'knowTpl', label: '检索与配置 → 知识模板配置 (knowTpl)' },
      { kind: 'route', ref: 'manage', label: '知识库管理 / 编辑器 → 套用模板与另存为模板' },
    ],
    note: '知识模板配置页读写 knowledgeTemplates；编辑器另存/套用目录模板读写 customTemplates，两处新建的模板互不可见。',
  },
  {
    id: 'train-type-tracks',
    title: '培训类型字典双写（dicts.trainTypes/typeDef vs customTrainTypes）',
    severity: 'P0',
    kind: 'store-track',
    members: [
      { ref: 'dicts.trainTypes', type: 'field', label: 'db.dicts.trainTypes' },
      { ref: 'dicts.typeDef', type: 'field', label: 'db.dicts.typeDef' },
      { ref: 'customTrainTypes', type: 'store', label: 'db.customTrainTypes（遗留自定义培训类型表）' },
    ],
    entries: [
      { kind: 'route', ref: 'trainConfig', subtab: 'trainDict', label: '培训配置 → 培训类型与模块字典 (trainDict)' },
    ],
    note: 'addTrainType 同时写 dicts.typeDef/trainTypes 与 customTrainTypes，ensureTrainDicts 又做回填；删除若漏一侧会死灰复燃。',
  },
  {
    id: 'catalog-hardcode-track',
    title: '目录统计硬编码 BASE_CATALOG vs catalogTree() 动态目录',
    severity: 'P1',
    kind: 'code-data-track',
    members: [
      { ref: 'BASE_CATALOG', type: 'constant', label: 'BASE_CATALOG（静态一级目录常量）' },
      { ref: 'customFolders', type: 'store', label: 'db.customFolders（自定义二级目录）' },
      { ref: 'customPrimaryFolders', type: 'store', label: 'db.customPrimaryFolders（自定义一级目录）' },
    ],
    codeSymbols: ['catalogTree'],
    entries: [{ kind: 'route', ref: 'stats', subtab: 'effect', label: '学情与效果 → 项目效果走势（知识分布柱状图）' }],
    note: '学情统计仍遍历静态常量 BASE_CATALOG，而目录管理新增/改名写入动态目录（catalogTree / customFolders）。',
  },
  {
    id: 'vehicle-status-track',
    title: '车型状态字典 vehicleStatuses vs 硬编码状态筛选',
    severity: 'P1',
    kind: 'code-data-track',
    members: [
      { ref: 'dicts.vehicleStatuses', type: 'field', label: 'db.dicts.vehicleStatuses（字典定义 3 态）' },
    ],
    codeSymbols: ['vehAdminPage'],
    uiLiterals: ['预热草稿', '在售主力', '历史保有', '已下线'],
    entries: [{ kind: 'route', ref: 'vehAdmin', label: '车型与竞品 → 状态筛选芯片' }],
    note: 'DEFAULT_DICTS.vehicleStatuses 仅 3 项且缺「已下线」，vehAdminPage 直接硬编码 4 个状态芯片，不消费字典。',
  },
  {
    id: 'coaching-stores-track',
    title: '门店辅导分散三表（storeCases / storeCoaching / coaching）',
    severity: 'P1',
    kind: 'store-track',
    members: [
      { ref: 'storeCases', type: 'store', label: 'db.storeCases（30 天入店辅导档案）' },
      { ref: 'storeCoaching', type: 'store', label: 'db.storeCoaching（巡店随手记）' },
      { ref: 'coaching', type: 'store', label: 'db.coaching（一线情景演练点评）' },
    ],
    entries: [{ kind: 'route', ref: 'storeCoach', label: '门店辅导 (storeCoach) / 教练 (coach)' }],
    note: '辅导数据分散在 3 张表，storeCoaching 与 storeCases 的门店字段缺乏强外键关联，依赖 storeCityInferred() 推断。',
  },
  {
    id: 'doc-legacy-fields-track',
    title: '知识正文旧结构化字段 (tplData/steps/answer) 与 blocks 双轨水合',
    severity: 'P1',
    kind: 'field-track',
    members: [
      { ref: 'docs', type: 'store', label: 'db.docs（知识主表）' },
    ],
    legacyFields: ['tplData', 'steps', 'answer', 'say', 'redline'],
    canonicalField: 'blocks',
    codeSymbols: ['resolvedDocBlocks', 'extractFieldsFromBlocks'],
    entries: [{ kind: 'route', ref: 'edit', label: '编辑知识 (editor) / 阅读详情' }],
    note: '为兼容种子数据保留双向水合与抽取层，历史文档与新文档走不同分支，类型切换或导入易字段残留。',
  },
];

// Non-defect domain sibling groups for "同域关联/兄弟表提醒"
export const DOMAIN_SIBLING_GROUPS = [
  { id: 'vehicle-domain-siblings', title: '车型主数据同域关联表', domain: 'vehicle', stores: ['vehicles', 'vehicleTemplates', 'vehicleFieldTemplates', 'vehicleL1Fields', 'competitors'], fields: ['dicts.powertrainTypes', 'dicts.bodyTypes'] },
  { id: 'knowledge-governance-siblings', title: '知识治理同域关联表', domain: 'knowledge', stores: ['docs', 'review', 'dirRules', 'tagTrees', 'customFolders', 'customPrimaryFolders', 'knowledgeTemplates', 'customTemplates'] },
  { id: 'kp-domain-siblings', title: '知识点、题库与演练同域关联表', domain: 'kp', stores: ['kps', 'topicsPool', 'diagQuestions', 'drills', 'classes'], fields: [] },
  { id: 'task-loop-siblings', title: '任务闭环同域关联表', domain: 'task', stores: ['tasks', 'taskRules', 'changeEvents', 'notices'] },
  { id: 'training-ops-siblings', title: '培训运营同域关联表', domain: 'training', stores: ['projects', 'projectTemplates', 'classes', 'indicators', 'evalDims'], fields: ['dicts.trainTypes', 'customTrainTypes'] },
];

export const STORE_ALIASES = {
  vehicleFieldTemplates: ['参数字段', '参数字段主表', '字段主表', '参数模板', '车型字段模板', 'Item43字段表'],
  vehicleTemplates: ['车型模板', '版型模板', '旧车型模板'],
  tagTrees: ['自定义标签', '标签树', '专题标签', '四级标签'],
  kps: ['知识点', 'KP库'],
  vehicles: ['车型', '车型库', '车型档案', '自家车型'],
  competitors: ['竞品', '竞品库', '竞品对标'],
  knowledgeTemplates: ['知识模板', '正文模板'],
  customTemplates: ['目录模板', '自定义知识模板', '目录自定义模板'],
  customTrainTypes: ['自定义培训类型', '历史培训类型'],
  dirRules: ['目录规则', '目录权限规则', '审批规则'],
  dirRule: ['目录规则字段', '目录权限子字段'],
  docs: ['知识', '知识文档', '文档库'],
  tasks: ['任务', '待办', '任务中心'],
  taskRules: ['任务规则', '自动化流转规则'],
  powertrainTypes: ['能源类型', '动力类型', '能源字典'],
  energyKpis: ['能源指标', '关键能源指标', '对比页指标'],
  trainTypes: ['培训类型', '培训类型字典'],
  typeDef: ['培训类型定义'],
  expWarn: ['临期预警天数', '政策临期提前预警天数', '过期预警'],
  feishuDigest: ['飞书摘要频率', '飞书推送频率'],
  trimColumns: ['版型列', '版型列配置'],
  requiredFields: ['必填字段', '就绪度必填字段'],
  modules: ['模板模块', '配置模块'],
  editScope: ['编写权限', '编写与维护岗位', '编辑范围'],
  reviewRoles: ['审核角色', '审核角色配置'],
  coOwners: ['协管员', '目录协管员'],
  viewScope: ['查阅范围', '可见范围'],
  indicators: ['评估指标', '指标库'],
};

export const FIELD_EXTRA_ALIASES = {
  'db.dicts.powertrainTypes[].energyKpis': ['energyKpis', 'powertrainTypes.energyKpis', '能源指标'],
  'dirRule.editScope': ['editScope', 'dirRule.editScope'],
  'dirRule.reviewRoles': ['reviewRoles', 'dirRule.reviewRoles'],
  'dirRule.coOwners': ['coOwners', 'dirRule.coOwners'],
  'dirRule.viewScope': ['viewScope', 'dirRule.viewScope'],
};
