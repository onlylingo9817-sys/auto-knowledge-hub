const references={
 101:[['小米汽车 · 新一代 SU7','https://www.xiaomiev.com/su7'],['小米集团 · 发布资料第 25 页','https://ir.mi.com/system/files-encrypted/nasdaq_kms/assets/2026/03/24/6-22-11/Xiaomi%20Corp_25Q4_ER_CHN%20vF.pdf#page=25'],['CNMO · 轮胎及里程口径','https://smartcar.cnmo.com/news/805892.html']],
 112:[['小米汽车 · YU7','https://www.xiaomiev.com/yu7'],['IT之家 · YU7 上市资料','https://www.ithome.com/0/863/974.htm']],
 113:[['小米汽车 · SU7 Ultra','https://www.xiaomiev.com/ultra'],['新浪科技 · 轮胎与尾翼条件','https://finance.sina.com.cn/tech/roll/2025-03-28/doc-inerehfs3238828.shtml']],
 119:[['小米汽车 · 第一代 SU7 参数表','https://s1.xiaomiev.com/activity-outer-assets/0328/env/SU7%E5%8F%82%E6%95%B0%E9%85%8D%E7%BD%AE%E8%A1%A8328.pdf#page=1']],
 120:[['小米澎湃智能座舱','https://www.xiaomiev.com/smartcabin']],
 117:[['小米汽车官网','https://www.xiaomiev.com/'],['小米汽车 App 介绍','https://app.mi.com/details?id=com.mi.car.mobile']],
 103:[['小米汽车 · 功能与 OTA 说明','https://www.xiaomiev.com/pilot']],122:[['小米汽车 · 辅助驾驶','https://www.xiaomiev.com/pilot']]
}
function citeLinks(id){
 return references[id]?`<div class="citations">${references[id].map(([t,url])=>`<a target="_blank" rel="noopener noreferrer" href="${url}">${t} ${ic('external-link',13)}</a>`).join('')}</div>`:''
}

const DEFAULT_VEHICLES=[
 {
  name:'新一代 SU7',status:'在售主力',bodyType:'纯电轿车',gen:'2026 款（第二代）',batch:'2026 年 3 月',docId:101,
  tagline:'新一代主销纯电轿车 · 全系 CLTC 续航与智能配置全面升级',
  targetUsers:'追求长续航、高颜值操控与人车家智能生态的年轻家庭与个人通勤用户',
  trims:[
   {trim:'标准版',cltc:'720 km',cond:'19 英寸钻石轮毂长续航胎',drive:'单电机后驱',battery:'标准续航电池包（家用均衡）',voltage:'400V 准高压平台',chassis:'均衡运动底盘调校',adas:'基础智驾硬件平台',optImpact:'换装 20 寸轮毂将影响 CLTC 标称值'},
   {trim:'Pro',cltc:'902 km',cond:'19 英寸钻石轮毂长续航胎',drive:'单电机后驱',battery:'长续航电池包（主力里程）',voltage:'400V 准高压平台',chassis:'均衡运动底盘调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'换装 20 寸轮毂将影响 CLTC 标称值'},
   {trim:'Max',cltc:'835 km',cond:'19 英寸钻石轮毂长续航胎',drive:'双电机四驱',battery:'800V 高压平台 + 超充',voltage:'800V 碳化硅高压平台',chassis:'空气弹簧 + CDC 阻尼（高阶操控）',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'换装 20 寸轮毂将影响 CLTC 标称值'}
  ],
  power:{
   arch:'标准版 / Pro 主打均衡与超长续航，Max 搭载 800V 高压平台与双电机四驱，兼顾补能效率与性能',
   charging:'支持主流超充与 7kW/11kW 官方家用充电桩，家充安装需提前核对车位物业电力报装与电表容量',
   winterTip:'严禁将 CLTC 标称值承诺为冬季/高速实跑里程；低温环境下建议说明热泵空调与提前预热电池的补能节奏'
  },
  smart:{
   adas:'Pro / Max 搭载高阶智驾硬件平台（支持小米 HAD 领航）；演示与讲解严禁口播“自动驾驶/可脱手”',
   cabin:'澎湃智能座舱，主打手机-车机无感互联、超级小爱语音控车与米家智能家居联动',
   ota:'新一代车机与智驾硬件平台，OTA 按批次灰度推送，不对外承诺具体到车推送日期'
  },
  sales:{
   highlights:'Pro 版 CLTC 902 km、Max 版 835 km、标准版 720 km（19 英寸钻石轮毂长续航胎口径）',
   optionNotes:'选装 20 英寸轮毂或不同轮胎组合将直接影响标称续航，严禁沿用 19 英寸长续航胎数值答复',
   policyHint:'讲解前先核对订单锁定批次与当月有效金融/选装权益，禁止引用已过期旧政',
   redline:'严禁将第一代 SU7 参数与新一代混用；严禁将 CLTC 标称值承诺为冬季/高速实际里程',
   objections:[
    ['新一代 SU7 和老款第一代主要差在哪？','新一代在续航口径、智驾与座舱批次配置上均有升级（如 Pro 版 CLTC 达 902 km）；具体差异可打开「跨车/跨版型对比」逐项核对，请勿跨代混用参数。'],
    ['选装 20 英寸轮毂续航会掉多少？','不同轮毂与轮胎组合对应不同 CLTC 标称值，不能继续沿用 19 英寸长续航胎的最高数值，须按 20 英寸选装口径文档核实后答复。'],
    ['冬天开空调实际能跑多少公里？','CLTC 为标准实验室工况值，冬季低温、高速和空调都会影响实际里程，建议结合热泵与沿途超充规划向客户做客观说明，不承诺固定实跑公里数。']
   ]
  },
  testdrive:{
   redline:'试驾前严格落实「三核一签」，演示辅助驾驶（HAD）时严禁口播“自动驾驶/可脱手”',
   routeTips:'建议包含城市快速路与地库泊车段，提前告知客户变道与接管边界',
   demoFocus:'重点体验新一代底盘滤震、澎湃座舱人车家互联与语音控车响应'
  },
  delivery:{
   accessories:'三脚架、反光背心、补胎液/充气泵、卡片钥匙 2 张、随车质保与手册（以实车清单为准）',
   keyAndApp:'引导车主本人通过小米汽车 App 完成蓝牙/NFC 手机钥匙开通，严禁代收验证码或替输密码',
   chargerSpec:'支持 7kW/11kW 官方家充桩，需提前确认车位物业电力报装与电表容量',
   inspectDiff:'重点核对 2026 款轮毂选装、卡钳配色及新批次软件版本号与订单一致'
  },
  service:{
   otaScope:'新一代车机与智驾硬件平台，OTA 按批次灰度推送，不对外承诺具体到车日期',
   firstMaint:'首保以小米汽车 App 服务页及随车保养手册周期为准，支持线上预约上门/到店',
   warranty:'整车与三电质保严格按购车合同与官方三包凭证执行，改装/非授权维修可能影响质保',
   partsNote:'20 英寸选装胎与 19 英寸长续航胎备件编码不同，订货前必须按 VIN 核验轮胎与卡钳规格'
  }
 },
 {
  name:'YU7',status:'在售主力',bodyType:'纯电 SUV',gen:'2025 款（中大型 SUV）',batch:'2025 年 6 月',docId:112,
  tagline:'家庭与长途场景纯电 SUV · 后驱/四驱大空间布局',
  targetUsers:'看重二排空间、全家露营装载与长途舒适性的家庭增换购用户',
  trims:[
   {trim:'标准版',cltc:'835 km',cond:'后驱 · 上市最高值',drive:'单电机后驱',battery:'长续航电池包（主力里程）',voltage:'800V 碳化硅高压平台',chassis:'家用舒适 SUV 调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'后驱/四驱与轮毂影响标称值'},
   {trim:'Pro',cltc:'770 km',cond:'四驱 · 上市最高值',drive:'双电机四驱',battery:'长续航电池包（双电机四驱）',voltage:'800V 碳化硅高压平台',chassis:'家用舒适 SUV 调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'后驱/四驱与轮毂影响标称值'},
   {trim:'Max',cltc:'760 km',cond:'四驱 · 上市最高值',drive:'双电机四驱',battery:'800V 高压平台 + 超充',voltage:'800V 碳化硅高压平台',chassis:'空气弹簧 + CDC 阻尼（高阶舒适）',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'后驱/四驱与轮毂影响标称值'}
  ],
  power:{
   arch:'提供单电机后驱（最高 835 km）与双电机四驱（Pro 770 km / Max 760 km），兼顾长续航与复杂路况通过性',
   charging:'支持快充补能与官方家用充电桩安装，提车前可在 App 实时查看家充勘测与施工进度',
   winterTip:'家庭满载与高速长途工况下能耗会高于标称值，建议结合车机沿途补能规划向客户客观说明'
  },
  smart:{
   adas:'搭载高阶智驾硬件平台，高速长途辅助驾驶显著降低驾驶疲劳，讲解须强调驾驶员主体责任',
   cabin:'大空间座舱配合后排舒适交互与米家露营外设生态，突出亲子与露营场景便利性',
   ota:'SUV 专属座舱与底盘控制策略随官方 OTA 迭代，未收到推送先核对车辆网络与版本状态'
  },
  sales:{
   highlights:'标准版后驱最高 835 km，Pro 四驱 770 km，Max 四驱 760 km（上市最高值口径）',
   optionNotes:'区分后驱与双电机四驱版本差异，结合家庭露营/亲子装载场景讲解前备箱与后排空间',
   policyHint:'核对当月 SUV 专属金融与选装权益，避免与轿车政策混淆',
   redline:'严禁编造未发布版本（如所谓“YU7 入门版”）的参数或上市时间',
   objections:[
    ['家庭用车选 YU7 还是新一代 SU7？','家里常 3～4 人出行、看重二排头部/腿部空间与露营装载选 YU7；偏爱低趴轿跑操控与极致长续航（Pro 902 km）选新一代 SU7。'],
    ['后驱标准版和四驱 Pro 怎么选？','北方雨雪多或看重四驱抓地力优先四驱 Pro（770 km）；日常城市通勤且追求最高标称续航可选后驱标准版（835 km）。']
   ]
  },
  testdrive:{
   redline:'家庭客户多人试乘时须全员系安全带，严禁在非试驾路段进行急加速/急变道演示',
   routeTips:'优先选择包含减速带、城市主干道和停车的综合路线，展示 SUV 视野与静谧性',
   demoFocus:'突出二排腿部空间、后备箱/前备箱装载便利性及长途补能规划体验'
  },
  delivery:{
   accessories:'随车安全三角架、反光背心、NFC 卡片钥匙、官方充电附件（按选装包核对）',
   keyAndApp:'交付现场完成主账号绑定、家人共享数字钥匙教学及离车自动落锁设置',
   chargerSpec:'确认家用充电桩安装进度，提醒客户提前在 App 内查看勘测与施工节点',
   inspectDiff:'重点检查电动尾门开合高度记忆、后排座椅放倒机构及全景天幕外观'
  },
  service:{
   otaScope:'SUV 专属座舱与底盘控制策略随官方 OTA 迭代，未收到推送先核对车辆网络与版本状态',
   firstMaint:'定期检查四驱版本前后轮胎磨损均衡度及空调滤芯状态，首保按 App 提醒执行',
   warranty:'三电核心部件质保遵循官方标准条款，涉水或底盘磕碰须回授权服务中心检测',
   partsNote:'SUV 轮胎扁平比、玻璃及外饰件与 SU7 不通用，备件调拨务必核对车型平台码'
  }
 },
 {
  name:'SU7 Ultra',status:'在售主力',bodyType:'纯电轿车',gen:'2025 款（高性能旗舰）',batch:'2025 年 3 月',docId:113,
  tagline:'巅峰性能纯电轿车 · 轮胎与碳纤维尾翼组合显著影响续航口径',
  targetUsers:'追求极致性能、赛道驾控与旗舰专属外观的发烧友及高端性能车用户',
  trims:[
   {trim:'长续航胎',cltc:'630 km',cond:'未选装碳纤维尾翼',drive:'三电机超级四驱',battery:'赛道级高功率电池包 + 800V 超充',voltage:'800V 碳化硅高压平台',chassis:'赛道级制动 + 高性能调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'未选碳翼；换高性能胎降续航约 75 km'},
   {trim:'高性能胎',cltc:'555 km',cond:'未选装碳纤维尾翼',drive:'三电机超级四驱',battery:'赛道级高功率电池包 + 800V 超充',voltage:'800V 碳化硅高压平台',chassis:'赛道级制动 + 高性能调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'未选碳翼；选碳翼再降续航约 35 km'},
   {trim:'长续航胎 + 碳翼',cltc:'600 km',cond:'选装碳纤维尾翼',drive:'三电机超级四驱',battery:'赛道级高功率电池包 + 800V 超充',voltage:'800V 碳化硅高压平台',chassis:'赛道级制动 + 高性能调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'选装碳翼降续航约 30 km'},
   {trim:'高性能胎 + 碳翼',cltc:'520 km',cond:'选装碳纤维尾翼',drive:'三电机超级四驱',battery:'赛道级高功率电池包 + 800V 超充',voltage:'800V 碳化硅高压平台',chassis:'赛道级制动 + 高性能调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'高性能胎 + 碳翼组合对应 CLTC 520 km'}
  ],
  power:{
   arch:'三电机超级四驱 + 赛道级高功率电池包与 800V 超充架构，兼顾持续大功率输出与补能速度',
   charging:'支持超充与家用慢充；日常补能与赛道前预热/散热需按官方指引操作',
   winterTip:'高性能轮胎在低温湿滑路面抓地力特性与常规胎不同，冬季/雨雪天务必提醒客户注意胎温与车速'
  },
  smart:{
   adas:'高阶智驾与赛道级性能仪表双形态，公共道路驾驶严格遵守辅助驾驶安全边界',
   cabin:'专属性能座舱界面、赛道圈速/动力状态可视化交互，兼顾日常智能车机体验',
   ota:'高性能底盘/赛道模式相关软件更新需确保车辆处于安全驻车且电量充足状态'
  },
  sales:{
   highlights:'长续航胎 630 km / 高性能胎 555 km（未选装碳翼）；选装碳翼分别为 600 km / 520 km',
   optionNotes:'向客户报续航前必须先确认两件事：① 长续航胎还是高性能胎；② 是否选装碳纤维尾翼',
   policyHint:'强调赛道/高性能使用场景边界与官方交付排期口径，不口头承诺提车天数',
   redline:'严禁忽略轮胎和碳翼选装条件直接报最高续航；严禁鼓励客户在公共道路测试极限加速',
   objections:[
    ['为什么 SU7 Ultra 有 4 个不同续航数？','因为轮胎（长续航胎 vs 高性能胎）和是否选装碳纤维尾翼会显著改变风阻与滚阻，对应 630 / 600 / 555 / 520 km 四种组合，报价/讲解前必须先确认选装组合。'],
    ['跑赛道后刹车片和轮胎在质保范围内吗？','赛道极限驾驶引起的易损件（轮胎、刹车片等）正常损耗不属于常规质量三包范围，需在购车与交付前向客户清晰说明。']
   ]
  },
  testdrive:{
   redline:'高性能车型试驾严格执行驾龄与路线管控，湿滑/低温路面严禁关闭车身稳定系统',
   routeTips:'出发前向客户明确高性能胎在低温下的抓地特性，演示运动模式需选择合规安全路段',
   demoFocus:'呈现制动脚感、底盘支撑性与座舱性能仪表交互，避免盲目追求极速体验'
  },
  delivery:{
   accessories:'随车安全附件、卡片钥匙及高性能版专属选装件（碳纤维部件须当面逐项验伤）',
   keyAndApp:'现场讲解性能模式权限锁、安全驾驶提示与 App 远程控车状态核对',
   chargerSpec:'支持超充与家用慢充，提醒客户高性能胎胎压与日常补能注意事项',
   inspectDiff:'重点查验碳纤维前唇/尾翼、陶瓷制动盘及高性能轮胎外观，做好验车留档'
  },
  service:{
   otaScope:'高性能底盘/赛道模式相关软件更新需确保车辆处于安全驻车且电量充足状态',
   firstMaint:'高强度驾驶后建议缩短制动系统、轮胎花纹与底盘紧固件检查周期',
   warranty:'赛道极限驾驶引起的易损件（轮胎、刹车片等）损耗不属于常规质量三包范围',
   partsNote:'碳纤维外饰件与高性能轮胎多为专项备件，加急调拨须提前确认中心库库存与周期'
  }
 },
 {
  name:'第一代 SU7',status:'历史保有',bodyType:'纯电轿车',gen:'2024 款（初代保有车型）',batch:'2024 年 3 月',docId:119,
  tagline:'初代上市保有车型 · 售后/交付/老车主追溯基准，严禁与新一代新款混讲',
  targetUsers:'初代 SU7 保有车主（维保/OTA/增换购咨询）及官方认证二手车核验场景',
  trims:[
   {trim:'标准版',cltc:'700 km',cond:'首发参数表',drive:'单电机后驱',battery:'初代标准续航电池包',voltage:'400V 平台',chassis:'初代运动底盘调校',adas:'一代智驾硬件平台（持续 OTA 维护）',optImpact:'仅用于初代老款核对，勿与新款混用'},
   {trim:'Pro',cltc:'830 km',cond:'首发参数表',drive:'单电机后驱',battery:'初代长续航电池包',voltage:'400V 平台',chassis:'初代运动底盘调校',adas:'一代智驾硬件平台（持续 OTA 维护）',optImpact:'仅用于初代老款核对，勿与新款混用'},
   {trim:'Max',cltc:'800 km',cond:'首发参数表',drive:'双电机四驱',battery:'初代 800V 高压平台',voltage:'800V 碳化硅高压平台',chassis:'初代空气弹簧 + CDC 阻尼',adas:'一代智驾硬件平台（持续 OTA 维护）',optImpact:'仅用于初代老款核对，勿与新款混用'}
  ],
  power:{
   arch:'2024 年 3 月首发架构：标准版 700 km / Pro 830 km / Max 800 km（首发参数表口径）',
   charging:'初代权益赠送或自购家充桩安装/移机按服务商现行工单流程受理',
   winterTip:'老车主咨询冬季续航衰减时，优先引导核查胎压、空调策略与电池健康检测，避免与新一代参数混淆'
  },
  smart:{
   adas:'初代智驾硬件平台，持续享有官方安全与体验 OTA 维护，部分新硬件专属特性仅适配新一代',
   cabin:'澎湃智能座舱初代批次，支持常用手机互联与远程车控功能排查',
   ota:'持续享有官方 OTA 维护，向老车主解释新功能差异时须以官方更新日志为准，不夸大承诺'
  },
  sales:{
   highlights:'2024 年 3 月首发参数表：标准版 700 km / Pro 830 km / Max 800 km',
   optionNotes:'仅用于老车主增换购对比或历史参数核对，接待新客户默认优先介绍新一代 SU7',
   policyHint:'初代上市期权益均已结束，严禁对客引用历史旧权益或老配置表',
   redline:'严禁把第一代 SU7 参数说成新一代；客户问“SU7 续航”必须先澄清代际',
   objections:[
    ['老车主问：新一代的新功能我们第一代能 OTA 升级吗？','第一代 SU7 会持续获得官方 OTA 维护，但涉及新一代专属硬件平台的功能无法仅通过软件升级获得，具体以官方 OTA 推送说明为准。'],
    ['一代和二代配件/轮毂能不能通用？','一代与二代部分外饰件、线束及轮毂规格存在差异，售后订件与加装必须按实车 VIN 核验编码，严禁跨代混用。']
   ]
  },
  testdrive:{
   redline:'若门店仍保留一代试驾车，上车前必须向客户明确说明“本车为第一代配置，与在售新一代存在差异”',
   routeTips:'按常规合规路线执行，避免客户误以为试驾车配置即当前下单实配',
   demoFocus:'聚焦基础驾控质感，具体最新配置差异以新一代 SU7 参数页为准'
  },
  delivery:{
   accessories:'按初代订单批次随车清单核验（适用于官方认证二手车或历史批次交接）',
   keyAndApp:'蓝牙/NFC 钥匙解绑与重新绑定流程须核验原车主授权与过户凭证',
   chargerSpec:'初代权益赠送或自购家充桩安装/移机按服务商现行工单流程受理',
   inspectDiff:'重点核对软件版本是否已升级至最新稳定版，并告知老款硬件差异边界'
  },
  service:{
   otaScope:'持续享有官方 OTA 维护，部分新硬件专属功能仅适配新一代平台，须如实向老车主解释',
   firstMaint:'保有车辆已逐步进入常规保养期，按里程/时间双指标提醒检查制动液、空调滤芯与轮胎',
   warranty:'严格依据车主购车日期起算整车及三电质保期，涉及三包索赔走标准审核流程',
   partsNote:'一代与二代部分外饰件、线束及轮毂规格存在差异，售后订件严禁跨代混用编码'
  }
 }
]

// Item 40 Phase 1：默认车型主档与商品中台目录同源对齐（价格/状态/电压/快充/亏电油耗等单一真值）
DEFAULT_VEHICLES.forEach(v=>applyCanonicalCatalogToVehicle(v,{catalog:DEFAULT_COMMODITY_CATALOG,force:true,priceRange:true}))

const variants=[]
const allCars=[]
const VEHICLE_PROFILES={}
const fullVariant=v=>v[0]+' '+v[1]
const labels=['车系','版本或选装','车身形式','资料批次','CLTC 续航','适用条件']

function isErevVeh(veh){
 if(typeof powertrainMeta==='function'&&veh?.powertrain)return powertrainMeta(veh.powertrain).id==='erev'
 return (veh?.powertrain||'').includes('增程')||(veh?.bodyType||'').includes('增程')
}
function isIceVeh(veh){
 if(typeof powertrainMeta==='function'&&veh?.powertrain)return powertrainMeta(veh.powertrain).id==='ice'
 return (veh?.powertrain||'').includes('燃油')||(veh?.bodyType||'').includes('燃油')
}

function ensureCommodityCatalog(){
 if(typeof db!=='undefined'&&db){
  if(!Array.isArray(db.commodityCatalog)||!db.commodityCatalog.length){
   db.commodityCatalog=structuredClone(typeof DEFAULT_COMMODITY_CATALOG!=='undefined'?DEFAULT_COMMODITY_CATALOG:[])
  }
  return db.commodityCatalog
 }
 return typeof DEFAULT_COMMODITY_CATALOG!=='undefined'?DEFAULT_COMMODITY_CATALOG:[]
}
function commodityBySpu(spuCode){
 return ensureCommodityCatalog().find(x=>x.spuCode===spuCode)||null
}
function commodityByName(name){
 return ensureCommodityCatalog().find(x=>x.name===name)||null
}
function vehCatalogStatus(v){
 if(v?.catalogStatus)return v.catalogStatus
 if(v?.status==='历史保有')return '停售'
 if(v?.status==='预热草稿')return '预售'
 return '在售'
}
function vehKbStatusMeta(v){
 const st=v?.status||'在售主力'
 if(st==='已下线')return {label:'已下线（隐藏）',short:'已下线',color:'gray'}
 if(st==='预热草稿')return {label:'未上线（筹备）',short:'未上线',color:'purple'}
 if(st==='历史保有')return {label:'已上线（历史保有）',short:'历史保有',color:'orange'}
 return {label:'已上线（一线可见）',short:'已上线',color:'teal'}
}
function vehIsVisibleToFrontline(v){
 return !!v&&v.status!=='预热草稿'&&v.status!=='已下线'
}

function ensureVehicles(){
 const catalogList=ensureCommodityCatalog()
 if(typeof db!=='undefined'&&db){
  if(!Array.isArray(db.vehicles)||!db.vehicles.length){
   db.vehicles=structuredClone(DEFAULT_VEHICLES)
  }
 }
 if(typeof db!=='undefined'&&Array.isArray(db.vehicles)){
  db.vehicles.forEach((v,idx)=>{
   v.powertrain=typeof normalizeLegacyPowertrain==='function'?normalizeLegacyPowertrain(v):((v.bodyType||'').includes('增程')?'erev':'bev')
   if(!v.templateId){
    const tpl=typeof templateOfPowertrain==='function'?templateOfPowertrain(v.powertrain):null
    v.templateId=tpl?.id||('tpl-'+(v.powertrain||'bev'))
   }
   if(!v.templateVersion)v.templateVersion=1
   const catMatch=catalogList.find(c=>c.spuCode===v.spuCode||c.name===v.name)
   if(!v.spuCode)v.spuCode=catMatch?.spuCode||`SPU-CUSTOM-${String(idx+1).padStart(3,'0')}`
   if(!v.catalogStatus)v.catalogStatus=catMatch?.catalogStatus||(v.status==='历史保有'?'停售':v.status==='预热草稿'?'预售':'在售')
   if(!v.priceRange&&catMatch?.priceRange)v.priceRange=catMatch.priceRange
   if(!v.syncedAt)v.syncedAt=catMatch?.syncedAt||'2026-12-23 09:00'
   if(v.fromCommodityCenter===undefined)v.fromCommodityCenter=!!catMatch
   v.customSpecRows||=[]
   v.optionRules||=[]
   v.extraRedlines||=[]
   v.extraTalkTracks||=[]
   v.extraServiceGuides||=[]
   v.reviewFlags||={} // {key: 'ai'|'inherit'}
   v.locks||={}       // {key: true}
   ensureVehVersionMeta(v)
  })
  if(!db._erevSeeded&&!db.vehicles.some(v=>isErevVeh(v))){
   db._erevSeeded=true
   db.vehicles.push({
    name:'大型增程 SUV（示范）',status:'在售主力',powertrain:'erev',templateId:'tpl-erev',templateVersion:1,bodyType:'大型增程 SUV',gen:'2026 款（增程示范）',batch:'2026 年 12 月',docId:101,anchorTrim:'Max 六座旗舰',
    tagline:'大六座家庭旗舰增程 SUV · 城市纯电通勤 + 长途无焦虑补能',
    targetUsers:'多孩大家庭、高频跨省自驾、北方低温地区及无固定家充桩用户',
    trims:[
     {trim:'Pro 六座版',trimStatus:'在售',price:'34.99 万',cltc:'320 km（纯电）',combCltc:'1,420 km（综合）',fuelCons:'5.9 L/100km（WLTC 亏电）',cond:'20 英寸低风阻轮毂',drive:'双电机四驱',battery:'52 kWh 增程大电池 + 4C 快充',chassis:'双腔空气弹簧 + CDC 阻尼',adas:'高阶智驾硬件（支持高速/城市领航）',optImpact:'选装 21 英寸轮毂纯电/综合标称续航均会小幅下降'},
     {trim:'Max 六座旗舰',trimStatus:'在售',price:'40.99 万',cltc:'360 km（纯电）',combCltc:'1,480 km（综合）',fuelCons:'5.9 L/100km（WLTC 亏电）',cond:'20 英寸低风阻轮毂',drive:'双电机四驱（高功率）',battery:'62 kWh 增程超大电池 + 5C 超充',chassis:'双腔空悬 + 后轮转向 + CDC',adas:'高阶智驾硬件 + 激光雷达',optImpact:'选装 21 英寸轮毂或车顶行李箱会影响高速风阻与实测油耗'}
    ],
    power:{
     arch:'1.5T 高热效率专用增程器 + 双电机四驱；城市日常可纯电通勤，长途支持加油 + 5C 快充双补能',
     charging:'支持 5C 直流快充（20%-80% 约 12 分钟）及 7kW 家充桩；油箱容积 65L，加注 95# 汽油（以实车油箱盖标贴为准）',
     winterTip:'北方冬季低温或高速满载时，建议引导客户开启「燃油优先/保电模式」维持电池温度与动力储备，严禁承诺冬季亏电油耗与标称完全一致'
    },
    smart:{
     adas:'全系搭载高阶智驾硬件平台；演示与交付必须说明功能边界与驾驶员接管责任，严禁口播“自动驾驶/可脱手”',
     cabin:'三排六座家庭智能座舱，支持后排吸顶娱乐屏、车载冷暖冰箱、多音区超级小爱与米家互联',
     ota:'支持纯电优先/燃油优先/强制保电策略 OTA 持续优化；未上线功能严禁承诺具体推送日期'
    },
    sales:{
     highlights:'双续航分列：CLTC 纯电 320–360 km（一周通勤不烧油）+ 综合 1,420–1,480 km（满油满电跨省直达）；大六座二排零重力座椅 + 空气悬架',
     policyHint:'核对当期增程车型专属金融政策、置换补贴及家充桩权益；注意地方绿牌/购置税政策以当地车管所最新口径为准',
     optionNotes:'21 英寸轮毂、电动踏板、车顶平台等选装项会轻微影响纯电续航与亏电油耗，报价时须同步告知',
     redline:'严禁将综合续航当成纯电续航口播；严禁承诺亏电油耗或亏电高速加速与满电完全无差异；必须明确告知燃油标号与增程器定期机油保养要求。',
     objections:[
      ['增程是不是落后技术、脱裤子放屁？','增程本质是“城市纯电 + 长途自带充电宝”：90% 城市通勤用 300+ km 大电池纯电行驶，电驱平顺静谧、成本极低；只有长途节假日才用增程器补能，把纯电体验和无里程焦虑结合在一起。'],
      ['亏电之后发动机噪音大不大、高速会不会动力变弱？','高速正常巡航增程器在高效区间平稳发电，NVH 隔音做了专项优化；如果是连续急加速或长上坡场景，建议提前在车机开启「保电模式」留足 20%-30% 电量，确保满电级动力响应。'],
      ['有发动机了，保养是不是跟油车一样贵？','增程器只在发电时介入，磨损远低于传统燃油机，且无传统变速箱保养项；日常只需按增程器运行里程或周期更换机油机滤，三电部分与纯电一致，综合养车成本明显低于同级燃油豪华 SUV。']
     ]
    },
    delivery:{
     accessories:'核对随车充电枪/放电枪、三脚架、反光背心、补胎液及二三排座椅控制说明书，确认油箱初始油量满足离店至加油站需求',
     keyAndApp:'现场完成手机蓝牙钥匙激活，重点演示「纯电优先 / 燃油优先 / 强制保电」3 种能源模式切换及加油口盖一键开启',
     inspectDiff:'重点核验加油口盖燃油标号贴纸、二排零重力座椅防夹逻辑、三排电动放倒及车载冰箱制冷/制热切换'
    },
    testdrive:{
     redline:'严禁无驾照原件发车；严禁在开放道路演示脱手辅助驾驶；严禁向客户承诺未标注的实测亏电油耗数值',
     demoFocus:'先用纯电模式体验低速静谧与双腔空悬滤震，再在合规路段切换保电/增程介入模式让客户直观感受 NVH 控制与后排舒适性'
    },
    service:{
     firstMaint:'增程器首保/常规保养（机油、机滤、空滤等）按增程器运行里程或 12 个月先到为准；三电系统按常规周期检查，切勿按纯电“零机油保养”向客户解释',
     warranty:'严格区分整车质保、三电核心质保与增程器/易损件（火花塞、滤芯、雨刮、轮胎）质保边界',
     partsNote:'增程车型独有油路/机滤/火花塞/冷却液等专属耗材，备件预约须按 VIN 码核对增程专用料号，与纯电车型不可混用'
    },
    customSpecRows:[],optionRules:[],extraRedlines:[],extraTalkTracks:[],extraServiceGuides:[],reviewFlags:{},locks:{}
   })
   const seededErev=db.vehicles[db.vehicles.length-1]
   applyCanonicalCatalogToVehicle(seededErev,{catalog:catalogList,force:true,priceRange:true})
   ensureVehVersionMeta(seededErev)
   syncVehiclePriceRange(seededErev)
  }
  if(typeof seedItem23DemoData==='function'&&!db._item23Seeded)seedItem23DemoData(db)
 }
 syncVehicleRegistries()
 return (typeof db!=='undefined'&&db?.vehicles)?db.vehicles:DEFAULT_VEHICLES
}

function fmtPriceWan(num){
 if(!Number.isFinite(num)||num<=0)return ''
 const rounded=Math.round(num*100)/100
 return (Number.isInteger(rounded)?String(rounded):rounded.toFixed(2).replace(/0$/,''))+'万'
}
function parseTrimPriceWan(raw){
 const s=String(raw??'').trim()
 if(!s||/待公布|待定|未知|面议|^[-—]+$/.test(s))return null
 const cleaned=s.replace(/[¥￥,\s]/g,'')
 const mWan=cleaned.match(/^(\d+(?:\.\d+)?)万/)
 if(mWan){const n=parseFloat(mWan[1]);return Number.isFinite(n)&&n>0?n:null}
 if(/^\d+(?:\.\d+)?$/.test(cleaned)){
  const n=parseFloat(cleaned)
  if(!Number.isFinite(n)||n<=0)return null
  return n>=1000?Math.round((n/10000)*100)/100:n
 }
 return null
}
const TRIM_STATUS_VALUES=['在售','预售','停售']
function isValidTrimStatus(v){return TRIM_STATUS_VALUES.includes(String(v??'').trim())}
function isTrimOffline(t){
 if(!t)return true
 const st=String(t.trimStatus??t.status??'').trim()
 return !!t.offline||['已下线','offline','停售下线','停售','已停售'].includes(st)
}
function priceRangeTrimsFor(veh){
 const active=(Array.isArray(veh?.trims)?veh.trims:[]).filter(t=>!isTrimOffline(t))
 const onSale=active.filter(t=>String(t.trimStatus??t.status??'').trim()==='在售')
 return onSale.length?onSale:active
}
function computeVehiclePriceRange(veh,opts={}){
 if(!veh)return '待定价'
 const forceAuto=!!opts.forceAuto
 if(!forceAuto&&veh.priceManual===true){
  return String(veh.priceRange||veh.priceEstimate||'待定价').trim()||'待定价'
 }
 // 有在售版型时仅用在售版型汇总；全系无在售版型（如整车预售）时才回退用全部有效版型（含预售）
 const rangeTrims=priceRangeTrimsFor(veh)
 const nums=[...new Set(rangeTrims.map(t=>parseTrimPriceWan(t.price)).filter(n=>n!=null))].sort((a,b)=>a-b)
 if(nums.length>=2)return `${fmtPriceWan(nums[0])} - ${fmtPriceWan(nums[nums.length-1])}`
 if(nums.length===1)return fmtPriceWan(nums[0])
 return String(veh.priceEstimate||veh.priceRange||'待定价').trim()||'待定价'
}
function syncVehiclePriceRange(veh){
 if(!veh)return '待定价'
 const derived=computeVehiclePriceRange(veh,{forceAuto:true})
 veh._derivedPriceRange=derived
 if(!veh.priceManual){
  const hasNumeric=priceRangeTrimsFor(veh).some(t=>parseTrimPriceWan(t.price)!=null)
  if(hasNumeric){
   veh.priceRange=derived
   if(veh.fieldOverrides?.priceRange&&!veh.fieldOverrides.priceRange.locked){
    // 统一键名：originalMasterVal 为中台基线，禁止再写入历史 masterVal
    veh.fieldOverrides.priceRange.originalMasterVal=derived
    delete veh.fieldOverrides.priceRange.masterVal
   }
  }else if(veh.priceEstimate&&!veh.priceRange){
   veh.priceRange=veh.priceEstimate
  }
 }
 return computeVehiclePriceRange(veh)
}
function syncVehicleRegistries(){
 const list=(typeof db!=='undefined'&&Array.isArray(db.vehicles)&&db.vehicles.length)?db.vehicles:DEFAULT_VEHICLES
 list.forEach(v=>syncVehiclePriceRange(v))
 if(typeof models!=='undefined'){
  models.length=0
  list.forEach(v=>models.push(v.name))
 }
 if(typeof CAR_OPTIONS!=='undefined'){
  CAR_OPTIONS.length=0
  CAR_OPTIONS.push('全车系',...list.map(v=>v.name))
 }
 if(typeof CAR_TREE!=='undefined'){
  const sedans=list.filter(v=>(v.bodyType||'').includes('轿车')||(v.bodyType||'').includes('性能')||(v.bodyType||'').includes('轿跑'))
  const suvs=list.filter(v=>(v.bodyType||'').includes('SUV'))
  const others=list.filter(v=>!sedans.includes(v)&&!suvs.includes(v))
  const mkItem=v=>({v:v.name,label:v.name+(v.status==='已下线'?'（已下线）':v.status==='历史保有'?'（历史款）':v.status==='预热草稿'?'（未上线）':'')})
  CAR_TREE.length=0
  CAR_TREE.push({id:'all',name:'通用范围',items:[{v:'全车系',label:'全车系通用'}]})
  if(sedans.length)CAR_TREE.push({id:'sedan',name:'轿车系列',items:sedans.map(mkItem)})
  if(suvs.length)CAR_TREE.push({id:'suv',name:'SUV 系列',items:suvs.map(mkItem)})
  if(others.length)CAR_TREE.push({id:'other',name:'其他车型',items:others.map(mkItem)})
 }
 Object.keys(VEHICLE_PROFILES).forEach(k=>delete VEHICLE_PROFILES[k])
 variants.length=0
 allCars.length=0
 list.forEach(v=>{
  VEHICLE_PROFILES[v.name]=v
  const pt=typeof powertrainMeta==='function'?powertrainMeta(v.powertrain).id:(v.powertrain||'bev')
  const trims=Array.isArray(v.trims)&&v.trims.length?v.trims:[{trim:'待录入版型',cltc:'待公布',cond:'等待 AI 提取或手动录入'}]
  trims.forEach(t=>{
   const tName=t.trim||t.name||'待录入版型'
   const metric=pt==='ice'?(t.wltcFuel||t.fuelCons||t.displacement||t.engine||t.cltc||'待公布'):pt==='erev'?(t.pureElecCltc||t.cltc||t.combCltc||'待公布'):(t.cltcRange||t.cltc||'待公布')
   const cond=t.cond||t.note||t.tankVolume||'以官方配置表为准'
   variants.push([v.name,tName,v.bodyType||'纯电轿车',v.batch||'待更新',metric,cond,v.docId||0,t])
  })
 })
 variants.forEach(x=>allCars.push(fullVariant(x)))
}
syncVehicleRegistries()

const available=v=>{
 if(!v)return false
 const a=v[6]?doc(v[6]):null
 if(a)return valid(a)&&!!(a.answer||'').trim()
 return !!(v[4]&&v[4]!=='待公布')
}
const focusCar=()=>variants[db.focus]
const contextPicker=()=>pick('focusCar',['全部车型',...allCars],allCars[db.focus]||'全部车型','设置当前接待车型')
function setFocus(i){
 db.focus=i;ctx.m=focusCar()?.[0]||'全部车型';conversation=[];save()
}

function vehicleKpsFor(modelName){
 return (db.kps||[]).filter(k=>(k.cars||[]).includes('全车系')||(k.cars||[]).includes(modelName))
}

function vehicleReadiness(v){
 const hasDoc=!!(v.docId&&doc(v.docId)&&valid(doc(v.docId)))
 const hasKp=(db.kps||[]).some(k=>(k.cars||[]).includes(v.name))
 const tplCols=typeof trimColumnsOf==='function'?trimColumnsOf(v):[]
 const trimOk=Array.isArray(v.trims)&&v.trims.length>0&&v.trims.some(t=>
  (t.cltc&&t.cltc!=='待公布')||t.engine||t.fuelCons||t.displacement||t.wltcFuel||t.pureElecCltc||t.cltcRange||
  tplCols.some(c=>c.key!=='name'&&c.key!=='trim'&&t[c.key]&&t[c.key]!=='待公布')
 )
 const fv=v.fieldValues||{}
 const items=[
  {k:'base',label:'基础定位与红线',tab:'spec',ok:!!((v.tagline||fv.tagline)&&(v.targetUsers||fv.targetUsers)&&(v.sales?.redline||fv['sales.redline']))},
  {k:'trims',label:'版型与参数矩阵',tab:'spec',ok:trimOk},
  {k:'power',label:'动力与补能规范',tab:'service',ok:!!((v.power?.arch||fv['power.platform'])&&(v.power?.charging||fv['power.battery']))},
  {k:'smart',label:'智驾与座舱边界',tab:'spec',ok:!!((v.smart?.adas||fv['smart.adas'])&&(v.smart?.cabin||fv['smart.cabin']))},
  {k:'sales',label:'卖点与异议话术',tab:'sell',ok:!!((v.sales?.highlights||fv['sales.pitch'])&&((v.sales?.objections||[]).length>0||(v.extraTalkTracks||[]).length>0))},
  {k:'service',label:'维保与备件说明',tab:'service',ok:!!((v.service?.firstMaint||fv['service.maint'])&&(v.service?.partsNote||fv['service.partsNote']))},
  {k:'kb',label:'主依据 & 专属 KP',tab:'kb',ok:hasDoc&&hasKp}
 ]
 const done=items.filter(x=>x.ok).length
 return {done,total:items.length,pct:Math.round(100*done/items.length),items,missing:items.filter(x=>!x.ok)}
}

function createVehicleReadinessTasks(modelName){
 const v=vehRecordByName(modelName)
 if(!v)return toast('未找到该车型')
 const rd=vehicleReadiness(v)
 if(!rd.missing.length)return toast(`「${v.name}」档案完备度已达 ${rd.total}/${rd.total}，无需生成补齐任务`)
 let created=0
 rd.missing.forEach(it=>{
  if(typeof createTaskRecord==='function'){
   const r=createTaskRecord({
    ruleId:'veh-readiness-'+it.k,
    type:'vehicle_fill_gap',
    title:`补齐「${v.name}」${it.label}`,
    detail:`车型档案当前完备度 ${rd.pct}%（${rd.done}/${rd.total}），请补充「${it.label}」维度内容并核对口径。`,
    priority:it.k==='base'||it.k==='trims'?'high':'medium',
    objectType:'vehicle',
    objectId:v.name,
    sourceObjectType:'vehicle',
    sourceObjectId:v.name,
    assignee:roles.hq?.[0]||'总部运营',
    assigneeRole:'hq',
    dueAt:typeof addDays==='function'?addDays(today(),3):today()
   })
   if(r&&!r._deduped)created++
  }
 })
 save();render(true)
 toast(created?`已为「${v.name}」生成 ${created} 条档案补齐任务`:'对应补齐任务已在任务中心待办中（已去重）')
}

function vehRecordByName(m){
 ensureVehicles()
 return (db.vehicles||[]).find(v=>v.name===m)||null
}

// ============================================================
// 版本控制、草稿隔离、结构化 Diff、分级审核、定时生效与一键回滚
// ============================================================
const VEH_PAYLOAD_KEYS=['name','status','powertrain','bodyType','gen','batch','tagline','targetUsers','trims','power','smart','sales','testdrive','delivery','service','customSpecRows','optionRules','extraRedlines','extraTalkTracks','extraServiceGuides','reviewFlags','locks','priceManual','priceRange','anchorTrim','tplFieldValues','fieldOverrides','fieldMeta','customFields']
const VEH_SPEC_LABELS={price:'官方指导价',trimStatus:'销售状态',cltc:'CLTC 标称纯电续航',combCltc:'CLTC 综合续航',fuelCons:'WLTC 油耗',engine:'发动机与变速箱',cond:'测试轮毂/轮胎前提',drive:'驱动形式',battery:'电池包与高压平台',voltage:'高压架构电压',fast_charge_10_80:'10%-80% 快充时长',cold_range_retention:'低温续航保持率',seatVent:'座椅通风按摩',seatMaterial:'座椅材质',chassis:'底盘与悬架配置',adas:'智驾硬件平台',optImpact:'选装对续航影响'}

function cloneVehPayload(v){
 const out={}
 VEH_PAYLOAD_KEYS.forEach(k=>{if(v&&v[k]!==undefined)out[k]=structuredClone(v[k])})
 return out
}

function applyVehPayload(target,snap){
 if(!target||!snap)return
 VEH_PAYLOAD_KEYS.forEach(k=>{if(snap[k]!==undefined)target[k]=structuredClone(snap[k])})
}

function ensureVehVersionMeta(v){
 if(!v)return
 if(!v.v)v.v='1.0'
 if(!v.publishedAt)v.publishedAt=v.batch||today()
 if(!v.publishedBy)v.publishedBy='总部运营'
 if(!v.reviewedBy)v.reviewedBy='知识审核员'
 if(!Array.isArray(v.versions)||!v.versions.length){
  v.versions=[{v:v.v,publishedAt:v.publishedAt,publishedBy:v.publishedBy,reviewedBy:v.reviewedBy,note:'初始发布版本',kind:'init',diffs:[],snapshot:cloneVehPayload(v)}]
 }
 if(v.draft===undefined)v.draft=null
 if(v.reviewMeta===undefined)v.reviewMeta=null
 if(v.scheduledRelease===undefined)v.scheduledRelease=null
 if(v.scheduledRelease&&v.scheduledRelease.scheduledAt&&v.scheduledRelease.scheduledAt<=today()){
  const sr=v.scheduledRelease
  applyVehPayload(v,sr.payload)
  v.v=sr.v;v.publishedAt=today();v.publishedBy=sr.publishedBy||'总部运营';v.reviewedBy=sr.reviewedBy||'知识审核员'
  v.versions.unshift({v:sr.v,publishedAt:today(),publishedBy:v.publishedBy,reviewedBy:v.reviewedBy,note:(sr.note||'定时版本生效')+'（到点自动生效）',kind:sr.level||'major',diffs:structuredClone(sr.diffs||[]),snapshot:cloneVehPayload(v)})
  v.scheduledRelease=null
 }
}

function ensureVehDraft(v){
 if(!v)return null
 if(!v.draft)v.draft=cloneVehPayload(v)
 return v.draft
}

function vehWorkObj(carName){
 const veh=vehRecordByName(carName)
 if(!veh)return {veh:null,target:null,isDraft:false}
 if(view.vehEditMode)return {veh,target:ensureVehDraft(veh),isDraft:true}
 return {veh,target:veh,isDraft:false}
}

function vehUnconfirmedFlags(obj){
 if(!obj)return 0
 let n=Object.keys(obj.reviewFlags||{}).length
 n+=(obj.extraTalkTracks||[]).filter(x=>x.aiPending).length
 n+=(obj.optionRules||[]).filter(x=>x.aiPending).length
 n+=(obj.extraRedlines||[]).filter(x=>x.inheritPending).length
 return n
}

function confirmAllVehFlags(carName){
 const {target}=vehWorkObj(carName)
 if(!target)return
 target.reviewFlags={}
 ;(target.extraTalkTracks||[]).forEach(x=>{x.aiPending=false})
 ;(target.optionRules||[]).forEach(x=>{x.aiPending=false})
 ;(target.extraRedlines||[]).forEach(x=>{x.inheritPending=false})
 save();render(true)
 toast('已全部确认核验，待核标记已清除')
 if(modal)openVehPublishModal(carName)
}

function computeVehDiffs(liveVeh,draftObj){
 if(!liveVeh||!draftObj)return {diffs:[],level:'none'}
 const diffs=[]
 const push=(scope,field,oldVal,newVal,level)=>{
  const o=String(oldVal??'').trim(),n=String(newVal??'').trim()
  if(o!==n)diffs.push({scope,field,oldVal:o||'（空）',newVal:n||'（空）',level})
 }
 // 1. 主档与状态（核心）
 ;[['name','车型名称'],['status','生命周期状态'],['gen','代际与年款'],['batch','资料批次'],['powertrain','动力类型'],['bodyType','车身形式'],['tagline','一句话定位'],['targetUsers','适用人群']].forEach(([k,lbl])=>{
  push('车型主档',lbl,liveVeh[k],draftObj[k],'major')
 })
 // 2. 版型与参数矩阵（核心）
 const oldTrims=liveVeh.trims||[],newTrims=draftObj.trims||[]
 const oldMap=Object.fromEntries(oldTrims.map(t=>[t.trim,t]))
 const newMap=Object.fromEntries(newTrims.map(t=>[t.trim,t]))
 newTrims.forEach(nt=>{
  const ot=oldMap[nt.trim]
  if(!ot){diffs.push({scope:'版型矩阵',field:`新增版型 · ${nt.trim}`,oldVal:'（无）',newVal:`${nt.cltc||'待公布'} / ${nt.drive||'—'}`,level:'major'});return}
  Object.keys(VEH_SPEC_LABELS).forEach(k=>{
   push('版型矩阵',`${nt.trim} · ${VEH_SPEC_LABELS[k]}`,ot[k],nt[k],'major')
   push('版型矩阵',`${nt.trim} · ${VEH_SPEC_LABELS[k]}状态`,ot[k+'_st'],nt[k+'_st'],'major')
  })
 })
 oldTrims.forEach(ot=>{
  if(!newMap[ot.trim])diffs.push({scope:'版型矩阵',field:`删除版型 · ${ot.trim}`,oldVal:`${ot.cltc||''}`,newVal:'（已删除）',level:'major'})
 })
 const oldCsr=Object.fromEntries((liveVeh.customSpecRows||[]).map(r=>[r.id,r]))
 ;(draftObj.customSpecRows||[]).forEach(nr=>{
  const or=oldCsr[nr.id]
  if(!or){diffs.push({scope:'专属参数',field:`新增参数 · ${nr.label}`,oldVal:'（无）',newVal:Object.entries(nr.vals||{}).map(([k,v])=>`${k}:${v||'—'}`).join(' / '),level:'major'});return}
  Object.keys({...or.vals,...nr.vals}).forEach(tn=>push('专属参数',`${tn} · ${nr.label}`,or.vals?.[tn],nr.vals?.[tn],'major'))
 })
 // 3. 合规红线与当期商政（核心）
 push('风控与红线','核心总红线',liveVeh.sales?.redline,draftObj.sales?.redline,'major')
 push('当期商政','商政权益口径',liveVeh.sales?.policyHint,draftObj.sales?.policyHint,'major')
 const oldRl=Object.fromEntries((liveVeh.extraRedlines||[]).map(r=>[r.id,r]))
 ;(draftObj.extraRedlines||[]).forEach(nr=>{
  const or=oldRl[nr.id]
  if(!or)diffs.push({scope:'风控与红线',field:`新增红线 · ${nr.scene}`,oldVal:'（无）',newVal:nr.text,level:'major'})
  else push('风控与红线',`红线 · ${nr.scene}`,or.text,nr.text,'major')
 })
 // 4. 话术、选装规则与维保规范（常规）
 push('卖点与话术','核心卖点主口径',liveVeh.sales?.highlights,draftObj.sales?.highlights,'minor')
 const diffList=(scope,lbl,oArr,nArr,keyFn,txtFn)=>{
  const om=Object.fromEntries((oArr||[]).map(x=>[keyFn(x),x]))
  ;(nArr||[]).forEach(nx=>{
   const ox=om[keyFn(nx)]
   if(!ox)diffs.push({scope,field:`新增${lbl}`,oldVal:'（无）',newVal:txtFn(nx),level:'minor'})
   else if(txtFn(ox)!==txtFn(nx))diffs.push({scope,field:`修改${lbl}`,oldVal:txtFn(ox),newVal:txtFn(nx),level:'minor'})
  })
 }
 diffList('卖点与话术','话术卡',liveVeh.extraTalkTracks,draftObj.extraTalkTracks,x=>x.id,x=>`${x.q}：${x.a}`)
 diffList('选装与试驾','选装规则',liveVeh.optionRules,draftObj.optionRules,x=>x.id,x=>`${x.option}（${x.impact}）`)
 diffList('维保与备件','维保规范',liveVeh.extraServiceGuides,draftObj.extraServiceGuides,x=>x.id,x=>`${x.k}：${x.v}`)
 ;[['service','维保与备件'],['power','补能规范'],['testdrive','试驾规范']].forEach(([sec,lbl])=>{
  if(JSON.stringify(liveVeh[sec]||{})!==JSON.stringify(draftObj[sec]||{})){
   diffs.push({scope:lbl,field:`更新${lbl}字段`,oldVal:'原规范内容',newVal:'已更新内容',level:'minor'})
  }
 })
 const level=!diffs.length?'none':diffs.some(d=>d.level==='major')?'major':'minor'
 return {diffs,level}
}

function nextVehVersion(curV,level){
 const parts=String(curV||'1.0').split('.').map(n=>parseInt(n,10)||0)
 const maj=parts[0]||1,min=parts[1]||0
 return level==='major'?`${maj+1}.0`:`${maj}.${min+1}`
}

function pendingVehReviews(){
 ensureVehicles()
 return (db.vehicles||[]).filter(v=>v.reviewMeta&&v.reviewMeta.status==='待审核')
}

function vehSaveDraftExit(carName){
 const veh=vehRecordByName(carName)
 if(veh&&veh.draft){
  const {diffs}=computeVehDiffs(veh,veh.draft)
  if(!diffs.length&&(!veh.reviewMeta||veh.reviewMeta.status!=='待审核'))veh.draft=null
 }
 view.vehEditMode=false
 delete view.vehDrawer
 save();render(true)
 toast(veh?.draft?`已暂存「${carName}」维护草稿，线上查询态仍展示 v${veh.v}`:'已退出维护模式')
}

function vehDiscardDraft(carName){
 const veh=vehRecordByName(carName)
 if(!veh)return
 veh.draft=null
 if(veh.reviewMeta&&veh.reviewMeta.status==='已退回')veh.reviewMeta=null
 view.vehEditMode=false
 delete view.vehDrawer
 save();render(true)
 toast(`已放弃「${carName}」未发布草稿，恢复至线上 v${veh.v}`)
}

function renderVehDiffTableHtml(diffs){
 if(!diffs||!diffs.length)return '<p class="muted">暂无字段变更。</p>'
 return `<table class="veh-diff-tbl"><thead><tr><th style="width:92px">模块</th><th style="width:170px">变更项</th><th>线上原值</th><th>本次草稿新值</th><th style="width:62px">级别</th></tr></thead><tbody>${diffs.map(d=>`<tr><td><span class="tag gray" style="font-size:10.5px">${esc(d.scope)}</span></td><td><b>${esc(d.field)}</b></td><td><span class="veh-diff-old">${esc(d.oldVal)}</span></td><td><span class="veh-diff-new">${esc(d.newVal)}</span></td><td>${tag(d.level==='major'?'核心':'常规',d.level==='major'?'red':'blue')}</td></tr>`).join('')}</tbody></table>`
}

function openVehDiffModal(carName){
 const veh=vehRecordByName(carName)
 if(!veh||!veh.draft)return toast('当前无未发布改动')
 const {diffs,level}=computeVehDiffs(veh,veh.draft)
 const targetV=nextVehVersion(veh.v,level)
 openModal(`结构化变更对比 · ${carName}（v${veh.v} → v${targetV}）`,`
  <div class="between wrap" style="margin-bottom:12px;gap:8px">
   <div class="row wrap" style="gap:6px">${tag(level==='major'?'核心改版 · 需审核':'常规微调 · 可直发',level==='major'?'red':'teal')}<small class="muted">共 ${diffs.length} 处改动，发布前不影响一线查询态</small></div>
   ${diffs.length?btn('vehOpenPublish',level==='major'?'去提交审核':'去发布生效','send','primary slim',carName):''}
  </div>
  ${renderVehDiffTableHtml(diffs)}
  <div class="modal-foot"><button type="button" class="outline" data-a="close">关闭</button></div>
 `,true)
}

function openVehPublishModal(carName){
 const veh=vehRecordByName(carName)
 if(!veh||!veh.draft)return toast('当前无待发布的草稿改动')
 const {diffs,level}=computeVehDiffs(veh,veh.draft)
 if(!diffs.length)return toast(`当前草稿与线上 v${veh.v} 一致，无需发布`)
 const unconfirmed=vehUnconfirmedFlags(veh.draft)
 const targetV=nextVehVersion(veh.v,level)
 const autoNote=diffs.slice(0,2).map(d=>`${d.field}：${d.newVal}`).join('；').slice(0,80)
 const tomorrow=typeof addDays==='function'?addDays(today(),1):'2026-12-25'
 openModal(`${level==='major'?'提交审核':'发布新版本'} · ${carName}（v${veh.v} → v${targetV}）`,`
  <form data-f="submitVehPublish">
   <input type="hidden" name="carName" value="${esc(carName)}">
   <div class="${level==='major'?'warn':'summary'}" style="margin:0 0 12px">
    <b>${level==='major'?`🔒 核心口径改版（v${veh.v} → v${targetV}）需经审核发布`:`⚡ 常规话术/维保微调（v${veh.v} → v${targetV}）支持免审直发`}</b>
    <p style="margin:4px 0 0;font-size:12.5px">${level==='major'?'本次改动涉及版型矩阵参数、合规红线、当期商政或车型主档，提交后将进入「知识管理 → 审核发布」待审队列，审核通过前一线仍看到旧版 v'+veh.v+'。':'本次仅涉及话术、选装说明或维保补充，不触碰核心参数与红线，可直接发布生效。'}</p>
   </div>
   ${unconfirmed?`<div class="veh-reject-bar" style="margin-bottom:12px"><span><b>⚠️ 尚有 ${unconfirmed} 处「AI待核 / 继承待核」未人工确认</b>，请先确认核验后再提交。</span>${btn('vehConfirmAllFlags','一键全部确认已核验','check','outline slim',carName)}</div>`:''}
   <div style="margin-bottom:12px;max-height:220px;overflow:auto">${renderVehDiffTableHtml(diffs)}</div>
   ${field('本次变更说明 *',input('note',autoNote,'简述本次改动背景与依据'))}
   <div class="twocol" style="margin-top:8px">
    <div class="field"><span>生效方式</span>
     <div class="row" style="gap:12px;margin-top:6px">
      <label class="row" style="gap:5px;cursor:pointer"><input type="radio" name="effectiveMode" value="now" checked style="width:auto"> 立即生效</label>
      <label class="row" style="gap:5px;cursor:pointer"><input type="radio" name="effectiveMode" value="scheduled" style="width:auto"> 定时生效</label>
     </div>
    </div>
    ${field('定时生效日期（选定时生效时启用）',`<input type="date" name="scheduledAt" value="${esc(tomorrow)}">` )}
   </div>
   <div class="modal-foot">
    <button type="button" class="outline" data-a="close">取消</button>
    <button type="submit" class="primary" ${unconfirmed?'disabled style="opacity:.5;cursor:not-allowed"':''}>${level==='major'?`提交审核（v${targetV}）`:`确认发布生效（v${targetV}）`}</button>
   </div>
  </form>
 `,true)
}

function commitVehRelease(veh,meta){
 const targetV=meta.targetV||nextVehVersion(veh.v,meta.level||'minor')
 const effMode=meta.effectiveMode||'now'
 const schedAt=(meta.scheduledAt||'').trim()
 if(effMode==='scheduled'&&schedAt&&schedAt>today()){
  veh.scheduledRelease={v:targetV,scheduledAt:schedAt,publishedBy:meta.publishedBy||roles[whoAmI()][0],reviewedBy:meta.reviewedBy||'知识审核员',note:meta.note||'',level:meta.level||'major',diffs:structuredClone(meta.diffs||[]),payload:cloneVehPayload(veh.draft)}
  veh.draft=null;veh.reviewMeta=null
  return 'scheduled'
 }
 const oldName=veh.name
 applyVehPayload(veh,veh.draft)
 veh.v=targetV
 veh.publishedAt=today()
 veh.publishedBy=meta.publishedBy||roles[whoAmI()][0]
 veh.reviewedBy=meta.reviewedBy||'知识审核员'
 veh.versions=veh.versions||[]
 veh.versions.unshift({v:targetV,publishedAt:today(),publishedBy:veh.publishedBy,reviewedBy:veh.reviewedBy,note:meta.note||'更新车型档案',kind:meta.level||'minor',diffs:structuredClone(meta.diffs||[]),snapshot:cloneVehPayload(veh)})
 veh.draft=null;veh.reviewMeta=null;veh.scheduledRelease=null
 syncVehicleRegistries()
 if(view.modelId===oldName)view.modelId=veh.name
 if(typeof emitChangeEvent==='function'){
  emitChangeEvent({action:'vehicle.published',objectType:'vehicle',objectId:veh.name,level:meta.level||'minor',summary:`车型「${veh.name}」发布 v${targetV}：${meta.note||''}`,payload:{title:veh.name,v:targetV}})
 }
 return 'live'
}

function submitVehPublish(f){
 const veh=vehRecordByName(f.carName)
 if(!veh||!veh.draft)return toast('未找到待发布草稿')
 if(vehUnconfirmedFlags(veh.draft)>0)return toast('请先确认所有「AI待核 / 继承待核」项')
 const {diffs,level}=computeVehDiffs(veh,veh.draft)
 if(!diffs.length)return toast('无实质改动')
 const targetV=nextVehVersion(veh.v,level)
 const note=(f.note||'').trim()||`更新 ${diffs.length} 项车型档案内容`
 const effMode=f.effectiveMode||'now'
 const scheduledAt=effMode==='scheduled'?(f.scheduledAt||''):''
 if(level==='major'){
  veh.reviewMeta={status:'待审核',submittedAt:today(),submittedBy:roles[whoAmI()][0],note,level,targetV,effectiveMode:effMode,scheduledAt,diffs:structuredClone(diffs)}
  view.vehEditMode=false;delete view.vehDrawer
  notify(`车型档案待审 · ${veh.name} v${veh.v} → v${targetV}（${diffs.length} 项改动）`,null,'review')
  save();closeModal();render(true)
  return toast(`已提交「${veh.name}」v${targetV} 至审核发布队列，审核通过前一线仍展示 v${veh.v}`)
 }
 const res=commitVehRelease(veh,{targetV,note,level:'minor',publishedBy:roles[whoAmI()][0],reviewedBy:'免审直发',effectiveMode:effMode,scheduledAt,diffs})
 view.vehEditMode=false;delete view.vehDrawer
 save();closeModal();render(true)
 toast(res==='scheduled'?`「${veh.name}」v${targetV} 已排期于 ${scheduledAt} 自动生效`:`「${veh.name}」v${targetV} 已发布生效`)
}

function applyVehScheduledNow(carName){
 const veh=vehRecordByName(carName)
 if(!veh||!veh.scheduledRelease)return toast('无待生效的定时版本')
 const sr=veh.scheduledRelease
 applyVehPayload(veh,sr.payload)
 veh.v=sr.v;veh.publishedAt=today();veh.publishedBy=sr.publishedBy||'总部运营';veh.reviewedBy=sr.reviewedBy||'知识审核员'
 veh.versions=veh.versions||[]
 veh.versions.unshift({v:sr.v,publishedAt:today(),publishedBy:veh.publishedBy,reviewedBy:veh.reviewedBy,note:(sr.note||'定时版本')+'（人工提前生效）',kind:sr.level||'major',diffs:structuredClone(sr.diffs||[]),snapshot:cloneVehPayload(veh)})
 veh.scheduledRelease=null
 syncVehicleRegistries()
 save();render(true)
 toast(`「${veh.name}」v${veh.v} 已立即生效`)
}

function renderVehReviewPanel(){
 const list=pendingVehReviews()
 if(!list.length)return ''
 return `<section class="panel veh-audit-panel"><div class="between wrap" style="gap:8px"><div class="row" style="gap:8px">${ic('car-front',18)}<b>车型档案待审变更（${list.length}）</b>${tag('结构化 Diff 审核','orange')}</div><small class="muted">涉及版型矩阵、红线、商政或主档改动，审核通过后立即或定时覆盖线上版本</small></div>
  ${list.map(v=>{
   const rm=v.reviewMeta
   return `<div class="veh-audit-card">
    <div>
     <div class="row wrap" style="gap:6px;align-items:center"><b>${esc(v.name)}</b>${tag(`v${v.v} → v${rm.targetV}`,'blue')}${tag(`${(rm.diffs||[]).length} 项改动`,'red')}${rm.effectiveMode==='scheduled'&&rm.scheduledAt?tag(`定时生效 ${rm.scheduledAt}`,'purple'):tag('通过即生效','teal')}</div>
     <p style="margin:5px 0 2px;font-size:13px">${esc(rm.note||'无变更说明')}</p>
     <small class="muted">提交人：${esc(rm.submittedBy)} · ${esc(rm.submittedAt)}</small>
    </div>
    <div class="row" style="gap:8px">
     ${btn('openVehAdminModel','查看档案','eye','outline slim',v.name)}
     ${btn('vehOpenAudit','查看 Diff 并审核','shield-check','primary slim',v.name)}
    </div>
   </div>`
  }).join('')}
 </section>`
}

function openVehAuditModal(carName){
 const veh=vehRecordByName(carName)
 if(!veh||!veh.reviewMeta)return toast('该车型暂无待审单')
 const rm=veh.reviewMeta
 openModal(`车型档案审核 · ${veh.name}（v${veh.v} → v${rm.targetV}）`,`
  <div class="subcard" style="margin-bottom:12px">
   <div class="between wrap" style="gap:6px"><b>变更说明：${esc(rm.note||'无')}</b><div class="row" style="gap:6px">${tag(rm.effectiveMode==='scheduled'&&rm.scheduledAt?`通过后定时 ${rm.scheduledAt} 生效`:'通过后立即生效',rm.effectiveMode==='scheduled'?'purple':'teal')}</div></div>
   <small class="muted" style="margin-top:4px">提交人：${esc(rm.submittedBy)} · 提交日期：${esc(rm.submittedAt)} · 共 ${(rm.diffs||[]).length} 处改动</small>
  </div>
  <div style="max-height:280px;overflow:auto;margin-bottom:12px">${renderVehDiffTableHtml(rm.diffs||[])}</div>
  ${field('审核意见 / 退回原因（退回修改时必填，通过时选填）',`<textarea id="vehRejectReason" rows="2" placeholder="如退回，请写明具体需核对的参数或红线口径…"></textarea>`)}
  <div class="modal-foot">
   <button type="button" class="outline" data-a="close">取消</button>
   ${btn('vehRejectPublish','退回修改','undo-2','danger',veh.name)}
   ${btn('vehApprovePublish','审核通过并发布','check','primary',veh.name)}
  </div>
 `,true)
}

function approveVehPublish(carName){
 const veh=vehRecordByName(carName)
 if(!veh||!veh.reviewMeta||!veh.draft)return toast('未找到待审草稿')
 const rm=veh.reviewMeta
 const reviewer=roles[whoAmI()][0]
 const res=commitVehRelease(veh,{targetV:rm.targetV,note:rm.note,level:rm.level||'major',publishedBy:rm.submittedBy,reviewedBy:reviewer,effectiveMode:rm.effectiveMode,scheduledAt:rm.scheduledAt,diffs:rm.diffs})
 notify(`车型档案已过审 · ${veh.name} v${rm.targetV}${res==='scheduled'?'（已排期 '+rm.scheduledAt+' 生效）':' 已正式生效'}`,null,'models')
 save();closeModal();render(true)
 toast(res==='scheduled'?`审核通过！「${veh.name}」v${rm.targetV} 将于 ${rm.scheduledAt} 自动生效`:`审核通过！「${veh.name}」v${rm.targetV} 已发布生效`)
}

function rejectVehPublish(carName){
 const veh=vehRecordByName(carName)
 if(!veh||!veh.reviewMeta)return toast('未找到待审单')
 const reason=($('#vehRejectReason')?.value||'').trim()||'请复核改动参数口径后重新提交'
 veh.reviewMeta.status='已退回'
 veh.reviewMeta.rejectReason=reason
 veh.reviewMeta.reviewedAt=today()
 veh.reviewMeta.reviewedBy=roles[whoAmI()][0]
 notify(`车型档案已退回 · ${veh.name}：${reason}`,null,'models')
 save();closeModal();render(true)
 toast(`已退回「${veh.name}」变更申请，草稿已保留供继续修改`)
}

function rollbackVehVersion(carName,targetVer){
 const veh=vehRecordByName(carName)
 if(!veh)return
 const rec=(veh.versions||[]).find(x=>x.v===targetVer)
 if(!rec||!rec.snapshot)return toast('未找到该历史版本快照')
 const newV=nextVehVersion(veh.v,'major')
 const prevV=veh.v
 applyVehPayload(veh,rec.snapshot)
 veh.v=newV;veh.publishedAt=today();veh.publishedBy=roles[whoAmI()][0];veh.reviewedBy='紧急回滚'
 veh.versions.unshift({v:newV,publishedAt:today(),publishedBy:veh.publishedBy,reviewedBy:'紧急回滚',note:`从 v${prevV} 一键回滚至 v${targetVer}`,kind:'rollback',diffs:[{scope:'版本回滚',field:'恢复历史快照',oldVal:`v${prevV}`,newVal:`v${targetVer}`,level:'major'}],snapshot:cloneVehPayload(veh)})
 veh.draft=null;veh.reviewMeta=null;veh.scheduledRelease=null
 syncVehicleRegistries()
 save();render(true)
 toast(`已将「${veh.name}」一键回滚至 v${targetVer} 口径（生成新版本 v${newV}）`)
}

// ============================================================
// 模块二：商品中台下拉引入车型 + 双轨上下线管控 + 增量参数同步
// ============================================================
function commodityPreviewHtml(spu){
 if(!spu)return '<div class="subcard muted" style="font-size:12.5px">请从上方下拉列表选择商品中台车型</div>'
 const ptMeta=typeof powertrainMeta==='function'?powertrainMeta(spu.powertrain):{label:spu.powertrain||'BEV',badge:'blue'}
 const catColor=spu.catalogStatus==='在售'?'teal':spu.catalogStatus==='停售'?'gray':'purple'
 const trimLines=(spu.trims||[]).slice(0,3).map(t=>`<div class="veh-trim-line"><b>${esc(t.trim||t.name)}</b><span>${esc(t.price||t.cltc||t.wltcFuel||'—')}</span><small class="muted">${esc(t.drive||t.combCltc||t.cond||'')}</small></div>`).join('')
 return `<div class="subcard" style="background:#f8fafc;border-color:#dbeafe">
  <div class="between wrap" style="gap:6px;margin-bottom:6px">
   <div class="row wrap" style="gap:6px;align-items:center"><b>${esc(spu.name)}</b>${tag(spu.spuCode,'gray')}${tag(ptMeta.label,ptMeta.badge||'blue')}${tag('中台：'+spu.catalogStatus,catColor)}</div>
   <small class="muted">${esc(spu.gen||'')}${spu.priceRange?' · '+esc(spu.priceRange):''}</small>
  </div>
  <div class="veh-trim-compact" style="margin:6px 0 0">${trimLines||'<small class="muted">中台已建 SPU 骨架（0 版型），引入后可同步更新或补录配置表</small>'}</div>
  <small class="muted" style="display:block;margin-top:6px">中台主数据将自动锁定只读同步，引入后只需补充一线话术、合规红线与关联知识。</small>
 </div>`
}
function updateCommodityPreviewDom(spuCode){
 const box=$('#commodityPreviewBox')
 if(box)box.innerHTML=commodityPreviewHtml(commodityBySpu(spuCode))
}
function filterCommoditySelectDom(q){
 const sel=$('#commoditySpuSelect')
 if(!sel)return
 const imported=new Set((db.vehicles||[]).map(v=>v.spuCode||v.name))
 const nq=norm(q||'')
 const avail=ensureCommodityCatalog().filter(x=>!imported.has(x.spuCode)&&!imported.has(x.name)&&(!nq||norm(x.name+x.spuCode+x.bodyType+x.gen+x.powertrain).includes(nq)))
 sel.innerHTML=avail.length?avail.map(x=>`<option value="${esc(x.spuCode)}">${esc(x.name)} · ${esc(x.bodyType)} · 中台${esc(x.catalogStatus)}（${(x.trims||[]).length} 版型）</option>`).join(''):'<option value="">无匹配未引入车型</option>'
 const first=avail[0]?.spuCode||''
 view._wizSpu=first
 updateCommodityPreviewDom(first)
}

function openVehicleWizardModal(){
 ensureVehicles()
 const importedSpus=new Set((db.vehicles||[]).map(v=>v.spuCode))
 const importedNames=new Set((db.vehicles||[]).map(v=>v.name))
 const unimported=ensureCommodityCatalog().filter(x=>!importedSpus.has(x.spuCode)&&!importedNames.has(x.name))
 const curSpu=unimported.find(x=>x.spuCode===view._wizSpu)||unimported[0]||null
 view._wizSpu=curSpu?.spuCode||''
 const activeOldOpts=(db.vehicles||[]).filter(v=>v.status==='在售主力'||v.status==='历史保有').map(v=>`<option value="${esc(v.name)}">${esc(v.name)}（${esc(v.status)}）</option>`).join('')
 openModal('从商品中台引入车型',unimported.length?`
  <form data-f="saveNewVehicle" id="vehWizardForm" class="veh-wiz-form">
   <div class="subcard" style="background:#f0f7ff;border-color:#bfdbfe;margin-bottom:12px;padding:9px 12px">
    <b style="font-size:12.5px;color:#1d4ed8">① 从商品中台主数据池下拉选择（防手输重名，基础参数自动同步）</b>
   </div>
   <div class="field" style="margin-top:0">
    <span>搜索并选择未引入车型 *</span>
    <input type="text" data-k="commoditySearch" placeholder="按车型名 / SPU 编码 / 动力关键词过滤…" style="margin-bottom:6px;padding:7px 10px;font-size:12.5px">
    <select id="commoditySpuSelect" name="spuCode" data-k="commodityPick" style="width:100%">
     ${unimported.map(x=>`<option value="${esc(x.spuCode)}" ${curSpu?.spuCode===x.spuCode?'selected':''}>${esc(x.name)} · ${esc(x.bodyType)} · 中台${esc(x.catalogStatus)}（${(x.trims||[]).length} 版型）</option>`).join('')}
    </select>
   </div>
   <div id="commodityPreviewBox" style="margin:10px 0">${commodityPreviewHtml(curSpu)}</div>
   <div class="twocol">
    ${field('② 知识库初始上线状态 *',`<select name="status"><option value="预热草稿" selected>未上线（筹备中 · 仅运营可见）</option><option value="在售主力">已上线（一线立即可见）</option></select>`)}
    ${field('换代联动（选填）',`<select name="replaceOld"><option value="">全新车系（不替代老款）</option>${activeOldOpts}</select>`)}
   </div>
   ${field('预售价区间（可选，版型定价前占位）',input('priceEstimate',curSpu?.priceRange||'','例：21.59万 - 29.99万（版型录入价格后将自动汇总）'))}
   <div class="modal-group" style="margin-top:10px">
    ${field('③ 可选：从同系老款一键继承运营层（仅继承话术/红线/维保，不覆盖中台参数）',`<select name="inheritFrom"><option value="">暂不继承，稍后手动补充</option>${activeOldOpts}</select>`)}
    <div class="row wrap" style="gap:12px;margin-top:6px;font-size:12.5px">
     <label class="row" style="gap:5px;cursor:pointer"><input type="checkbox" name="incSales" value="1" checked style="width:auto">卖点与攻防话术</label>
     <label class="row" style="gap:5px;cursor:pointer"><input type="checkbox" name="incRedline" value="1" checked style="width:auto">合规红线</label>
     <label class="row" style="gap:5px;cursor:pointer"><input type="checkbox" name="incService" value="1" checked style="width:auto">维保与备件要点</label>
    </div>
   </div>
   <div class="modal-foot">
    <button type="button" class="outline" data-a="close">取消</button>
    <button class="primary" type="submit">引入并进入档案</button>
   </div>
  </form>
 `:`<div class="empty" style="padding:26px 10px"><b>商品中台全部车型均已引入知识库</b><span>如需刷新已有车型参数，请进入对应车型档案点击「同步中台最新参数」。</span>${btn('close','知道了','','primary')}</div>`)
 setTimeout(()=>{
  const m=document.querySelector('.modal')
  if(m)m.style.width='min(600px,94vw)'
 },0)
}

function saveNewVehicle(f){
 ensureVehicles()
 const spu=commodityBySpu(f.spuCode)
 if(!spu)return toast('请先从商品中台下拉选择一款未引入的车型')
 const name=spu.name
 if(db.vehicles.some(v=>v.name===name||v.spuCode===spu.spuCode))return toast(`车型「${name}」已引入，请直接进入其档案维护`)
 const ptVal=spu.powertrain||'bev'
 const tplObj=(typeof templateOfPowertrain==='function'?templateOfPowertrain(ptVal):{id:'tpl-'+ptVal,version:1})
 const status=f.status||'预热草稿'
 const batch=today().slice(0,7).replace('-',' 年 ')+' 月'

 const priceEst=(f.priceEstimate||'').trim()
 const newVeh={
  name,spuCode:spu.spuCode,catalogStatus:spu.catalogStatus||'预售',priceRange:spu.priceRange||priceEst||'',priceEstimate:priceEst,priceManual:false,
  syncedAt:spu.syncedAt||today()+' '+new Date().toTimeString().slice(0,5),fromCommodityCenter:true,
  status,powertrain:ptVal,templateId:tplObj.id,templateVersion:tplObj.version||1,
  bodyType:spu.bodyType||'纯电 SUV',gen:spu.gen||'2027 款（第一代）',batch,docId:0,draftDocId:0,
  replaceOld:f.replaceOld||'',
  tagline:'',targetUsers:'',
  trims:structuredClone(spu.trims||[]),
  power:{arch:'',charging:'',winterTip:''},
  smart:{adas:'',cabin:'',ota:''},
  sales:{highlights:'',optionNotes:'',policyHint:'待核对当期有效金融与选装权益',redline:'',objections:[]},
  testdrive:{redline:'',routeTips:'',demoFocus:''},
  delivery:{accessories:'',keyAndApp:'',chargerSpec:'',inspectDiff:''},
  service:{otaScope:'',firstMaint:'',warranty:'',partsNote:''},
  customSpecRows:[],optionRules:[],extraRedlines:[],extraTalkTracks:[],extraServiceGuides:[],
  reviewFlags:{},locks:{}
 }
 // 可选：从同系老款继承运营层（绝不覆盖中台参数）
 const inhSrc=f.inheritFrom?vehRecordByName(f.inheritFrom):null
 if(inhSrc){
  if(f.incSales){
   newVeh.sales.highlights=inhSrc.sales?.highlights||''
   newVeh.sales.optionNotes=inhSrc.sales?.optionNotes||''
   newVeh.sales.objections=structuredClone(inhSrc.sales?.objections||[])
   newVeh.reviewFlags['sales']='inherit'
  }
  if(f.incRedline){
   newVeh.sales.redline=inhSrc.sales?.redline||''
   newVeh.testdrive.redline=inhSrc.testdrive?.redline||''
   newVeh.reviewFlags['redlines']='inherit'
  }
  if(f.incService){
   newVeh.service=structuredClone(inhSrc.service||{})
   newVeh.reviewFlags['service']='inherit'
  }
 }
 ensureVehVersionMeta(newVeh)
 ensureVehDraft(newVeh)
 db.vehicles.unshift(newVeh)
 syncVehicleRegistries()
 if(typeof emitChangeEvent==='function'){
  emitChangeEvent({action:'vehicle.created',objectType:'vehicle',objectId:name,level:'major',summary:`从商品中台引入车型：${name}（${spu.spuCode} / ${ptVal.toUpperCase()}）`,payload:{title:name,spuCode:spu.spuCode,powertrain:ptVal,status}})
 }
 view.vehEditMode=true
 view.vehMasterUnlocked=false
 view.vehTab='spec'
 delete view.vehColdDismissed
 save()
 closeModal()
 nav('vehAdmin',{modelId:name,modelDocType:'全部',vehEditMode:true,vehTab:'spec'})
 toast(`已从商品中台引入「${name}」（${spu.spuCode}）${inhSrc?'并继承「'+inhSrc.name+'」运营层':''}`)
}

function openVehOfflineModal(modelName){
 ensureVehicles()
 const v=vehRecordByName(modelName)
 if(!v)return
 const impact=typeof computeImpact==='function'?computeImpact({objectType:'vehicle',objectId:modelName}):{docs:[],kps:[]}
 openModal(`下线隐藏车型 · ${modelName}`,`
  <form data-f="saveVehOffline">
   <input type="hidden" name="carName" value="${esc(modelName)}">
   <div class="warn" style="margin:0 0 12px">
    <b>⚠️ 下线影响确认</b>
    <p style="margin:4px 0 0">下线后「<b>${esc(modelName)}</b>」将立即退出一线车型库、多车对比下拉与 AI 推荐；历史关联文档（<b>${impact.docs.length}</b> 篇）与知识点（<b>${impact.kps.length}</b> 个）完整保留可追溯，运营随时可在「已下线车型」中重新上线。</p>
   </div>
   ${field('下线原因 *',area('reason','','例如：车型已停产停售且不再对外接待 / 中台误引入测试 SPU / 口径重大调整暂隐',3))}
   <div class="modal-foot">
    <button type="button" class="outline" data-a="close">取消</button>
    <button type="submit" class="danger">确认下线隐藏</button>
   </div>
  </form>
 `)
}

function confirmVehOffline(f){
 ensureVehicles()
 const v=vehRecordByName(f.carName)
 if(!v)return
 const reason=(f.reason||'').trim()
 if(!reason)return toast('请填写下线原因')
 const prev=v.status
 v.status='已下线'
 v.offlineReason=reason
 v.offlineAt=today()
 v.offlineBy=roles[whoAmI()][0]
 if(Array.isArray(view.cmpBar))view.cmpBar=view.cmpBar.filter(it=>it.model!==v.name)
 if(focusCar()?.[0]===v.name){db.focus=-1;ctx.m='全部车型'}
 syncVehicleRegistries()
 if(typeof emitChangeEvent==='function'){
  emitChangeEvent({action:'vehicle.status.changed',objectType:'vehicle',objectId:v.name,level:'major',summary:`「${v.name}」已下线隐藏（原因：${reason}）`,payload:{fromStatus:prev,toStatus:'已下线',reason}})
 }
 save();closeModal();render(true)
 toast(`「${v.name}」已下线隐藏，一线端已立即不可见`)
}

function computeCommoditySyncChanges(veh){
 const spu=commodityBySpu(veh?.spuCode)||commodityByName(veh?.name)
 if(!spu)return {spu:null,diffs:[],nextTrims:veh?.trims||[]}
 const diffs=[]
 const nextTrims=structuredClone(veh.trims||[])
 // 1. 检查中台标准版型是否比当前更新
 ;(spu.trims||[]).forEach(st=>{
  const cur=nextTrims.find(t=>(t.trim||t.name)===(st.trim||st.name))
  if(!cur){
   nextTrims.push(structuredClone(st))
   diffs.push({scope:`版型 · ${st.trim}`,field:'新增中台版型',oldVal:'（无）',newVal:`${st.trim}（${st.cltc||st.price||'已同步'}）`})
  }else{
   ['price','trimStatus','cltc','combCltc','fuelCons','drive','battery','voltage','fast_charge_10_80','cold_range_retention','chassis','adas','seatVent','optImpact'].forEach(k=>{
    if(st[k]&&cur[k]&&st[k]!==cur[k]){
     diffs.push({scope:`版型 · ${cur.trim}`,field:VEH_SPEC_LABELS[k]||k,oldVal:cur[k],newVal:st[k]})
     cur[k]=st[k]
    }
   })
  }
 })
 // 2. 若当前已完全一致且存在演示增量，则模拟拉取一条中台最新变更用于演示
 if(!diffs.length&&spu.demoDelta&&nextTrims.length){
  const targetTrim=nextTrims.find(t=>(t.trim||t.name)===spu.demoDelta.trim)||nextTrims[0]
  const fk=spu.demoDelta.field
  if(targetTrim&&targetTrim[fk]!==spu.demoDelta.newVal){
   diffs.push({scope:`版型 · ${targetTrim.trim}`,field:VEH_SPEC_LABELS[fk]||fk,oldVal:targetTrim[fk]||'—',newVal:spu.demoDelta.newVal})
   targetTrim[fk]=spu.demoDelta.newVal
  }
 }
 // 3. 若连 demoDelta 也已同步，则补充指导价/批次同步演示项
 if(!diffs.length&&nextTrims.length){
  const t0=nextTrims[0]
  const stamp='中台最新校准（'+today()+'）'
  if(t0.cond!==stamp){
   diffs.push({scope:`版型 · ${t0.trim}`,field:'配置表批次校核',oldVal:t0.cond||'—',newVal:stamp})
   t0.cond=stamp
  }
 }
 return {spu,diffs,nextTrims}
}

function openVehCommoditySyncModal(modelName){
 ensureVehicles()
 const veh=vehRecordByName(modelName)
 if(!veh)return
 const {spu,diffs}=computeCommoditySyncChanges(veh)
 if(!spu)return toast('该车型未绑定商品中台 SPU，无法拉取同步')
 openModal(`同步商品中台最新参数 · ${veh.name}`,`
  <form data-f="confirmVehCommoditySync">
   <input type="hidden" name="carName" value="${esc(veh.name)}">
   <div class="subcard" style="background:#f0fdf4;border-color:#bbf7d0;margin-bottom:12px">
    <b style="color:#166534;font-size:13px">🛡️ 仅更新商品中台主数据层，运营层零覆盖</b>
    <p style="margin:4px 0 0;font-size:12.5px">确认同步后将更新下表中的中台参数并高亮标示变更，同时自动在任务中心生成「核对话术与关联文档」待办；人工维护的卖点话术、合规红线与维保规范绝不被覆盖。</p>
   </div>
   ${diffs.length?renderVehDiffTableHtml(diffs):'<div class="summary">当前基础参数已与商品中台最新版本完全一致。</div>'}
   <div class="modal-foot">
    <button type="button" class="outline" data-a="close">取消</button>
    ${diffs.length?'<button type="submit" class="primary">确认增量同步并生成核对待办</button>':''}
   </div>
  </form>
 `,true)
}

function applyVehCommoditySync(f){
 ensureVehicles()
 const veh=vehRecordByName(f.carName)
 if(!veh)return
 ensureVehicleLayerFields(veh)
 const {spu,diffs,nextTrims}=computeCommoditySyncChanges(veh)
 if(!spu||!diffs.length){closeModal();return toast('已是最新中台参数')}
 // L1 中台同步保护：若字段已被人工覆写，不静默覆盖，写入 pendingMasterVal 轻量冲突提示；L2/L3 自定义字段绝不触碰
 const keptOverrides=[]
 if(spu.priceRange&&veh.fieldOverrides?.priceRange){
  if(spu.priceRange!==veh.fieldOverrides.priceRange.value){
   veh.fieldOverrides.priceRange.pendingMasterVal=spu.priceRange
   veh.fieldOverrides.priceRange.pendingAt=today()
   keptOverrides.push('价格区间')
  }
 }
 if(spu.gen&&veh.fieldOverrides?.gen&&spu.gen!==veh.fieldOverrides.gen.value){
  veh.fieldOverrides.gen.pendingMasterVal=spu.gen
  veh.fieldOverrides.gen.pendingAt=today()
  keptOverrides.push('代际与年款')
 }
 veh.trims=nextTrims
 if(veh.draft)veh.draft.trims=structuredClone(nextTrims)
 veh.catalogStatus=spu.catalogStatus||veh.catalogStatus
 veh.syncedAt=today()+' '+new Date().toTimeString().slice(0,5)
 veh.lastSyncDiffs=structuredClone(diffs)
 syncVehicleRegistries()
 if(typeof emitChangeEvent==='function'){
  emitChangeEvent({action:'vehicle.field.changed',objectType:'vehicle',objectId:veh.name,level:'major',summary:`商品中台同步「${veh.name}」${diffs.length} 项参数变更（${diffs[0].field}：${diffs[0].oldVal} → ${diffs[0].newVal}），请核对话术与关联文档`,payload:{title:veh.name,diffs}})
 }
 save();closeModal();render(true)
 const ovNote=keptOverrides.length?`；已保留 ${keptOverrides.length} 项人工覆写（标记中台有更新）`:''
 toast(`已增量同步「${veh.name}」${diffs.length} 项中台参数${ovNote}${typeof formatImpactToast==='function'?formatImpactToast(veh.name,''):''}`)
}

// ---------- 车型主档编辑（维护态顶部「编辑车型主档」） ----------
function openVehBaseModal(modelName){
 const {target:v,isDraft}=vehWorkObj(modelName)
 if(!v)return
 const curPt=typeof powertrainMeta==='function'?powertrainMeta(v.powertrain).id:(v.powertrain||'bev')
 openModal(`编辑车型主档 · ${modelName}${isDraft?'（草稿）':''}`,`<form data-f="saveVehicleBase">
  <input type="hidden" name="origName" value="${esc(modelName)}">
  <div class="subcard" style="background:#f8fafc;margin-bottom:10px;padding:8px 12px">
   <div class="between wrap" style="gap:6px"><small class="muted">商品中台 SPU：<b>${esc(v.spuCode||'—')}</b> · 中台状态：<b>${esc(vehCatalogStatus(v))}</b></small><small class="muted">上次同步：${esc(v.syncedAt||'—')}</small></div>
  </div>
  <div class="twocol">
   ${field('车型名称 *',input('name',v.name,''))}
   ${field('知识库上线状态',select('status',['预热草稿','在售主力','历史保有','已下线'],v.status))}
  </div>
  <div class="twocol">
   ${field('代际与年款',input('gen',v.gen,''))}
   ${field('资料批次',input('batch',v.batch,''))}
  </div>
  <div class="twocol">
   ${field('动力类型',select('powertrain',['bev','erev','ice'],curPt))}
   ${field('车身形式',input('bodyType',v.bodyType,''))}
  </div>
  ${field('一句话定位（运营层）',input('tagline',v.tagline,'例：新一代主销纯电轿车，全系 CLTC 续航与智能配置全面升级'))}
  ${field('适用人群（运营层）',input('targetUsers',v.targetUsers,'例：追求长续航、高颜值操控的年轻家庭与通勤用户'))}
  ${(()=>{
   const autoPreview=computeVehiclePriceRange(v,{forceAuto:true})
   const hasNumeric=(v.trims||[]).some(t=>!isTrimOffline(t)&&parseTrimPriceWan(t.price)!=null)
   const isMan=!!v.priceManual
   return `<div class="subcard veh-price-box" style="background:#f8fafc;margin-top:10px;padding:10px 12px">
    <div class="between wrap" style="gap:6px;margin-bottom:6px">
     <b style="font-size:12.5px">车系参考价口径 ${isMan?'<span class="veh-flag-badge is-inh">预估/手动区间</span>':'<span class="veh-flag-badge is-auto">版型自动汇总</span>'}</b>
     ${isMan?`<button type="button" class="link blueText" style="font-size:12px" data-a="vehPriceAuto" data-v="${esc(modelName)}">切换回版型自动汇总</button>`:''}
    </div>
    <small class="muted" style="display:block;margin-bottom:6px">${hasNumeric?`当前在售版型自动汇总：<b>${esc(autoPreview)}</b>`:`暂无已定价在售版型，自动回退：<b>${esc(autoPreview)}</b>`}</small>
    <label class="row" style="gap:6px;font-size:12.5px;margin-bottom:6px;cursor:pointer">
     <input type="checkbox" name="priceManual" value="1" ${isMan?'checked':''} style="width:auto">
     <span>手动覆盖车系参考价 / 填写预售价区间</span>
    </label>
    <div class="twocol">
     ${field('手动覆盖/预售价区间',input('priceRange',v.priceRange||'','例：21.59万 - 29.99万'))}
     ${field('占位预售价（版型未定价时回退）',input('priceEstimate',v.priceEstimate||'','例：约 25 万级'))}
    </div>
   </div>`
  })()}
  <div class="between wrap" style="margin-top:14px;padding-top:12px;border-top:1px solid #eef1f6">
   <div class="row wrap" style="gap:6px">${v.status==='预热草稿'?btn('setVehStatus','转为在售主力','circle-check','outline slim',modelName+'|在售主力')+btn('setVehStatus','转历史保有','archive','outline slim',modelName+'|历史保有'):v.status==='已下线'?btn('setVehStatus','重新上线','rotate-ccw','primary slim',modelName+'|在售主力'):v.status!=='历史保有'?btn('setVehStatus','转历史保有','archive','outline slim',modelName+'|历史保有')+btn('vehOfflineModal','下线隐藏','eye-off','danger slim',modelName):btn('setVehStatus','恢复在售主力','rotate-ccw','outline slim',modelName+'|在售主力')+btn('vehOfflineModal','下线隐藏','eye-off','danger slim',modelName)}</div>
   <div class="row" style="gap:8px"><button type="button" class="outline" data-a="close">取消</button><button class="primary" type="submit">${isDraft?'写入草稿':'保存'}</button></div>
  </div>
  ${isOwner()?`<div class="veh-del-zone" style="margin-top:14px;padding-top:12px;border-top:1px dashed #fecaca">
   <div class="between wrap" style="gap:8px">
    <small class="muted">危险操作：如系测试/重复引入车型，可安全删除并清理关联引用。</small>
    <button type="button" class="outline slim veh-del-btn" data-a="vehBaseToggleDel" data-v="${esc(modelName)}">${ic('trash-2',14)}删除此车型</button>
   </div>
   <div id="vehBaseDelConfirm" hidden style="margin-top:10px">${vehDelConfirmPanelHtml(modelName,{inline:true})}</div>
  </div>`:''}
 </form>`)
}

function computeVehicleDeleteRefs(modelName){
 const key=String(modelName||'').trim()
 const explicitDoc=a=>{
  const cars=Array.isArray(a.cars)&&a.cars.length?a.cars:(a.m?[a.m]:[])
  return cars.includes(key)||a.m===key
 }
 const docs=(db.docs||[]).filter(a=>!a.archived&&!a.recalled&&key&&explicitDoc(a)).length
 const kpList=key?(db.kps||[]).filter(k=>Array.isArray(k.cars)&&k.cars.includes(key)):[]
 const kpIds=new Set(kpList.map(k=>k.id))
 const kps=kpList.length
 const comps=key?allCompetitors().filter(c=>Array.isArray(c.targetVehicles)&&c.targetVehicles.includes(key)).length:0
 const questions=key?(db.diagQuestions||[]).filter(q=>`${q.q||''} ${q.why||''} ${(q.opts||[]).join(' ')}`.includes(key)).length:0
 const projects=key?(db.projects||[]).filter(p=>String(p.name||'').includes(key)||(p.kps||[]).some(kid=>kpIds.has(kid))).length:0
 const total=docs+kps+comps+questions+projects
 return {docs,kps,comps,questions,projects,total}
}

function vehDelConfirmPanelHtml(modelName,opts={}){
 ensureVehicles()
 const veh=db.vehicles.find(v=>v.name===modelName)
 if(!veh)return `<div class="warn"><p style="margin:0">未找到该车型记录。</p></div>`
 if(db.vehicles.length<=1){
  return `<div class="warn" style="margin:0;border-color:#fecaca;background:#fef2f2;color:#991b1b">
   <b>无法删除：至少保留 1 款自家车型</b>
   <p style="margin:4px 0 0;font-size:12.5px">当前仅剩「${esc(modelName)}」1 款自家车型，系统已拦截删除以保证车型库与知识关联可用。</p>
  </div>`
 }
 const refs=computeVehicleDeleteRefs(modelName)
 const fromCatalog=ensureCommodityCatalog().some(x=>(veh.spuCode&&x.spuCode===veh.spuCode)||x.name===veh.name)
 const isOffline=veh.status==='已下线'
 const cancelBtn=opts.inline
  ? `<button type="button" class="outline slim" data-a="vehBaseToggleDel" data-v="${esc(modelName)}">收起</button>`
  : `<button type="button" class="outline slim" data-a="close">取消</button>`
 if(!refs.total){
  return `<div class="veh-del-panel" style="padding:12px;border:1px solid #fecaca;background:#fef2f2;border-radius:10px">
   <b style="color:#991b1b">确认删除无引用车型「${esc(modelName)}」？</b>
   <p style="margin:6px 0 10px;font-size:12.5px;color:#7f1d1d">当前未检测到关联知识、KP、竞品、考题或学习项目。删除后不可恢复；${fromCatalog?'因该车来自商品中台，删除后将自动回到「待引入」列表。':'如需再次使用需重新录入。'}</p>
   <div class="row wrap" style="justify-content:flex-end;gap:8px">
    ${cancelBtn}
    <button type="button" class="danger slim" data-a="confirmVehDelete" data-v="${esc(modelName)}|0">${ic('trash-2',14)}确认删除</button>
   </div>
  </div>`
 }
 return `<div class="veh-del-panel" style="padding:12px;border:1px solid #fecaca;background:#fef2f2;border-radius:10px">
  <b style="color:#991b1b">⚠️ 检测到「${esc(modelName)}」存在业务引用</b>
  <p style="margin:6px 0 8px;font-size:12.5px;color:#7f1d1d">真实引用统计：<b>知识 ${refs.docs} 篇 · KP ${refs.kps} 个 · 竞品 ${refs.comps} 款 · 考题 ${refs.questions} 道${refs.projects?` · 项目 ${refs.projects} 个`:''}</b></p>
  <p style="margin:0 0 10px;font-size:12px;color:#7f1d1d">建议优先选择「下线隐藏」或「设为历史保有」以保留历史数据与培训记录。如确需彻底移除，请确认强制解绑并删除${fromCatalog?'（删除后将回到商品中台「待引入」列表）':''}。</p>
  <div class="row wrap" style="justify-content:space-between;gap:8px">
   <div class="row wrap" style="gap:6px">
    ${!isOffline?btn('vehOfflineModal','下线隐藏（推荐）','eye-off','primary slim',modelName):''}
    ${veh.status!=='历史保有'?btn('setVehStatus','设为历史保有','archive','outline slim',modelName+'|历史保有'):''}
   </div>
   <div class="row wrap" style="gap:6px">
    ${cancelBtn}
    <button type="button" class="danger slim" data-a="confirmVehDelete" data-v="${esc(modelName)}|1">${ic('trash-2',14)}仍要强制解绑并删除</button>
   </div>
  </div>
 </div>`
}

function openVehDelModal(modelName){
 if(!isOwner())return toast('仅总部或内容负责人可删除自家车型')
 ensureVehicles()
 const veh=db.vehicles.find(v=>v.name===modelName)
 if(!veh)return toast('未找到该车型记录')
 openModal(`安全删除车型 · ${modelName}`,vehDelConfirmPanelHtml(modelName,{inline:false}))
}

function deleteVehicle(modelName,opts={}){
 if(!isOwner())return toast('仅总部或内容负责人可删除自家车型')
 ensureVehicles()
 if(db.vehicles.length<=1)return toast('至少保留 1 款自家车型')
 const idx=db.vehicles.findIndex(v=>v.name===modelName)
 if(idx<0)return toast('未找到该车型记录')
 const refs=computeVehicleDeleteRefs(modelName)
 if(refs.total>0&&!opts.force)return toast('该车型存在关联引用，请在确认面板选择「仍要强制解绑并删除」')
 const removed=db.vehicles.splice(idx,1)[0]
 // 清理竞品关联与配对链接
 allCompetitors().forEach(c=>{
  if(Array.isArray(c.targetVehicles)){
   c.targetVehicles=c.targetVehicles.filter(x=>x!==modelName)
  }
  if(c.pairLinks&&typeof c.pairLinks==='object'&&Object.prototype.hasOwnProperty.call(c.pairLinks,modelName)){
   delete c.pairLinks[modelName]
  }
 })
 // 清空其他车型的 replaceOld 引用，并安全清理知识/KP 中关联的 modelName（全车系文档跳过）
 db.vehicles.forEach(v=>{if(v.replaceOld===modelName)v.replaceOld=''})
 ;(db.docs||[]).forEach(a=>{
  const isAll=(a.cars||[]).includes('全车系')||(a.cars||[]).includes('通用')||a.m==='通用'||a.m==='全车系'
  if(isAll)return
  if(Array.isArray(a.cars))a.cars=a.cars.filter(x=>x!==modelName)
  if(a.m===modelName)a.m=a.cars?.[0]||'通用'
 })
 ;(db.kps||[]).forEach(k=>{if(Array.isArray(k.cars))k.cars=k.cars.filter(x=>x!==modelName)})
 // 安全重置聚焦/上下文/对比栏
 if(focusCar()?.[0]===modelName){db.focus=-1;if(typeof ctx!=='undefined')ctx.m='全部车型'}
 if(typeof ctx!=='undefined'&&ctx.m===modelName)ctx.m='全部车型'
 if(view.modelId===modelName)view.modelId=''
 if(Array.isArray(view.cmpBar))view.cmpBar=view.cmpBar.filter(it=>it.model!==modelName)
 syncVehicleRegistries()
 if(typeof emitChangeEvent==='function'){
  emitChangeEvent({action:'vehicle.deleted',objectType:'vehicle',objectId:modelName,level:'major',summary:`删除自家车型：${modelName}（引用解绑：知识 ${refs.docs} · KP ${refs.kps} · 竞品 ${refs.comps} · 考题 ${refs.questions}）`,payload:{name:modelName,spuCode:removed.spuCode||'',refs}})
 }
 save();closeModal();render(true)
 const backToCatalog=ensureCommodityCatalog().some(x=>(removed.spuCode&&x.spuCode===removed.spuCode)||x.name===removed.name)
 toast(`已删除车型「${modelName}」${backToCatalog?'，已回到商品中台「待引入」列表':''}`)
 return true
}

function cascadeVehicleName(oldName,newName){
 if(!oldName||!newName||oldName===newName)return
 // 1. db.docs 中的 m / cars
 ;(db.docs||[]).forEach(a=>{
  if(Array.isArray(a.cars)&&a.cars.includes(oldName)){
   a.cars=[...new Set(a.cars.map(x=>x===oldName?newName:x))]
  }
  if(a.m===oldName)a.m=newName
 })
 // 2. db.kps 中的 cars
 ;(db.kps||[]).forEach(k=>{
  if(Array.isArray(k.cars)&&k.cars.includes(oldName)){
   k.cars=[...new Set(k.cars.map(x=>x===oldName?newName:x))]
  }
 })
 // 3. allCompetitors() 的 targetVehicles 与 pairLinks key
 allCompetitors().forEach(c=>{
  if(Array.isArray(c.targetVehicles)&&c.targetVehicles.includes(oldName)){
   c.targetVehicles=[...new Set(c.targetVehicles.map(x=>x===oldName?newName:x))]
  }
  if(c.pairLinks&&typeof c.pairLinks==='object'&&Object.prototype.hasOwnProperty.call(c.pairLinks,oldName)){
   if(!Object.prototype.hasOwnProperty.call(c.pairLinks,newName)){
    c.pairLinks[newName]=c.pairLinks[oldName]
   }
   delete c.pairLinks[oldName]
  }
 })
 // 4. db.vehicles[].replaceOld
 ;(db.vehicles||[]).forEach(v=>{
  if(v.replaceOld===oldName)v.replaceOld=newName
 })
 // 5. view.cmpBar 中的 model
 if(Array.isArray(view.cmpBar)){
  view.cmpBar.forEach(it=>{if(it&&it.model===oldName)it.model=newName})
 }
 // 6. 当前上下文 ctx.m / view.modelId
 if(typeof ctx!=='undefined'&&ctx.m===oldName)ctx.m=newName
 if(view.modelId===oldName)view.modelId=newName
}

function saveVehicleBase(f){
 const {veh,target:v,isDraft}=vehWorkObj(f.origName)
 if(!v)return
 const nextName=(f.name||'').trim()
 if(!nextName)return toast('请填写车型名称')
 if(nextName!==veh.name&&db.vehicles.some(x=>x.name===nextName))return toast('该车型名称已存在')
 const oldName=veh.name
 v.name=nextName
 v.status=f.status||v.status
 v.gen=(f.gen||'').trim()||v.gen
 v.batch=(f.batch||'').trim()||v.batch
 v.powertrain=f.powertrain||v.powertrain
 v.bodyType=(f.bodyType||'').trim()||v.bodyType
 v.tagline=(f.tagline||'').trim()
 v.targetUsers=(f.targetUsers||'').trim()
 v.priceEstimate=(f.priceEstimate??v.priceEstimate??'').trim()
 v.priceManual=!!f.priceManual
 if(v.priceManual){
  v.priceRange=(f.priceRange||'').trim()||v.priceEstimate||v.priceRange||''
 }else{
  syncVehiclePriceRange(v)
 }
 if(!isDraft){
  if(nextName&&nextName!==oldName){
   cascadeVehicleName(oldName,nextName)
  }
  syncVehicleRegistries()
  if(view.modelId===oldName)view.modelId=nextName
 }
 save();closeModal();render(true)
 toast(isDraft?`已更新「${oldName}」主档草稿（需审核后生效）`:`已保存「${v.name}」主档信息`)
}

function setVehicleStatus(modelName,nextStatus){
 ensureVehicles()
 const v=db.vehicles.find(x=>x.name===modelName)
 if(!v)return
 const rd=vehicleReadiness(v)
 const impact=typeof computeImpact==='function'?computeImpact({objectType:'vehicle',objectId:modelName}):{docs:[],kps:[]}
 const warnHtml=nextStatus==='在售主力'&&rd.missing.length
  ? `<div class="warn" style="margin:10px 0"><b>⚠️ 档案完备度 ${rd.done}/${rd.total}，尚有 ${rd.missing.length} 项待补齐：</b><p style="margin:4px 0 0">${rd.missing.map(x=>esc(x.label)).join('、')}。</p></div>`
  : nextStatus==='历史保有'
  ? `<div class="warn" style="margin:10px 0"><b>📦 转历史保有影响评估：</b><p style="margin:4px 0 0">关联有效知识 <b>${impact.docs.length}</b> 篇、KP <b>${impact.kps.length}</b> 个。</p></div>`
  : `<div class="summary" style="margin:10px 0">档案完备度 <b>${rd.done}/${rd.total}</b>。</div>`
 openModal(`状态流转预检 · ${modelName}`,`
  <p style="margin:0 0 8px">即将把「<b>${esc(modelName)}</b>」状态从 <b>${esc(v.status)}</b> 切换为 <b>${esc(nextStatus)}</b>。</p>
  ${warnHtml}
  <div class="modal-foot">
   <button type="button" class="outline" data-a="close">取消</button>
   ${btn('confirmVehStatus','确认切换','check','primary',modelName+'|'+nextStatus)}
  </div>
 `)
}

function confirmVehicleStatus(modelName,nextStatus){
 ensureVehicles()
 const v=db.vehicles.find(x=>x.name===modelName)
 if(!v)return
 const prev=v.status
 v.status=nextStatus
 let extraMsg=''
 if(prev==='预热草稿'&&nextStatus==='在售主力'&&v.replaceOld){
  const oldV=db.vehicles.find(x=>x.name===v.replaceOld)
  if(oldV&&oldV.status!=='历史保有'){
   oldV.status='历史保有'
   extraMsg+=`，老款「${oldV.name}」已自动转入历史保有`
  }
 }
 syncVehicleRegistries()
 if(typeof emitChangeEvent==='function'){
  emitChangeEvent({action:'vehicle.status.changed',objectType:'vehicle',objectId:v.name,level:'major',summary:`「${v.name}」状态变更：${prev} → ${nextStatus}`,payload:{fromStatus:prev,toStatus:nextStatus}})
 }
 save();closeModal();render(true)
 toast(`「${v.name}」已切换为「${nextStatus}」${extraMsg}`)
}

// ============================================================
// 冷启动引导：A. 上传/解析配置表候选确认 / B. 从老款按模块继承
// ============================================================
const VEH_FIELD_CANDIDATE_RULES=[
 {path:'tagline',label:'一句话定位',keys:['一句话定位','定位','tagline','核心定位']},
 {path:'targetUsers',label:'适用人群',keys:['适用人群','目标人群','客群','targetUsers']},
 {path:'power.arch',label:'动力架构与总成',keys:['动力架构','动力总成','发动机','电压平台','三电架构','power.arch']},
 {path:'power.charging',label:'补能/油耗与油箱',keys:['补能','充电','油耗口径','油箱','power.charging']},
 {path:'smart.cabin',label:'智能座舱与互联',keys:['智能座舱','座舱','车机','smart.cabin']},
 {path:'smart.adas',label:'辅助驾驶与边界',keys:['智驾','辅助驾驶','adas','smart.adas']},
 {path:'sales.highlights',label:'核心卖点摘要',keys:['核心卖点','卖点','highlights','sales.highlights']},
 {path:'sales.redline',label:'合规红线',keys:['合规红线','红线','禁用口径','redline','sales.redline']},
 {path:'testdrive.redline',label:'试驾红线',keys:['试驾红线','试驾安全','testdrive.redline']},
 {path:'service.firstMaint',label:'首保与维保口径',keys:['首保','保养周期','维保口径','service.firstMaint']},
 {path:'service.partsNote',label:'备件与耗材说明',keys:['备件','耗材','料号','service.partsNote']}
]

function setVehNestedField(veh,path,val){
 if(!veh||!path)return
 const parts=path.split('.')
 if(parts.length===1){veh[parts[0]]=val}
 else{veh[parts[0]]=veh[parts[0]]||{};veh[parts[0]][parts[1]]=val}
 veh.fieldValues||={}
 veh.fieldValues[path]=val
}

function buildVehSampleConfigText(veh){
 const cols=typeof trimColumnsOf==='function'?trimColumnsOf(veh):DEFAULT_VEHICLE_TEMPLATES[0].trimColumns
 const pt=typeof powertrainMeta==='function'?powertrainMeta(veh?.powertrain).id:'bev'
 const hdr=cols.map(c=>c.label).join('\t')
 let rows=[]
 if(pt==='ice'){
  rows=[
   cols.map((c,i)=>c.key==='name'?'2.0T 舒享版':c.key==='drive'?'前置前驱':c.key==='displacement'?'2.0T':c.key==='wltcFuel'?'7.1 L/100km':c.key==='tankVolume'?'65L':(c.ph||'标配')).join('\t'),
   cols.map((c,i)=>c.key==='name'?'2.0T 旗舰四驱版':c.key==='drive'?'适时四驱':c.key==='displacement'?'2.0T':c.key==='wltcFuel'?'7.6 L/100km':c.key==='tankVolume'?'65L':(c.ph||'高配')).join('\t')
  ]
  return [
   `#一句话定位: 2.0T 黄金动力家用旗舰 SUV，兼顾长途补能便利与稳健操控`,
   `#适用人群: 高频跨城长途、无固定家充桩及偏好成熟燃油机械素质的家庭用户`,
   `#动力架构: 2.0T 高功率直喷发动机 + 爱信 8AT 手自一体变速箱`,
   `#补能与油箱: 65L 大容量油箱，推荐加注 95# 无铅汽油，WLTC 综合油耗 7.1–7.6 L/100km`,
   `#合规红线: 严禁承诺市区拥堵实测油耗等同 WLTC 综合油耗；必须告知 95# 燃油标号与首保周期`,
   `#核心卖点: 2.0T+8AT 成熟黄金动力组合，5 分钟加油满续航无补能焦虑`,
   `#首保周期: 5,000 km 或 6 个月首保（先到为准），常规机油机滤每 10,000 km 更换`,
   hdr,
   ...rows
  ].join('\n')
 }
 if(pt==='erev'){
  rows=[
   cols.map(c=>c.key==='name'?'Pro 增程版':c.key==='price'?'34.99 万':c.key==='trimStatus'?'在售':c.key==='drive'?'双电机四驱':c.key==='cltc'||c.key==='ev_range_cltc'?'320 km':c.key==='combCltc'?'1,420 km':c.key==='fuelCons'||c.key==='fuelConsumption'?'5.9 L/100km':(c.ph||'20 英寸低风阻轮毂')).join('\t'),
   cols.map(c=>c.key==='name'?'Max 增程旗舰':c.key==='price'?'40.99 万':c.key==='trimStatus'?'在售':c.key==='drive'?'双电机高功率四驱':c.key==='cltc'||c.key==='ev_range_cltc'?'360 km':c.key==='combCltc'?'1,480 km':c.key==='fuelCons'||c.key==='fuelConsumption'?'5.9 L/100km':(c.ph||'20 英寸低风阻轮毂')).join('\t')
  ]
  return [
   `#一句话定位: 城市纯电通勤 + 长途满油满电无焦虑的旗舰增程车型`,
   `#适用人群: 多孩家庭、跨省自驾与北方低温地区用户`,
   `#合规红线: 严禁将综合续航当成纯电续航口播，必须分列 CLTC 纯电与综合续航`,
   hdr,
   ...rows
  ].join('\n')
 }
 rows=[
  cols.map(c=>c.key==='name'?'标准版':c.key==='price'?'21.59 万':c.key==='trimStatus'?'在售':c.key==='drive'?'单电机后驱':c.key==='cltcRange'||c.key==='cltc'?'720 km':c.key==='batterySpec'||c.key==='battery'?'96.3 kWh · 800V':c.key==='voltage'?'800V 碳化硅高压平台':c.key==='fast_charge_10_80'?'15 分钟':c.key==='cold_range_retention'?'71%':c.key==='adas'?'高阶智驾硬件（支持小米 HAD 领航）':c.key==='chassis'?'均衡运动底盘调校':c.key==='seatVent'?'前排标配':(c.ph||'19 英寸长续航胎')).join('\t'),
  cols.map(c=>c.key==='name'?'Max 四驱版':c.key==='price'?'29.99 万':c.key==='trimStatus'?'在售':c.key==='drive'?'双电机四驱':c.key==='cltcRange'||c.key==='cltc'?'810 km':c.key==='batterySpec'||c.key==='battery'?'101 kWh · 800V 超充':c.key==='voltage'?'800V 碳化硅高压平台':c.key==='fast_charge_10_80'?'15 分钟':c.key==='cold_range_retention'?'71%':c.key==='adas'?'高阶智驾硬件（支持小米 HAD 领航）':c.key==='chassis'?'空气弹簧 + CDC 阻尼':c.key==='seatVent'?'前排标配':(c.ph||'20 英寸低风阻轮毂')).join('\t')
 ]
 return [
  `#一句话定位: 800V 高压平台长续航纯电标杆车型`,
  `#适用人群: 注重续航效率、智能座舱与超充体验的家庭与通勤用户`,
  `#合规红线: 讲解 CLTC 续航必须同步说明轮毂/轮胎前提，严禁承诺冬季实跑达成率`,
  hdr,
  ...rows
 ].join('\n')
}

function parseVehicleConfigSheet(rawText,fileName,veh){
 const cols=typeof trimColumnsOf==='function'?trimColumnsOf(veh):DEFAULT_VEHICLE_TEMPLATES[0].trimColumns
 const lines=String(rawText||'').split(/\r?\n/).map(l=>l.trim()).filter(Boolean)
 const fieldCandidates=[]
 const tableLines=[]
 lines.forEach(line=>{
  const cleaned=line.replace(/^#\s*/,'')
  const kvMatch=/^#/.test(line)&&cleaned.match(/^([^:：\t|]+)[:：]\s*(.+)$/)
  if(kvMatch){
   const rawKey=kvMatch[1].trim(),val=kvMatch[2].trim()
   const hit=VEH_FIELD_CANDIDATE_RULES.find(r=>r.keys.some(k=>rawKey.toLowerCase().includes(k.toLowerCase())||k.toLowerCase().includes(rawKey.toLowerCase())))
   if(hit&&val){
    fieldCandidates.push({path:hit.path,label:hit.label,sourceKey:rawKey,value:val,confidence:rawKey===hit.label?'高 (96%)':'中 (85%)'})
    return
   }
  }
  tableLines.push(line)
 })
 let headerCells=null
 let dataLines=tableLines
 const splitRow=l=>{
  const sep=l.includes('\t')?'\t':l.includes('|')?'|':','
  return l.split(sep).map(s=>s.trim())
 }
 const columnMap=[]
 if(tableLines.length){
  const first=splitRow(tableLines[0])
  const looksLikeHeader=first.some(cell=>/版型|车型|trim|name|续航|油耗|排量|驱动|电池|油箱|变速箱|备注|选装/i.test(cell)||cols.some(c=>c.label===cell||c.key===cell))
  if(looksLikeHeader){
   headerCells=first
   dataLines=tableLines.slice(1)
  }
 }
 if(headerCells){
  headerCells.forEach((h,idx)=>{
   const hl=h.toLowerCase()
   let matched=cols.find(c=>c.label.toLowerCase()===hl||c.key.toLowerCase()===hl)
   let conf='精确 (100%)'
   if(!matched){
    matched=cols.find(c=>
     (c.key==='name'&&/版型|名称|trim|name/i.test(h))||
     ((c.key==='price')&&/指导价|售价|价格|price/i.test(h))||
     (c.key==='trimStatus'&&/状态|status/i.test(h))||
     (c.key==='drive'&&/驱动|drive/i.test(h))||
     ((c.key==='cltcRange'||c.key==='cltc')&&/cltc|续航/i.test(h))||
     ((c.key==='pureElecCltc'||c.key==='ev_range_cltc')&&/纯电|cltc/i.test(h))||
     (c.key==='combCltc'&&/综合/i.test(h))||
     (c.key==='displacement'&&/排量|发动机|动力/i.test(h))||
     ((c.key==='wltcFuel'||c.key==='fuelConsumption'||c.key==='fuelCons')&&/油耗|wltc|fuel/i.test(h))||
     (c.key==='tankVolume'&&/油箱|油号|标号/i.test(h))||
     ((c.key==='batterySpec'||c.key==='battery')&&/电池|补能|快充|高压/i.test(h))||
     (c.key==='voltage'&&/高压|电压|电压平台|平台架构/i.test(h))||
     (c.key==='fast_charge_10_80'&&/快充|充电|10%-80%/i.test(h))||
     (c.key==='cold_range_retention'&&/低温|保持率/i.test(h))||
     (c.key==='seatVent'&&/座椅|通风|按摩/i.test(h))||
     (c.key==='adas'&&/智驾|辅助驾驶/i.test(h))||
     (c.key==='chassis'&&/底盘|悬架/i.test(h))||
     (c.key==='note'&&/备注|轮毂|选装|前提|条件/i.test(h))||
     c.label.includes(h)||h.includes(c.label)
    )
    conf=matched?'语义匹配 (88%)':'按列序映射 (75%)'
   }
   if(!matched&&cols[idx])matched=cols[idx]
   if(matched)columnMap.push({srcIndex:idx,srcHeader:h,targetKey:matched.key,targetLabel:matched.label,confidence:conf})
  })
 }else{
  cols.forEach((c,idx)=>columnMap.push({srcIndex:idx,srcHeader:`第 ${idx+1} 列`,targetKey:c.key,targetLabel:c.label,confidence:'按模板列序 (80%)'}))
 }
 const trims=[]
 dataLines.forEach(l=>{
  const cells=splitRow(l)
  if(!cells.some(Boolean))return
  const t={}
  columnMap.forEach(m=>{
   const val=cells[m.srcIndex]??''
   if(val)setTrimColVal(t,m.targetKey,val)
  })
  if(!t.trim)t.trim=cells[0]||''
  if(!t.trim)return
  trims.push(t)
 })
 const paramCols=cols.filter(c=>c.key!=='name'&&c.key!=='trim')
 const params=paramCols.map(c=>[c.label,...trims.map(t=>getTrimColVal(t,c.key)||'—')])
 return {sourceFile:fileName||'配置表导入.csv',columnMap,trims,params,fieldCandidates,highlights:[],rules:[]}
}

function openVehAiUploadModal(modelName){
 const {target:veh}=vehWorkObj(modelName)
 const cols=typeof trimColumnsOf==='function'?trimColumnsOf(veh):DEFAULT_VEHICLE_TEMPLATES[0].trimColumns
 const colGuide=cols.map(c=>c.label).join(' | ')
 openModal(`✨ 配置表导入与候选确认 · ${modelName}`,`
  <div class="veh-dropzone" style="padding:18px 16px;margin-bottom:12px">
   <div style="color:#f35d13;margin-bottom:4px">${ic('upload-cloud',28)}</div>
   <b style="font-size:14.5px">上传配置表文件（.csv / .tsv / .txt）或粘贴配置表内容</b>
   <small class="muted">当前车型模板列：<code>${esc(colGuide)}</code>（支持 <code>#字段名: 值</code> 自动识别定位/红线/维保候选）</small>
   <div class="row wrap" style="gap:8px;margin-top:10px;justify-content:center">
    <label class="outline slim" style="display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:8px;cursor:pointer">${ic('file-up',14)}选择本地 CSV/TSV 文件<input type="file" id="vehCfgFile" data-k="vehCfgFile" data-car="${esc(modelName)}" accept=".csv,.tsv,.txt" hidden></label>
    <button type="button" class="light slim" data-a="vehCfgLoadSample" data-v="${esc(modelName)}">填入当前模板示例配置表</button>
    <button type="button" class="link blueText" data-a="vehAiRunDemo" data-v="${esc(modelName)}" style="font-size:12.5px">演示：YU7 GT AI 建档体验 →</button>
   </div>
  </div>
  <form data-f="parseVehConfigSheet">
   <input type="hidden" name="carName" value="${esc(modelName)}">
   <input type="hidden" name="fileName" value="${esc(modelName)}配置表.tsv">
   ${field('配置表粘贴区（Tab / | / 逗号分隔，首行自动识别列映射）',area('raw','','点击上方「填入当前模板示例配置表」或直接粘贴 Excel/CSV 配置表…',7))}
   <div class="modal-foot">
    <button type="button" class="outline" data-a="close">取消</button>
    <button type="submit" class="primary">解析配置表并预览候选</button>
   </div>
  </form>
  <div id="vehAiParsing" hidden style="padding:26px 10px;text-align:center">
   <b style="font-size:15px;color:#0f172a">正在解析 YU7 GT 正式配置表.xlsx …</b>
   <p class="muted" style="margin:6px 0 14px">识别版型列、对齐 18 项标准参数、抽取卖点与互斥规则</p>
   <div class="progress" style="max-width:340px;margin:0 auto"><i style="width:72%"></i></div>
  </div>
 `,true)
}

function loadVehCfgSample(modelName){
 const {target:veh}=vehWorkObj(modelName)
 const ta=document.querySelector('form[data-f="parseVehConfigSheet"] textarea[name="raw"]')
 if(ta){
  ta.value=buildVehSampleConfigText(veh)
  toast('已填入匹配当前车型模板的示例配置表')
 }
}

function submitVehConfigSheet(f){
 const {target:veh}=vehWorkObj(f.carName)
 if(!veh)return toast('未找到目标车型')
 const parsed=parseVehicleConfigSheet(f.raw,f.fileName||`${f.carName}配置表.tsv`,veh)
 if(!parsed.trims.length&&!parsed.fieldCandidates.length)return toast('未解析出有效版型行或字段候选，请检查格式')
 closeModal()
 view.vehDrawer={
  mode:'aiExtract',
  carName:f.carName,
  sourceFile:parsed.sourceFile,
  tab:parsed.trims.length?'params':'fields',
  pickTrims:parsed.trims.length>0,
  pickTrimRows:parsed.trims.map(()=>true),
  pickFields:parsed.fieldCandidates.map(()=>true),
  pickHighlights:[],
  pickRules:[],
  columnMap:parsed.columnMap,
  trims:parsed.trims,
  params:parsed.params,
  fieldCandidates:parsed.fieldCandidates,
  highlights:[],
  rules:[]
 }
 render()
}

function runVehAiDemoExtract(modelName){
 const dz=document.querySelector('.veh-dropzone')
 const fm=document.querySelector('form[data-f="parseVehConfigSheet"]')
 const ps=document.querySelector('#vehAiParsing')
 if(dz)dz.hidden=true
 if(fm)fm.hidden=true
 if(ps)ps.hidden=false
 setTimeout(()=>{
  closeModal()
  const mockTrims=[
   {trim:'Pro 性能版',trimStatus:'预售',price:'35.99 万',cltc:'675 km',cond:'21 英寸长续航胎',drive:'双电机高功率四驱',battery:'101 kWh · 800V 超充',voltage:'800V 碳化硅高压平台',chassis:'双腔空悬 + 主动防倾杆',adas:'高阶智驾硬件 + 激光雷达',optImpact:'选装碳纤维尾翼续航约 -25 km'},
   {trim:'GT 旗舰版',trimStatus:'预售',price:'42.99 万',cltc:'635 km',cond:'21 英寸半热熔胎 + 碳陶',drive:'三电机超级四驱',battery:'101 kWh 赛道级电池包 + 5C 超充',voltage:'800V 碳化硅高压平台',chassis:'赛道级制动 + 碳陶盘 + CDC',adas:'高阶智驾硬件 + 激光雷达',optImpact:'高性能胎与碳纤维套件组合对应 CLTC 635 km'}
  ]
  const mockParams=[
   ['CLTC 标称纯电续航','675 km','635 km'],
   ['官方指导价','35.99 万','42.99 万'],
   ['驱动形式','双电机高功率四驱','三电机超级四驱'],
   ['高压架构电压','800V 碳化硅高压平台','800V 碳化硅高压平台'],
   ['电池包容量','101 kWh','101 kWh 赛道级'],
   ['20%-80% 超充时间','约 14 分钟','约 12 分钟（5C）'],
   ['热泵空调系统','双模热泵（标配）','双模热泵（标配）'],
   ['官方家充桩适配','7kW / 11kW','7kW / 11kW'],
   ['悬架系统','双腔空悬 + 主动防倾杆','赛道级空悬 + CDC'],
   ['制动系统','六活塞固定卡钳','碳陶制动盘 + 六活塞'],
   ['轮胎规格','21 英寸长续航胎','21 英寸半热熔胎'],
   ['零百加速（参考）','3.2 s','2.6 s'],
   ['激光雷达','标配','标配'],
   ['高速领航辅助','交付即用','交付即用'],
   ['城市领航辅助','后续 OTA','后续 OTA'],
   ['AR-HUD 抬头显示','标配','标配'],
   ['前备箱容积','141 L','141 L'],
   ['对外放电 V2L','支持 3.5kW','支持 3.5kW'],
   ['质保基准','整车/三电官方三包','赛道损耗不入三包']
  ]
  const mockHighlights=[
   {q:'GT 旗舰版和 Pro 性能版核心差在哪？',a:'GT 旗舰版搭载三电机超级四驱、碳陶制动盘与 5C 超充，主打赛道级驾控；Pro 性能版兼顾 675 km 长续航与日常操控舒适性。',trim:'GT 旗舰版'},
   {q:'选装 21 英寸半热熔胎续航会掉多少？',a:'半热熔胎抓地力更强但滚阻增加，CLTC 标称值会从长续航胎口径下调，报价前必须先核对订单轮胎选项。',trim:'全系'},
   {q:'支持 800V 超充和家充吗？',a:'全系标配 800V 碳化硅高压平台，兼容主流超充桩及官方 7kW/11kW 家充桩（安装前核对物业电力报装）。',trim:'全系'}
  ]
  const mockRules=[
   {option:'21 英寸半热熔胎',impact:'与长续航胎互斥；CLTC 标称续航下降约 40–55 km',mutex:'不可与冬季雪地胎同选'},
   {option:'碳纤维空气动力学套件',impact:'GT 旗舰版可选装，增加高速下压力，续航小幅下降约 25 km',mutex:'须同步核验前唇离地间隙'}
  ]
  view.vehDrawer={
   mode:'aiExtract',
   carName:modelName,
   sourceFile:'YU7 GT 正式配置表.xlsx',
   tab:'params',
   pickTrims:true,
   pickTrimRows:mockTrims.map(()=>true),
   pickFields:[],
   pickHighlights:[true,true,true],
   pickRules:[true,true],
   columnMap:[],
   trims:mockTrims,
   params:mockParams,
   fieldCandidates:[],
   highlights:mockHighlights,
   rules:mockRules
  }
  render()
 },1100)
}

function applyVehAiExtract(){
 const dr=view.vehDrawer
 if(!dr||dr.mode!=='aiExtract')return
 const {veh:liveVeh,target:veh,isDraft}=vehWorkObj(dr.carName)
 if(!veh)return
 let written=0,skipped=0
 veh.reviewFlags||={}
 veh.locks||={}
 veh.fieldSources||={}
 if(dr.pickTrims&&(dr.trims||[]).length){
  if(veh.locks['trims']){skipped++}
  else{
   const chosenTrims=(dr.trims||[]).filter((_,i)=>!Array.isArray(dr.pickTrimRows)||dr.pickTrimRows[i]!==false)
   if(chosenTrims.length){
    veh.trims=structuredClone(chosenTrims)
    view.vehMasterUnlocked=true
    veh.reviewFlags['trims']='ai'
    veh.trims.forEach(t=>{veh.reviewFlags['trim:'+t.trim]='ai'})
    veh.fieldSources['trims']={source:dr.sourceFile,at:today(),kind:'config_sheet'}
    written+=chosenTrims.length*Math.max(1,(dr.params||[]).length)
   }
  }
 }
 ;(dr.fieldCandidates||[]).forEach((fc,i)=>{
  if(Array.isArray(dr.pickFields)&&!dr.pickFields[i])return
  if(veh.locks[fc.path]){skipped++;return}
  setVehNestedField(veh,fc.path,fc.value)
  veh.reviewFlags['field:'+fc.path]='ai'
  veh.fieldSources[fc.path]={source:dr.sourceFile,at:today(),confidence:fc.confidence}
  written++
 })
 ;(dr.highlights||[]).forEach((h,i)=>{
  if(!dr.pickHighlights?.[i])return
  if(veh.locks['talk:'+h.q]){skipped++;return}
  veh.extraTalkTracks||=[]
  if(!veh.extraTalkTracks.some(x=>x.q===h.q)){
   veh.extraTalkTracks.push({id:'tt-ai-'+Date.now().toString(36)+'-'+i,cat:'核心卖点',q:h.q,a:h.a,trim:h.trim||'全系',aiPending:true})
   written++
  }
 })
 if(!veh.sales.highlights&&(dr.highlights||[]).length&&(dr.trims||[]).length){
  veh.sales.highlights=`${dr.trims.map(t=>`${t.trim} ${t.cltc||t.wltcFuel||''}`).join(' / ')} · 全系 800V 碳化硅高压平台`
 }
 ;(dr.rules||[]).forEach((r,i)=>{
  if(!dr.pickRules?.[i])return
  veh.optionRules||=[]
  if(!veh.optionRules.some(x=>x.option===r.option)){
   veh.optionRules.push({id:'or-ai-'+Date.now().toString(36)+'-'+i,option:r.option,impact:r.impact,mutex:r.mutex,aiPending:true})
   written++
  }
 })
 if(!veh.tagline)veh.tagline='AI 建档已生成核心版型与卖点口径，请核对后正式发布'
 // 同步写回实时主档的完备度可见字段（确保草稿与状态预检一致）
 if(isDraft&&liveVeh&&liveVeh.status==='预热草稿'){
  if(dr.pickTrims&&veh.trims?.length)liveVeh.trims=structuredClone(veh.trims)
  ;(dr.fieldCandidates||[]).forEach((fc,i)=>{
   if(Array.isArray(dr.pickFields)&&!dr.pickFields[i])return
   setVehNestedField(liveVeh,fc.path,fc.value)
  })
  if(!liveVeh.tagline&&veh.tagline)liveVeh.tagline=veh.tagline
 }
 syncVehicleRegistries()
 if(!isDraft&&written>0&&typeof emitChangeEvent==='function'){
  emitChangeEvent({action:'vehicle.field.changed',objectType:'vehicle',objectId:veh.name,level:'major',summary:`配置表导入更新「${veh.name}」（来源：${dr.sourceFile}，写入 ${written} 项）`,payload:{title:veh.name,source:dr.sourceFile}})
 }
 delete view.vehDrawer
 save();render(true)
 toast(`已确认写入${isDraft?'维护草稿':'档案'}（共 ${written} 处已标「AI待核」${skipped?`，跳过 ${skipped} 项锁定内容`:''}）`)
}

function openVehInheritModal(modelName){
 ensureVehicles()
 const candidates=(db.vehicles||[]).filter(v=>v.name!==modelName&&v.status!=='预热草稿')
 const opts=candidates.map(v=>`<option value="${esc(v.name)}">${esc(v.name)}（${esc(v.status)} · ${esc(v.gen)}）</option>`).join('')
 openModal(`从老款按模块继承 · ${modelName}`,`<form data-f="applyVehInherit">
  <input type="hidden" name="carName" value="${esc(modelName)}">
  ${field('选择参考老款',`<select name="srcName">${opts}</select>`)}
  <div class="field">
   <span>选择要继承的模块（继承内容将自动打上「继承待核」标签）</span>
   <div class="checkgrid" style="margin-top:8px;flex-direction:column;align-items:stretch">
    <label class="chkchip"><input type="checkbox" name="incRedline" value="1" checked> 合规红线（推荐继承）</label>
    <label class="chkchip"><input type="checkbox" name="incService" value="1" checked> 维保与备件规范</label>
    <label class="chkchip"><input type="checkbox" name="incSales" value="1"> 卖点与话术</label>
    <label class="chkchip"><input type="checkbox" name="incTrims" value="1"> 版型与参数矩阵</label>
   </div>
  </div>
  <div class="modal-foot">
   <button type="button" class="outline" data-a="close">取消</button>
   <button class="primary" type="submit">确认继承</button>
  </div>
 </form>`)
}

function applyVehInherit(f){
 const {target:veh,isDraft}=vehWorkObj(f.carName)
 const src=vehRecordByName(f.srcName)
 if(!veh||!src)return toast('未找到车型记录')
 veh.reviewFlags||={}
 veh.locks||={}
 let added=0,skipped=0
 if(f.incRedline){
  if(veh.locks['redlines']){skipped++}
  else{
   veh.sales.redline=src.sales?.redline||veh.sales.redline
   veh.extraRedlines||=[]
   buildVehicleRedlines(src).slice(1,3).forEach((r,i)=>{
    if(!veh.extraRedlines.some(x=>x.text===r.text)){
     veh.extraRedlines.push({id:'rl-inh-'+Date.now().toString(36)+'-'+i,scene:r.scene,text:r.text,locked:true,inheritPending:true})
    }
   })
   veh.reviewFlags['redlines']='inherit';added++
  }
 }
 if(f.incService){
  veh.service=structuredClone(src.service||{})
  veh.power=structuredClone(src.power||{})
  veh.reviewFlags['service']='inherit';added++
 }
 if(f.incSales){
  veh.sales.highlights=src.sales?.highlights||veh.sales.highlights
  veh.sales.optionNotes=src.sales?.optionNotes||veh.sales.optionNotes
  veh.sales.objections=structuredClone(src.sales?.objections||[])
  veh.reviewFlags['sales']='inherit';added++
 }
 if(f.incTrims){
  if(veh.locks['trims']){skipped++}
  else{
   veh.trims=structuredClone(src.trims||[])
   veh.reviewFlags['trims']='inherit';added++
  }
 }
 if(!isDraft)syncVehicleRegistries()
 save();closeModal();render(true)
 toast(`已从「${src.name}」继承 ${added} 个模块至${isDraft?'草稿':'档案'}（已标「继承待核」${skipped?`，跳过 ${skipped} 项🔒锁定内容`:''}）`)
}

// ============================================================
// 模块三：SSOT 转置版型矩阵 + 行内编辑 + Excel 粘贴导入 + 口径气泡
// ============================================================
const SPEC_ROW_DEFS_BEV=[
 {g:'g-bev-core',gt:'① 核心三电与续航',defaultOpen:true,key:'cltc',label:'CLTC 标称纯电续航',em:true,callout:{talk:'讲解续航必须同步说明轮胎/轮毂前提，如“19 英寸长续航胎 CLTC 902 km”。',redline:'严禁将 CLTC 标称值承诺为冬季/高速实跑里程。',docId:101}},
 {g:'g-bev-core',gt:'① 核心三电与续航',defaultOpen:true,key:'cond',label:'续航测试轮毂/轮胎前提'},
 {g:'g-bev-core',gt:'① 核心三电与续航',defaultOpen:true,key:'drive',label:'驱动形式'},
 {g:'g-bev-core',gt:'① 核心三电与续航',defaultOpen:true,key:'battery',label:'电池包与高压平台'},
 {g:'g-bev-core',gt:'① 核心三电与续航',defaultOpen:true,key:'voltage',label:'高压架构电压',callout:{talk:'800V 碳化硅高压平台可显著提升超充峰功率与补能效率，长途服务区补能更从容。',redline:'请按具体版型口径答复，勿将高配 800V 表述笼统套用至全部入门版。',docId:101}},
 {g:'g-bev-charge',gt:'② 补能效率与选装影响',defaultOpen:true,key:'optImpact',label:'选装大轮毂对续航影响',callout:{talk:'选装 20 英寸轮毂或高性能胎会改变风阻滚阻，需对照实配配置表报价。',redline:'严禁沿用 19 寸长续航胎数据答复 20 寸选装客户。',docId:101}},
 {g:'g-bev-chassis',gt:'③ 性能、底盘与操控',defaultOpen:true,key:'chassis',label:'底盘与悬架配置'},
 {g:'g-bev-adas',gt:'④ 智驾硬件与安全边界',defaultOpen:true,key:'adas',label:'智驾硬件平台',callout:{talk:'高阶智驾硬件支持高速/城市领航辅助，大幅降低长途疲劳。',redline:'严禁口播“自动驾驶/可脱手/L3”。',docId:122}}
]
const SPEC_ROW_DEFS_EREV=[
 {g:'g-erev-core',gt:'① 双续航与动力（核心决策）',defaultOpen:true,key:'cltc',label:'CLTC 纯电续航（单列）',em:true,callout:{talk:'日常 90% 城市通勤纯电行驶，成本极低。',redline:'严禁将综合续航当成纯电续航口播。',docId:101}},
 {g:'g-erev-core',gt:'① 双续航与动力（核心决策）',defaultOpen:true,key:'combCltc',label:'CLTC 综合续航（满油满电）',em:true},
 {g:'g-erev-core',gt:'① 双续航与动力（核心决策）',defaultOpen:true,key:'fuelCons',label:'WLTC 亏电油耗',callout:{talk:'高速长途可开启保电模式维持动力储备。',redline:'严禁承诺冬季/高速实测亏电油耗与标称完全一致。',docId:101}},
 {g:'g-erev-core',gt:'① 双续航与动力（核心决策）',defaultOpen:true,key:'cond',label:'续航测试轮毂前提'},
 {g:'g-erev-core',gt:'① 双续航与动力（核心决策）',defaultOpen:true,key:'drive',label:'驱动形式'},
 {g:'g-erev-core',gt:'① 双续航与动力（核心决策）',defaultOpen:true,key:'battery',label:'电池容量与快充倍率'},
 {g:'g-erev-chassis',gt:'② 底盘、智驾与选装影响',defaultOpen:true,key:'chassis',label:'悬架系统'},
 {g:'g-erev-chassis',gt:'② 底盘、智驾与选装影响',defaultOpen:true,key:'adas',label:'智驾硬件平台',callout:{talk:'领航辅助须驾驶员全程监管。',redline:'严禁口播“自动驾驶/可脱手”。',docId:122}},
 {g:'g-erev-chassis',gt:'② 底盘、智驾与选装影响',defaultOpen:true,key:'optImpact',label:'选装对续航/油耗影响'}
]
const SPEC_ROW_DEFS_ICE=[
 {g:'g-ice-core',gt:'① 发动机、油耗与驱动',defaultOpen:true,key:'engine',label:'发动机与变速箱',em:true},
 {g:'g-ice-core',gt:'① 发动机、油耗与驱动',defaultOpen:true,key:'fuelCons',label:'WLTC 综合油耗',em:true},
 {g:'g-ice-core',gt:'① 发动机、油耗与驱动',defaultOpen:true,key:'drive',label:'驱动形式'},
 {g:'g-ice-core',gt:'① 发动机、油耗与驱动',defaultOpen:true,key:'cond',label:'轮毂与燃油前提'},
 {g:'g-ice-chassis',gt:'② 底盘与智驾',defaultOpen:true,key:'chassis',label:'悬架系统'},
 {g:'g-ice-chassis',gt:'② 底盘与智驾',defaultOpen:true,key:'adas',label:'辅助驾驶系统'},
 {g:'g-ice-chassis',gt:'② 底盘与智驾',defaultOpen:true,key:'optImpact',label:'选装对油耗影响'}
]

const TRIM_COL_ALIAS=TRIM_FIELD_ALIASES

function getTrimColVal(tObj,colKey){
 if(!tObj)return ''
 return readTrimFieldValue(tObj,colKey)
}

function setTrimColVal(tObj,colKey,val){
 if(!tObj)return
 // 统一写单一规范键，读取层向下兼容旧键（pureElecCltc/fuelConsumption/cltcRange 等）
 writeTrimFieldValue(tObj,colKey,val)
}

function formatTrimsText(trims,columns){
 const cols=Array.isArray(columns)&&columns.length?columns:(typeof DEFAULT_VEHICLE_TEMPLATES!=='undefined'?DEFAULT_VEHICLE_TEMPLATES[0].trimColumns:[{key:'name',label:'版型名'},{key:'cltcRange',label:'CLTC 续航'},{key:'drive',label:'驱动形式'},{key:'note',label:'轮毂前提'},{key:'batterySpec',label:'电池平台'}])
 return (trims||[]).map(t=>cols.map(c=>getTrimColVal(t,c.key)||'').join('\t')).join('\n')
}

function parseTrimsText(raw,columns){
 const cols=Array.isArray(columns)&&columns.length?columns:(typeof DEFAULT_VEHICLE_TEMPLATES!=='undefined'?DEFAULT_VEHICLE_TEMPLATES[0].trimColumns:[{key:'name',label:'版型名'},{key:'cltcRange',label:'CLTC 续航'},{key:'drive',label:'驱动形式'},{key:'note',label:'轮毂前提'},{key:'batterySpec',label:'电池平台'}])
 const lines=String(raw||'').split(/\r?\n/).map(l=>l.trim()).filter(Boolean)
 const out=[]
 const firstColLbl=(cols[0]?.label||'版型').toLowerCase()
 lines.forEach(l=>{
  const sep=l.includes('\t')?'\t':l.includes('|')?'|':','
  const cells=l.split(sep).map(s=>s.trim())
  if(!cells[0])return
  if(/^(版型|trim|name)/i.test(cells[0])||cells[0].toLowerCase()===firstColLbl)return
  const t={}
  cols.forEach((c,i)=>setTrimColVal(t,c.key,cells[i]||''))
  if(!t.trim)t.trim=cells[0]
  out.push(t)
 })
 return out
}

const TRIM_REQUIRED_DIFF_DEFS=[
 {key:'voltage',label:'高压平台架构'},
 {key:'fast_charge_10_80',label:'10%-80% 快充时长'},
 {key:'cold_range_retention',label:'低温续航保持率'},
 {key:'seatVent',label:'座椅通风按摩'},
 {key:'adas',label:'智驾硬件平台'},
 {key:'chassis',label:'底盘与悬架配置'}
]
function trimFieldLabelOf(veh,key){
 if(key==='price')return '官方指导价'
 if(key==='trimStatus')return '销售状态'
 const cols=typeof trimColumnsOf==='function'?trimColumnsOf(veh):[]
 const tc=(cols||[]).find(c=>c.key===key||(TRIM_COL_ALIAS[c.key]||c.key)===(TRIM_COL_ALIAS[key]||key))
 if(tc?.label)return tc.label
 const def=[...SPEC_ROW_DEFS_BEV,...SPEC_ROW_DEFS_EREV,...SPEC_ROW_DEFS_ICE].find(d=>d.key===key)
 if(def?.label)return def.label
 const allGrps=typeof ensureVehicleFieldTemplates==='function'?ensureVehicleFieldTemplates():[]
 const fd=allGrps.flatMap(g=>g.fields||[]).find(f=>f.key===key||(TRIM_COL_ALIAS[f.key]||f.key)===(TRIM_COL_ALIAS[key]||key))
 return fd?.label||key
}
function buildTransposedSpecGroups(veh,vs){
 const erev=isErevVeh(veh),ice=isIceVeh(veh)
 const legacyDefs=ice?SPEC_ROW_DEFS_ICE:erev?SPEC_ROW_DEFS_EREV:SPEC_ROW_DEFS_BEV
 const tplCols=(typeof trimColumnsOf==='function'?trimColumnsOf(veh):[]).filter(c=>c.key!=='name'&&c.key!=='trim')
 const cols=vs.map(x=>{
  const tObj=(veh?.trims||[]).find(t=>(t.trim||t.name)===x[1])||{}
  return {name:x[1],x,tObj}
 })
 const grpMap={}
 const groups=[]
 const coveredLegacyKeys=new Set()
 const usedRowKeys=new Set()
 // 统一合并模板列与核心分组到单一「①」主分组，杜绝重复出现两个「①」分组
 const primaryGrpId=ice?'g-ice-core':erev?'g-erev-core':'g-bev-core'
 const primaryTitle=ice?'① 发动机、油耗与驱动（核心参数）':erev?'① 双续航与动力（核心参数）':'① 核心三电、续航与驱动'
 grpMap[primaryGrpId]={id:primaryGrpId,title:primaryTitle,defaultOpen:true,rows:[]}
 groups.push(grpMap[primaryGrpId])
 const canonKey=k=>TRIM_COL_ALIAS[k]||k
 const buildRowVals=key=>{
  const tplCol=tplCols.find(c=>c.key===key||canonKey(c.key)===canonKey(key))
  const legacy=legacyDefs.find(d=>d.key===key||canonKey(d.key)===canonKey(key))
  return cols.map(col=>{
   let raw=getTrimFieldText(veh,col.tObj,key,tplCol)
   if(!raw&&canonKey(key)==='cltc'&&col.x[4]&&col.x[4]!=='待公布')raw=col.x[4]
   if(!raw&&canonKey(key)==='cond'&&col.x[5])raw=col.x[5]
   if(!raw&&key==='voltage'){
    raw=(/Max|Ultra/i.test(col.name)||/800V/i.test(col.tObj.battery||''))?'800V 碳化硅高压平台':'400V 准高压平台'
   }
   return {
    v:raw||'—',
    st:col.tObj[key+'_st']||col.tObj[(tplCol?.key||key)+'_st']||'',
    em:!!(tplCol?.required||legacy?.em),
    trim:col.name,key
   }
  })
 }
 const pushRow=(grpId,key,label,opts={})=>{
  const ck=canonKey(key)
  if(usedRowKeys.has(key)||usedRowKeys.has(ck))return
  usedRowKeys.add(key);usedRowKeys.add(ck)
  const gid=grpMap[grpId]?grpId:primaryGrpId
  grpMap[gid].rows.push({
   k:label,key,callout:opts.callout||null,vals:buildRowVals(key),isCustom:false,
   fromTemplate:!!opts.fromTemplate,scope:opts.scope||fieldScopeOf({key,scope:opts.scope})
  })
 }
 // 固定置顶：官方指导价 + 销售状态（按版型）
 pushRow(primaryGrpId,'price','官方指导价',{em:true,scope:'trim'})
 pushRow(primaryGrpId,'trimStatus','销售状态',{scope:'trim'})
 // 模板列（已置顶的跳过）按模板顺序渲染
 tplCols.forEach(c=>{
  const alias=TRIM_COL_ALIAS[c.key]||c.key
  coveredLegacyKeys.add(c.key)
  coveredLegacyKeys.add(alias)
  coveredLegacyKeys.add(canonKey(c.key))
  if(c.key==='price'||c.key==='trimStatus'||canonKey(c.key)==='price'||canonKey(c.key)==='trimStatus')return
  const matchedLegacy=legacyDefs.find(d=>d.key===c.key||d.key===alias||canonKey(d.key)===canonKey(c.key))
  pushRow(primaryGrpId,c.key,c.label,{
   required:!!c.required,callout:matchedLegacy?.callout||null,em:!!(c.required||matchedLegacy?.em),
   fromTemplate:true,scope:fieldScopeOf(c,'trim')
  })
 })
 // legacy 定义补充（未覆盖的）
 legacyDefs.forEach(d=>{
  const ck=canonKey(d.key)
  if(coveredLegacyKeys.has(d.key)||coveredLegacyKeys.has(ck)||usedRowKeys.has(d.key)||usedRowKeys.has(ck))return
  const gid=d.g===primaryGrpId?primaryGrpId:d.g
  if(!grpMap[gid]){
   grpMap[gid]={id:gid,title:d.gt,defaultOpen:true,rows:[]}
   groups.push(grpMap[gid])
  }
  pushRow(gid,d.key,d.label,{em:!!d.em,callout:d.callout||null,scope:'trim'})
  coveredLegacyKeys.add(d.key);coveredLegacyKeys.add(ck)
 })
 // 强制补齐 BEV/EREV 关键版型差异列（旧模板或自定义模板缺少时也展示）
 if(!ice){
  TRIM_REQUIRED_DIFF_DEFS.forEach(rd=>{
   if(usedRowKeys.has(rd.key)||usedRowKeys.has(canonKey(rd.key)))return
   pushRow(primaryGrpId,rd.key,trimFieldLabelOf(veh,rd.key)||rd.label,{scope:'trim'})
  })
 }
 // 本车专属自定义参数行（仅本车生效）
 if((veh?.customSpecRows||[]).length){
  const cg={id:'g-custom',title:'★ 本车专属参数（仅本车生效）',defaultOpen:true,rows:[]}
  veh.customSpecRows.forEach(cr=>{
   cg.rows.push({
    k:cr.label,key:'custom:'+cr.id,isCustom:true,customId:cr.id,callout:null,
    vals:cols.map(c=>({v:cr.vals?.[c.name]||'',st:cr.states?.[c.name]||'',em:false,trim:c.name,key:'custom:'+cr.id}))
   })
  })
  groups.push(cg)
 }
 return groups.filter(g=>g.rows.length>0)
}

function buildVehicleRedlines(veh){
 const base=[]
 if(veh?.sales?.redline)base.push({scene:'核心总红线',text:veh.sales.redline,locked:true})
 ;(veh?.extraRedlines||[]).forEach(r=>base.push({id:r.id,scene:r.scene||'自定义红线',text:r.text,locked:r.locked!==false,inheritPending:!!r.inheritPending}))
 if(isErevVeh(veh)){
  base.push({scene:'双续航口径',text:'严禁将综合续航当成纯电续航口播；必须同时区分「CLTC 纯电」与「满油满电综合续航」。',locked:true})
  base.push({scene:'油耗与保养',text:'严禁承诺冬季/高速亏电油耗与标称完全一致；须告知 95# 燃油标号与定期机油保养。',locked:true})
 }else if(isIceVeh(veh)){
  base.push({scene:'油耗与标号',text:'严禁承诺市区拥堵实测油耗等同 WLTC 综合油耗；须告知推荐燃油标号与首保周期。',locked:true})
 }else{
  base.push({scene:'续航与选装',text:'严禁脱离轮毂/轮胎前提口播 CLTC 标称值；选装大轮毂须核对对应续航口径。',locked:true})
  base.push({scene:'智驾与 OTA',text:'严禁口播“自动驾驶/L3/可脱手”；未推送 OTA 严禁承诺具体到车日期。',locked:true})
  base.push({scene:'商政与跨代',text:'限时权益严禁超期承诺；新老款严禁混用配置表或跨代承诺免费升级硬件。',locked:true})
 }
 return base
}

function buildCategorizedObjections(veh){
 const raw=(veh?.sales?.objections||[]).map(([q,a])=>({
  cat:/增程|油耗|发动机|保养/.test(q)?'增程与油耗':/续航|充电|轮毂|冬天|电池/.test(q)?'续航与补能':/对比|竞品|YU7|Model|老款/.test(q)?'竞品与选型':/智驾|OTA|辅助/.test(q)?'智驾与安全':/免息|价|政策|权益|保险/.test(q)?'价格与商政':'交付与维保',
  q,a,trim:'全系',ice:a.split(/[。；;]/)[0]+'。'
 }))
 ;(veh?.extraTalkTracks||[]).forEach(t=>{
  raw.unshift({id:t.id,cat:t.cat||'核心卖点',q:t.q,a:t.a,trim:t.trim||'全系',aiPending:!!t.aiPending,ice:(t.a||'').split(/[。；;]/)[0]+'。'})
 })
 const extra=isErevVeh(veh)?[
  {cat:'增程与油耗',q:'家里没有固定充电桩，买增程合适吗？',trim:'全系',ice:'完全合适，增程正是为无家充或高频长途家庭设计的方案。',a:'日常通勤可用商圈/单位快充，没空充直接加 95# 汽油就能走，兼具电驱平顺静谧与无找桩焦虑。'},
  {cat:'交付与维保',q:'增程器质保怎么算？和三电质保一样吗？',trim:'全系',ice:'整车、三电与增程器易损件有清晰质保边界。',a:'三电核心部件享受对应新能源质保政策，增程器本体按官方整车/动力总成质保条款执行，常规耗材按保养周期透明更换。'}
 ]:[
  {cat:'续航与补能',q:'选装 20 英寸轮毂后，续航还能按 902 km 说吗？',trim:'Pro',ice:'不能，902 km 是 19 英寸长续航胎口径。',a:'换装 20 英寸轮毂或高性能胎后滚阻与风阻不同，需对照配置表核对对应准确标称续航。'},
  {cat:'智驾与安全',q:'城市领航能完全脱手自动驾驶吗？',trim:'Pro / Max',ice:'不能，小米辅助驾驶属于辅助驾驶系统，严禁脱手。',a:'领航辅助可大幅减轻疲劳，但驾驶主体始终是驾驶员，须保持手握方向盘并观察路况，遇施工或雨雪及时接管。'},
  {cat:'价格与商政',q:'之前看到的限时 3 年 0 息还能用吗？',trim:'全系',ice:'往期限时金融政策已到期，以本月官方生效商政为准。',a:'限时免息活动不能跨期沿用；我帮您调出本月最新生效的金融方案和置换补贴明细，按锁单时间核对。'}
 ]
 const seen=new Set(raw.map(x=>x.q))
 extra.forEach(x=>{if(!seen.has(x.q))raw.push(x)})
 return raw
}

function buildOptionRules(veh){
 const base=[]
 if(veh?.sales?.optionNotes)base.push({id:'opt-base',option:'大尺寸轮毂 / 性能胎选装',impact:veh.sales.optionNotes,mutex:'选装后须核对对应 CLTC 标称续航，不可沿用基础轮毂数值'})
 if(isErevVeh(veh))base.push({id:'opt-erev',option:'车顶平台 / 电动踏板',impact:'轻微影响高速风阻与实测亏电油耗',mutex:'报价时须同步告知'})
 ;(veh?.optionRules||[]).forEach(r=>base.push(r))
 return base
}

// ---------- 版型矩阵内联编辑 & 版型列操作 & Excel 粘贴导入 ----------
function updateVehSpecCell(carName,trimName,key,val,isState=false){
 if (typeof isOwner === 'function' && !isOwner()) { if (typeof toast === 'function') toast('无权操作'); return false; }
 if(!isState&&(TRIM_COL_ALIAS[key]||key)==='trimStatus'&&!isValidTrimStatus(val)){
  if(typeof toast==='function')toast('销售状态仅支持：在售 / 预售 / 停售')
  return false
 }
 const {target:veh,isDraft}=vehWorkObj(carName)
 if(!veh)return
 if(key.startsWith('custom:')){
  const cid=key.slice(7)
  const cr=(veh.customSpecRows||[]).find(r=>r.id===cid)
  if(!cr)return
  if(isState){cr.states||={};cr.states[trimName]=val}
  else{cr.vals||={};cr.vals[trimName]=val}
 }else{
  const tObj=(veh.trims||[]).find(t=>(t.trim||t.name)===trimName)
  if(!tObj)return
  if(isState)tObj[key+'_st']=val
  else setTrimColVal(tObj,key,val)
  if(veh.reviewFlags)delete veh.reviewFlags['trim:'+trimName]
 }
 // 维护态（草稿）与查询态都即时刷新车系自动汇总价
 syncVehiclePriceRange(veh)
 if(!isDraft)syncVehicleRegistries()
 save();render(true)
}

function applyTrimFieldToAll(val){
 if (typeof isOwner === 'function' && !isOwner()) { if (typeof toast === 'function') toast('无权操作'); return false; }
 const [carName,trimName,key]=String(val||'').split('|')
 if(!carName||!trimName||!key)return
 if(key==='price'||key==='name'||key==='trim'){
  if(typeof toast==='function')toast('官方指导价 / 版型名不支持批量覆盖')
  return false
 }
 const {target:veh,isDraft}=vehWorkObj(carName)
 if(!veh)return
 const src=(veh.trims||[]).find(t=>(t.trim||t.name)===trimName)
 if(!src)return
 const srcVal=key==='trimStatus'?trimStatusOf(veh,src):readTrimFieldValue(src,key)
 ;(veh.trims||[]).forEach(t=>{
  if(!t||t===src)return
  if(key==='trimStatus')writeTrimFieldValue(t,'trimStatus',srcVal)
  else writeTrimFieldValue(t,key,srcVal)
 })
 // 若该字段属于 L2 版型字段，同步更新「全系默认值」，避免未覆写版型再次回退到旧默认
 const tplField=tplFieldDefaultEntry(veh,key)
 if(tplField&&fieldScopeOf({key,scope:tplField.scope})==='trim'){
  tplField.value=srcVal
  tplField.source='manual'
  tplField.updatedAt=today()
 }
 if(veh.reviewFlags)delete veh.reviewFlags['trim:'+trimName]
 syncVehiclePriceRange(veh)
 if(!isDraft)syncVehicleRegistries()
 save();render(true)
 toast(`已将「${trimName}」的「${trimFieldLabelOf(veh,key)}」应用到全系 ${(veh.trims||[]).length} 个版型`)
}

function confirmVehReviewFlag(carName,flagKey){
 const {target:veh}=vehWorkObj(carName)
 if(!veh||!veh.reviewFlags)return
 delete veh.reviewFlags[flagKey]
 if(flagKey==='trims'){Object.keys(veh.reviewFlags).forEach(k=>{if(k.startsWith('trim:'))delete veh.reviewFlags[k]})}
 save();render(true);toast('已核验确认，待核角标已清除')
}

const ESSENTIAL_TRIM_ADD_COLS=[
 {key:'price',label:'官方指导价',ph:'例：21.59 万'},
 {key:'trimStatus',label:'销售状态',ph:'在售 / 预售 / 停售'},
 {key:'voltage',label:'高压平台架构',ph:'例：800V 碳化硅高压平台'},
 {key:'fast_charge_10_80',label:'10%-80% 快充时长',ph:'例：15 分钟'},
 {key:'cold_range_retention',label:'低温续航保持率',ph:'例：71%'},
 {key:'chassis',label:'底盘与悬架',ph:'例：空气弹簧 + CDC 阻尼'},
 {key:'adas',label:'智驾硬件平台',ph:'例：高阶智驾硬件（支持小米 HAD 领航）'},
 {key:'optImpact',label:'选装对续航影响',ph:'例：换装 20 寸轮毂将影响 CLTC 标称值'},
 {key:'seatVent',label:'座椅通风按摩',ph:'例：前排标配'}
]
function openAddTrimModal(carName){
 if (typeof isOwner === 'function' && !isOwner()) { if (typeof toast === 'function') toast('无权操作'); return false; }
 const {target:veh}=vehWorkObj(carName)
 const cols=typeof trimColumnsOf==='function'?trimColumnsOf(veh):DEFAULT_VEHICLE_TEMPLATES[0].trimColumns
 const nameCol=cols[0]||{key:'name',label:'版型名',ph:'例：Pro 长续航版'}
 const restCols=cols.slice(1).map(c=>({...c}))
 const canonOf=k=>TRIM_COL_ALIAS[k]||k
 const existingCanon=new Set(restCols.map(c=>canonOf(c.key)))
 ESSENTIAL_TRIM_ADD_COLS.forEach(ec=>{
  if(!existingCanon.has(canonOf(ec.key)))restCols.push(ec)
 })
 const trimStatusControl=`<select name="col_trimStatus">${TRIM_STATUS_VALUES.map(s=>`<option value="${s}" ${s==='在售'?'selected':''}>${s}</option>`).join('')}</select>`
 openModal(`新增版型列 · ${carName}`,`<form data-f="addVehTrim">
  <input type="hidden" name="carName" value="${esc(carName)}">
  ${field(`${nameCol.label} *`,input('trim','',nameCol.ph||'例：Pro 长续航版'))}
  <p class="muted" style="margin:0 0 8px;font-size:12px">版型关键字段与详情页版型矩阵完全对称（按版型配置 scope=trim）；保存后自动刷新车系指导价区间。</p>
  <div class="twocol">
   ${restCols.map(c=>field(c.label+(c.required?' *':''),c.key==='trimStatus'?trimStatusControl:input('col_'+c.key,'',c.ph||''))).join('')}
  </div>
  <div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button class="primary" type="submit">保存</button></div>
 </form>`)
}

function addVehTrim(f){
 if (typeof isOwner === 'function' && !isOwner()) { if (typeof toast === 'function') toast('无权操作'); return false; }
 const {target:veh,isDraft}=vehWorkObj(f.carName)
 if(!veh)return
 const trim=(f.trim||'').trim()
 if(!trim)return toast('请填写版型名称')
 veh.trims||=[]
 if(veh.trims.some(t=>(t.trim||t.name)===trim))return toast('该版型名称已存在')
 const cols=typeof trimColumnsOf==='function'?trimColumnsOf(veh):[]
 const obj={trim,trimStatus:'',price:'',cltc:'',drive:'',cond:'',battery:'',voltage:'',fast_charge_10_80:'',cold_range_retention:'',chassis:'',adas:'',seatVent:'',optImpact:''}
 const allCols=[...cols.slice(1),...ESSENTIAL_TRIM_ADD_COLS]
 const seen=new Set()
 allCols.forEach(c=>{
  if(!c||seen.has(c.key))return
  seen.add(c.key)
  const val=f['col_'+c.key]??f[c.key]??''
  if(String(val||'').trim())setTrimColVal(obj,c.key,val)
 })
 const rawStatus=String(obj.trimStatus||f.col_trimStatus||f.trimStatus||'').trim()
 if(rawStatus&&!isValidTrimStatus(rawStatus)){
  if(typeof toast==='function')toast('销售状态仅支持：在售 / 预售 / 停售')
  return false
 }
 if(rawStatus)obj.trimStatus=rawStatus
 else obj.trimStatus=trimStatusOf(veh,obj)
 if(!isValidTrimStatus(obj.trimStatus))obj.trimStatus='在售'
 if(!obj.price&&f.price)obj.price=String(f.price).trim()
 if(!obj.cltc&&f.cltc)obj.cltc=f.cltc
 veh.trims.push(obj)
 syncVehiclePriceRange(veh)
 if(!isDraft)syncVehicleRegistries()
 save();closeModal();render(true);toast(`已新增版型「${trim}」${isDraft?'（草稿）':''}`)
}

function dupVehTrim(carName,trimName){
 if (typeof isOwner === 'function' && !isOwner()) { if (typeof toast === 'function') toast('无权操作'); return false; }
 const {target:veh,isDraft}=vehWorkObj(carName)
 if(!veh)return
 const src=(veh.trims||[]).find(t=>t.trim===trimName)
 if(!src)return
 const copy=structuredClone(src)
 copy.trim=src.trim+' 副本'
 veh.trims.push(copy)
 syncVehiclePriceRange(veh)
 if(!isDraft)syncVehicleRegistries()
 save();render(true);toast(`已复制版型「${copy.trim}」${isDraft?'（草稿）':''}`)
}

function delVehTrim(carName,trimName,confirmed=false){
 if (typeof isOwner === 'function' && !isOwner()) { if (typeof toast === 'function') toast('无权操作'); return false; }
 const {target:veh,isDraft}=vehWorkObj(carName)
 if(!veh)return
 if((veh.trims||[]).length<=1)return toast('至少保留 1 个版型')
 if(!confirmed){
  const inCmp=(Array.isArray(view.cmpBar)?view.cmpBar:[]).some(it=>it&&it.model===carName&&it.trim===trimName)
  return openModal(`确认删除版型 · ${trimName}`,`
   <div style="padding:4px 0">
    <p style="margin:0 0 8px">确定要删除「<b>${esc(carName)}</b>」的版型「<b>${esc(trimName)}</b>」吗？${isDraft?'（仅影响当前草稿）':''}</p>
    ${inCmp?`<div class="warn" style="margin:8px 0"><b>对比栏清理提示：</b>该版型当前在对比栏中，删除后将自动从对比栏移除。</div>`:''}
    <p class="muted" style="margin:6px 0 0;font-size:12.5px">删除后将自动重新汇总车系参考价区间。</p>
    <div class="modal-foot" style="margin-top:14px">
     <button type="button" class="outline" data-a="close">取消</button>
     <button type="button" class="danger" data-a="confirmDelVehTrim" data-v="${esc(carName+'|'+trimName)}">${ic('trash-2',14)}确认删除</button>
    </div>
   </div>
  `)
 }
 veh.trims=veh.trims.filter(t=>t.trim!==trimName)
 if(Array.isArray(view.cmpBar)){
  view.cmpBar=view.cmpBar.filter(it=>!(it&&it.model===carName&&it.trim===trimName))
 }
 syncVehiclePriceRange(veh)
 if(!isDraft)syncVehicleRegistries()
 save();closeModal();render(true);toast(`已删除版型「${trimName}」${isDraft?'（草稿）':''}`)
}

function openAddCustomSpecRowModal(carName){
 openModal(`添加本车专属参数 · ${carName}`,`<form data-f="addCustomSpecRow">
  <input type="hidden" name="carName" value="${esc(carName)}">
  <p class="muted" style="margin:0 0 10px">新增参数仅在「<b>${esc(carName)}</b>」生效，不会污染全车系模板或其他车型。</p>
  ${field('参数名称 *',input('label','','例：碳陶制动盘尺寸 / 后轮转向角度'))}
  ${field('默认初始值（可选，可后续直接在表格修改）',input('defaultVal','','例：选配'))}
  <div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button class="primary" type="submit">保存</button></div>
 </form>`)
}

function addCustomSpecRow(f){
 const {target:veh}=vehWorkObj(f.carName)
 if(!veh)return
 const label=(f.label||'').trim()
 if(!label)return toast('请填写参数名称')
 veh.customSpecRows||=[]
 const vals={},states={}
 ;(veh.trims||[]).forEach(t=>{vals[t.trim]=(f.defaultVal||'').trim();states[t.trim]=''})
 veh.customSpecRows.push({id:'csr-'+Date.now().toString(36),label,vals,states})
 save();closeModal();render(true);toast(`已添加本车专属参数「${label}」`)
}

function openExcelPasteModal(carName){
 const {target:veh}=vehWorkObj(carName)
 const cols=typeof trimColumnsOf==='function'?trimColumnsOf(veh):DEFAULT_VEHICLE_TEMPLATES[0].trimColumns
 const headerTip=cols.map(c=>c.label).join(' | ')
 const existingText=veh?.trims?.length?formatTrimsText(veh.trims,cols):''
 const samplePh=cols.map(c=>c.ph||c.label).join('\t')
 openModal(`Excel / TSV 粘贴导入版型 · ${carName}`,`<form data-f="applyExcelPaste">
  <input type="hidden" name="carName" value="${esc(carName)}">
  <p class="muted" style="margin:0 0 8px">按当前车型模板列顺序粘贴（支持 <b>Tab</b> / <b>|</b> / 逗号分隔）：<code>${esc(headerTip)}</code></p>
  ${area('raw',existingText,samplePh,6)}
  <div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button class="primary" type="submit">解析并写入表格</button></div>
 </form>`)
}

function applyExcelPaste(f){
 const {target:veh,isDraft}=vehWorkObj(f.carName)
 if(!veh)return
 const cols=typeof trimColumnsOf==='function'?trimColumnsOf(veh):DEFAULT_VEHICLE_TEMPLATES[0].trimColumns
 const added=parseTrimsText(f.raw,cols)
 if(!added.length)return toast('未解析出有效版型行')
 veh.trims=added
 view.vehMasterUnlocked=true
 syncVehiclePriceRange(veh)
 if(!isDraft)syncVehicleRegistries()
 save();closeModal();render(true);toast(`已按模板列解析并导入 ${added.length} 个版型${isDraft?'至草稿':''}`)
}

// ============================================================
// 模块四：右侧 560px 固定格式抽屉 + 防覆盖锁 + 口径气泡 + 变更时间线 + 模板与字段设置
// ============================================================
const VEH_DRAWER_TITLES={
 talk_track:'话术攻防卡',
 option_rule:'选装与互斥规则',
 redline:'合规红线',
 service_guide:'维保与备件规范'
}

function openVehFixedDrawer(carName,kind,itemId=''){
 if(!isOwner())return toast('仅总部运营或内容维护角色可维护档案')
 const {target:veh}=vehWorkObj(carName)
 if(!veh)return
 let data={}
 if(kind==='talk_track'&&itemId){
  const t=(veh.extraTalkTracks||[]).find(x=>x.id===itemId)
  if(t)data={...t}
 }else if(kind==='option_rule'&&itemId){
  const r=(veh.optionRules||[]).find(x=>x.id===itemId)
  if(r)data={...r}
 }else if(kind==='redline'){
  if(itemId){
   const rl=(veh.extraRedlines||[]).find(x=>x.id===itemId)
   if(rl)data={...rl}
  }else{data={locked:true,scene:'合规必读'}}
 }else if(kind==='service_guide'&&itemId){
  const sg=(veh.extraServiceGuides||[]).find(x=>x.id===itemId)
  if(sg)data={...sg}
 }
 view.vehDrawer={mode:'fixed',carName,kind,itemId,data,aiSuggestions:null}
 render()
}

function saveVehFixedDrawer(f){
 const dr=view.vehDrawer
 if(!dr||dr.mode!=='fixed')return
 const {target:veh,isDraft}=vehWorkObj(dr.carName)
 if(!veh)return
 const id=dr.itemId||('item-'+Date.now().toString(36))
 const locked=f.locked==='1'
 if(dr.kind==='talk_track'){
  if(!(f.q||'').trim()||!(f.a||'').trim())return toast('请填写客户问题与推荐口径')
  veh.extraTalkTracks||=[]
  const idx=veh.extraTalkTracks.findIndex(x=>x.id===id)
  const obj={id,cat:f.cat||'核心卖点',q:f.q.trim(),a:f.a.trim(),trim:f.trim||'全系',locked,aiPending:false}
  if(idx>=0)veh.extraTalkTracks[idx]=obj;else veh.extraTalkTracks.unshift(obj)
 }else if(dr.kind==='option_rule'){
  if(!(f.option||'').trim())return toast('请填写选装项名称')
  veh.optionRules||=[]
  const idx=veh.optionRules.findIndex(x=>x.id===id)
  const obj={id,option:f.option.trim(),impact:(f.impact||'').trim(),mutex:(f.mutex||'').trim(),locked,aiPending:false}
  if(idx>=0)veh.optionRules[idx]=obj;else veh.optionRules.push(obj)
 }else if(dr.kind==='redline'){
  if(!(f.text||'').trim())return toast('请填写合规红线内容')
  veh.extraRedlines||=[]
  const idx=veh.extraRedlines.findIndex(x=>x.id===id)
  const obj={id,scene:(f.scene||'合规红线').trim(),text:f.text.trim(),locked:f.locked==='1'||!dr.itemId,inheritPending:false}
  if(idx>=0)veh.extraRedlines[idx]=obj;else veh.extraRedlines.unshift(obj)
 }else if(dr.kind==='service_guide'){
  if(!(f.k||'').trim())return toast('请填写规范标题')
  veh.extraServiceGuides||=[]
  const idx=veh.extraServiceGuides.findIndex(x=>x.id===id)
  const obj={id,k:f.k.trim(),v:(f.v||'').trim(),st:f.st||'标配',locked}
  if(idx>=0)veh.extraServiceGuides[idx]=obj;else veh.extraServiceGuides.push(obj)
 }
 if(locked){veh.locks||={};veh.locks[dr.kind+':'+id]=true}
 save();delete view.vehDrawer;render();toast(isDraft?'已写入维护草稿':'已保存')
}

function fetchVehFixedAi(){
 const dr=view.vehDrawer
 if(!dr||dr.mode!=='fixed')return
 const docs=live().filter(a=>docMatchesCar(a,dr.carName)).slice(0,2)
 dr.aiSuggestions=docs.map(d=>({docId:d.id,docTitle:d.title,docV:d.v||'1.0',text:(d.say||d.answer||'').slice(0,110),redline:d.redline||''}))
 render()
}

function openVehCalloutDrawer(carName,paramLabel,talk,redline,docId){
 view.vehDrawer={mode:'callout',carName,paramLabel,talk,redline,docId:Number(docId||0)}
 render()
}

function openVehTimelineDrawer(carName,tab='versions'){
 view.vehDrawer={mode:'timeline',carName,tab}
 render()
}

function openVehSourceDrawer(docId){
 const d=typeof doc==='function'?doc(Number(docId)):null
 if(!d)return toast('未找到该知识文档')
 view.vehDrawer={mode:'source',docId:d.id}
 render()
}

function closeVehDrawer(){delete view.vehDrawer;render()}

function openVehQuickRedlineModal(carName){
 const veh=vehRecordByName(carName)
 if(!veh)return
 const rls=buildVehicleRedlines(veh)
 openModal(`🚨 速查合规红线 · ${carName}`,`
  <div class="veh-rl-list">${rls.map(r=>`<div class="veh-rl-item"><span class="tag red" style="font-size:10.5px">${esc(r.scene)}</span><p>${esc(r.text)}</p></div>`).join('')}</div>
  <div class="modal-foot">${btn(view.p==='vehAdmin'?'openVehAdminModel':'openModel','进入完整档案','arrow-right','primary slim',carName)}<button type="button" class="outline slim" data-a="close">关闭</button></div>
 `)
}

// ---------- 独立「模板与字段设置」弹窗（从列表页右上角进入，与单车解耦） ----------
function openVehTplSettingModal(ptId='bev'){
 if(!isOwner())return toast('仅运营/管理员可管理全车系参数模板')
 view._tplSettingPt=ptId
 const tpls=typeof ensureVehicleTemplates==='function'?ensureVehicleTemplates():[]
 const curTpl=tpls.find(t=>t.powertrain===ptId)||tpls[0]
 const defs=ptId==='ice'?SPEC_ROW_DEFS_ICE:ptId==='erev'?SPEC_ROW_DEFS_EREV:SPEC_ROW_DEFS_BEV
 const groups=[...new Set(defs.map(d=>d.gt))]
 openModal('模板与字段设置（全车系通用）',`
  <p class="muted" style="margin:0 0 12px">在此按动力类型统一维护标准参数模板；新增的模板空字段在单车<b>查询态自动隐藏</b>，仅在<b>维护态</b>提示运营补录。</p>
  <div class="row wrap" style="gap:6px;margin-bottom:14px">
   ${[['bev','纯电 BEV'],['erev','增程 EREV'],['ice','燃油 ICE']].map(([id,lbl])=>btn('vehTplSettingTab',lbl,'','chip '+(ptId===id?'selected':''),id)).join('')}
  </div>
  <div class="veh-tpl-split">
   <div class="veh-tpl-groups">
    <b style="font-size:12.5px;color:#475569;display:block;margin-bottom:6px">参数分组</b>
    ${groups.map(g=>`<div class="veh-tpl-grp-item">${esc(g)}</div>`).join('')}
   </div>
   <div class="veh-tpl-fields">
    <div class="between" style="margin-bottom:8px"><b style="font-size:13px">${esc(curTpl?.name||ptId.toUpperCase()+' 标准模板')}（v${curTpl?.version||1}）</b>${btn('vehTplEditModal','编辑模板定义','pencil-line','outline slim',curTpl?.id||'')}</div>
    <div class="vf-kv">${defs.map(d=>`<div class="vf-kv-row" style="grid-template-columns:1fr auto"><span class="vf-kv-k">${esc(d.label)}</span><span class="tag teal" style="font-size:10.5px">标准字段</span></div>`).join('')}</div>
   </div>
  </div>
  <div class="modal-foot"><button type="button" class="outline" data-a="close">关闭</button></div>
 `,true)
}

function renderVehDrawerHtml(){
 const dr=view.vehDrawer;if(!dr)return ''
 if(dr.mode==='source'){
  const d=typeof doc==='function'?doc(dr.docId):null;if(!d)return ''
  return `<div class="veh-drawer-backdrop" data-a="vehCloseDrawer"></div><div class="veh-drawer" role="dialog">
   <div class="veh-drawer-head"><div><div class="row" style="gap:6px">${tag('KB-'+d.id,'blue')}${tag('v'+(d.v||'1.0'),'teal')}${tag(d.type||'知识','gray')}</div><h3 style="margin:6px 0 0;font-size:15.5px">${esc(d.title)}</h3></div>${btn('vehCloseDrawer','','x','outline slim')}</div>
   <div class="veh-drawer-body">
    <div class="subcard" style="margin-bottom:10px"><b style="font-size:12.5px;color:#475569">标准口径</b><p style="margin:6px 0 0;font-size:13.5px;line-height:1.6">${esc(d.answer||'暂无')}</p></div>
    ${d.say?`<div class="subcard okcard" style="margin-bottom:10px"><b style="font-size:12.5px">推荐口播话术</b><p style="margin:6px 0 0;font-size:13px;line-height:1.6">${esc(d.say)}</p></div>`:''}
    ${d.redline?`<div class="vf-redline" style="margin-bottom:10px"><p>${ic('triangle-alert')} <span><b>合规红线：</b>${esc(d.redline)}</span></p></div>`:''}
   </div>
   <div class="veh-drawer-foot"><small class="muted">${esc((d.cars||[d.m]).join(' / '))}</small>${btn('doc','打开完整文档','arrow-up-right','primary slim',d.id)}</div>
  </div>`
 }
 if(dr.mode==='callout'){
  return `<div class="veh-drawer-backdrop" data-a="vehCloseDrawer"></div><div class="veh-drawer" role="dialog">
   <div class="veh-drawer-head"><div>${tag('参数口径气泡','blue')}<h3 style="margin:6px 0 0;font-size:16px">${esc(dr.paramLabel)}</h3></div>${btn('vehCloseDrawer','','x','outline slim')}</div>
   <div class="veh-drawer-body">
    <div class="subcard okcard" style="margin-bottom:10px"><b style="font-size:12.5px">推荐话术</b><p style="margin:6px 0 0;font-size:13.5px;line-height:1.65">${esc(dr.talk||'以版型矩阵当前值为准。')}</p></div>
    ${dr.redline?`<div class="vf-redline" style="margin-bottom:10px"><p>${ic('triangle-alert')} <span><b>合规红线：</b>${esc(dr.redline)}</span></p></div>`:''}
    ${dr.docId?`<div class="subcard"><div class="between"><small class="muted">关联权威依据</small>${btn('vehPreviewSrc','查看原文 KB-'+dr.docId,'book-open','link blueText',dr.docId)}</div></div>`:''}
   </div>
   <div class="veh-drawer-foot"><span></span>${btn('vehCloseDrawer','关闭','','outline slim')}</div>
  </div>`
 }
 if(dr.mode==='timeline'){
  const veh=vehRecordByName(dr.carName)
  const tlTab=dr.tab||'versions'
  const vers=veh?.versions||[]
  const docs=live().filter(a=>docMatchesCar(a,dr.carName)).slice(0,8)
  const verHtml=vers.length?vers.map((ver,idx)=>{
   const isCur=ver.v===veh.v&&idx===0
   return `<div class="veh-ver-item ${isCur?'is-cur':''}">
    <div class="between wrap" style="gap:6px">
     <div class="row wrap" style="gap:6px;align-items:center"><b>v${esc(ver.v)}</b>${isCur?tag('当前生效','teal'):''}${ver.kind==='rollback'?tag('回滚','orange'):ver.kind==='major'?tag('核心改版','blue'):ver.kind==='minor'?tag('常规微调','gray'):tag('初始版本','gray')}</div>
     ${!isCur&&isOwner()?btn('vehRollbackVer','一键回滚','rotate-ccw','outline slim',`${dr.carName}|${ver.v}`):''}
    </div>
    <p style="margin:6px 0 4px;font-size:13px">${esc(ver.note||'更新档案')}</p>
    <small class="muted">发布：${esc(ver.publishedBy||'总部运营')} · 审核：${esc(ver.reviewedBy||'—')} · ${esc(ver.publishedAt||'')}</small>
    ${(ver.diffs||[]).length?`<div style="margin-top:8px">${renderVehDiffTableHtml(ver.diffs)}</div>`:''}
   </div>`
  }).join(''):'<p class="muted">暂无历史版本记录。</p>'
  const docHtml=docs.length?docs.map(d=>`<div class="veh-tl-item"><div class="between"><b style="font-size:13.5px">${esc(d.title)}</b><small class="muted">${esc(d.date||today())}</small></div><div class="row" style="gap:6px;margin-top:4px">${tag('KB-'+d.id,'blue')}${tag('v'+(d.v||'1.0'),'teal')}${btn('vehPreviewSrc','查看原文','book-open','link blueText',d.id)}</div></div>`).join(''):'<p class="muted">暂无关联文档更新。</p>'
  return `<div class="veh-drawer-backdrop" data-a="vehCloseDrawer"></div><div class="veh-drawer" role="dialog">
   <div class="veh-drawer-head"><div>${tag('版本与变更记录','blue')}<h3 style="margin:6px 0 0;font-size:16px">${esc(dr.carName)} · 版本历史（当前 v${esc(veh?.v||'1.0')}）</h3></div>${btn('vehCloseDrawer','','x','outline slim')}</div>
   <div class="veh-drawer-body">
    <div class="row wrap" style="gap:6px;margin-bottom:12px">
     ${btn('vehTlTab',`版本历史 (${vers.length})`,'history','chip '+(tlTab==='versions'?'selected':''),'versions')}
     ${btn('vehTlTab',`关联文档更新 (${docs.length})`,'file-text','chip '+(tlTab==='docs'?'selected':''),'docs')}
    </div>
    ${tlTab==='versions'?verHtml:docHtml}
   </div>
   <div class="veh-drawer-foot"><span></span>${btn('vehCloseDrawer','关闭','','outline slim')}</div>
  </div>`
 }
 if(dr.mode==='aiExtract'){
  const tb=dr.tab||'params'
  const trims=dr.trims||[],params=dr.params||[],fcs=dr.fieldCandidates||[],hls=dr.highlights||[],rls=dr.rules||[],cmap=dr.columnMap||[]
  return `<div class="veh-drawer-backdrop" data-a="vehCloseDrawer"></div><div class="veh-drawer" role="dialog">
   <div class="veh-drawer-head"><div>${tag('配置表候选确认','orange')}<h3 style="margin:6px 0 0;font-size:16px">${esc(dr.sourceFile)}</h3><small class="muted">勾选确认后写入车型档案并标记「AI待核」，与完备度和状态预检联动</small></div>${btn('vehCloseDrawer','','x','outline slim')}</div>
   <div class="veh-drawer-body">
    <div class="row wrap" style="gap:6px;margin-bottom:12px">
     ${trims.length?btn('vehAiTab',`版型与列映射 (${trims.length}×${params.length})`,'','chip '+(tb==='params'?'selected':''),'params'):''}
     ${fcs.length?btn('vehAiTab',`档案字段候选 (${fcs.length})`,'','chip '+(tb==='fields'?'selected':''),'fields'):''}
     ${hls.length?btn('vehAiTab',`核心卖点 (${hls.length})`,'','chip '+(tb==='highlights'?'selected':''),'highlights'):''}
     ${rls.length?btn('vehAiTab',`选装互斥规则 (${rls.length})`,'','chip '+(tb==='rules'?'selected':''),'rules'):''}
    </div>
    ${tb==='params'?`
     ${cmap.length?`<div class="subcard" style="margin-bottom:10px;padding:10px 12px"><b style="font-size:12.5px">模板列自动映射</b><div class="row wrap" style="gap:6px;margin-top:6px">${cmap.map(m=>tag(`${m.srcHeader} → ${m.targetLabel} · ${m.confidence}`,'blue')).join('')}</div></div>`:''}
     <label class="row" style="gap:8px;margin-bottom:8px;cursor:pointer"><input type="checkbox" data-k="aiPickTrims" ${dr.pickTrims?'checked':''}><b>写入以下 ${trims.length} 个版型 × ${params.length} 项参数</b></label>
     <div class="row wrap" style="gap:8px;margin-bottom:8px">${trims.map((t,i)=>`<label class="chkchip"><input type="checkbox" data-k="aiPickTrimRow" data-idx="${i}" ${(!Array.isArray(dr.pickTrimRows)||dr.pickTrimRows[i]!==false)?'checked':''}>${esc(t.trim||t.name)}</label>`).join('')}</div>
     <div class="vtm-wrap"><table class="vtm-table"><thead><tr><th>参数项</th>${trims.map(t=>`<th>${esc(t.trim||t.name)}</th>`).join('')}</tr></thead><tbody>${params.map(p=>`<tr><th>${esc(p[0])}</th>${p.slice(1).map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:''}
    ${tb==='fields'?fcs.map((fc,i)=>`<div class="subcard" style="margin-bottom:8px"><label class="row" style="gap:8px;align-items:flex-start;cursor:pointer"><input type="checkbox" data-k="aiPickFld" data-idx="${i}" ${(!Array.isArray(dr.pickFields)||dr.pickFields[i]!==false)?'checked':''} style="margin-top:3px"><div><div class="row wrap" style="gap:6px"><b>${esc(fc.label)}</b>${tag(fc.sourceKey,'gray')}${tag(fc.confidence,'teal')}</div><p style="margin:4px 0 0;font-size:12.5px">${esc(fc.value)}</p></div></label></div>`).join(''):''}
    ${tb==='highlights'?hls.map((h,i)=>`<div class="subcard" style="margin-bottom:8px"><label class="row" style="gap:8px;align-items:flex-start;cursor:pointer"><input type="checkbox" data-k="aiPickHl" data-idx="${i}" ${dr.pickHighlights[i]?'checked':''} style="margin-top:3px"><div><b>${esc(h.q)}</b> ${tag(h.trim,'blue')}<p style="margin:4px 0 0;font-size:12.5px">${esc(h.a)}</p></div></label></div>`).join(''):''}
    ${tb==='rules'?rls.map((r,i)=>`<div class="subcard" style="margin-bottom:8px"><label class="row" style="gap:8px;align-items:flex-start;cursor:pointer"><input type="checkbox" data-k="aiPickRl" data-idx="${i}" ${dr.pickRules[i]?'checked':''} style="margin-top:3px"><div><b>${esc(r.option)}</b><p style="margin:4px 0 0;font-size:12.5px">影响：${esc(r.impact)}</p><small class="muted">互斥：${esc(r.mutex)}</small></div></label></div>`).join(''):''}
   </div>
   <div class="veh-drawer-foot">
    ${btn('vehCloseDrawer','取消','','outline slim')}
    ${btn('vehAiApply','确认写入档案','check','primary slim','')}
   </div>
  </div>`
 }
 // fixed-format 560px right drawer
 const {carName,kind,data,aiSuggestions}=dr
 const {target:veh}=vehWorkObj(carName)
 const trimOpts=['全系',...(veh?.trims||[]).map(t=>t.trim)]
 let formFields=''
 if(kind==='talk_track'){
  formFields=`<div class="twocol">${field('分类',select('cat',['核心卖点','续航与补能','竞品与选型','智驾与安全','价格与商政','交付与维保'],data.cat||'核心卖点'))}${field('适用版型',select('trim',trimOpts,data.trim||'全系'))}</div>
  ${field('客户问题 / 场景 *',input('q',data.q||'','例：选装 20 英寸轮毂续航会掉多少？'))}
  ${field('推荐口播口径 *',area('a',data.a||'','填写可直接对客念出的话术',4))}`
 }else if(kind==='option_rule'){
  formFields=`${field('选装项名称 *',input('option',data.option||'','例：21 英寸高性能胎'))}
  ${field('对续航 / 配置的影响 *',area('impact',data.impact||'','例：CLTC 标称值下降约 45 km',3))}
  ${field('互斥规则（可选）',input('mutex',data.mutex||'','例：与长续航胎互斥'))}`
 }else if(kind==='redline'){
  formFields=`${field('适用场景标签',input('scene',data.scene||'合规必读','例：续航与选装 / 智驾边界'))}
  ${field('合规红线内容 *',area('text',data.text||'','严禁出现的对客表述或承诺',4))}`
 }else if(kind==='service_guide'){
  formFields=`<div class="twocol">${field('规范项标题 *',input('k',data.k||'','例：家充桩安装规范'))}${field('标签',select('st',['标配','交付即用','合规必读','跨代核验','增程专用'],data.st||'标配'))}</div>
  ${field('详细说明 *',area('v',data.v||'','填写周期、功率、备件料号核验要点等',4))}`
 }
 const aiBox=`<div class="vf-ai-box"><div class="between wrap" style="gap:6px"><b style="font-size:12.5px;color:#1d4ed8">${ic('sparkles')} 辅助参考</b>${btn('vehFixedAiFetch','✨ 从知识库提取候选','sparkles','outline slim','')}</div>${aiSuggestions?(aiSuggestions.length?aiSuggestions.map(s=>`<div class="vf-ai-cand"><div class="between"><span class="vf-src-chip">${ic('link-2')} KB-${s.docId} · ${esc(s.docTitle.slice(0,18))}</span></div><div class="muted" style="font-size:12px;margin-top:4px">${esc(s.text)}</div></div>`).join(''):'<small class="muted">暂无匹配文档</small>'):''}</div>`
 return `<div class="veh-drawer-backdrop" data-a="vehCloseDrawer"></div><div class="veh-drawer" role="dialog">
  <div class="veh-drawer-head"><div><h3 style="margin:0;font-size:16px">${dr.itemId?'编辑':'新增'}${esc(VEH_DRAWER_TITLES[kind]||'内容')}</h3><small class="muted">仅「${esc(carName)}」生效 · 固定表单结构</small></div>${btn('vehCloseDrawer','','x','outline slim')}</div>
  <form id="vehFixedForm" data-f="saveVehFixedDrawer" class="veh-drawer-body">
   ${formFields}
   ${aiBox}
   <label class="row" style="gap:8px;align-items:center;margin-top:14px;cursor:pointer;font-size:13px"><input type="checkbox" name="locked" value="1" ${data.locked||kind==='redline'?'checked':''} style="width:auto"><span><b>🔒 防覆盖锁</b>（开启后 AI 重新提取或继承老款时跳过本条）</span></label>
  </form>
  <div class="veh-drawer-foot">
   ${btn('vehCloseDrawer','取消','','outline slim')}
   <button type="submit" form="vehFixedForm" class="primary slim">保存</button>
  </div>
 </div>`
}

// ============================================================
// 模块三：车型详情页（默认纯净查询态 + 单一「维护档案」开关 + 5 个固定 Tab + 精简右侧 2 卡）
// ============================================================
const VEH_TABS=[
 {id:'spec',label:'版型与参数',icon:'gauge'},
 {id:'sell',label:'卖点与话术',icon:'messages-square'},
 {id:'delivery',label:'选装与试驾',icon:'sliders-horizontal'},
 {id:'service',label:'维保与备件',icon:'wrench'},
 {id:'kb',label:'关联知识与 KP',icon:'library-big'},
 {id:'comp',label:'竞品对标',icon:'git-compare-arrows'}
]

function renderVehicleDetail(m,adminMode=false){
 ensureVehicles()
 const liveVeh=vehRecordByName(m)
 const canEditVeh=!!adminMode&&isOwner(),editMode=canEditVeh&&!!view.vehEditMode
 const veh=editMode?ensureVehDraft(liveVeh):liveVeh
 const prof=veh||VEHICLE_PROFILES[m]||VEHICLE_PROFILES[models[0]]
 const metaSource=liveVeh||(typeof vehRecordByName==='function'?vehRecordByName(m):null)||prof||{}
 const metaSpuCode=metaSource.spuCode||prof?.spuCode||'—'
 const metaSyncedAt=metaSource.syncedAt||prof?.syncedAt||'—'
 const vs=editMode
  ? (Array.isArray(veh?.trims)&&veh.trims.length?veh.trims:[{trim:'待录入版型',cltc:'待公布',cond:'等待 AI 提取或手动录入'}]).map(t=>[m,t.trim,prof.bodyType||'纯电轿车',prof.batch||'待更新',t.cltc||'待公布',t.cond||'以官方配置表为准',liveVeh?.docId||0,t])
  : variants.filter(v=>v[0]===m)
 const v0=vs[0]||[m,'待录入版型',prof.bodyType||'纯电轿车',prof.batch||'','待公布','',liveVeh?.docId||0]
 const erev=isErevVeh(veh)
 const ptMeta=typeof powertrainMeta==='function'?powertrainMeta(veh?.powertrain):{label:erev?'增程 EREV':'纯电 BEV',badge:erev?'purple':'blue'}
 const rd=vehicleReadiness(veh||prof)
 const isLegacy=prof.status==='历史保有',isDraft=prof.status==='预热草稿'
 const allModelDocs=live().filter(a=>docMatchesCar(a,m))
 const docTypeFilter=view.modelDocType||'全部'
 const docTypes=['全部',...new Set(allModelDocs.map(a=>a.type).filter(Boolean))]
 const shownDocs=docTypeFilter==='全部'?allModelDocs:allModelDocs.filter(a=>a.type===docTypeFilter)
 const kps=vehicleKpsFor(m)
 const compOnlineList=typeof onlineCompetitorsFor==='function'?onlineCompetitorsFor(m):[]
 const openTickets=(db.tickets||[]).filter(t=>t.state!=='已解决'&&doc(t.doc)&&docMatchesCar(doc(t.doc),m))
 const activeTab=VEH_TABS.some(t=>t.id===view.vehTab)?view.vehTab:'spec'
 const diffOnly=!!view.vehDiffOnly
 const hasRealTrims=Array.isArray(veh?.trims)&&veh.trims.length>0
 const isOffline=prof.status==='已下线'
 const kbMeta=vehKbStatusMeta(prof)
 const catSt=vehCatalogStatus(prof)
 const masterLocked=editMode&&!!veh?.fromCommodityCenter&&hasRealTrims&&!view.vehMasterUnlocked
 const draftDiff=liveVeh?.draft?computeVehDiffs(liveVeh,liveVeh.draft):{diffs:[],level:'none'}
 const hasDraftChanges=draftDiff.diffs.length>0
 const rm=liveVeh?.reviewMeta
 const sr=liveVeh?.scheduledRelease
 const nextV=hasDraftChanges?nextVehVersion(liveVeh.v,draftDiff.level):liveVeh?.v||'1.0'

 // 1. 紧凑顶部身份条（前台纯查阅态 vs 后台治理态彻底分离）
 const inCmp=(view.cmpBar||[]).some(it=>it.model===m)
 const statusBadges=adminMode?[
  rm?.status==='待审核'?tag(`待审核 v${rm.targetV}`,'orange'):'',
  rm?.status==='已退回'?tag('审核退回','red'):'',
  !rm?.status&&hasDraftChanges?tag(`草稿未发 (${draftDiff.diffs.length})`,'purple'):'',
  sr?tag(`定时 v${sr.v} (${sr.scheduledAt})`,'blue'):''
 ].filter(Boolean).join(''):''
 const quickOnlineActs=canEditVeh?[
  isDraft?btn('setVehStatus','上线','circle-check','primary slim',m+'|在售主力'):'',
  isOffline?btn('setVehStatus','重新上线','rotate-ccw','primary slim',m+'|在售主力'):'',
  !isDraft&&!isOffline&&!isLegacy?btn('setVehStatus','设为历史保有','archive','outline slim',m+'|历史保有'):'',
  !isOffline?btn('vehOfflineModal','下线隐藏','eye-off','danger slim',m):''
 ].filter(Boolean).join(''):''
 const heroRightActs=adminMode?`
    ${vehIsVisibleToFrontline(prof)?btn('openModel','前台预览效果 ↗','eye','outline slim',m):''}
    ${rm?.status==='待审核'&&canEditVeh?btn('vehOpenAudit','查看 Diff 并审核','shield-check','primary slim',m):''}
    ${canEditVeh?btn('vehSyncCommodity','同步中台最新参数','refresh-cw','light slim',m):''}
    ${quickOnlineActs}
    ${canEditVeh&&!editMode?btn('vehToggleEditMode',hasDraftChanges?'继续维护草稿':'维护档案','pencil-line','outline slim',''):''}
  `:`
    ${!isOffline?btn('cmpBarToggle',inCmp?'已加入对比':'+ 加入对比','git-compare-arrows',inCmp?'chip selected':'outline slim',`${m}|${v0[1]}`):''}
    ${isOwner()?btn('goVehAdmin','去车型后台管理 ↗','arrow-up-right','outline slim',m):''}
  `
 const hero=`<div class="veh-compact-hero panel">
  <div class="between wrap" style="gap:8px">
   <div class="row wrap" style="gap:8px;align-items:center">
    ${adminMode?btn('openVehAdminModel','返回车型与竞品','arrow-left','outline slim',''):btn('openModel','返回车型库','arrow-left','outline slim','')}
    <h2 style="margin:0;font-size:19px">${esc(m)}</h2>
    ${adminMode?`<button type="button" class="veh-ver-pill" data-a="vehOpenTimeline" data-v="${esc(m)}" title="点击查看版本历史与回滚">${ic('history',12)} v${esc(liveVeh?.v||'1.0')}</button>`:`<span class="tag gray" style="font-size:11px">v${esc(liveVeh?.v||'1.0')}</span>`}
    ${tag(ptMeta.label,ptMeta.badge||'blue')}
    ${adminMode?tag('中台：'+catSt,catSt==='在售'?'blue':catSt==='停售'?'gray':'purple'):''}
    ${!adminMode&&catSt==='停售'?tag('停售','gray'):''}
    ${adminMode?tag('知识库：'+kbMeta.short,kbMeta.color):tag(isLegacy?'历史保有':'在售主力',isLegacy?'orange':'teal')}
    ${statusBadges}
    <small class="muted">${esc(prof.spuCode||metaSource.spuCode||'')} · ${esc(prof.gen)}${prof.priceRange?' · '+esc(prof.priceRange):''}</small>
   </div>
   <div class="row wrap" style="gap:6px">${heroRightActs}</div>
  </div>
  <p class="veh-compact-sub">${prof.tagline?`<b>一句话定位：</b>${esc(prof.tagline)}`:`<span class="muted">尚未填写一句话定位</span>`}${prof.targetUsers?` · <b>适用：</b>${esc(prof.targetUsers)}`:''}</p>
  ${isOffline?`<div class="warn" style="margin-top:8px;padding:7px 11px;font-size:12.5px"><b>🚫 当前车型已下线隐藏</b>（一线车型库、多车对比与 AI 推荐不可见）· 原因：${esc(prof.offlineReason||'运营下线')} · ${esc(prof.offlineAt||'')}</div>`:''}
 </div>`

 // 1.5 定时生效排期条 / 审核退回提示条（仅后台维护态显示）
 const schedBanner=adminMode&&sr?`<div class="veh-sched-bar"><span><b>⏰ 定时生效排期：</b>v${esc(sr.v)} 已过审，将于 <b>${esc(sr.scheduledAt)}</b> 自动覆盖线上版本（${esc(sr.note||'口径更新')}）</span>${canEditVeh?btn('vehApplyScheduledNow','立即提前生效','zap','outline slim',m):''}</div>`:''
 const rejectBanner=adminMode&&rm?.status==='已退回'&&canEditVeh?`<div class="veh-reject-bar"><span><b>⚠️ 审核退回（v${esc(rm.targetV)}）：</b>${esc(rm.rejectReason||'请复核改动口径')}</span>${!editMode?btn('vehToggleEditMode','继续修改草稿','pencil-line','outline slim',''):''}</div>`:''

 // 2. 维护态状态条（草稿隔离 + 结构化 Diff + 分级发布/提审）
 const maintBanner=editMode?`<div class="veh-maint-banner">
  <div class="row wrap" style="gap:8px;align-items:center"><b>${ic('pencil-line')} 维护模式（草稿态）</b><small>线上查询态仍保持 v${esc(liveVeh?.v||'1.0')}，${hasDraftChanges?`已有 <b>${draftDiff.diffs.length}</b> 处未发布改动`:'暂未产生改动'}</small>${hasDraftChanges?btn('vehOpenDiff','查看 Diff','git-compare-arrows','light slim',m):''}</div>
  <div class="row wrap" style="gap:6px">
   ${btn('vehReadinessModal',`档案完备度 ${rd.done}/${rd.total}`,'clipboard-check','outline slim',m)}
   ${btn('vehAiUpload','✨ AI 批量补全','sparkles','light slim',m)}
   ${btn('vehEditBase','编辑车型主档','settings-2','outline slim',m)}
   ${hasDraftChanges?btn('vehDiscardDraft','放弃草稿','trash-2','outline slim',m):''}
   ${btn('vehSaveDraftExit',hasDraftChanges?'暂存并退出':'退出维护','save','outline slim',m)}
   ${hasDraftChanges?btn('vehOpenPublish',draftDiff.level==='major'?`提交审核 v${nextV}`:`发布生效 v${nextV}`,'send','primary slim',m):''}
  </div>
 </div>`:''

 // 3. 冷启动引导条（维护态 + 无版型或完备度 < 60%）
 const showCold=editMode&&!view.vehColdDismissed&&(!hasRealTrims||rd.pct<60)
 const coldBanner=showCold?`<div class="veh-cold-banner">
  <div class="between wrap" style="gap:10px">
   <div>
    <b style="font-size:14px;color:#9a3412">冷启动快速建档</b>
    <p style="margin:3px 0 0;font-size:12.5px;color:#7c2d12">当前车型参数尚未完善，可选择上传配置表 AI 提取或从老款按模块继承。</p>
   </div>
   <div class="row wrap" style="gap:8px">
    ${btn('vehAiUpload','✨ 上传配置表 AI 建档','sparkles','primary slim',m)}
    ${btn('vehInheritOpen','从老款继承','copy','outline slim',m)}
    ${btn('vehDismissCold','','x','soft slim','')}
   </div>
  </div>
 </div>`:''

 // 4. 「设当前」全局版型聚焦条
 const focused=focusCar()
 const focusedTrim=focused&&focused[0]===m?focused[1]:''
 const focusBar=focusedTrim?`<div class="veh-focus-bar">
  <span><b>当前聚焦版型：</b>${esc(focusedTrim)}（${esc(focused[4]||'')} · ${esc(focused[5]||'')}）</span>
  <div class="row" style="gap:6px">
   <select data-k="vehFocusTrimPick" style="padding:3px 8px;font-size:12px">${vs.map(x=>`<option value="${variants.indexOf(x)}" ${x[1]===focusedTrim?'selected':''}>切换：${esc(x[1])}</option>`).join('')}</select>
   ${btn('vehClearFocus','恢复全系视角','x','outline slim','')}
  </div>
 </div>`:''

 // 5. 5 个固定 Tab
 const tabBar=`<div class="veh-tab-bar">${VEH_TABS.map(tb=>{
  let cnt=''
  if(tb.id==='spec')cnt=` (${veh?.trims?.length||0})`
  else if(tb.id==='kb')cnt=` (${allModelDocs.length})`
  else if(tb.id==='comp')cnt=` (${compOnlineList.length})`
  return `<button type="button" class="veh-tab-btn ${activeTab===tb.id?'active':''}" data-a="vehTab" data-v="${tb.id}">${ic(tb.icon)}<span>${esc(tb.label)}${cnt}</span></button>`
 }).join('')}</div>`

 // 6. Tab 主内容（彻底删除重复平铺的三电/智驾/快充关键指标卡）
 let tabContent=''
 if(activeTab==='spec'){
  if(!hasRealTrims){
   tabContent=`<div class="panel"><div class="empty"><b>尚未录入版型参数</b><p class="muted">${editMode?'点击上方「✨ 上传配置表 AI 建档」或下方按钮新增版型。':'请等待运营人员完善本车版型与参数。'}</p>${editMode?row(btn('vehAddTrim','新增版型','plus','primary slim',m),btn('vehExcelPaste','Excel 粘贴导入','table','outline slim',m)):''}</div></div>`
  }else{
   const groups=buildTransposedSpecGroups(veh,vs)
   const TRIM_STATE_CORNER_KEYS=new Set(['adas','chassis','seatVent','seatVentRear','seatMaterial','voltage','hv_platform','battery','batterySpec','optImpact','comfort_opts','comfort_zero_gravity','comfort_fridge','aero_brake','aero_wing','drive'])
   const showTrimStateCtl=r=>r.isCustom||TRIM_STATE_CORNER_KEYS.has(TRIM_COL_ALIAS[r.key]||r.key)
   const openMap=view.vehSpecOpen||{}
   let totalRows=0,hiddenSame=0
   const groupHtml=groups.map(g=>{
    const rowsHtml=[]
    g.rows.forEach(r=>{
     totalRows++
     const valsText=r.vals.map(c=>`${c.v}|${c.st||''}`)
     const allSame=r.vals.length>1&&new Set(valsText).size===1
     if(!editMode&&diffOnly&&allSame){hiddenSame++;return}
     const calloutBtn=r.callout?`<button type="button" class="veh-callout-btn" data-a="vehOpenCallout" data-v="${esc(m)}|${esc(r.k)}|${esc(r.callout.talk||'')}|${esc(r.callout.redline||'')}|${r.callout.docId||0}" title="查看推荐话术与红线">${r.callout.redline?'<i class="rl-dot"></i>':''}口径</button>`:''
     const diffTag=!allSame&&r.vals.length>1&&!diffOnly?'<span class="veh-diff-pill">差异</span>':''
     rowsHtml.push(`<tr class="${!allSame&&r.vals.length>1?'veh-diff-row':''}">
      <th class="vtm-sticky-col"><div class="between" style="gap:4px"><span>${esc(r.k)}${diffTag}</span>${calloutBtn}</div></th>
      ${r.vals.map(c=>{
       const isFoc=focusedTrim===c.trim
       if(editMode&&!masterLocked){
        const cellKey=`${m}|${c.trim}|${r.key}`
        const isStatus=r.key==='trimStatus'
        const hideApplyAll=r.key==='price'||r.key==='name'||r.key==='trim'
        const statusOpts=['在售','预售','停售']
        if(isStatus&&c.v&&!statusOpts.includes(c.v))statusOpts.push(c.v)
        return `<td class="${isFoc?'vtm-focus-col':''}">
         ${isStatus
          ?`<select class="vtm-inline-inp" data-veh-cell="${esc(cellKey)}">${statusOpts.map(s=>`<option value="${esc(s)}" ${c.v===s?'selected':''}>${esc(s)}</option>`).join('')}</select>`
          :`<input class="vtm-inline-inp" data-veh-cell="${esc(cellKey)}" value="${esc(c.v||'')}">`}
         ${(!isStatus&&showTrimStateCtl(r))?`<select class="vtm-inline-st" data-veh-st="${esc(cellKey)}">${['','标配','选配','交付即用','后续OTA','未公布'].map(s=>`<option value="${s}" ${c.st===s?'selected':''}>${s||'配置角标'}</option>`).join('')}</select>`:''}
         ${hideApplyAll?'':`<button type="button" class="vtm-apply-all" data-a="vehApplyTrimFieldAll" data-v="${esc(cellKey)}" title="将「${esc(c.trim)}」的该值应用到全系版型">应用到全系版型</button>`}
        </td>`
       }
       if(r.key==='trimStatus'){
        return `<td class="${isFoc?'vtm-focus-col':''}">${tag(c.v||'—',c.v==='在售'?'teal':c.v==='预售'?'orange':(c.v==='停售'||c.v==='已停售')?'gray':'blue')}</td>`
       }
       return `<td class="${c.em?'vtm-em':''} ${isFoc?'vtm-focus-col':''}"><span>${esc(c.v)}</span> ${c.st?`<span class="tag gray" style="font-size:10px;padding:0 5px">${esc(c.st)}</span>`:''}</td>`
      }).join('')}
     </tr>`)
    })
    if(!rowsHtml.length)return ''
    const isOpen=editMode?true:(openMap[g.id]!==undefined?!!openMap[g.id]:true)
    return `<tr class="vtm-group-row"><td colspan="${vs.length+1}"><button type="button" class="vtm-group-btn" data-a="vehToggleSpecGrp" data-v="${g.id}|${isOpen?0:1}">${ic(isOpen?'chevron-down':'chevron-right')} <b>${esc(g.title)}</b> <small class="muted">(${rowsHtml.length} 项)</small></button></td></tr>`+(isOpen?rowsHtml.join(''):'')
   }).join('')
   const seriesPriceText=veh?.priceManual?(veh.priceRange||'待定价'):(computeVehiclePriceRange(veh,{forceAuto:true})||veh?.priceRange||'待定价')
   const seriesBand=`<div class="veh-series-band" data-scope="series">
    <div class="between wrap" style="gap:8px;align-items:center">
     <div class="row wrap" style="gap:6px;align-items:center"><span class="veh-scope-tag">车系共性 · series</span>${tag('指导价区间只读自动汇总','blue')}</div>
     <small class="muted">代际 / 动力形式 / 车身形态 / 资料批次 / 定位 / 适用人群为车系共性字段</small>
    </div>
    <div class="veh-series-grid">
     <span><small>代际与年款</small><b>${esc(prof.gen||'—')}</b></span>
     <span><small>动力形式</small><b>${esc(ptMeta.label)}</b></span>
     <span><small>车身形态</small><b>${esc(prof.bodyType||'—')}</b></span>
     <span><small>资料批次</small><b>${esc(prof.batch||'—')}</b></span>
     <span><small>一句话定位</small><b>${esc(prof.tagline||'—')}</b></span>
     <span><small>适用人群</small><b>${esc(prof.targetUsers||'—')}</b></span>
     <span><small>指导价区间（自动汇总）</small><b class="veh-series-price">${esc(seriesPriceText)}</b></span>
    </div>
    <div class="veh-series-divider"><span class="veh-scope-tag is-trim">按版型配置 · trim</span><small class="muted">${vs.length} 个版型 · 价格 / 销售状态 / 电压 / 快充 / 智驾 / 座椅逐版型独立</small></div>
   </div>`
   const masterLayerBanner=adminMode?`<div class="veh-layer-bar is-master"><div class="row wrap" style="gap:6px;align-items:center">${tag('商品中台主数据层 · 只读同步','blue')}<small class="muted">SPU ${esc(metaSpuCode)} · 上次同步 ${esc(metaSyncedAt)} · 参数行旁「口径」气泡属于一线作战运营层（同步不覆盖）</small></div>${editMode?`<div class="row wrap" style="gap:6px">${btn('vehToggleMasterUnlock',masterLocked?'临时校准参数':'锁定中台只读','lock-keyhole','outline slim','')}${btn('vehToggleLegacyTools',view.vehShowLegacyTools?'收起补录工具':'参数补录与中台映射','sliders-horizontal','light slim','')}</div>`:''}</div>`:''
   const syncDiffStrip=adminMode&&(prof.lastSyncDiffs||[]).length?`<div class="summary" style="margin:0 0 10px;padding:9px 12px;background:#f0fdf4;border-color:#bbf7d0"><b style="color:#166534;font-size:12.5px">✨ 最近一次商品中台同步变更（${esc(prof.syncedAt||metaSyncedAt||'')}）</b><p style="margin:4px 0 0;font-size:12.5px">${prof.lastSyncDiffs.map(d=>`${esc(d.scope)} · ${esc(d.field)}：<s>${esc(d.oldVal)}</s> → <b>${esc(d.newVal)}</b>`).join('；')}</p></div>`:''
   const legacyToolsStrip=editMode&&(view.vehShowLegacyTools||!veh?.fromCommodityCenter||!hasRealTrims)?`<div class="subcard" style="margin:0 0 10px;padding:8px 12px;background:#f8fafc"><div class="between wrap" style="gap:8px"><small class="muted">参数补录与中台映射（适用于中台尚未同步的选装/临时校准）</small><div class="row wrap" style="gap:6px">${btn('vehAddTrim','新增版型','plus','outline slim',m)}${btn('vehExcelPaste','Excel 粘贴导入','table','outline slim',m)}${btn('vehAddCustomRow','添加本车专属参数','plus','light slim',m)}</div></div></div>`:''
   const trimFlagBanner=veh.reviewFlags?.trims?`<div class="veh-flag-bar between"><span><span class="veh-flag-badge ${veh.reviewFlags.trims==='ai'?'is-ai':'is-inh'}">${veh.reviewFlags.trims==='ai'?'AI待核':'继承待核'}</span> 版型矩阵由${veh.reviewFlags.trims==='ai'?' AI 抽取':'老款继承'}生成，请核对数据准确性。</span>${canEditVeh?btn('vehConfirmFlag','确认无误','check','outline slim',`${m}|trims`):''}</div>`:''
   const sameBanner=!editMode&&diffOnly&&hiddenSame?`<div class="vf-same-strip between wrap" style="gap:8px"><span><b>✓ 已隐藏 ${hiddenSame} 项全系一致参数</b>（共 ${totalRows} 项参数）</span>${btn('vehToggleDiffOnly','展开全部参数','','link blueText','')}</div>`:''
   const headTools=editMode
    ? row(btn('vehSyncCommodity','同步中台参数','refresh-cw','light slim',m),btn('vehExcelPaste','Excel 粘贴导入','table','outline slim',m))
    : btn('vehToggleDiffOnly',diffOnly?'仅看版型差异：已开启':'仅看版型差异','list-filter','chip '+(diffOnly?'selected':''),'')
   tabContent=section(`版型与官方参数矩阵（${vs.length} 个版型 × ${totalRows} 项参数）`,
    seriesBand+masterLayerBanner+syncDiffStrip+legacyToolsStrip+trimFlagBanner+sameBanner+
    `<div class="vtm-wrap"><table class="vtm-table"><thead><tr><th class="vtm-sticky-col vtm-corner">配置参数</th>${vs.map(x=>{
     const idx=variants.indexOf(x),isFoc=focusedTrim===x[1]
     const tFlag=veh.reviewFlags?.['trim:'+x[1]]
     const headTrimObj=(veh?.trims||[]).find(t=>(t.trim||t.name)===x[1])||{}
     const headPrice=getTrimFieldText(veh,headTrimObj,'price')||'—'
     const headStatus=getTrimFieldText(veh,headTrimObj,'trimStatus')||trimStatusOf(veh,headTrimObj)
     const headStatusColor=headStatus==='在售'?'teal':headStatus==='预售'?'orange':(headStatus==='停售'||headStatus==='已停售')?'gray':'blue'
     return `<th class="vtm-head-col ${isFoc?'vtm-focus-col':''}">
      <div class="between" style="gap:4px">
       <b>${esc(x[1])}${tFlag?` <span class="veh-flag-badge is-ai">AI待核</span>`:''}</b>
       ${editMode&&!masterLocked?`<div class="row" style="gap:2px">${btn('vehDupTrim','','copy','soft slim',`${m}|${x[1]}`)}${btn('vehDelTrim','','trash-2','soft slim',`${m}|${x[1]}`)}</div>`:btn('useVariant',isFoc?'聚焦中':'设当前','','chip '+(isFoc?'selected':''),idx)}
      </div>
      <div class="vtm-head-meta"><span class="vtm-head-price">${esc(headPrice)}</span>${tag(headStatus,headStatusColor)}</div>
      <small class="muted">${available(x)?esc(x[4]):'未公布'}</small>
     </th>`
    }).join('')}</tr></thead><tbody>${groupHtml}</tbody></table></div>`+citeLinks(v0[6])+renderVehicleLayerPanel(liveVeh,m,adminMode),
    headTools
   )
  }
 }else if(activeTab==='sell'){
  const allQa=buildCategorizedObjections(veh)
  const cats=['全部',...new Set(allQa.map(x=>x.cat))]
  const curCat=view.vehQaCat||'全部'
  const qStr=(view.vehQaQuery||'').trim().toLowerCase()
  const filtered=allQa.filter(x=>(curCat==='全部'||x.cat===curCat)&&(!qStr||(x.q+' '+x.a+' '+x.cat).toLowerCase().includes(qStr)))
  if(focusedTrim)filtered.sort((a,b)=>(b.trim===focusedTrim?1:0)-(a.trim===focusedTrim?1:0))
  const openQa=view.vehQaOpen||{}
  const qaHtml=filtered.length?filtered.map((item,idx)=>{
   const key='qa-'+idx+'-'+item.q.slice(0,8)
   const isOpen=openQa[key]!==undefined?!!openQa[key]:(idx<3)
   const matchTrim=focusedTrim&&(item.trim===focusedTrim||item.trim==='全系')
   return `<div class="vf-qa-acc ${isOpen?'open':''} ${matchTrim&&item.trim===focusedTrim?'veh-trim-hit':''}">
    <div class="vf-qa-acc-head" data-a="vehToggleQa" data-v="${esc(key)}|${isOpen?0:1}">
     <div class="row wrap" style="gap:6px;align-items:center">${ic(isOpen?'chevron-down':'chevron-right')}${tag(item.cat,'blue')}${tag(item.trim||'全系','gray')}${item.aiPending?'<span class="veh-flag-badge is-ai">AI待核</span>':''}<b style="font-size:13.5px;color:#0f172a">${esc(item.q)}</b></div>
     <div class="row" style="gap:6px">
      ${editMode&&item.id?btn('vehFixedDrawer','编辑','pencil-line','outline slim',`${m}|talk_track|${item.id}`):''}
      ${btn('copy','复制话术','copy','link blueText',`问：${item.q}\n答：${item.a}`)}
     </div>
    </div>
    ${isOpen?`<div class="vf-qa-acc-body"><div class="vf-qa-full">${esc(item.a)}</div></div>`:''}
   </div>`
  }).join(''):'<div class="subcard"><span class="muted">暂无匹配话术</span></div>'
  tabContent=section('核心卖点与话术攻防',
   `<div class="summary" style="margin-bottom:12px"><b>核心卖点主口径</b><p style="margin-top:4px">${esc(prof.sales?.highlights||'待补充')}</p></div>`+
   `<div class="between wrap" style="gap:8px;margin-bottom:10px"><div class="row wrap" style="gap:6px">${cats.map(c=>btn('vehQaCat',c,'','chip '+(curCat===c?'selected':''),c)).join('')}</div><form data-f="vehQaSearch" class="row" style="gap:6px"><input name="q" value="${esc(view.vehQaQuery||'')}" placeholder="快搜异议关键词…" style="width:200px;padding:5px 10px;font-size:12.5px"><button type="submit" class="outline slim">搜</button></form></div>`+
   `<div class="vf-qa-list">${qaHtml}</div>`,
   editMode?btn('vehFixedDrawer','新增话术卡','plus','primary slim',`${m}|talk_track|`):''
  )
 }else if(activeTab==='delivery'){
  const rules=buildOptionRules(veh)
  const tdRows=[
   {k:'试驾安全合规红线',v:prof.testdrive?.redline||'严格落实三核一签，严禁口播自动驾驶',st:'合规必读'},
   {k:'推荐试驾路线提示',v:prof.testdrive?.routeTips||'按门店报备合规试驾路线执行',st:'路线规范'},
   {k:'核心演示体验重点',v:prof.testdrive?.demoFocus||'重点体验底盘滤震、座舱交互与安全辅助边界',st:'体验重点'}
  ]
  tabContent=section('选装影响与互斥规则',
   `<div class="vf-kv">${rules.map(r=>`<div class="vf-kv-row" style="grid-template-columns:180px 1fr auto"><span class="vf-kv-k">${esc(r.option)} ${r.aiPending?'<span class="veh-flag-badge is-ai">AI待核</span>':''}</span><span class="vf-kv-v">${esc(r.impact)}${r.mutex?` <small class="muted">（互斥：${esc(r.mutex)}）</small>`:''}</span><span class="vf-kv-st">${editMode&&r.id?.startsWith('or-')?btn('vehFixedDrawer','编辑','pencil-line','outline slim',`${m}|option_rule|${r.id}`):''}</span></div>`).join('')}</div>`,
   editMode?btn('vehFixedDrawer','新增选装规则','plus','primary slim',`${m}|option_rule|`):''
  )+
  section('试驾合规与演示重点',
   `<div class="vf-kv">${tdRows.map(r=>`<div class="vf-kv-row"><span class="vf-kv-k">${esc(r.k)}</span><span class="vf-kv-v">${esc(r.v)}</span><span class="vf-kv-st"><span class="tag gray" style="font-size:10.5px">${esc(r.st)}</span></span></div>`).join('')}</div>`
  )
 }else if(activeTab==='service'){
  const rows=[
   {k:erev?'增程器机油/三电保养':'首保与常规保养周期',v:prof.service?.firstMaint||'待补充',st:erev?'油电分列':'标配'},
   {k:'补能与家充适配',v:prof.power?.charging||'支持主流超充与 7kW/11kW 官方家用充电桩',st:'交付即用'},
   {k:'低温与冬季口径',v:prof.power?.winterTip||'待补充',st:'合规必读'},
   {k:'整车与核心质保边界',v:prof.service?.warranty||'待补充',st:'合规必读'},
   {k:'备件与跨代通用性',v:prof.service?.partsNote||'待补充',st:'跨代核验'},
   ...(veh?.extraServiceGuides||[])
  ]
  tabContent=section('维保规范、补能与备件说明',
   `<div class="vf-kv">${rows.map(r=>`<div class="vf-kv-row"><span class="vf-kv-k">${esc(r.k)}</span><span class="vf-kv-v">${esc(r.v)}</span><span class="vf-kv-st">${r.id&&editMode?btn('vehFixedDrawer','编辑','pencil-line','outline slim',`${m}|service_guide|${r.id}`):`<span class="tag gray" style="font-size:10.5px">${esc(r.st||'')}</span>`}</span></div>`).join('')}</div>`,
   row(go('trouble','服务排查','wrench','light slim'),editMode?btn('vehFixedDrawer','新增维保规范','plus','primary slim',`${m}|service_guide|`):'')
  )
 }else if(activeTab==='kb'){
  tabContent=section(`关联知识文档（${shownDocs.length} / ${allModelDocs.length}）`,
   `<div class="between wrap" style="margin-bottom:10px;gap:8px"><div class="row wrap" style="gap:6px">${docTypes.map(t=>btn('setModelDocType',t,'','chip '+(docTypeFilter===t?'selected':''),t)).join('')}</div>${btn('modelDocs','去知识中心筛选 →','','link blueText',m)}</div>`+
   (shownDocs.length?listDocs(shownDocs.slice(0,8)):empty('该分类下暂无关联知识'))
  )+
  section('近期生效口径变更时间线',
   allModelDocs.slice(0,5).map(d=>`<div class="veh-tl-item"><div class="between"><button type="button" class="link" data-a="vehPreviewSrc" data-v="${d.id}" style="font-weight:600;text-align:left">${esc(d.title)}</button><small class="muted">v${esc(d.v||'1.0')} · ${esc(d.date||'')}</small></div></div>`).join('')||'<p class="muted">暂无变更</p>'
  )+
  `<div class="twocol">`+
   section(`主知识点 (KP · ${kps.length})`,kps.length?kps.map(k=>`<div class="record"><div><div class="row wrap" style="gap:6px">${tag(k.id,'purple')}<b>${esc(k.name)}</b></div></div>${btn('openKp','进入','arrow-up-right','outline slim',k.id)}</div>`).join(''):'<p class="muted">暂无关联 KP</p>')+
   section(`待处理纠错 (${openTickets.length})`,openTickets.length?openTickets.slice(0,4).map(t=>`<div class="record"><div>${tag(t.state,'orange')} <b>${esc(doc(t.doc)?.title||'文档')}</b><p style="font-size:12.5px;margin-top:4px">${esc(t.msg)}</p></div>${btn('vehPreviewSrc','核对','eye','outline slim',t.doc)}</div>`).join(''):'<p class="muted">无未关闭纠错。</p>')+
  `</div>`
 }else if(activeTab==='comp'){
  tabContent=renderVehicleCompTab(m,veh,v0,compOnlineList)
 }

 // 7. 瘦身右侧吸顶栏（改为 div 避免移动端命中全局 aside 宽度塌缩，且移动端置顶红线卡）
 const redlines=buildVehicleRedlines(veh)
 const showAllRed=!!view.vehShowAllRedlines
 const shownRedlines=showAllRed?redlines:redlines.slice(0,3)
 const rightRail=`<div class="veh-rail">
  <div class="veh-rail-card veh-rail-redline">
   <div class="between" style="margin-bottom:6px;gap:6px"><b style="color:#991b1b;font-size:13.5px;white-space:nowrap">🚨 风控与商政（运营层）</b>${editMode?btn('vehFixedDrawer','新增红线','plus','outline slim',`${m}|redline|`):''}</div>
   <div class="veh-policy-strip"><b>当期商政：</b>${esc(prof.sales?.policyHint||'请核对当月官方有效权益')}</div>
   <div style="font-size:12px;font-weight:700;color:#991b1b;margin:8px 0 6px">本车合规红线（${redlines.length}）</div>
   <div class="veh-rl-list">${shownRedlines.map((r,idx)=>{
    const exp=view['vehRlExp_'+idx]
    return `<div class="veh-rl-item" data-a="vehToggleRlItem" data-v="${idx}" style="cursor:pointer"><div class="between"><span class="tag red" style="font-size:10px;padding:1px 6px">${esc(r.scene)}</span><small class="muted">${exp?'收起':'展开'}</small></div>${exp?`<p>${esc(r.text)}</p>`:`<p class="veh-rl-clamp">${esc(r.text)}</p>`}</div>`
   }).join('')}</div>
   ${redlines.length>3?`<button type="button" class="link" data-a="vehToggleAllRedlines" style="font-size:12px;color:#b91c1c;font-weight:600;margin-top:6px">${showAllRed?'收起红线 ▲':`展开全部 ${redlines.length} 条 ▼`}</button>`:''}
  </div>
  <div class="veh-rail-card veh-rail-tools-card">
   <b style="display:block;font-size:13.5px;margin-bottom:8px">⚡ 快捷工具</b>
   <div class="veh-rail-tools">
    ${go('coach','AI 情景陪练','messages-square','outline slim')}
    ${btn('fb','提交口径纠错','message-square-plus','light slim',prof.docId||'')}
   </div>
  </div>
 </div>`

 return hero+schedBanner+rejectBanner+maintBanner+coldBanner+focusBar+`<div class="veh-layout"><div class="veh-main">${tabBar+tabContent}</div>${rightRail}</div>`+(adminMode?renderVehDrawerHtml():renderVehCmpBar())
}

// ============================================================
// 模块一：车型库列表页（3 层卡片 + 参数级检索高亮 + 底部常驻对比栏 + 模板设置入口）
// ============================================================
function findParamHit(veh,q){
 if(!q)return ''
 const trims=veh?.trims||[]
 for(const t of trims){
  for(const [k,v] of Object.entries(t)){
   if(k==='trim'||k.endsWith('_st'))continue
   if(String(v||'').toLowerCase().includes(q))return `${t.trim} · ${v}`
  }
 }
 for(const cr of (veh?.customSpecRows||[])){
  for(const [tn,v] of Object.entries(cr.vals||{})){
   if(String(v||'').toLowerCase().includes(q))return `${tn} · ${cr.label}：${v}`
  }
 }
 return ''
}

function renderVehCmpBar(){
 const bar=view.cmpBar||[]
 if(!bar.length)return ''
 return `<div class="veh-cmp-bar">
  <div class="veh-cmp-items">
   <b style="font-size:13px;white-space:nowrap">已选对比 (${bar.length}/4)</b>
   ${bar.map((it,idx)=>{
    const veh=vehRecordByName(it.model)
    const tList=(veh?.trims||[]).map(t=>t.trim)
    return `<div class="veh-cmp-chip">
     <b>${esc(it.model)}</b>
     <select data-k="cmpBarTrim" data-idx="${idx}">${tList.map(tn=>`<option value="${esc(tn)}" ${tn===it.trim?'selected':''}>${esc(tn)}</option>`).join('')}</select>
     <button type="button" data-a="cmpBarRemove" data-v="${idx}" title="移除">×</button>
    </div>`
   }).join('')}
  </div>
  <div class="row" style="gap:8px">
   ${btn('cmpBarClear','清空','','outline slim','')}
   ${btn('cmpBarGo','开始差异对比','git-compare-arrows','primary slim','')}
  </div>
 </div>`
}

function catalog(){
 ensureVehicles()
 if(view.modelId&&VEHICLE_PROFILES[view.modelId]){
  if(!vehIsVisibleToFrontline(VEHICLE_PROFILES[view.modelId])){delete view.modelId}
  else return renderVehicleDetail(view.modelId,false)
 }
 const ptFilter=view.modelPt||'all'
 const q=(view.modelQuery||'').trim().toLowerCase()
 const visibleModels=models.filter(m=>vehIsVisibleToFrontline(VEHICLE_PROFILES[m]))
 const ptList=(typeof ensureDicts==='function'?ensureDicts().powertrainTypes:[]).filter(x=>x.enabled!==false)
 const ptIdOf=m=>{const veh=vehRecordByName(m);return typeof powertrainMeta==='function'?powertrainMeta(veh?.powertrain).id:(isErevVeh(veh)?'erev':'bev')}

 const hitMap={}
 const list=visibleModels.filter(m=>{
  const p=VEHICLE_PROFILES[m],veh=vehRecordByName(m)
  if(ptFilter!=='all'&&ptIdOf(m)!==ptFilter)return false
  if(!q)return true
  const baseMatch=(m+' '+(p?.spuCode||'')+' '+(p?.gen||'')+' '+(p?.tagline||'')+' '+(veh?.trims||[]).map(t=>t.trim).join(' ')).toLowerCase().includes(q)
  const pHit=findParamHit(veh,q)
  if(pHit)hitMap[m]=pHit
  return baseMatch||!!pHit
 })
 const activeList=list.filter(m=>VEHICLE_PROFILES[m]?.status==='在售主力')
 const legacyList=list.filter(m=>VEHICLE_PROFILES[m]?.status==='历史保有')
 const showLegacy=!!view.showLegacyModels

 const renderCard=(m)=>{
  const vs=variants.filter(v=>v[0]==m),p=VEHICLE_PROFILES[m],veh=vehRecordByName(m)
  const erev=isErevVeh(veh),ice=isIceVeh(veh),isLeg=p?.status==='历史保有'
  const ptMeta=typeof powertrainMeta==='function'?powertrainMeta(veh?.powertrain):{label:erev?'增程 EREV':'纯电 BEV',badge:erev?'purple':'blue'}
  const docCount=live().filter(a=>docMatchesCar(a,m)).length
  const kpCount=vehicleKpsFor(m).length
  const t0=(veh?.trims||[])[0]?.trim||'标准版'
  const checked=(view.cmpBar||[]).some(it=>it.model===m)
  const pHit=hitMap[m]
  return `<section class="panel veh-card-3l ${isLeg?'is-legacy':''}">
   <div class="between wrap" style="gap:6px">
    <div class="row wrap" style="gap:6px;align-items:center">
     <h2 style="margin:0;font-size:17px">${esc(m)}</h2>
     <span class="tag gray" style="font-size:10.5px">v${esc(veh?.v||'1.0')}</span>
     ${tag(ptMeta.label,ptMeta.badge||'blue')}
     ${tag(isLeg?'历史保有':'在售主力',isLeg?'orange':'teal')}
    </div>
    <label class="veh-cmp-chk ${checked?'on':''}"><input type="checkbox" data-k="cmpBarChk" data-model="${esc(m)}" data-trim="${esc(t0)}" ${checked?'checked':''}><span>对比</span></label>
   </div>
   <div class="row wrap" style="gap:8px;margin-top:3px"><small class="muted">${esc(p?.gen||'')}${p?.priceRange?' · '+esc(p.priceRange):''}</small></div>
   <div class="veh-trim-compact">
    ${vs.slice(0,4).map(x=>{
     const tObj=x[7]||{}
     const midVal=ice?(tObj.fuelCons||tObj.wltcFuel||x[4]):erev?`${tObj.cltc||x[4]}${tObj.combCltc?' / '+tObj.combCltc:''}`:x[4]
     const diffTag=tObj.drive||(/800V/i.test(tObj.battery||'')?'800V':'')
     return `<div class="veh-trim-line"><b>${esc(x[1])}</b><span>${esc(midVal||'待公布')}</span><small class="muted">${esc(diffTag)}</small></div>`
    }).join('')||'<div class="muted" style="font-size:12.5px">暂无已发布版型参数</div>'}
   </div>
   ${pHit?`<div class="veh-param-hit">命中参数：<b>${esc(pHit)}</b></div>`:''}
   <div class="veh-card-foot">
    <small class="muted">知识 ${docCount} · 知识点 ${kpCount}</small>
    <div class="row wrap" style="gap:6px">
     ${btn('vehQuickRedline','速查红线','triangle-alert','outline slim',m)}
     ${btn('openModel','进入档案 →','','primary slim',m)}
    </div>
   </div>
  </section>`
 }

 const ptChips=[['all',`全部 (${visibleModels.length})`],...ptList.map(pt=>[pt.id,`${pt.label} (${visibleModels.filter(m=>ptIdOf(m)===pt.id).length})`])]

 return pageHead('车型库','一线纯查阅车型库：快速查参数、对比版型差异、核对卖点话术与合规红线。',
  isOwner()?btn('goVehAdmin','去车型后台管理','arrow-up-right','outline slim',''):''
 )+
 `<div class="panel" style="padding:12px 16px;margin-bottom:14px">
  <div class="between wrap" style="gap:10px">
   <div class="row wrap" style="gap:6px;align-items:center">
    <small class="muted" style="font-weight:600">动力：</small>
    ${ptChips.map(([k,lbl])=>btn('setModelPt',lbl,'','chip '+(ptFilter===k?'selected':''),k)).join('')}
   </div>
   <form data-f="modelSearch" class="row veh-search-form" style="gap:6px"><input name="q" value="${esc(view.modelQuery||'')}" placeholder="搜索车型、版型或参数（如 800V、四驱）" style="padding:6px 12px;font-size:12.5px"><button type="submit" class="outline slim">搜索</button>${(ptFilter!=='all'||(view.modelQuery||'').trim())?btn('resetModelFilters','重置筛选','rotate-ccw','link subtle',''):''}</form>
  </div>
 </div>`+
 (activeList.length?`<div class="spacing"><small class="muted" style="font-weight:700;display:block;margin-bottom:8px">在售主力车型（${activeList.length}）</small><div class="twocol">${activeList.map(renderCard).join('')}</div></div>`:'')+
 (legacyList.length?`<div class="spacing"><button type="button" class="veh-legacy-toggle" data-a="vehToggleLegacy">${ic(showLegacy?'chevron-down':'chevron-right')} <b>历史保有车型（${legacyList.length}）</b><small class="muted">${showLegacy?'点击收起':'默认折叠，点击展开'}</small></button>${showLegacy?`<div class="twocol" style="margin-top:8px">${legacyList.map(renderCard).join('')}</div>`:''}</div>`:'')+
 (!list.length?empty('当前筛选或搜索条件下暂无匹配车型'):'')+
 renderVehCmpBar()
}

function vehAdminPage(){
 ensureVehicles()
 if(view.modelId&&VEHICLE_PROFILES[view.modelId]){
  return renderVehicleDetail(view.modelId,true)
 }
 const adminTab=view.vehAdminTab==='comp'?'comp':'own'
 const compAll=allCompetitors()
 const compWarnCnt=compAll.filter(c=>c.reviewStatus==='pending_review'||c.status==='draft'||competitorFreshness(c).state==='stale').length
 const topTabs=`<div class="cmp-admin-tabs" role="tablist">
  <button type="button" class="veh-tab-btn ${adminTab==='own'?'active':''}" data-a="setVehAdminTab" data-v="own">${ic('car-front',15)}<span>自家车型档案 (${models.length})</span></button>
  <button type="button" class="veh-tab-btn ${adminTab==='comp'?'active':''}" data-a="setVehAdminTab" data-v="comp">${ic('git-compare-arrows',15)}<span>竞品对标 (${compAll.length})</span>${compWarnCnt?`<span class="cmp-tab-badge">${compWarnCnt}</span>`:''}</button>
 </div>`
 if(adminTab==='comp'){
  return pageHead('车型与竞品','竞品参考独立存于竞品库，绝不混入商品中台自家车型档案；支持 AI 一键抽取、运营二次确认与 30 天保鲜期监控。',
   row(
    btn('compNew','+ 新建竞品','','outline slim',''),
    btn('compAiImport','✨ AI 一键导入','sparkles','primary slim','')
   )
  )+topTabs+renderCompetitorAdminTab()
 }
 const stFilter=view.vehAdminStatus||'all'
 const ptFilter=view.modelPt||'all'
 const q=(view.modelQuery||'').trim().toLowerCase()
 const ptList=(typeof ensureDicts==='function'?ensureDicts().powertrainTypes:[]).filter(x=>x.enabled!==false)
 const ptIdOf=m=>{const veh=vehRecordByName(m);return typeof powertrainMeta==='function'?powertrainMeta(veh?.powertrain).id:(isErevVeh(veh)?'erev':'bev')}

 const hitMap={}
 const list=models.filter(m=>{
  const p=VEHICLE_PROFILES[m],veh=vehRecordByName(m)
  if(stFilter!=='all'&&p?.status!==stFilter)return false
  if(ptFilter!=='all'&&ptIdOf(m)!==ptFilter)return false
  if(!q)return true
  const baseMatch=(m+' '+(p?.spuCode||'')+' '+(p?.gen||'')+' '+(p?.tagline||'')+' '+(veh?.trims||[]).map(t=>t.trim).join(' ')).toLowerCase().includes(q)
  const pHit=findParamHit(veh,q)
  if(pHit)hitMap[m]=pHit
  return baseMatch||!!pHit
 })
 const cntBySt=st=>models.filter(m=>VEHICLE_PROFILES[m]?.status===st).length
 const statusChips=[
  ['all',`全部 (${models.length})`],
  ['预热草稿',`未上线 · 筹备 (${cntBySt('预热草稿')})`],
  ['在售主力',`已上线 (${cntBySt('在售主力')})`],
  ['历史保有',`历史保有 (${cntBySt('历史保有')})`],
  ['已下线',`已下线 · 隐藏 (${cntBySt('已下线')})`]
 ]

 const renderAdminCard=(m)=>{
  const vs=variants.filter(v=>v[0]==m),p=VEHICLE_PROFILES[m],veh=vehRecordByName(m)
  const erev=isErevVeh(veh),ice=isIceVeh(veh),isLeg=p?.status==='历史保有',isDrf=p?.status==='预热草稿',isOff=p?.status==='已下线'
  const ptMeta=typeof powertrainMeta==='function'?powertrainMeta(veh?.powertrain):{label:erev?'增程 EREV':'纯电 BEV',badge:erev?'purple':'blue'}
  const kbMeta=vehKbStatusMeta(p)
  const catSt=vehCatalogStatus(p)
  const docCount=live().filter(a=>docMatchesCar(a,m)).length
  const kpCount=vehicleKpsFor(m).length
  const openTickets=(db.tickets||[]).filter(t=>t.state!=='已解决'&&doc(t.doc)&&docMatchesCar(doc(t.doc),m)).length
  const pHit=hitMap[m]
  const cardDraftCnt=veh?.draft?computeVehDiffs(veh,veh.draft).diffs.length:0
  const cardStatusTag=veh?.reviewMeta?.status==='待审核'?tag('待审核','orange'):veh?.reviewMeta?.status==='已退回'?tag('已退回','red'):cardDraftCnt?tag('草稿未发','purple'):veh?.scheduledRelease?tag('定时待发','blue'):''
  const statusBtns=[
   isDrf?btn('setVehStatus','上线','circle-check','primary slim',m+'|在售主力'):'',
   isOff?btn('setVehStatus','重新上线','rotate-ccw','primary slim',m+'|在售主力'):'',
   !isDrf&&!isOff&&!isLeg?btn('setVehStatus','设为历史保有','archive','outline slim',m+'|历史保有'):'',
   isLeg?btn('setVehStatus','恢复在售','rotate-ccw','light slim',m+'|在售主力'):'',
   !isOff?btn('vehOfflineModal','下线隐藏','eye-off','outline slim',m):'',
   isOwner()&&(isDrf||isOff)?btn('vehDelModal','删除','trash-2','outline slim veh-del-btn',m):''
  ].filter(Boolean).join('')
  return `<section class="panel veh-card-3l ${isDrf?'is-draft':isLeg?'is-legacy':isOff?'is-offline':''}">
   <div class="between wrap" style="gap:6px">
    <div class="row wrap" style="gap:6px;align-items:center">
     <h2 style="margin:0;font-size:17px">${esc(m)}</h2>
     <span class="tag gray" style="font-size:10.5px">v${esc(veh?.v||'1.0')}</span>
     ${tag(ptMeta.label,ptMeta.badge||'blue')}
     ${tag('中台：'+catSt,catSt==='在售'?'blue':catSt==='停售'?'gray':'purple')}
     ${tag(kbMeta.short,kbMeta.color)}
     ${cardStatusTag}
    </div>
    ${vehIsVisibleToFrontline(p)?btn('openModel','前台预览 ↗','eye','link blueText',m):''}
   </div>
   <div class="row wrap" style="gap:8px;margin-top:3px"><small class="muted">${esc(p?.gen||'')}${p?.priceRange?' · '+esc(p.priceRange):''}${p?.spuCode?' · '+esc(p.spuCode):''}</small></div>
   <div class="veh-trim-compact">
    ${vs.slice(0,4).map(x=>{
     const tObj=x[7]||{}
     const midVal=ice?(tObj.fuelCons||tObj.wltcFuel||x[4]):erev?`${tObj.cltc||x[4]}${tObj.combCltc?' / '+tObj.combCltc:''}`:x[4]
     const diffTag=tObj.drive||(/800V/i.test(tObj.battery||'')?'800V':'')
     return `<div class="veh-trim-line"><b>${esc(x[1])}</b><span>${esc(midVal||'待公布')}</span><small class="muted">${esc(diffTag)}</small></div>`
    }).join('')||'<div class="muted" style="font-size:12.5px">中台 SPU 骨架待同步版型，进入档案后可同步或补录</div>'}
   </div>
   ${pHit?`<div class="veh-param-hit">命中参数：<b>${esc(pHit)}</b></div>`:''}
   ${isOff&&p?.offlineReason?`<div class="muted" style="font-size:12px;margin-bottom:6px">下线原因：${esc(p.offlineReason)}</div>`:''}
   <div class="veh-card-foot">
    <small class="muted">知识 ${docCount} · KP ${kpCount}${openTickets?` · <b style="color:#dc2626">纠错 ${openTickets}</b>`:''}</small>
    <div class="row wrap" style="gap:6px">
     ${btn('vehSyncCommodity','同步中台','refresh-cw','light slim',m)}
     ${statusBtns}
     ${btn('openVehAdminModel','维护档案 →','','primary slim',m)}
    </div>
   </div>
  </section>`
 }

 const ptChips=[['all',`全部动力 (${models.length})`],...ptList.map(pt=>[pt.id,`${pt.label} (${models.filter(m=>ptIdOf(m)===pt.id).length})`])]
 const unimportedCnt=ensureCommodityCatalog().filter(x=>!(db.vehicles||[]).some(v=>v.spuCode===x.spuCode||v.name===x.name)).length

 return pageHead('车型与竞品','对接商品中台主数据与知识库运营层，集中完成车型引入、参数同步、双轨上下线与版本维护。',
  row(
   btn('vehFieldTplMgr','分类模板管理','layers','outline slim',''),
   btn('vehTplSetting','参数补录与中台映射','settings-2','soft slim','bev'),
   btn('newVehicleWizard',`从商品中台引入车型${unimportedCnt?' ('+unimportedCnt+' 待引入)':''}`,'plus','primary slim','')
  )
 )+topTabs+renderPromoteBannerHtml('')+
 `<div class="panel veh-admin-filters" style="padding:12px 16px;margin-bottom:14px">
  <div class="row wrap" style="gap:6px;align-items:center;margin-bottom:10px">
   <small class="muted" style="font-weight:600">状态：</small>
   ${statusChips.map(([k,lbl])=>btn('setVehAdminStatus',lbl,'','chip '+(stFilter===k?'selected':''),k)).join('')}
  </div>
  <div class="between wrap" style="gap:10px">
   <div class="row wrap" style="gap:6px;align-items:center">
    <small class="muted" style="font-weight:600">动力：</small>
    ${ptChips.map(([k,lbl])=>btn('setModelPt',lbl,'','chip '+(ptFilter===k?'selected':''),k)).join('')}
   </div>
   <form data-f="modelSearch" class="row veh-search-form" style="gap:6px"><input name="q" value="${esc(view.modelQuery||'')}" placeholder="搜索车型、SPU 编码、版型或参数…" style="padding:6px 12px;font-size:12.5px"><button type="submit" class="outline slim">搜索</button>${(stFilter!=='all'||ptFilter!=='all'||q)?btn('resetVehAdminFilters','重置筛选','rotate-ccw','link subtle',''):''}</form>
  </div>
 </div>`+
 (list.length?`<div class="twocol">${list.map(renderAdminCard).join('')}</div>`:empty('当前筛选条件下暂无匹配车型档案'))
}

const CMP_PRESETS=[
 {id:'su7_all',label:'新一代 SU7 全系',match:[['新一代 SU7','标准版'],['新一代 SU7','Pro'],['新一代 SU7','Max']]},
 {id:'yu7_all',label:'YU7 全系',match:[['YU7','标准版'],['YU7','Pro'],['YU7','Max']]},
 {id:'su7_vs_gen1',label:'新一代 vs 第一代 SU7',match:[['新一代 SU7','Pro'],['第一代 SU7','Pro']]},
 {id:'pro_cross',label:'SU7 Pro vs YU7 Pro',match:[['新一代 SU7','Pro'],['YU7','Pro']]}
]
function resolvePresetCols(p){
 return (p.match||[]).map(([m,t])=>variants.findIndex(v=>v[0]===m&&v[1]===t&&VEHICLE_PROFILES[v[0]]?.status!=='已下线')).filter(i=>i>=0)
}
function variantSpec(idx){
 const v=variants[idx]||variants[0],m=v[0],trim=v[1],p=VEHICLE_PROFILES[m]||{},raw=v[7]||{}
 const pt=typeof powertrainMeta==='function'?powertrainMeta(p.powertrain).id:(isIceVeh(p)?'ice':isErevVeh(p)?'erev':'bev')
 const ptLabel=pt==='ice'?'燃油 ICE':pt==='erev'?'增程 EREV':'纯电 BEV'
 const isMax=/Max|Ultra|高性能|GT/.test(trim),isPro=/Pro/.test(trim)
 const isYu7=m==='YU7',isUltra=m==='SU7 Ultra',isGen1=m==='第一代 SU7'
 const drive=raw.drive||(isUltra?'三电机超级四驱':(isMax||(isYu7&&isPro))?'双电机四驱':'单电机后驱')
 const battery=getTrimFieldText(p,raw,'battery')||(pt==='ice'?(raw.displacement||raw.engine||'燃油动力总成'):(isUltra?'赛道级高功率电池包 + 800V 超充':(isMax?'800V 高压平台 + 超充':isPro?'长续航电池包（主力里程）':'标准续航电池包（家用均衡）')))
 const chassis=getTrimFieldText(p,raw,'chassis')||(isUltra?'赛道级制动 + 高性能调校':(isMax?'空气弹簧 + CDC 阻尼（高阶操控）':isYu7?'家用舒适 SUV 调校':'均衡运动底盘调校'))
 const adas=getTrimFieldText(p,raw,'adas')||(isGen1?'一代智驾硬件平台（持续 OTA 维护）':(isMax||isPro||isUltra?'高阶智驾硬件（支持小米 HAD 领航）':'基础智驾硬件平台'))
 const optImpact=getTrimFieldText(p,raw,'optImpact')||(p.sales?.optionNotes||'选装轮毂与套件将影响标称续航/能耗')
 const pureCltc=getTrimFieldText(p,raw,'cltc')||raw.pureElecCltc||raw.cltcRange||raw.cltc||v[4]
 const combCltc=raw.combCltc||'—'
 const fuelCons=getTrimFieldText(p,raw,'fuelCons')||'—'
 const engineSpec=raw.displacement||raw.engine||(pt==='erev'?'1.5T 专用增程器 + 双电机':pt==='ice'?'2.0T 发动机 + 8AT':'纯电驱动')
 const tankVolume=raw.tankVolume||(pt==='erev'?'65L · 95# 汽油':pt==='ice'?'65L · 95# 汽油':'—（纯电无油箱）')
 const voltage=getTrimFieldText(p,raw,'voltage')||'—'
 const fastCharge=getTrimFieldText(p,raw,'fast_charge_10_80')||'—'
 const coldRetention=getTrimFieldText(p,raw,'cold_range_retention')||'—'
 const seatVent=getTrimFieldText(p,raw,'seatVent')||'—'
 const ownCharge=[voltage!=='—'?voltage:'',fastCharge!=='—'?fastCharge:''].filter(Boolean).join(' · ')||'—'
 const rangePrimary=!available(v)?'待复核':
  pt==='ice'?`WLTC 综合油耗 ${fuelCons}`:
  pt==='erev'?`纯电 ${pureCltc}${combCltc!=='—'?' / 综合 '+combCltc:''}`:
  `CLTC ${pureCltc}`
 return {
  pt,ptLabel,
  status:vehKbStatusMeta(p).short,trimStatus:trimStatusOf(p,raw),gen:p.gen||v[3],body:v[2],batch:v[3],
  priceRange:computeVehiclePriceRange(p),trimPrice:raw.price||'',
  cltc:rangePrimary,rangePrimary,pureCltc:available(v)?pureCltc:'待复核',combCltc,fuelCons,engineSpec,tankVolume,
  cond:available(v)?v[5]:'待复核',
  drive,battery,chassis,optImpact,adas,voltage,fastCharge,coldRetention,seatVent,charge:ownCharge,
  cabin:p.smart?.cabin||'澎湃智能座舱 · 人车家全生态',
  tdRedline:p.testdrive?.redline||'严格落实三核一签，严禁口播自动驾驶',
  tdFocus:p.testdrive?.demoFocus||'底盘质感与座舱交互',
  accessories:p.delivery?.accessories||'随车安全件 + 卡片钥匙',
  keyRule:p.delivery?.keyAndApp||'车主本人 App 绑定，严禁代收验证码',
  charger:p.delivery?.chargerSpec||'支持官方 7kW/11kW 家充桩',
  inspectDiff:p.delivery?.inspectDiff||'核对版本选装与软件批次',
  ota:p.service?.otaScope||'按批次灰度推送，不承诺具体到车日',
  maint:p.service?.firstMaint||'按 App 保养周期提醒执行',
  warranty:p.service?.warranty||'按购车合同及官方三包凭证执行',
  parts:p.service?.partsNote||'按实车 VIN 核验备件编码'
 }
}
function activeCompareVariantIndices(){
 return variants.map((v,i)=>({v,i})).filter(({v})=>{
  const prof=VEHICLE_PROFILES[v[0]]
  return vehIsVisibleToFrontline(prof)
 }).map(x=>x.i)
}
function comparisonIds(){const c=comparisonCols();return [c[0],c[1]??c[0]]}
function isCompCol(x){return typeof x==='string'&&x.startsWith('cmp:')}
function parseCompCol(x){
 if(!isCompCol(x))return null
 const raw=String(x).slice(4)
 const i=raw.indexOf(':')
 return i>=0?{id:raw.slice(0,i),trimName:raw.slice(i+1),key:String(x)}:{id:raw,trimName:'',key:String(x)}
}
function compByCol(x){
 const p=parseCompCol(x)
 if(!p)return null
 return allCompetitors().find(c=>c.id===p.id&&c.status==='online')||null
}
function competitorDisplayName(c){
 const b=String(c?.brand||'').trim(),n=String(c?.name||'').trim()
 if(!b)return n
 if(!n)return b
 return n.toLowerCase().startsWith(b.toLowerCase())?n:`${b} ${n}`
}
function competitorModelBaseName(c){
 const n=String(c?.name||'').trim()
 return n.replace(/\s*(焕新版|新款|改款)$/,'').trim()||n
}
function competitorTrimTitle(c,trim){
 const base=competitorModelBaseName(c)
 const tn=String(trim?.trim||'').trim()
 if(!tn)return competitorDisplayName(c)
 if(tn.toLowerCase().startsWith(base.toLowerCase()))return tn
 return `${base} ${tn}`
}
function compTrimsOf(c){
 return Array.isArray(c?.trims)?c.trims.filter(t=>t&&String(t.trim||'').trim()):[]
}
function resolveCompTrim(c,trimName){
 const trims=compTrimsOf(c)
 if(!trims.length)return {trim:null,trimName:'',fromLegacy:false}
 const wanted=String(trimName||'').trim()
 if(wanted){
  const hit=trims.find(t=>String(t.trim).trim()===wanted)
  if(hit)return {trim:hit,trimName:String(hit.trim).trim(),fromLegacy:false}
 }
 const anchor=String(c?.anchorTrim||'').trim()
 const anchorHit=anchor?trims.find(t=>String(t.trim).trim()===anchor):null
 if(anchorHit)return {trim:anchorHit,trimName:String(anchorHit.trim).trim(),fromLegacy:!wanted}
 return {trim:trims[0],trimName:String(trims[0].trim).trim(),fromLegacy:!wanted}
}
function normalizeCompColKey(x){
 const p=parseCompCol(x)
 if(!p)return String(x)
 const c=allCompetitors().find(z=>z.id===p.id)
 if(!c)return String(x)
 const r=resolveCompTrim(c,p.trimName)
 return r.trim?`cmp:${c.id}:${r.trimName}`:`cmp:${c.id}`
}
function compareSpecOf(col){
 if(isCompCol(col)){
  const c=compByCol(col)
  if(!c)return variantSpec(0)
  const parsed=parseCompCol(col)
  const resolved=resolveCompTrim(c,parsed?.trimName||'')
  const tr=resolved.trim
  const trimName=resolved.trimName
  const fr=competitorFreshness(c)
  const pt=c.powerType||'bev'
  const ptLabel=pt==='ice'?'燃油 ICE':pt==='erev'?'增程 EREV':'纯电 BEV'
  const compSpecVal=(k)=>{
   const direct=c.specs?.[k]
   if(direct!==undefined&&direct!==null&&String(direct).trim()!=='')return String(direct)
   const stdObj=c.stdFields?.[k]
   const std=stdObj&&typeof stdObj==='object'?stdObj.value:''
   return std&&String(std).trim()!==''?String(std):'待补充'
  }
  const trimVal=k=>{
   if(!tr)return ''
   const v=tr[k]
   return v!==undefined&&v!==null&&String(v).trim()!==''?String(v).trim():''
  }
  const compField=(k,fallback='待补充')=>tr?(trimVal(k)||compSpecVal(k)||fallback):compSpecVal(k)
  const trimPrice=tr?String(tr.price||'').trim():''
  const trimStatus=tr?(String(tr.trimStatus||'').trim()||'在售'):''
  const trimTitle=tr?competitorTrimTitle(c,tr):competitorDisplayName(c)
  const cltcVal=tr?(trimVal('cltc')||compSpecVal('cltc')):(c.specs?.cltc||'以官网为准')
  const combVal=tr?(trimVal('combCltc')||(pt==='erev'?compSpecVal('combCltc'):'—')):(pt==='erev'?compSpecVal('combCltc'):'—')
  const fuelVal=tr?(trimVal('fuelCons')||((pt==='erev'||pt==='ice')?compSpecVal('fuelCons'):'—')):(pt==='erev'?compSpecVal('fuelCons'):(pt==='ice'?compSpecVal('fuelCons'):'—'))
  const driveVal=compField('drive')
  const batteryVal=compField('battery')
  const chargeVal=compField('charge')
  const voltageVal=tr?(trimVal('hv_platform')||compSpecVal('hv_platform')||compSpecVal('voltage')):compSpecVal('voltage')
  const rangePrimary=tr
   ?(pt==='erev'?`纯电 ${cltcVal}${combVal&&combVal!=='待补充'?' / 综合 '+combVal:''}`:`CLTC ${cltcVal}`)
   :(c.specs?.cltc||'以官网为准')
  const adasVal=tr?(trimVal('adas')||compSpecVal('adas')):(c.specs?.adas||'以官网为准')
  const cabinVal=tr?(trimVal('cockpit')||compSpecVal('cockpit')):(c.specs?.cockpit||'以官网为准')
  return {
   isComp:true,comp:c,fresh:fr,
   name:competitorDisplayName(c),
   compTitle:trimTitle,trim:tr||null,trimName,trimStatus,trimPrice,
   price:trimPrice,
   pt,ptLabel,
   status:tr?`竞品参考 · ${trimStatus}（采集于 ${c.collectedAt||'—'}）`:`竞品参考（采集于 ${c.collectedAt||'—'}）`,
   trimStatusLabel:trimStatus||'竞品参考',
   gen:tr?(trimPrice||c.priceRange||'以官网为准'):(c.priceRange||'以官网为准'),
   body:tr?trimName:(c.trim||'公开参考版型'),
   cltc:cltcVal,
   rangePrimary,
   pureCltc:cltcVal,
   // 增程竞品必须使用独立综合续航/亏电油耗字段；单版型优先读取 trims[]，无版型时缺失诚实显示待补充
   combCltc:combVal,
   fuelCons:fuelVal,
   engineSpec:pt==='ice'?compSpecVal('engine'):'以对方官网为准',tankVolume:'—',
   cond:c.publicPromo||'以对方官网最新公告为准',
   drive:driveVal,
   battery:batteryVal,
   claimCharge:chargeVal,
   charge:chargeVal,
   voltage:voltageVal,
   hv_platform:voltageVal,
   fastCharge:tr?(trimVal('fast_charge_10_80')||'—'):compSpecVal('fast_charge_10_80'),
   coldRetention:tr?(trimVal('cold_range_retention')||compSpecVal('cold_range_retention')):compSpecVal('cold_range_retention'),
   seatVent:tr?(trimVal('seatVent')||compSpecVal('seatVent')):compSpecVal('seatVent'),
   chassis:tr?(trimVal('chassis')||compSpecVal('chassis')):compSpecVal('chassis'),
   bodySize:(tr&&trimVal('space'))||c.specs?.space||'以官网为准',
   optImpact:c.prosThem?.join('；')||'—',
   adas:adasVal,
   cabin:cabinVal,
   cockpit:cabinVal,
   tdFocus:c.prosUs?.join('；')||'—',
   tdRedline:c.redline||'严禁贬损竞品，报价以官网为准',
   ota:'以对方官网公告为准',maint:'以对方官网公告为准',warranty:'以对方官网公告为准',parts:'以对方官网公告为准'
  }
 }
 return variantSpec(col)
}
function comparisonCols(){
 ensureVehicles()
 const allowed=activeCompareVariantIndices()
 const allowedSet=new Set(allowed)
 const onlineCompMap=new Map(allCompetitors().filter(c=>c.status==='online').map(c=>[c.id,c]))
 const isAllowedCompCol=col=>{
  const p=parseCompCol(col)
  if(!p)return false
  const c=onlineCompMap.get(p.id)
  if(!c)return false
  if(!p.trimName)return true
  const trims=compTrimsOf(c)
  return !trims.length||trims.some(t=>String(t.trim).trim()===p.trimName)
 }
 if(Array.isArray(view.cmpCols)&&view.cmpCols.length>=2){
  const kept=view.cmpCols.filter(i=>isCompCol(i)?isAllowedCompCol(i):allowedSet.has(i)).slice(0,4)
  if(kept.length>=2)return kept
 }
 const l=allowedSet.has(view.l)?view.l:(allowedSet.has(db.focus)?db.focus:(allowed[0]??0))
 if(view.r!=null&&allowedSet.has(view.r))return [l,view.r]
 const curModel=variants[l]?.[0]
 const same=allowed.filter(i=>variants[i]?.[0]===curModel)
 if(same.length>=2)return same.slice(0,3)
 const second=allowed.find(i=>i!==l)??l
 return [l,second]
}
const CMP_PT_LABEL={bev:'纯电 BEV',erev:'增程 EREV',ice:'燃油 ICE'}
function cmpPickerItems(allowedIdx,onlineComps){
 const own=allowedIdx.map(vi=>{
  const v=variants[vi]
  if(!v)return null
  const veh=VEHICLE_PROFILES[v[0]]||{}
  const pt=typeof powertrainMeta==='function'?powertrainMeta(veh.powertrain).id:(isIceVeh(veh)?'ice':isErevVeh(veh)?'erev':'bev')
  const raw=v[7]||{}
  const pickPrice=String(raw.price||'').trim()
  const fallbackPrice=computeVehiclePriceRange(veh)
  const price=pickPrice||(fallbackPrice==='待定价'&&isTrimStopped(raw,veh)?'—':fallbackPrice)
  const st=trimStatusOf(veh,raw)||vehKbStatusMeta(veh).short||'在售'
  return {val:vi,valKey:String(vi),camp:'own',campLabel:'自家',seriesKey:'own:'+v[0],seriesLabel:'自家 · '+v[0],title:v[1],sub:v[2]||'',pt,ptLabel:CMP_PT_LABEL[pt]||'纯电 BEV',price,status:st,search:`${v[0]} ${v[1]} ${v[2]||''} ${CMP_PT_LABEL[pt]||''} ${price} 自家`.toLowerCase()}
 }).filter(Boolean)
 const comps=onlineComps.flatMap(c=>{
  const pt=typeof powertrainMeta==='function'?powertrainMeta(c.powerType||'bev').id:'bev'
  const brand=String(c.brand||'竞品').trim()
  const seriesKey='comp:'+brand,seriesLabel='竞品 · '+brand
  const trims=compTrimsOf(c)
  if(!trims.length){
   const price=c.priceRange||'以官网为准'
   return [{val:'cmp:'+c.id,valKey:'cmp:'+c.id,camp:'comp',campLabel:'竞品参考',seriesKey,seriesLabel,title:c.name+(c.trim?' · '+c.trim:''),sub:c.collectedAt?'采集于 '+c.collectedAt:'已上线竞品',pt,ptLabel:CMP_PT_LABEL[pt]||'纯电 BEV',price,status:'竞品参考',search:`${brand} ${c.name||''} ${c.trim||''} ${CMP_PT_LABEL[pt]||''} ${price} 竞品 参考`.toLowerCase()}]
  }
  return trims.map(tr=>{
   const tn=String(tr.trim).trim()
   const val='cmp:'+c.id+':'+tn
   const price=String(tr.price||'').trim()||c.priceRange||'以官网为准'
   const title=competitorTrimTitle(c,tr)
   const st=String(tr.trimStatus||'').trim()||'在售'
   const sub=[tr.drive,tr.cltc?`CLTC ${tr.cltc}`:'',tr.hv_platform].filter(Boolean).join(' · ')||(c.collectedAt?'采集于 '+c.collectedAt:'已上线竞品')
   return {val,valKey:val,camp:'comp',campLabel:'竞品参考',seriesKey,seriesLabel,title,sub,pt,ptLabel:CMP_PT_LABEL[pt]||'纯电 BEV',price,status:st,trimName:tn,
    search:`${brand} ${c.name||''} ${tn} ${title} ${tr.drive||''} ${tr.cltc||''} ${tr.battery||''} ${tr.adas||''} ${tr.hv_platform||''} ${CMP_PT_LABEL[pt]||''} ${price} ${st} 竞品 参考`.toLowerCase()}
  })
 })
 return [...own,...comps]
}
function renderCmpPickerPanel(cols,allowedIdx,onlineComps){
 const pk=view.cmpPicker
 if(!pk||!pk.open)return ''
 const allItems=cmpPickerItems(allowedIdx,onlineComps)
 const inColsSet=new Set(cols.map(x=>normalizeCompColKey(x)))
 const q=String(pk.q||'').trim().toLowerCase()
 const camp=pk.camp||'all'
 const pt=pk.pt||'all'
 const ptTypes=[...new Set(allItems.map(x=>x.pt))]
 const filtered=allItems.filter(it=>{
  if(camp!=='all'&&it.camp!==camp)return false
  if(pt!=='all'&&it.pt!==pt)return false
  if(q&&!it.search.includes(q))return false
  return true
 })
 const groupMap=new Map()
 filtered.forEach(it=>{
  if(!groupMap.has(it.seriesKey))groupMap.set(it.seriesKey,{key:it.seriesKey,label:it.seriesLabel,camp:it.camp,items:[]})
  groupMap.get(it.seriesKey).items.push(it)
 })
 const groups=[...groupMap.values()]
 const activeSeriesKey=groups.some(g=>g.key===pk.series)?pk.series:(groups[0]?.key||'')
 const activeGroup=groups.find(g=>g.key===activeSeriesKey)||null
 const rightItems=q?filtered:(activeGroup?activeGroup.items:[])
 const isAdd=pk.mode==='add'
 const modeTitle=isAdd?`追加对比车型（当前 ${cols.length}/4）`:`替换第 ${(pk.colPos??0)+1} 列车型`
 return `<div class="cmp-picker-panel" id="cmpPickerPanel" role="dialog" aria-label="${esc(modeTitle)}">
  <div class="cmp-picker-hd">
   <div class="row wrap" style="gap:8px;align-items:center">
    <b>${esc(modeTitle)}</b>
    <small class="muted">支持按品牌 / 车系 / 版型 / 动力检索，最多同屏对比 4 款</small>
   </div>
   <button type="button" class="kpp-clr" data-a="cmpPickerClose" aria-label="关闭选车面板" title="关闭">×</button>
  </div>
  <div class="cmp-picker-toolbar">
   <div class="cmp-picker-search-wrap">
    ${ic('search',14)}
    <input type="search" id="cmpPickerSearch" data-k="cmpPickerQ" value="${esc(pk.q||'')}" placeholder="搜品牌 / 车系 / 版型 / 动力…" autocomplete="off">
    ${pk.q?`<button type="button" class="inline-clear" data-a="cmpPickerClearQ" aria-label="清空搜索">×</button>`:''}
   </div>
   <div class="row wrap" style="gap:6px">
    <div class="cmp-picker-pills" aria-label="阵营筛选">
     ${[['all','全部'],['own','自家车型'],['comp','竞品参考']].map(([k,lbl])=>`<button type="button" class="chip ${camp===k?'selected':''}" data-a="cmpPickerCamp" data-v="${k}">${lbl}</button>`).join('')}
    </div>
    <div class="cmp-picker-pills" aria-label="动力筛选">
     <button type="button" class="chip ${pt==='all'?'selected':''}" data-a="cmpPickerPt" data-v="all">全部动力</button>
     ${ptTypes.map(t=>`<button type="button" class="chip ${pt===t?'selected':''}" data-a="cmpPickerPt" data-v="${t}">${CMP_PT_LABEL[t]||t}</button>`).join('')}
    </div>
   </div>
  </div>
  <div class="cmp-picker-body">
   <div class="cmp-picker-left" role="listbox" aria-label="品牌与车系">
    ${groups.length?groups.map(g=>`<button type="button" class="cmp-picker-series ${!q&&g.key===activeSeriesKey?'active':''}" data-a="cmpPickerSeries" data-v="${esc(g.key)}">
     <span class="cmp-series-name">${esc(g.label)}</span>
     <span class="cmp-series-cnt">${g.items.length}</span>
    </button>`).join(''):`<div class="cmp-picker-empty">无匹配车系</div>`}
   </div>
   <div class="cmp-picker-right" aria-label="具体版型与竞品款">
    ${rightItems.length?rightItems.map(it=>{
     const inUse=inColsSet.has(it.valKey)
     const isCurCol=!isAdd&&normalizeCompColKey(cols[pk.colPos??0])===it.valKey
     const disabled=isAdd?inUse:(inUse&&!isCurCol)
     return `<button type="button" class="cmp-picker-item ${isCurCol?'is-current':''} ${disabled?'is-disabled':''}" data-a="cmpPickerSelect" data-v="${esc(it.valKey)}" ${disabled?'disabled':''}>
      <div class="cmp-item-main">
       <b>${esc(q?`${it.seriesLabel.replace(/^自家 · |^竞品 · /,'')} · ${it.title}`:it.title)}</b>
       <small class="muted">${esc(it.sub||it.seriesLabel)}</small>
      </div>
      <div class="cmp-item-meta">
       ${tag(it.ptLabel,it.pt==='erev'?'purple':it.pt==='ice'?'orange':'blue')}
       <span class="cmp-item-price">${esc(it.price)}</span>
       ${inUse?`<span class="cmp-in-pill">${isCurCol?'当前列':'对比中'}</span>`:`<span class="cmp-item-st">${esc(it.status)}</span>`}
      </div>
     </button>`
    }).join(''):`<div class="cmp-picker-empty">没有符合当前筛选条件的版型或竞品，请放宽搜索词或筛选条件。</div>`}
   </div>
  </div>
 </div>`
}
function compare(){
 ensureVehicles()
 const allowedIdx=activeCompareVariantIndices()
 const onlineComps=allCompetitors().filter(c=>c.status==='online')
 const cols=comparisonCols(),specs=cols.map(compareSpecOf)
 const onlyDiff=view.diff!==false
 const hideEmpty=!!view.hideEmpty
 const viewMode=view.cmpViewMode==='public'?'public':'internal'
 const isPublicView=viewMode==='public'
 const showMore=!!view.cmpShowMore
 const ok=cols.every(i=>isCompCol(i)?!!compByCol(i):available(variants[i]))
 const hasErev=specs.some(s=>s.pt==='erev'),hasIce=specs.some(s=>s.pt==='ice')
 const isEmptyVal=val=>{const s=String(val??'').trim();return !s||s==='—'||s==='待核实'||s==='待补充'||s==='—（纯电无油箱）'||s==='—（纯电/燃油不适用）'}
 // 收集每列对应自家车 / 竞品的主力锚点版型 & 口径元数据
 const colAnchor=cols.map((ci,pos)=>{
  const sp=specs[pos]
  if(sp.isComp)return sp.trimName||sp.comp?.anchorTrim||''
  const v=vehRecordByName(variants[ci]?.[0])
  return v?.anchorTrim||''
 })
 const ownRangeCal=colIdx=>{const sp=specs[colIdx];return sp.isComp?(sp.comp?.stdFields?.cltc?.caliber||'CLTC'):(sp.pt==='ice'?'WLTC':'CLTC')}
 const coreRows=[
  {label:'动力类型',get:s=>s.ptLabel},
  {label:'在售 / 上线状态',get:s=>s.status},
  {label:'代际 / 参考价',get:s=>s.isComp?s.gen:(s.trimPrice?`${s.trimPrice} · ${s.gen}`:(s.priceRange&&s.priceRange!=='待定价'?`${s.priceRange} · ${s.gen}`:s.gen))},
  {label:'车身 / 版型',get:s=>s.body},
  {label:'核心续航 / 油耗',get:s=>s.rangePrimary,isKey:true,calibers:cols.map((_,k)=>ownRangeCal(k))},
  ...(hasErev?[
   {label:'CLTC 综合续航',get:s=>s.pt==='erev'?s.combCltc:'—（纯电/燃油不适用）'},
   {label:'WLTC 亏电油耗',get:s=>s.pt==='erev'?s.fuelCons:'—'}
  ]:[]),
  ...(hasIce?[
   {label:'发动机与排量',get:s=>s.engineSpec},
   {label:'WLTC 综合油耗',get:s=>s.pt==='ice'?s.fuelCons:'—'},
   {label:'油箱与油号',get:s=>s.tankVolume}
  ]:[]),
  {label:'适用条件 / 公开权益',get:s=>s.cond}
 ]
 // 汇总 L2/L3 自定义扩展参数行（支持归一化键对齐零拆行 + 仅内部字段过滤）
 const extFieldMap=new Map()
 const normExtLbl=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,'')
 const coreKeySet=new Set(['priceRange','publicPromo','cltc','charge','cockpit','adas','space','hv_platform','voltage','fast_charge_10_80','cold_range_retention','seatVent','ev_range_cltc','deficit_fuel'])
 const registerExtField=(label,visibility='public',key='')=>{
  const lbl=String(label||'').trim()
  if(!lbl)return
  if(key&&coreKeySet.has(key))return
  const nk=normExtLbl(lbl)
  if(!extFieldMap.has(nk))extFieldMap.set(nk,{normKey:nk,key:key||'',label:lbl,visibility:visibility==='internal'?'internal':'public'})
  else if(visibility==='internal')extFieldMap.get(nk).visibility='internal'
 }
 cols.forEach(ci=>{
  if(isCompCol(ci)){
   const c=compByCol(ci)
   Object.entries(c?.stdFields||{}).forEach(([k,obj])=>{
    if(coreKeySet.has(k))return
    if(!obj||typeof obj!=='object')return
    registerExtField(obj.label||k,obj.visibility||'public',k)
   })
   ;(c?.extraHighlights||[]).forEach(ex=>{
    if(ex?.label)registerExtField(ex.label,ex.visibility||'public','')
   })
  }else{
   const veh=vehRecordByName(variants[ci]?.[0])
   if(!veh)return
   ensureVehicleLayerFields(veh)
   matchingFieldTemplateGroups(veh).forEach(g=>(g.fields||[]).forEach(fd=>{
    registerExtField(fd.label,fd.visibility||'public',fd.key)
   }))
   ;(veh.customFields||[]).forEach(cf=>{
    registerExtField(cf.label,cf.visibility||'public',cf.key||'')
   })
  }
 })
 const getExtVal=(ci,item)=>{
  const nk=item.normKey
  if(isCompCol(ci)){
   const c=compByCol(ci)
   const hitEntry=Object.entries(c?.stdFields||{}).find(([k,x])=>x&&typeof x==='object'&&((item.key&&k===item.key)||normExtLbl(x.label||k)===nk))
   const hit=hitEntry?hitEntry[1]:null
   const fComp=fmtValWithUnit(hit?.value,hit?.unit)
   if(fComp)return {v:fComp,cal:hit.caliber||''}
   const ex=(c?.extraHighlights||[]).find(x=>x&&normExtLbl(x.label)===nk)
   const fEx=fmtValWithUnit(ex?.value,'')
   if(fEx)return {v:fEx,cal:''}
   return {v:'—',cal:''}
  }
  const veh=vehRecordByName(variants[ci]?.[0])
  if(!veh)return {v:'—',cal:''}
  const cf=(veh.customFields||[]).find(x=>normExtLbl(x.label)===nk)
  const fCf=cf?fmtValWithUnit(cf.value,cf.unit):''
  if(fCf)return {v:fCf,cal:cf.caliber||''}
  const gField=matchingFieldTemplateGroups(veh).flatMap(g=>g.fields||[]).find(fd=>(item.key&&fd.key===item.key)||normExtLbl(fd.label)===nk)
  if(gField){
   if(fieldScopeOf(gField,'series')==='trim'){
    const sum=summarizeTrimFieldSeries(veh,gField.key,gField)
    if(sum)return {v:sum,cal:gField.caliber||''}
   }
   const tv=getL2FieldDisplayObj(veh,gField.key)
   const fTv=fmtValWithUnit(tv?.value,tv?.unit||gField.unit)
   if(fTv)return {v:fTv,cal:tv?.caliber||gField.caliber||''}
  }
  return {v:'—',cal:''}
 }
 const extRows=[...extFieldMap.values()].map(item=>{
  const pairs=cols.map(ci=>getExtVal(ci,item))
  return {label:item.label,visibility:item.visibility,get:(_,pos)=>pairs[pos]?.v||'—',calibers:pairs.map(x=>x.cal).filter(Boolean)}
 })
 const coreSections=[
  {id:'core',title:'一、核心速览（默认展开 · 按动力类型对齐）',rows:coreRows},
  {id:'power',title:'二、动力总成、补能与优势参考',rows:[
   {label:'驱动形式',get:s=>s.drive},
   {label:'补能架构',get:s=>s.charge||'—'},
   {label:'电池包',get:s=>s.battery},
   {label:'高压平台架构',get:s=>s.voltage||'—'},
   {label:'10%-80% 快充时长',get:s=>s.fastCharge||'—'},
   {label:'低温续航保持率',get:s=>s.coldRetention||'—'},
   {label:'座椅通风按摩',get:s=>s.seatVent||'—'},
   {label:'底盘调校',get:s=>s.chassis},
   {label:'车身尺寸',get:s=>s.bodySize||'—'},
   {label:'选装影响 / 竞品优势',get:s=>s.optImpact}
  ]},
  {id:'smart',title:'三、智驾、座舱与对标重点',rows:[
   {label:'智驾硬件平台',get:s=>s.adas},
   {label:'智能座舱体验',get:s=>s.cabin},
   {label:'试驾亮点 / 我方优势',get:s=>s.tdFocus},
   {label:'合规红线提醒（仅内部）',get:s=>s.tdRedline,visibility:'internal'}
  ]}
 ]
 const moreSections=[
  {id:'service',title:'四、售后维保、质保与备件',rows:[
   {label:'OTA 推送口径',get:s=>s.ota},
   {label:'首保与保养周期',get:s=>s.maint},
   {label:'整车与三电质保',get:s=>s.warranty},
   {label:'轮胎 / 备件通用性',get:s=>s.parts}
  ]},
  ...(extRows.length?[{id:'ext',title:'五、分类模板与自定义拓展参数',rows:extRows}]:[])
 ]
 const filterRows=rows=>rows.map(r=>{
  if(isPublicView&&r.visibility==='internal')return null
  const vals=specs.map((s,pos)=>r.get(s,pos))
  const allSame=vals.every(v=>v===vals[0])
  const allEmpty=vals.every(isEmptyVal)
  if(onlyDiff&&allSame)return null
  if(hideEmpty&&allEmpty)return null
  const uniqCals=[...new Set((r.calibers||[]).filter(Boolean))]
  const calMismatch=uniqCals.length>1
  return {r,vals,allSame,calMismatch,uniqCals}
 }).filter(Boolean)
 const moreCount=moreSections.reduce((sum,sec)=>sum+filterRows(sec.rows).length,0)
 const summaryLines=cols.map((ci,k)=>specs[k].isComp
  ? `• 【竞品参考】${specs[k].compTitle||specs[k].name}（${specs[k].trimStatusLabel||'竞品参考'}，采集于 ${specs[k].comp?.collectedAt||'—'}）：${specs[k].gen}，${specs[k].rangePrimary}，${specs[k].battery}。`
  : `• ${fullVariant(variants[ci])}（${specs[k].ptLabel} · ${specs[k].batch}）：${specs[k].rangePrimary}（${specs[k].cond}），${specs[k].drive}，${specs[k].adas}。`).join('\n')
 const copySummary=`车型核心对比摘要\n${summaryLines}\n注：不同批次、轮毂及选装条件会影响标称续航/油耗，竞品数据为参考快照，报价与政策请以对方官网最新公告为准。`
 const colGrid=`grid-template-columns:168px repeat(${cols.length},minmax(180px,1fr))`
 const activePreset=CMP_PRESETS.find(p=>{const pc=resolvePresetCols(p);return pc.length===cols.length&&pc.every((x,i)=>x===cols[i])})?.id||''
 const renderSec=sec=>{
  const rows=filterRows(sec.rows)
  if(!rows.length)return ''
  return `<div class="cmp-sec-hd" id="cmp-${sec.id}">${esc(sec.title)}</div>`+rows.map(({r,vals,allSame,calMismatch,uniqCals})=>`<div class="cmp-row ${!allSame?'is-diff':''}" style="${colGrid}">
   <div class="cmp-lbl">
    <span>${esc(r.label)}${r.visibility==='internal'?' <span class="vf-mbadge is-internal">仅内部</span>':''}</span>
    <span class="row" style="gap:4px;flex:none">${calMismatch?`<span class="cmp-cal-pill" title="对比各车口径不同：${esc(uniqCals.join(' vs '))}">口径不同</span>`:''}${!allSame?'<i class="diff-dot" title="存在差异"></i>':''}</span>
   </div>
   ${vals.map(val=>`<div class="cmp-cell ${r.isKey?'is-key':''}">${esc(val)}</div>`).join('')}
  </div>`).join('')
 }
 return pageHead('车型全景对比（支持 2～4 款同屏）','默认开启只看差异，支持自家车型与已上线竞品参考同表 PK（竞品绝不混入自家在售筛选）。',row(go('models','返回车型库','arrow-left','outline'),btn('copy','复制对比摘要','copy','light',copySummary),ok?btn('publicPortal','查看已审对客资料','eye','primary'):tag('依据变更，暂停引用','orange')))+
 `<div class="panel" style="padding:12px 16px">
  <div class="between wrap" style="gap:8px;margin-bottom:8px">
   <div class="row wrap" style="gap:6px"><small class="muted">高频对比组合：</small>${CMP_PRESETS.map(p=>btn('cmpPreset',p.label,'','chip '+(activePreset===p.id?'selected':''),p.id)).join('')}</div>
   ${cols.length<4?btn('cmpAdd','加车对比','plus','outline slim'):tag('已满 4 列上限','gray')}
  </div>
  ${renderCmpPickerPanel(cols,allowedIdx,onlineComps)}
  <div class="between wrap cmp-ctrl-bar" style="gap:10px;padding-top:8px;border-top:1px solid #eef2f7">
   <div class="row wrap" style="gap:14px">
    <label class="cmp-fchk"><input type="checkbox" data-k="diff" ${onlyDiff?'checked':''}><span>仅看差异项</span></label>
    <label class="cmp-fchk"><input type="checkbox" data-k="hideEmpty" ${hideEmpty?'checked':''}><span>隐藏双方空项</span></label>
   </div>
   <div class="row wrap" style="gap:6px;align-items:center">
    <small class="muted">视角：</small>
    <div class="cmp-view-toggle">
     <button type="button" class="chip ${!isPublicView?'selected':''}" data-a="cmpViewMode" data-v="internal">内部视角</button>
     <button type="button" class="chip ${isPublicView?'selected':''}" data-a="cmpViewMode" data-v="public">可对客视角</button>
    </div>
   </div>
  </div>
 </div>`+
 (isPublicView?`<div class="cmp-public-banner">${ic('shield-check',14)} 已隐藏内部字段，可安全用于客户沟通（已过滤红线提醒、内部弱点/暗降备注等「仅内部」项）</div>`:'')+
 `<div class="cmp-mob-scroll-hint">${ic('move-horizontal',13)} 左右滑动查看更多车型与参数</div>`+
 `<div class="panel cmp-wrap table-wrap"><div class="cmp-table">`+
  `<div class="cmp-head" style="${colGrid}"><div class="cmp-corner"><b>对比车型 (${cols.length}/4)</b><small class="muted">顶部锁定列头</small></div>${cols.map((ci,pos)=>{
   const sp=specs[pos]
   const anchor=colAnchor[pos]
   const colTitle=sp.isComp?(sp.compTitle||competitorDisplayName(sp.comp)):allCars[ci]
   const compHdr=sp.isComp?`<div class="cmp-col-ref"><span class="cmp-ref-pill">竞品参考</span>${sp.trim?`<span class="cmp-ref-pill cmp-trim-pill">${esc(sp.trimStatus||'在售')}</span>`:''}<small class="muted">采集于 ${esc(sp.comp?.collectedAt||'—')}</small>${sp.fresh?.state==='stale'?`<div class="cmp-stale-mini">⚠ 已超 ${esc(sp.comp?.freshDays||30)} 天待更新</div>`:''}</div>`:''
   const isPicking=view.cmpPicker?.open&&view.cmpPicker?.mode==='replace'&&view.cmpPicker?.colPos===pos
   return `<div class="cmp-col-hd ${sp.isComp?'is-comp-col':''} ${isPicking?'is-picking':''}"><div class="between" style="gap:4px;margin-bottom:6px">${tag(sp.ptLabel,sp.pt==='erev'?'purple':sp.pt==='ice'?'orange':'blue')}${cols.length>2?`<button type="button" class="kpp-clr" data-a="cmpRemove" data-v="${pos}" title="移除此列">×</button>`:''}</div>${compHdr}<button type="button" class="cmp-col-trigger ${isPicking?'active':''}" data-a="cmpPickerOpen" data-v="replace:${pos}" title="点击切换本列车型"><span class="cmp-col-trigger-txt">${esc(colTitle||'选择车型')}</span><span class="cmp-col-trigger-ico">${ic('chevron-down',14)}</span></button><select data-k="cmpCol" data-col="${pos}" class="cmp-col-native-sync" tabindex="-1" aria-hidden="true"><optgroup label="自家车型">${allowedIdx.map(vi=>`<option value="${vi}" ${!isCompCol(ci)&&vi===ci?'selected':''}>${esc(allCars[vi])}</option>`).join('')}</optgroup>${onlineComps.length?`<optgroup label="已上线竞品参考">${onlineComps.map(c=>`<option value="cmp:${esc(c.id)}" ${ci==='cmp:'+c.id?'selected':''}>[竞品] ${esc(competitorDisplayName(c))}</option>`).join('')}</optgroup>`:''}</select>${!sp.isComp&&sp.priceRange&&sp.priceRange!=='待定价'?`<div class="cmp-anchor-mini">参考价：${esc(sp.trimPrice||sp.priceRange)}</div>`:''}${sp.isComp&&sp.trim?`<div class="cmp-anchor-mini">单版型参考价：${esc(sp.trimPrice||sp.gen)}</div>`:''}${anchor?`<div class="cmp-anchor-mini">${sp.isComp?'对齐版型':'主力锚点'}：${esc(anchor)}</div>`:''}</div>`
  }).join('')}</div>`+
  coreSections.map(renderSec).join('')+
  (moreCount?`<div class="cmp-more-bar">${btn('cmpToggleMore',showMore?`收起更多参数（${moreCount} 项）`:`展开更多参数（${moreCount} 项）`,showMore?'chevron-up':'chevron-down','outline slim','')}</div>`:'')+
  (showMore?moreSections.map(renderSec).join(''):'')+
 `</div></div>`+
 section('本次对比核心速记与防错提醒',`<div class="summary"><pre class="pre" style="margin:0;font-family:inherit;font-size:13.5px;line-height:1.65">${esc(copySummary)}</pre></div>`)
}

function task(){
 if(view.practice)return student(classOf(view.practice)).exercise
 return null
}
function checklist(){
 const a=doc(102),training=view.practice,c=classOf(training)
 if(training){
  const t=c?student(c).exercise:null
  const kept=!!t&&!!c&&c.published!==false&&!c.retired&&allows(c.sourceScope||'staff')&&members(c).includes(db.person)&&!verCompatible(doc(c.k),c.v)
  if(!canStudy(c)&&!kept)return empty('训练依据或学员发生变化','返回学习中心查看最新任务。',go('learn','我的学习','','primary'))
  if(!t)return empty('没有当前实操任务','',go('learn','返回学习中心','','primary'))
  if(!canRead(a)||!valid(a)&&!t.closed)return empty('交付依据已停用','请先核实有效流程。',go('learn','返回学习中心','','outline'))
  if(t.v!=a.v&&!t.closed)return section('交付流程有变更',`<p>原练习 v${t.v}，新版 v${a.v}。请启用新版后重新核验。</p>${btn('renewList','启用新版并重新核验','refresh-cw','primary spacing')}`)
  const lines=t.snapshot||a.steps,n=t.done.length,total=lines.length
  return pageHead('模拟交付 · 培训实操','练习进度独立保存于学习档案。　流程 v'+t.v,btn('course','返回课程','arrow-left','outline',training))+
  `<div class="split"><div class="panel"><div class="between wrap"><h3>${allCars[t.ix]||allCars[0]}</h3>${tag(t.who,'blue')}</div><p class="spacing">${esc(t.note||'按标准交付流程逐项核验')}</p>
  ${t.who!='本人提车'&&!t.subject?`<div class="warn">请先核实${t.who}所需资料。${btn('subject','确认已核对','','outline spacing')}</div>`:''}
  <div class="progress"><i style="width:${n/total*100}%"></i></div><div class="between"><b>交付核验</b><span class="muted">${n} / ${total} 项</span></div>${lines.map((x,i)=>`<label class="checkline ${t.done.includes(i)?'checked':''}"><input data-k="step" value="${i}" type="checkbox" ${t.done.includes(i)?'checked':''} ${t.closed||t.who!='本人提车'&&!t.subject||i==total-1&&t.block?'disabled':''}><div><b>${esc(x.split('｜')[0])}</b><p>${esc(x.split('｜').slice(1).join('｜'))}</p></div></label>`).join('')}</div>
  <div class="column">${section(t.closed?'已完成':'异常与提交',t.closed?`<div class="speech">${t.closed} · ${allCars[t.ix]||allCars[0]} · ${n} 项确认</div>${btn('course','查看学习记录','award','primary',training)}`:`${t.block?`<div class="warn">${esc(t.block)}<p>完成前请先解决此项。</p></div>${btn('resolveTask','填写处理结果','check','outline')}`:btn('handoff','登记异常演练','circle-alert','outline')}<div class="divider"></div>${btn('finish','提交实操结果','circle-check','primary full')}`)}
  ${section('练习记录',t.events.map(e=>`<p class="logitem">${esc(e)}</p>`).join(''))}
  ${section('交付参考',live().filter(x=>x.d==1).map(x=>btn('doc',esc(x.title)+ic('chevron-right',16),'','lineitem',x.id)).join(''))}</div></div>`
 }
 return empty('交付核验流程请在交付业务系统完成','本系统不保留独立交付核验自查清单；如需查阅交付标准 SOP 或参与交付课程实操，请前往知识中心或我的学习。',row(go('lib','进入知识中心','library-big','primary'),go('learn','我的学习','book-marked','outline')))
}
function blockForm(resolve){
 openModal(resolve?'异常处理结果':'登记交付异常',`<form data-f="block"><input name="resolve" type="hidden" value="${resolve?1:0}">${field(resolve?'处理与复核结果':'异常描述',area('text','',resolve?'记录谁已确认，处理结果是什么。':'写明待核对项目。此单将暂停签收。'))}<button class="primary">确认保存</button></form>`)
}
function saveBlock(f){
 const t=task(),msg=f.text.trim()
 if(!msg)return toast('请先填写说明')
 if(f.resolve=='1'){t.events.push('异常已处理 · '+msg);t.block='';t.state='交付中'}
 else{t.events.push('登记异常 · '+msg);t.block=msg;t.done=t.done.filter(i=>i!=doc(102).steps.length-1);t.state='有异常'}
 save();closeModal();render(true)
}
function finishDelivery(){
 const t=task(),a=doc(102),c=classOf(view.practice)
 if(!t||t.closed)return toast('任务已结束或不存在')
 if(view.practice&&(!canStudy(c)||!c.practice||!student(c).exam))return toast('请重新检查课程与考试进度')
 if(t.block)return toast('仍有未处理的异常，无法完成')
 if(!valid(a)||t.v!=a.v||t.done.length!=a.steps.length)return toast('请完成全部核验项目')
 const finish=()=>{t.closed=today();t.snapshot=[...a.steps];t.state='已交付';t.events.push('全部项目确认完成')}
 if(view.practice)return commitWorkflow(()=>{finish();student(c).passed=today();recordPractice(c)},()=>{nav('course',{id:view.practice},true);toast('实操通过，学习档案已更新')})
}

/* ========== 竞品对标（独立于商品中台 db.vehicles，仅存 db.competitors） ========== */
function allCompetitors(){
 if(typeof ensureCompetitors==='function')return ensureCompetitors(db)
 return Array.isArray(db?.competitors)?db.competitors:[]
}
function onlineCompetitorsFor(modelName){
 return allCompetitors().filter(c=>c.status==='online'&&Array.isArray(c.targetVehicles)&&c.targetVehicles.includes(modelName))
}
function compPowerLabel(pt){
 return pt==='ice'?'燃油 ICE':pt==='erev'?'增程 EREV':'纯电 BEV'
}
function compFreshTag(c){
 const fr=competitorFreshness(c)
 if(fr.state==='stale')return `<span class="cmp-badge-stale">${esc(fr.label)}</span>`
 if(fr.state==='soon')return `<span class="cmp-badge-soon">${esc(fr.label)}</span>`
 return `<span class="cmp-badge-fresh">${esc(fr.label)}</span>`
}
function compStatusTag(c){
 if(c.status==='online')return tag('已上线','teal')
 if(c.status==='offline')return tag('已下线','gray')
 return tag(c.reviewStatus==='pending_review'?'待确认草稿':'草稿','orange')
}
function renderCompetitorAdminTab(){
 const list=allCompetitors()
 const targetF=view.compTargetFilter||'all'
 const stF=view.compStatusFilter||'all'
 const frF=view.compFreshFilter||'all'
 const q=(view.compQuery||'').trim().toLowerCase()
 const filtered=list.filter(c=>{
  if(targetF!=='all'&&!(c.targetVehicles||[]).includes(targetF))return false
  if(stF!=='all'&&c.status!==stF)return false
  if(frF!=='all'&&competitorFreshness(c).state!==frF)return false
  if(q){
   const hay=[c.id,c.brand,c.name,c.trim,c.priceRange,c.sourceLabel,(c.targetVehicles||[]).join(' '),(c.specs?.cltc||''),(c.objections||[]).map(o=>o.q+' '+o.a).join(' ')].join(' ').toLowerCase()
   if(!hay.includes(q))return false
  }
  return true
 })
 const staleCnt=list.filter(c=>competitorFreshness(c).state==='stale').length
 const soonCnt=list.filter(c=>competitorFreshness(c).state==='soon').length
 const draftCnt=list.filter(c=>c.status==='draft').length
 const rowsHtml=filtered.map(c=>{
  const canOp=isOwner()
  const toggleLbl=c.status==='online'?'下线':'上架'
  return `<tr>
   <td>
    <div class="row wrap" style="gap:6px;align-items:center"><b>${esc(competitorDisplayName(c))}</b><span class="tag ${c.powerType==='erev'?'purple':c.powerType==='ice'?'orange':'blue'}" style="font-size:10.5px">${esc(compPowerLabel(c.powerType))}</span></div>
    <small class="muted">${esc(c.trim||'—')}</small>
   </td>
   <td>${(c.targetVehicles||[]).map(v=>`<span class="tag gray" style="margin:2px 3px 2px 0">${esc(v)}</span>`).join('')||'<span class="muted">未关联</span>'}</td>
   <td><div><b>${esc(c.priceRange||'—')}</b></div><small class="muted">采集于 ${esc(c.collectedAt||'—')}</small></td>
   <td>${compFreshTag(c)}</td>
   <td><b>${(c.objections||[]).length}</b> 条</td>
   <td>${compStatusTag(c)}</td>
   <td>
    <div class="row wrap" style="gap:4px">
     ${canOp?btn('compEdit','编辑','','outline slim',c.id):''}
     ${canOp?btn('compToggleStatus',toggleLbl,'',c.status==='online'?'outline slim':'light slim',c.id):''}
     ${canOp?btn('compDelete','删除','','danger slim',c.id):''}
    </div>
   </td>
  </tr>`
 }).join('')
 return `<div class="panel" style="padding:12px 16px;margin-bottom:14px">
  <div class="between wrap" style="gap:10px;margin-bottom:10px">
   <div class="row wrap" style="gap:8px;align-items:center">
    <small class="muted" style="font-weight:600">关联车型：</small>
    <select data-k="compTargetFilter" style="padding:5px 10px;font-size:12.5px">
     <option value="all" ${targetF==='all'?'selected':''}>全部自家车型</option>
     ${models.map(mn=>`<option value="${esc(mn)}" ${targetF===mn?'selected':''}>${esc(mn)}</option>`).join('')}
    </select>
    <small class="muted" style="font-weight:600">状态：</small>
    <select data-k="compStatusFilter" style="padding:5px 10px;font-size:12.5px">
     <option value="all" ${stF==='all'?'selected':''}>全部状态 (${list.length})</option>
     <option value="online" ${stF==='online'?'selected':''}>已上线</option>
     <option value="draft" ${stF==='draft'?'selected':''}>待确认草稿 (${draftCnt})</option>
     <option value="offline" ${stF==='offline'?'selected':''}>已下线</option>
    </select>
    <small class="muted" style="font-weight:600">保鲜期：</small>
    <select data-k="compFreshFilter" style="padding:5px 10px;font-size:12.5px">
     <option value="all" ${frF==='all'?'selected':''}>全部</option>
     <option value="stale" ${frF==='stale'?'selected':''}>已超期 (${staleCnt})</option>
     <option value="soon" ${frF==='soon'?'selected':''}>临期 (${soonCnt})</option>
    </select>
   </div>
   <form data-f="compSearch" class="row veh-search-form" style="gap:6px">
    <input name="q" value="${esc(view.compQuery||'')}" placeholder="搜品牌、竞品名、话术关键词…" style="padding:6px 12px;font-size:12.5px">
    <button type="submit" class="outline slim">搜索</button>
    ${(targetF!=='all'||stF!=='all'||frF!=='all'||q)?btn('compFilterReset','重置','','light slim',''):''}
   </form>
  </div>
  <div class="row wrap" style="gap:8px;font-size:12px;color:#64748b">
   <span>独立存放在竞品库（不混入商品中台自家车型档案）</span>
   ${staleCnt?`<span class="cmp-badge-stale">⚠ ${staleCnt} 款超 30 天待更新</span>`:''}
   ${draftCnt?`<span class="tag orange">${draftCnt} 款待审核草稿</span>`:''}
  </div>
 </div>
 <div class="panel" style="padding:0;overflow:hidden">
  <div class="table-wrap">
   <table class="data-table cmp-admin-table">
    <thead><tr><th>竞品车型</th><th>对标自家车型</th><th>公开参考价与采集日期</th><th>保鲜状态</th><th>应对话术数</th><th>状态</th><th>操作</th></tr></thead>
    <tbody>${rowsHtml||`<tr><td colspan="7" style="text-align:center;padding:28px;color:#64748b">当前筛选条件下暂无竞品记录</td></tr>`}</tbody>
   </table>
  </div>
 </div>`
}
function renderVehicleCompTab(m,veh,v0,list){
 if(!list.length){
  return section('竞品对标参考',empty('当前车型暂无已上线的竞品对标参考','运营人员可在「知识管理 → 车型与竞品 → 竞品对标」中维护并上线。',isOwner()?btn('goVehAdminComp','前往竞品对标后台','arrow-up-right','outline slim',''):''))
 }
 const myPrice=veh?.priceRange||'以配置器为准'
 const myCltc=v0?.[4]||'以官网为准'
 const myCharge=veh?.power?.chargeNote||v0?.[7]?.battery||'800V / 400V 按版型'
 const myCockpit=veh?.smart?.cabin||'澎湃智能座舱 · 人车家全生态'
 const myAdas=v0?.[7]?.adas||'按版型支持高阶智驾'
 const myPt=compPowerLabel(veh?.powertrain||'bev')
 return `<div class="cmp-front-list">${list.map(c=>{
  const fr=competitorFreshness(c)
  const srcHref=safeHttpUrl(c.sourceUrl)
  const sf=c.stdFields||{}
  const coreVal=(k,fallback)=>{const raw=String(sf[k]?.value??'').trim();if(raw&&raw!=='待核实')return fmtValWithUnit(raw,sf[k]?.unit||'')||raw;return fallback||'—'}
  const anchorTrim=resolveCompTrim(c,'').trim
  const trimValOf=k=>anchorTrim&&String(anchorTrim[k]??'').trim()?String(anchorTrim[k]).trim():''
  const trimRangeTxt=anchorTrim
   ?(c.powerType==='erev'
    ?`纯电 ${trimValOf('cltc')||'—'}${trimValOf('combCltc')?' / 综合 '+trimValOf('combCltc'):''}`
    :`CLTC ${trimValOf('cltc')||'—'}`)
   :''
  // 若运营在 stdFields 单独维护了与车系汇总不同的续航口径（含单位），需在详情 Tab 中一并呈现，避免覆盖手工维护值
  const sfCltcRaw=String(sf.cltc?.value??'').trim()
  const cltcOverride=sfCltcRaw&&sfCltcRaw!=='待核实'&&sfCltcRaw!==String(c.specs?.cltc??'').trim()?fmtValWithUnit(sfCltcRaw,sf.cltc?.unit||''):''
  const rangeCell=anchorTrim?(cltcOverride?`${trimRangeTxt}（${cltcOverride}）`:trimRangeTxt):coreVal('cltc',c.specs?.cltc)
  const ownTrimDrive=v0?.[7]?.drive||'—'
  const ownTrimBattery=v0?.[7]?.battery||'—'
  const ownTrimVoltage=v0?.[7]?.voltage||'—'
  const specRows=[
   ['动力类型',myPt,compPowerLabel(c.powerType),''],
   ...(anchorTrim?[['主力参考版型',`${veh?.anchorTrim||m}（我方主力锚点）`,`${competitorTrimTitle(c,anchorTrim)}（${anchorTrim.trimStatus||'在售'}）`,'']]:[]),
   ['参考价',myPrice,anchorTrim&&trimValOf('price')||coreVal('priceRange',c.priceRange||'以官网为准'),''],
   ['公开权益',veh?.promo||veh?.policy||'以配置器为准',coreVal('publicPromo',c.publicPromo||'以对方官网最新公告为准'),''],
   ['续航参考',myCltc,rangeCell,''],
   ...(anchorTrim?[
    ['驱动形式',ownTrimDrive,trimValOf('drive')||'—',''],
    ['电池包',ownTrimBattery,trimValOf('battery')||'—',''],
    ['高压平台架构',ownTrimVoltage,trimValOf('hv_platform')||'—','']
   ]:[]),
   ['补能方式',myCharge,anchorTrim?(trimValOf('charge')||coreVal('charge',c.specs?.charge)):coreVal('charge',c.specs?.charge),''],
   ['智能座舱',myCockpit,anchorTrim?(trimValOf('cockpit')||coreVal('cockpit',c.specs?.cockpit)):coreVal('cockpit',c.specs?.cockpit),''],
   ['智驾能力',myAdas,anchorTrim?(trimValOf('adas')||coreVal('adas',c.specs?.adas)):coreVal('adas',c.specs?.adas),''],
   ['车身尺寸',veh?.dimensions||'—',coreVal('space',c.specs?.space),'']
  ].map(([k,us,them,meta])=>({label:k,us,them,vis:'public',calMismatch:false}))
  // 动态追加 L2/L3/stdFields 扩展参数与 extraHighlights（按归一化标签去重、过滤仅内部与双方均空项）
  const normLbl=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,'')
  const coreKeySet=new Set(['priceRange','publicPromo','cltc','charge','cockpit','adas','space','hv_platform','fast_charge_10_80','cold_range_retention'])
  const hideInternal=!isOwner()||view.cmpViewMode==='public'
  const isEmptyCell=v=>{const s=String(v??'').trim();return !s||s==='—'||s==='待核实'}
  const seenExt=new Set(specRows.map(r=>normLbl(r.label)))
  const ownExtLookup=new Map()
  if(veh){
   ensureVehicleLayerFields(veh)
   matchingFieldTemplateGroups(veh).forEach(g=>(g.fields||[]).forEach(fd=>{
    const tv=veh.tplFieldValues?.[fd.key]
    const val=fmtValWithUnit(tv?.value,tv?.unit||fd.unit)
    ownExtLookup.set(normLbl(fd.label),{label:fd.label,val,cal:tv?.caliber||fd.caliber||'',vis:fd.visibility||'public'})
   }))
   ;(veh.customFields||[]).forEach(cf=>{
    const val=fmtValWithUnit(cf.value,cf.unit)
    ownExtLookup.set(normLbl(cf.label),{label:cf.label,val,cal:cf.caliber||'',vis:cf.visibility||'public'})
   })
  }
  const pushExtRow=(label,compVal,compCal,compVis,compUnit='')=>{
   const lbl=String(label||'').trim()
   if(!lbl)return
   const nk=normLbl(lbl)
   if(seenExt.has(nk))return
   seenExt.add(nk)
   const own=ownExtLookup.get(nk)
   const vis=(compVis==='internal'||own?.vis==='internal')?'internal':'public'
   if(hideInternal&&vis==='internal')return
   const themStr=fmtValWithUnit(compVal,compUnit)||'—'
   const usStr=own?.val&&String(own.val).trim()?String(own.val).trim():'—'
   if(isEmptyCell(usStr)&&isEmptyCell(themStr))return
   const calMismatch=!!(own?.cal&&compCal&&own.cal!==compCal)
   specRows.push({label:lbl,us:usStr,them:themStr,vis,calMismatch,ownCal:own?.cal||'',compCal:compCal||''})
  }
  Object.entries(sf).forEach(([k,obj])=>{
   if(coreKeySet.has(k)||!obj||typeof obj!=='object')return
   pushExtRow(obj.label||k,obj.value,obj.caliber||'',obj.visibility||'public',obj.unit||'')
  })
  ;(c.extraHighlights||[]).forEach(ex=>{
   if(ex?.label)pushExtRow(ex.label,ex.value,'',ex.visibility||'public',ex.unit||'')
  })
  return `<section class="panel cmp-card">
   <div class="between wrap" style="gap:8px;margin-bottom:8px">
    <div class="row wrap" style="gap:8px;align-items:center">
     <h3 style="margin:0;font-size:17px">${esc(competitorDisplayName(c))}</h3>
     <span class="cmp-ref-pill">竞品参考 · 采集于 ${esc(c.collectedAt||'—')}</span>
     ${anchorTrim?`<span class="cmp-ref-pill cmp-trim-pill">主力锚点 · ${esc(anchorTrim.trim)}</span>`:''}
     <span class="tag ${c.powerType==='erev'?'purple':c.powerType==='ice'?'orange':'blue'}">${esc(compPowerLabel(c.powerType))}</span>
    </div>
    <div class="row wrap" style="gap:6px">
     ${btn('compareWithComp','加入对比表 PK','git-compare-arrows','outline slim',`${m}|${c.id}`)}
    </div>
   </div>
   <div class="muted" style="font-size:12.5px;margin-bottom:8px">参考版型：${esc(anchorTrim?competitorTrimTitle(c,anchorTrim):(c.trim||'—'))} · 参考价：<b>${esc(anchorTrim&&trimValOf('price')||coreVal('priceRange',c.priceRange||'以官网为准'))}</b> · 公开权益：${esc(coreVal('publicPromo',c.publicPromo||'以对方官网最新公告为准'))}</div>
   ${fr.state==='stale'?`<div class="cmp-stale-banner">⚠ 数据已超 ${esc(c.freshDays||30)} 天待更新（采集于 ${esc(c.collectedAt||'—')}，距今 ${fr.daysAgo} 天），报价请以对方官网最新公告为准。</div>`:''}
   <div class="table-wrap" style="margin:10px 0">
    <table class="data-table cmp-mini-tbl">
     <thead><tr><th>对比维度</th><th>我方 · ${esc(m)}</th><th>竞品参考 · ${esc(anchorTrim?competitorTrimTitle(c,anchorTrim):competitorDisplayName(c))}</th></tr></thead>
     <tbody>${specRows.map(r=>`<tr><td><b>${esc(r.label)}</b>${r.vis==='internal'?' <span class="vf-mbadge is-internal">仅内部</span>':''}${r.calMismatch?` <span class="cmp-cal-pill" title="自家口径：${esc(r.ownCal)} vs 竞品口径：${esc(r.compCal)}">口径不同</span>`:''}</td><td>${esc(r.us)}</td><td>${esc(r.them)}</td></tr>`).join('')}</tbody>
    </table>
   </div>
   <div class="twocol" style="gap:10px;margin:10px 0">
    <div class="cmp-pro-box is-us"><b>我方客观优势</b><ul>${(c.prosUs||[]).map(p=>`<li>${esc(p)}</li>`).join('')||'<li class="muted">待补充</li>'}</ul></div>
    <div class="cmp-pro-box is-them"><b>竞品客观优势</b><ul>${(c.prosThem||[]).map(p=>`<li>${esc(p)}</li>`).join('')||'<li class="muted">待补充</li>'}</ul></div>
   </div>
   <div class="cmp-obj-wrap">
    <b style="font-size:13.5px;display:block;margin-bottom:6px">常见客户异议 &amp; 合规应对话术（${(c.objections||[]).length}）</b>
    ${(c.objections||[]).map(o=>`<div class="cmp-obj-item">
     <div class="between wrap" style="gap:6px"><div class="cmp-obj-q">问：${esc(o.q)}</div>${btn('compCopyScript','复制话术','copy','outline slim',o.a)}</div>
     <div class="cmp-obj-a">答：${esc(o.a)}</div>
    </div>`).join('')||'<p class="muted">暂无应对话术</p>'}
   </div>
   <div class="cmp-redline-box"><b>禁说红线：</b>${esc(c.redline||'严禁贬损竞品，报价与政策须说明以对方官网为准。')}</div>
   <div class="muted" style="font-size:11.5px;margin-top:6px">来源说明：${esc(c.sourceLabel||'公开资料（演示示例）')}${srcHref?` · <a href="${esc(srcHref)}" target="_blank" rel="noopener noreferrer">查看公开链接 ↗</a>`:''}</div>
  </section>`
 }).join('')}</div>`
}

/* ========== 竞品 AI 一键导入 + 运营二次确认 ========== */
const COMP_AI_SAMPLES={
 l6:`品牌：理想
车型：理想 L6
版型：Pro / Max
动力：增程 EREV
参考价：24.98万 - 27.98万
公开权益：官网公开限时金融与充电权益（演示示例，以官网为准）
续航：纯电 212km / 综合 1390km
补能：增程可油可电，支持快充
座舱：双联屏 + 8295P 芯片，家庭舒适座舱
智驾：Pro 为 AD Pro / Max 为 AD Max
尺寸：4925×1960×1735mm
对标自家车型：YU7
我方优势：纯电驱动静谧平顺与低能耗日常通勤成本；800V 超充补能与运动操控质感；人车家全生态互联
对方优势：增程方案长途无里程焦虑；五座家庭大空间与座椅舒适配置口碑
异议问：理想 L6 是增程且适合全家出行，为什么还要看纯电 YU7？
异议答：如果经常跑长途且沿途充电不便，增程确实方便；如果日常城市通勤为主、具备家充或快充条件，纯电 YU7 的静谧性、低能耗和补能体验会更有优势。建议您按实际路线试驾对比。
红线：严禁攻击增程技术落后或贬损竞品安全；报价须说明以对方官网最新公告为准。
来源：官网公开参数页（演示示例）`,
 p7p:`品牌：小鹏
车型：小鹏 P7+
版型：长续航 Max / 超长续航 Max
动力：纯电 BEV
参考价：18.68万 - 21.88万
公开权益：官网公开选装与金融方案（演示示例，以官网为准）
续航：602km / 710km
补能：800V 高压快充
座舱：大屏智能座舱 + 后排娱乐屏
智驾：全系标配高阶智驾硬件（视觉方案）
尺寸：5056×1937×1512mm
对标自家车型：新一代 SU7
我方优势：底盘驾控质感与赛道级工程调校；人车家全生态与手机互联体验；高配版性能与品牌生态粘性
对方优势：入门售价门槛较低且全系智驾配置突出；车身尺寸与后排腿部空间宽敞
异议问：小鹏 P7+ 价格更低、空间还大，SU7 的价值点在哪里？
异议答：两台车取向不同，P7+ 偏重家用大空间和性价比，SU7 更注重驾驶质感、生态互联和整车造型体验。建议您亲自试驾体验两车的操控反馈和座舱交互，选最适合自己用车场景的。
红线：严禁贬损纯视觉方案安全性或散播未证实传闻；报价与政策以对方官网最新公告为准。
来源：官网公开配置公告（演示示例）`
}
let compModalState=null
function extractCompetitorCandidate(raw,sourceFile=''){
 const text=String(raw||'').trim()
 const kv={}
 text.split(/\r?\n/).forEach(line=>{
  const m=line.match(/^([^：:]{1,12})[：:]\s*(.+)$/)
  if(m)kv[m[1].trim()]=m[2].trim()
 })
 const pick=(keys,fallback='')=>{for(const k of keys){if(kv[k])return kv[k]}return fallback}
 const splitList=s=>String(s||'').split(/[；;。\n]/).map(x=>x.trim()).filter(Boolean)
 const powerRaw=pick(['动力','动力类型'],text)
 const powerType=/增程|erev/i.test(powerRaw)?'erev':(/燃油|ice|发动机/i.test(powerRaw)?'ice':'bev')
 const rawTargets=pick(['对标自家车型','对标车型','关联车型'],'')
 let targetVehicles=rawTargets?rawTargets.split(/[、,，/;\s]+/).map(s=>s.trim()).filter(x=>models.includes(x)):[]
 if(!targetVehicles.length){
  targetVehicles=models.filter(mn=>text.includes(mn))
 }
 if(!targetVehicles.length)targetVehicles=[powerType==='erev'&&models.includes('YU7')?'YU7':models[0]]
 const brand=pick(['品牌'],/理想/.test(text)?'理想':/小鹏/.test(text)?'小鹏':/特斯拉|Tesla/i.test(text)?'Tesla':/极氪/.test(text)?'极氪':/问界/.test(text)?'问界':'')
 const name=pick(['车型','车型名','名称'],'')
 const qText=pick(['异议问','常见问题'],`客户对比 ${brand||''}${name||'该竞品'} 时怎么选？`)
 const aText=pick(['异议答','应对话术'],`两款车型各有优势定位，建议您结合日常通勤距离、补能条件和试驾体验综合对比选择；报价与政策以对方官网最新公告为准。`)
 const fieldSources={brand:'ai_import',name:'ai_import',trim:'ai_import',powerType:'ai_import',priceRange:'ai_import',publicPromo:'ai_import',specs:'ai_import',prosUs:'ai_import',prosThem:'ai_import',objections:'ai_import',redline:'ai_import',sourceLabel:'ai_import'}
 return {
  id:'',
  isNew:true,
  fromAi:true,
  sourceFile:sourceFile||'粘贴文本',
  brand,
  name,
  trim:pick(['版型','参考版型'],'主销版型'),
  powerType,
  priceRange:pick(['参考价','价格','售价'],''),
  publicPromo:pick(['公开权益','权益','公开政策'],'以对方官网最新公告为准'),
  specs:{
   cltc:pick(['续航','CLTC'],text.match(/\d{3,4}\s*km(?:\s*[\/／]\s*\d{3,4}\s*km)?/i)?.[0]||''),
   charge:pick(['补能','充电'],/800V/i.test(text)?'800V 高压快充':'快充 / 按版型'),
   cockpit:pick(['座舱','车机'],'智能座舱（待核对）'),
   adas:pick(['智驾','辅助驾驶'],'高阶智驾硬件（待核实）'),
   space:pick(['尺寸','空间'],text.match(/\d{4}\s*[×x*]\s*\d{4}\s*[×x*]\s*\d{4}\s*mm/i)?.[0]||'')
  },
  targetVehicles,
  prosUs:splitList(pick(['我方优势'],'生态互联与驾控体验')),
  prosThem:splitList(pick(['对方优势'],'品牌与空间表现各有特点')),
  objections:[{q:qText,a:aText}],
  redline:pick(['红线','合规红线'],'严禁贬损竞品安全性或虚构未公开降价传闻；报价与政策必须说明「以对方官网最新公告为准」。'),
  sourceLabel:pick(['来源','来源说明'],sourceFile?`导入文件：${sourceFile}（演示示例）`:'公开公告文本抽取（演示示例）'),
  sourceUrl:safeHttpUrl(pick(['来源链接','链接'],'')),
  collectedAt:today(),
  freshDays:30,
  status:'draft',
  reviewStatus:'pending_review',
  fieldSources,
  picks:{brand:true,name:true,trim:true,priceRange:true,publicPromo:true,cltc:true,charge:true,cockpit:true,adas:true,space:true,sourceLabel:true,prosUs:true,prosThem:true,redline:true}
 }
}
function openCompAiImportModal(){
 if(!isOwner())return toast('仅总部或内容负责人可执行 AI 导入')
 const initTargets=models.includes('YU7')?['YU7']:[models[0]]
 compModalState={step:1,raw:'',sourceFile:'',step1Targets:[...initTargets]}
 nav('cmpAiImport',{step:1})
}
function loadCompAiSample(key){
 const ta=$('#compAiRaw')
 if(!ta)return
 ta.value=COMP_AI_SAMPLES[key]||COMP_AI_SAMPLES.l6
 if(compModalState){
  compModalState.raw=ta.value
  compModalState.sourceFile=key==='p7p'?'小鹏P7+_公开公告示例.txt':'理想L6_公开公告示例.txt'
 }
 const pref=key==='p7p'?['新一代 SU7']:['YU7']
 $$('[data-comp-s1-target]').forEach(el=>{el.checked=pref.includes(el.dataset.compS1Target)})
 if(compModalState)compModalState.step1Targets=[...pref]
 renderCompStep1UnionPreview(pref)
 toast('已填入示例公告文本，点击「AI 智能提取候选」进入第 2 步核对')
}
function runCompAiExtract(){
 if(!isOwner())return toast('无权操作')
 const raw=($('#compAiRaw')?.value||compModalState?.raw||'').trim()
 if(!raw)return toast('请先粘贴公告文本或点击示例按钮')
 const s1Els=$$('[data-comp-s1-target]')
 const s1Targets=s1Els.length?s1Els.filter(el=>el.checked).map(el=>el.dataset.compS1Target):(compModalState?.step1Targets||[])
 const cand=extractCompetitorCandidate(raw,compModalState?.sourceFile||'粘贴文本')
 if(s1Targets.length)cand.targetVehicles=s1Targets
 const {unionRows,extraHighlights}=buildAiUnionExtraction(cand,cand.targetVehicles,raw)
 compModalState={
  step:2,...cand,
  anchorTrim:cand.trim||'',
  unionRows,extraHighlights,
  pairLinks:{},activePairKey:'__default__',
  stdFields:{}
 }
 // 严格按第 2 步勾选落库：此处不再提前预写入 st.stdFields，提取结果仅暂存于 st.unionRows
 if(view.p!=='cmpAiImport')nav('cmpAiImport',{step:2})
 else render(true)
}
function normalizeCompTrims(arr){
 return (Array.isArray(arr)?arr:[]).map(t=>{
  const base={trim:'',price:'',trimStatus:'在售',drive:'',cltc:'',combCltc:'',fuelCons:'',battery:'',hv_platform:'',charge:'',adas:'',cockpit:''}
  const src=t&&typeof t==='object'?t:{}
  const out={...base}
  Object.keys(src).forEach(k=>{out[k]=src[k]})
  if(!TRIM_STATUS_VALUES.includes(String(out.trimStatus||'').trim()))out.trimStatus='在售'
  return out
 })
}
function applyCompTrimDerivedToState(st,{syncDom=false}={}){
 if(!st||typeof st!=='object')return
 st.trims=normalizeCompTrims(st.trims)
 const trims=st.trims.filter(t=>String(t.trim||'').trim())
 const names=trims.map(t=>String(t.trim).trim())
 if(names.length)st.trim=names.join(' / ')
 const derivedRange=compTrimPriceRange(trims)
 const derivedSpecs={}
 ;['cltc','charge','cockpit','adas'].forEach(k=>{const agg=compAggregateTrimField(trims,k);if(agg)derivedSpecs[k]=agg})
 if(derivedRange){
  st.priceRange=derivedRange
  st.stdFields=st.stdFields||{}
  const prev=st.stdFields.priceRange&&typeof st.stdFields.priceRange==='object'?st.stdFields.priceRange:{}
  st.stdFields.priceRange={label:'公开参考价',unit:'',caliber:'指导价',source:'manual',updatedAt:today(),ttlDays:30,visibility:'public',...prev,value:derivedRange}
 }
 if(Object.keys(derivedSpecs).length){
  st.specs={...(st.specs||{}),...derivedSpecs}
  st.stdFields=st.stdFields||{}
  const defs=typeof CMP_CORE_DEFS!=='undefined'?CMP_CORE_DEFS:[]
  Object.entries(derivedSpecs).forEach(([k,v])=>{
   const def=defs.find(d=>d.key===k)
   const prev=st.stdFields[k]&&typeof st.stdFields[k]==='object'?st.stdFields[k]:{}
   st.stdFields[k]={label:(def&&def.label)||prev.label||k,unit:'',caliber:(def&&def.caliber)||prev.caliber||'',source:'manual',updatedAt:today(),ttlDays:(def&&def.ttlDays)||90,visibility:'public',...prev,value:v}
  })
 }
 if(trims.length&&!trims.some(t=>String(t.trim).trim()===String(st.anchorTrim||'').trim())){
  const defAnchor=st.isNew?'':(DEFAULT_COMPETITORS.find(d=>d.id===st.id)?.anchorTrim||'')
  st.anchorTrim=trims.some(t=>t.trim===defAnchor)?defAnchor:String(trims[0].trim).trim()
 }
 if(syncDom){
  const setVal=(sel,v)=>{const el=document.querySelector(sel);if(el)el.value=v}
  setVal('[data-comp-std-val="priceRange"]',st.priceRange||'')
  setVal('[data-comp-std-val="cltc"]',st.specs?.cltc||'')
  setVal('[data-comp-std-val="charge"]',st.specs?.charge||'')
  setVal('[data-comp-std-val="cockpit"]',st.specs?.cockpit||'')
  setVal('[data-comp-std-val="adas"]',st.specs?.adas||'')
  const anchorInp=document.querySelector('[data-comp-f="anchorTrim"]');if(anchorInp)anchorInp.value=st.anchorTrim||''
  const trimInp=document.querySelector('[data-comp-f="trim"]');if(trimInp)trimInp.value=st.trim||''
  const prEl=document.getElementById('compTrimPriceRange');if(prEl)prEl.textContent=st.priceRange||'—'
  const anEl=document.getElementById('compTrimAnchor');if(anEl)anEl.textContent=st.anchorTrim||'—'
 }
}
function buildCompTrimsEditorHtml(st){
 const trims=Array.isArray(st.trims)?st.trims:[]
 const canEdit=typeof isOwner==='function'&&isOwner()
 const isErev=st.powerType==='erev'
 const fieldHtml=(t,i,f,label,ph='')=>`<label class="cmp-trim-field"><span>${esc(label)}</span><input type="text" data-comp-trim-idx="${i}" data-comp-trim-f="${f}" value="${esc(t?.[f]||'')}" placeholder="${esc(ph)}" ${!canEdit?'disabled':''}></label>`
 const statusHtml=(t,i)=>`<label class="cmp-trim-field"><span>销售状态</span><select data-comp-trim-idx="${i}" data-comp-trim-f="trimStatus" ${!canEdit?'disabled':''}>${TRIM_STATUS_VALUES.map(v=>`<option value="${v}" ${String(t?.trimStatus||'在售')===v?'selected':''}>${v}</option>`).join('')}</select></label>`
 return `<div class="cmp-trims-box" id="compTrimsBox">
  <div class="between wrap" style="gap:8px;margin-bottom:8px">
   <div>
    <b style="font-size:13.5px">竞品版型子表（单版型对单版型 PK · ${trims.length} 个版型）</b>
    <div class="muted" style="font-size:12px;margin-top:2px">每个版型独立维护价格 / 续航 / 驱动 / 电池 / 高压平台 / 补能 / 智驾 / 座舱参数；保存后对比页按单版型精准对标。当前汇总参考价：<b id="compTrimPriceRange">${esc(st.priceRange||'—')}</b> · 主力锚点：<b id="compTrimAnchor">${esc(st.anchorTrim||'—')}</b></div>
   </div>
   ${canEdit?btn('compTrimAdd','添加版型','plus','outline slim',''):''}
  </div>
  <div class="cmp-trim-cards">${trims.length?trims.map((t,i)=>{
    const isAnchor=String(t?.trim||'').trim()&&String(t.trim).trim()===String(st.anchorTrim||'').trim()
    return `<div class="cmp-trim-card ${isAnchor?'is-anchor':''}" data-comp-trim-card="${i}">
     <div class="cmp-trim-card-hd">
      <div class="cmp-trim-card-title">版型 #${i+1}${isAnchor?'<span class="cmp-trim-anchor-badge">当前锚点</span>':''}</div>
      <div class="cmp-trim-card-acts">
       ${canEdit?btn('compTrimAnchor',isAnchor?'当前锚点':'设为锚点',isAnchor?'check':'target',isAnchor?'light slim':'outline slim',String(i)):''}
       ${canEdit?btn('compTrimDel','删除','trash-2','outline slim',String(i)):''}
      </div>
     </div>
     <div class="cmp-trim-fields">
      ${fieldHtml(t,i,'trim','版型名 *','如：长续航全轮驱动版')}
      ${fieldHtml(t,i,'price','官方指导价 *','如：27.19 万')}
      ${statusHtml(t,i)}
      ${fieldHtml(t,i,'drive','驱动形式','如：双电机四驱')}
      ${fieldHtml(t,i,'cltc',isErev?'CLTC 纯电续航':'CLTC 续航','如：713 km')}
      ${isErev?fieldHtml(t,i,'combCltc','综合续航（增程）','如：1350 km'):''}
      ${isErev?fieldHtml(t,i,'fuelCons','亏电油耗（增程）','如：6.8 L/100km（WLTC 亏电）'):''}
      ${fieldHtml(t,i,'battery','电池包','如：78.4 kWh 电池包')}
      ${fieldHtml(t,i,'hv_platform','高压平台','如：800V 高压平台')}
      ${fieldHtml(t,i,'charge','快充 / 补能','如：800V 高压快充')}
      ${fieldHtml(t,i,'adas','智驾硬件','如：激光雷达 + 高阶智驾')}
      ${fieldHtml(t,i,'cockpit','座舱 / 车机','如：15.4 英寸中控屏 · AMD Ryzen 车机')}
     </div>
    </div>`
  }).join(''):`<div class="cmp-trim-empty">暂无版型子表，点击右上角「添加版型」维护单版型参数</div>`}</div>
 </div>`
}
function syncCompTrimFieldFromEl(el){
 if(!compModalState||!el)return
 const st=compModalState
 const i=+el.dataset.compTrimIdx,f=el.dataset.compTrimF
 if(!Array.isArray(st.trims)||!st.trims[i]||!f)return
 const oldName=String(st.trims[i].trim||'').trim()
 const val=String(el.value??'')
 st.trims[i][f]=val
 st._trimsDirty=true
 if(f==='trim'&&oldName&&String(st.anchorTrim||'').trim()===oldName)st.anchorTrim=val.trim()
 if(f==='trim'||f==='price'||f==='trimStatus')applyCompTrimDerivedToState(st,{syncDom:true})
}
function addCompTrim(){
 if(!isOwner())return toast('仅总部或内容负责人可维护竞品版型')
 if(!compModalState)return
 syncCompModalStateFromDom()
 compModalState.trims=normalizeCompTrims(compModalState.trims)
 compModalState.trims.push({trim:'新版型',price:'',trimStatus:'在售',drive:'',cltc:'',combCltc:'',fuelCons:'',battery:'',hv_platform:'',charge:'',adas:'',cockpit:''})
 compModalState._trimsDirty=true
 applyCompTrimDerivedToState(compModalState)
 render(true)
 toast('已添加竞品版型，请完善参数后保存')
}
function delCompTrimPrompt(idx){
 if(!isOwner())return toast('仅总部或内容负责人可维护竞品版型')
 if(!compModalState)return
 syncCompModalStateFromDom()
 const tr=normalizeCompTrims(compModalState.trims)[+idx]
 if(!tr)return toast('未找到该竞品版型')
 compModalState._pendingTrimDel=String(idx)
 const nm=String(tr.trim||'未命名版型').trim()
 openModal('确认删除竞品版型',`<p>确认删除版型「${esc(nm)}」？删除后保存竞品时生效，且不会在后续迁移中自动恢复。</p><div class="row spacing">${btn('compTrimDelConfirm','确认删除','trash-2','danger',String(idx))}${btn('close','取消','','outline','')}</div>`)
}
function confirmDelCompTrim(idx){
 if(!isOwner())return toast('仅总部或内容负责人可维护竞品版型')
 if(!compModalState)return
 syncCompModalStateFromDom()
 const list=normalizeCompTrims(compModalState.trims)
 const i=+idx
 if(i<0||i>=list.length)return toast('未找到该竞品版型')
 const removed=list.splice(i,1)[0]
 compModalState.trims=list
 const removedName=String(removed?.trim||'').trim()
 if(removedName&&String(compModalState.anchorTrim||'').trim()===removedName){
  compModalState.anchorTrim=String(list.find(t=>String(t.trim||'').trim())?.trim||'')
 }
 compModalState._trimsDirty=true
 compModalState._pendingTrimDel=null
 applyCompTrimDerivedToState(compModalState)
 closeModal()
 render(true)
 toast(`已删除竞品版型：${removedName||'未命名版型'}${list.length?'，汇总参考价已刷新':''}`)
}
function setCompTrimAnchor(idx){
 if(!isOwner())return toast('仅总部或内容负责人可维护竞品版型')
 if(!compModalState)return
 syncCompModalStateFromDom()
 const tr=normalizeCompTrims(compModalState.trims)[+idx]
 if(!tr)return toast('未找到该竞品版型')
 const nm=String(tr.trim||'').trim()
 if(!nm)return toast('请先填写版型名称')
 compModalState.anchorTrim=nm
 compModalState._trimsDirty=true
 applyCompTrimDerivedToState(compModalState)
 render(true)
 toast(`已将「${nm}」设为主力对标锚点`)
}
function openCompEditModal(id){
 if(!isOwner())return toast('仅总部或内容负责人可维护竞品对标')
 const existing=id?allCompetitors().find(c=>c.id===id):null
 if(existing){
  const cloned=structuredClone(existing)
  ensureCompetitorSchema(cloned)
  cloned.stdFields=hydrateCompStdFields(cloned)
  cloned.trims=normalizeCompTrims(cloned.trims)
  compModalState={
   step:2,isNew:false,fromAi:false,
   ...cloned,
   _trimsDirty:false,
   manualExtraOpen:false,
   activePairKey:(cloned.targetVehicles&&cloned.targetVehicles[0])||'__default__',
   picks:{brand:true,name:true,trim:true,priceRange:true,publicPromo:true,cltc:true,charge:true,cockpit:true,adas:true,space:true,sourceLabel:true,prosUs:true,prosThem:true,redline:true}
  }
 }else{
  compModalState={
   step:2,isNew:true,fromAi:false,id:'',
   brand:'',name:'',trim:'',anchorTrim:'',powerType:'bev',priceRange:'',publicPromo:'',
   specs:{cltc:'',charge:'',cockpit:'',adas:'',space:''},
   trims:[],_trimsDirty:false,
   targetVehicles:[models[0]],
   prosUs:[],prosThem:[],
   objections:[{q:'',a:''}],
   pairLinks:{},activePairKey:models[0]||'__default__',
   stdFields:{},extraHighlights:[],manualExtraOpen:false,
   redline:'严禁贬损竞品安全性或虚构未公开降价传闻；报价与政策必须说明「以对方官网最新公告为准」。',
   sourceLabel:'',sourceUrl:'',collectedAt:today(),freshDays:30,
   status:'draft',reviewStatus:'pending_review',
   fieldSources:{},
   picks:{brand:true,name:true,trim:true,priceRange:true,publicPromo:true,cltc:true,charge:true,cockpit:true,adas:true,space:true,sourceLabel:true,prosUs:true,prosThem:true,redline:true}
  }
 }
 nav('cmpEdit',{compId:id||''})
}
function collectCompRedlineHits(st){
 const pairTexts=Object.values(st.pairLinks||{}).flatMap(pl=>[...(pl.myAdvantages||[]),...(pl.cmpAdvantages||[]),...(pl.objectionScripts||[]).map(o=>o.a||'')])
 const buf=[
  ...(st.prosUs||[]),
  ...(st.prosThem||[]),
  ...(st.objections||[]).map(o=>o.a||''),
  ...pairTexts
 ].join('\n')
 return scanCompetitorRedlines(buf)
}
function getActivePairData(st){
 const pk=st.activePairKey||'__default__'
 if(pk!=='__default__'&&st.pairLinks?.[pk]){
  const pl=st.pairLinks[pk]
  return {
   prosUs:pl.myAdvantages||[],
   prosThem:pl.cmpAdvantages||[],
   focusTip:pl.focusTip||'',
   objections:Array.isArray(pl.objectionScripts)&&pl.objectionScripts.length?pl.objectionScripts:[{q:'',a:''}]
  }
 }
 return {
  prosUs:st.prosUs||[],
  prosThem:st.prosThem||[],
  focusTip:'',
  objections:Array.isArray(st.objections)&&st.objections.length?st.objections:[{q:'',a:''}]
 }
}
function findStdFieldEntry(stdFields,u){
 if(!stdFields||typeof stdFields!=='object')return null
 if(stdFields[u.key]&&typeof stdFields[u.key]==='object')return {key:u.key,entry:stdFields[u.key]}
 const nk=normalizeCompFieldLabel(u.label)
 const hit=Object.entries(stdFields).find(([k,v])=>v&&typeof v==='object'&&normalizeCompFieldLabel(v.label||k)===nk)
 return hit?{key:hit[0],entry:hit[1]}:null
}
function buildCompDynamicFieldsHtml(st){
 const targets=Array.isArray(st.targetVehicles)?st.targetVehicles.filter(Boolean):[]
 const union=unionFieldsForVehicles(targets)
 const std=st.stdFields||{}
 const groups=ensureVehicleFieldTemplates(db)
 const coreSet=new Set(union.map(u=>u.key))
 const coreNormLabels=new Set(union.map(u=>normalizeCompFieldLabel(u.label)))
 const l1List=union.filter(u=>u.layer==='L1')
 const l2List=union.filter(u=>u.layer==='L2')
 const l3List=union.filter(u=>u.layer==='L3')
 const renderFieldRow=u=>{
  const hit=findStdFieldEntry(std,u)
  const val=String(hit?.entry?.value??'').trim()
  const cal=String(hit?.entry?.caliber??u.caliber??'').trim()
  const src=hit?.entry?.source||(st.fieldSources?.specs==='ai_import'?'ai':'manual')
  const vis=hit?.entry?.visibility||u.visibility||'public'
  const unit=hit?.entry?.unit||u.unit||''
  const ttl=hit?.entry?.ttlDays||u.ttlDays||90
  const isCore=CMP_CORE_KEY_SET.has(u.key)
  const srcCls=src==='ai'||src==='ai_import'?'is-ai':'is-manual'
  const srcLbl=src==='ai'||src==='ai_import'?'AI':'人工'
  const fromTip=u.fromVehicles?.length&&u.layer!=='L1'?`<small class="muted" style="font-size:11px">来自：${esc(u.fromVehicles.join('、'))}</small>`:''
  const placeholder=u.placeholder||`请输入${u.label}${unit?`（${unit}）`:''}`
  return `<div class="cmp-dyn-row" data-cmp-dyn-key="${esc(u.key)}">
   <div class="between wrap" style="gap:4px;margin-bottom:3px">
    <span class="row wrap" style="gap:5px;align-items:center">
     ${isCore?`<input type="checkbox" data-comp-pick="${esc(u.key)}" ${(st.picks||{})[u.key]!==false?'checked':''} style="width:14px;height:14px;margin:0;flex:0 0 auto">`:''}
     <b style="font-size:12.5px">${esc(u.label)}${u.key==='priceRange'?' *':''}</b>
     ${unit?`<span class="vf-mbadge is-cal">${esc(unit)}</span>`:''}
     <span class="vf-mbadge ${srcCls}">${srcLbl}</span>
     <span class="vf-mbadge ${vis==='internal'?'is-internal':'is-pub'}">${vis==='internal'?'仅内部':'可对客'}</span>
    </span>
    ${fromTip}
   </div>
   <div class="cmp-dyn-inputs">
    <input type="text" data-comp-std-val="${esc(u.key)}" data-comp-std-label="${esc(u.label)}" data-comp-std-layer="${esc(u.layer)}" data-comp-std-unit="${esc(unit)}" data-comp-std-vis="${esc(vis)}" data-comp-std-ttl="${esc(ttl)}" value="${esc(val)}" placeholder="${esc(placeholder)}">
    <input type="text" class="cmp-dyn-cal" data-comp-std-cal="${esc(u.key)}" value="${esc(cal)}" placeholder="口径" title="口径可微调">
   </div>
  </div>`
 }
 // 取消勾选自家车时保护已填但不在当前关联并集中的参数（绝不静默丢数据）
 const orphans=Object.entries(std).filter(([k,obj])=>{
  if(!obj||typeof obj!=='object')return false
  const val=String(obj.value??'').trim()
  if(!val)return false
  return !coreSet.has(k)&&!coreNormLabels.has(normalizeCompFieldLabel(obj.label||k))
 })
 const orphanHtml=orphans.length?`<details class="cmp-orphan-box" open>
  <summary><b>已填但未在当前关联车型模板中的参数（${orphans.length} 项）</b> <small class="muted">保留数据防丢失，可继续编辑或清空</small></summary>
  <div class="cmp-dyn-list">${orphans.map(([k,obj])=>`<div class="cmp-dyn-row is-orphan">
   <div class="between wrap" style="gap:4px;margin-bottom:3px">
    <span class="row wrap" style="gap:5px;align-items:center">
     <b style="font-size:12.5px">${esc(obj.label||k)}</b>
     ${obj.unit?`<span class="vf-mbadge is-cal">${esc(obj.unit)}</span>`:''}
     <span class="vf-mbadge ${obj.visibility==='internal'?'is-internal':'is-pub'}">${obj.visibility==='internal'?'仅内部':'可对客'}</span>
    </span>
    ${btn('compClearOrphan','清空','','link',k)}
   </div>
   <div class="cmp-dyn-inputs">
    <input type="text" data-comp-std-val="${esc(k)}" data-comp-std-label="${esc(obj.label||k)}" data-comp-std-layer="ORPHAN" data-comp-std-unit="${esc(obj.unit||'')}" data-comp-std-vis="${esc(obj.visibility||'public')}" data-comp-std-ttl="${esc(obj.ttlDays||90)}" value="${esc(obj.value||'')}">
    <input type="text" class="cmp-dyn-cal" data-comp-std-cal="${esc(k)}" value="${esc(obj.caliber||'')}" placeholder="口径">
   </div>
  </div>`).join('')}</div>
 </details>`:''
 const addFormHtml=st.manualExtraOpen?`<div class="cmp-extra-add-form">
  <div class="between" style="margin-bottom:6px"><b style="font-size:12.5px">添加额外参数（页内保存即时生效）</b>${btn('compToggleAddExtra','收起','','link','')}</div>
  <div class="twocol" style="gap:8px;margin-bottom:6px">
   <input type="text" id="cmpNewExLabel" placeholder="字段名 *（如：零百加速 / 电芯品牌）">
   <input type="text" id="cmpNewExVal" placeholder="参数值 *">
  </div>
  <div class="twocol" style="gap:8px;margin-bottom:6px">
   <input type="text" id="cmpNewExUnit" placeholder="单位（可选，如 s / mm）">
   <input type="text" id="cmpNewExCal" placeholder="口径（可选，如 官方标称）">
  </div>
  <div class="twocol" style="gap:8px;margin-bottom:8px">
   <select id="cmpNewExVis"><option value="public">可对客</option><option value="internal">仅内部</option></select>
   <select id="cmpNewExScope">
    <option value="self">仅本竞品</option>
    ${groups.map(g=>`<option value="tpl:${esc(g.id)}">同时补入「${esc(g.name)}」模板</option>`).join('')}
   </select>
  </div>
  <div class="row" style="justify-content:flex-end;gap:6px">
   ${btn('compAddExtraField','确认添加参数','plus','primary slim','')}
  </div>
 </div>`:`<div style="margin-top:8px">${btn('compToggleAddExtra','+ 添加额外参数','','outline slim','')}</div>`
 return `
  <div class="cmp-dyn-meta">
   <span>对齐清单：<b>L1 ${l1List.length} 项</b> · <b>L2 ${l2List.length} 项</b> · <b>L3 ${l3List.length} 项</b>（共 ${union.length} 项）</span>
   ${!targets.length?'<div class="cmp-dyn-tip">勾选关联自家对标车型后，将自动补齐该车型的分类模板与自定义参数</div>':''}
  </div>
  <div class="cmp-dyn-group">
   <div class="cmp-dyn-hd">L1 通用核心（${l1List.length} 项）</div>
   <div class="cmp-dyn-list">${l1List.map(renderFieldRow).join('')}</div>
  </div>
  ${l2List.length?`<div class="cmp-dyn-group">
   <div class="cmp-dyn-hd">L2 分类模板（${l2List.length} 项 · 随所选自家车型动力/标签动态生成）</div>
   <div class="cmp-dyn-list">${l2List.map(renderFieldRow).join('')}</div>
  </div>`:''}
  ${l3List.length?`<div class="cmp-dyn-group">
   <div class="cmp-dyn-hd">L3 单车自定义（${l3List.length} 项 · 同步自所选自家车自定义字段）</div>
   <div class="cmp-dyn-list">${l3List.map(renderFieldRow).join('')}</div>
  </div>`:''}
  ${orphanHtml}
  ${addFormHtml}`
}
function refreshCompDynamicFields(){
 if(!compModalState)return
 syncCompModalStateFromDom()
 const wrap=$('#compDynamicFieldsWrap')
 if(wrap)wrap.innerHTML=buildCompDynamicFieldsHtml(compModalState)
 // 同步右侧对标视角 tab，保证勾选/取消勾选自家车时 tab 实时更新
 const pairTabsWrap=$('#compPairTabsWrap')
 if(pairTabsWrap){
  const st=compModalState
  const activePk=st.activePairKey||'__default__'
  if(activePk!=='__default__'&&!(st.targetVehicles||[]).includes(activePk)){
   st.activePairKey='__default__'
  }
  const curPk=st.activePairKey||'__default__'
  pairTabsWrap.innerHTML=`<button type="button" class="chip ${curPk==='__default__'?'selected':''}" data-a="compSwitchPair" data-v="__default__">默认兜底话术</button>`+(st.targetVehicles||[]).map(mn=>`<button type="button" class="chip ${curPk===mn?'selected':''}" data-a="compSwitchPair" data-v="${esc(mn)}">对标 · ${esc(mn)}${st.pairLinks?.[mn]?' ✓':''}</button>`).join('')
 }
}
function addManualCompExtraField(){
 if(!isOwner()||!compModalState)return toast('无权操作')
 syncCompModalStateFromDom()
 const label=($('#cmpNewExLabel')?.value||'').trim()
 const value=($('#cmpNewExVal')?.value||'').trim()
 const unit=($('#cmpNewExUnit')?.value||'').trim()
 const caliber=($('#cmpNewExCal')?.value||'标配/选装').trim()
 const visibility=$('#cmpNewExVis')?.value==='internal'?'internal':'public'
 const scope=$('#cmpNewExScope')?.value||'self'
 if(!label)return toast('请填写参数字段名')
 if(!value)return toast('请填写参数值')
 const key='ext_'+Date.now().toString(36).slice(-4)+'_'+Math.random().toString(36).slice(-2)
 compModalState.stdFields=compModalState.stdFields||{}
 compModalState.stdFields[key]={label,value,unit,caliber,source:'manual',updatedAt:compModalState.collectedAt||today(),ttlDays:90,visibility}
 let tplMsg=''
 if(scope.startsWith('tpl:')){
  const gid=scope.slice(4)
  const grp=ensureVehicleFieldTemplates(db).find(g=>g.id===gid)
  if(grp&&!grp.fields.some(fd=>normalizeCompFieldLabel(fd.label)===normalizeCompFieldLabel(label))){
   grp.fields.push({key,label,unit,caliber,visibility,ttlDays:90})
   tplMsg=`，并已补入「${grp.name}」分类模板`
  }
 }
 compModalState.manualExtraOpen=false
 refreshCompDynamicFields()
 toast(`已添加额外参数「${label}」${tplMsg}`)
}
function addAiExtraRow(){
 if(!isOwner()||!compModalState)return toast('无权操作')
 syncCompModalStateFromDom()
 const label=($('#cmpAiExLabel')?.value||'').trim()
 const value=($('#cmpAiExVal')?.value||'').trim()
 const unit=($('#cmpAiExUnit')?.value||'').trim()
 const caliber=($('#cmpAiExCal')?.value||'标配/选装').trim()
 const visibility=$('#cmpAiExVis')?.value==='internal'?'internal':'public'
 const scope=$('#cmpAiExScope')?.value||'self'
 if(!label)return toast('请填写参数字段名')
 if(!value)return toast('请填写参数值')
 const key='ext_'+Date.now().toString(36).slice(-4)+'_'+Math.random().toString(36).slice(-2)
 let promoteGroupId='',promoteGroupName=''
 if(scope.startsWith('tpl:')){
  promoteGroupId=scope.slice(4)
  const grp=ensureVehicleFieldTemplates(db).find(g=>g.id===promoteGroupId)
  promoteGroupName=grp?.name||''
 }
 compModalState.unionRows=compModalState.unionRows||[]
 compModalState.unionRows.push({
  key,label,unit,layer:'EXTRA',
  sourceGroup:promoteGroupName?`额外新增（保存时补入「${promoteGroupName}」模板）`:'额外新增（仅本竞品）',
  value,ownCaliber:caliber,aiCaliber:caliber,
  source:'manual',ttlDays:90,visibility,
  mismatch:false,picked:true,manualFilled:true,origUnverified:false,
  isManualAdded:true,promoteGroupId
 })
 compModalState.aiExtraOpen=false
 render(true)
 toast(`已加入待确认清单「${label}」${promoteGroupName?'（保存时将同步补入分类模板）':''}`)
}
function clearCompOrphanField(key){
 if(!isOwner()||!compModalState)return
 syncCompModalStateFromDom()
 if(compModalState.stdFields&&key)delete compModalState.stdFields[key]
 refreshCompDynamicFields()
 toast('已清空该未对齐参数')
}
function buildCompEditorInnerHtml(st){
 const hits=collectCompRedlineHits(st)
 const p=st.picks||{}
 const chk=(k,lbl)=>`<label class="cmp-fchk"><input type="checkbox" data-comp-pick="${k}" ${p[k]!==false?'checked':''}><span>${lbl}</span></label>`
 const activePk=st.activePairKey||'__default__'
 const pairData=getActivePairData(st)
 const pairTabsHtml=`<div class="cmp-pair-tabs" id="compPairTabsWrap">
  <button type="button" class="chip ${activePk==='__default__'?'selected':''}" data-a="compSwitchPair" data-v="__default__">默认兜底话术</button>
  ${(st.targetVehicles||[]).map(mn=>`<button type="button" class="chip ${activePk===mn?'selected':''}" data-a="compSwitchPair" data-v="${esc(mn)}">对标 · ${esc(mn)}${st.pairLinks?.[mn]?' ✓':''}</button>`).join('')}
 </div>`
 const groups=ensureVehicleFieldTemplates(db)
 const unionSectionHtml=Array.isArray(st.unionRows)&&st.unionRows.length?`<div class="cmp-union-box">
  <div class="between wrap" style="gap:6px;margin-bottom:6px">
   <b style="font-size:13.5px">按自家字段并集对齐提取清单（共 ${st.unionRows.length} 项）</b>
   <small class="muted">模拟 AI 未识别的新增字段已标为「待核实」，可直接输入补齐（填写即自动勾选采纳）</small>
  </div>
  <div class="table-wrap"><table class="data-table cmp-union-tbl">
   <thead><tr><th style="width:52px;white-space:nowrap">采纳</th><th>字段名</th><th>AI 提取值</th><th>口径</th><th>来源</th><th>状态</th></tr></thead>
   <tbody>${st.unionRows.map((r,i)=>{
    const isUnv=r.value==='待核实'||!String(r.value||'').trim()
    const statusBadge=r.isManualAdded&&!isUnv?'<span class="vf-mbadge is-manual">已添加</span>':r.manualFilled?'<span class="vf-mbadge is-manual">已手补</span>':isUnv?'<span class="vf-mbadge is-master">待核实</span>':r.mismatch?`<span class="vf-mbadge is-stale" title="自家口径：${esc(r.ownCaliber)} vs AI 口径：${esc(r.aiCaliber)}">口径差异</span>`:'<span class="vf-mbadge is-pub">对齐</span>'
    const srcBadge=(r.manualFilled||r.isManualAdded)?'<span class="vf-mbadge is-manual">人工</span>':'<span class="vf-mbadge is-ai">AI</span>'
    return `<tr class="${r.mismatch&&!r.manualFilled?'is-cal-warn':''}" data-cmp-union-row="${i}">
    <td><input type="checkbox" data-comp-union-pick="${i}" ${r.picked?'checked':''} style="width:15px;height:15px"></td>
    <td><b>${esc(r.label)}</b>${r.unit?` <span class="vf-mbadge is-cal">${esc(r.unit)}</span>`:''}${r.visibility==='internal'?' <span class="vf-mbadge is-internal">仅内部</span>':''}<br><small class="muted">${esc(r.sourceGroup)}</small></td>
    <td><input type="text" data-comp-union-val="${i}" value="${esc(r.value)}" class="${isUnv?'is-unverified':''}" style="width:100%;padding:5px 8px;font-size:12.5px"></td>
    <td><small>${esc(r.aiCaliber||r.ownCaliber||'—')}</small></td>
    <td data-cmp-union-src="${i}">${srcBadge}</td>
    <td data-cmp-union-st="${i}">${statusBadge}</td>
   </tr>`}).join('')}</tbody>
  </table></div>
  ${st.aiExtraOpen?`<div class="cmp-extra-add-form" style="margin-top:8px">
   <div class="between" style="margin-bottom:6px"><b style="font-size:12.5px">添加额外参数（先加入上方清单，保存时统一落库）</b>${btn('compAiToggleAddExtra','收起','','link','')}</div>
   <div class="twocol" style="gap:8px;margin-bottom:6px">
    <input type="text" id="cmpAiExLabel" placeholder="字段名 *（如：车载冰箱 / 电芯品牌）">
    <input type="text" id="cmpAiExVal" placeholder="字段值 *">
   </div>
   <div class="twocol" style="gap:8px;margin-bottom:6px">
    <input type="text" id="cmpAiExUnit" placeholder="单位（可选，如 L / s）">
    <input type="text" id="cmpAiExCal" placeholder="口径（可选，如 标配/选装）">
   </div>
   <div class="twocol" style="gap:8px;margin-bottom:8px">
    <select id="cmpAiExVis"><option value="public">可对客</option><option value="internal">仅内部</option></select>
    <select id="cmpAiExScope">
     <option value="self">仅本竞品</option>
     ${groups.map(g=>`<option value="tpl:${esc(g.id)}">同时补入「${esc(g.name)}」模板</option>`).join('')}
    </select>
   </div>
   <div class="row" style="justify-content:flex-end;gap:6px">
    ${btn('compAiToggleAddExtra','取消','','outline slim','')}
    ${btn('compAiAddExtraRow','确认加入清单','check','primary slim','')}
   </div>
  </div>`:`<div style="margin-top:8px">${btn('compAiToggleAddExtra','添加额外参数','plus','outline slim','')}</div>`}
 </div>`:''
 const extraSectionHtml=Array.isArray(st.extraHighlights)&&st.extraHighlights.length?`<details class="cmp-extra-box" open>
  <summary><b>发现竞品额外亮点（模板外 · ${st.extraHighlights.length} 项）</b> <small class="muted">可选仅作该竞品备注，或直接补入我方对应分类模板（两种选择都会保留在当前竞品参数中）</small></summary>
  <div class="cmp-extra-list">${st.extraHighlights.map((ex,i)=>`<div class="cmp-extra-row">
   <label class="cmp-fchk"><input type="checkbox" data-comp-extra-pick="${i}" ${ex.picked?'checked':''}><span><b>${esc(ex.label)}</b></span></label>
   <span class="muted" style="font-size:12px;flex:1;min-width:120px">${esc(ex.value||'')}</span>
   <select data-comp-extra-act="${i}" style="padding:4px 8px;font-size:12px">
    <option value="note" ${ex.action!=='promote'?'selected':''}>仅作该竞品备注</option>
    <option value="promote" ${ex.action==='promote'?'selected':''}>补入我方「${esc((groups.find(g=>g.id===ex.targetGroup)||groups[0])?.name||'分类')}」模板</option>
   </select>
  </div>`).join('')}</div>
 </details>`:''
 const stdMetaBadges=st.isNew?'':`<div class="row wrap" style="gap:6px;margin-bottom:4px"><small class="muted">客观参数一份真值：</small>${renderFieldMetaBadges({source:st.fieldSources?.specs==='ai_import'?'ai':'manual',caliber:'指导价',visibility:'public',ttlDays:Number(st.freshDays)||30,updatedAt:st.collectedAt||today()},{showAllVis:true})}</div>`
 const leftCoreParamsHtml=st.fromAi?`
    <div class="muted" style="font-size:12px;padding:8px 10px;border-radius:8px;background:#f8fafc;border:1px solid #e2e8f0;line-height:1.55">公开参考价、公开权益及各 L1 / L2 / L3 参数请直接在上方「按自家字段并集对齐提取清单」中核对修改与勾选（单一真值源，未勾选的项不会写入数据库）。</div>
 `:`<div id="compDynamicFieldsWrap" class="cmp-dyn-wrap">${buildCompDynamicFieldsHtml(st)}</div>`
 return `
  ${st.fromAi?`<div class="cmp-ai-note">演示版 AI 抽取 · 来源：${esc(st.sourceFile||'文本粘贴')} · 已按所选自家车字段并集对齐，请逐项核对确认后再上线</div>`:''}
  <div id="compRedlineAlert" class="cmp-redline-alert" ${hits.length?'':'hidden'}>
   <b>🚨 合规红线预警：</b>检测到贬损/绝对化违规词：<b>${esc(hits.join('、'))}</b>。请修改为客观中性表述后再确认上线！
  </div>
  ${unionSectionHtml}
  ${extraSectionHtml}
  ${!st.fromAi?buildCompTrimsEditorHtml(st):''}
  <div class="cmp-page-grid" id="compEditForm">
   <div class="cmp-ai-col">
    <h4 class="cmp-col-title">基础信息与动态对齐参数（一份真值）</h4>
    ${stdMetaBadges}
    <div class="twocol" style="gap:10px">
     <div class="field">${chk('brand','品牌 *')}<input type="text" data-comp-f="brand" value="${esc(st.brand||'')}" placeholder="如 Tesla / 理想"></div>
     <div class="field">${chk('name','车型名 *')}<input type="text" data-comp-f="name" value="${esc(st.name||'')}" placeholder="如 理想 L6"></div>
    </div>
    <div class="twocol" style="gap:10px">
     <div class="field">${chk('trim','参考版型')}<input type="text" data-comp-f="trim" value="${esc(st.trim||'')}" placeholder="如 Pro / Max"></div>
     <div class="field"><span>主力对标版型锚点</span><input type="text" data-comp-f="anchorTrim" value="${esc(st.anchorTrim||'')}" placeholder="如 Model 3 长续航全轮驱动"></div>
    </div>
    <div class="twocol" style="gap:10px">
     <div class="field"><span>动力类型</span><select data-comp-f="powerType"><option value="bev" ${st.powerType==='bev'?'selected':''}>纯电 BEV</option><option value="erev" ${st.powerType==='erev'?'selected':''}>增程 EREV</option><option value="ice" ${st.powerType==='ice'?'selected':''}>燃油 ICE</option></select></div>
     <div class="field"><span>采集日期</span><input type="date" data-comp-f="collectedAt" value="${esc(st.collectedAt||today())}"></div>
    </div>
    <div class="twocol" style="gap:10px">
     <div class="field"><span>保鲜期（天）</span><input type="number" min="1" max="365" data-comp-f="freshDays" value="${esc(st.freshDays||30)}"></div>
     <div class="field">${chk('sourceLabel','公开来源说明 *')}<input type="text" data-comp-f="sourceLabel" value="${esc(st.sourceLabel||'')}" placeholder="官网公开参数页（演示示例）"></div>
    </div>
    <div class="field"><span>公开来源 URL（仅支持 https?://）</span><input type="url" data-comp-f="sourceUrl" value="${esc(st.sourceUrl||'')}" placeholder="https://..."></div>
    ${leftCoreParamsHtml}
   </div>
   <div class="cmp-ai-col">
    <h4 class="cmp-col-title">N:M 对标话术层（按自家车独立维护）</h4>
    <div class="field"><span>关联自家对标车型 *（可多选，切换后左侧参数实时同步）</span>
     <div class="cmp-target-grid">${models.map(mn=>`<label class="cmp-target-chk"><input type="checkbox" data-comp-target="${esc(mn)}" ${(st.targetVehicles||[]).includes(mn)?'checked':''}><span>${esc(mn)}</span></label>`).join('')}</div>
    </div>
    <div class="field"><span>当前维护视角（未单独配时回退默认兜底）</span>${pairTabsHtml}</div>
    ${activePk!=='__default__'?`<div class="field"><span>本对标组合主推重点（仅对 ${esc(activePk)}）</span><input type="text" data-comp-pair-focus="1" value="${esc(pairData.focusTip||'')}" placeholder="例：重点对比 800V 补能速度与 HUD 体验"></div>`:''}
    <div class="field">${chk('prosUs','我方客观优势（每行一条）')}<textarea rows="3" data-comp-f="prosUs" data-comp-scan="1">${esc((pairData.prosUs||[]).join('\n'))}</textarea></div>
    <div class="field">${chk('prosThem','竞品客观优势（每行一条）')}<textarea rows="3" data-comp-f="prosThem" data-comp-scan="1">${esc((pairData.prosThem||[]).join('\n'))}</textarea></div>
    <div class="field">
     <div class="between" style="margin-bottom:4px"><span>常见客户异议 &amp; 合规应对话术</span>${btn('compAddObj','+ 添加话术','','outline slim','')}</div>
     <div id="compObjList">${(pairData.objections||[]).map((o,i)=>`<div class="cmp-obj-edit">
      <div class="between" style="gap:6px;margin-bottom:4px"><small class="muted">话术 #${i+1}</small>${(pairData.objections||[]).length>1?btn('compDelObj','删除','','link',String(i)):''}</div>
      <input type="text" data-comp-obj-q="${i}" value="${esc(o.q||'')}" placeholder="客户异议提问…" style="margin-bottom:4px">
      <textarea rows="2" data-comp-obj-a="${i}" data-comp-scan="1" placeholder="合规中性应对话术…">${esc(o.a||'')}</textarea>
     </div>`).join('')}</div>
    </div>
    <div class="field">${chk('redline','合规红线提示（仅内部）')}<textarea rows="2" data-comp-f="redline">${esc(st.redline||'')}</textarea></div>
   </div>
  </div>
  <div class="cmp-page-foot">
   ${st.fromAi?btn('compBackToStep1','← 返回第 1 步','','outline slim mr-auto',''):btn('cmpBackToAdmin','取消返回','','outline mr-auto','')}
   ${btn('compSaveDraft','存为待审核草稿','','outline','')}
   ${btn('compSaveOnline','确认无误并上线','circle-check','primary','')}
  </div>`
}
function renderCompEditorModal(){
 if(!compModalState)return
 if(view.p==='cmpEdit'||view.p==='cmpAiImport'){render(true);return}
 nav(compModalState.fromAi?'cmpAiImport':'cmpEdit')
}
function cmpEditPage(){
 if(!isOwner())return empty('仅总部或内容负责人可维护竞品对标','',go('home','返回工作台','','primary'))
 if(!compModalState){
  const existing=view.compId?allCompetitors().find(c=>c.id===view.compId):null
  if(existing){
   const cloned=structuredClone(existing);ensureCompetitorSchema(cloned);cloned.stdFields=hydrateCompStdFields(cloned);cloned.trims=normalizeCompTrims(cloned.trims)
   compModalState={step:2,isNew:false,fromAi:false,...cloned,_trimsDirty:false,manualExtraOpen:false,activePairKey:(cloned.targetVehicles&&cloned.targetVehicles[0])||'__default__',picks:{brand:true,name:true,trim:true,priceRange:true,publicPromo:true,cltc:true,charge:true,cockpit:true,adas:true,space:true,sourceLabel:true,prosUs:true,prosThem:true,redline:true}}
  }else{
   compModalState={step:2,isNew:true,fromAi:false,id:'',brand:'',name:'',trim:'',anchorTrim:'',powerType:'bev',priceRange:'',publicPromo:'',specs:{cltc:'',charge:'',cockpit:'',adas:'',space:''},trims:[],_trimsDirty:false,targetVehicles:[models[0]],prosUs:[],prosThem:[],objections:[{q:'',a:''}],pairLinks:{},activePairKey:models[0]||'__default__',stdFields:{},extraHighlights:[],manualExtraOpen:false,redline:'严禁贬损竞品安全性或虚构未公开降价传闻；报价与政策必须说明「以对方官网最新公告为准」。',sourceLabel:'',sourceUrl:'',collectedAt:today(),freshDays:30,status:'draft',reviewStatus:'pending_review',fieldSources:{},picks:{brand:true,name:true,trim:true,priceRange:true,publicPromo:true,cltc:true,charge:true,cockpit:true,adas:true,space:true,sourceLabel:true,prosUs:true,prosThem:true,redline:true}}
  }
 }
 const st=compModalState
 const title=st.isNew?'新建竞品对标参考':`编辑竞品对标 · ${competitorDisplayName(st)}`
 return `<div class="cmp-page-shell">
  <div class="cmp-page-back">${btn('cmpBackToAdmin','← 返回车型与竞品','','outline slim','')}</div>
  ${pageHead(title,'独立宽屏编辑页 · 左侧动态跟随所选自家车型维护一份客观参数真值，右侧按自家车型独立维护 N:M 对标话术。','')}
  <div class="cmp-page-card">${buildCompEditorInnerHtml(st)}</div>
 </div>`
}
function cmpAiImportPage(){
 if(!isOwner())return empty('仅总部或内容负责人可执行 AI 导入','',go('home','返回工作台','','primary'))
 const initTargets=compModalState?.step1Targets?.length?compModalState.step1Targets:(models.includes('YU7')?['YU7']:[models[0]])
 if(!compModalState)compModalState={step:1,raw:'',sourceFile:'',step1Targets:[...initTargets]}
 if(compModalState.step===2){
  return `<div class="cmp-page-shell">
   <div class="cmp-page-back">${btn('cmpBackToAdmin','← 返回车型与竞品','','outline slim','')}</div>
   ${pageHead('✨ AI 一键导入竞品 · 第 2 步（核对并确认上线）','已按所选自家车字段并集提取；缺值诚实标「待核实」，口径不一致标黄提醒。',tag('2 / 2 · 运营核对','blue'))}
   <div class="cmp-page-card">${buildCompEditorInnerHtml(compModalState)}</div>
  </div>`
 }
 const union=unionFieldsForVehicles(initTargets)
 const l1Cnt=union.filter(u=>u.layer==='L1').length
 const l2Cnt=union.filter(u=>u.layer==='L2').length
 const l3Cnt=union.filter(u=>u.layer==='L3').length
 const byGrp={}
 union.forEach(u=>{byGrp[u.sourceGroup]=byGrp[u.sourceGroup]||[];byGrp[u.sourceGroup].push(u.label)})
 const previewHtml=`<div class="cmp-union-preview">
  <div class="between wrap" style="gap:6px">
   <span>将按所选自家车的标准字段清单提取：<b>L1 ${l1Cnt} 项 · L2 ${l2Cnt} 项 · L3 ${l3Cnt} 项，共 ${union.length} 项并集</b></span>
   <small class="muted">缺值诚实标「待核实」，绝不杜撰</small>
  </div>
  ${!initTargets.length?'<div class="cmp-dyn-tip" style="margin-top:6px">勾选关联自家对标车型后，将自动补齐该车型的分类模板与自定义参数</div>':''}
  <details style="margin-top:6px" open><summary style="cursor:pointer;font-size:12px;color:#2563eb">展开查看字段来源分组</summary>
   <div style="margin-top:6px;display:flex;flex-direction:column;gap:4px;font-size:12px">${Object.entries(byGrp).map(([g,fs])=>`<div><b>${esc(g)}：</b><span class="muted">${fs.map(esc).join('、')}</span></div>`).join('')}</div>
  </details>
 </div>`
 return `<div class="cmp-page-shell">
  <div class="cmp-page-back">${btn('cmpBackToAdmin','← 返回车型与竞品','','outline slim','')}</div>
  ${pageHead('✨ AI 一键导入竞品 · 第 1 步（选竞品与对标车）','先选竞品与要对标的自家车型，再按字段并集提取；缺值诚实标「待核实」，请运营二次确认后再上线。',tag('1 / 2 · 准备文本','purple'))}
  <div class="cmp-page-card">
   <div class="cmp-ai-note">演示版 AI 抽取 · 仅支持公开参数与合规话术，严禁录入未公开传闻</div>
   <div class="field" style="margin-bottom:12px">
    <span style="font-weight:600;font-size:13px;display:block;margin-bottom:6px">1. 勾选要对标的自家车型（可多选，决定 AI 提取字段并集）*</span>
    <div class="cmp-target-grid">${models.map(mn=>`<label class="cmp-target-chk"><input type="checkbox" data-comp-s1-target="${esc(mn)}" ${initTargets.includes(mn)?'checked':''}><span>${esc(mn)}</span></label>`).join('')}</div>
   </div>
   <div id="compStep1UnionPreview" style="margin-bottom:12px">${previewHtml}</div>
   <div class="row wrap" style="gap:8px;margin-bottom:12px">
    <label class="outline slim" style="display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:8px;cursor:pointer">${ic('file-up',14)}上传 .csv / .tsv / .txt<input type="file" id="compAiFile" data-k="compAiFile" accept=".csv,.tsv,.txt" hidden></label>
    ${btn('compLoadSample','示例：理想 L6 公告文本','','light slim','l6')}
    ${btn('compLoadSample','示例：小鹏 P7+ 公告文本','','light slim','p7p')}
   </div>
   ${field('2. 竞品官网参数公告 / 对比文本粘贴区',`<textarea id="compAiRaw" rows="9" placeholder="粘贴竞品官网参数、权益说明或点击上方一键填入示例…">${esc(compModalState.raw||'')}</textarea>`)}
   <div class="cmp-page-foot">
    ${btn('cmpBackToAdmin','取消返回','','outline mr-auto','')}
    ${btn('compExtract','AI 智能提取候选 →','sparkles','primary','')}
   </div>
  </div>
 </div>`
}
function syncCompModalStateFromDom(){
 const st=compModalState
 if(!st||!$('#compEditForm'))return
 $$('[data-comp-pick]').forEach(el=>{st.picks=st.picks||{};st.picks[el.dataset.compPick]=el.checked})
 $$('[data-comp-union-pick]').forEach(el=>{const i=+el.dataset.compUnionPick;if(st.unionRows?.[i])st.unionRows[i].picked=el.checked})
 $$('[data-comp-union-val]').forEach(el=>{const i=+el.dataset.compUnionVal;if(st.unionRows?.[i])st.unionRows[i].value=el.value.trim()})
 $$('[data-comp-extra-pick]').forEach(el=>{const i=+el.dataset.compExtraPick;if(st.extraHighlights?.[i])st.extraHighlights[i].picked=el.checked})
 $$('[data-comp-extra-act]').forEach(el=>{const i=+el.dataset.compExtraAct;if(st.extraHighlights?.[i])st.extraHighlights[i].action=el.value})
 const trimEls=$$('[data-comp-trim-f]')
 if(trimEls.length&&Array.isArray(st.trims)){
  trimEls.forEach(el=>{
   const i=+el.dataset.compTrimIdx,f=el.dataset.compTrimF
   if(st.trims[i]&&f)st.trims[i][f]=String(el.value||'').trim()
  })
 }
 const activePk=st.activePairKey||'__default__'
 let pairProsUs=null,pairProsThem=null
 $$('[data-comp-f]').forEach(el=>{
  const k=el.dataset.compF
  if(k==='prosUs')pairProsUs=el.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
  else if(k==='prosThem')pairProsThem=el.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
  else if(k==='freshDays')st[k]=Math.max(1,Number(el.value)||30)
  else st[k]=el.value.trim()
 })
 // 采集动态对齐参数（stdFields 为单一真值源）
 const stdEls=$$('[data-comp-std-val]')
 if(stdEls.length){
  st.stdFields=st.stdFields||{}
  stdEls.forEach(el=>{
   const key=el.dataset.compStdVal
   if(!key)return
   const val=el.value.trim()
   const label=el.dataset.compStdLabel||key
   const unit=el.dataset.compStdUnit||''
   const vis=el.dataset.compStdVis==='internal'?'internal':'public'
   const ttl=Math.max(1,Number(el.dataset.compStdTtl)||90)
   const calEl=document.querySelector(`[data-comp-std-cal="${CSS.escape?CSS.escape(key):key}"]`)
   const prev=st.stdFields[key]
   const cal=calEl?calEl.value.trim():(prev?.caliber||'')
   const isOrphan=el.dataset.compStdLayer==='ORPHAN'
   if(!val){
    if(isOrphan||(!CMP_CORE_KEY_SET.has(key)&&!prev?.value)){
     delete st.stdFields[key]
    }else if(prev){
     st.stdFields[key]={...prev,label,value:'',unit,caliber:cal,visibility:vis,ttlDays:ttl}
    }
    return
   }
   const changed=!prev||String(prev.value??'').trim()!==val||String(prev.caliber??'').trim()!==cal
   st.stdFields[key]={
    ...(prev||{}),
    label,value:val,unit,caliber:cal,
    source:changed?'manual':(prev?.source||'manual'),
    updatedAt:changed?today():(prev?.updatedAt||st.collectedAt||today()),
    ttlDays:ttl,visibility:vis
   }
  })
  // 同步回写顶层兼容字段，保持草稿态单一真值
  st.priceRange=String(st.stdFields.priceRange?.value??'').trim()
  st.publicPromo=String(st.stdFields.publicPromo?.value??'').trim()
  st.specs={
   cltc:String(st.stdFields.cltc?.value??'').trim(),
   charge:String(st.stdFields.charge?.value??'').trim(),
   cockpit:String(st.stdFields.cockpit?.value??'').trim(),
   adas:String(st.stdFields.adas?.value??'').trim(),
   space:String(st.stdFields.space?.value??'').trim()
  }
 }else{
  st.specs=st.specs||{}
  $$('[data-comp-spec]').forEach(el=>{st.specs[el.dataset.compSpec]=el.value.trim()})
 }
 st.targetVehicles=$$('[data-comp-target]').filter(el=>el.checked).map(el=>el.dataset.compTarget)
 const objEls=[...document.querySelectorAll('[data-comp-obj-q]')]
 const objs=objEls.map(qEl=>{
  const i=qEl.dataset.compObjQ
  return {q:qEl.value.trim(),a:document.querySelector(`[data-comp-obj-a="${i}"]`)?.value?.trim()||''}
 })
 if(activePk!=='__default__'){
  st.pairLinks=st.pairLinks||{}
  const focusTip=document.querySelector('[data-comp-pair-focus]')?.value?.trim()||''
  st.pairLinks[activePk]={
   myAdvantages:pairProsUs||[],
   cmpAdvantages:pairProsThem||[],
   focusTip,
   objectionScripts:objs
  }
 }else{
  if(pairProsUs!==null)st.prosUs=pairProsUs
  if(pairProsThem!==null)st.prosThem=pairProsThem
  st.objections=objs
 }
}
function updateCompRedlineBanner(){
 syncCompModalStateFromDom()
 const alertEl=$('#compRedlineAlert')
 if(!alertEl||!compModalState)return
 const hits=collectCompRedlineHits(compModalState)
 if(hits.length){
  alertEl.hidden=false
  alertEl.innerHTML=`<b>🚨 合规红线预警：</b>检测到贬损/绝对化违规词：<b>${esc(hits.join('、'))}</b>。请修改为客观中性表述后再确认上线！`
 }else{
  alertEl.hidden=true
 }
}
function saveCompetitorFromModal(mode){
 if(!isOwner())return toast('仅总部或内容负责人可保存竞品对标')
 syncCompModalStateFromDom()
 const st=compModalState
 if(!st)return
 if(st.sourceUrl&&!safeHttpUrl(st.sourceUrl))return toast('公开来源链接仅支持 http:// 或 https://')
 const p=st.picks||{}
 const stdFields=structuredClone(st.stdFields||{})
 const unionRowMap=new Map()
 const promotedNames=[]
 // 严格按 AI 第 2 步勾选落库；取消勾选的行绝不写入新建竞品，也不覆盖已有人工值；额外新增且选补入模板的仅在保存时原子写入
 if(Array.isArray(st.unionRows)){
  const groupsForRows=ensureVehicleFieldTemplates(db)
  st.unionRows.forEach(r=>{
   unionRowMap.set(r.key,r)
   const val=String(r.value||'').trim()
   if(r.picked&&val&&val!=='待核实'){
    stdFields[r.key]={
     label:r.label,value:val,unit:r.unit||'',
     caliber:r.aiCaliber||r.ownCaliber||'',
     source:r.manualFilled||r.isManualAdded?'manual':'ai',
     updatedAt:st.collectedAt||today(),
     ttlDays:r.ttlDays||90,
     visibility:r.visibility||'public'
    }
    if(r.promoteGroupId){
     const grp=groupsForRows.find(g=>g.id===r.promoteGroupId)
     if(grp&&!grp.fields.some(fd=>normalizeCompFieldLabel(fd.label)===normalizeCompFieldLabel(r.label))){
      grp.fields.push({key:r.key,label:r.label,unit:r.unit||'',caliber:r.aiCaliber||r.ownCaliber||'标配/选装',visibility:r.visibility||'public',ttlDays:r.ttlDays||90})
      promotedNames.push(`${r.label}→${grp.name}`)
     }
    }
   }else if(st.isNew){
    delete stdFields[r.key]
   }
  })
 }
 // 处理「发现竞品额外亮点（模板外）」：promote 双写（目标模板 + 当前竞品 stdFields）；note 亦写入 stdFields
 const noteHighlights=[]
 if(Array.isArray(st.extraHighlights)){
  const groups=ensureVehicleFieldTemplates(db)
  st.extraHighlights.forEach((ex,idx)=>{
   if(!ex.picked)return
   const existingKey=Object.keys(stdFields).find(k=>normalizeCompFieldLabel(stdFields[k]?.label||k)===normalizeCompFieldLabel(ex.label))
   const exKey=existingKey||('ext_'+(ex.id||('hl_'+idx))+'_'+Date.now().toString(36).slice(-3))
   const exVal=String(ex.value||'').trim()
   if(ex.action==='promote'){
    const grp=groups.find(g=>g.id===ex.targetGroup)||groups[0]
    let targetFieldKey=exKey
    if(grp){
     const existFd=grp.fields.find(fd=>normalizeCompFieldLabel(fd.label)===normalizeCompFieldLabel(ex.label))
     if(existFd){
      targetFieldKey=existFd.key
     }else{
      const newKey='cmp_'+Date.now().toString(36).slice(-4)+'_'+Math.random().toString(36).slice(-2)
      grp.fields.push({key:newKey,label:ex.label,unit:'',caliber:'标配/选装',visibility:'public',ttlDays:90})
      promotedNames.push(`${ex.label}→${grp.name}`)
      targetFieldKey=newKey
     }
    }
    // 双向回写：既写入我方分类模板，又写入当前竞品自己的 stdFields 与 extraHighlights 溯源
    stdFields[targetFieldKey]={label:ex.label,value:exVal,unit:'',caliber:'标配/选装',source:'ai',updatedAt:st.collectedAt||today(),ttlDays:90,visibility:'public'}
    noteHighlights.push({label:ex.label,value:exVal,promotedTo:grp?.name||'',visibility:'public'})
   }else{
    if(exVal)stdFields[exKey]={label:ex.label,value:exVal,unit:'',caliber:'标配/选装',source:'ai',updatedAt:st.collectedAt||today(),ttlDays:90,visibility:'public'}
    noteHighlights.push({label:ex.label,value:exVal,visibility:'public'})
   }
  })
 }
 // 若非 AI 路径，保留原有 extraHighlights
 const finalExtraHighlights=st.fromAi?noteHighlights:(Array.isArray(st.extraHighlights)?structuredClone(st.extraHighlights):[])
 // 单一真值校验与同步：AI 导入时严格以 unionRows 为唯一真值源，手动编辑时以 stdFields 为真值源
 const coreVal=k=>{
  if(p[k]===false)return ''
  const uRow=unionRowMap.get(k)
  if(st.fromAi&&uRow){
   if(!uRow.picked)return st.isNew?'':String(stdFields[k]?.value??'').trim()
   const v=String(uRow.value??'').trim()
   return (v&&v!=='待核实')?v:''
  }
  return String(stdFields[k]?.value??'').trim()
 }
 const effName=p.name!==false?st.name:''
 const effPrice=coreVal('priceRange')
 const effPromo=coreVal('publicPromo')
 const effSrc=p.sourceLabel!==false?st.sourceLabel:''
 if(!effName)return toast('请填写或勾选竞品车型名')
 if(!effPrice)return toast(st.fromAi?'请在上表勾选并填写「公开参考价」':'请填写或勾选公开参考价')
 if(!st.targetVehicles?.length)return toast('请至少关联 1 款自家对标车型')
 if(!effSrc)return toast('请填写或勾选公开来源说明')
 // 仅当存在有效值时写入核心字段到 stdFields（绝不因取消勾选或空值静默覆写）
 if(effPrice){
  stdFields.priceRange={...(stdFields.priceRange||{}),label:'公开参考价',value:effPrice,unit:'',caliber:stdFields.priceRange?.caliber||'指导价',source:stdFields.priceRange?.source||(st.fromAi?'ai':'manual'),updatedAt:st.collectedAt||today(),ttlDays:30,visibility:'public'}
 }
 if(effPromo){
  stdFields.publicPromo={...(stdFields.publicPromo||{}),label:'公开权益',value:effPromo,unit:'',caliber:stdFields.publicPromo?.caliber||'限时权益价',source:stdFields.publicPromo?.source||(st.fromAi?'ai':'manual'),updatedAt:st.collectedAt||today(),ttlDays:30,visibility:'public'}
 }
 const cleanObj=(st.objections||[]).filter(o=>o.q||o.a)
 const hits=collectCompRedlineHits({...st,objections:cleanObj})
 if(mode==='online'&&hits.length){
  updateCompRedlineBanner()
  return toast(`存在合规红线违规词（${hits.join('、')}），请修改后再上线`)
 }
 const list=allCompetitors()
 const srcTag=st.fromAi?'ai_import':'manual'
 const fieldSources={...(st.fieldSources||{})};
 ['brand','name','trim','priceRange','publicPromo','sourceLabel','prosUs','prosThem','redline'].forEach(k=>{if(p[k]!==false)fieldSources[k]=srcTag})
 if(cleanObj.length)fieldSources.objections=srcTag
 if(p.cltc!==false||p.charge!==false||p.cockpit!==false||p.adas!==false||p.space!==false)fieldSources.specs=srcTag
 const keptTrims=normalizeCompTrims(st.trims).map(t=>{
  const out={...t}
  ;['trim','price','trimStatus','drive','cltc','combCltc','fuelCons','battery','hv_platform','charge','adas','cockpit','space','fast_charge_10_80','cold_range_retention','chassis','seatVent'].forEach(k=>{if(out[k]!==undefined)out[k]=String(out[k]??'').trim()})
  if(!TRIM_STATUS_VALUES.includes(out.trimStatus))out.trimStatus='在售'
  return out
 }).filter(t=>t.trim)
 const effAnchorTrim=(()=>{
  const a=String(st.anchorTrim||'').trim()
  if(!keptTrims.length)return a
  if(a&&keptTrims.some(t=>t.trim===a))return a
  const defAnchor=DEFAULT_COMPETITORS.find(d=>d.id===st.id)?.anchorTrim||''
  if(defAnchor&&keptTrims.some(t=>t.trim===defAnchor))return defAnchor
  return keptTrims[0].trim
 })()
 const rec={
  id:st.id||('CMP-'+String(list.length+1).padStart(2,'0')+'-'+Date.now().toString(36).slice(-3).toUpperCase()),
  brand:p.brand!==false?st.brand:'',
  name:effName,
  trim:p.trim!==false?(keptTrims.length?keptTrims.map(t=>t.trim).join(' / '):st.trim):'',
  trims:keptTrims,
  anchorTrim:effAnchorTrim,
  powerType:st.powerType||'bev',
  targetVehicles:[...st.targetVehicles],
  priceRange:effPrice,
  publicPromo:effPromo,
  specs:{
   cltc:coreVal('cltc'),
   charge:coreVal('charge'),
   cockpit:coreVal('cockpit'),
   adas:coreVal('adas'),
   space:coreVal('space')
  },
  stdFields,
  pairLinks:structuredClone(st.pairLinks||{}),
  extraHighlights:finalExtraHighlights,
  prosUs:p.prosUs!==false?(st.prosUs||[]):[],
  prosThem:p.prosThem!==false?(st.prosThem||[]):[],
  objections:cleanObj,
  redline:p.redline!==false?st.redline:'严禁贬损竞品安全性或虚构未公开降价传闻；报价与政策必须说明「以对方官网最新公告为准」。',
  sourceLabel:effSrc,
  sourceUrl:safeHttpUrl(st.sourceUrl),
  collectedAt:st.collectedAt||today(),
  freshDays:Math.max(1,Number(st.freshDays)||30),
  status:mode==='online'?'online':'draft',
  reviewStatus:mode==='online'?'confirmed':'pending_review',
  updatedAt:today(),
  updatedBy:people[db.person]?.[0]||'总部运营',
  fieldSources
 }
 if(st._trimsDirty&&keptTrims.length&&p.priceRange!==false){
  // 版型子表变更后按 trims[] 自动刷新车系汇总字段（用户当次手改 stdFields 价格时优先尊重手改值）
  if(effPrice===compTrimPriceRange(keptTrims)||!effPrice)rec.priceRange=compTrimPriceRange(keptTrims)||rec.priceRange
  if(rec.priceRange&&rec.stdFields?.priceRange)rec.stdFields.priceRange.value=rec.priceRange
 }
 const idx=list.findIndex(x=>x.id===rec.id)
 if(idx>=0)list[idx]=rec
 else list.unshift(rec)
 compModalState=null
 save();closeModal()
 nav('vehAdmin',{vehAdminTab:'comp'})
 const promoTip=promotedNames.length?`；已将 ${promotedNames.length} 项亮点补入我方分类模板（${promotedNames.join('、')}）并同步写入本竞品参数`:''
 const impTip=formatImpactToast(rec.targetVehicles[0]||'',rec.name)
 toast((mode==='online'?`已确认上线竞品：${competitorDisplayName(rec)}`:`已存为待审核草稿：${competitorDisplayName(rec)}`)+promoTip+impTip)
}
function toggleCompetitorStatus(id){
 if(!isOwner())return toast('仅总部或内容负责人可调整竞品状态')
 const c=allCompetitors().find(x=>x.id===id)
 if(!c)return toast('未找到该竞品记录')
 if(c.status==='online'){
  c.status='offline'
 }else{
  const hits=collectCompRedlineHits(c)
  if(hits.length)return toast(`存在红线违规词（${hits.join('、')}），请先编辑修正后再上线`)
  c.status='online'
  c.reviewStatus='confirmed'
 }
 c.updatedAt=today()
 c.updatedBy=people[db.person]?.[0]||'总部运营'
 save();render(true)
 toast(`${competitorDisplayName(c)} 已${c.status==='online'?'上线':'下线'}`)
}
function deleteCompetitor(id){
 if(!isOwner())return toast('仅总部或内容负责人可删除竞品')
 const list=allCompetitors()
 const idx=list.findIndex(x=>x.id===id)
 if(idx<0)return toast('未找到该竞品记录')
 const removed=list.splice(idx,1)[0]
 save();render(true)
 toast(`已删除竞品：${competitorDisplayName(removed)}`)
}

/* ========== Item 23: 车型三层字段体系（L1 中台锁死 / L2 条件模板 / L3 单车自定义与沉淀）+ 变更反向影响 ========== */
function computeVehicleImpactCounts(modelName,compName=''){
 const key=String(modelName||'').trim()
 const cmpKey=String(compName||'').trim()
 const docs=(db.docs||[]).filter(a=>!a.archived&&!a.recalled&&((key&&docMatchesCar(a,key))||(cmpKey&&`${a.title||''} ${a.tags||''} ${a.answer||''}`.includes(cmpKey)))).length
 const comps=key?allCompetitors().filter(c=>Array.isArray(c.targetVehicles)&&c.targetVehicles.includes(key)).length:0
 const questions=(db.diagQuestions||[]).filter(q=>{
  const txt=`${q.q||''} ${q.why||''} ${(q.opts||[]).join(' ')}`
  return (key&&txt.includes(key))||(cmpKey&&txt.includes(cmpKey))
 }).length
 return {docs,comps,questions}
}
function formatImpactToast(modelName,compName=''){
 const imp=computeVehicleImpactCounts(modelName,compName)
 if(!imp.docs&&!imp.comps&&!imp.questions)return ''
 return ` · 检测到可能受影响：关联知识 ${imp.docs} 篇 · 对标竞品 ${imp.comps} 款 · 考题 ${imp.questions} 道`
}
function renderFieldMetaBadges(meta,opts={}){
 const src=meta?.source||'master'
 const srcLbl=FIELD_SOURCE_LABELS[src]||'中台'
 const srcCls=src==='override'?'is-override':src==='ai'||src==='ai_import'?'is-ai':src==='manual'?'is-manual':'is-master'
 const showCal=!!meta?.caliber
 const vis=meta?.visibility||'public'
 const fr=meta?.ttlDays?fieldFreshness(meta):null
 const showVis=opts.showAllVis||vis==='internal'
 return `<span class="vf-meta-row">
  <span class="vf-mbadge ${srcCls}">${esc(srcLbl)}</span>
  ${showCal?`<span class="vf-mbadge is-cal">${esc(meta.caliber)}</span>`:''}
  ${showVis?`<span class="vf-mbadge ${vis==='internal'?'is-internal':'is-pub'}">${vis==='internal'?'仅内部':'可对客'}</span>`:''}
  ${fr&&fr.state==='stale'?`<span class="vf-mbadge is-stale" title="已超 ${fr.ttl} 天保鲜期（更新于 ${esc(meta.updatedAt||'')}），建议复核">待复核</span>`:''}
 </span>`
}
function getL1FieldsForVehicle(veh){
 if(!veh)return []
 ensureVehicleLayerFields(veh)
 const ov=veh.fieldOverrides||{}
 const fm=veh.fieldMeta||{}
 const syncDate=String(veh.syncedAt||today()).slice(0,10)
 const autoPrice=!veh.priceManual&&(veh.trims||[]).some(t=>!isTrimOffline(t)&&parseTrimPriceWan(t.price)!=null)
 const defs=[
  {key:'gen',label:'代际与年款',masterVal:veh.gen||'—',caliber:'中台主档',ttlDays:180,visibility:'public',scope:'series'},
  {key:'powertrain',label:'动力形式',masterVal:compPowerLabel(veh.powertrain||'bev'),caliber:'中台主档',ttlDays:180,visibility:'public',scope:'series'},
  {key:'bodyType',label:'车身形态',masterVal:veh.bodyType||'—',caliber:'中台主档',ttlDays:180,visibility:'public',scope:'series'},
  {key:'priceRange',label:'指导价区间',masterVal:autoPrice?computeVehiclePriceRange(veh,{forceAuto:true}):(veh.priceRange||(veh.priceManual?'待定价':'以配置器为准')),caliber:'指导价',ttlDays:30,visibility:'public',scope:'series'},
  {key:'batch',label:'资料批次 / 口径版本',masterVal:veh.batch||'—',caliber:'发布批次',ttlDays:90,visibility:'public',scope:'series'}
 ]
 return defs.map(d=>{
  const o=ov[d.key]
  const m=fm[d.key]||{}
  const isOv=!!o
  const baseline=isOv?(o.originalMasterVal??o.masterVal??d.masterVal):d.masterVal
  const isAutoPrice=d.key==='priceRange'&&autoPrice&&!veh.priceManual
  return {
   ...d,
   isOverridden:isOv,
   autoDerived:isAutoPrice,
   readOnly:isAutoPrice&&!isOv,
   value:isOv?o.value:d.masterVal,
   originalMasterVal:baseline,
   pendingMasterVal:o?.pendingMasterVal||'',
   source:isOv?'override':(m.source||'master'),
   caliber:m.caliber||d.caliber,
   visibility:m.visibility||d.visibility,
   ttlDays:m.ttlDays||d.ttlDays,
   updatedAt:isOv?(o.updatedAt||syncDate):(m.updatedAt||syncDate)
  }
 })
}
function detectPromotableCustomFields(scopeModel=''){
 const vehs=db.vehicles||[]
 const groupBuckets={}
 vehs.forEach(v=>{
  ensureVehicleLayerFields(v)
  const grps=matchingFieldTemplateGroups(v)
  const primaryGrp=grps[0]
  if(!primaryGrp)return
  const existingLabels=new Set((primaryGrp.fields||[]).map(f=>String(f.label||'').trim().toLowerCase()))
  ;(v.customFields||[]).forEach(cf=>{
   const lbl=String(cf.label||'').trim()
   if(!lbl)return
   const normLbl=lbl.toLowerCase()
   if(existingLabels.has(normLbl))return
   const bKey=`${primaryGrp.id}::${normLbl}`
   if(!groupBuckets[bKey]){
    groupBuckets[bKey]={groupId:primaryGrp.id,groupName:primaryGrp.name,label:lbl,normLbl,entries:[],sampleUnit:cf.unit||'',sampleCaliber:cf.caliber||'',sampleVisibility:cf.visibility||'public',sampleTtl:cf.ttlDays||90}
   }
   if(!groupBuckets[bKey].entries.some(e=>e.vehName===v.name)){
    groupBuckets[bKey].entries.push({vehName:v.name,cf})
   }
  })
 })
 return Object.values(groupBuckets).filter(b=>b.entries.length>=2&&(!scopeModel||b.entries.some(e=>e.vehName===scopeModel)))
}
function renderPromoteBannerHtml(scopeModel=''){
 if(!isOwner())return ''
 const cands=detectPromotableCustomFields(scopeModel)
 if(!cands.length)return ''
 return `<div class="vf-promote-wrap">${cands.map(c=>`<div class="vf-promote-banner">
  <div class="row wrap" style="gap:8px;align-items:center">
   ${ic('sparkles',14)}
   <span>发现同类车（<b>${c.entries.map(e=>esc(e.vehName)).join('、')}</b>）都有「<b>${esc(c.label)}</b>」</span>
   <span class="vf-mbadge is-cal">${esc(c.groupName)}</span>
  </div>
  ${btn('vehPromoteCustomField','一键沉淀为分类模板','arrow-up-right','primary slim',`${c.groupId}|${c.label}`)}
 </div>`).join('')}</div>`
}
function promoteCustomFieldToTemplate(val){
 if(!isOwner())return toast('仅总部或内容负责人可沉淀分类模板')
 const [groupId,rawLabel]=String(val||'').split('|')
 const label=(rawLabel||'').trim()
 if(!groupId||!label)return toast('参数缺失')
 const groups=ensureVehicleFieldTemplates(db)
 const grp=groups.find(g=>g.id===groupId)
 if(!grp)return toast('未找到目标分类模板')
 const normLbl=label.toLowerCase()
 let newKey=label.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g,'').toLowerCase()
 if(!/^[a-z0-9_]+$/.test(newKey))newKey='cf_'+Date.now().toString(36).slice(-5)
 const existing=grp.fields.find(f=>String(f.label||'').trim().toLowerCase()===normLbl)
 const sample=(db.vehicles||[]).flatMap(v=>(v.customFields||[]).filter(cf=>String(cf.label||'').trim().toLowerCase()===normLbl))[0]
 const targetField=existing||{
  key:newKey,label,unit:sample?.unit||'',caliber:sample?.caliber||'标配/选装',
  visibility:sample?.visibility||'public',ttlDays:Number(sample?.ttlDays)||90,
  scope:fieldScopeOf({key:newKey,label},'series')
 }
 if(!existing)grp.fields.push(targetField)
 let migrated=0
 ;(db.vehicles||[]).forEach(v=>{
  ensureVehicleLayerFields(v)
  const grps=matchingFieldTemplateGroups(v)
  if(!grps.some(g=>g.id===groupId))return
  const idx=v.customFields.findIndex(cf=>String(cf.label||'').trim().toLowerCase()===normLbl)
  if(idx>=0){
   const cf=v.customFields.splice(idx,1)[0]
   v.tplFieldValues[targetField.key]={
    value:cf.value||'',unit:cf.unit||targetField.unit||'',caliber:cf.caliber||targetField.caliber||'',
    visibility:cf.visibility||targetField.visibility||'public',ttlDays:Number(cf.ttlDays)||targetField.ttlDays||90,
    source:cf.source||'manual',updatedAt:cf.updatedAt||today()
   }
   migrated++
  }
 })
 save();render(true)
 toast(`已将「${label}」沉淀为「${grp.name}」分类模板，并无缝迁移 ${migrated} 款车型数据`)
}
function renderVehicleLayerPanel(veh,m,adminMode){
 if(!veh)return ''
 ensureVehicleLayerFields(veh)
 const canEdit=!!adminMode&&isOwner()
 const l1=getL1FieldsForVehicle(veh)
 const l2Groups=matchingFieldTemplateGroups(veh)
 const l3List=veh.customFields||[]
 const showAnchor=adminMode||veh.anchorTrim
 const impact=adminMode?computeVehicleImpactCounts(m):null
 const ie=canEdit&&view.vehInlineEdit&&view.vehInlineEdit.carName===m?view.vehInlineEdit:null
 const inlineAnchorHtml=ie?.kind==='anchor'?`<form data-f="saveVehAnchor" class="vf-inline-editor">
  <input type="hidden" name="carName" value="${esc(m)}">
  <div class="vf-inline-editor-hd"><b>设置主力对标版型锚点</b>${btn('vehInlineClose','收起','','link subtle','')}</div>
  <div class="vf-inline-grid">${field('主力对标版型（用于对比页顶部锚定）',input('anchorTrim',veh.anchorTrim||'','例：SU7 Max / YU7 Max'))}</div>
  <div class="vf-inline-acts">${btn('vehInlineClose','取消','','outline slim','')}<button type="submit" class="primary slim">保存</button></div>
 </form>`:''
 const inlineL3Html=ie?.kind==='l3'?`<form data-f="saveL3CustomField" class="vf-inline-editor">
  <input type="hidden" name="carName" value="${esc(m)}">
  <div class="vf-inline-editor-hd"><b>+ 添加自定义字段（零配置即填即用）</b>${btn('vehInlineClose','收起','','link subtle','')}</div>
  <p class="muted" style="margin:0 0 8px;font-size:12px">填完保存立即生效；若 ≥2 款同类车存在同名字段，系统会自动提示「一键沉淀为分类模板」。</p>
  <div class="vf-inline-grid">
   ${field('字段名称 *',input('label','','例：空气悬架调节范围'))}
   ${field('字段值 *',input('value','','例：标配双腔空悬'))}
   ${field('单位（可选）',input('unit','','例：mm / km / L'))}
   ${field('口径（可选）',input('caliber','标配/选装','例：CLTC / 标配/选装'))}
   ${field('可见边界',`<select name="visibility"><option value="public">可对客</option><option value="internal">仅内部</option></select>`)}
   ${field('保存作用域',`<select name="scope"><option value="car">仅本车</option>${l2Groups.map(g=>`<option value="${esc(g.id)}">加入「${esc(g.name)}」模板</option>`).join('')}</select>`)}
  </div>
  <div class="vf-inline-acts">${btn('vehInlineClose','取消','','outline slim','')}<button type="submit" class="primary slim">保存并生效</button></div>
 </form>`:''
 const l1Html=l1.map(f=>{
  const isOpen=ie?.kind==='l1'&&ie.fieldKey===f.key
  const hideOverride=f.autoDerived&&!f.isOverridden
  return `<div class="vf-layer-row ${f.isOverridden?'is-overridden':''}">
   <div class="vf-l-name"><b>${esc(f.label)}</b><span class="vf-mbadge is-scope">${VEHICLE_FIELD_SCOPE_LABELS.series}</span>${renderFieldMetaBadges({source:f.source,caliber:f.caliber,visibility:f.visibility,ttlDays:f.ttlDays,updatedAt:f.updatedAt},{showAllVis:adminMode})}</div>
   <div class="vf-l-val">
    <span>${esc(f.value)}</span>
    ${f.autoDerived?`<span class="vf-auto-hint">版型自动汇总（只读）</span>`:''}
    ${f.pendingMasterVal?`<span class="vf-pending-hint">中台有更新：<b>${esc(f.pendingMasterVal)}</b>${canEdit?btn('vehAdoptPending','采用','','link blueText',`${m}|${f.key}`):''}</span>`:''}
   </div>
   ${canEdit?`<div class="vf-l-act">
    ${hideOverride?`<span class="muted" style="font-size:11.5px">由在售版型价自动汇总</span>`:(f.isOverridden?`${btn('vehL1OverrideModal',isOpen?'收起':'编辑覆写','','outline slim',`${m}|${f.key}`)}${btn('vehL1Restore','恢复中台值','','link subtle',`${m}|${f.key}`)}`:btn('vehL1OverrideModal',isOpen?'收起':'覆写','','outline slim',`${m}|${f.key}`))}
   </div>`:''}
  </div>${isOpen?`<form data-f="saveL1Override" class="vf-inline-editor">
   <input type="hidden" name="carName" value="${esc(m)}">
   <input type="hidden" name="fieldKey" value="${esc(f.key)}">
   <div class="vf-inline-editor-hd"><b>局部覆写 L1 · ${esc(f.label)}</b><small class="muted">中台原值：${esc(f.originalMasterVal)}</small></div>
   <div class="vf-inline-grid">
    ${field('覆写值 *',input('value',f.value||'','输入新值'))}
    ${field('统计口径',input('caliber',f.caliber||'','例：指导价 / 限时权益价'))}
    ${field('保鲜期（天）',input('ttlDays',String(f.ttlDays||30),'30 / 90 / 180','number'))}
   </div>
   <div class="vf-inline-acts">${btn('vehInlineClose','取消','','outline slim','')}<button type="submit" class="primary slim">确认覆写并保存</button></div>
  </form>`:''}`
 }).join('')
 const l2Html=l2Groups.map(g=>{
  const rows=(g.fields||[]).map(fd=>{
   const valObj=getL2FieldDisplayObj(veh,fd.key)||{}
   const scope=fieldScopeOf(fd,'series')
   const baseVal=appendUnitIfNeeded(valObj.value,valObj.unit||fd.unit)
   const seriesVal=scope==='trim'?summarizeTrimFieldSeries(veh,fd.key,fd):''
   const displayVal=scope==='trim'?(seriesVal||baseVal||'待补充'):(baseVal||'待补充')
   const hasVal=displayVal!=='待补充'&&!!displayVal
   if(!adminMode&&!hasVal)return ''
   if(!adminMode&&(valObj.visibility||fd.visibility)==='internal')return ''
   const trimBreakdown=scope==='trim'?(veh.trims||[]).map(t=>`${t.trim}：${getTrimFieldText(veh,t,fd.key,fd)||'—'}`).join(' · '):''
   const isOpen=ie?.kind==='l2'&&ie.grpId===g.id&&ie.fieldKey===fd.key
   return `<div class="vf-layer-row ${!hasVal?'is-empty':''}">
    <div class="vf-l-name"><b>${esc(fd.label)}</b><span class="vf-mbadge is-scope ${scope==='trim'?'is-trim':''}">${scope==='trim'?VEHICLE_FIELD_SCOPE_LABELS.trim:VEHICLE_FIELD_SCOPE_LABELS.series}</span>${renderFieldMetaBadges({source:valObj.source||'manual',caliber:valObj.caliber||fd.caliber,visibility:valObj.visibility||fd.visibility,ttlDays:valObj.ttlDays||fd.ttlDays,updatedAt:valObj.updatedAt||today()},{showAllVis:adminMode})}</div>
    <div class="vf-l-val ${!hasVal?'muted':''}">
     <span>${esc(displayVal)}</span>
     ${scope==='trim'&&trimBreakdown?`<small class="vf-trim-breakdown">${esc(trimBreakdown)}</small>`:''}
    </div>
    ${canEdit?`<div class="vf-l-act">${btn('vehL2EditModal',isOpen?'收起':(hasVal?'编辑':'填写'),'','outline slim',`${m}|${g.id}|${fd.key}`)}</div>`:''}
   </div>${isOpen?`<form data-f="saveL2FieldVal" class="vf-inline-editor">
    <input type="hidden" name="carName" value="${esc(m)}">
    <input type="hidden" name="fieldKey" value="${esc(fd.key)}">
    <div class="vf-inline-editor-hd"><b>编辑分类参数 · ${esc(fd.label)}</b><small class="muted">${scope==='trim'?'全系默认值 + 单版型差异覆写':'车系共性字段'}</small>${btn('vehInlineClose','收起','','link subtle','')}</div>
    ${scope==='trim'?`<p class="muted" style="margin:0 0 8px;font-size:12px">全系默认值仅填充未覆写版型；当前版型：${esc(trimBreakdown||'暂无')}。也可在详情页版型矩阵逐版型覆写或点「应用到全系版型」。</p>`:''}
    <div class="vf-inline-grid">
     ${field(scope==='trim'?'全系默认值 *':'参数值 *',input('value',valObj.value||'','输入实测或官方值'))}
     ${field('单位（可选）',input('unit',valObj.unit||fd.unit||'','例：km / min / L'))}
     ${field('口径（可选）',input('caliber',valObj.caliber||fd.caliber||'','例：CLTC / WLTC / 10%-80%'))}
     ${field('可见边界',`<select name="visibility"><option value="public" ${(valObj.visibility||fd.visibility)!=='internal'?'selected':''}>可对客</option><option value="internal" ${(valObj.visibility||fd.visibility)==='internal'?'selected':''}>仅内部</option></select>`)}
    </div>
    ${scope==='trim'?`<label class="row" style="gap:6px;font-size:12.5px;margin-top:8px;cursor:pointer"><input type="checkbox" name="applyAll" value="1" style="width:auto"><span>同时应用到全部版型（清除单版型差异覆写）</span></label>`:''}
    <div class="vf-inline-acts">${btn('vehInlineClose','取消','','outline slim','')}<button type="submit" class="primary slim">保存</button></div>
   </form>`:''}`
  }).filter(Boolean).join('')
  if(!rows)return ''
  return `<div class="vf-tpl-group-block">
   <div class="between wrap" style="margin-bottom:6px;gap:6px"><div class="row wrap" style="gap:6px"><b style="font-size:13px">${esc(g.name)}</b><small class="muted">${esc(g.desc||'')}</small></div></div>
   <div class="vf-layer-list">${rows}</div>
  </div>`
 }).filter(Boolean).join('')
 const l3Rows=l3List.filter(cf=>adminMode||cf.visibility!=='internal').map(cf=>`<div class="vf-layer-row">
  <div class="vf-l-name"><b>${esc(cf.label)}</b>${renderFieldMetaBadges({source:cf.source||'manual',caliber:cf.caliber,visibility:cf.visibility,ttlDays:cf.ttlDays,updatedAt:cf.updatedAt},{showAllVis:adminMode})}</div>
  <div class="vf-l-val">${esc(cf.value||'—')}${cf.unit?' '+esc(cf.unit):''}</div>
  ${canEdit?`<div class="vf-l-act">${btn('vehL3Del','删除','','link err',`${m}|${cf.id}`)}</div>`:''}
 </div>`).join('')
 return `<div class="vf-layers-card">
  ${adminMode?renderPromoteBannerHtml(m):''}
  <div class="between wrap" style="gap:8px;margin-bottom:10px">
   <div>
    <h4 style="margin:0;font-size:14.5px">三层字段与口径治理</h4>
    <small class="muted">L1 中台同步默认只读锁死 · L2 按分类/动力自动挂载（纯电绝不出现增程字段） · L3 零配置随手补录</small>
   </div>
   ${canEdit?`<div class="row wrap" style="gap:6px">
    ${btn('vehSimMasterSync','模拟中台同步','refresh-cw','light slim',m)}
    ${btn('vehFieldTplMgr','分类模板管理','layers','outline slim',l2Groups[0]?.id||'')}
    ${btn('vehAddL3FieldModal',ie?.kind==='l3'?'收起表单':'添加自定义字段','plus','primary slim',m)}
   </div>`:''}
  </div>
  ${showAnchor?`<div class="vf-anchor-strip">
   <span class="muted">主力对标版型锚点：</span><b>${esc(veh.anchorTrim||'未指定')}</b>
   ${canEdit?btn('vehAnchorModal',ie?.kind==='anchor'?'收起':'设置','','link blueText',m):''}
   ${impact&&(impact.docs||impact.comps||impact.questions)?`<span class="vf-impact-mini">关联知识 ${impact.docs} 篇 · 对标竞品 ${impact.comps} 款 · 考题 ${impact.questions} 道</span>`:''}
  </div>${inlineAnchorHtml}`:''}
  <div class="vf-layer-sec">
   <div class="vf-sec-title"><span>L1 通用底座层（中台同步 · 默认锁死防误改）</span><small class="muted">覆写后中台再次同步不会静默覆盖</small></div>
   <div class="vf-layer-list">${l1Html}</div>
  </div>
  ${l2Html?`<div class="vf-layer-sec"><div class="vf-sec-title"><span>L2 分类条件模板（已自动匹配 ${l2Groups.length} 组）</span><small class="muted">仅展示适用本车的模板组</small></div>${l2Html}</div>`:''}
  <div class="vf-layer-sec">
   <div class="vf-sec-title"><span>L3 单车自定义字段（${l3List.length} 项）</span>${canEdit?`<small class="muted">≥2 台同类车同名自动提示沉淀为分类模板</small>`:''}</div>
   ${inlineL3Html}
   ${l3Rows?`<div class="vf-layer-list">${l3Rows}</div>`:'<p class="muted" style="font-size:12.5px;margin:4px 0">暂无单车自定义字段</p>'}
  </div>
 </div>`
}
function openVehAnchorModal(carName){
 if(!isOwner())return toast('仅运营或管理员可设置主力对标版型')
 view.vehInlineEdit=view.vehInlineEdit?.kind==='anchor'&&view.vehInlineEdit.carName===carName?null:{kind:'anchor',carName}
 render(true)
}
function saveVehAnchor(f){
 if(!isOwner())return toast('无权操作')
 const veh=vehRecordByName(f.carName);if(!veh)return
 ensureVehicleLayerFields(veh)
 const next=String(f.anchorTrim||'').trim()
 const names=trimNamesOfVehicle(veh)
 if(next&&names.length&&!names.includes(next))return toast(`主力对标版型需与真实版型一致：${names.join(' / ')}`)
 veh.anchorTrim=next
 view.vehInlineEdit=null
 save();render(true)
 toast(`已更新「${veh.name}」主力对标版型${formatImpactToast(veh.name)}`)
}
function openL1OverrideModal(val){
 if(!isOwner())return toast('仅运营或管理员可覆写中台字段')
 const [carName,fieldKey]=String(val||'').split('|')
 const isSame=view.vehInlineEdit?.kind==='l1'&&view.vehInlineEdit.carName===carName&&view.vehInlineEdit.fieldKey===fieldKey
 view.vehInlineEdit=isSame?null:{kind:'l1',carName,fieldKey}
 render(true)
}
function saveL1Override(f){
 if(!isOwner())return toast('无权操作')
 const veh=vehRecordByName(f.carName);if(!veh)return
 ensureVehicleLayerFields(veh)
 const newVal=(f.value||'').trim()
 if(!newVal)return toast('请填写覆写值')
 const baseItem=getL1FieldsForVehicle(veh).find(x=>x.key===f.fieldKey)
 veh.fieldOverrides[f.fieldKey]={
  value:newVal,
  // 统一键名：originalMasterVal 为中台原值基线（兼容旧 masterVal 已由 ensureVehicleLayerFields 迁移）
  originalMasterVal:baseItem?.originalMasterVal||baseItem?.masterVal||'',
  updatedAt:today(),
  updatedBy:people[db.person]?.[0]||'总部运营'
 }
 veh.fieldMeta[f.fieldKey]={
  source:'override',
  caliber:(f.caliber||baseItem?.caliber||'').trim(),
  visibility:'public',
  ttlDays:Math.max(1,Number(f.ttlDays)||30),
  updatedAt:today()
 }
 view.vehInlineEdit=null
 save();render(true)
 toast(`已覆写「${baseItem?.label||f.fieldKey}」${formatImpactToast(veh.name)}`)
}
function restoreL1Master(val){
 if(!isOwner())return toast('无权操作')
 const [carName,fieldKey]=String(val||'').split('|')
 const veh=vehRecordByName(carName);if(!veh)return
 ensureVehicleLayerFields(veh)
 if(veh.fieldOverrides[fieldKey]){
  delete veh.fieldOverrides[fieldKey]
  if(veh.fieldMeta[fieldKey])veh.fieldMeta[fieldKey].source='master'
  save();render(true)
  toast(`已恢复中台原值${formatImpactToast(veh.name)}`)
 }
}
function adoptL1PendingMaster(val){
 if(!isOwner())return toast('无权操作')
 const [carName,fieldKey]=String(val||'').split('|')
 const veh=vehRecordByName(carName);if(!veh)return
 ensureVehicleLayerFields(veh)
 const ov=veh.fieldOverrides[fieldKey]
 if(!ov||!ov.pendingMasterVal)return
 const next=ov.pendingMasterVal
 if(fieldKey==='priceRange')veh.priceRange=next
 if(fieldKey==='gen')veh.gen=next
 delete veh.fieldOverrides[fieldKey]
 if(veh.fieldMeta[fieldKey]){veh.fieldMeta[fieldKey].source='master';veh.fieldMeta[fieldKey].updatedAt=today()}
 syncVehicleRegistries();save();render(true)
 toast(`已采用中台新值「${next}」${formatImpactToast(veh.name)}`)
}
function simulateL1MasterSync(carName){
 if(!isOwner())return toast('无权操作')
 const veh=vehRecordByName(carName);if(!veh)return
 ensureVehicleLayerFields(veh)
 const ovKeys=Object.keys(veh.fieldOverrides||{})
 if(ovKeys.length){
  const l1Now=getL1FieldsForVehicle(veh)
  ovKeys.forEach(k=>{
   const ov=veh.fieldOverrides[k]
   const cur=String(ov?.value||'').trim()
   const baseline=String(ov?.originalMasterVal??'').trim()||String(l1Now.find(x=>x.key===k)?.masterVal||'').trim()||cur
   // 仅写入干净的待同步主档值，绝不在值字符串后拼接括号/后缀污染数据
   veh.fieldOverrides[k].pendingMasterVal=baseline
   veh.fieldOverrides[k].pendingAt=today()
  })
  veh.syncedAt=today()+' '+new Date().toTimeString().slice(0,5)
  save();render(true)
  toast(`模拟中台同步完成：已保留 ${ovKeys.length} 项人工覆写与 L3 自定义字段，冲突项已标黄待确认`)
 }else{
  veh.syncedAt=today()+' '+new Date().toTimeString().slice(0,5)
  save();render(true)
  toast(`模拟中台同步完成：L1 已校准，L2/L3 自定义字段完好保留`)
 }
}
function openL2FieldModal(val){
 if(!isOwner())return toast('仅运营或管理员可编辑分类模板字段')
 const [carName,grpId,fieldKey]=String(val||'').split('|')
 const isSame=view.vehInlineEdit?.kind==='l2'&&view.vehInlineEdit.carName===carName&&view.vehInlineEdit.fieldKey===fieldKey
 view.vehInlineEdit=isSame?null:{kind:'l2',carName,grpId,fieldKey}
 render(true)
}
function saveL2FieldVal(f){
 if(!isOwner())return toast('无权操作')
 const veh=vehRecordByName(f.carName);if(!veh)return
 ensureVehicleLayerFields(veh)
 const allFields=(typeof ensureVehicleFieldTemplates==='function'?ensureVehicleFieldTemplates():[]).flatMap(g=>g.fields||[])
 const fieldDef=allFields.find(x=>x.key===f.fieldKey)||matchingFieldTemplateGroups(veh).flatMap(g=>g.fields||[]).find(x=>x.key===f.fieldKey)
 const scope=fieldScopeOf(fieldDef||{key:f.fieldKey},'series')
 const valText=(f.value||'').trim()
 const unit=(f.unit||'').trim()
 veh.tplFieldValues[f.fieldKey]={
  value:valText,unit,caliber:(f.caliber||'').trim(),
  visibility:f.visibility==='internal'?'internal':'public',
  ttlDays:Number(veh.tplFieldValues[f.fieldKey]?.ttlDays)||90,
  source:'manual',updatedAt:today(),
  scope
 }
 if(scope==='trim'&&f.applyAll==='1'){
  const fullVal=appendUnitIfNeeded(valText,unit)
  ;(veh.trims||[]).forEach(t=>writeTrimFieldValue(t,f.fieldKey,fullVal))
  syncVehiclePriceRange(veh)
 }
 view.vehInlineEdit=null
 save();render(true)
 toast(`已更新分类模板参数${scope==='trim'&&f.applyAll==='1'?'（已应用到全部版型）':''}${formatImpactToast(veh.name)}`)
}
function openAddL3FieldModal(carName){
 if(!isOwner())return toast('仅运营或管理员可新增自定义字段')
 view.vehInlineEdit=view.vehInlineEdit?.kind==='l3'&&view.vehInlineEdit.carName===carName?null:{kind:'l3',carName}
 render(true)
}
function saveL3CustomField(f){
 if(!isOwner())return toast('无权操作')
 const veh=vehRecordByName(f.carName);if(!veh)return
 ensureVehicleLayerFields(veh)
 const label=(f.label||'').trim(),value=(f.value||'').trim()
 if(!label||!value)return toast('请填写字段名称和字段值')
 const unit=(f.unit||'').trim(),caliber=(f.caliber||'').trim()
 const visibility=f.visibility==='internal'?'internal':'public'
 const ttlDays=/价|权益|交付|暗降/.test(label)?30:/续航|快充|选装/.test(label)?90:180
 const key='cf_'+label.replace(/[^a-zA-Z0-9]/g,'').toLowerCase()+'_'+Date.now().toString(36).slice(-4)
 if(f.scope&&f.scope!=='car'){
  const grp=ensureVehicleFieldTemplates(db).find(g=>g.id===f.scope)
  if(grp){
   let existing=grp.fields.find(x=>String(x.label||'').toLowerCase()===label.toLowerCase())
   if(!existing){existing={key,label,unit,caliber,visibility,ttlDays,scope:fieldScopeOf({key,label},'series')};grp.fields.push(existing)}
   veh.tplFieldValues[existing.key]={value,unit,caliber,visibility,ttlDays,source:'manual',updatedAt:today()}
   view.vehInlineEdit=null
   save();render(true)
   toast(`已将「${label}」直接加入「${grp.name}」分类模板并保存${formatImpactToast(veh.name)}`)
   return
  }
 }
 veh.customFields.push({id:'cf-'+Date.now().toString(36).slice(-5),key,label,value,unit,caliber,visibility,ttlDays,source:'manual',updatedAt:today()})
 view.vehInlineEdit=null
 save();render(true)
 toast(`已添加自定义字段「${label}」${formatImpactToast(veh.name)}`)
}
function delL3CustomField(val){
 if(!isOwner())return toast('无权操作')
 const [carName,fid]=String(val||'').split('|')
 const veh=vehRecordByName(carName);if(!veh)return
 ensureVehicleLayerFields(veh)
 veh.customFields=veh.customFields.filter(x=>x.id!==fid)
 save();render(true);toast('已删除自定义字段')
}
function openFieldTplMgrModal(activeGrpId=''){
 if(!isOwner())return toast('仅总部或内容负责人可管理分类模板')
 nav('vehTplMgr',{tplGrpId:activeGrpId||'',tplEditKey:''})
}
function vehTplMgrPage(){
 if(!isOwner())return empty('仅总部或内容负责人可管理分类模板','',go('home','返回工作台','','primary'))
 const groups=ensureVehicleFieldTemplates(db)
 const active=groups.find(g=>g.id===view.tplGrpId)||groups[0]
 const editKey=view.tplEditKey||''
 const editingAdd=view.tplAddingField===active.id
 return `<div class="cmp-page-shell">
  <div class="cmp-page-back">${btn('cmpBackToAdminOwn','← 返回车型与竞品','','outline slim','')}</div>
  ${pageHead('分类条件模板管理（L2 层）','模板按动力类型与品类自动挂载到对应车型，纯电车绝不出现油箱/亏电油耗，普通轿车绝不出现碳陶刹车/下压力。',btn('vehFieldTplToggleAdd','新增字段','plus','primary slim',active.id))}
  <div class="tpl-mgr-layout">
   <div class="tpl-mgr-side" role="navigation" aria-label="分类模板列表">
    ${groups.map(g=>`<button type="button" class="tpl-mgr-nav ${g.id===active.id?'active':''}" data-a="vehFieldTplTab" data-v="${esc(g.id)}"><span>${esc(g.name)}</span><small>${g.fields.length} 项</small></button>`).join('')}
   </div>
   <section class="tpl-mgr-main">
    <div class="between wrap" style="gap:8px;margin-bottom:10px">
     <div><h3 style="margin:0;font-size:16px">${esc(active.name)}</h3><small class="muted">${esc(active.desc||'')}</small></div>
     ${tag(`${active.fields.length} 个标准字段`,'blue')}
    </div>
    ${editingAdd?`<form data-f="addFieldTplRow" class="vf-inline-editor">
     <input type="hidden" name="groupId" value="${esc(active.id)}">
     <div class="vf-inline-editor-hd"><b>向「${esc(active.name)}」新增字段</b>${btn('vehFieldTplCancelEdit','收起','','link subtle','')}</div>
     <div class="vf-inline-grid">
      ${field('字段名称 *',input('label','','如：后轮转向角度'))}
      ${field('归属层级（scope）',`<select name="scope"><option value="trim">按版型配置（trim）</option><option value="series">车系共性（series）</option></select>`)}
      ${field('单位（可选）',input('unit','','如：° / L / km'))}
      ${field('口径（可选）',input('caliber','标配/选装','如：CLTC / 标配/选装'))}
      ${field('可见边界',`<select name="visibility"><option value="public">可对客</option><option value="internal">仅内部</option></select>`)}
      ${field('保鲜期（天）',input('ttlDays','90','30 / 90 / 180','number'))}
     </div>
     <div class="vf-inline-acts">${btn('vehFieldTplCancelEdit','取消','','outline slim','')}<button type="submit" class="primary slim">保存新字段</button></div>
    </form>`:''}
    <div class="table-wrap"><table class="data-table vf-tpl-tbl">
     <thead><tr><th>字段名称</th><th>归属层级</th><th>单位</th><th>口径</th><th>可见边界</th><th>保鲜期</th><th style="width:120px;text-align:right">操作</th></tr></thead>
     <tbody>${(active.fields||[]).map(fd=>{
      const isEditing=editKey===fd.key
      const fdScope=fieldScopeOf(fd,'series')
      const rowHtml=`<tr>
       <td><b>${esc(fd.label)}</b></td>
       <td><span class="vf-mbadge is-scope ${fdScope==='trim'?'is-trim':''}">${fdScope==='trim'?'按版型配置 · trim':'车系共性 · series'}</span></td>
       <td>${esc(fd.unit||'—')}</td>
       <td><span class="vf-mbadge is-cal">${esc(fd.caliber||'—')}</span></td>
       <td>${fd.visibility==='internal'?'<span class="vf-mbadge is-internal">仅内部</span>':'<span class="vf-mbadge is-pub">可对客</span>'}</td>
       <td>${Number(fd.ttlDays)||90} 天</td>
       <td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:4px">${btn('vehFieldTplEditField',isEditing?'收起':'编辑','','outline slim',`${active.id}|${fd.key}`)}${btn('vehFieldTplDelField','删除','','link err',`${active.id}|${fd.key}`)}</div></td>
      </tr>`
      if(!isEditing)return rowHtml
      return rowHtml+`<tr><td colspan="7" style="padding:0;border-bottom:1px solid #e2e8f0"><form data-f="editFieldTplRow" class="vf-inline-editor" style="margin:6px 8px">
       <input type="hidden" name="groupId" value="${esc(active.id)}">
       <input type="hidden" name="fieldKey" value="${esc(fd.key)}">
       <div class="vf-inline-editor-hd"><b>编辑字段 · ${esc(fd.label)}</b>${btn('vehFieldTplCancelEdit','取消','','link subtle','')}</div>
       <div class="vf-inline-grid">
        ${field('字段名称 *',input('label',fd.label||'','字段名称'))}
        ${field('归属层级（scope）',`<select name="scope"><option value="trim" ${fdScope==='trim'?'selected':''}>按版型配置（trim）</option><option value="series" ${fdScope==='series'?'selected':''}>车系共性（series）</option></select>`)}
        ${field('单位（可选）',input('unit',fd.unit||'','单位'))}
        ${field('口径（可选）',input('caliber',fd.caliber||'','口径'))}
        ${field('可见边界',`<select name="visibility"><option value="public" ${fd.visibility!=='internal'?'selected':''}>可对客</option><option value="internal" ${fd.visibility==='internal'?'selected':''}>仅内部</option></select>`)}
        ${field('保鲜期（天）',input('ttlDays',String(fd.ttlDays||90),'30 / 90 / 180','number'))}
       </div>
       <div class="vf-inline-acts">${btn('vehFieldTplCancelEdit','取消','','outline slim','')}<button type="submit" class="primary slim">保存修改</button></div>
      </form></td></tr>`
     }).join('')||`<tr><td colspan="7" style="text-align:center;padding:24px;color:#64748b">该模板暂无字段，点击右上角「+ 新增字段」添加</td></tr>`}</tbody>
    </table></div>
   </section>
  </div>
 </div>`
}
function addFieldTplRow(f){
 if(!isOwner())return toast('无权操作')
 const grp=ensureVehicleFieldTemplates(db).find(g=>g.id===f.groupId)
 if(!grp)return
 const label=(f.label||'').trim()
 if(!label)return toast('请填写字段名')
 if(grp.fields.some(x=>x.label.toLowerCase()===label.toLowerCase()))return toast('该模板已存在同名字段')
 const key='tpl_'+Date.now().toString(36).slice(-5)
 const ttlDays=Math.max(1,Number(f.ttlDays)||(/价|权益|交付/.test(label)?30:90))
 const rawScope=f.scope==='series'||f.scope==='trim'?f.scope:null
 const scope=rawScope||fieldScopeOf({key,label},'series')
 grp.fields.push({key,label,unit:(f.unit||'').trim(),caliber:(f.caliber||'标配/选装').trim(),visibility:f.visibility==='internal'?'internal':'public',ttlDays,scope})
 view.tplAddingField=''
 save();render(true);toast(`已向「${grp.name}」新增字段「${label}」`)
}
function editFieldTplRow(f){
 if(!isOwner())return toast('无权操作')
 const grp=ensureVehicleFieldTemplates(db).find(g=>g.id===f.groupId)
 const fd=grp?.fields?.find(x=>x.key===f.fieldKey)
 if(!fd)return
 const label=(f.label||'').trim()
 if(!label)return toast('字段名称不能为空')
 if(grp.fields.some(x=>x.key!==fd.key&&x.label.toLowerCase()===label.toLowerCase()))return toast('该模板已存在同名字段')
 fd.label=label
 if(f.scope==='series'||f.scope==='trim')fd.scope=f.scope
 else if(!fd.scope)fd.scope=fieldScopeOf(fd,'series')
 fd.unit=(f.unit||'').trim()
 fd.caliber=(f.caliber||'标配/选装').trim()
 fd.visibility=f.visibility==='internal'?'internal':'public'
 fd.ttlDays=Math.max(1,Number(f.ttlDays)||90)
 view.tplEditKey=''
 save();render(true);toast(`已保存模板字段「${label}」`)
}
function delFieldTplRow(val){
 if(!isOwner())return toast('无权操作')
 const [gid,key]=String(val||'').split('|')
 const grp=ensureVehicleFieldTemplates(db).find(g=>g.id===gid)
 if(!grp)return
 grp.fields=grp.fields.filter(f=>f.key!==key)
 if(view.tplEditKey===key)view.tplEditKey=''
 save();render(true);toast('已移除模板字段')
}

/* ========== Item 23/24: 模板驱动竞品采集（统一真值源 L1+L2+L3 并集 + 缺值待核实 + 口径差异 + 额外亮点） ========== */
const CMP_CORE_DEFS=[
 {key:'priceRange',label:'公开参考价',unit:'',caliber:'指导价',sourceGroup:'L1 通用核心',visibility:'public',ttlDays:30,placeholder:'如 24.98万 - 27.98万'},
 {key:'publicPromo',label:'公开权益',unit:'',caliber:'限时权益价',sourceGroup:'L1 通用核心',visibility:'public',ttlDays:30,placeholder:'以对方官网最新公告为准'},
 {key:'cltc',label:'标称续航',unit:'',caliber:'CLTC',sourceGroup:'L1 通用核心',visibility:'public',ttlDays:90,placeholder:'如 602km / 710km'},
 {key:'charge',label:'补能架构',unit:'',caliber:'官方标称',sourceGroup:'L1 通用核心',visibility:'public',ttlDays:90,placeholder:'如 800V 高压快充'},
 {key:'cockpit',label:'智能座舱',unit:'',caliber:'标配/选装',sourceGroup:'L1 通用核心',visibility:'public',ttlDays:180,placeholder:'如 大屏智能座舱'},
 {key:'adas',label:'辅助驾驶',unit:'',caliber:'标配/选装',sourceGroup:'L1 通用核心',visibility:'public',ttlDays:180,placeholder:'如 高阶智驾硬件'},
 {key:'space',label:'车身尺寸',unit:'',caliber:'长×宽×高',sourceGroup:'L1 通用核心',visibility:'public',ttlDays:180,placeholder:'如 4925×1960×1735mm'}
]
const CMP_CORE_KEY_SET=new Set(CMP_CORE_DEFS.map(d=>d.key))
const normalizeCompFieldLabel=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,'')
function fmtValWithUnit(val,unit){
 const v=String(val??'').trim()
 if(!v||v==='—'||v==='待核实')return ''
 const u=String(unit??'').trim()
 if(!u)return v
 const vl=v.toLowerCase(),ul=u.toLowerCase()
 if(vl===ul||vl.endsWith(ul)||vl.includes(ul))return v
 return `${v} ${u}`
}
function hydrateCompStdFields(c){
 if(!c||typeof c!=='object')return {}
 const std=structuredClone(c.stdFields||{})
 const src=c.fieldSources?.specs==='ai_import'?'ai':'manual'
 const dt=c.collectedAt||today()
 const topVals={
  priceRange:c.priceRange||'',
  publicPromo:c.publicPromo||'',
  cltc:c.specs?.cltc||'',
  charge:c.specs?.charge||'',
  cockpit:c.specs?.cockpit||'',
  adas:c.specs?.adas||'',
  space:c.specs?.space||''
 }
 CMP_CORE_DEFS.forEach(def=>{
  const cur=std[def.key]
  const topV=String(topVals[def.key]||'').trim()
  if(cur&&typeof cur==='object'){
   if(!String(cur.value??'').trim()&&topV)cur.value=topV
   if(!cur.label)cur.label=def.label
   if(!cur.caliber)cur.caliber=def.caliber
   if(!cur.visibility)cur.visibility=def.visibility
   if(!cur.ttlDays)cur.ttlDays=def.ttlDays
  }else{
   std[def.key]={label:def.label,value:topV,unit:def.unit,caliber:def.caliber,source:src,updatedAt:dt,ttlDays:def.ttlDays,visibility:def.visibility}
  }
 })
 return std
}
function unionFieldsForVehicles(vehNames){
 const names=Array.isArray(vehNames)?vehNames.filter(Boolean):[]
 const map=new Map()
 const normToKey=new Map()
 const add=(key,label,unit,caliber,sourceGroup,visibility='public',ttlDays=90,layer='L2',placeholder='')=>{
  const lbl=String(label||key||'').trim()
  const nk=normalizeCompFieldLabel(lbl)
  if(map.has(key))return map.get(key)
  if(nk&&normToKey.has(nk))return map.get(normToKey.get(nk))
  const item={key,label:lbl,unit:unit||'',caliber:caliber||'',sourceGroup,visibility:visibility==='internal'?'internal':'public',ttlDays:ttlDays||90,layer,placeholder:placeholder||'',fromVehicles:[]}
  map.set(key,item)
  if(nk)normToKey.set(nk,key)
  return item
 }
 // L1 通用核心（包含 publicPromo 公开权益，key 与 compare 页 100% 统一）
 CMP_CORE_DEFS.forEach(d=>add(d.key,d.label,d.unit,d.caliber,d.sourceGroup,d.visibility,d.ttlDays,'L1',d.placeholder))
 // 未勾选任何自家车时，仅返回 L1 通用核心
 if(!names.length)return [...map.values()]
 names.forEach(n=>{
  const v=vehRecordByName(n)
  if(!v)return
  ensureVehicleLayerFields(v)
  // L2 分类条件模板（含运营新增/编辑字段）
  matchingFieldTemplateGroups(v).forEach(g=>{
   ;(g.fields||[]).forEach(fd=>{
    const entry=add(fd.key,fd.label,fd.unit,fd.caliber,g.name,fd.visibility||'public',fd.ttlDays||90,'L2')
    if(!entry.fromVehicles.includes(n))entry.fromVehicles.push(n)
   })
  })
  // L3 单车自定义字段（按归一化字段名去重，保留元信息与来源车型）
  ;(v.customFields||[]).forEach(cf=>{
   if(!cf||!cf.label)return
   const cfKey=cf.key||('l3_'+normalizeCompFieldLabel(cf.label))
   const entry=add(cfKey,cf.label,cf.unit,cf.caliber,'L3 单车自定义',cf.visibility||'public',cf.ttlDays||90,'L3')
   if(!entry.fromVehicles.includes(n))entry.fromVehicles.push(n)
  })
 })
 return [...map.values()]
}
function buildAiUnionExtraction(cand,targetNames,rawText=''){
 const union=unionFieldsForVehicles(targetNames)
 const isL6=/L6|理想/i.test(`${cand.brand} ${cand.name} ${rawText}`)
 const isP7p=/P7\+|小鹏/i.test(`${cand.brand} ${cand.name} ${rawText}`)
 const known={
  priceRange:{value:cand.priceRange||'待核实',caliber:'指导价'},
  publicPromo:{value:cand.publicPromo||'待核实',caliber:'限时权益价'},
  cltc:{value:cand.specs?.cltc||'待核实',caliber:isL6?'WLTC':'CLTC'},
  charge:{value:cand.specs?.charge||'待核实',caliber:'官方标称/高压架构'},
  cockpit:{value:cand.specs?.cockpit||'待核实',caliber:'标配/选装'},
  adas:{value:cand.specs?.adas||'待核实',caliber:'标配/选装'},
  space:{value:cand.specs?.space||'待核实',caliber:'长×宽×高'},
  hv_platform:{value:isP7p?'800V 高压平台':isL6?'':'800V 平台',caliber:'标称电压'},
  // 键名为 10%-80% 快充时长，口径必须与键名一致；30%-80% 数据绝不冒充 10%-80% 口径
  fast_charge_10_80:{value:'',caliber:'10%-80%'},
  cold_range_retention:{value:'',caliber:'-7℃ CLTC'},
  fuel_tank:{value:isL6?'60 L':'',caliber:'标称容积'},
  ev_range_cltc:{value:isL6?'212 km':'',caliber:'WLTC'},
  deficit_fuel:{value:isL6?'6.9 L/100km':'',caliber:'WLTC'},
  seat_layout:{value:isL6?'大五座':'',caliber:'标配'},
  trunk_vol_std:{value:isL6?'491 L':isP7p?'725 L':'',caliber:'常规状态'},
  trunk_vol_folded:{value:isL6?'1923 L':isP7p?'2221 L':'',caliber:'放倒状态'}
 }
 const unionRows=union.map(u=>{
  const hit=known[u.key]
  const val=(hit&&String(hit.value||'').trim())?String(hit.value).trim():'待核实'
  const aiCal=hit?.caliber||u.caliber||''
  const mismatch=val!=='待核实'&&!!u.caliber&&!!aiCal&&u.caliber!==aiCal
  return {
   key:u.key,label:u.label,unit:u.unit||'',layer:u.layer||'L2',sourceGroup:u.sourceGroup,
   value:val,ownCaliber:u.caliber||'',aiCaliber:aiCal,
   source:'ai',ttlDays:u.ttlDays||90,visibility:u.visibility||'public',
   mismatch,picked:val!=='待核实',manualFilled:false,origUnverified:val==='待核实'
  }
 })
 const extraHighlights=isL6?[
  {id:'ext-l6-1',label:'增程可油可电长途补能',value:'满油满电综合续航 1390km',targetGroup:'grp-erev',action:'note',picked:false},
  {id:'ext-l6-2',label:'车载冷暖箱配置',value:'Max 标配压缩机冷暖箱',targetGroup:'grp-family',action:'note',picked:false}
 ]:isP7p?[
  {id:'ext-p7-1',label:'免费终身充电权益',value:'首任车主限时权益（以官网为准）',targetGroup:'grp-bev',action:'note',picked:false},
  {id:'ext-p7-2',label:'双腔空悬/后轮转向',value:'按版型选装参考',targetGroup:'grp-perf',action:'note',picked:false}
 ]:[
  {id:'ext-gen-1',label:'换电网络支持 3 分钟换电',value:'待核实（请以公开资料为准）',targetGroup:'grp-bev',action:'note',picked:false},
  {id:'ext-gen-2',label:'双腔空悬标配',value:'高配底盘亮点（待核实）',targetGroup:'grp-family',action:'note',picked:false}
 ]
 return {unionRows,extraHighlights}
}
function renderCompStep1UnionPreview(selectedNames){
 const el=$('#compStep1UnionPreview')
 if(!el)return
 const targets=Array.isArray(selectedNames)?selectedNames.filter(Boolean):[]
 const union=unionFieldsForVehicles(targets)
 const l1Cnt=union.filter(u=>u.layer==='L1').length
 const l2Cnt=union.filter(u=>u.layer==='L2').length
 const l3Cnt=union.filter(u=>u.layer==='L3').length
 const byGrp={}
 union.forEach(u=>{byGrp[u.sourceGroup]=byGrp[u.sourceGroup]||[];byGrp[u.sourceGroup].push(u.label)})
 el.innerHTML=`<div class="cmp-union-preview">
  <div class="between wrap" style="gap:6px">
   <span>将按所选自家车的标准字段清单提取：<b>L1 ${l1Cnt} 项 · L2 ${l2Cnt} 项 · L3 ${l3Cnt} 项，共 ${union.length} 项并集</b></span>
   <small class="muted">缺值诚实标「待核实」，绝不杜撰</small>
  </div>
  ${!targets.length?'<div class="cmp-dyn-tip" style="margin-top:6px">勾选关联自家对标车型后，将自动补齐该车型的分类模板与自定义参数</div>':''}
  <details style="margin-top:6px" open><summary style="cursor:pointer;font-size:12px;color:#2563eb">展开查看字段来源分组</summary>
   <div style="margin-top:6px;display:flex;flex-direction:column;gap:4px;font-size:12px">${Object.entries(byGrp).map(([g,fs])=>`<div><b>${esc(g)}：</b><span class="muted">${fs.map(esc).join('、')}</span></div>`).join('')}</div>
  </details>
 </div>`
}
