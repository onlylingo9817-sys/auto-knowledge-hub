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
   {trim:'标准版',cltc:'720 km',cond:'19 英寸钻石轮毂长续航胎',drive:'单电机后驱',battery:'标准续航电池包（家用均衡）',chassis:'均衡运动底盘调校',adas:'基础智驾硬件平台',optImpact:'换装 20 寸轮毂将影响 CLTC 标称值'},
   {trim:'Pro',cltc:'902 km',cond:'19 英寸钻石轮毂长续航胎',drive:'单电机后驱',battery:'长续航电池包（主力里程）',chassis:'均衡运动底盘调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'换装 20 寸轮毂将影响 CLTC 标称值'},
   {trim:'Max',cltc:'835 km',cond:'19 英寸钻石轮毂长续航胎',drive:'双电机四驱',battery:'800V 高压平台 + 超充',chassis:'空气弹簧 + CDC 阻尼（高阶操控）',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'换装 20 寸轮毂将影响 CLTC 标称值'}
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
    ['新一代 SU7 和老款第一代主要差在哪？','新一代在续航口径、智驾与座舱批次配置上均有升级（如 Pro 版 CLTC 达 902 km）；具体差异可打开「车型全景对比 → 两代 SU7 升级对比」逐项核对，请勿跨代混用参数。'],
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
   warranty:'整车与三电质保严格按购车合同与官方三包凭证口径执行，改装/非授权维修可能影响质保',
   partsNote:'20 英寸选装胎与 19 英寸长续航胎备件编码不同，订货前必须按 VIN 核验轮胎与卡钳规格'
  }
 },
 {
  name:'YU7',status:'在售主力',bodyType:'纯电 SUV',gen:'2025 款（中大型 SUV）',batch:'2025 年 6 月',docId:112,
  tagline:'家庭与长途场景纯电 SUV · 后驱/四驱大空间布局',
  targetUsers:'看重二排空间、全家露营装载与长途舒适性的家庭增换购用户',
  trims:[
   {trim:'标准版',cltc:'835 km',cond:'后驱 · 上市最高值',drive:'单电机后驱',battery:'长续航电池包（主力里程）',chassis:'家用舒适 SUV 调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'后驱/四驱与轮毂影响标称值'},
   {trim:'Pro',cltc:'770 km',cond:'四驱 · 上市最高值',drive:'双电机四驱',battery:'长续航电池包（双电机四驱）',chassis:'家用舒适 SUV 调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'后驱/四驱与轮毂影响标称值'},
   {trim:'Max',cltc:'760 km',cond:'四驱 · 上市最高值',drive:'双电机四驱',battery:'800V 高压平台 + 超充',chassis:'空气弹簧 + CDC 阻尼（高阶舒适）',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'后驱/四驱与轮毂影响标称值'}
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
   {trim:'长续航胎',cltc:'630 km',cond:'未选装碳纤维尾翼',drive:'三电机超级四驱',battery:'赛道级高功率电池包 + 800V 超充',chassis:'赛道级制动 + 高性能调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'未选碳翼；换高性能胎降续航约 75 km'},
   {trim:'高性能胎',cltc:'555 km',cond:'未选装碳纤维尾翼',drive:'三电机超级四驱',battery:'赛道级高功率电池包 + 800V 超充',chassis:'赛道级制动 + 高性能调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'未选碳翼；选碳翼再降续航约 35 km'},
   {trim:'长续航胎 + 碳翼',cltc:'600 km',cond:'选装碳纤维尾翼',drive:'三电机超级四驱',battery:'赛道级高功率电池包 + 800V 超充',chassis:'赛道级制动 + 高性能调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'选装碳翼降续航约 30 km'},
   {trim:'高性能胎 + 碳翼',cltc:'520 km',cond:'选装碳纤维尾翼',drive:'三电机超级四驱',battery:'赛道级高功率电池包 + 800V 超充',chassis:'赛道级制动 + 高性能调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'高性能胎 + 碳翼组合对应 CLTC 520 km'}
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
   {trim:'标准版',cltc:'700 km',cond:'首发参数表',drive:'单电机后驱',battery:'初代标准续航电池包',chassis:'初代运动底盘调校',adas:'一代智驾硬件平台（持续 OTA 维护）',optImpact:'仅用于初代老款核对，勿与新款混用'},
   {trim:'Pro',cltc:'830 km',cond:'首发参数表',drive:'单电机后驱',battery:'初代长续航电池包',chassis:'初代运动底盘调校',adas:'一代智驾硬件平台（持续 OTA 维护）',optImpact:'仅用于初代老款核对，勿与新款混用'},
   {trim:'Max',cltc:'800 km',cond:'首发参数表',drive:'双电机四驱',battery:'初代 800V 高压平台',chassis:'初代空气弹簧 + CDC 阻尼',adas:'一代智驾硬件平台（持续 OTA 维护）',optImpact:'仅用于初代老款核对，勿与新款混用'}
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

const variants=[]
const allCars=[]
const VEHICLE_PROFILES={}
const fullVariant=v=>v[0]+' '+v[1]
const labels=['车系','版本或选装','车身形式','资料批次','CLTC 续航','适用条件']

function ensureVehicles(){
 if(typeof db!=='undefined'&&db){
  if(!Array.isArray(db.vehicles)||!db.vehicles.length){
   db.vehicles=structuredClone(DEFAULT_VEHICLES)
  }
 }

 // 确保所有车型带动力类型 powertrain（纯电 BEV / 增程 EREV），并自动补入 1 款增程示范车型（兼容旧缓存）
 if(typeof db!=='undefined'&&Array.isArray(db.vehicles)){
  db.vehicles.forEach(v=>{
   if(!v.powertrain)v.powertrain=(v.bodyType||'').includes('增程')?'增程 EREV':'纯电 BEV'
  })
  if(!db._erevSeeded&&!db.vehicles.some(v=>v.powertrain==='增程 EREV')){
   db._erevSeeded=true
   db.vehicles.push({
    name:'大型增程 SUV（示范）',status:'在售主力',powertrain:'增程 EREV',bodyType:'大型增程 SUV',gen:'2026 款（增程示范）',batch:'2026 年 12 月',docId:101,
    tagline:'大六座家庭旗舰增程 SUV · 城市纯电通勤 + 长途无焦虑补能',
    targetUsers:'多孩大家庭、高频跨省自驾、北方低温地区及无固定家充桩用户',
    trims:[
     {trim:'Pro 六座版',price:'待公布（参考 35 万级）',cltc:'320 km（纯电）',combCltc:'1,420 km（综合）',fuelCons:'5.9 L/100km（WLTC 亏电）',cond:'20 英寸低风阻轮毂',drive:'双电机四驱',battery:'52 kWh 增程大电池 + 4C 快充',chassis:'双腔空气弹簧 + CDC 阻尼',adas:'高阶智驾硬件（支持高速/城市领航）',optImpact:'选装 21 英寸轮毂纯电/综合标称续航均会小幅下降'},
     {trim:'Max 六座旗舰',price:'待公布（参考 40 万级）',cltc:'360 km（纯电）',combCltc:'1,480 km（综合）',fuelCons:'5.9 L/100km（WLTC 亏电）',cond:'20 英寸低风阻轮毂',drive:'双电机四驱（高功率）',battery:'62 kWh 增程超大电池 + 5C 超充',chassis:'双腔空悬 + 后轮转向 + CDC',adas:'高阶智驾硬件 + 激光雷达全系标配',optImpact:'选装 21 英寸轮毂或车顶行李箱会影响高速风阻与实测油耗'}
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
    }
   })
  }
 }

 syncVehicleRegistries()
 return (typeof db!=='undefined'&&db?.vehicles)?db.vehicles:DEFAULT_VEHICLES
}

function syncVehicleRegistries(){
 const list=(typeof db!=='undefined'&&Array.isArray(db.vehicles)&&db.vehicles.length)?db.vehicles:DEFAULT_VEHICLES
 // 1. 同步全局 models 与 CAR_OPTIONS
 if(typeof models!=='undefined'){
  models.length=0
  list.forEach(v=>models.push(v.name))
 }
 if(typeof CAR_OPTIONS!=='undefined'){
  CAR_OPTIONS.length=0
  CAR_OPTIONS.push('全车系',...list.map(v=>v.name))
 }
 // 2. 同步多级级联 CAR_TREE（知识库筛选器 / 编辑器适用车型自动出现新车）
 if(typeof CAR_TREE!=='undefined'){
  const sedans=list.filter(v=>(v.bodyType||'').includes('轿车')||(v.bodyType||'').includes('性能'))
  const suvs=list.filter(v=>(v.bodyType||'').includes('SUV'))
  const others=list.filter(v=>!sedans.includes(v)&&!suvs.includes(v))
  const mkItem=v=>({v:v.name,label:v.name+(v.status==='历史保有'?'（历史款）':v.status==='预热草稿'?'（预热筹备）':'')})
  CAR_TREE.length=0
  CAR_TREE.push({id:'all',name:'通用范围',items:[{v:'全车系',label:'全车系通用'}]})
  if(sedans.length)CAR_TREE.push({id:'sedan',name:'轿车系列',items:sedans.map(mkItem)})
  if(suvs.length)CAR_TREE.push({id:'suv',name:'SUV 系列',items:suvs.map(mkItem)})
  if(others.length)CAR_TREE.push({id:'other',name:'其他车型',items:others.map(mkItem)})
 }
 // 3. 同步 variants / allCars / VEHICLE_PROFILES
 Object.keys(VEHICLE_PROFILES).forEach(k=>delete VEHICLE_PROFILES[k])
 variants.length=0
 allCars.length=0
 list.forEach(v=>{
  VEHICLE_PROFILES[v.name]=v
  const trims=Array.isArray(v.trims)&&v.trims.length?v.trims:[{trim:'标准版',cltc:'待公布',cond:'以正式配置表为准'}]
  trims.forEach(t=>{
   variants.push([v.name,t.trim,v.bodyType||'纯电轿车',v.batch||'待更新',t.cltc||'待公布',t.cond||'以官方配置表为准',v.docId||0,t])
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
 const items=[
  {k:'base',label:'基础定位与红线',ok:!!(v.tagline&&v.targetUsers&&v.sales?.redline)},
  {k:'trims',label:'版型矩阵',ok:Array.isArray(v.trims)&&v.trims.length>0&&v.trims.some(t=>t.cltc&&t.cltc!=='待公布')},
  {k:'power',label:'三电与补能',ok:!!(v.power?.arch&&v.power?.charging)},
  {k:'smart',label:'智驾与座舱',ok:!!(v.smart?.adas&&v.smart?.cabin)},
  {k:'sales',label:'卖点与异议 Q&A',ok:!!(v.sales?.highlights&&(v.sales?.objections||[]).length>0)},
  {k:'delivery',label:'交付与试驾',ok:!!(v.delivery?.accessories&&v.testdrive?.redline)},
  {k:'service',label:'维保与备件',ok:!!(v.service?.firstMaint&&v.service?.partsNote)},
  {k:'kb',label:'主依据 & 专属 KP',ok:hasDoc&&hasKp}
 ]
 const done=items.filter(x=>x.ok).length
 return {done,total:items.length,pct:Math.round(100*done/items.length),items,missing:items.filter(x=>!x.ok)}
}

function formatTrimsText(trims=[]){
 return trims.map(t=>[t.trim||'',t.cltc||'',t.drive||'',t.cond||'',t.battery||''].join(' | ')).join('\n')
}
function parseTrimsText(raw=''){
 return String(raw).split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{
  const sep=l.includes('|')?'|':l.includes('｜')?'｜':'\t'
  const p=l.split(sep).map(x=>x.trim())
  return {
   trim:p[0]||'标准版',
   cltc:p[1]||'待公布',
   drive:p[2]||'双电机四驱',
   cond:p[3]||'以官方正式配置表为准',
   battery:p[4]||'高压快充平台',
   chassis:p[5]||'均衡运动底盘调校',
   adas:'高阶智驾硬件平台',
   optImpact:'选装轮毂与套件将影响 CLTC 标称续航'
  }
 })
}
function formatObjectionsText(list=[]){
 return (list||[]).map(([q,a])=>`${q} | ${a}`).join('\n')
}
function parseObjectionsText(raw=''){
 return String(raw).split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{
  const sep=l.includes('|')?'|':l.includes('｜')?'｜':'\t'
  const idx=l.indexOf(sep)
  if(idx<0)return [l,'请核对官方最新口径后答复。']
  return [l.slice(0,idx).trim(),l.slice(idx+1).trim()]
 }).filter(([q])=>!!q)
}

function openVehicleWizardModal(presetMode='blank'){
 ensureVehicles()
 const cloneOpts=(db.vehicles||[]).map(v=>`<option value="${esc(v.name)}">${esc(v.name)}（${esc(v.status)}）</option>`).join('')
 const activeOldOpts=(db.vehicles||[]).filter(v=>v.status==='在售主力').map(v=>`<option value="${esc(v.name)}">${esc(v.name)}</option>`).join('')
 const demo=presetMode==='demo'
 const init=demo?{
  name:'YU7 GT',status:'预热草稿',bodyType:'纯电 SUV',gen:'2026 款（高性能旗舰 SUV）',batch:'2026 年 12 月预热口径',
  tagline:'家庭大空间 + 赛道级三电机性能纯电 SUV · 兼顾极致加速与全家出行',
  targetUsers:'追求旗舰性能体验同时需要中大型 SUV 空间与装载能力的高端用户',
  redline:'预热阶段严禁对外泄露未公开定价与交付日期；严禁忽略轮胎/碳陶选装条件报最高续航',
  trimsText:'长续航胎 | 710 km | 三电机超级四驱 | 21 英寸长续航胎 · 未选装碳纤维套件 | 800V 高功率电池包\n高性能胎 | 635 km | 三电机超级四驱 | 21 英寸高性能胎 · 选装碳陶制动 | 800V 高功率电池包',
  highlights:'三电机超级四驱 + 800V 超充架构，兼顾 SUV 实用大空间与旗舰级操控体验',
  optionNotes:'高性能轮胎与碳纤维空气动力学套件会改变 CLTC 标称续航，讲解前必须先确认选装组合',
  objText:'YU7 GT 和普通版 YU7 Max 怎么选？ | 日常家用与长途性价比优先选 YU7 Max；看重三电机极致性能、碳陶制动与旗舰专属外观选 YU7 GT。\n预热期能提前承诺具体提车月份吗？ | 当前处于上市预热筹备阶段，具体配置、价格与排产周期以官方正式发布会公告为准，不口头承诺提车日期。',
  powerArch:'三电机超级四驱 + 800V 高压超充平台，持续大功率输出与补能效率兼顾',
  smartAdas:'标配高阶智驾硬件平台（支持小米 HAD 领航），公共道路严格遵守辅助驾驶边界',
  deliveryAcc:'随车安全附件、卡片钥匙 2 张及 GT 专属选装碳纤维件（交付当面逐项验伤）',
  serviceParts:'GT 专属 21 英寸性能胎与碳陶制动盘为专项备件，与普通 YU7 不通用，须按 VIN 核验'
 }:{
  name:'',status:'预热草稿',bodyType:'纯电 SUV',gen:'2027 款',batch:today().slice(0,7).replace('-',' 年 ')+' 月',
  tagline:'',targetUsers:'',redline:'严禁在未核对正式配置表前口头承诺实跑续航、价格或交付排期',
  trimsText:'标准版 | 750 km | 单电机后驱 | 19 英寸长续航胎 | 标准续航电池包\nPro | 850 km | 单电机后驱 | 19 英寸长续航胎 | 长续航电池包\nMax | 800 km | 双电机四驱 | 20 英寸轮毂 | 800V 高压平台',
  highlights:'',optionNotes:'不同轮毂与选装包会影响 CLTC 标称续航，请按订单实配核对。',
  objText:'',powerArch:'',smartAdas:'',deliveryAcc:'',serviceParts:''
 }
 openModal('新车建档与一键收纳向导',`
  <div class="subcard" style="background:#f8fafc;margin-bottom:14px">
   <div class="between wrap" style="gap:8px">
    <div class="row wrap" style="gap:6px"><small class="muted">快速冷启动：</small>${btn('vehWizardPreset','⚡ 一键填入「YU7 GT」上市样例','','light slim','demo')}${btn('vehWizardPreset','清空重新填','','outline slim','blank')}</div>
    <div class="row wrap" style="gap:6px"><small class="muted">或从老款继承基础口径：</small><select id="vehCloneSrc" data-k="vehCloneSrc" style="width:auto;font-size:12.5px;padding:4px 8px"><option value="">选择参考老款…</option>${cloneOpts}</select></div>
   </div>
  </div>
  <form data-f="saveNewVehicle" id="vehWizardForm">
   <div class="twocol">
    ${field('新车名称 *',input('name',init.name,'例如：YU7 GT / 新一代 SU7 L'))}
    ${field('当前生命周期状态 *',select('status',['预热草稿','在售主力','历史保有'],init.status))}
   </div>
   <div class="twocol">
    ${field('车身形式 *',select('bodyType',['纯电轿车','纯电 SUV','增程 SUV','增程轿车','纯电性能车','纯电 MPV'],init.bodyType))}
    ${field('代际与年款 *',input('gen',init.gen,'例如：2026 款（中大型性能 SUV）'))}
   </div>
   <div class="twocol">
    ${field('资料批次',input('batch',init.batch,'例如：2026 年 12 月上市口径'))}
    ${field('换代联动：若替代某款老款（自动将其转入历史保有）',`<select name="replaceOld"><option value="">不替代任何老款（全新车系）</option>${activeOldOpts}</select>`)}
   </div>
   ${field('一句话定位',input('tagline',init.tagline,'例如：家庭大空间 + 赛道级性能旗舰纯电 SUV'))}
   ${field('适用人群',input('targetUsers',init.targetUsers,'例如：看重空间与性能兼顾的高端增换购用户'))}
   ${field('🚨 本车核心合规红线（所有人必看）*',area('redline',init.redline,'写明严禁承诺的口径、跨代/选装防错红线',2))}
   <div class="modal-group">
    <b style="display:block;margin-bottom:6px;font-size:13.5px">📊 批量录入版型矩阵（从产品配置表粘贴，每行 1 个版型）</b>
    <small class="muted" style="display:block;margin-bottom:6px">格式：<code>版型名 | CLTC续航 | 驱动形式 | 轮胎/选装条件 | 电池与底盘特征</code></small>
    ${area('trimsText',init.trimsText,'标准版 | 750 km | 单电机后驱 | 19 寸胎 | 标准电池包',4)}
    <div class="twocol" style="margin-top:8px">
     ${field('核心卖点主口径',area('highlights',init.highlights,'一句话总结全系续航与核心卖点',2))}
     ${field('选装影响与互斥说明',area('optionNotes',init.optionNotes,'说明轮毂/尾翼/套件对续航或配置的影响',2))}
    </div>
   </div>
   <div class="modal-group">
    <b style="display:block;margin-bottom:6px;font-size:13.5px">💬 批量收纳高频异议 Q&A（可选，每行 1 条）</b>
    <small class="muted" style="display:block;margin-bottom:6px">格式：<code>客户问题 | 推荐答复口径</code></small>
    ${area('objText',init.objText,'新车和老款主要差在哪？ | 新车在续航与智驾硬件均有升级…',3)}
   </div>
   <details class="coach-fold" style="margin-bottom:12px"><summary>展开补充：三电 / 智驾 / 交付 / 备件速填（建档后也可由各部门分维度补齐）</summary><div class="coach-fold-body">
    <div class="twocol">
     ${field('三电与高压架构',area('powerArch',init.powerArch,'电池平台、驱动与超充架构',2))}
     ${field('智驾硬件与领航边界',area('smartAdas',init.smartAdas,'智驾版本与演示合规红线',2))}
    </div>
    <div class="twocol">
     ${field('交付随车附件与验车要点',area('deliveryAcc',init.deliveryAcc,'随车物料与新批次验车必盯项',2))}
     ${field('维保与备件跨代通用性',area('serviceParts',init.serviceParts,'易损件/轮胎/外饰件是否与老款通用',2))}
    </div>
   </div></details>
   <div class="subcard" style="background:#f0f9ff;border-color:#bae6fd;margin-bottom:12px">
    <b style="display:block;margin-bottom:6px;font-size:13px;color:#0369a1">🔗 新车上线自动收纳联动包（保存即全站同步）</b>
    <div class="checkgrid">
     <label class="chkchip"><input type="checkbox" name="autoFolder" checked> 自动在「产品与车型」下建专属二级目录</label>
     <label class="chkchip"><input type="checkbox" name="autoDoc" checked> 自动生成官方主参数手册（草稿态入草稿箱，在售态直接生效）</label>
     <label class="chkchip"><input type="checkbox" name="autoKp" checked> 自动创建专属主知识点 KP（关联手册，培训/题库立即可用）</label>
    </div>
   </div>
   <div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button class="primary">完成建档并同步全站</button></div>
  </form>
 `,true)
}

function saveNewVehicle(f){
 ensureVehicles()
 const name=(f.name||'').trim()
 if(!name)return toast('请填写新车名称')
 if(db.vehicles.some(v=>v.name===name))return toast(`车型「${name}」已存在，请直接进入其一车一档编辑`)
 const trims=parseTrimsText(f.trimsText)
 if(!trims.length)return toast('请至少录入 1 个版型配置')
 const objections=parseObjectionsText(f.objText)
 const cloneFrom=f._cloneFrom?db.vehicles.find(v=>v.name===f._cloneFrom):null
 const status=f.status||'预热草稿'
 const slug='prod-'+name.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g,'-').replace(/^-|-$/g,'').slice(0,24)
 const createdItems=[]

 // 1. 自动创建二级目录
 let folderId='prod-su7'
 if(f.autoFolder){
  db.customFolders||=[]
  const existF=flatFolders().find(x=>x.id===slug||x.name===name)
  if(existF){folderId=existF.id}
  else{
   db.customFolders.push({id:slug,name,parent:'prod'})
   folderId=slug
   createdItems.push('专属目录')
  }
 }

 // 2. 自动创建专属主知识点 KP
 let kpId=''
 if(f.autoKp){
  const pNums=(db.kps||[]).map(k=>/^KP-P(\d+)$/.exec(k.id)?.[1]).filter(Boolean).map(Number)
  const nextNum=String(Math.max(2,...pNums)+1).padStart(2,'0')
  kpId='KP-P'+nextNum
  db.kps.unshift({
   id:kpId,name:`${name} 核心配置、选装与对客口径`,domain:'产品与车型',
   cars:[name],positions:['零售顾问','试驾专员','DCC专员','交付专员'],
   owner:'产品营销部',passScore:80,
   subPoints:[`${name}版型与续航口径`,`${name}选装影响防错`,`${name}合规红线边界`]
  })
  createdItems.push('主知识点 '+kpId)
 }

 // 3. 自动生成官方主参数手册
 let docId=0,draftDocId=0
 if(f.autoDoc){
  const newId=db.next++
  const trimSummary=trims.map(t=>`${t.trim}（CLTC ${t.cltc}，${t.drive}，${t.cond}）`).join('；')
  const newDoc={
   id:newId,d:0,tpl:'manual',folder:folderId,granularity:'material',type:'产品手册',
   title:`${name} 全系版型参数与选装口径主手册`,m:name,cars:[name],
   positions:['零售顾问','试驾专员','DCC专员','交付专员','服务顾问','门店店长'],
   kps:kpId?[kpId]:[],v:'1.0',hits:0,
   tags:`${name} 参数 续航 配置 选装 卖点 ${trims.map(t=>t.trim).join(' ')}`,
   answer:(f.highlights||'').trim()||`${name} 提供 ${trims.length} 个主要配置：${trimSummary}。讲解前请核对轮毂与选装条件。`,
   steps:[
    `核对版型｜${trimSummary}`,
    `选装口径｜${(f.optionNotes||'不同轮毂与选装包会影响 CLTC 标称值，以实配为准。').trim()}`,
    `合规红线｜${(f.redline||'严禁承诺未发布政策或固定冬季实跑里程。').trim()}`
   ],
   say:`${name} 目前提供 ${trims.map(t=>t.trim).join(' / ')} 等配置，我可以结合您的日常用车场景帮您核对最合适的版本和对应标称续航。`,
   redline:(f.redline||'').trim(),
   tplData:{batch:f.batch||today(),highlights:trimSummary},
   reviewCycle:90,nextReviewAt:calcNextReview(today(),90),
   ref:`${name} 官方建档主依据 · ${f.batch||today()}`,area:'全国',end:'',date:today(),
   owner:'产品营销部',srcType:'总部直发',customerType:'通用',
   internalOnly:status==='预热草稿',scenes:['ai','study'],authority:'official',
   regionNotes:{},roleNotes:{},past:[],down:0,recalled:false,recallReason:''
  }
  if(status==='在售主力'){
   db.docs.unshift(newDoc)
   docId=newId
   createdItems.push(`生效主手册 KB-${newId}`)
  }else{
   db.review.unshift({...newDoc,status:'草稿',authorRole:whoAmI(),note:`${name} 预热建档自动生成草稿，正式上市时自动激活`})
   draftDocId=newId
   createdItems.push(`草稿主手册 KB-${newId}`)
  }
 }

 // 4. 换代平滑交接：将旧款转入历史保有
 if(f.replaceOld){
  const oldV=db.vehicles.find(v=>v.name===f.replaceOld)
  if(oldV){
   oldV.status='历史保有'
   if(oldV.sales&&!oldV.sales.redline.includes(name)){
    oldV.sales.redline=`已由「${name}」接替主销，本车转入历史保有，严禁与新款混讲；`+oldV.sales.redline
   }
   createdItems.push(`${oldV.name} 已转历史保有`)
  }
 }

 const bodyTypeVal=f.bodyType||'纯电 SUV'
 const newVeh={
  name,status,powertrain:bodyTypeVal.includes('增程')?'增程 EREV':'纯电 BEV',bodyType:bodyTypeVal,gen:(f.gen||'2026 款').trim(),batch:(f.batch||today()).trim(),
  docId,draftDocId,
  tagline:(f.tagline||`${name} 全系官方一车一档主档`).trim(),
  targetUsers:(f.targetUsers||'待产品营销部补充适用人群画像').trim(),
  trims,
  power:{
   arch:(f.powerArch||cloneFrom?.power?.arch||'待补充电池平台与驱动架构说明').trim(),
   charging:cloneFrom?.power?.charging||'支持主流超充与 7kW/11kW 官方家用充电桩，安装前核对物业电力条件',
   winterTip:cloneFrom?.power?.winterTip||'严禁将 CLTC 标称值承诺为冬季/高速实跑里程，请结合热泵与补能节奏客观说明'
  },
  smart:{
   adas:(f.smartAdas||cloneFrom?.smart?.adas||'搭载小米智驾硬件平台，演示与讲解严禁口播“自动驾驶/可脱手”').trim(),
   cabin:cloneFrom?.smart?.cabin||'澎湃智能座舱，支持手机-车机互联、超级小爱语音控车与人车家生态',
   ota:cloneFrom?.smart?.ota||'OTA 按批次灰度推送，不对外承诺具体到车推送日期'
  },
  sales:{
   highlights:(f.highlights||trims.map(t=>`${t.trim} CLTC ${t.cltc}`).join(' / ')).trim(),
   optionNotes:(f.optionNotes||'不同轮毂与选装包会影响 CLTC 标称续航，讲解前须核对实配。').trim(),
   policyHint:cloneFrom?.sales?.policyHint||'讲解前先核对订单锁定批次与当月有效权益，禁止引用过期旧政',
   redline:(f.redline||'严禁口头承诺未公布政策或固定实跑续航').trim(),
   objections
  },
  testdrive:{
   redline:cloneFrom?.testdrive?.redline||'试驾前严格落实「三核一签」，演示辅助驾驶时严禁口播“自动驾驶/可脱手”',
   routeTips:cloneFrom?.testdrive?.routeTips||'按报备试驾路线执行，出发前告知客户安全边界',
   demoFocus:cloneFrom?.testdrive?.demoFocus||'重点展示核心驾控质感、空间体验与澎湃座舱交互'
  },
  delivery:{
   accessories:(f.deliveryAcc||cloneFrom?.delivery?.accessories||'三脚架、反光背心、卡片钥匙 2 张及随车手册（以实车清单为准）').trim(),
   keyAndApp:cloneFrom?.delivery?.keyAndApp||'引导车主本人通过小米汽车 App 完成数字钥匙绑定，严禁代收验证码',
   chargerSpec:cloneFrom?.delivery?.chargerSpec||'支持官方 7kW/11kW 家充桩，提车前在 App 跟踪勘测与安装进度',
   inspectDiff:cloneFrom?.delivery?.inspectDiff||'重点核对订单轮毂、选装包、软件版本号及外观漆面'
  },
  service:{
   otaScope:cloneFrom?.service?.otaScope||'OTA 按批次灰度推送，未收到推送先核对车辆网络与软件版本',
   firstMaint:cloneFrom?.service?.firstMaint||'首保周期以小米汽车 App 服务页及随车保养手册为准',
   warranty:cloneFrom?.service?.warranty||'整车与三电质保严格按购车合同与官方三包凭证执行',
   partsNote:(f.serviceParts||cloneFrom?.service?.partsNote||'订货与加装前必须按实车 VIN 核验配件编码，严禁跨代混用').trim()
  }
 }

 db.vehicles.unshift(newVeh)
 syncVehicleRegistries()
 save()
 closeModal()
 nav('models',{modelId:name,modelDocType:'全部'})
 toast(`新车「${name}」建档成功！已同步：${createdItems.join('、')||'全站车型选择器'}`)
}

function openVehicleSectionModal(modelName,secKey){
 ensureVehicles()
 const v=db.vehicles.find(x=>x.name===modelName)
 if(!v)return
 const titles={
  base:'编辑基础定位、状态与合规红线',
  trims:'维护版型矩阵与选装口径（支持表格批量粘贴）',
  power:'编辑 02 · 三电、性能与补能',
  smart:'编辑 03 · 智驾、座舱与软件 OTA',
  sales:'编辑 04 · 卖点、商政与高频异议 Q&A',
  delivery:'编辑 05 · 交付标准、随车附件与试驾注意',
  service:'编辑 06 · 维保、质保与备件通用性'
 }
 let body=''
 if(secKey==='base'){
  body=`<div class="twocol">${field('生命周期状态',select('status',['预热草稿','在售主力','历史保有'],v.status))}${field('车身形式',select('bodyType',['纯电轿车','纯电 SUV','增程 SUV','增程轿车','纯电性能车','纯电 MPV'],v.bodyType))}</div>
  <div class="twocol">${field('代际与年款',input('gen',v.gen))}${field('资料批次',input('batch',v.batch))}</div>
  ${field('一句话定位',input('tagline',v.tagline))}
  ${field('适用人群',input('targetUsers',v.targetUsers))}
  ${field('🚨 本车核心合规红线（所有人必看）*',area('redline',v.sales.redline,'',3))}`
 }else if(secKey==='trims'){
  body=`<div class="subcard" style="background:#f8fafc;margin-bottom:10px;font-size:12.5px">每行 1 个版型，用 <code>|</code> 分隔：<b>版型名 | CLTC续航 | 驱动形式 | 轮胎/选装条件 | 电池与底盘特征</b></div>
  ${field('版型矩阵列表 *',area('trimsText',formatTrimsText(v.trims),'',6))}
  ${field('选装影响与互斥说明',area('optionNotes',v.sales.optionNotes,'',3))}`
 }else if(secKey==='power'){
  body=`${field('⚡ 电池与高压架构',area('arch',v.power.arch,'',3))}
  ${field('🔌 超充与家充适配',area('charging',v.power.charging,'',3))}
  ${field('❄️ 冬季 / 低温真实口径',area('winterTip',v.power.winterTip,'',3))}`
 }else if(secKey==='smart'){
  body=`${field('🧭 智驾硬件与领航边界',area('adas',v.smart.adas,'',3))}
  ${field('📱 澎湃座舱与人车家互联',area('cabin',v.smart.cabin,'',3))}
  ${field('🔄 软件与 OTA 灰度口径',area('ota',v.smart.ota,'',3))}`
 }else if(secKey==='sales'){
  body=`${field('📘 核心卖点与续航主口径',area('highlights',v.sales.highlights,'',3))}
  ${field('📢 当期商政与权益核对提示',area('policyHint',v.sales.policyHint,'',2))}
  <div class="subcard" style="background:#f8fafc;margin-bottom:8px;font-size:12.5px">高频异议 Q&A 每行 1 条，用 <code>|</code> 分隔：<b>客户问题 | 推荐答复口径</b></div>
  ${field('💬 高频客户异议 Q&A',area('objText',formatObjectionsText(v.sales.objections),'',6))}`
 }else if(secKey==='delivery'){
  body=`<div class="twocol">${field('📦 随车附件与物料核对',area('accessories',v.delivery.accessories,'',3))}${field('🔑 数字钥匙与 App 绑定规范',area('keyAndApp',v.delivery.keyAndApp,'',3))}</div>
  <div class="twocol">${field('🔌 家充桩规格与报装提示',area('chargerSpec',v.delivery.chargerSpec,'',3))}${field('🔍 实车验车必盯差异点',area('inspectDiff',v.delivery.inspectDiff,'',3))}</div>
  <div class="twocol">${field('🛣️ 试驾合规红线',area('tdRedline',v.testdrive.redline,'',3))}${field('🎯 试驾动态演示重点',area('tdFocus',v.testdrive.demoFocus,'',3))}</div>`
 }else if(secKey==='service'){
  body=`${field('🛠️ 首保与常规保养周期',area('firstMaint',v.service.firstMaint,'',3))}
  ${field('🛡️ 整车与三电质保边界',area('warranty',v.service.warranty,'',3))}
  ${field('🧩 轮胎 / 易损备件跨代通用性',area('partsNote',v.service.partsNote,'',3))}`
 }
 openModal(`${modelName} · ${titles[secKey]||'编辑车型维度'}`,`<form data-f="saveVehicleSection"><input type="hidden" name="modelName" value="${esc(modelName)}"><input type="hidden" name="secKey" value="${esc(secKey)}">${body}<div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button class="primary">保存并实时生效</button></div></form>`,true)
}

function saveVehicleSection(f){
 ensureVehicles()
 const v=db.vehicles.find(x=>x.name===f.modelName)
 if(!v)return
 const k=f.secKey
 if(k==='base'){
  v.status=f.status||v.status;v.bodyType=f.bodyType||v.bodyType;v.powertrain=(v.bodyType||'').includes('增程')?'增程 EREV':'纯电 BEV'
  v.gen=(f.gen||'').trim()||v.gen;v.batch=(f.batch||'').trim()||v.batch
  v.tagline=(f.tagline||'').trim();v.targetUsers=(f.targetUsers||'').trim()
  v.sales.redline=(f.redline||'').trim()
 }else if(k==='trims'){
  const parsed=parseTrimsText(f.trimsText)
  if(!parsed.length)return toast('至少保留 1 个版型配置')
  v.trims=parsed
  v.sales.optionNotes=(f.optionNotes||'').trim()
 }else if(k==='power'){
  v.power={arch:(f.arch||'').trim(),charging:(f.charging||'').trim(),winterTip:(f.winterTip||'').trim()}
 }else if(k==='smart'){
  v.smart={adas:(f.adas||'').trim(),cabin:(f.cabin||'').trim(),ota:(f.ota||'').trim()}
  v.service.otaScope=v.smart.ota
 }else if(k==='sales'){
  v.sales.highlights=(f.highlights||'').trim()
  v.sales.policyHint=(f.policyHint||'').trim()
  v.sales.objections=parseObjectionsText(f.objText)
 }else if(k==='delivery'){
  v.delivery={accessories:(f.accessories||'').trim(),keyAndApp:(f.keyAndApp||'').trim(),chargerSpec:(f.chargerSpec||'').trim(),inspectDiff:(f.inspectDiff||'').trim()}
  v.testdrive={...v.testdrive,redline:(f.tdRedline||'').trim(),demoFocus:(f.tdFocus||'').trim()}
 }else if(k==='service'){
  v.service={...v.service,firstMaint:(f.firstMaint||'').trim(),warranty:(f.warranty||'').trim(),partsNote:(f.partsNote||'').trim()}
 }
 syncVehicleRegistries()
 save();closeModal();render(true)
 toast(`已更新「${v.name}」对应维度并同步全站`)
}

function setVehicleStatus(modelName,nextStatus){
 ensureVehicles()
 const v=db.vehicles.find(x=>x.name===modelName)
 if(!v)return
 const prev=v.status
 v.status=nextStatus
 let extraMsg=''
 // 预热草稿 -> 正式上市：自动激活配套的草稿主手册
 if(prev==='预热草稿'&&nextStatus==='在售主力'&&v.draftDocId&&!v.docId){
  const idx=db.review.findIndex(x=>x.id===v.draftDocId)
  if(idx>=0){
   const draft=db.review.splice(idx,1)[0]
   delete draft.status
   draft.internalOnly=false
   draft.date=today()
   db.docs.unshift(draft)
   v.docId=draft.id
   extraMsg=`，配套主手册 KB-${draft.id} 已同步发布生效`
  }
 }
 syncVehicleRegistries()
 save();render(true)
 toast(`「${v.name}」已切换为「${nextStatus}」${extraMsg}`)
}


// ============================================================
// 一车一档 v3（生产定版布局）：
// 1. 车型库列表：搜索 + 动力类型(纯电BEV/增程EREV) + 生命周期筛选
// 2. 详情固定骨架：极简Hero(动力自适应4指标) + 左72%主区(5 Tab) + 右28% Sticky速查栏(多条红线/商政/工具/更新日志)
// 3. 版型转置矩阵：行=真实25~30项分组参数，列=版型，双吸顶 + 5大类折叠 + 只看差异自动收起全系标配
// 4. 异议攻防库：真实体量分类筛选 + 搜索 + 折叠手风琴
// 5. 运营配置：画布编辑态 + 右侧抽屉逐行表单 + 字段级行内✨提取 + 🔒防覆盖锁 + 侧边原文溯源
// ============================================================
const VEH_TABS=[
 {id:'spec',label:'版型与参数',icon:'gauge'},
 {id:'sell',label:'卖点与话术',icon:'messages-square'},
 {id:'delivery',label:'交付与试驾',icon:'clipboard-check'},
 {id:'service',label:'维保与备件',icon:'wrench'},
 {id:'kb',label:'关联知识与 KP',icon:'library-big'}
]

const VEH_FIELD_TYPES=[
 {id:'metric-kpi',label:'指标卡',badge:'blue',desc:'数值 + 单位 + 前提条件'},
 {id:'kv-spec',label:'参数表（带状态）',badge:'teal',desc:'参数名 + 参数值 + 4态标签'},
 {id:'qa-script',label:'话术攻防卡',badge:'orange',desc:'客户异议 + 推荐口播 + 一键复制'},
 {id:'checklist-steps',label:'核验步骤清单',badge:'teal',desc:'编号动作步骤，适合试驾/PDI/赛道'},
 {id:'redline-alert',label:'合规红线条',badge:'red',desc:'浅红警示框，默认开启防覆盖锁'}
]
const VEH_FIELD_TYPE_MAP={
 ...Object.fromEntries(VEH_FIELD_TYPES.map(t=>[t.id,t])),
 'badge-tags':{id:'badge-tags',label:'标签组',badge:'purple',desc:'胶囊标签组'},
 'rich-note':{id:'rich-note',label:'重点说明',badge:'gray',desc:'结构化说明要点'},
 'kb-ref-list':{id:'kb-ref-list',label:'动态知识挂件',badge:'blue',desc:'按规则实时挂载最新生效文档'}
}

const VEH_SPEC_STATES=['','标配','选配','交付即用','后续OTA','未公布']

const DEFAULT_VEH_SCHEMA_MODULES=[
 {id:'veh-trims',tab:'spec',title:'版型配置矩阵（转置参数表）',builtin:true,enabled:true,fields:[]},
 {id:'veh-power',tab:'spec',title:'动力、续航与补能口径',builtin:true,enabled:true,fields:[
  {id:'f-tpl-charge-kpi',label:'补能与能耗核心指标',type:'metric-kpi',scope:'template',locked:false,
   kbRule:{docType:'全部',keyword:'充电 800V 续航 电池 增程'}}
 ]},
 {id:'veh-smart',tab:'spec',title:'智驾、座舱与软件 OTA 边界',builtin:true,enabled:true,fields:[]},
 {id:'veh-sell',tab:'sell',title:'核心卖点与高频异议攻防库',builtin:true,enabled:true,fields:[]},
 {id:'veh-delivery',tab:'delivery',title:'交付标准、随车物料与试驾规范',builtin:true,enabled:true,fields:[]},
 {id:'veh-service',tab:'service',title:'维保周期、质保与备件通用性',builtin:true,enabled:true,fields:[]},
 {id:'veh-kb',tab:'kb',title:'关联生效知识与主知识点',builtin:true,enabled:true,fields:[]}
]

function defaultTabForMod(modId){
 if(['veh-trims','veh-power','veh-smart'].includes(modId))return 'spec'
 if(modId==='veh-sell')return 'sell'
 if(modId==='veh-delivery')return 'delivery'
 if(modId==='veh-service')return 'service'
 if(modId==='veh-kb')return 'kb'
 return 'spec'
}

function isErevVeh(veh){
 return (veh?.powertrain||'').includes('增程')||(veh?.bodyType||'').includes('增程')
}

// 统一将字段值解析为结构化数组
function parseFieldRows(type,val){
 if(Array.isArray(val))return val.map(r=>({...r}))
 const raw=String(val||'').trim()
 if(!raw)return []
 if(raw.startsWith('[')){try{const arr=JSON.parse(raw);if(Array.isArray(arr))return arr}catch{}}
 const lines=raw.split(/\n+/).map(l=>l.trim()).filter(Boolean)
 if(type==='metric-kpi')return lines.map(l=>{const p=l.split(/[|｜]/).map(s=>s.trim());return {k:p[0]||'核心指标',v:p[1]||p[0]||'',c:p[2]||''}})
 if(type==='kv-spec')return lines.map(l=>{const m=l.match(/^([^：:｜|]+)[：:｜|](.+)$/);if(!m)return {k:'要点',v:l,st:''};const parts=m[2].split(/[|｜]/).map(s=>s.trim());return {k:m[1].trim(),v:parts[0]||'',st:parts[1]||''}})
 if(type==='qa-script')return lines.map(l=>{const p=l.split(/[|｜]/).map(s=>s.trim());return {q:p[0]||'',a:p.slice(1).join('｜')||''}})
 if(type==='checklist-steps')return lines.map(l=>{const p=l.split(/[|｜]/).map(s=>s.trim());return p.length>1?{t:p[0],d:p.slice(1).join('｜')}:{t:'',d:l}})
 if(type==='badge-tags')return raw.split(/[、,，\n]+/).map(s=>s.trim()).filter(Boolean).map(t=>({text:t}))
 return lines.map(l=>({text:l}))
}

function emptyRowForType(type){
 if(type==='metric-kpi')return {k:'',v:'',c:''}
 if(type==='kv-spec')return {k:'',v:'',st:'标配'}
 if(type==='qa-script')return {q:'',a:''}
 if(type==='checklist-steps')return {t:'',d:''}
 return {text:''}
}

function rowsToPlainPreview(type,rows){
 const list=(rows||[]).filter(Boolean)
 if(type==='metric-kpi')return list.map(r=>`${r.k}：${r.v}${r.c?'（'+r.c+'）':''}`).join('；')
 if(type==='kv-spec')return list.map(r=>`${r.k}：${r.v}${r.st?' ['+r.st+']':''}`).join('；')
 if(type==='qa-script')return list.map(r=>`问：${r.q} → 答：${r.a}`).join('\n')
 if(type==='checklist-steps')return list.map((r,i)=>`${i+1}. ${r.t?r.t+'：':''}${r.d}`).join('\n')
 return list.map(r=>r.text||'').join('\n')
}

// ============================================================
// 真实生产体量生成器：转置版型参数矩阵（25~28 项分组参数）+ 分场景红线 + 分类异议库
// ============================================================
function buildTransposedSpecGroups(veh,vs){
 const erev=isErevVeh(veh)
 const cols=vs.map(x=>{
  const idx=variants.indexOf(x),sp=variantSpec(idx)
  const tObj=(veh?.trims||[]).find(t=>t.trim===x[1])||{}
  return {name:x[1],idx,x,sp,tObj}
 })
 const isMax=c=>/Max|Ultra|旗舰/i.test(c.name)
 const isPro=c=>/Pro/i.test(c.name)

 if(erev){
  return [
   {id:'g-erev-core',title:'① 价格与增程双续航（核心决策）',defaultOpen:true,rows:[
    {k:'参考指导价',vals:cols.map(c=>({v:c.tObj.price||'以官方公布为准',st:c.tObj.price?'':'未公布'}))},
    {k:'CLTC 纯电续航（单列）',vals:cols.map(c=>({v:c.tObj.cltc||c.x[4]||'未公布',st:'标配',em:true}))},
    {k:'CLTC 综合续航（满油满电）',vals:cols.map(c=>({v:c.tObj.combCltc||'1,400+ km',st:'标配',em:true}))},
    {k:'WLTC 亏电油耗',vals:cols.map(c=>({v:c.tObj.fuelCons||'5.9 L/100km',st:'标配'}))},
    {k:'续航测试轮毂前提',vals:cols.map(c=>({v:c.tObj.cond||c.x[5]||'20 英寸低风阻轮毂',st:''}))},
    {k:'驱动形式',vals:cols.map(c=>({v:c.sp.drive||'双电机四驱',st:'标配'}))}
   ]},
   {id:'g-erev-power',title:'② 增程器、燃油与补能体系',defaultOpen:true,rows:[
    {k:'增程器规格',vals:cols.map(()=>({v:'1.5T 高热效率专用增程器',st:'标配'}))},
    {k:'电池容量与快充倍率',vals:cols.map(c=>({v:c.sp.battery||(isMax(c)?'62 kWh · 5C 超充':'52 kWh · 4C 快充'),st:'标配'}))},
    {k:'20%-80% 直流快充时间',vals:cols.map(c=>({v:isMax(c)?'约 12 分钟（5C 桩）':'约 15 分钟（4C 桩）',st:'交付即用'}))},
    {k:'油箱容积',vals:cols.map(()=>({v:'65 L',st:'标配'}))},
    {k:'燃油标号要求',vals:cols.map(()=>({v:'95# 汽油（以油箱盖标贴为准）',st:'标配'}))},
    {k:'能源管理模式',vals:cols.map(()=>({v:'纯电优先 / 燃油优先 / 强制保电',st:'交付即用'}))},
    {k:'对外放电功率（V2L）',vals:cols.map(()=>({v:'支持官方外放电（露营场景）',st:'标配'}))}
   ]},
   {id:'g-erev-chassis',title:'③ 性能、底盘与车身空间',defaultOpen:false,rows:[
    {k:'座椅布局',vals:cols.map(()=>({v:'2+2+2 大六座（二排独立通道）',st:'标配'}))},
    {k:'悬架系统',vals:cols.map(c=>({v:c.sp.chassis||(isMax(c)?'双腔空悬 + 后轮转向 + CDC':'双腔空气弹簧 + CDC'),st:'标配'}))},
    {k:'后轮主动转向',vals:cols.map(c=>({v:isMax(c)?'支持（缩小大车转弯半径）':'不支持',st:isMax(c)?'标配':''}))},
    {k:'二排零重力座椅',vals:cols.map(c=>({v:isMax(c)?'右侧零重力 + 通风加热按摩':'通风加热按摩（零重力选装）',st:isMax(c)?'标配':'选配'}))},
    {k:'车顶行李架 / 拖挂资质',vals:cols.map(()=>({v:'以官方选装配置表为准',st:'选配'}))}
   ]},
   {id:'g-erev-adas',title:'④ 智驾硬件与主动安全',defaultOpen:false,rows:[
    {k:'激光雷达',vals:cols.map(()=>({v:'全系标配',st:'标配'}))},
    {k:'高速领航辅助（NOA）',vals:cols.map(()=>({v:'支持（须驾驶员全程监管）',st:'交付即用'}))},
    {k:'城市领航辅助（端到端）',vals:cols.map(()=>({v:'按官方开城与灰度批次推送',st:'后续OTA'}))},
    {k:'安全气囊覆盖',vals:cols.map(()=>({v:'前排 + 侧气帘覆盖至第三排',st:'标配'}))}
   ]},
   {id:'g-erev-cabin',title:'⑤ 家庭座舱与选装影响',defaultOpen:false,rows:[
    {k:'后排吸顶娱乐屏',vals:cols.map(c=>({v:isMax(c)?'标配高清吸顶屏':'可选装',st:isMax(c)?'标配':'选配'}))},
    {k:'车载冷暖冰箱',vals:cols.map(()=>({v:'压缩机冷暖箱（支持离车保温）',st:'标配'}))},
    {k:'大尺寸轮毂选装影响',vals:cols.map(c=>({v:c.tObj.optImpact||'换装 21 寸轮毂纯电/综合续航略降',st:''}))}
   ]}
  ]
 }

 // 纯电 BEV 转置参数矩阵（26 项真实分组参数）
 const isUltra=/Ultra/i.test(veh?.name||'')
 const isSuv=/SUV/i.test(veh?.bodyType||'')
 return [
  {id:'g-bev-core',title:'① 价格与核心三电续航（高频决策）',defaultOpen:true,rows:[
   {k:'CLTC 标称纯电续航',vals:cols.map(c=>({v:available(c.x)?c.x[4]:'未公布',st:'标配',em:true}))},
   {k:'续航测试轮毂/轮胎前提',vals:cols.map(c=>({v:available(c.x)?c.x[5]:'参数待复核',st:''}))},
   {k:'驱动形式',vals:cols.map(c=>({v:c.sp.drive||'单电机后驱',st:'标配'}))},
   {k:'电池包与高压平台',vals:cols.map(c=>({v:c.sp.battery||'标准电池包',st:'标配'}))},
   {k:'高压架构电压',vals:cols.map(c=>({v:(isMax(c)||isUltra||/800V/i.test(c.sp.battery||''))?'800V 碳化硅高压平台':'400V / 准高压平台（以配置表为准）',st:'标配'}))},
   {k:'热泵空调系统',vals:cols.map(()=>({v:'双模热泵（低温节能）',st:'标配'}))}
  ]},
  {id:'g-bev-charge',title:'② 补能效率与冬季口径',defaultOpen:true,rows:[
   {k:'直流快充适配',vals:cols.map(c=>({v:(isMax(c)||isUltra)?'支持 800V 超充桩，高速补能更快':'兼容主流国标直流快充桩',st:'交付即用'}))},
   {k:'官方家充桩适配',vals:cols.map(()=>({v:'7kW / 11kW（须提前核对物业电表容量）',st:'选配'}))},
   {k:'电池预热（低温快充）',vals:cols.map(()=>({v:'导航至超充站自动预热电池',st:'交付即用'}))},
   {k:'选装大轮毂对续航影响',vals:cols.map(c=>({v:c.tObj.optImpact||veh?.sales?.optionNotes||'选装大尺寸轮毂/性能胎会改变 CLTC 标称值',st:''}))}
  ]},
  {id:'g-bev-chassis',title:'③ 性能、底盘与制动操控',defaultOpen:false,rows:[
   {k:'底盘与悬架配置',vals:cols.map(c=>({v:c.sp.chassis||'均衡运动底盘',st:'标配'}))},
   {k:'空气弹簧 + CDC 阻尼',vals:cols.map(c=>({v:(isMax(c)||isUltra||/空气/i.test(c.sp.chassis||''))?'标配空气弹簧 + CDC 连续阻尼':'机械均衡运动悬架',st:(isMax(c)||isUltra||/空气/i.test(c.sp.chassis||''))?'标配':''}))},
   {k:'制动系统特征',vals:cols.map(c=>({v:isUltra?'碳陶制动盘 + 高性能卡钳':isMax(c)?'四活塞固定卡钳（高阶制动）':'高规格 Ventilated 通风盘',st:'标配'}))},
   {k:'车身结构与安全',vals:cols.map(()=>({v:'铠甲笼式钢铝混合车身 + 电池底部防护',st:'标配'}))}
  ]},
  {id:'g-bev-adas',title:'④ 智驾硬件与安全边界',defaultOpen:false,rows:[
   {k:'智驾硬件平台',vals:cols.map(c=>({v:c.tObj.adas||(isPro(c)||isMax(c)||isUltra?'高阶智驾硬件（支持小米 HAD 领航）':'基础智驾硬件平台'),st:'标配'}))},
   {k:'高速领航辅助',vals:cols.map(()=>({v:'支持（须手握方向盘并随时准备接管）',st:'交付即用'}))},
   {k:'端到端城市领航 / 车位到车位',vals:cols.map(c=>({v:(isPro(c)||isMax(c)||isUltra)?'高阶硬件支持，按官方 OTA 批次推送':'基础版不支持城市领航',st:(isPro(c)||isMax(c)||isUltra)?'后续OTA':''}))},
   {k:'驾驶员状态监测（DMS）',vals:cols.map(()=>({v:'强制开启，严禁脱手或分心',st:'标配'}))}
  ]},
  {id:'g-bev-cabin',title:'⑤ 智能座舱与空间配置',defaultOpen:false,rows:[
   {k:'座舱生态互联',vals:cols.map(()=>({v:'澎湃智能座舱 · 手机车机无感互联 + 米家联动',st:'交付即用'}))},
   {k:'HUD 抬头显示',vals:cols.map(c=>({v:(isMax(c)||isUltra)?'标配大尺寸 AR-HUD':isPro(c)?'可选装 / 以当期权益为准':'以配置表为准',st:(isMax(c)||isUltra)?'标配':'选配'}))},
   {k:'空间/装载亮点',vals:cols.map(()=>({v:isSuv?'大空间后排 + 露营外放电适配':'前后双备厢 + 运动低风阻溜背',st:'标配'}))},
   {k:'数字钥匙方式',vals:cols.map(()=>({v:'手机蓝牙钥匙 + NFC 卡片钥匙 + 实体钥匙（选装）',st:'交付即用'}))}
  ]}
 ]
}

// 真实多条分场景合规红线（供右侧常驻速查栏展示）
function buildVehicleRedlines(veh){
 const base=[]
 if(veh?.sales?.redline)base.push({scene:'核心总红线',text:veh.sales.redline})
 if(isErevVeh(veh)){
  base.push({scene:'双续航口径',text:'严禁将综合续航当成纯电续航口播；报价单与讲解必须同时区分「CLTC 纯电续航」与「满油满电综合续航」。'})
  base.push({scene:'油耗与保养',text:'严禁承诺冬季/高速亏电油耗与标称完全一致；必须如实告知 95# 燃油标号与增程器定期更换机油机滤的保养要求。'})
  base.push({scene:'智驾边界',text:'严禁使用“自动驾驶/零接管/可脱手”等夸大表述，必须同步告知驾驶员监管责任与雨雪/施工接管边界。'})
  base.push({scene:'试驾安全',text:'发车前必须“三核一签”（驾照原件/驾龄/状态 + 电子协议），严禁公共道路演示极限急加速。'})
 }else{
  base.push({scene:'续航与选装',text:'严禁脱离轮毂/轮胎前提口播 CLTC 标称值；选装 20 寸轮毂或性能胎必须核对对应续航口径，严禁承诺冬季实跑里程。'})
  base.push({scene:'智驾与 OTA',text:'严禁口播“自动驾驶/L3/可脱手”；未推送的 OTA 功能严禁向客户承诺具体到车日期。'})
  base.push({scene:'商政与金融',text:'限时免息、地方补贴与置换权益严禁超期承诺，签约前须以当期官方有效商政原文为准。'})
  base.push({scene:'试驾与跨代',text:'试驾必须核验驾照原件与电子协议；新老款车型严禁混用配置表或跨代承诺免费升级硬件。'})
 }
 return base
}

// 真实体量分类异议攻防库（8~10 条/车，支持分类筛选 + 实时搜索 + 手风琴折叠）
function buildCategorizedObjections(veh){
 const raw=(veh?.sales?.objections||[]).map(([q,a])=>({
  cat:/增程|油耗|发动机|保养/.test(q)?'增程与油耗':/续航|充电|轮毂|冬天|电池/.test(q)?'续航与补能':/对比|竞品|YU7|Model|老款/.test(q)?'竞品与选型':/智驾|OTA|辅助/.test(q)?'智驾与安全':/免息|价|政策|权益|保险/.test(q)?'价格与商政':'交付与维保',
  q,a,ice:a.split(/[。；;]/)[0]+'。'
 }))
 const extra=isErevVeh(veh)?[
  {cat:'增程与油耗',q:'家里没有固定充电桩，买增程合适吗？',ice:'完全合适，增程正是为无家充或高频长途家庭设计的方案。',a:'日常通勤可用商圈/单位快充（5C 约 12 分钟补能），实在没空充直接加 95# 汽油就能走，既能享受电驱平顺静谧和智能座舱，又完全没有找桩焦虑。'},
  {cat:'价格与商政',q:'增程车能上绿牌吗？各地购置税政策一样吗？',ice:'增程属于新能源插电/增程类绿牌范畴，但地方细则须按上牌城市核对。',a:'各地对新能源绿牌指标、地方置换补贴及购置税减免的节点口径存在差异，我马上帮您按您计划上牌的城市核对最新一期官方商政与车管口径。'},
  {cat:'智驾与安全',q:'这么大的六座车，城市里好开好停吗？智驾能全自动开吗？',ice:'配合高阶泊车辅助与后轮转向（高配）非常好停，但辅助驾驶仍需您全程监管。',a:'针对大尺寸车身我们重点优化了窄车位泊车辅助与视野盲区提示；同时也要提醒您，领航辅助属于 L2 级辅助驾驶，复杂路口、施工与雨雪天气仍需驾驶员保持专注并随时接管。'},
  {cat:'交付与维保',q:'增程器质保怎么算？和三电质保一样吗？',ice:'整车、三电与增程器易损件有清晰质保边界，签约前我们逐条给您核对。',a:'三电核心部件享受对应新能源质保政策，增程器本体按官方整车/动力总成质保条款执行；机油、机滤、火花塞等常规耗材按保养周期更换，透明可查。'}
 ]:[
  {cat:'续航与补能',q:'选装 20 英寸轮毂后，续航还能按 902 km 说吗？',ice:'不能，902 km 是 19 英寸长续航胎口径，换 20 寸轮毂后标称续航会变化。',a:'902 km 对应 19 英寸钻石轮毂长续航胎的 CLTC 标称值；选装 20 英寸轮毂或高性能胎后滚阻与风阻不同，我马上帮您对照配置表核对所选轮毂对应的准确标称续航。'},
  {cat:'续航与补能',q:'北方冬天开纯电，续航是不是直接腰斩？',ice:'低温电耗确实会上升，但配合热泵空调与电池预热可显著优化冬季表现。',a:'我们不承诺冬季跑出 CLTC 标称值；实操上建议出发前通过 App 远程预约预热座舱与电池，长途导航绑定超充站自动预热，可以把冬季补能节奏控制得非常从容。'},
  {cat:'价格与商政',q:'之前看到的 10 月 3 年 0 息还能用吗？现在有什么权益？',ice:'往期限时金融政策已到期，当前以本月官方生效商政为准。',a:'10 月免息政策属于限时活动，不能跨期沿用；我帮您调出本月最新生效的金融方案和置换补贴明细，确认您锁单时间对应的准确权益。'},
  {cat:'智驾与安全',q:'你们的城市领航能完全脱手自动驾驶吗？',ice:'不能，小米辅助驾驶属于辅助驾驶系统，严禁脱手或当作自动驾驶使用。',a:'在合规道路条件下，领航辅助可以大幅减轻长途与通勤疲劳，但驾驶主体始终是驾驶员，系统开启期间必须保持手握方向盘并观察路况，遇施工、极端天气及时接管。'},
  {cat:'交付与维保',q:'手机蓝牙钥匙不稳定怎么办？提车现场会教吗？',ice:'提车交付现场专员会一对一完成绑定与实测，并配发 NFC 卡片钥匙双保险。',a:'交付当天我们会协助您完成主账号实名绑定、手机蓝牙钥匙权限常驻设置，并现场测试解锁与闭锁；同时随车标配 NFC 卡片钥匙，遇到手机没电或极端信号干扰也能无缝用车。'},
  {cat:'交付与维保',q:'车机 OTA 推送为什么别人收到了我还没收到？',ice:'OTA 采用分批次灰度推送机制，确保稳定性，不代表车辆故障。',a:'全量版本通常会按批次分阶段推送，无法承诺具体到某一天的推送时间；您可在车机设置中确认网络正常并开启夜间自动下载，如超全量周期未收到我们可协助后台排查。'}
 ]
 const seen=new Set(raw.map(x=>x.q))
 extra.forEach(x=>{if(!seen.has(x.q))raw.push(x)})
 return raw
}

function ensureVehicleSchema(){
 if(typeof db==='undefined'||!db)return {modules:structuredClone(DEFAULT_VEH_SCHEMA_MODULES)}
 if(!db.vehicleSchema||!Array.isArray(db.vehicleSchema.modules)||!db.vehicleSchema.modules.length){
  db.vehicleSchema={version:3,modules:structuredClone(DEFAULT_VEH_SCHEMA_MODULES)}
 }
 db.vehicleSchema.modules.forEach(m=>{if(!m.tab)m.tab=defaultTabForMod(m.id)})

 ;(db.vehicles||[]).forEach(v=>{
  v.fieldValues||={}
  v.fieldSources||={}
  v.customFields||={}
  v.customModules||=[]
  v.customModules.forEach(cm=>{if(!cm.tab)cm.tab=cm.id==='cmod-ultra-track'?'delivery':'spec'})
  if(!v._schemaSeededV3){
   v._schemaSeededV3=true
   if(v.name==='新一代 SU7'&&!v.fieldValues['f-tpl-charge-kpi']){
    v.fieldValues['f-tpl-charge-kpi']=[
     {k:'主力最长续航',v:'902 km',c:'Pro 版 · 19寸长续航胎 CLTC'},
     {k:'高压超充平台',v:'800V 碳化硅',c:'Max 版标配 · 主流超充适配'},
     {k:'官方家充适配',v:'7kW / 11kW',c:'需提前核对物业电表容量'}
    ]
    const d101=typeof doc==='function'?doc(101):null
    if(d101&&!v.fieldSources['f-tpl-charge-kpi'])v.fieldSources['f-tpl-charge-kpi']={docId:101,docTitle:d101.title,docV:d101.v||'1.0',syncedAt:today()}
   }else if(isErevVeh(v)&&!v.fieldValues['f-tpl-charge-kpi']){
    v.fieldValues['f-tpl-charge-kpi']=[
     {k:'CLTC 纯电续航',v:'320–360 km',c:'日常通勤纯电行驶 · 20寸轮毂'},
     {k:'CLTC 综合续航',v:'1,420–1,480 km',c:'满油满电跨省 · 65L 油箱(95#)'},
     {k:'快充补能速度',v:'约 12–15 分钟',c:'20%-80% · 4C/5C 超充适配'}
    ]
   }else if(v.name==='YU7'&&!v.customModules.some(m=>m.id==='cmod-yu7-family')){
    v.customModules.push({
     id:'cmod-yu7-family',tab:'spec',title:'家庭空间与露营外放电口径',scope:'vehicle',enabled:true,
     fields:[{id:'f-yu7-space',label:'家庭出行与外放电核心参数',type:'kv-spec',scope:'vehicle',locked:false,kbRule:{docType:'全部',keyword:'YU7 空间 家庭 露营 充电'}}]
    })
    v.fieldValues['f-yu7-space']=[
     {k:'车身与空间定位',v:'中大型纯电 SUV，兼顾后排腿部空间与大后备箱装载',st:'标配'},
     {k:'儿童座椅接口',v:'后排 ISOFIX 锚点，展厅可现场演示安装角度',st:'交付即用'},
     {k:'露营外放电功率',v:'支持官方外放电场景讲解，具体功率以最新配置表为准',st:'选配'}
    ]
   }else if(v.name==='SU7 Ultra'&&!v.customModules.some(m=>m.id==='cmod-ultra-track')){
    v.customModules.push({
     id:'cmod-ultra-track',tab:'delivery',title:'赛道模式与热管理专属口径',scope:'vehicle',enabled:true,
     fields:[
      {id:'f-ultra-track-check',label:'赛道模式开启前必查 4 项',type:'checklist-steps',scope:'vehicle',locked:false,kbRule:{docType:'操作 SOP',keyword:'SU7 Ultra 赛道 性能 试驾'}},
      {id:'f-ultra-track-redline',label:'赛道交付与碳陶刹车合规红线',type:'redline-alert',scope:'vehicle',locked:true,kbRule:{docType:'合规红线',keyword:'SU7 Ultra 赛道 刹车 试驾'}}
     ]
    })
    v.fieldValues['f-ultra-track-check']=[
     {t:'核验轮胎与胎压',d:'确认半热熔/高性能胎花纹与冷胎胎压在标准区间'},
     {t:'核验制动系统',d:'说明碳陶制动盘在低温/湿滑路面的脚感差异'},
     {t:'签署安全告知',d:'确认用户知晓赛道模式仅限封闭专业场地使用'},
     {t:'冷却散热提示',d:'高强度圈速后须进行散热巡航，禁止立即驻车断电'}
    ]
    v.fieldValues['f-ultra-track-redline']=[
     {text:'严禁在开放公共道路演示赛道模式或极限零百弹射。'},
     {text:'严禁向客户口头承诺赛道高负载损耗纳入常规免费三包。'}
    ]
   }
  }
 })
 return db.vehicleSchema
}

function vehRecordByName(m){
 ensureVehicles()
 return (db.vehicles||[]).find(v=>v.name===m)||null
}

function getAllModulesForVehicle(veh){
 const schema=ensureVehicleSchema()
 const base=schema.modules.map(m=>({...m,scope:'template',tab:m.tab||defaultTabForMod(m.id),fields:[...(m.fields||[]),...((veh?.customFields||{})[m.id]||[])]}))
 const extra=(veh?.customModules||[]).map(m=>({...m,builtin:false,scope:'vehicle',tab:m.tab||'spec',enabled:m.enabled!==false,fields:m.fields||[]}))
 return [...base,...extra]
}

function renderFieldSourceBadge(veh,fieldId,carName,modId){
 const src=veh?.fieldSources?.[fieldId]
 if(!src||!src.docId)return ''
 const d=typeof doc==='function'?doc(src.docId):null
 if(!d||!valid(d)){
  return `<span class="vf-src-warn">${ic('triangle-alert')} KB-${src.docId} 已失效${isOwner()?` · <button type="button" class="link" data-a="vehOpenFieldDrawer" data-v="${esc(carName)}|${esc(modId)}|${esc(fieldId)}|ai" style="font-size:11.5px;color:#b45309;font-weight:600">重抓</button>`:''}</span>`
 }
 if(d.v&&src.docV&&d.v!==src.docV){
  return `<span class="vf-src-warn">${ic('refresh-cw')} KB-${d.id} 升至 v${esc(d.v)}${isOwner()?` · <button type="button" class="link" data-a="vehOpenFieldDrawer" data-v="${esc(carName)}|${esc(modId)}|${esc(fieldId)}|ai" style="font-size:11.5px;color:#b45309;font-weight:600">同步</button>`:''}</span>`
 }
 return `<button type="button" class="vf-src-chip" data-a="vehPreviewSrc" data-v="${d.id}" title="在右侧滑出核对依据原文">${ic('link-2')} KB-${d.id} v${esc(src.docV||d.v||'1.0')}</button>`
}

function renderSpecStateBadge(st){
 if(!st)return ''
 const cls=st==='标配'||st==='交付即用'?'teal':st==='选配'?'blue':st==='后续OTA'?'purple':st==='未公布'?'orange':'gray'
 return `<span class="tag ${cls}" style="font-size:10.5px;padding:1px 7px">${esc(st)}</span>`
}

function renderVehFieldBody(veh,field){
 const type=field.type||'kv-spec'
 if(type==='kb-ref-list'){
  const kw=(field.kbRule?.keyword||'').trim().toLowerCase().split(/\s+/).filter(Boolean)
  const dt=field.kbRule?.docType||'全部'
  const matched=live().filter(a=>{
   if(!docMatchesCar(a,veh.name))return false
   if(dt!=='全部'&&a.type!==dt)return false
   if(kw.length){const hay=(a.title+' '+(a.tags||'')+' '+(a.answer||'')).toLowerCase();return kw.some(w=>hay.includes(w))}
   return true
  }).slice(0,5)
  if(!matched.length)return `<div class="muted" style="font-size:12.5px">当前规则下暂无匹配的有效知识文档。</div>`
  return `<div class="vf-kb-list">${matched.map(a=>`<div class="vf-kb-item"><div><div class="row wrap" style="gap:6px">${tag(a.type||'知识','blue')}<button type="button" class="link" data-a="vehPreviewSrc" data-v="${a.id}" style="font-weight:600;text-align:left">${esc(a.title)}</button></div><small class="muted">KB-${a.id} · v${esc(a.v||'1.0')}</small></div>${btn('doc','打开','arrow-up-right','outline slim',a.id)}</div>`).join('')}</div>`
 }
 const rows=parseFieldRows(type,veh?.fieldValues?.[field.id])
 if(!rows.length)return `<div class="vf-empty-slot"><span>尚未填写内容</span>${isOwner()?btn('vehOpenFieldDrawer','填写或 ✨ 提取','sparkles','light slim',`${veh.name}|${field._modId||''}|${field.id}|ai`):''}</div>`
 if(type==='metric-kpi')return `<div class="vf-kpi-grid">${rows.map(r=>`<div class="vf-kpi"><div class="vf-kpi-lbl">${esc(r.k||'核心指标')}</div><div class="vf-kpi-val">${esc(r.v||'未公布')}</div>${r.c?`<div class="vf-kpi-cond">${esc(r.c)}</div>`:''}</div>`).join('')}</div>`
 if(type==='kv-spec')return `<div class="vf-kv">${rows.map(r=>`<div class="vf-kv-row"><span class="vf-kv-k">${esc(r.k||'参数')}</span><span class="vf-kv-v">${esc(r.v||'未公布')}</span><span class="vf-kv-st">${renderSpecStateBadge(r.st)}</span></div>`).join('')}</div>`
 if(type==='qa-script')return `<div class="vf-qa-list">${rows.map(r=>`<div class="vf-qa"><div class="vf-qa-q"><span><b style="color:#475569">问：</b>${esc(r.q)}</span>${btn('copy','复制话术','copy','link blueText',r.a?`问：${r.q}\n答：${r.a}`:r.q)}</div>${r.a?`<div class="vf-qa-a"><b style="color:#0a7c66">答：</b>${esc(r.a)}</div>`:''}</div>`).join('')}</div>`
 if(type==='checklist-steps')return `<ol class="vf-steps">${rows.map((r,idx)=>`<li><span class="vf-step-num">${idx+1}</span><div>${r.t?`<b>${esc(r.t)}</b>`:''}<p>${esc(r.d||r.text||'')}</p></div></li>`).join('')}</ol>`
 if(type==='redline-alert')return `<div class="vf-redline">${rows.map(r=>`<p>${ic('triangle-alert')} <span>${esc(r.text||r.d||'')}</span></p>`).join('')}</div>`
 if(type==='badge-tags')return `<div class="vf-tags">${rows.map(r=>`<span class="vf-tag-pill">${esc(r.text||'')}</span>`).join('')}</div>`
 return `<div class="vf-note">${rows.map(r=>`<p>${esc(r.text||'')}</p>`).join('')}</div>`
}

function renderVehFieldCard(veh,modId,field,canEdit,editMode){
 const tInfo=VEH_FIELD_TYPE_MAP[field.type]||VEH_FIELD_TYPE_MAP['kv-spec']
 const srcHtml=renderFieldSourceBadge(veh,field.id,veh.name,modId)
 return `<div class="vf-card ${editMode?'vf-card-editing':''}">
  <div class="vf-card-head">
   <div class="row wrap" style="gap:6px;align-items:center">
    <b style="font-size:13.5px;color:#0f172a">${esc(field.label)}</b>
    ${editMode?`<span class="tag ${tInfo.badge}" style="font-size:10.5px">${esc(tInfo.label)}</span>`:''}
    ${field.locked?`<span class="vf-lock-chip">${ic('lock')} 防覆盖锁定</span>`:''}
    ${field.scope==='vehicle'?'<span class="tag purple" style="font-size:10.5px">本车专属</span>':''}
   </div>
   <div class="row wrap" style="gap:6px;align-items:center">
    ${srcHtml}
    ${canEdit&&editMode?btn('vehOpenFieldDrawer','编辑 / ✨抓取','pencil-line','outline slim',`${veh.name}|${modId}|${field.id}`):''}
   </div>
  </div>
  <div class="vf-card-body">${renderVehFieldBody(veh,{...field,_modId:modId})}</div>
 </div>`
}

function renderExtraFieldsBlock(veh,mod,canEdit,editMode){
 const fields=mod.fields||[]
 return fields.length?`<div class="vf-grid spacing">${fields.map(f=>renderVehFieldCard(veh,mod.id,f,canEdit,editMode)).join('')}</div>`:''
}

// ============================================================
// 知识库提取 + 右侧抽屉逐行表单（与 v2 一致，零分隔符语法）
// ============================================================
function pickTopKbDocsForRule(carName,docType,keyword,limit=2){
 const docs=live().filter(a=>docMatchesCar(a,carName))
 if(!docs.length)return []
 const kws=(keyword||'').trim().toLowerCase().split(/\s+/).filter(Boolean)
 return docs.map(a=>{
  let score=0
  if((a.cars||[]).includes(carName)||a.m===carName)score+=6
  if(docType&&docType!=='全部'&&a.type===docType)score+=5
  const hay=(a.title+' '+(a.tags||'')+' '+(a.answer||'')+' '+(a.redline||'')+' '+(a.steps||[]).join(' ')).toLowerCase()
  kws.forEach(w=>{if(hay.includes(w))score+=3})
  return {doc:a,score}
 }).sort((a,b)=>b.score-a.score).slice(0,limit).map(x=>x.doc)
}

function extractRowsFromDoc(d,type){
 if(!d)return []
 if(type==='redline-alert')return (d.redline||d.answer||'').trim().split(/[。；;\n]+/).map(s=>s.trim()).filter(Boolean).slice(0,3).map(t=>({text:t}))
 if(type==='checklist-steps'){
  if((d.steps||[]).length)return d.steps.map(s=>{const p=s.split(/[|｜]/).map(x=>x.trim());return p.length>1?{t:p[0],d:p.slice(1).join('｜')}:{t:'',d:s}})
  return (d.answer||'').split(/[。；;]+/).map(s=>s.trim()).filter(Boolean).slice(0,4).map((s,i)=>({t:`步骤 ${i+1}`,d:s}))
 }
 if(type==='qa-script')return [{q:d.title||'客户高频咨询',a:(d.say||d.answer||'').trim()}]
 if(type==='metric-kpi'){
  const ms=String(d.answer||'').match(/(\d+(?:\.\d+)?\s*(?:km|kW|V|分钟|小时|%|年|万公里|L|s|秒))/ig)
  if(ms&&ms.length)return ms.slice(0,3).map((num,i)=>({k:i===0?'核心数值':i===1?'关键参数':'补充指标',v:num,c:`源自 KB-${d.id}`}))
  return [{k:'核心口径',v:(d.answer||d.title).slice(0,22),c:`详见 KB-${d.id}`}]
 }
 const out=[]
 if(d.answer)out.push({k:'标准口径',v:d.answer.slice(0,88),st:'交付即用'})
 if(d.say)out.push({k:'推荐话术',v:d.say.slice(0,78),st:'标配'})
 if(d.redline)out.push({k:'合规边界',v:d.redline.slice(0,78),st:'标配'})
 return out.length?out:[{k:d.type||'口径',v:d.title,st:''}]
}

function findFieldInVehicle(veh,modId,fieldId){
 const schema=ensureVehicleSchema()
 const tMod=schema.modules.find(m=>m.id===modId)
 if(tMod){
  const f1=(tMod.fields||[]).find(f=>f.id===fieldId)
  if(f1)return {mod:tMod,field:f1,holder:'template'}
  const f2=((veh?.customFields||{})[modId]||[]).find(f=>f.id===fieldId)
  if(f2)return {mod:tMod,field:f2,holder:'vehicle-extra'}
 }
 const cMod=(veh?.customModules||[]).find(m=>m.id===modId)
 if(cMod){
  const f3=(cMod.fields||[]).find(f=>f.id===fieldId)
  if(f3)return {mod:cMod,field:f3,holder:'vehicle-mod'}
 }
 return null
}

function openVehFieldDrawer(carName,modId,fieldId='',autoAi=false){
 if(!isOwner())return toast('仅总部运营或内容维护角色可编辑字段')
 const veh=vehRecordByName(carName)
 if(!veh)return
 const found=fieldId?findFieldInVehicle(veh,modId,fieldId):null
 const f=found?.field||{id:'',label:'',type:'kv-spec',scope:modId.startsWith('cmod-')?'vehicle':'template',locked:false,kbRule:{docType:'全部',keyword:''}}
 const rows=f.id?parseFieldRows(f.type,veh.fieldValues?.[f.id]):[emptyRowForType(f.type)]
 view.vehDrawer={
  mode:'field',carName,modId,fieldId:f.id,
  draft:{
   label:f.label||'',type:VEH_FIELD_TYPES.some(t=>t.id===f.type)?f.type:'kv-spec',
   scope:modId.startsWith('cmod-')?'vehicle':(f.scope==='vehicle'?'vehicle':'template'),
   locked:!!f.locked,kbDocType:f.kbRule?.docType||'全部',kbKeyword:f.kbRule?.keyword||'',
   rows:rows.length?rows:[emptyRowForType(f.type)],pendingSource:veh.fieldSources?.[f.id]||null
  },aiSuggestions:null
 }
 if(autoAi)fetchVehDrawerAi(false)
 render()
}

function openVehSourceDrawer(docId){
 const d=typeof doc==='function'?doc(Number(docId)):null
 if(!d)return toast('未找到该知识文档')
 view.vehDrawer={mode:'source',docId:d.id}
 render()
}

function openVehAddModDrawer(carName,scope='template',tab='spec'){
 if(!isOwner())return toast('仅总部运营或内容维护角色可新增模块')
 view.vehDrawer={mode:'addMod',carName,scope,tab}
 render()
}

function closeVehDrawer(){delete view.vehDrawer;render()}

function syncVehDrawerDraftFromDom(){
 const dr=view.vehDrawer
 if(!dr||dr.mode!=='field')return
 const form=document.querySelector('#vehDrawerForm')
 if(!form)return
 const fd=new FormData(form)
 dr.draft.label=String(fd.get('label')||'').trim()
 dr.draft.scope=String(fd.get('scope')||dr.draft.scope)
 dr.draft.locked=fd.get('locked')==='1'
 dr.draft.kbDocType=String(fd.get('kbDocType')||'全部')
 dr.draft.kbKeyword=String(fd.get('kbKeyword')||'').trim()
 const t=dr.draft.type,count=Number(fd.get('rowCount')||0),rows=[]
 for(let i=0;i<count;i++){
  if(t==='metric-kpi'){const k=String(fd.get(`r_${i}_k`)||'').trim(),v=String(fd.get(`r_${i}_v`)||'').trim(),c=String(fd.get(`r_${i}_c`)||'').trim();if(k||v||c)rows.push({k,v,c})}
  else if(t==='kv-spec'){const k=String(fd.get(`r_${i}_k`)||'').trim(),v=String(fd.get(`r_${i}_v`)||'').trim(),st=String(fd.get(`r_${i}_st`)||'').trim();if(k||v)rows.push({k,v,st})}
  else if(t==='qa-script'){const q=String(fd.get(`r_${i}_q`)||'').trim(),a=String(fd.get(`r_${i}_a`)||'').trim();if(q||a)rows.push({q,a})}
  else if(t==='checklist-steps'){const ti=String(fd.get(`r_${i}_t`)||'').trim(),d=String(fd.get(`r_${i}_d`)||'').trim();if(ti||d)rows.push({t:ti,d})}
  else{const tx=String(fd.get(`r_${i}_text`)||'').trim();if(tx)rows.push({text:tx})}
 }
 dr.draft.rows=rows.length?rows:[emptyRowForType(t)]
}

function vehDrawerChangeType(newType){
 syncVehDrawerDraftFromDom()
 const dr=view.vehDrawer
 if(!dr||dr.mode!=='field'||dr.draft.type===newType)return
 const oldPlain=rowsToPlainPreview(dr.draft.type,dr.draft.rows)
 dr.draft.type=newType
 if(newType==='redline-alert')dr.draft.locked=true
 dr.draft.rows=oldPlain?parseFieldRows(newType,oldPlain):[emptyRowForType(newType)]
 if(!dr.draft.rows.length)dr.draft.rows=[emptyRowForType(newType)]
 dr.aiSuggestions=null
 render()
}

function vehDrawerAddRow(){syncVehDrawerDraftFromDom();const dr=view.vehDrawer;if(!dr||dr.mode!=='field')return;dr.draft.rows.push(emptyRowForType(dr.draft.type));render()}
function vehDrawerDelRow(idx){syncVehDrawerDraftFromDom();const dr=view.vehDrawer;if(!dr||dr.mode!=='field')return;dr.draft.rows.splice(Number(idx),1);if(!dr.draft.rows.length)dr.draft.rows=[emptyRowForType(dr.draft.type)];render()}

function fetchVehDrawerAi(shouldRender=true){
 syncVehDrawerDraftFromDom()
 const dr=view.vehDrawer
 if(!dr||dr.mode!=='field')return
 const kw=dr.draft.kbKeyword||dr.draft.label||''
 const docs=pickTopKbDocsForRule(dr.carName,dr.draft.kbDocType,kw,2)
 dr.aiSuggestions=docs.map(d=>({docId:d.id,docTitle:d.title,docV:d.v||'1.0',docType:d.type||'知识',rows:extractRowsFromDoc(d,dr.draft.type)}))
 if(shouldRender)render()
}

function adoptVehDrawerAi(idx){
 const dr=view.vehDrawer
 if(!dr||dr.mode!=='field'||!dr.aiSuggestions?.[idx])return
 const s=dr.aiSuggestions[idx]
 dr.draft.rows=structuredClone(s.rows)
 dr.draft.pendingSource={docId:s.docId,docTitle:s.docTitle,docV:s.docV,syncedAt:today()}
 dr.aiSuggestions=null
 render()
 toast(`已将 KB-${s.docId} 的提取结果填入下方格子，可微调后保存`)
}

function saveVehFieldDrawer(){
 syncVehDrawerDraftFromDom()
 const dr=view.vehDrawer
 if(!dr||dr.mode!=='field')return
 const {carName,modId,fieldId,draft}=dr
 if(!draft.label)return toast('请填写字段名称')
 const veh=vehRecordByName(carName),schema=ensureVehicleSchema()
 if(!veh)return
 const isCarMod=modId.startsWith('cmod-')
 const scope=isCarMod?'vehicle':(draft.scope==='vehicle'?'vehicle':'template')
 const fid=fieldId||('vf-'+Date.now().toString(36))
 const fieldObj={id:fid,label:draft.label,type:draft.type,scope,locked:!!draft.locked,kbRule:{docType:draft.kbDocType||'全部',keyword:draft.kbKeyword||''}}
 if(fieldId){
  schema.modules.forEach(m=>{if(m.fields)m.fields=m.fields.filter(x=>x.id!==fieldId)})
  if(veh.customFields)Object.keys(veh.customFields).forEach(k=>{veh.customFields[k]=veh.customFields[k].filter(x=>x.id!==fieldId)})
  if(veh.customModules)veh.customModules.forEach(m=>{if(m.fields)m.fields=m.fields.filter(x=>x.id!==fieldId)})
 }
 if(isCarMod){const cm=(veh.customModules||[]).find(m=>m.id===modId);if(cm){cm.fields||=[];cm.fields.push(fieldObj)}}
 else if(scope==='vehicle'){veh.customFields||={};veh.customFields[modId]||=[];veh.customFields[modId].push(fieldObj)}
 else{const tm=schema.modules.find(m=>m.id===modId);if(tm){tm.fields||=[];tm.fields.push(fieldObj)}}
 veh.fieldValues||={};veh.fieldValues[fid]=(draft.rows||[]).filter(r=>Object.values(r).some(v=>String(v||'').trim()))
 veh.fieldSources||={};if(draft.pendingSource)veh.fieldSources[fid]=draft.pendingSource
 save();delete view.vehDrawer;render();toast(`已保存字段「${draft.label}」`)
}

function deleteVehField(carName,modId,fieldId){
 const veh=vehRecordByName(carName),schema=ensureVehicleSchema()
 if(!veh)return
 schema.modules.forEach(m=>{if(m.fields)m.fields=m.fields.filter(x=>x.id!==fieldId)})
 if(veh.customFields)Object.keys(veh.customFields).forEach(k=>{veh.customFields[k]=veh.customFields[k].filter(x=>x.id!==fieldId)})
 if(veh.customModules)veh.customModules.forEach(m=>{if(m.fields)m.fields=m.fields.filter(x=>x.id!==fieldId)})
 if(veh.fieldValues)delete veh.fieldValues[fieldId]
 if(veh.fieldSources)delete veh.fieldSources[fieldId]
 save();delete view.vehDrawer;render();toast('已删除字段')
}

function toggleVehMod(carName,modId,scope){
 const veh=vehRecordByName(carName),schema=ensureVehicleSchema()
 const list=scope==='vehicle'?(veh?.customModules||[]):schema.modules
 const m=list.find(x=>x.id===modId);if(!m)return
 m.enabled=(m.enabled===false);save();render();toast(`模块「${m.title}」已${m.enabled?'显示':'隐藏'}`)
}

function moveVehMod(carName,modId,dir,scope){
 const veh=vehRecordByName(carName),schema=ensureVehicleSchema()
 const list=scope==='vehicle'?(veh?.customModules||[]):schema.modules
 const idx=list.findIndex(x=>x.id===modId),next=idx+Number(dir)
 if(idx<0||next<0||next>=list.length)return
 const [item]=list.splice(idx,1);list.splice(next,0,item);save();render()
}

function addVehCustomMod(f){
 const carName=f.carName,title=(f.title||'').trim(),scope=f.scope==='vehicle'?'vehicle':'template',tab=f.tab||'spec'
 if(!title)return toast('请填写模块名称')
 const veh=vehRecordByName(carName),schema=ensureVehicleSchema();if(!veh)return
 const mod={id:(scope==='vehicle'?'cmod-':'tmod-')+Date.now().toString(36),tab,title,builtin:false,enabled:true,fields:[]}
 if(scope==='vehicle'){veh.customModules||=[];veh.customModules.push(mod)}else schema.modules.push(mod)
 view.vehTab=tab;save();delete view.vehDrawer;render();toast(`已新增模块「${title}」`)
}

function deleteVehCustomMod(carName,modId,scope){
 const veh=vehRecordByName(carName),schema=ensureVehicleSchema()
 if(scope==='vehicle'){if(veh?.customModules)veh.customModules=veh.customModules.filter(m=>m.id!==modId)}
 else schema.modules=schema.modules.filter(m=>m.id!==modId||m.builtin)
 save();render();toast('已删除自定义模块')
}

function openVehSmartSyncModal(carName){
 if(!isOwner())return toast('仅总部运营或内容维护角色可执行同步')
 const veh=vehRecordByName(carName);if(!veh)return
 const mods=getAllModulesForVehicle(veh).filter(m=>m.enabled!==false),items=[]
 mods.forEach(m=>{
  ;(m.fields||[]).forEach(f=>{
   if(f.locked||f.type==='kb-ref-list')return
   const curRows=parseFieldRows(f.type,veh.fieldValues?.[f.id])
   const src=veh.fieldSources?.[f.id],srcDoc=src?.docId&&typeof doc==='function'?doc(src.docId):null
   const isOutdated=!!(src&&(!srcDoc||!valid(srcDoc)||(srcDoc.v&&src.docV&&srcDoc.v!==src.docV)))
   if(curRows.length&&!isOutdated)return
   const best=pickTopKbDocsForRule(carName,f.kbRule?.docType||'全部',f.kbRule?.keyword||f.label,1)[0]
   if(!best)return
   const candRows=extractRowsFromDoc(best,f.type)
   items.push({fid:f.id,modTitle:m.title,label:f.label,type:f.type,reason:isOutdated?'源文档已升级':'当前为空项',curPreview:rowsToPlainPreview(f.type,curRows),candRows,candPreview:rowsToPlainPreview(f.type,candRows),doc:best})
  })
 })
 if(!items.length)return toast('本车所有未锁定字段均已完备且与最新知识库一致；单字段重抓请进「编辑档案布局」点字段旁 ✨')
 view._smartSyncItems=items
 openModal(`补齐空项与过期同步 · ${carName}（${items.length} 项）`,
  `<form data-f="applyVehSmartSync"><input type="hidden" name="carName" value="${esc(carName)}">
   <div class="summary" style="margin-bottom:12px">已自动跳过人工已填且未过期的字段及 <b>🔒 防覆盖锁定</b> 字段：</div>
   <div class="vf-diff-list">${items.map((it,idx)=>`<div class="vf-diff-row">
    <div class="between wrap" style="gap:6px;margin-bottom:6px"><label class="row" style="gap:8px;cursor:pointer;margin:0"><input type="checkbox" name="pick_${idx}" value="1" checked><b>${esc(it.modTitle)} · ${esc(it.label)}</b>${tag(it.reason,it.reason.includes('升级')?'orange':'blue')}</label><span class="vf-src-chip">${ic('link-2')} KB-${it.doc.id} v${esc(it.doc.v||'1.0')}</span></div>
    <div class="vf-diff-cols"><div class="vf-diff-box old"><small class="muted">当前状态</small><div>${esc(it.curPreview||'（空）')}</div></div><div class="vf-diff-box new"><small style="color:#0a7c66;font-weight:600">知识库提取建议</small><div>${esc(it.candPreview)}</div></div></div>
   </div>`).join('')}</div>
   <div class="between spacing"><small class="muted">已锁定字段不会被覆盖</small><div class="row" style="gap:8px"><button type="button" class="outline" data-a="close">取消</button><button class="primary" type="submit">${ic('check')} 采纳并写入溯源</button></div></div>
  </form>`
 )
}

function applyVehSmartSync(f){
 const veh=vehRecordByName(f.carName),items=view._smartSyncItems||[];if(!veh||!items.length)return
 let n=0;veh.fieldValues||={};veh.fieldSources||={}
 items.forEach((it,idx)=>{if(!f['pick_'+idx])return;veh.fieldValues[it.fid]=it.candRows;veh.fieldSources[it.fid]={docId:it.doc.id,docTitle:it.doc.title,docV:it.doc.v||'1.0',syncedAt:today()};n++})
 delete view._smartSyncItems;if(!n)return toast('请至少勾选 1 项')
 save();closeModal();render();toast(`已同步 ${n} 项并写入溯源`)
}

function renderVehDrawerHtml(){
 const dr=view.vehDrawer;if(!dr)return ''
 if(dr.mode==='source'){
  const d=typeof doc==='function'?doc(dr.docId):null;if(!d)return ''
  return `<div class="veh-drawer-backdrop" data-a="vehCloseDrawer"></div><aside class="veh-drawer">
   <div class="veh-drawer-head"><div><div class="row" style="gap:6px">${tag('KB-'+d.id,'blue')}${tag('v'+(d.v||'1.0'),'teal')}${tag(d.type||'知识','gray')}</div><h3 style="margin:6px 0 0;font-size:15.5px">${esc(d.title)}</h3></div>${btn('vehCloseDrawer','','x','outline slim')}</div>
   <div class="veh-drawer-body">
    <div class="subcard" style="margin-bottom:10px"><b style="font-size:12.5px;color:#475569">标准口径</b><p style="margin:6px 0 0;font-size:13.5px;line-height:1.6">${esc(d.answer||'暂无')}</p></div>
    ${d.say?`<div class="subcard okcard" style="margin-bottom:10px"><b style="font-size:12.5px">推荐口播话术</b><p style="margin:6px 0 0;font-size:13px;line-height:1.6">${esc(d.say)}</p></div>`:''}
    ${d.redline?`<div class="vf-redline" style="margin-bottom:10px"><p>${ic('triangle-alert')} <span><b>合规红线：</b>${esc(d.redline)}</span></p></div>`:''}
    ${(d.steps||[]).length?`<div class="subcard"><b style="font-size:12.5px">操作步骤</b><ol class="vf-steps" style="margin-top:8px">${d.steps.map((s,i)=>`<li><span class="vf-step-num">${i+1}</span><div><p>${esc(s)}</p></div></li>`).join('')}</ol></div>`:''}
   </div>
   <div class="veh-drawer-foot"><small class="muted">${esc((d.cars||[d.m]).join(' / '))} · ${esc(d.area||'全国')}</small>${btn('doc','打开完整文档','arrow-up-right','primary slim',d.id)}</div>
  </aside>`
 }
 if(dr.mode==='addMod'){
  const isVeh=dr.scope==='vehicle'
  return `<div class="veh-drawer-backdrop" data-a="vehCloseDrawer"></div><aside class="veh-drawer">
   <div class="veh-drawer-head"><div><h3 style="margin:0;font-size:16px">${isVeh?`新增「${esc(dr.carName)}」专属模块`:'新增全车系通用模块'}</h3><small class="muted">${isVeh?'仅当前车型展示，不影响其他车型':'所有车型档案同步新增此模块结构'}</small></div>${btn('vehCloseDrawer','','x','outline slim')}</div>
   <form data-f="addVehCustomMod" class="veh-drawer-body">
    <input type="hidden" name="carName" value="${esc(dr.carName)}"><input type="hidden" name="scope" value="${esc(dr.scope)}">
    <div class="field"><label>模块名称</label><input name="title" required placeholder="${isVeh?'例：赛道模式与热管理 / 家庭露营外放电':'例：金融与保险核心口径 / 竞品对比速查'}"></div>
    <div class="field"><label>归属 Tab 分组</label><select name="tab">${VEH_TABS.filter(t=>t.id!=='kb').map(t=>`<option value="${t.id}" ${dr.tab===t.id?'selected':''}>${esc(t.label)}</option>`).join('')}</select></div>
    <div class="row spacing" style="justify-content:flex-end;gap:8px">${btn('vehCloseDrawer','取消','x','outline slim')}<button type="submit" class="primary slim">${ic('plus')} 创建模块</button></div>
   </form>
  </aside>`
 }
 const {carName,modId,fieldId,draft,aiSuggestions}=dr,t=draft.type,isCarMod=modId.startsWith('cmod-')
 const docTypes=['全部','产品口径','政策规范','高频 QA','话术模板','操作 SOP','合规红线','服务排查']
 const rowEditors=(draft.rows||[]).map((r,i)=>{
  if(t==='metric-kpi')return `<div class="vf-row-edit"><div class="between" style="margin-bottom:6px"><small class="muted" style="font-weight:600">指标 #${i+1}</small>${btn('vehDrawerDelRow','删','trash-2','link',i)}</div><div class="vf-row-2"><input name="r_${i}_k" value="${esc(r.k||'')}" placeholder="指标名"><input name="r_${i}_v" value="${esc(r.v||'')}" placeholder="数值与单位"></div><input name="r_${i}_c" value="${esc(r.c||'')}" placeholder="前提条件" style="margin-top:6px"></div>`
  if(t==='kv-spec')return `<div class="vf-row-edit"><div class="between" style="margin-bottom:6px"><small class="muted" style="font-weight:600">参数 #${i+1}</small>${btn('vehDrawerDelRow','删','trash-2','link',i)}</div><div class="vf-row-2"><input name="r_${i}_k" value="${esc(r.k||'')}" placeholder="参数名"><select name="r_${i}_st">${VEH_SPEC_STATES.map(s=>`<option value="${esc(s)}" ${(r.st||'')===s?'selected':''}>${s||'状态（可选）'}</option>`).join('')}</select></div><input name="r_${i}_v" value="${esc(r.v||'')}" placeholder="参数说明或数值" style="margin-top:6px"></div>`
  if(t==='qa-script')return `<div class="vf-row-edit"><div class="between" style="margin-bottom:6px"><small class="muted" style="font-weight:600">话术攻防 #${i+1}</small>${btn('vehDrawerDelRow','删','trash-2','link',i)}</div><input name="r_${i}_q" value="${esc(r.q||'')}" placeholder="客户常问 / 异议原话"><textarea name="r_${i}_a" rows="2" placeholder="可直接念给客户的推荐话术" style="margin-top:6px">${esc(r.a||'')}</textarea></div>`
  if(t==='checklist-steps')return `<div class="vf-row-edit"><div class="between" style="margin-bottom:6px"><small class="muted" style="font-weight:600">步骤 ${i+1}</small>${btn('vehDrawerDelRow','删','trash-2','link',i)}</div><input name="r_${i}_t" value="${esc(r.t||'')}" placeholder="步骤短标题"><input name="r_${i}_d" value="${esc(r.d||'')}" placeholder="具体操作说明" style="margin-top:6px"></div>`
  return `<div class="vf-row-edit"><div class="between" style="margin-bottom:6px"><small class="muted" style="font-weight:600">红线条目 #${i+1}</small>${btn('vehDrawerDelRow','删','trash-2','link',i)}</div><textarea name="r_${i}_text" rows="2" placeholder="输入合规红线要求">${esc(r.text||'')}</textarea></div>`
 }).join('')
 const aiBox=`<div class="vf-ai-box"><div class="between wrap" style="gap:6px;margin-bottom:8px"><b style="font-size:12.5px;color:#1d4ed8">${ic('sparkles')} 行内从知识库提取建议</b>${btn('vehDrawerAiFetch','提取候选','sparkles','primary slim','')}</div><div class="vf-row-2" style="margin-bottom:${aiSuggestions?'10px':'0'}"><select name="kbDocType">${docTypes.map(d=>`<option value="${esc(d)}" ${draft.kbDocType===d?'selected':''}>优先：${esc(d)}</option>`).join('')}</select><input name="kbKeyword" value="${esc(draft.kbKeyword||'')}" placeholder="关键词（留空按字段名匹配）"></div>${aiSuggestions?(aiSuggestions.length?aiSuggestions.map((s,idx)=>`<div class="vf-ai-cand"><div class="between wrap" style="gap:6px;margin-bottom:4px"><span class="vf-src-chip">${ic('link-2')} KB-${s.docId} v${esc(s.docV)} · ${esc(s.docTitle.slice(0,18))}</span>${btn('vehDrawerAdoptAi','采纳填入格子','check','light slim',idx)}</div><div class="muted" style="font-size:12px;line-height:1.45">${esc(rowsToPlainPreview(t,s.rows).slice(0,120))}</div></div>`).join(''):`<small class="muted">暂无匹配文档，可调整关键词重试。</small>`):''}</div>`
 return `<div class="veh-drawer-backdrop" data-a="vehCloseDrawer"></div><aside class="veh-drawer">
  <div class="veh-drawer-head"><div><h3 style="margin:0;font-size:16px">${fieldId?'编辑字段与展示组件':'新增展示字段'}</h3><small class="muted">逐行录入，无需任何分隔符语法</small></div>${btn('vehCloseDrawer','','x','outline slim')}</div>
  <form id="vehDrawerForm" data-f="saveVehFieldDrawer" class="veh-drawer-body">
   <input type="hidden" name="rowCount" value="${(draft.rows||[]).length}">
   <div class="field"><label>字段名称</label><input name="label" required value="${esc(draft.label)}" placeholder="例：补能核心指标 / 赛道前必查步骤"></div>
   <div class="field"><label>展示组件格式</label><div class="vf-type-pills">${VEH_FIELD_TYPES.map(tp=>`<button type="button" class="vf-type-pill ${t===tp.id?'active':''}" data-a="vehDrawerType" data-v="${tp.id}"><b>${esc(tp.label)}</b><small>${esc(tp.desc)}</small></button>`).join('')}</div></div>
   ${aiBox}
   <div class="field" style="margin-top:10px"><div class="between" style="margin-bottom:6px"><label style="margin:0">字段内容（逐行录入）</label>${btn('vehDrawerAddRow','+ 添加一行','plus','light slim','')}</div><div class="vf-rows-wrap">${rowEditors}</div></div>
   <div class="subcard" style="background:#f8fafc;margin-top:10px"><div class="vf-row-2"><div class="field" style="margin:0"><label>生效范围</label><select name="scope" ${isCarMod?'disabled':''}><option value="template" ${draft.scope!=='vehicle'?'selected':''}>全车系通用模板</option><option value="vehicle" ${draft.scope==='vehicle'||isCarMod?'selected':''}>仅「${esc(carName)}」专属</option></select></div><label class="row" style="gap:6px;align-items:center;margin:20px 0 0;cursor:pointer;font-size:12.5px"><input type="checkbox" name="locked" value="1" ${draft.locked?'checked':''} style="width:auto"><span><b>🔒 防覆盖锁</b></span></label></div></div>
  </form>
  <div class="veh-drawer-foot"><div>${fieldId?btn('vehDelField','删除字段','trash-2','outline slim',`${carName}|${modId}|${fieldId}`):''}</div><div class="row" style="gap:8px">${btn('vehCloseDrawer','取消','','outline slim')}<button type="submit" form="vehDrawerForm" class="primary slim">${ic('check')} 保存并刷新</button></div></div>
 </aside>`
}

// ============================================================
// 一车一档详情页（生产级定版双栏骨架：左72%主区 + 右28%常驻速查栏）
// ============================================================
function renderVehicleDetail(m){
 ensureVehicles();ensureVehicleSchema()
 const veh=vehRecordByName(m)
 const prof=VEHICLE_PROFILES[m]||VEHICLE_PROFILES[models[0]]
 const vs=variants.filter(v=>v[0]===m)
 const v0=vs[0]||[m,'标准版',prof.bodyType||'纯电轿车',prof.batch||'','未公布','',prof.docId||0]
 const erev=isErevVeh(veh)
 const isLegacy=prof.status==='历史保有',isDraft=prof.status==='预热草稿'
 const allModelDocs=live().filter(a=>docMatchesCar(a,m))
 const docTypeFilter=view.modelDocType||'全部'
 const docTypes=['全部',...new Set(allModelDocs.map(a=>a.type).filter(Boolean))]
 const shownDocs=docTypeFilter==='全部'?allModelDocs:allModelDocs.filter(a=>a.type===docTypeFilter)
 const kps=vehicleKpsFor(m)
 const openTickets=(db.tickets||[]).filter(t=>t.state!=='已解决'&&doc(t.doc)&&docMatchesCar(doc(t.doc),m))
 const canEditVeh=isOwner(),editMode=canEditVeh&&!!view.vehEditMode
 const activeTab=VEH_TABS.some(t=>t.id===view.vehTab)?view.vehTab:'spec'
 const diffOnly=view.vehDiffOnly!==false
 const editSecBtn=(secKey,label='编辑内容')=>canEditVeh?btn('editVehSec',label,'pencil-line','outline slim',m+'|'+secKey):''

 const allMods=getAllModulesForVehicle(veh)
 const tabMods=allMods.filter(mod=>mod.tab===activeTab)
 const visibleTabMods=tabMods.filter(mod=>mod.enabled!==false)
 const hiddenTabMods=tabMods.filter(mod=>mod.enabled===false)

 // 动力自适应 4 指标速览卡（增程强制双续航分列！）
 const bestCltc=vs.map(x=>({v:parseInt(String(x[4]||'').replace(/[^\d]/g,''),10)||0,txt:x[4],cond:x[5],trim:x[1]})).sort((a,b)=>b.v-a.v)[0]
 const firstTrimObj=(veh?.trims||[])[0]||{}
 const heroKpis=erev?`<div class="veh-hero-kpis">
  <div class="vf-kpi"><div class="vf-kpi-lbl">CLTC 纯电续航（单列）</div><div class="vf-kpi-val" style="color:#0a7c66">${esc(firstTrimObj.cltc||'320–360 km')}</div><div class="vf-kpi-cond">${esc(firstTrimObj.cond||'20寸轮毂')} · 城市通勤纯电</div></div>
  <div class="vf-kpi"><div class="vf-kpi-lbl">CLTC 综合续航（满油满电）</div><div class="vf-kpi-val" style="color:#f35d13">${esc(firstTrimObj.combCltc||'1,420–1,480 km')}</div><div class="vf-kpi-cond">WLTC 亏电油耗 ${esc(firstTrimObj.fuelCons||'5.9 L/100km')}</div></div>
  <div class="vf-kpi"><div class="vf-kpi-lbl">补能与燃油标号</div><div class="vf-kpi-val">5C 快充 + 95#</div><div class="vf-kpi-cond">65L 油箱 · 3 种能源模式</div></div>
  <div class="vf-kpi"><div class="vf-kpi-lbl">知识库与 KP 覆盖</div><div class="vf-kpi-val">${allModelDocs.length} 篇 / ${kps.length} KP</div><div class="vf-kpi-cond">${openTickets.length?`待处理纠错 ${openTickets.length} 条`:'口径状态健康 ✓'}</div></div>
 </div>`:`<div class="veh-hero-kpis">
  <div class="vf-kpi"><div class="vf-kpi-lbl">最高 CLTC 纯电续航</div><div class="vf-kpi-val" style="color:#f35d13">${esc(bestCltc?.txt||'未公布')}</div><div class="vf-kpi-cond">${bestCltc?.trim?esc(bestCltc.trim+' · '+(bestCltc.cond||'以配置表为准')):'以官方配置表为准'}</div></div>
  <div class="vf-kpi"><div class="vf-kpi-lbl">在售配置 / 版型</div><div class="vf-kpi-val">${vs.length} 个版型</div><div class="vf-kpi-cond">${esc(vs.map(x=>x[1]).slice(0,3).join(' / ')||'未公布')}</div></div>
  <div class="vf-kpi"><div class="vf-kpi-lbl">高压与补能架构</div><div class="vf-kpi-val">${/Ultra|Max/i.test(vs.map(x=>x[1]).join(' '))?'800V 超充':'高压超充'}</div><div class="vf-kpi-cond">支持 7kW/11kW 官方家充桩</div></div>
  <div class="vf-kpi"><div class="vf-kpi-lbl">知识库与 KP 覆盖</div><div class="vf-kpi-val">${allModelDocs.length} 篇 / ${kps.length} KP</div><div class="vf-kpi-cond">${openTickets.length?`待处理纠错 ${openTickets.length} 条`:'口径状态健康 ✓'}</div></div>
 </div>`

 const statusAction=canEditVeh?(isDraft?btn('setVehStatus','🚀 正式上市','megaphone','primary slim',m+'|在售主力'):isLegacy?btn('setVehStatus','恢复在售','rotate-ccw','outline slim',m+'|在售主力'):btn('setVehStatus','转历史保有','archive','outline slim',m+'|历史保有')):''

 // 极简顶部 Hero（首屏高度可控，红线已移至右侧常驻栏！）
 const hero=`<div class="panel" style="padding:14px 18px;margin-bottom:12px">
  <div class="between wrap" style="gap:10px">
   <div class="row wrap" style="gap:7px;align-items:center">
    ${btn('openModel','返回车型库','arrow-left','outline slim','')}
    <h2 style="margin:0;font-size:20px">${esc(m)}</h2>
    ${tag(erev?'增程 EREV':'纯电 BEV',erev?'purple':'blue')}
    ${tag(prof.status,isDraft?'purple':isLegacy?'orange':'teal')}
    <small class="muted">${esc(prof.gen)} · ${esc(v0[3])} 批次</small>
   </div>
   <div class="row wrap" style="gap:6px">
    ${statusAction}
    ${canEditVeh?btn('vehToggleEditMode',editMode?'完成布局编辑':'编辑档案布局',editMode?'check':'layout-grid',editMode?'primary slim':'outline slim',''):''}
    ${canEditVeh?btn('vehSmartSync','补齐空项/同步过期','sparkles','light slim',m):''}
    ${btn('compareV','全景对比','git-compare-arrows','outline slim',Math.max(0,variants.indexOf(v0)))}
   </div>
  </div>
  <p class="muted" style="margin:6px 0 8px;font-size:13px">${esc(prof.tagline)} · <b>适用：</b>${esc(prof.targetUsers)}</p>
  ${heroKpis}
  ${isDraft?`<div class="subcard" style="margin:0;padding:8px 12px;background:#f5f3ff;border-color:#ddd6fe;color:#5b21b6;font-size:12.5px"><b>🔒 预热筹备草稿（仅总部/维护角色可见）：</b>就绪后点右上角「正式上市」即一键对全员开放。</div>`:''}
  ${isLegacy?`<div class="warn" style="margin:0;padding:8px 12px;font-size:12.5px"><b>⚠️ 历史保有车型：</b>供售后维保与老车主追溯使用，接待新客请以在售主力款口径为准，严禁跨代混讲。</div>`:''}
 </div>`

 const editBanner=editMode?`<div class="veh-edit-banner">
  <div class="row wrap" style="gap:8px;align-items:center"><b>${ic('layout-grid')} 画布编辑态</b><small>左侧主区模块支持排序/显隐/+加字段；右侧常驻速查栏与顶部骨架保持固定，确保全车系一致。</small></div>
  <div class="row wrap" style="gap:6px">
   ${btn('vehOpenAddMod','+ 新增全车系模块','plus','outline slim',`${m}|template|${activeTab}`)}
   ${btn('vehOpenAddMod','+ 新增本车专属模块','sparkles','light slim',`${m}|vehicle|${activeTab}`)}
   ${editSecBtn('base','编辑车型主档')}
   ${btn('vehToggleEditMode','完成预览','check','primary slim','')}
  </div>
 </div>`:''

 const tabBar=`<div class="veh-tab-bar">${VEH_TABS.map(tb=>{
  const cnt=allMods.filter(x=>x.tab===tb.id&&x.enabled!==false).length
  const extraCnt=tb.id==='kb'?` (${allModelDocs.length})`:(cnt>1?` (${cnt})`:'')
  return `<button type="button" class="veh-tab-btn ${activeTab===tb.id?'active':''}" data-a="vehTab" data-v="${tb.id}">${ic(tb.icon)}<span>${esc(tb.label)}${extraCnt}</span></button>`
 }).join('')}</div>`

 const modHeaderActions=(mod,idxInList,listLen,browseExtra='')=>{
  if(!editMode)return browseExtra
  return row(browseExtra,
   idxInList>0?btn('vehMoveMod','上移','arrow-up','outline slim',`${m}|${mod.id}|-1|${mod.scope}`):'',
   idxInList<listLen-1?btn('vehMoveMod','下移','arrow-down','outline slim',`${m}|${mod.id}|1|${mod.scope}`):'',
   btn('vehToggleMod','隐藏','eye','outline slim',`${m}|${mod.id}|${mod.scope}`),
   btn('vehOpenFieldDrawer','+ 加字段','plus','primary slim',`${m}|${mod.id}|`),
   !mod.builtin?btn('vehDelMod','删模块','trash-2','outline slim',`${m}|${mod.id}|${mod.scope}`):''
  )
 }

 // 左侧主区模块渲染（彻底取消 3 列窄卡，全部采用通栏结构化组件）
 const renderMod=(mod,idxInTab,totalInTab)=>{
  const extraFields=renderExtraFieldsBlock(veh,mod,canEditVeh,editMode)

  // 01. 工业级转置版型参数矩阵（行=25+项分组参数，列=版型，双吸顶 + 折叠分组 + 只看差异）
  if(mod.id==='veh-trims'){
   const groups=buildTransposedSpecGroups(veh,vs)
   const openMap=view.vehSpecOpen||{}
   let totalRows=0,hiddenSame=0
   const groupHtml=groups.map(g=>{
    const rowsHtml=[]
    g.rows.forEach(r=>{
     totalRows++
     const valsText=r.vals.map(c=>`${c.v}|${c.st||''}`)
     const allSame=r.vals.length>1&&new Set(valsText).size===1
     if(diffOnly&&allSame){hiddenSame++;return}
     rowsHtml.push(`<tr class="${!allSame&&r.vals.length>1?'veh-diff-row':''}">
      <th class="vtm-sticky-col">${esc(r.k)}</th>
      ${r.vals.map(c=>`<td class="${c.em?'vtm-em':''}"><span>${esc(c.v)}</span> ${renderSpecStateBadge(c.st)}</td>`).join('')}
     </tr>`)
    })
    if(!rowsHtml.length)return ''
    const isOpen=openMap[g.id]!==undefined?!!openMap[g.id]:(g.defaultOpen||diffOnly)
    return `<tr class="vtm-group-row"><td colspan="${vs.length+1}"><button type="button" class="vtm-group-btn" data-a="vehToggleSpecGrp" data-v="${g.id}|${isOpen?0:1}">${ic(isOpen?'chevron-down':'chevron-right')} <b>${esc(g.title)}</b> <small class="muted">(${rowsHtml.length} 项)</small></button></td></tr>`+(isOpen?rowsHtml.join(''):'')
   }).join('')

   const diffToggle=btn('vehToggleDiffOnly',diffOnly?'只看差异：开启':'只看差异：关闭','list-filter','chip '+(diffOnly?'selected':''),'')
   const sameBanner=diffOnly&&hiddenSame?`<div class="vf-same-strip between wrap" style="gap:8px"><span><b>✓ 已自动折叠 ${hiddenSame} 项全系一致标配</b>（当前共 ${totalRows} 项参数，仅高亮展示版型间的真实差异）</span>${btn('vehToggleDiffOnly','展开全部参数','','link blueText','')}</div>`:''

   return `<div id="${mod.id}" class="veh-sec ${editMode?'veh-sec-edit':''}">`+section(`${mod.title}（${vs.length} 个版型 × ${totalRows} 项参数）`,
    sameBanner+
    `<div class="vtm-wrap"><table class="vtm-table"><thead><tr><th class="vtm-sticky-col vtm-corner">配置参数</th>${vs.map(x=>{
     const idx=variants.indexOf(x)
     return `<th class="vtm-head-col"><div class="between" style="gap:4px"><b>${esc(x[1])}</b>${btn('useVariant',db.focus===idx?'接待中':'设当前','','chip '+(db.focus===idx?'selected':''),idx)}</div><small class="muted">${available(x)?esc(x[4]):'未公布'}</small></th>`
    }).join('')}</tr></thead><tbody>${groupHtml||`<tr><td colspan="${vs.length+1}" class="muted" style="text-align:center;padding:18px">当前各版型参数完全一致，关闭「只看差异」可查看完整配置。</td></tr>`}</tbody></table></div>`+
    extraFields+citeLinks(v0[6]),
    modHeaderActions(mod,idxInTab,totalInTab,row(diffToggle,editMode?editSecBtn('trims','维护版型'):''))
   )+`</div>`
  }

  if(mod.id==='veh-power'){
   const rows=erev?[
    {k:'增程动力架构',v:prof.power.arch,st:'标配'},
    {k:'快充与加油规范',v:prof.power.charging,st:'交付即用'},
    {k:'低温与亏电口径',v:prof.power.winterTip,st:'合规必读'}
   ]:[
    {k:'电池与高压架构',v:prof.power.arch,st:'标配'},
    {k:'超充与家充适配',v:prof.power.charging,st:'交付即用'},
    {k:'冬季/低温口径',v:prof.power.winterTip,st:'合规必读'}
   ]
   return `<div id="${mod.id}" class="veh-sec ${editMode?'veh-sec-edit':''}">`+section(erev?'增程动力、燃油与补能口径':mod.title,
    `<div class="vf-kv">${rows.map(r=>`<div class="vf-kv-row"><span class="vf-kv-k">${esc(r.k)}</span><span class="vf-kv-v">${esc(r.v)}</span><span class="vf-kv-st">${renderSpecStateBadge(r.st)}</span></div>`).join('')}</div>`+extraFields,
    modHeaderActions(mod,idxInTab,totalInTab,editMode?editSecBtn('power'):'')
   )+`</div>`
  }

  if(mod.id==='veh-smart'){
   const rows=[
    {k:'智驾硬件与领航边界',v:prof.smart.adas,st:'交付即用'},
    {k:'澎湃座舱与生态互联',v:prof.smart.cabin,st:'标配'},
    {k:'软件与 OTA 灰度口径',v:prof.smart.ota,st:'后续OTA'}
   ]
   return `<div id="${mod.id}" class="veh-sec ${editMode?'veh-sec-edit':''}">`+section(mod.title,
    `<div class="vf-kv">${rows.map(r=>`<div class="vf-kv-row"><span class="vf-kv-k">${esc(r.k)}</span><span class="vf-kv-v">${esc(r.v)}</span><span class="vf-kv-st">${renderSpecStateBadge(r.st)}</span></div>`).join('')}</div>`+extraFields,
    modHeaderActions(mod,idxInTab,totalInTab,row(btn('vehPreviewSrc','OTA 推送口径','book-open','outline slim',103),editMode?editSecBtn('smart'):''))
   )+`</div>`
  }

  // 卖点与真实体量可搜可筛异议攻防库（手风琴折叠）
  if(mod.id==='veh-sell'){
   const allQa=buildCategorizedObjections(veh)
   const cats=['全部',...new Set(allQa.map(x=>x.cat))]
   const curCat=view.vehQaCat||'全部'
   const qStr=(view.vehQaQuery||'').trim().toLowerCase()
   const filtered=allQa.filter(x=>(curCat==='全部'||x.cat===curCat)&&(!qStr||(x.q+' '+x.a+' '+x.cat).toLowerCase().includes(qStr)))
   const openQa=view.vehQaOpen||{}

   const qaHtml=filtered.length?filtered.map((item,idx)=>{
    const key='qa-'+idx+'-'+item.q.slice(0,8)
    const isOpen=openQa[key]!==undefined?!!openQa[key]:(idx<3) // 默认只展开 Top 3，装 50 条也不撑爆！
    return `<div class="vf-qa-acc ${isOpen?'open':''}">
     <div class="vf-qa-acc-head" data-a="vehToggleQa" data-v="${esc(key)}|${isOpen?0:1}">
      <div class="row wrap" style="gap:6px;align-items:center">${ic(isOpen?'chevron-down':'chevron-right')}${tag(item.cat,'blue')}<b style="font-size:13.5px;color:#0f172a">问：${esc(item.q)}</b></div>
      ${btn('copy','复制话术','copy','link blueText',`问：${item.q}\n答：${item.a}`)}
     </div>
     ${isOpen?`<div class="vf-qa-acc-body">
      <div class="vf-qa-ice"><b>一句话破冰：</b>${esc(item.ice)}</div>
      <div class="vf-qa-full"><b style="color:#0a7c66">完整推荐口播：</b>${esc(item.a)}</div>
     </div>`:''}
    </div>`
   }).join(''):`<div class="subcard"><span class="muted">未找到匹配的异议话术，请切换分类或清空关键词。</span></div>`

   return `<div id="${mod.id}" class="veh-sec ${editMode?'veh-sec-edit':''}">`+section(mod.title,
    `<div class="summary" style="margin-bottom:12px"><b>📘 核心卖点与主口径</b><p style="margin-top:4px">${esc(prof.sales.highlights)}</p></div>`+
    `<div class="between wrap" style="gap:8px;margin-bottom:10px">
     <div class="row wrap" style="gap:6px">${cats.map(c=>btn('vehQaCat',`${c}${c==='全部'?' ('+allQa.length+')':''}`,'','chip '+(curCat===c?'selected':''),c)).join('')}</div>
     <form data-f="vehQaSearch" class="row" style="gap:6px"><input name="q" value="${esc(view.vehQaQuery||'')}" placeholder="快搜异议关键词（如：轮毂 / 亏电 / 免息）" style="width:230px;padding:5px 10px;font-size:12.5px"><button type="submit" class="outline slim">搜</button></form>
    </div>`+
    `<div class="vf-qa-list">${qaHtml}</div>`+extraFields,
    modHeaderActions(mod,idxInTab,totalInTab,editMode?editSecBtn('sales','编辑卖点/Q&A'):'')
   )+`</div>`
  }

  if(mod.id==='veh-delivery'){
   const steps=[
    {t:'随车附件与物料清点',d:prof.delivery.accessories},
    {t:erev?'数字钥匙 + 3 种能源模式现场讲解':'数字钥匙与 App 绑定激活',d:prof.delivery.keyAndApp},
    {t:'实车验车必盯差异点',d:prof.delivery.inspectDiff},
    {t:'试驾安全合规与动态演示重点',d:`${prof.testdrive.redline}；${prof.testdrive.demoFocus}`}
   ]
   return `<div id="${mod.id}" class="veh-sec ${editMode?'veh-sec-edit':''}">`+section(mod.title,
    `<ol class="vf-steps">${steps.map((s,i)=>`<li><span class="vf-step-num">${i+1}</span><div><b>${esc(s.t)}</b><p>${esc(s.d)}</p></div></li>`).join('')}</ol>`+extraFields,
    modHeaderActions(mod,idxInTab,totalInTab,row(go('check','交付核验清单','clipboard-check','light slim'),editMode?editSecBtn('delivery'):''))
   )+`</div>`
  }

  if(mod.id==='veh-service'){
   const rows=[
    {k:erev?'增程器机油/三电保养':'首保与常规保养周期',v:prof.service.firstMaint,st:erev?'油电分列':'标配'},
    {k:'整车与核心质保边界',v:prof.service.warranty,st:'合规必读'},
    {k:'备件与跨代通用性',v:prof.service.partsNote,st:erev?'增程专用':'跨代核验'}
   ]
   return `<div id="${mod.id}" class="veh-sec ${editMode?'veh-sec-edit':''}">`+section(mod.title,
    `<div class="vf-kv">${rows.map(r=>`<div class="vf-kv-row"><span class="vf-kv-k">${esc(r.k)}</span><span class="vf-kv-v">${esc(r.v)}</span><span class="vf-kv-st">${renderSpecStateBadge(r.st)}</span></div>`).join('')}</div>`+extraFields,
    modHeaderActions(mod,idxInTab,totalInTab,row(go('trouble','服务排查','wrench','light slim'),editMode?editSecBtn('service'):''))
   )+`</div>`
  }

  if(mod.id==='veh-kb'){
   return `<div id="${mod.id}" class="veh-sec ${editMode?'veh-sec-edit':''}">`+
    section(`${mod.title}（${shownDocs.length} / ${allModelDocs.length} 篇）`,
     `<div class="between wrap" style="margin-bottom:10px;gap:8px"><div class="row wrap" style="gap:6px">${docTypes.map(t=>btn('setModelDocType',t,'','chip '+(docTypeFilter===t?'selected':''),t)).join('')}</div>${btn('modelDocs','去知识中心高级筛选 →','','link blueText',m)}</div>`+
     (shownDocs.length?listDocs(shownDocs.slice(0,8)):empty('该分类下暂无关联知识'))+extraFields,
     editMode?btn('vehOpenFieldDrawer','+ 加字段','plus','primary slim',`${m}|${mod.id}|`):''
    )+
    `<div class="twocol">`+
     section(`主知识点 (KP · ${kps.length})`,kps.length?kps.map(k=>`<div class="record"><div><div class="row wrap" style="gap:6px">${tag(k.id,'purple')}<b>${esc(k.name)}</b></div><small class="muted">${esc((k.positions||[]).join(' / '))}</small></div>${btn('openKp','进入','arrow-up-right','outline slim',k.id)}</div>`).join(''):'<p class="muted">暂无关联 KP</p>',go('kp','全部 KP','target','link blueText'))+
     section(`未关闭纠错 (${openTickets.length})`,openTickets.length?openTickets.slice(0,4).map(t=>`<div class="record"><div><div class="row wrap" style="gap:6px">${tag(t.state,'orange')}<b>${esc(doc(t.doc)?.title||'关联文档')}</b></div><p style="margin-top:4px;font-size:12.5px">${esc(t.msg)}</p></div>${btn('vehPreviewSrc','核对','eye','outline slim',t.doc)}</div>`).join(''):'<p class="muted">口径状态健康，无未关闭纠错。</p>',btn('fb','提交纠错','message-square-plus','outline slim',prof.docId||''))+
    `</div>`+
   `</div>`
  }

  const bodyHtml=(mod.fields||[]).length
   ? `<div class="vf-grid">${mod.fields.map(f=>renderVehFieldCard(veh,mod.id,f,canEditVeh,editMode)).join('')}</div>`
   : `<div class="vf-empty-slot"><span>该模块暂无字段</span>${canEditVeh?btn('vehOpenFieldDrawer','+ 添加第一个字段','plus','primary slim',`${m}|${mod.id}|`):''}</div>`
  return `<div id="${esc(mod.id)}" class="veh-sec ${editMode?'veh-sec-edit':''}">`+section(`${mod.title}${mod.scope==='vehicle'?' · 本车专属':''}`,bodyHtml,modHeaderActions(mod,idxInTab,totalInTab))+`</div>`
 }

 const bodySections=visibleTabMods.length
  ? visibleTabMods.map((mod,idx)=>renderMod(mod,idx,visibleTabMods.length)).join('')
  : `<div class="panel"><p class="muted" style="margin:0">当前分组下暂无展示中的模块。</p></div>`

 const hiddenTray=editMode&&hiddenTabMods.length?`<div class="panel" style="background:#f8fafc;border-style:dashed"><div class="between wrap" style="gap:8px"><small class="muted" style="font-weight:600">当前分组已隐藏（${hiddenTabMods.length}）：</small><div class="row wrap" style="gap:6px">${hiddenTabMods.map(hm=>btn('vehToggleMod','恢复：'+hm.title,'eye','outline slim',`${m}|${hm.id}|${hm.scope}`)).join('')}</div></div></div>`:''

 // 右侧 28% 常驻速查栏（Sticky 随屏固定：多条合规红线 + 当期商政 + 快捷工具 + 近期口径变更）
 const redlines=buildVehicleRedlines(veh)
 const showAllRed=!!view.vehShowAllRedlines
 const shownRedlines=showAllRed?redlines:redlines.slice(0,3)
 const recentChanges=allModelDocs.slice(0,3)

 const rightRail=`<aside class="veh-rail">
  <div class="veh-rail-card veh-rail-redline">
   <div class="between" style="margin-bottom:8px"><b style="color:#991b1b;font-size:13.5px">🚨 本车合规红线（${redlines.length}）</b><span class="vf-lock-chip">${ic('lock')} 锁定</span></div>
   <div class="veh-rl-list">${shownRedlines.map(r=>`<div class="veh-rl-item"><span class="tag red" style="font-size:10px;padding:1px 6px">${esc(r.scene)}</span><p>${esc(r.text)}</p></div>`).join('')}</div>
   ${redlines.length>3?`<button type="button" class="link" data-a="vehToggleAllRedlines" style="font-size:12px;color:#b91c1c;font-weight:600;margin-top:6px">${showAllRed?'收起红线 ▲':`展开全部 ${redlines.length} 条红线 ▼`}</button>`:''}
  </div>
  <div class="veh-rail-card">
   <div class="between" style="margin-bottom:6px"><b style="font-size:13.5px">📢 当期商政与有效期</b>${tag('核对当月','orange')}</div>
   <p style="font-size:12.5px;color:#334155;line-height:1.55;margin:0 0 8px">${esc(prof.sales.policyHint)}</p>
   ${prof.docId&&valid(doc(prof.docId))?btn('vehPreviewSrc','侧边核对主依据原文','book-open','outline slim',prof.docId):''}
  </div>
  <div class="veh-rail-card">
   <b style="display:block;font-size:13.5px;margin-bottom:8px">⚡ 本车高频快捷工具</b>
   <div class="veh-rail-tools">
    ${btn('compareV','全景版型对比','git-compare-arrows','outline slim',Math.max(0,variants.indexOf(v0)))}
    ${go('coach','AI 情景陪练','messages-square','outline slim')}
    ${go('check','交付核验清单','clipboard-check','outline slim')}
    ${go('trouble','服务排查工具','wrench','outline slim')}
    ${btn('fb','提交口径纠错','message-square-plus','light slim',prof.docId||'')}
   </div>
  </div>
  <div class="veh-rail-card">
   <b style="display:block;font-size:13.5px;margin-bottom:8px">🕒 本车近期生效口径</b>
   ${recentChanges.length?recentChanges.map(d=>`<div class="veh-rail-log"><button type="button" class="link" data-a="vehPreviewSrc" data-v="${d.id}" style="text-align:left;font-weight:600;font-size:12.5px">${esc(d.title)}</button><small class="muted">KB-${d.id} · v${esc(d.v||'1.0')} · ${esc(d.date||'')}</small></div>`).join(''):'<small class="muted">暂无近期变更</small>'}
  </div>
 </aside>`

 return hero+editBanner+`<div class="veh-layout"><div class="veh-main">${tabBar+bodySections+hiddenTray}</div>${rightRail}</div>`+renderVehDrawerHtml()
}

// ============================================================
// 车型库列表页（面向 15~30 款车系/年款的真实规模：搜索 + 动力类型 + 状态筛选）
// ============================================================
function catalog(){
 ensureVehicles();ensureVehicleSchema()
 if(view.modelId&&VEHICLE_PROFILES[view.modelId])return renderVehicleDetail(view.modelId)
 const filter=view.modelFilter||'all'
 const ptFilter=view.modelPt||'all'
 const q=(view.modelQuery||'').trim().toLowerCase()
 const visibleModels=models.filter(m=>isOwner()||VEHICLE_PROFILES[m]?.status!=='预热草稿')

 const matchAll=(m)=>{
  const p=VEHICLE_PROFILES[m],v=variants.find(x=>x[0]===m),veh=vehRecordByName(m)
  const erev=isErevVeh(veh)
  if(ptFilter==='bev'&&erev)return false
  if(ptFilter==='erev'&&!erev)return false
  if(filter==='active'&&p?.status!=='在售主力')return false
  if(filter==='draft'&&p?.status!=='预热草稿')return false
  if(filter==='legacy'&&p?.status!=='历史保有')return false
  if(q&&!(m+' '+(p?.tagline||'')+' '+(p?.gen||'')+' '+(v?.[2]||'')).toLowerCase().includes(q))return false
  return true
 }
 const list=visibleModels.filter(matchAll)
 const draftList=list.filter(m=>VEHICLE_PROFILES[m]?.status==='预热草稿')
 const activeList=list.filter(m=>VEHICLE_PROFILES[m]?.status==='在售主力')
 const legacyList=list.filter(m=>VEHICLE_PROFILES[m]?.status==='历史保有')

 const renderCard=(m)=>{
  const vs=variants.filter(v=>v[0]==m),v=vs[0],p=VEHICLE_PROFILES[m],veh=vehRecordByName(m)
  const erev=isErevVeh(veh),isLeg=p?.status==='历史保有',isDrf=p?.status==='预热草稿'
  const docCount=live().filter(a=>docMatchesCar(a,m)).length
  const kpCount=vehicleKpsFor(m).length
  const t0=(veh?.trims||[])[0]||{}
  return `<section class="panel" style="${isDrf?'border-color:#c4b5fd;background:#faf8ff':isLeg?'border-style:dashed;background:#fcfcfd':''}">
   <div class="between wrap" style="gap:6px">
    <div class="row wrap" style="gap:6px;align-items:center"><h2 style="margin:0;font-size:17px">${esc(m)}</h2>${tag(erev?'增程 EREV':'纯电 BEV',erev?'purple':'blue')}${tag(p?.status||'在售主力',isDrf?'purple':isLeg?'orange':'teal')}</div>
    ${btn('openModel','进入一车一档 →','','primary slim',m)}
   </div>
   <p class="muted" style="margin:6px 0 8px;font-size:12.5px">${esc(v[2])} · ${esc(p?.gen||'')} · ${esc(p?.tagline||'')}</p>
   ${erev?`<div class="vf-kpi-grid" style="margin-bottom:8px"><div class="vf-kpi" style="padding:7px 10px"><div class="vf-kpi-lbl">CLTC 纯电续航</div><div class="vf-kpi-val" style="font-size:15px;color:#0a7c66">${esc(t0.cltc||'320+ km')}</div></div><div class="vf-kpi" style="padding:7px 10px"><div class="vf-kpi-lbl">CLTC 综合续航</div><div class="vf-kpi-val" style="font-size:15px;color:#f35d13">${esc(t0.combCltc||'1,420+ km')}</div></div></div>`:''}
   ${vs.slice(0,3).map(x=>{const idx=variants.indexOf(x);return `<div class="record" style="padding:6px 0"><div><b>${esc(x[1])}</b><p style="font-size:12px">${available(x)?'CLTC '+esc(x[4])+' · '+esc(x[5]):'参数待复核'}</p></div>${row(btn('useVariant',db.focus===idx?'接待中':'设当前','','link blueText',idx),btn('compareV','对比','git-compare-arrows','outline slim',idx))}</div>`}).join('')}
   <div class="between wrap" style="margin-top:8px;padding-top:8px;border-top:1px solid #eef1f6;font-size:12px"><span class="muted">知识 ${docCount} 篇 · KP ${kpCount} 个 · 异议 ${buildCategorizedObjections(veh).length} 条</span>${btn('modelDocs','全部知识','book-open','link blueText',m)}</div>
  </section>`
 }

 const bevCnt=visibleModels.filter(m=>!isErevVeh(vehRecordByName(m))).length
 const erevCnt=visibleModels.filter(m=>isErevVeh(vehRecordByName(m))).length
 const draftCnt=visibleModels.filter(m=>VEHICLE_PROFILES[m]?.status==='预热草稿').length

 return pageHead('车型库（一车一档）','同时覆盖纯电 BEV 与增程 EREV 全系车型；点击进入生产级一车一档（转置参数表 / 只看差异 / 常驻红线栏）。',
  row(isOwner()?btn('newVehicleWizard','+ 新建车型档案','plus','primary slim','blank'):'',go('compare','全景车型对比','git-compare-arrows','outline slim'))
 )+
 `<div class="panel" style="padding:12px 16px;margin-bottom:12px">
  <div class="between wrap" style="gap:10px">
   <div class="row wrap" style="gap:6px;align-items:center">
    <small class="muted" style="font-weight:600">动力：</small>
    ${[['all',`全部 (${visibleModels.length})`],['bev',`纯电 BEV (${bevCnt})`],['erev',`增程 EREV (${erevCnt})`]].map(([k,lbl])=>btn('setModelPt',lbl,'','chip '+(ptFilter===k?'selected':''),k)).join('')}
    <small class="muted" style="font-weight:600;margin-left:8px">状态：</small>
    ${[['all','全部'],['active','在售主力'],...(isOwner()?[['draft',`预热草稿 (${draftCnt})`]]:[]),['legacy','历史保有']].map(([k,lbl])=>btn('setModelFilter',lbl,'','chip '+(filter===k?'selected':''),k)).join('')}
   </div>
   <form data-f="modelSearch" class="row" style="gap:6px"><input name="q" value="${esc(view.modelQuery||'')}" placeholder="搜索车系/年款/定位…" style="width:200px;padding:5px 10px;font-size:12.5px"><button type="submit" class="outline slim">搜</button></form>
  </div>
 </div>`+
 (draftList.length?`<div class="spacing"><small class="muted" style="font-weight:700;display:block;margin-bottom:8px">🔒 预热筹备草稿（仅维护角色可见 · ${draftList.length}）</small><div class="twocol">${draftList.map(renderCard).join('')}</div></div>`:'')+
 (activeList.length?`<div class="spacing"><small class="muted" style="font-weight:700;display:block;margin-bottom:8px">🚗 在售主力车系（${activeList.length}）</small><div class="twocol">${activeList.map(renderCard).join('')}</div></div>`:'')+
 (legacyList.length?`<div class="spacing"><small class="muted" style="font-weight:700;display:block;margin-bottom:8px">📦 历史保有车型（售后/备件追溯 · ${legacyList.length}）</small><div class="twocol">${legacyList.map(renderCard).join('')}</div></div>`:'')+
 (!list.length?empty('当前筛选条件下暂无匹配车型'):'')
}

function resolvePresetCols(p){
 return (p.match||[]).map(([m,t])=>variants.findIndex(v=>v[0]===m&&v[1]===t)).filter(i=>i>=0)
}
function variantSpec(idx){
 const v=variants[idx]||variants[0],m=v[0],trim=v[1],p=VEHICLE_PROFILES[m]||{},raw=v[7]||{}
 const isMax=/Max|Ultra|高性能|GT/.test(trim),isPro=/Pro/.test(trim)
 const isYu7=m==='YU7',isUltra=m==='SU7 Ultra',isGen1=m==='第一代 SU7'
 const drive=raw.drive||(isUltra?'三电机超级四驱':(isMax||(isYu7&&isPro))?'双电机四驱':'单电机后驱')
 const battery=raw.battery||(isUltra?'赛道级高功率电池包 + 800V 超充':(isMax?'800V 高压平台 + 超充':isPro?'长续航电池包（主力里程）':'标准续航电池包（家用均衡）'))
 const chassis=raw.chassis||(isUltra?'赛道级制动 + 高性能调校':(isMax?'空气弹簧 + CDC 阻尼（高阶操控）':isYu7?'家用舒适 SUV 调校':'均衡运动底盘调校'))
 const adas=raw.adas||(isGen1?'一代智驾硬件平台（持续 OTA 维护）':(isMax||isPro||isUltra?'高阶智驾硬件（支持小米 HAD 领航）':'基础智驾硬件平台'))
 const optImpact=raw.optImpact||(p.sales?.optionNotes||'选装轮毂与套件将影响 CLTC 标称续航')
 return {
  status:p.status||'在售主力',
  gen:p.gen||v[3],
  body:v[2],
  batch:v[3],
  cltc:available(v)?'CLTC '+v[4]:'待复核',
  cond:available(v)?v[5]:'待复核',
  drive,battery,chassis,optImpact,adas,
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
function comparisonIds(){const c=comparisonCols();return [c[0],c[1]??c[0]]}
function comparisonCols(){
 ensureVehicles()
 if(Array.isArray(view.cmpCols)&&view.cmpCols.length>=2)return view.cmpCols.filter(i=>i>=0&&i<variants.length).slice(0,4)
 const l=Math.min(variants.length-1,Math.max(0,view.l??(db.focus>=0?db.focus:0)))
 if(view.r!=null&&view.r>=0&&view.r<variants.length)return [l,view.r]
 const curModel=variants[l]?.[0]
 const same=variants.map((v,i)=>({v,i})).filter(x=>x.v[0]===curModel).map(x=>x.i)
 if(same.length>=2)return same.slice(0,3)
 return [l,l===1?Math.min(4,variants.length-1):1]
}
function compare(){
 ensureVehicles()
 const cols=comparisonCols(),specs=cols.map(variantSpec),vs=allCars,onlyDiff=!!view.diff
 const ok=cols.every(i=>available(variants[i]))
 const sections=[
  {id:'core',title:'一、核心速览（选版本第一眼）',rows:[
   ['在售 / 保有状态',s=>s.status],
   ['代际与年款',s=>s.gen],
   ['车身形式',s=>s.body],
   ['CLTC 标称续航',s=>s.cltc,true],
   ['续航适用条件',s=>s.cond]
  ]},
  {id:'power',title:'二、三电、驾控与选装影响',rows:[
   ['驱动形式',s=>s.drive],
   ['电池与补能架构',s=>s.battery],
   ['底盘与驾控定位',s=>s.chassis],
   ['选装对续航影响',s=>s.optImpact]
  ]},
  {id:'smart',title:'三、智驾、座舱与试驾重点',rows:[
   ['智驾硬件平台',s=>s.adas],
   ['智能座舱体验',s=>s.cabin],
   ['试驾演示亮点',s=>s.tdFocus],
   ['试驾合规红线',s=>s.tdRedline]
  ]},
  {id:'delivery',title:'四、交付核验与随车标准',rows:[
   ['随车附件核对',s=>s.accessories],
   ['数字钥匙 / App 规范',s=>s.keyRule],
   ['家充桩适配',s=>s.charger],
   ['验车必盯差异',s=>s.inspectDiff]
  ]},
  {id:'service',title:'五、售后维保、质保与备件',rows:[
   ['OTA 推送口径',s=>s.ota],
   ['首保与保养周期',s=>s.maint],
   ['整车与三电质保',s=>s.warranty],
   ['轮胎 / 备件通用性',s=>s.parts]
  ]}
 ]
 const summaryLines=cols.map((ci,k)=>`• ${fullVariant(variants[ci])}（${specs[k].batch}）：${specs[k].cltc}（${specs[k].cond}），${specs[k].drive}，${specs[k].adas}。`).join('\n')
 const copySummary=`车型核心对比摘要\n${summaryLines}\n注：不同批次、轮毂及选装条件会影响标称续航，实际里程受环境与驾驶工况影响，请以订单实配为准。`
 const colGrid=`grid-template-columns:150px repeat(${cols.length},minmax(180px,1fr))`
 const activePreset=CMP_PRESETS.find(p=>{const pc=resolvePresetCols(p);return pc.length===cols.length&&pc.every((x,i)=>x===cols[i])})?.id||''

 return pageHead('车型全景对比（支持 2～4 款同屏）','支持 2～4 款同屏横向对比，按 5 大客观维度平铺呈现，快速定位核心差异与合规口径。',row(go('models','返回车型库','arrow-left','outline'),btn('copy','复制对比摘要','copy','light',copySummary),ok?btn('publicPortal','查看已审对客资料','eye','primary'):tag('依据变更，暂停引用','orange')))+
 `<div class="panel" style="padding:12px 16px"><div class="between wrap" style="gap:8px"><div class="row wrap" style="gap:6px"><small class="muted">高频对比组合：</small>${CMP_PRESETS.map(p=>btn('cmpPreset',p.label,'','chip '+(activePreset===p.id?'selected':''),p.id)).join('')}</div><div class="row wrap" style="gap:10px"><label class="row" style="cursor:pointer"><input type="checkbox" data-k="diff" ${onlyDiff?'checked':''}><b>只看差异项</b></label>${cols.length<4?btn('cmpAdd','+ 加一款对比','','outline slim'):''}</div></div><div class="row wrap" style="gap:6px;margin-top:10px;padding-top:10px;border-top:1px solid #eef1f6"><small class="muted">快速定位模块：</small>${sections.map(sec=>`<button type="button" class="link subtle" data-a="scrollCmpSec" data-v="cmp-${sec.id}" style="font-size:12.5px;padding:2px 6px">${esc(sec.title.replace(/^[一二三四五]、/,''))}</button>`).join('<span class="muted">·</span>')}</div></div>`+
 `<div class="panel cmp-wrap"><div class="cmp-table">`+
  `<div class="cmp-head" style="${colGrid}"><div class="cmp-corner"><b>对比车型 (${cols.length}/4)</b><small class="muted">顶部锁定列头</small></div>${cols.map((ci,pos)=>`<div class="cmp-col-hd"><div class="between" style="gap:4px;margin-bottom:6px">${tag(specs[pos].status,specs[pos].status==='预热草稿'?'purple':specs[pos].status==='历史保有'?'orange':'teal')}${cols.length>2?`<button type="button" class="kpp-clr" data-a="cmpRemove" data-v="${pos}" title="移除此列">×</button>`:''}</div><select data-k="cmpCol" data-col="${pos}" style="width:100%;font-weight:600;font-size:13px">${vs.map((name,vi)=>`<option value="${vi}" ${vi===ci?'selected':''}>${esc(name)}</option>`).join('')}</select><div class="row wrap" style="gap:8px;margin-top:6px;font-size:12px">${btn('openModel','一车一档','car-front','link blueText',variants[ci][0])}${valid(doc(variants[ci][6]))?btn('doc','依据原文','book-open','link subtle',variants[ci][6]):''}</div></div>`).join('')}</div>`+
  sections.map(sec=>{
   const renderedRows=sec.rows.map(([label,getter,isKey])=>{
    const vals=specs.map(getter)
    const allSame=vals.every(v=>v===vals[0])
    if(onlyDiff&&allSame)return ''
    return `<div class="cmp-row ${!allSame?'is-diff':''}" style="${colGrid}"><div class="cmp-lbl">${esc(label)}${!allSame?'<i class="diff-dot" title="存在差异"></i>':''}</div>${vals.map(val=>`<div class="cmp-cell ${isKey?'is-key':''}">${esc(val)}</div>`).join('')}</div>`
   }).filter(Boolean).join('')
   if(!renderedRows)return ''
   return `<div class="cmp-sec-hd" id="cmp-${sec.id}">${esc(sec.title)}</div>${renderedRows}`
  }).join('')+
 `</div></div>`+
 section('本次对比核心速记与防错提醒',`<div class="summary"><pre class="pre" style="margin:0;font-family:inherit;font-size:13.5px;line-height:1.65">${esc(copySummary)}</pre></div><div class="row wrap spacing">${btn('copy','一键复制对比摘要（发企微/核对）','copy','primary slim',copySummary)}${[...new Set(cols.map(ci=>variants[ci][6]))].map(citeLinks).join('')}</div>`)
}

function task(){
 if(view.practice)return student(classOf(view.practice)).exercise
 return null
}
function checklist(){
 const a=doc(102),training=view.practice,c=classOf(training)
 if(training){
  if(!canStudy(c))return empty('训练依据或学员发生变化','返回学习中心查看最新任务。',go('learn','我的学习','','primary'))
  const t=task()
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
 if(!canRead(a)||!valid(a))return empty('交付标准清单暂不可用','请先核实有效流程文档。',go('models','返回车型库','','outline'))
 const lines=a.steps||[],done=view.selfCheckDone||[],n=done.length,total=lines.length
 const copyTxt=`交付标准核验清单（v${a.v}）\n`+lines.map((x,i)=>`${done.includes(i)?'[x]':'[ ]'} ${i+1}. ${x.replace('｜','：')}`).join('\n')
 return pageHead('交付标准核验清单（自查参考）','纯标准 SOP 自查工具，不存储订单或客户隐私；实际交付流转请在业务系统完成。　依据 v'+a.v,row(go('models','返回车型库','car-front','outline'),btn('resetSelfCheck','重置勾选','refresh-cw','outline'),btn('copy','复制清单','copy','primary',copyTxt)))+
 `<div class="split"><div class="panel"><div class="progress"><i style="width:${n/Math.max(1,total)*100}%"></i></div><div class="between" style="margin:8px 0"><b>标准核验步骤</b><span class="muted">已勾选 ${n} / ${total} 项</span></div>${lines.map((x,i)=>`<label class="checkline ${done.includes(i)?'checked':''}"><input data-k="selfCheckStep" value="${i}" type="checkbox" ${done.includes(i)?'checked':''}><div><b>${esc(x.split('｜')[0])}</b><p>${esc(x.split('｜').slice(1).join('｜'))}</p></div></label>`).join('')}</div>`+
 `<div class="column">${section('交付参考依据',live().filter(x=>x.d==1).map(x=>btn('doc',esc(x.title)+ic('chevron-right',16),'','lineitem',x.id)).join(''))}</div></div>`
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
