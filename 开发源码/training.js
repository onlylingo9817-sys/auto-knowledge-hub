const people=[
 ['陈晓','零售顾问','上海静安体验店','上海',95],
 ['林悦','交付专员','杭州滨江交付中心','杭州',210],
 ['周航','服务顾问','上海浦东服务中心','上海',180],
 ['顾宁','零售顾问','北京朝阳合生汇店','北京',38],
 ['许工','技术专员','华东技术支持中心','上海',320],
 ['林清','客服专员','全国线上客服中心','北京',150],
 ['宋晨','门店店长','上海静安体验店','上海',420],
 ['陆远','试驾专员','上海静安体验店','上海',62],
 ['唐宁','DCC专员','成都太古里体验店','成都',115],
 ['方舟','备件专员','上海浦东服务中心','上海',260],
 ['总部演示账号','总部运营','总部运营中心','全国',365],
 ['林老师','区域培训老师','华东大区培训中心','上海',365]
]
const current=()=>people[db.person]||people[0]
function initialOps(){
 return {person:10,classes:[
  {id:1,k:101,kp:'KP-P01',kps:['KP-P01'],v:'2.1',published:true,featured:true,title:'展厅接待 · SU7 续航与选装怎么讲',role:'全员',due:'2026-12-18',questions:[
   ['客户说「SU7 Pro 能跑多远？」第一步怎么做？',['确认是第一代还是新一代，再核对轮胎','直接回答 902 km','按提车日期判断代际'],0,'同名配置跨代参数不同，先识别适用的参数表。'],
   ['客户选装了 20 英寸轮毂，能承诺 902 km 吗？',['可以，所有 Pro 都相同','不承诺，核对具体选装配置和工况','直接套用标准版参数'],1,'19 英寸钻石轮毂长续航胎有对应条件，标称续航也不等于实际里程。']],progress:{1:{read:true,attempts:[[1,1],[0,1]],passed:'2026-12-13'},2:{read:true,attempts:[[0,0]]}}},
  {id:2,k:102,kp:'KP-D01',kps:['KP-D01'],v:'3.0',published:true,featured:false,title:'交付实操 · 验车与异常阻断',role:'交付专员',practice:true,due:'2026-12-17',questions:[['随车附件和清单不一致，如何处理？',['先签收再查','只在聊天里提醒','记录异常并暂停签收，复核解决结果'],2,'有异议时先登记并跟进，只在确认无误后完成交付。']],progress:{}},
  {id:3,k:103,kp:'KP-A01',kps:['KP-A01'],v:'1.2',published:true,featured:false,title:'服务接待 · OTA 推送答疑',role:'服务顾问',due:'2026-12-18',questions:[['某车还未收到升级通知，应该怎么回应？',['承诺周五收到','核对代际、配置和软件版本，查对应官方通知','只看同车型的社交平台截图'],1,'功能发布和该车实际收到推送是两件事。']],progress:{}},
  {id:4,k:106,kp:'KP-D02',kps:['KP-D02'],v:'2.3',published:true,featured:false,title:'交车带教 · 手机钥匙开通',role:'交付专员',due:'2026-12-15',questions:[['需要验证身份时谁来操作？',['车主本人','专员代收验证码','让同行人员代办'],0,'车主在本人设备上完成操作。']],progress:{}},
  {id:5,k:127,kp:'KP-T01',kps:['KP-T01'],v:'1.2',published:false,featured:false,title:'试驾合规 · 三核一签与智驾红线',role:'试驾专员',due:'2026-12-19',questions:[['客户忘带驾照原件但手机有照片，能否发车试驾？',['可以，拍照留底即可','坚决暂缓发车，必须核验有效驾照原件并签协议','让同事坐在副驾即可'],1,'试驾发车必须三核一签，严禁无原件发车。']],progress:{}}
 ],focus:-1}
}
const classOf=id=>db.classes.find(c=>c.id==id)
const roleMatch=(role,pos)=>role=='全员'||pos==role||pos.includes(role)||role.includes(pos)
const members=c=>people.map((x,i)=>i).filter(i=>people[i][1]!=='总部运营'&&people[i][1]!=='区域培训老师'&&personAllows(doc(c.k),i)&&(!c.roster||c.roster.includes(i))&&roleMatch(c.role,people[i][1]))
const active=c=>c&&!c.retired&&allows(c.sourceScope||'staff')&&valid(doc(c.k))&&verCompatible(doc(c.k),c.v)
const student=(c,i=db.person)=>c.progress[i]||{attempts:[]}
const mine=()=>db.classes.filter(canStudy)
const pendingCourses=()=>mine().filter(c=>!student(c).passed)
const learningStatus=p=>p.passed?tag('已通过','teal'):p.exam?tag('待实操','purple'):p.attempts.length?tag('待重练','orange'):p.read?tag('学习中','blue'):tag('待学习')
const learnerControl=()=>!(isHQ()||isManager()||isRegional())?tag(current()[0]+' · '+current()[1],'blue'):pick('person',people.map(x=>x[0]+' · '+x[1]),current()[0]+' · '+current()[1],'切换演示学员')
function dueWarnTag(due,done){if(done||!due)return '';const d=Math.ceil((Date.parse(due)-Date.parse(today()))/864e5);return d<0?tag('已逾期','red'):d<=1?tag('即将逾期 · ≤1天','red'):''}

function calcReadiness(personIdx=db.person){
 const rec=db.readiness?.[personIdx]
 if(!rec||!Object.keys(rec.scores||{}).length)return {val:null,items:[]}
 const items=Object.entries(rec.scores).map(([kid,val])=>{
  const kp=db.kps.find(k=>k.id==kid)
  return {kid,kp,val,pass:val>=(kp?.passScore||80)}
 }).filter(x=>x.kp)
 const val=items.length?Math.round(items.reduce((s,x)=>s+x.val,0)/items.length):null
 return {val,items,takenAt:rec.takenAt}
}

function learning(){
 const count=mine().length,pending=pendingCourses().length
 const rdy=calcReadiness(db.person)
 const radar=personRadarItems(db.person),concave=radar.filter(x=>x.gap)
 const myMistakes=(db.mistakes?.[db.person]||[]).filter(m=>!m.fixed)
 const myProjs=(db.projects||[]).filter(p=>p.status!='已结项'&&(p.positions.includes(current()[1])||isHQ()))
 return pageHead('我的学习','查看双圈能力雷达、岗位诊断、错题本、补训与必修课程。',row(learnerControl(),btn('openDiag','岗位诊断测','gauge','light'),go('coach','情景演练','messages-square','primary')))+
 signoffBannerHtml()+
 `<div class="zonebanner z1"><div><h1>${current()[0]}（${current()[1]}）· ${rdy.val!=null?'岗位就绪度 '+rdy.val+' 分':'待完成首次诊断测'}</h1><p>${pending?'还有 '+pending+' 门必修课待完成，':''}${myMistakes.length?'错题本有 '+myMistakes.length+' 道题待巩固。':'当前必修与错题状态良好！'}</p><div class="row">${pending?btn('course','继续必修课','circle-play','primary',pendingCourses()[0].id):btn('openDiag','开始诊断测','gauge','primary')}${myMistakes.length?btn('openMistakes','巩固错题本 ('+myMistakes.length+')','book-open','outline'):''}${canCoachManage()?go('storeCoach','门店入店辅导','building-2','outline'):''}</div></div>${art(0)}</div>`+
 section('我的 5 维双圈能力雷达与各维度评分',`<div class="radar-grid">${renderDualRadarSvg(radar,{w:285,h:248,r:84})}${dimScoreTableHtml(radar)}</div>`+(concave.length?`<div class="warn" style="margin-top:10px">凹角预警：<b>${esc(concave.map(c=>c.label).join('、'))}</b> 理论已过关但实战开口得分偏低，建议立即开展情景演练。${go('coach','去情景演练 →','','link blueText')}</div>`:''))+
 `<div class="twocol">`+
 section('🎯 岗位就绪度与提升清单',rdy.items.length?rdy.items.map(x=>{
  const st=x.pass?tag('已过关','teal'):x.val>=65?tag('接近达标','orange'):tag('待提升','red')
  return `<div class="record"><div><div class="row">${st}<b>${esc(x.kp.id+' · '+x.kp.name)}</b></div><div class="progress"><i style="width:${x.val}%;background:${x.pass?'#0cad8f':x.val>=65?'#ed8b2d':'#d94342'}"></i></div><small class="muted">当前掌握 ${x.val} 分 / 达标线 ${x.kp.passScore} 分</small></div>${btn('openKp','学知识 / 刷题','arrow-up-right','outline slim',x.kid)}</div>`
 }).join(''):empty('尚未进行岗位诊断测','5 分钟按当前岗位与车系抽题，生成个人薄弱项提升清单',btn('openDiag','立即诊断测','gauge','primary')),btn('openDiag','重新诊断','refresh-cw','link blueText'))+
 section('📕 我的错题本与金牌话术',myMistakes.length?myMistakes.map(m=>{
  const dq=db.diagQuestions.find(x=>x.id==m.qid),a=doc(m.kb)
  if(!dq||!questionFor(dq,m.kp)||dq.kb!==m.kb)return `<div class="record"><div><div class="row">${tag(m.kp||'知识点','purple')}${tag('依据待复核','orange')}<b>${esc(dq?.q||'原关联题库或依据已变更')}</b></div><small class="muted">原引用 KB-${esc(m.kb)} 已更新或调整，请重新诊断刷新错题状态</small></div>${btn('openDiag','重新诊断','refresh-cw','outline slim',m.kp||'')}</div>`
  return `<div class="record"><div><div class="row">${tag(m.kp,'purple')}${tag('未巩固','red')}<b>${esc(dq?.q||'知识点错题')}</b></div>${a?.say?`<p class="tipinline">💬 金牌话术：${esc(a.say)}</p>`:''}</div><div class="row">${btn('openMistakes','重练巩固','check','light slim')}${a?btn('doc','查原文','book-open','link blueText',a.id):''}</div></div>`
 }).join(''):empty('错题本已清空 🎉','继续保持！诊断测或测验中答错的题目会自动沉淀于此'),myMistakes.length?btn('openMistakes','一键逐题巩固','circle-play','link blueText'):'')+
 `</div>`+
 pendingRemedials()+
 section('📋 我的学习项目（报名 / 签到 / 结业）',myProjs.length?myProjs.map(p=>{
  const en=db.enrollments.find(e=>e.projId==p.id&&e.person==db.person&&e.status!=='已取消')||db.enrollments.find(e=>e.projId==p.id&&e.person==db.person)
  const learnDocs=(p.learnDocIds||[]).map(doc).filter(valid)
  const docLinks=learnDocs.length?`<div class="row wrap" style="gap:6px;margin-top:6px"><small class="muted">学习资料：</small>${learnDocs.map(d=>btn('doc',esc(d.title),'book-open','link blueText',d.id)).join('')}</div>`:''
  const stageStrip=p.type==='新人训'&&p.stages?.length?`<div class="row wrap" style="gap:6px;margin-top:6px">${p.stages.map(s=>tag(`${s.name}→${s.gate}`,'blue')).join('')}${p.maxSignupAttempts?tag(`已报 ${personAttempts(p.id,db.person)}/${p.maxSignupAttempts} 次`,'gray'):''}</div>`:''
  return `<div class="record"><div><div class="row">${en?statusTag(en.grad?'已闭环':en.status):tag('开放报名','blue')}<b>${esc(p.name)}</b>${p.hasOffline?tag('含线下班次','purple'):''}${dueWarnTag(p.due,en?.grad)}</div><p class="muted">业务目标：${esc(p.goal.name)}（目标 ${p.goal.target}${p.goal.unit}） · 截止 ${esc(p.due)}${en?.cls?' · 分班：'+esc(en.cls):''}${en?.score!=null?' · 成绩 '+en.score+' 分':''}</p>${stageStrip}${docLinks}</div><div class="row">${learnerEnrollment(en,p)}</div></div>`
 }).join(''):empty('当前岗位暂无进行中的学习项目'))+
 section('📚 我的场景必修课',mine().map(c=>{const p=student(c);return `<div class="record"><div>${row(learningStatus(p),'<b>'+esc(c.title)+'</b>',c.kp?tag(c.kp,'purple'):'')}<p>${c.role} · ${c.questions.length} 道题${c.practice?' + 模拟交付实操':''} · KB-${c.k} v${c.v} · ${c.due} 截止 ${dueWarnTag(c.due,p.passed)}</p></div>${btn('course',p.passed?'复习':p.exam?'去实操':p.attempts.length?'错题重练':'开始学习','book-open','light',c.id)}</div>`}).join('')||empty('暂无必修课'))+
 section('🎓 学习档案（换版旧成绩永久留档）',db.classes.filter(c=>canRead(doc(c.k))&&allows(c.sourceScope||'staff')&&members(c).includes(db.person)&&(c.progress[db.person]?.passed||!active(c)&&c.progress[db.person])).map(c=>`<div class="record"><div><b>${esc(c.title)} · v${c.v}</b><p>${student(c).attempts.length} 次作答 · ${student(c).passed||'未通过'}</p></div>${active(c)?tag('当前有效','teal'):tag('历史版本留档')}</div>`).join('')||'<p class="muted">完成的课程与历史版本成绩会永久保存在这里，知识换版不会清空。</p>')
}

function coursePage(){
 const c=classOf(view.id)
 if(!canStudy(c))return empty('当前学员或知识版本已变化','请返回学习中心查看最新任务。',go('learn','我的学习','','primary'))
 const a=doc(c.k),p=student(c),last=p.attempts.at(-1),score=last?.filter((x,j)=>x==c.questions[j][2]).length||0
 const brief=section('01　阅读依据',`<h2>${esc(a.title)}</h2>${a.redline?`<div class="redline-box"><b>⚠️ 合规红线</b><p>${esc(a.redline)}</p></div>`:''}<div class="summary">${esc(a.answer)}</div>${steps(a)}${richRead(a,'course',roleAt(db.person))}${c.material?`<div class="privateHandout">${row(ic('shield-check'),'<b>限定讲义</b>',tag('仅本期指派学员','purple'))}<p class="pre">${esc(c.material)}</p><small>${current().join(' · ')}　·　仅供培训，不得外传</small></div>`:''}${row(btn('doc','查看完整原文','book-open','outline',a.id),!p.read?btn('readCourse','已读，开始答题','check','primary',c.id):tag('已读','teal'))}`)
 const test=section('02　场景判断',!p.read?'<p class="muted">请先读完知识依据，确认已读后解锁题目。</p>':`<form data-f="quiz">${c.questions.map(([title,opts,right,why],j)=>`<div class="question"><h4>${j+1}. ${esc(title)}</h4>${opts.map((o,k)=>`<label class="choice ${last&&last[j]==k?(k==right?'correct':'incorrect'):''}"><input type="radio" name="q${j}" value="${k}" ${p.exam||last?.[j]==right?'disabled':''} ${last?.[j]==k?'checked':''}>${esc(o)}</label>`).join('')}${last?`<p class="explain">${last[j]==right?'回答正确':'上次选择有误'} · ${esc(why)}</p>`:''}</div>`).join('')}${!p.exam?`<button class="primary">${last?'重新提交错题':'提交答案'}</button>`:tag('已全部答对','teal')}</form>`)
 return pageHead(esc(c.title),`${current().join(' · ')}　/　KB-${c.k} v${c.v}　/　${c.due} 截止`,learningStatus(p))+
 `<div class="split"><div class="column">${brief}${test}${c.practice?section('03　交付实操',`<p>在独立训练单内完成验车、处理附件异常并勾选清单。不会影响真实业务单。</p>${p.exam&&(!p.passed||practiceTasks(c).length)?btn('practice','打开训练清单','clipboard-check','primary spacing',c.id):tag(p.passed?'实操已通过':'答题全对后解锁',p.passed?'teal':'gray')}`):''}</div><div class="column">${section('本次要求',`<p>${c.questions.length} 道场景题全部正确${c.practice?'，并独立完成一次模拟交付':''}。答错可查原文并重试，保留首次作答。</p><div class="divider"></div>${last?'<h3>最近成绩　'+score+' / '+c.questions.length+'</h3><p>已提交 '+p.attempts.length+' 次</p>':''}${p.passed?'<div class="speech">已于 '+p.passed+' 通过</div>':''}${row(go('learn','学习记录','award','light'),btn('fb','反馈内容','message-square-plus','outline',c.k))}`)}</div></div>`
}

function quiz(f){
 if(!canStudy(classOf(view.id))||!student(classOf(view.id)).read)return toast("课程或学员已变化")
 const c=classOf(view.id),p=student(c),last=p.attempts.at(-1)||[]
 const result=c.questions.map((q,i)=>last[i]===q[2]?last[i]:f['q'+i]==null?-1:+f['q'+i])
 if(result.includes(-1))return toast('还有题目没有作答')
 return commitWorkflow(()=>{
  p.attempts.push(result);p.exam=result.every((v,i)=>v==c.questions[i][2])
  if(p.exam&&!c.practice)p.passed=today()
  const kps=linkedKps(c)
  const score=Math.round(100*result.filter((v,i)=>v==c.questions[i][2]).length/Math.max(1,c.questions.length))
  const ready=db.readiness[db.person]??={scores:{}}
  ready.takenAt=today()
  kps.forEach(kp=>{
   const th=db.kps.find(k=>k.id===kp)?.passScore??db.cfg?.passScore??80
   db.attemptLog.push({id:'crs-'+c.id+'-'+Date.now()+'/'+kp,person:db.person,kp,position:current()[1],startedAt:today(),at:today(),items:[{id:c.id,k:c.k,v:c.v,ok:p.exam}],tasks:[],score,threshold:th,passed:p.exam})
   if(p.exam)ready.scores[kp]=Math.max(ready.scores[kp]||0,score)
  })
 },()=>{
  render(true);toast(!p.exam?'请查看解析，重新回答错题':p.passed?'课程已通过，学习记录与就绪度已更新':'答题通过，请继续完成实操')
  if(p.exam&&c.practice)$('[data-a="practice"]')?.scrollIntoView({block:'center'})
 })
}

const COACH_STAGES=['摸底中','现场辅导','30天陪跑','已结项']
const COACH_CHECKS=[
 {k:'tel2h',label:'电话 2H 回访超时',cat:'运营与合规',defTag:'电话2H回访',defTitle:'线索留资 2H 内首触回访率拉齐至 95%+'},
 {k:'media',label:'新媒体未蓝V / 内容违规',cat:'运营与合规',defTag:'新媒体蓝V/合规',defTitle:'整改门店抖音/小红书蓝V认证与留资引导'},
 {k:'map',label:'高德/百度地图未点亮或差评',cat:'运营与合规',defTag:'地图点亮与评价',defTitle:'核对地图定位点亮并及时回复低分评价'},
 {k:'greet',label:'展厅接待 / 探需话术薄弱',cat:'能力与话术',defKp:'KP-P01',defTitle:'强化展厅接待探需与核心车型卖点讲解'},
 {k:'drive',label:'试驾三核一签 / 路线隐患',cat:'能力与话术',defKp:'KP-T01',defTitle:'规范试驾发车三核一签与辅助驾驶边界交代'},
 {k:'huddle',label:'每日 10 分钟晨会未执行',cat:'管理与意愿',defTag:'晨会执行固化',defTitle:'恢复每日 10 分钟晨会匿名投票与 60 秒对练'}
]
const COACH_OPS_TAGS={
 '运营与合规':['电话2H回访','新媒体蓝V/合规','地图点亮与评价','展厅明检与动线','试驾路线与协议'],
 '管理与意愿':['晨会执行固化','店长/主管日常带教','内训师机制落地','员工1on1心声跟进']
}
const DEFAULT_KP_SUBS={
 'KP-P01':['一代/新一代配置混淆','20寸轮毂续航衰减口径','冬季低温续航异议应对','CLTC 标称与实测边界'],
 'KP-P02':['YU7 前备箱/空间场景讲车','Ultra 轮胎与碳翼续航组合','家庭选车竞品对比话术'],
 'KP-S01':['过期金融政策禁言拦截','地补名额与开票窗口核对','改配对原权益/排期影响','客户观望等改款促单'],
 'KP-T01':['驾照原件三核一签把关','严禁说“自动驾驶/脱手”','报备路线与极限驾驶禁令','试驾邀约时段二选一'],
 'KP-D01':['缺件/漆面异常暂停签收','本人/委托/单位资料区分','交付延期改约沟通口径'],
 'KP-D02':['严禁代收验证码/替输密码','蓝牙与NFC钥匙类型区分','家充勘察与物业增容预期'],
 'KP-A01':['OTA 灰度推送不承诺日期','App 离线弱网排查三步法','跨品牌手机互联边界'],
 'KP-B01':['超 24H 延误提前预警协同','严禁无物流支撑承诺到货日','临近三包天数节点上报'],
 'KP-O01':['晨会 10 分钟不点名考核','公共群客户隐私脱敏规范','盲区/错题闭环提报']
}
function ensureCoachData(){
 (db.kps||[]).forEach(k=>{if(!Array.isArray(k.subPoints))k.subPoints=[...(DEFAULT_KP_SUBS[k.id]||[])]})
 if(!Array.isArray(db.storeCases)){
  db.storeCases=initial().storeCases
 }else if(db.storeCases.length<4){
  const have=new Set(db.storeCases.map(c=>c.id))
  initial().storeCases.forEach(c=>{if(!have.has(c.id))db.storeCases.push(c)})
 }
 return db.storeCases
}
function kpSubOptionsHtml(kpId,selected=''){
 if(!kpId)return `<option value="" selected>未选 KP，可直接填现场新问题</option>`
 const kp=(db.kps||[]).find(k=>k.id===kpId)
 const subs=kp?.subPoints||DEFAULT_KP_SUBS[kpId]||[]
 return `<option value="" ${!selected?'selected':''}>不限 / 直接填现场新问题</option>`+subs.map(s=>`<option value="${esc(s)}" ${selected===s?'selected':''}>${esc(s)}</option>`).join('')
}
function kpSearchPickerHtml(id,selectedKpId='',weakKpId=''){
 const kps=db.kps||[]
 const sel=kps.find(k=>k.id===selectedKpId)
 const weak=weakKpId?kps.find(k=>k.id===weakKpId):null
 const domains=[...new Set(kps.map(k=>k.domain||'其他'))]
 const optBtn=(k,badge='')=>`<button type="button" class="kpp-opt ${k.id===selectedKpId?'is-sel':''}" data-kpp-pick="${esc(id)}|${esc(k.id)}" data-kpp-label="${esc(k.id+' '+k.name+' '+(k.domain||''))}"><span class="kpp-code">${esc(k.id)}</span><span class="kpp-name">${esc(k.name)}</span>${badge?`<span class="kpp-badge">${badge}</span>`:''}</button>`
 return `<div class="kpp-wrap" data-kpp-id="${esc(id)}"><input type="hidden" name="kp" value="${esc(selectedKpId)}"><div class="kpp-trig" data-kpp-toggle="${esc(id)}" tabindex="0"><span class="kpp-val ${sel?'':'muted'}">${sel?esc(sel.id+' · '+sel.name):'暂不关联主知识点 / 待定（点击搜索）'}</span><span class="kpp-acts"><button type="button" class="kpp-clr" data-kpp-clear="${esc(id)}" title="清空关联" ${sel?'':'hidden'}>×</button>${ic('chevron-down',14)}</span></div><div class="kpp-pop" id="kpp_${esc(id)}" hidden><div class="kpp-search">${ic('search',14)}<input type="text" data-kpp-q="${esc(id)}" placeholder="搜 KP 编号、名称或能力域（支持 100+ 知识点）…" autocomplete="off"></div><div class="kpp-list"><button type="button" class="kpp-opt kpp-none ${!selectedKpId?'is-sel':''}" data-kpp-pick="${esc(id)}|" data-kpp-label="暂不关联主知识点 待定 不选"><span class="kpp-name">暂不关联主知识点（待定 / 仅记现场新问题）</span></button>${weak?`<div class="kpp-grp" data-kpp-grp="推荐"><div class="kpp-grp-hd">推荐 · 当前人员最弱项</div>${optBtn(weak,'薄弱项')}</div>`:''}${domains.map(dom=>{const list=kps.filter(k=>(k.domain||'其他')===dom);return `<div class="kpp-grp" data-kpp-grp="${esc(dom)}"><div class="kpp-grp-hd">${esc(dom)}（${list.length}）</div>${list.map(k=>optBtn(k)).join('')}</div>`}).join('')}</div></div></div>`
}
function caseDueState(c){
 if(c.stage==='已结项')return 'closed'
 if(!c.dueDate)return 'ok'
 const d=Math.ceil((Date.parse(c.dueDate)-Date.parse(today()))/864e5)
 return d<0?'overdue':d<=7?'soon':'ok'
}
function storeStaffFor(storeName){
 const s=(storeName||'').trim()
 const all=people.filter(p=>p[1]!=='总部运营'&&p[1]!=='区域培训老师')
 const hit=s?all.filter(p=>p[2]===s):[]
 return hit.length?hit:all
}
function storeStaffOptionsHtml(storeName){
 return storeStaffFor(storeName).map(p=>`<option value="${esc(p[0]+'（'+p[1]+'）')}">`).join('')
}
function storeStaffChipsHtml(storeName,currentTarget=''){
 const s=(storeName||'').trim()
 const hit=s?people.filter(p=>p[2]===s&&p[1]!=='总部运营'&&p[1]!=='区域培训老师'):[]
 if(!hit.length)return ''
 return `<div class="row wrap" style="gap:6px;margin-top:6px"><small class="muted">本店员工快选：</small>${hit.map(p=>{const label=`${p[0]}（${p[1]}）`;return `<button type="button" class="chip ${currentTarget===label?'selected':''}" data-a="pickCoachStaff" data-v="${esc(label)}" style="font-size:12px;padding:3px 9px">${esc(p[0])} · ${esc(p[1])}</button>`}).join('')}</div>`
}
function storeCoachPage(){
 ensureCoachData()
 const casesList=(db.storeCases||[]).filter(coachingInScope)
 const coachList=(db.storeCoaching||[]).filter(coachingInScope)
 const activeCase=view.caseId?casesList.find(c=>c.id===view.caseId):null
 if(activeCase){
  return pageHead('门店入店辅导 · '+activeCase.store,'4 步完成单店辅导：1. 摸底诊断 → 2. 定整改项 → 3. 30 天陪跑 → 4. 结项汇报。',btn('openCoachCase','返回门店列表','arrow-left','outline',''))+
  renderCoachCaseDetail(activeCase)
 }
 const activeCount=casesList.filter(c=>c.stage!=='已结项').length
 const warnCount=casesList.filter(c=>{const s=caseDueState(c);return s==='overdue'||s==='soon'}).length
 const closedCases=casesList.filter(c=>c.stage==='已结项')
 const closedMet=closedCases.filter(c=>(c.metric?.current||0)>=(c.metric?.target||1)).length
 const metRate=closedCases.length?Math.round(100*closedMet/closedCases.length)+'%':'—'
 const scTab=view.scTab||'cases'

 let tabBody=''
 if(scTab==='cases'){
  const stageFilter=view.caseStage||'active'
  const cityFilter=view.caseCity||'全部'
  const ownerFilter=view.caseOwner||'全部'
  const alertFilter=view.caseAlert||'全部'
  const mineOnly=!!view.caseMine
  const viewMode=view.caseView||'table'
  const q=norm(view.caseQ||'')
  const meName=roles[whoAmI()]?.[0]||''

  const cities=['全部',...new Set(casesList.map(c=>c.city).filter(Boolean))]
  const owners=['全部',...new Set(casesList.map(c=>c.owner).filter(Boolean))]

  const filtCases=casesList.filter(c=>{
   if(stageFilter==='active'&&c.stage==='已结项')return false
   if(stageFilter!=='active'&&stageFilter!=='all'&&c.stage!==stageFilter)return false
   if(mineOnly&&c.owner!==meName)return false
   if(cityFilter!=='全部'&&c.city!==cityFilter)return false
   if(ownerFilter!=='全部'&&c.owner!==ownerFilter)return false
   if(alertFilter==='临期或逾期'){const ds=caseDueState(c);if(ds!=='overdue'&&ds!=='soon')return false}
   if(alertFilter==='已达标'&&!((c.metric?.current||0)>=(c.metric?.target||1)))return false
   if(alertFilter==='未达标'&&((c.metric?.current||0)>=(c.metric?.target||1)))return false
   if(q&&!norm(c.id+c.store+c.city+c.owner+c.stage+(c.metric?.name||'')+(c.pdcas||[]).map(p=>p.title+(p.kp||'')+(p.subPoint||'')+(p.customSub||'')).join('')).includes(q))return false
   return true
  })
  const pgCases=paginate(filtCases,'casePg',10)

  const stageTabs=[
   ['active',`进行中（在途 ${activeCount}）`],
   ['摸底中',`摸底中 (${casesList.filter(c=>c.stage==='摸底中').length})`],
   ['现场辅导',`现场辅导 (${casesList.filter(c=>c.stage==='现场辅导').length})`],
   ['30天陪跑',`30天陪跑 (${casesList.filter(c=>c.stage==='30天陪跑').length})`],
   ['已结项',`已结项（历史归档 ${closedCases.length}）`],
   ['all',`全部 (${casesList.length})`]
  ]

  const caseContent=filtCases.length?(viewMode==='table'?`<div class="tblwrap"><table class="cms-table"><thead><tr><th>门店与城市</th><th style="width:96px">当前阶段</th><th style="width:145px">负责老师</th><th style="width:168px">辅导周期</th><th style="width:195px">核心指标变化</th><th style="width:82px">整改项</th><th style="width:82px">补训完成</th><th style="width:118px;text-align:right">操作</th></tr></thead><tbody>${pgCases.slice.map(c=>{
   const m=c.metric||{},pdcas=c.pdcas||[],doneP=pdcas.filter(x=>x.done).length,rems=caseDispatchedRems(c),doneR=rems.filter(r=>r.done).length
   const stColor=c.stage==='已结项'?'teal':c.stage==='30天陪跑'?'blue':c.stage==='现场辅导'?'orange':'gray'
   const ds=caseDueState(c),met=(m.current||0)>=(m.target||1)
   const dueBadge=ds==='overdue'?tag('已逾期','red'):ds==='soon'?tag('临期≤7天','orange'):''
   return `<tr><td><b>${esc(c.store)}</b><div class="muted" style="font-size:12px">${esc(c.city||'')} · ${esc(c.id)}</div></td><td>${tag(c.stage,stColor)}</td><td><span style="font-size:13px">${esc(c.owner)}</span></td><td><div style="font-size:12.5px">${esc(c.startDate)} ~ ${esc(c.dueDate)}</div>${dueBadge?`<div style="margin-top:3px">${dueBadge}</div>`:''}</td><td><div style="font-size:12px" class="muted">${esc(m.name||'核心指标')}</div><div><b>${m.base}${m.unit} → <span style="color:${met?'#0cad8f':'#f35d13'}">${m.current}${m.unit}</span></b> <small class="muted">/ ${m.target}${m.unit}</small> ${met?tag('已达标','teal'):''}</div></td><td><b>${doneP}/${pdcas.length}</b></td><td><b>${rems.length?doneR+'/'+rems.length:'未派发'}</b></td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${btn('openCoachCase','进入档案','arrow-right','primary slim',c.id)}</div></td></tr>`
  }).join('')}</tbody></table></div>${pgCases.barHtml}`:`<div class="catalog">${pgCases.slice.map(c=>{
   const m=c.metric||{},pdcas=c.pdcas||[],doneP=pdcas.filter(x=>x.done).length,rems=caseDispatchedRems(c),doneR=rems.filter(r=>r.done).length
   const badN=COACH_CHECKS.filter(ch=>c.checks?.[ch.k]?.bad).length
   const stColor=c.stage==='已结项'?'teal':c.stage==='30天陪跑'?'blue':c.stage==='现场辅导'?'orange':'gray'
   const ds=caseDueState(c)
   return `<section class="panel"><div class="between wrap" style="gap:6px"><div class="row" style="gap:6px">${tag(c.stage,stColor)}${tag(c.city||'','gray')}${ds==='overdue'?tag('已逾期','red'):ds==='soon'?tag('临期','orange'):''}</div><small class="muted">${esc(c.startDate)} ~ ${esc(c.dueDate)}</small></div><h3 style="margin:8px 0 4px">${esc(c.store)}</h3><p class="muted" style="font-size:12.5px;margin-bottom:10px">负责：${esc(c.owner)} · 摸底异常 ${badN} 项</p><div class="subcard" style="padding:10px 12px;margin-bottom:10px"><div class="between"><small class="muted">${esc(m.name||'核心指标')}</small><b>${m.base}${m.unit} → <span style="color:${m.current>=m.target?'#0cad8f':'#f35d13'}">${m.current}${m.unit}</span></b></div><small class="muted">目标 ${m.target}${m.unit} · 本区均值 ${m.regionAvg}${m.unit}</small></div><div class="between muted" style="font-size:12.5px;margin-bottom:10px"><span>整改达成：<b>${doneP}/${pdcas.length}</b></span><span>补训完成：<b>${rems.length?doneR+'/'+rems.length:'未派发'}</b></span></div><div class="row" style="gap:6px">${btn('openCoachCase','进入辅导档案','arrow-right','primary slim',c.id)}${btn('coachSummaryModal','复盘摘要','file-text','outline slim',c.id)}</div></section>`
  }).join('')}</div>${pgCases.barHtml}`):empty('当前筛选条件下暂无门店辅导档案',canCoachManage()?btn('newCoachCaseModal','新建门店辅导','plus','primary'):'')

  tabBody=section('30 天入店辅导台账',
   `<p class="muted" style="margin:-4px 0 12px;font-size:13px">点「进入档案」按阶段一步步推进；重辅导进这里跟 30 天，日常巡店抽查请切到「巡店随手记」。</p>`+
   `<div class="row wrap" style="gap:6px;margin-bottom:12px">${stageTabs.map(([k,l])=>btn('caseStage',l,'','chip '+(stageFilter===k?'selected':''),k)).join('')}</div>`+
   `<div class="between wrap" style="gap:8px;margin-bottom:12px"><div class="row wrap" style="gap:8px">${btn('toggleCaseMine','只看我负责的','','chip '+(mineOnly?'selected':''))}${pick('caseCity',cities,cityFilter,'城市')}${pick('caseOwner',owners,ownerFilter,'负责老师')}${pick('caseAlert',['全部','临期或逾期','已达标','未达标'],alertFilter,'达标/预警')}<form class="inlineform" data-f="caseSearch">${input('q',view.caseQ||'','搜门店、编号、老师或改进项')}<button aria-label="搜索">${ic('search')}</button></form></div><div class="row" style="gap:4px">${btn('caseView','表格','','chip '+(viewMode==='table'?'selected':''),'table')}${btn('caseView','卡片','','chip '+(viewMode==='card'?'selected':''),'card')}</div></div>`+
   caseContent
  )
 }else{
  const logCat=view.logCat||'全部'
  const logQ=norm(view.logQ||'')
  const filtLogs=coachList.filter(s=>{
   if(logCat!=='全部'&&(s.cat||'能力与话术')!==logCat)return false
   if(logQ&&!norm(s.store+s.target+s.obs+s.action+(s.kp||'')+(s.subPoint||'')+(s.customSub||'')).includes(logQ))return false
   return true
  })
  const pgLogs=paginate(filtLogs,'logPg',10)
  tabBody=section('巡店随手记（日常巡店 / 听录音 / 单人带教）',
   `<p class="muted" style="margin:-4px 0 12px;font-size:13px">随时记录一线亮点或失误，不必先建 30 天项目；若该门店有在途辅导档案，会自动归档同步。</p>`+
   `<div class="between wrap" style="gap:8px;margin-bottom:12px"><div class="row wrap" style="gap:6px">${['全部','能力与话术','运营与合规','管理与意愿'].map(c=>btn('logCat',c,'','chip '+(logCat===c?'selected':''),c)).join('')}</div><div class="row" style="gap:8px"><form class="inlineform" data-f="logSearch">${input('q',view.logQ||'','搜门店、姓名、观察或 KP')}<button aria-label="搜索">${ic('search')}</button></form>${canCoachManage()?btn('addCoachLogModal','+ 记一条观察','plus','primary slim'):''}</div></div>`+
   (pgLogs.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th>门店 / 辅导对象</th><th style="width:175px">问题分类与定位</th><th>现场观察与改进动作</th><th style="width:88px">状态</th><th style="width:130px;text-align:right">操作</th></tr></thead><tbody>${pgLogs.slice.map(s=>`<tr><td><b>${esc(s.store)}</b><div class="muted" style="font-size:12px">${esc(s.target)} · ${esc(s.date)}</div></td><td><div class="row wrap" style="gap:4px">${tag(s.cat||'能力与话术',coachCatColor(s.cat||'能力与话术'))}${s.kp?tag(s.kp,'purple'):''}</div>${s.subPoint?`<small class="muted" style="display:block;margin-top:3px">细项：${esc(s.subPoint)}</small>`:s.customSub?`<small style="display:block;margin-top:3px;color:#b45309">新问题：${esc(s.customSub)}</small>`:''}</td><td><div>${esc(s.obs)}</div><div class="muted" style="font-size:12px;margin-top:3px">改进：${esc(s.action)}</div></td><td>${tag(s.status,s.status=='优秀示范'?'teal':s.status=='待复查'?'orange':'blue')}</td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:4px">${canCoachManage()?btn('editCoachLog','编辑','pencil-line','outline slim',s.id):''}${btn('viewCoachLog','详情','eye','outline slim',s.id)}</div></td></tr>`).join('')}</tbody></table></div>${pgLogs.barHtml}`:empty('暂无符合条件的随手观察记录',canCoachManage()?btn('addCoachLogModal','+ 记一条观察','plus','primary'):''))
  )
 }

 return pageHead('门店入店辅导','重辅导走「30 天入店辅导」按阶段闭环，日常巡店走「巡店随手记」随手归档。',row(go('training','门店日常带教','award','outline'),canCoachManage()?btn('addCoachLogModal','快速记观察','notebook-pen','light'):'',canCoachManage()?btn('newCoachCaseModal','新建门店辅导','plus','primary'):''))+
 regionScopeBarHtml()+
 `<div class="case-kpi3"><section class="panel"><div class="muted">当前在途门店</div><h1>${activeCount} <small class="muted" style="font-size:14px;font-weight:500">家</small></h1><small class="muted">默认仅展示在途，历史已结项自动归档</small></section><section class="panel"><div class="muted">临期 / 逾期预警</div><h1 style="color:${warnCount?'#d94342':''}">${warnCount} <small class="muted" style="font-size:14px;font-weight:500">家</small></h1><small class="muted">30 天陪跑已逾期或 7 天内到期</small></section><section class="panel"><div class="muted">已结项达标率</div><h1 style="color:#0cad8f">${metRate}</h1><small class="muted">${closedMet} / ${closedCases.length} 家结项门店达成核心指标目标</small></section></div>`+
 `<div class="panel" style="padding:12px 16px"><div class="between wrap" style="gap:8px"><div class="row" style="gap:8px">${btn('scTab',`30 天入店辅导 (${casesList.length})`,'building-2','chip '+(scTab==='cases'?'selected':''),'cases')}${btn('scTab',`巡店随手记 (${coachList.length})`,'notebook-pen','chip '+(scTab==='logs'?'selected':''),'logs')}</div><small class="muted">${scTab==='cases'?'按门店建档跟踪 30 天过程指标与整改清单':'平时巡店听录音随手记，自动关联对应门店'}</small></div></div>`+
 tabBody
}
function collectUnadoptedSubs(kpId){
 ensureCoachData()
 const kp=(db.kps||[]).find(k=>k.id===kpId)
 const existing=new Set(kp?.subPoints||[])
 const map=new Map()
 const add=(txt,src)=>{const t=(txt||'').trim();if(!t||existing.has(t))return;const cur=map.get(t)||{text:t,count:0,stores:new Set()};cur.count++;if(src)cur.stores.add(src);map.set(t,cur)}
 ;(db.storeCases||[]).forEach(c=>(c.pdcas||[]).forEach(p=>{if(p.kp===kpId&&p.customSub)add(p.customSub,c.store)}))
 ;(db.storeCoaching||[]).forEach(s=>{if(s.kp===kpId&&s.customSub)add(s.customSub,s.store)})
 return [...map.values()].map(x=>({text:x.text,count:x.count,stores:[...x.stores]})).sort((a,b)=>b.count-a.count)
}
function caseDispatchedRems(c){
 const ids=new Set((c.pdcas||[]).flatMap(p=>p.dispatchedIds||[]))
 return (db.remedials||[]).filter(r=>ids.has(r.id))
}
function coachCatColor(cat){return cat==='能力与话术'?'purple':cat==='运营与合规'?'orange':'blue'}

const STAGE_LABELS={'摸底中':'1. 摸底诊断','现场辅导':'2. 定整改项','30天陪跑':'3. 30天陪跑','已结项':'4. 结项汇报'}
function renderCoachCaseDetail(c){
 const staff=people.map((p,idx)=>({p,idx})).filter(({p})=>p[2]===c.store&&p[1]!=='总部运营'&&p[1]!=='区域培训老师')
 const pendingDiagCount=staff.filter(({idx})=>calcReadiness(idx).val==null).length
 const rems=caseDispatchedRems(c),remDone=rems.filter(r=>r.done).length,remOpen=rems.filter(r=>!r.done)
 const pdcas=c.pdcas||[],pdDone=pdcas.filter(x=>x.done).length
 const badChecks=COACH_CHECKS.filter(ch=>c.checks?.[ch.k]?.bad)
 const logs=(db.storeCoaching||[]).filter(s=>s.caseId===c.id||s.store===c.store)
 const m=c.metric||{name:'排程试驾率',unit:'%',base:0,w2:0,current:0,target:100,regionAvg:0}
 const maxV=Math.max(m.base||0,m.w2||0,m.current||0,m.target||0,m.regionAvg||0,1)
 const delta=+(m.current-m.base).toFixed(1),met=(m.current||0)>=(m.target||1)
 const barRow=(label,val,color)=>`<div class="bar row" style="margin:6px 0"><span style="width:92px">${label}</span><div class="progress"><i style="width:${Math.min(100,Math.round(100*(val||0)/maxV))}%;background:${color}"></i></div><b style="min-width:56px;text-align:right">${val}${m.unit}</b></div>`

 const stageGuideMap={
  '摸底中':{
   txt:`<b>当前第 1 步（摸底诊断）：</b>先把下面有问题的项点成「异常 ✕」，再给「待诊断」员工发起 5 分钟诊断测，摸清问题后点右侧进入下一步定整改项。`,
   cta:canCoachManage()?btn('setCaseStage','摸底完成，去定整改项 →','','primary slim',c.id+'|现场辅导'):''
  },
  '现场辅导':{
   txt:`<b>当前第 2 步（定整改项）：</b>把这次最要紧的问题定成 1～3 条整改任务（已定 ${pdcas.length}/3 条），话术/知识类可直接点「派发线上补训」，定好后开启 30 天陪跑。`,
   cta:canCoachManage()?btn('setCaseStage','定好整改项，开始 30 天陪跑 →','','primary slim',c.id+'|30天陪跑'):''
  },
  '30天陪跑':{
   txt:`<b>当前第 3 步（30 天陪跑）：</b>每周更新一次核心指标（当前 ${m.current}${m.unit} / 目标 ${m.target}${m.unit}），盯紧整改项打勾和补训完成情况，到期或达标后点右侧结项。`,
   cta:canCoachManage()?btn('setCaseStage','完成陪跑，进入结项汇报 →','','primary slim',c.id+'|已结项'):''
  },
  '已结项':{
   txt:`<b>已结项归档：</b>下方已自动汇总 30 天前后的指标变化与整改成果，可补充店长反馈并一键复制汇报文本。`,
   cta:canCoachManage()?btn('setCaseStage','重新打开陪跑','','outline slim',c.id+'|30天陪跑'):''
  }
 }
 const guide=stageGuideMap[c.stage]||stageGuideMap['摸底中']

 const stageBar=`<div class="panel" style="padding:14px 18px"><div class="between wrap" style="gap:10px"><div class="row wrap" style="gap:8px"><b style="font-size:16px">${esc(c.store)}</b>${tag(c.city||'','gray')}<small class="muted">负责：${esc(c.owner)} · 周期 ${esc(c.startDate)} ~ ${esc(c.dueDate)}</small></div><div class="row wrap" style="gap:6px">${COACH_STAGES.map((st,i)=>{const activeIdx=COACH_STAGES.indexOf(c.stage);const cls=st===c.stage?'selected':i<activeIdx?'teal':'';return btn('setCaseStage',STAGE_LABELS[st]||st,'','chip '+cls,c.id+'|'+st)}).join('')}</div></div><div class="coach-guide-bar"><div class="coach-guide-txt">${guide.txt}</div><div class="row" style="gap:6px;flex-shrink:0">${guide.cta}</div></div></div>`

 const checkGrid=section(`01 · 门店 6 项常规体检（已标异常 ${badChecks.length} / ${COACH_CHECKS.length} · 默认正常，只点有问题的）`,`<div class="check-grid3">${COACH_CHECKS.map(ch=>{
  const st=c.checks?.[ch.k]||{bad:false,note:''}
  const converted=pdcas.some(p=>p.fromCheck===ch.k||(ch.defTitle&&p.title===ch.defTitle)||(ch.defTag&&p.tag===ch.defTag))
  return `<div class="subcard" style="border-color:${st.bad?'#f5a5a5':''};background:${st.bad?'#fff8f8':''}"><div class="between" style="gap:6px"><b style="font-size:13px">${esc(ch.label)}</b>${canCoachManage()?btn('toggleCaseCheck',st.bad?'异常 ✕':'正常 ✓','','chip '+(st.bad?'selected':''),c.id+'|'+ch.k):tag(st.bad?'异常':'正常',st.bad?'red':'teal')}</div>${st.bad?`<div style="margin-top:8px">${canCoachManage()?`<input type="text" class="check-note-inp" data-check-note="${esc(c.id)}|${esc(ch.k)}" value="${esc(st.note||'')}" placeholder="补一句具体发现了啥（选填，失焦保存）">`:`<small class="muted" style="display:block;margin-bottom:6px">${esc(st.note||'已标异常')}</small>`}<div class="between wrap" style="gap:6px;margin-top:8px">${tag(ch.cat,coachCatColor(ch.cat))}${converted?tag('已加入整改 ✓','teal'):(canCoachManage()&&pdcas.length<3?btn('checkToPdca','+ 加入整改清单','','light slim',c.id+'|'+ch.k):'')}</div></div>`:'<small class="muted" style="display:block;margin-top:6px">正常（发现问题点右上角标异常）</small>'}</div>`
 }).join('')}</div>`)

 const staffSnap=section(`02 · 门店人员诊断与薄弱项（${staff.length} 人${pendingDiagCount?` · ${pendingDiagCount} 人待诊断`:' · 全员已完成诊断'}）`,staff.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th>姓名 / 岗位</th><th style="width:96px">诊断得分</th><th>当前最弱知识点</th><th style="width:240px;text-align:right">操作</th></tr></thead><tbody>${staff.map(({p,idx})=>{
  const rdy=calcReadiness(idx)
  const weak=rdy.items.slice().sort((a,b)=>a.val-b.val)[0]
  return `<tr><td><button type="button" class="person-chip" data-a="openPerson" data-v="${idx}">${esc(p[0])}</button> <small class="muted">${esc(p[1])} · 入职 ${p[4]} 天</small></td><td>${rdy.val!=null?tag(rdy.val+' 分',rdy.val>=(db.cfg?.passScore||80)?'teal':'orange'):tag('待诊断','gray')}</td><td>${weak?`${tag(weak.kid,'purple')} <small>${esc(weak.kp.name)}（${weak.val}分）</small>`:'<small class="muted">完成 5 分钟诊断测后自动识别薄弱项</small>'}</td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${rdy.val==null?(canCoachManage()?`${btn('dispatchPersonDiag','发诊断测','send','light slim',c.id+'|'+idx)}${btn('startDiagForPerson','现场代测','gauge','outline slim',idx)}`:''):(canCoachManage()?`${btn('newRemForPerson','派补训','plus','light slim',idx)}${btn('addCoachLogModal','记观察','notebook-pen','outline slim',idx+'|'+c.id)}`:'')}</div></td></tr>`
 }).join('')}</tbody></table></div>`:'<p class="muted">该门店暂无绑定示例员工，仍可正常开展摸底与 30 天陪跑记录。</p>',
  canCoachManage()&&staff.length?btn('dispatchStoreDiag',pendingDiagCount?`一键通知 ${pendingDiagCount} 人做诊断测`:'一键全店复测诊断','gauge','light slim',c.id):''
 )

 const pdcaSec=section(`本店整改清单（已完成 ${pdDone} / ${pdcas.length} · 每次最多盯 3 件事）`,
  (pdcas.length?pdcas.map((p,idx)=>{
   const pRems=(db.remedials||[]).filter(r=>(p.dispatchedIds||[]).includes(r.id))
   const pDoneR=pRems.filter(r=>r.done).length
   const kpObj=p.kp?db.kps.find(k=>k.id===p.kp):null
   return `<div class="record" style="align-items:flex-start"><div style="flex:1"><div class="row wrap" style="gap:6px">${canCoachManage()?btn('togglePdcaDone',p.done?'✓ 已验收':'整改中','','chip '+(p.done?'selected':''),c.id+'|'+p.id):tag(p.done?'已验收':'整改中',p.done?'teal':'orange')}${tag(p.cat,coachCatColor(p.cat))}${p.cat==='能力与话术'&&p.kp?tag(p.kp,'purple'):p.tag?tag(p.tag,'gray'):''}${p.subPoint?tag('细项：'+p.subPoint,'blue'):''}${p.customSub?tag('现场新问题：'+p.customSub,'orange'):''}<b>${idx+1}. ${esc(p.title)}</b></div><div class="muted" style="margin-top:6px;font-size:13px"><b>谁来改：</b>${esc(p.owner||'门店店长')} · <b>验收日：</b>${esc(p.due||c.dueDate)}</div><div class="muted" style="margin-top:3px;font-size:13px"><b>怎么改：</b>${esc(p.action||'持续跟进')}</div>${kpObj?`<small class="muted" style="display:block;margin-top:4px">关联知识点：${esc(kpObj.id+' · '+kpObj.name)}${pRems.length?` · 线上补训已完成 ${pDoneR}/${pRems.length} 人`:''}</small>`:''}</div><div class="row" style="gap:6px">${p.cat==='能力与话术'&&p.kp&&canCoachManage()?btn('dispatchPdca',pRems.length?'追加派补训':'派发线上补训','send','light slim',c.id+'|'+p.id):''}${p.kp?btn('openKp','看知识点','arrow-up-right','outline slim',p.kp):''}</div></div>`
  }).join(''):empty('还没有定整改项','点右上角「+ 新增整改项」，或在上方摸底异常卡里点「+ 加入整改清单」')),
  canCoachManage()?(pdcas.length<3?btn('addPdcaModal','+ 新增整改项','plus','primary slim',c.id):tag('已满 3 项 · 聚焦优先','orange')):''
 )

 const followSec=`<div class="twocol">`+
  section(`30 天核心指标与周复盘`,`<div class="between wrap" style="margin-bottom:8px"><b>${esc(m.name)}</b><small class="muted">目标 ${m.target}${m.unit} · 本区均值 ${m.regionAvg}${m.unit}</small></div>${barRow('入店前基线',m.base,'#98a2b3')}${barRow('第 2 周追踪',m.w2||m.base,'#2b6fe0')}${barRow('当前最新值',m.current,met?'#0cad8f':'#f35d13')}${barRow('本区均值',m.regionAvg,'#64748b')}<div class="divider"></div><div class="between wrap" style="margin-bottom:8px"><b>线上补训完成：${rems.length?`${remDone} / ${rems.length} 人已完成`:'暂未派发'}</b>${remOpen.length&&canCoachManage()?btn('remindCaseTasks','催办未完成 ('+remOpen.length+'人)','bell','outline slim',c.id):''}</div>${(c.reviews||[]).length?(c.reviews||[]).map(rv=>`<div class="subcard" style="margin-top:8px"><div class="between"><b>${esc(rv.week)}</b><small class="muted">${esc(rv.date)} · 指标 ${rv.val}${m.unit}</small></div><p style="margin-top:4px;font-size:13px">${esc(rv.note)}</p></div>`).join(''):'<p class="muted">暂无周复盘，点右上角每周更新一次最新指标。</p>'}`,canCoachManage()?btn('addWeekReviewModal','+ 记周复盘/更新指标','plus','primary slim',c.id):'')+
  section(`门店随手观察记录 (${logs.length})`,logs.length?logs.map(s=>`<div class="record"><div><div class="row wrap" style="gap:6px">${tag(s.cat||'能力与话术',coachCatColor(s.cat||'能力与话术'))}${s.kp?tag(s.kp,'purple'):''}${s.subPoint?tag(s.subPoint,'blue'):s.customSub?tag('新问题：'+s.customSub,'orange'):''}<b>${esc(s.target)}</b><small class="muted">${esc(s.date)}</small></div><p style="margin-top:4px">${esc(s.obs)}</p><small class="muted">动作：${esc(s.action)}</small></div><div class="row" style="gap:4px">${canCoachManage()?btn('editCoachLog','编辑','pencil-line','outline slim',s.id):''}${btn('viewCoachLog','详情','eye','outline slim',s.id)}</div></div>`).join(''):'<p class="muted">巡店或听录音时点右上角「+ 记一条观察」，会自动沉淀在这里。</p>',canCoachManage()?btn('addCoachLogModal','+ 记一条观察','plus','outline slim','|'+c.id):'')+
 `</div>`

 const fold=(summary,inner)=>`<details class="coach-fold"><summary>${summary}</summary><div class="coach-fold-body">${inner}</div></details>`

 if(c.stage==='摸底中'){
  return stageBar+checkGrid+staffSnap+fold(`已加入的整改项（${pdcas.length}/3）与随手观察（${logs.length} 条）`,pdcaSec+followSec)
 }
 if(c.stage==='现场辅导'){
  return stageBar+pdcaSec+fold(`查看摸底记录：${badChecks.length} 项异常（${badChecks.map(x=>x.label).join('、')||'暂无'}）· ${staff.length} 位员工诊断`,checkGrid+staffSnap)+fold(`30 天指标与随手观察（当前 ${m.current}${m.unit} · 观察 ${logs.length} 条）`,followSec)
 }
 if(c.stage==='30天陪跑'){
  return stageBar+followSec+pdcaSec+fold(`查看入店摸底记录（${badChecks.length} 项异常 · ${staff.length} 位员工诊断）`,checkGrid+staffSnap)
 }
 const txt=buildCoachSummaryText(c)
 const closedSummary=section('结项复盘总结报告（30 天成效一页看清）',
  `<div class="case-kpi3" style="margin-bottom:14px"><div class="subcard"><small class="muted">${esc(m.name)}</small><h2 style="margin:6px 0 2px">${m.base}${m.unit} → <span style="color:${met?'#0cad8f':'#f35d13'}">${m.current}${m.unit}</span></h2><small style="color:${delta>=0?'#0cad8f':'#d94342'}">${delta>=0?'+':''}${delta}${m.unit} · 目标 ${m.target}${m.unit} ${met?'（已达标 ✓）':'（未达标）'}</small></div><div class="subcard"><small class="muted">整改项完成</small><h2 style="margin:6px 0 2px">${pdDone} / ${pdcas.length}</h2><small class="muted">门店核心整改清单验收情况</small></div><div class="subcard"><small class="muted">线上补训完成率</small><h2 style="margin:6px 0 2px">${rems.length?Math.round(100*remDone/rems.length)+'%':'—'}</h2><small class="muted">${rems.length?`${remDone} / ${rems.length} 人已完成`:'本次未派发线上补训'}</small></div></div>`+
  `<div class="twocol"><div><h4 style="margin-bottom:8px">指标变化与周复盘轨迹</h4>${barRow('入店前基线',m.base,'#98a2b3')}${barRow('第 2 周追踪',m.w2||m.base,'#2b6fe0')}${barRow('结项最终值',m.current,met?'#0cad8f':'#f35d13')}${barRow('本区均值',m.regionAvg,'#64748b')}${(c.reviews||[]).map(rv=>`<div class="subcard" style="margin-top:8px"><div class="between"><b>${esc(rv.week)}</b><small class="muted">${esc(rv.date)} · ${rv.val}${m.unit}</small></div><p style="margin-top:4px;font-size:13px">${esc(rv.note)}</p></div>`).join('')}</div><div><h4 style="margin-bottom:8px">店长 / 操盘手结项反馈</h4><form data-f="saveCoachSummary"><input type="hidden" name="caseId" value="${esc(c.id)}">${area('managerFeedback',c.managerFeedback||'','记录门店对本次 30 天辅导的真实反馈与下阶段诉求',4)}<div class="row wrap spacing">${btn('copy','一键复制汇报文本','copy','outline slim',txt)}${canCoachManage()?`<button class="primary slim">保存店长反馈</button>`:''}</div></form></div></div>`,
  met?tag('已达标结项 ✓','teal'):tag('结项归档 · 转日常跟进','orange')
 )
 return stageBar+closedSummary+fold(`历史过程明细：整改清单（${pdDone}/${pdcas.length}）· 摸底体检（${badChecks.length} 项异常）· 随手观察（${logs.length} 条）`,pdcaSec+checkGrid+staffSnap+followSec)
}

function training(){
 ensureCoachData()
 const sub=(view.trSub==='review')?'review':'courses',q=norm(view.trQ||'')
 const courses=db.classes.filter(c=>courseOwner(c)&&active(c)),pending=db.classes.filter(c=>courseOwner(c)&&!active(c)&&!c.retired),list=courses.flatMap(c=>members(c).filter(personInScope).map(i=>student(c,i))),n=list.length,passed=list.filter(p=>p.passed).length,tried=list.filter(p=>p.attempts.length),first=courses.reduce((sum,c)=>sum+members(c).filter(i=>personInScope(i)&&student(c,i).attempts[0]?.every((v,j)=>v==c.questions[j][2])).length,0)
 const sharedCount=coaching().filter(r=>r.shared).length
 const cards=[['有效场景课',courses.length+' 门'],['已完成任务',passed+' / '+n],['首考一次通过率',(tried.length?Math.round(100*first/tried.length)+'%':'—')],['待点评演练',sharedCount+' 份']]
 const tabs=[['courses',`场景课程与晨会 (${courses.length})`],['review',`学员演练点评 (${sharedCount})`]]
 let body=''
 if(sub=='courses'){
  const filt=courses.filter(c=>!q||norm(c.title+c.role+(c.kp||'')).includes(q))
  const pg=paginate(filt,'trPg',10)
  body=(pending.length?section('来源已变更 · 待复核课程',pending.map(c=>`<div class="record"><div><b>${esc(c.title)}</b><p>引用 KB-${c.k} v${c.v} · ${valid(doc(c.k))?'现为 v'+doc(c.k).v:'来源已停用'}，历史成绩已保留。</p></div>${valid(doc(c.k))&&isOwner()?btn('renewCourse','复核并复训','refresh-cw','light',c.id):go('manage','查看来源','','outline')}</div>`).join('')):'')+
  section('场景课程与 10 分钟晨会带教',`<div class="between wrap" style="margin-bottom:12px"><small class="muted">供店长/内训师每日 09:30 一键投屏晨会、抽查名单错题与跟进未完成人员</small><form class="inlineform" data-f="trSearch">${input('q',view.trQ||'','搜索课程名称或岗位')}<button aria-label="搜索">${ic('search')}</button></form></div>`+(pg.slice.length?pg.slice.map(c=>{let peopleIds=members(c).filter(personInScope),ok=peopleIds.filter(i=>student(c,i).passed).length
   return `<div class="record"><div><div class="row"><b>${esc(c.title)}</b>${tag(c.published===false?'待上架':'已上架',c.published===false?'orange':'teal')}${tag(c.role,'blue')}${c.kp?tag(c.kp,'purple'):''}${c.practice?tag('含实操','purple'):''}</div><p>KB-${c.k} v${c.v} · ${c.due} 截止 · ${ok}/${peopleIds.length} 已通过</p><div class="progress"><i style="width:${100*ok/Math.max(1,peopleIds.length)}%"></i></div></div>${row(c.published===false?'':btn('showSlide','晨会带教','circle-play','light slim',c.id+'-0'),btn('roster','名单与错题','chart-column-big','outline slim',c.id),c.published===false?tag('待上架'):ok<peopleIds.length?btn('remind','提醒未完成','bell','outline slim',c.id):peopleIds.length?tag('全员完成','teal'):tag('已收回','gray'))}</div>`}).join('')+pg.barHtml:empty('暂无匹配课程')))
 }else{
  body=section('学员提交的演练点评',coachHistory(true),go('coach','进入演练库','arrow-up-right','link blueText'))
 }
 return pageHead('门店日常带教','管理场景课程、10 分钟晨会带教与学员演练点评。',row(go('storeCoach','门店入店辅导','building-2','outline'),go('learn','学员视角','book-marked','outline'),isOwner()?btn('buildCourse','创建课程','plus','primary'):''))+
 regionScopeBarHtml()+
 `<div class="kpis">${cards.map(([k,v])=>`<section class="panel"><div class="muted">${k}</div><h1>${v}</h1></section>`).join('')}</div>`+
 `<div class="panel">${row(...tabs.map(([k,l])=>btn('trSub',l,'','chip '+(sub==k?'selected':''),k)))}</div>`+body
}

function viewCoachLog(id){
 const s=db.storeCoaching.find(x=>x.id==id)
 if(!s)return
 const kp=s.kp?db.kps.find(k=>k.id==s.kp):null
 openModal('入店辅导观察详情 · '+s.id,`<div class="row wrap spacing">${tag(s.status,s.status=='优秀示范'?'teal':s.status=='待复查'?'orange':'blue')}${tag(s.cat||'能力与话术',coachCatColor(s.cat||'能力与话术'))}${s.kp?tag(s.kp,'purple'):''}<small class="muted">${esc(s.date)} · ${esc(s.by)}</small></div><h4>${esc(s.store)} · ${esc(s.target)}</h4>${kp?`<p class="muted">主知识点：${esc(kp.id+' · '+kp.name)}${s.subPoint?' · 细项：'+esc(s.subPoint):''}${s.customSub?' · 现场新问题：'+esc(s.customSub):''}</p>`:(s.customSub?`<p class="muted">现场新问题：${esc(s.customSub)}</p>`:'')}<div class="summary spacing"><b>现场观察记录</b><p>${esc(s.obs)}</p></div><div class="speech spacing"><b>带教与改进动作</b><p>${esc(s.action)}</p></div><div class="row wrap spacing">${canCoachManage()?btn('editCoachLog','编辑','pencil-line','outline slim',s.id):''}${s.status!='优秀示范'?btn('coachLogStatus','标为已跟进','check','light slim',s.id+':已跟进'):''}${s.status!='待复查'?btn('coachLogStatus','标为待复查','clock-3','outline slim',s.id+':待复查'):''}${s.caseId?btn('openCoachCase','打开门店档案','building-2','outline slim',s.caseId):''}${s.kp?btn('openKp','查看知识点','arrow-up-right','outline slim',s.kp):''}</div>`)
}

function addCoachLogModal(arg=''){
 ensureCoachData()
 const raw=String(arg||'')
 const existing=raw.startsWith('edit:')?(db.storeCoaching||[]).find(x=>x.id===raw.slice(5)):null
 const [personIdx='',caseId='']=existing?['',existing.caseId||'']:raw.split('|')
 const p=!existing&&personIdx!==''&&people[+personIdx]?people[+personIdx]:null
 const targetCase=caseId?(db.storeCases||[]).find(c=>c.id===caseId):null
 const rdy=p?calcReadiness(+personIdx):null
 const weakKp=rdy?.items?.slice().sort((a,b)=>a.val-b.val)[0]?.kid||db.kps.find(k=>p&&k.positions.includes(p[1]))?.id||''
 const initCat=existing?.cat||'能力与话术'
 const initKp=existing?(existing.kp||''):(p?weakKp:'')
 const initSub=existing?.subPoint||''
 const initCustom=existing?.customSub||''
 const initDate=existing?.date||today()
 const initStore=existing?existing.store:(p?p[2]:(targetCase?.store||''))
 const initTarget=existing?existing.target:(p?`${p[0]}（${p[1]}）`:'')
 const allStores=[...new Set([...(db.storeCases||[]).map(c=>c.store),...people.filter(x=>x[1]!=='总部运营'&&x[1]!=='区域培训老师').map(x=>x[2])].filter(Boolean))]
 const title=existing?`编辑入店观察 · ${existing.id}`:(p?`快速记观察 · ${p[0]}`:'快速记一条入店观察')
 openModal(title,`<form data-f="addCoachLog"><input type="hidden" name="editId" value="${esc(existing?.id||'')}"><input type="hidden" name="caseId" value="${esc(caseId)}"><datalist id="coachStoreList">${allStores.map(st=>`<option value="${esc(st)}">`).join('')}</datalist><datalist id="coachTargetList">${storeStaffOptionsHtml(initStore)}</datalist><div class="twocol">${field('门店名称 *',`<input name="store" list="coachStoreList" data-k="coachLogStore" value="${esc(initStore)}" placeholder="选择或输入门店，如：上海静安体验店" autocomplete="off">`)}${field('辅导对象（姓名与岗位）*',`<input name="target" list="coachTargetList" value="${esc(initTarget)}" placeholder="选择或输入姓名与岗位，如：陈晓（零售顾问）" autocomplete="off">`)}</div><div id="coachStaffChips">${storeStaffChipsHtml(initStore,initTarget)}</div><div class="twocol">${field('观察日期 *',input('date',initDate,'','date'))}${field('结论标签',select('status',['已跟进','待复查','优秀示范'],existing?.status||'已跟进'))}</div>${field('问题类型（非知识类不强绑 KP）',`<select name="cat" data-k="coachCat">${['能力与话术','运营与合规','管理与意愿'].map(x=>`<option value="${x}" ${x===initCat?'selected':''}>${x}</option>`).join('')}</select>`)}<div id="coachKpWrap" class="modal-group" ${initCat==='能力与话术'?'':'hidden'}><div class="twocol">${field('主知识点 (KP · 选填，支持搜索)',kpSearchPickerHtml('coachLogKp',initKp,weakKp))}${field('高频易错细项（选填）',`<select name="subPoint" id="coachSubSel">${kpSubOptionsHtml(initKp,initSub)}</select>`)}</div>${field('若细项未覆盖或暂不选 KP，直接写一句「现场新问题」',input('customSub',initCustom,'例如：高架试驾前未提前说明 HAD 接管边界'))}</div>${field('现场观察记录 *',area('obs',existing?.obs||'','记录接待/交付/试驾中的亮点或失误点',3))}${field('后续带教与改进动作 *',area('action',existing?.action||'','例如：晨会 60 秒对练强化话术卡、指派复训',2))}<div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button class="primary">${existing?'保存修改':'保存并归入门店档案'}</button></div></form>`)
}
function saveCoachLog(f){
 ensureCoachData()
 if(!f.store.trim()||!f.obs.trim())return toast('请填写门店和现场观察记录')
 const store=f.store.trim()
 const matchedCase=(f.caseId&&(db.storeCases||[]).find(c=>c.id===f.caseId))||(db.storeCases||[]).find(c=>c.store===store&&c.stage!=='已结项')
 const hitP=people.find(p=>p[2]===store)
 const isCap=(f.cat||'能力与话术')==='能力与话术'
 const payload={
  caseId:matchedCase?.id||'',store,city:matchedCase?.city||hitP?.[3]||'上海',
  target:f.target.trim()||'门店员工',
  cat:f.cat||'能力与话术',kp:isCap?(f.kp||''):'',subPoint:isCap&&f.kp?(f.subPoint||''):'',customSub:isCap?(f.customSub||'').trim():'',
  date:f.date||today(),obs:f.obs.trim(),action:f.action.trim()||'持续跟进',status:f.status
 }
 if(f.editId){
  const cur=(db.storeCoaching||[]).find(x=>x.id===f.editId)
  if(cur){Object.assign(cur,payload);save();closeModal();render(true);return toast('已更新入店观察 '+cur.id)}
 }
 db.storeCoaching.unshift({
  id:'SC-'+String(db.storeCoaching.length+1).padStart(2,'0'),
  by:roles[whoAmI()][0],
  ...payload
 })
 save();closeModal();render(true);toast(matchedCase?`观察记录已保存并归入「${matchedCase.store}」档案`:'入店辅导记录已保存')
}
function newCoachCaseModal(){
 ensureCoachData()
 const stores=[...new Set(people.filter((p,i)=>p[1]!=='总部运营'&&p[1]!=='区域培训老师'&&personInScope(i)).map(p=>p[2]).filter(Boolean))]
 const defStore=stores[0]||'上海静安体验店'
 openModal('新建门店 30 天入店辅导档案',`<form data-f="saveNewCoachCase"><div class="twocol">${field('选择或输入门店 *',input('store',defStore,'如：上海静安体验店'))}${field('所在城市 *',select('city',AREAS.filter(a=>a!=='全国'),people.find(p=>p[2]===defStore)?.[3]||'上海'))}</div><div class="modal-group">${field('核心过程目标指标 *',select('metricName',['排程试驾率','试驾→锁单率','留资2H首触率','一次验车无差错率','HAD试驾质检达标率'],'排程试驾率'))}<div class="twocol">${field('入店前基线 (%)',input('base','28','','number'))}${field('30 天目标值 (%)',input('target','40','','number'))}</div>${field('同城/本区优秀店参考均值 (%)',input('regionAvg','35','','number'))}</div><div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button class="primary">创建档案并进入摸底</button></div></form>`)
}
function saveNewCoachCase(f){
 ensureCoachData()
 if(!f.store.trim())return toast('请填写门店名称')
 const id='CASE-'+String(db.storeCases.length+1).padStart(2,'0')
 const base=+f.base||25,target=+f.target||40,regionAvg=+f.regionAvg||35
 const dueDate=new Date(Date.parse(today())+30*864e5).toISOString().slice(0,10)
 const checks={};COACH_CHECKS.forEach(ch=>{checks[ch.k]={bad:false,note:''}})
 db.storeCases.unshift({id,store:f.store.trim(),city:f.city||'上海',owner:roles[whoAmI()][0],manager:'门店店长',stage:'摸底中',startDate:today(),dueDate,metric:{name:f.metricName||'排程试驾率',unit:'%',base,w2:base,current:base,target,regionAvg},checks,pdcas:[],reviews:[],managerFeedback:''})
 save();closeModal();if(view.p!=='storeCoach')return nav('storeCoach',{caseId:id});view.caseId=id;render(true);toast('已创建门店辅导档案 '+id)
}
function addPdcaModal(caseId,preset={}){
 ensureCoachData()
 const c=(db.storeCases||[]).find(x=>x.id===caseId)
 if(!c)return
 if((c.pdcas||[]).length>=3)return toast('每次入店建议最多聚焦 3 个改进项，请先完成或调整现有项')
 const cat=preset.cat||'能力与话术',kpId=preset.kp||''
 const isCap=cat==='能力与话术'
 const opsTags=COACH_OPS_TAGS[cat]||COACH_OPS_TAGS['运营与合规']
 openModal('新增门店整改项（最多 3 项，盯紧落地）',`<form data-f="saveAddPdca"><input type="hidden" name="caseId" value="${esc(caseId)}"><input type="hidden" name="fromCheck" value="${esc(preset.fromCheck||'')}">${field('问题分类（先分流，非知识类不绑 KP）*',`<select name="cat" data-k="coachCat">${['能力与话术','运营与合规','管理与意愿'].map(x=>`<option value="${x}" ${x===cat?'selected':''}>${x}</option>`).join('')}</select>`)}<div id="coachKpWrap" class="modal-group" ${isCap?'':'hidden'}><div class="twocol">${field('主知识点 (KP · 选填，支持搜索)',kpSearchPickerHtml('pdcaKp',kpId,''))}${field('高频易错细项（选填）',`<select name="subPoint" id="coachSubSel">${kpSubOptionsHtml(kpId)}</select>`)}</div>${field('若预设细项未覆盖或暂不选 KP，手写一句「现场新问题」',input('customSub','','系统会汇总给总部按频次沉淀，不卡死提交'))}</div><div id="coachTagWrap" class="modal-group" ${isCap?'hidden':''}>${field('运营 / 管理标签',`<select name="tag" id="coachTagSel">${opsTags.map(t=>`<option value="${esc(t)}" ${t===preset.tag?'selected':''}>${esc(t)}</option>`).join('')}</select>`)}</div>${field('① 要改什么问题（1 句话说清）*',input('title',preset.title||'','例如：展厅顾问把冬季续航与 20 寸轮毂口径讲准'))}<div class="twocol">${field('② 谁负责改',input('owner',preset.owner||c.manager||'门店店长'))}${field('计划哪天验收',input('due',new Date(Date.parse(today())+10*864e5).toISOString().slice(0,10),'','date'))}</div>${field('③ 具体怎么改 / 怎么验收 *',area('action',preset.action||'','例如：晨会 60 秒对练 + 抽查 3 组录音，全部过关即验收',2))}<div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button class="primary">加入门店整改清单</button></div></form>`)
}
function saveAddPdca(f){
 const c=(db.storeCases||[]).find(x=>x.id===f.caseId)
 if(!c||!f.title.trim())return toast('请填写改进目标')
 const isCap=f.cat==='能力与话术'
 c.pdcas.push({id:'PD-'+Date.now().toString(36).slice(-4),fromCheck:f.fromCheck||'',cat:f.cat,kp:isCap?(f.kp||''):'',subPoint:isCap?(f.subPoint||''):'',customSub:isCap?(f.customSub||'').trim():'',tag:isCap?'':(f.tag||''),title:f.title.trim(),owner:(f.owner||'门店店长').trim(),action:(f.action||'持续跟进').trim(),due:f.due||c.dueDate,done:false,dispatchedIds:[]})
 save();closeModal();render(true);toast('已加入门店整改清单')
}
function dispatchPdcaModal(caseId,pdcaId){
 const c=(db.storeCases||[]).find(x=>x.id===caseId),p=c?.pdcas?.find(x=>x.id===pdcaId)
 if(!c||!p||!p.kp)return
 const kp=db.kps.find(k=>k.id===p.kp)
 const staff=people.map((x,i)=>({x,i})).filter(({x})=>x[2]===c.store&&x[1]!=='总部运营'&&x[1]!=='区域培训老师')
 const pool=staff.length?staff:people.map((x,i)=>({x,i})).filter(({x,i})=>x[1]!=='总部运营'&&x[1]!=='区域培训老师'&&personInScope(i))
 openModal('一键派发补训任务 · '+p.kp,`<p class="muted" style="margin-bottom:14px">将直接向选中员工的「我的学习」下发补训任务，完成后自动回传本门店辅导档案。</p><form data-f="confirmDispatchPdca"><input type="hidden" name="caseId" value="${esc(caseId)}"><input type="hidden" name="pdcaId" value="${esc(pdcaId)}"><div class="modal-group"><div class="field"><span>选择派发对象（${esc(c.store)}）*</span><div class="checkgrid">${pool.map(({x,i})=>`<label class="chkchip"><input type="checkbox" name="dp_${i}" ${!kp||kp.positions.includes(x[1])?'checked':''}>${esc(x[0])} · ${esc(x[1])}</label>`).join('')}</div></div></div><div class="twocol">${field('截止日期',input('due',p.due||new Date(Date.parse(today())+7*864e5).toISOString().slice(0,10),'','date'))}${field('任务说明',input('reason',`[入店辅导] ${p.subPoint||p.customSub||p.title}`))}</div><div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button class="primary">确认派发补训</button></div></form>`)
}
function confirmDispatchPdca(f,formEl){
 const c=(db.storeCases||[]).find(x=>x.id===f.caseId),p=c?.pdcas?.find(x=>x.id===f.pdcaId)
 if(!c||!p)return
 const picked=[...formEl.querySelectorAll('input[name^="dp_"]:checked')].map(el=>+el.name.slice(3))
 if(!picked.length)return toast('请至少选择 1 位派发对象')
 p.dispatchedIds||=[]
 picked.forEach(idx=>{
  const id='RM-'+String(db.remedials.length+1).padStart(2,'0')
  const r={id,person:idx,kp:p.kp,src:'实操回炉',reason:(f.reason||p.title).trim(),due:f.due||today(),done:false,doneAt:''}
  r.targets=remTargets(r).filter(t=>assetCurrent(t)&&personAllows(doc(t.kb??t.k),idx))
  db.remedials.unshift(r)
  p.dispatchedIds.push(id)
  db.notices.unshift({text:`入店辅导派练 · ${p.kp} · ${r.reason}`,recipient:idx,page:'learn'})
 })
 save();closeModal();render(true);toast(`已向 ${picked.length} 人下发补训任务，可在档案实时追踪核销`)
}
function addWeekReviewModal(caseId){
 const c=(db.storeCases||[]).find(x=>x.id===caseId)
 if(!c)return
 const nextW='第 '+((c.reviews||[]).length+1)+' 次周复盘'
 openModal('记录周复盘与更新过程指标 · '+c.store,`<form data-f="saveWeekReview"><input type="hidden" name="caseId" value="${esc(caseId)}"><div class="twocol">${field('复盘节点',input('week',nextW))}${field(`最新 ${c.metric.name} (${c.metric.unit}) *`,input('val',String(c.metric.current),'','number'))}</div>${field('本周变化与下一步纠偏 *',area('note','','例如：2H首触已达标，本周重点盯试驾前 HAD 边界口头提醒',3))}<div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button class="primary">保存复盘并刷新趋势</button></div></form>`)
}
function saveWeekReview(f){
 const c=(db.storeCases||[]).find(x=>x.id===f.caseId)
 if(!c||!f.note.trim())return toast('请填写复盘内容')
 const val=+f.val
 if(!Number.isNaN(val)){
  if((c.reviews||[]).length===0)c.metric.w2=val
  c.metric.current=val
 }
 c.reviews||=[]
 c.reviews.push({week:(f.week||'周复盘').trim(),date:today(),val:c.metric.current,note:f.note.trim()})
 if(c.stage==='摸底中'||c.stage==='现场辅导')c.stage='30天陪跑'
 save();closeModal();render(true);toast('周复盘已保存，过程指标已更新')
}
function buildCoachSummaryText(c){
 const m=c.metric||{},pdcas=c.pdcas||[],doneP=pdcas.filter(x=>x.done).length,rems=caseDispatchedRems(c),doneR=rems.filter(r=>r.done).length
 const delta=+(m.current-m.base).toFixed(1)
 return `【入店辅导复盘摘要】${c.store}（${c.city}）\n周期：${c.startDate} ~ ${c.dueDate}｜阶段：${c.stage}｜负责：${c.owner}\n1. 核心指标（${m.name}）：${m.base}${m.unit} → ${m.current}${m.unit}（${delta>=0?'+':''}${delta}${m.unit}，目标 ${m.target}${m.unit}，本区均值 ${m.regionAvg}${m.unit}）\n2. 聚焦改进项（达成 ${doneP}/${pdcas.length}）：\n${pdcas.map((p,i)=>`   ${i+1}. [${p.done?'已达成':'跟进中'}][${p.cat}${p.kp?'/'+p.kp:''}] ${p.title}${p.subPoint?'（细项：'+p.subPoint+'）':p.customSub?'（新问题：'+p.customSub+'）':''}`).join('\n')||'   暂无'}\n3. 派练/补训核销：${rems.length?`${doneR}/${rems.length} 已完成`:'无派发'}\n4. 店长反馈：${c.managerFeedback||'待补充'}`
}
function coachSummaryModal(caseId){
 const c=(db.storeCases||[]).find(x=>x.id===caseId)
 if(!c)return
 const m=c.metric||{},pdcas=c.pdcas||[],doneP=pdcas.filter(x=>x.done).length,rems=caseDispatchedRems(c),doneR=rems.filter(r=>r.done).length
 const delta=+(m.current-m.base).toFixed(1),txt=buildCoachSummaryText(c)
 openModal('入店辅导复盘与结项 · '+c.store,`<div class="kpis" style="grid-template-columns:repeat(3,1fr)"><div class="subcard"><small class="muted">${esc(m.name)}</small><b>${m.base}${m.unit} → ${m.current}${m.unit}</b><small style="color:${delta>=0?'#0cad8f':'#d94342'}">${delta>=0?'+':''}${delta}${m.unit}（本区均值 ${m.regionAvg}${m.unit}）</small></div><div class="subcard"><small class="muted">整改项完成</small><b>${doneP} / ${pdcas.length}</b><small class="muted">聚焦核心项</small></div><div class="subcard"><small class="muted">派练核销率</small><b>${rems.length?Math.round(100*doneR/rems.length)+'%':'—'}</b><small class="muted">${doneR}/${rems.length} 已完成</small></div></div><form data-f="saveCoachSummary" class="spacing"><input type="hidden" name="caseId" value="${esc(c.id)}">${field('店长 / 操盘手反馈',area('managerFeedback',c.managerFeedback||'','记录门店对本次辅导的反馈与下阶段诉求',2))}<div class="row wrap spacing">${btn('copy','一键复制汇报文本','copy','outline',txt)}${canCoachManage()?`<button class="primary" name="closeIt" value="1">保存反馈并标记已结项</button>`:''}</div></form>`,true)
}
function saveCoachSummary(f){
 const c=(db.storeCases||[]).find(x=>x.id===f.caseId)
 if(!c)return
 c.managerFeedback=(f.managerFeedback||'').trim()
 c.stage='已结项'
 save();closeModal();render(true);toast('已保存店长反馈并完成结项归档')
}

function roster(id){
 const c=classOf(id)
 openModal('学习明细 · '+c.title,instructorPanel(c)+members(c).map(i=>{const p=student(c,i);return `<div class="record"><div><b>${people[i].join(' · ')}</b><p>提交 ${p.attempts.length} 次 · ${p.passed||'未通过'}</p></div>${row(learningStatus(p),canCoachManage()?btn('asPerson','体验学员视角','arrow-right','link blueText',i):'')}</div>`}).join('')+'<h3 class="spacing">首次作答分析</h3>'+c.questions.map((q,j)=>{let attempts=members(c).map(i=>student(c,i).attempts[0]).filter(Boolean),misses=attempts.filter(x=>x[j]!=q[2]);return `<div class="summary"><b>${esc(q[0])}</b><p>${attempts.length} 人作答，${misses.length} 人答错</p>${q[1].map((v,i)=>`<p>${attempts.filter(x=>x[j]==i).length} 人 · ${esc(v)} ${i==q[2]?tag('正确','teal'):''}</p>`).join('')}${misses.length?btn('trainFeedback','提交讲解改进建议','message-square-plus','outline spacing',id+'-'+j):''}</div>`}).join(''),true)
}

function courseQBlockHtml(j,q=['',['','',''],0,''],canDel=false){
 const [title,o,ans,why]=q
 return `<div class="course-q-item" data-cq-idx="${j}"><div class="divider"></div><div class="between"><b>情境题 <span class="cq-num">${j+1}</span></b>${canDel?`<button type="button" class="link err" data-a="delCourseQ" data-v="${j}">删除此题</button>`:''}</div>${field('题干 *',input('title'+j,title,'填写一个门店常见问题'))}${o.map((s,i)=>field('选项 '+'ABC'[i],input('o'+j+i,s))).join('')}${field('正确选项',select('right'+j,['A','B','C'],'ABC'[ans]))}${field('解析与依据',area('why'+j,why,'为什么这样处理？',2))}</div>`
}
function buildCourse(k,renew){
 const prev=classOf(renew),a=doc(k)||live().find(canEdit)
 if(!valid(a)||!canEdit(a))return toast('请先选择可维护的有效知识')
 const qs=prev?.questions||[['',['','',''],0,'']]
 openModal(prev?'复核新版并重新指派':'从知识创建场景必修课',`<form data-f="makeCourse"><input type="hidden" name="renew" value="${renew||''}">${field('知识依据',`<select name="k" data-k="courseDoc">${(prev?[a]:live().filter(canEdit)).map(d=>`<option data-version="${esc(d.v)}" value="${d.id}" ${d.id==a.id?'selected':''}>KB-${d.id} · ${esc(d.title)} · v${d.v}</option>`).join('')}</select>`)}<div class="summary" id="sampleSource">${esc(a.answer)}<p>${esc((a.steps||[]).join('　'))}</p></div>${field('课程名称',input('title',prev?.title||a.title))}<div class="twocol">${field('指派岗位',select('role',['全员',...ALL_POS_NAMES],prev?.role||(a.scope=='tech'?'技术专员':a.scope=='support'?'客服专员':a.positions?.[0]||'全员')))}${field('截止日期',input('due',new Date(Date.parse(today())+7*864e5).toISOString().slice(0,10),'','date'))}</div>
 <div class="field"><span>关联知识点（可多选）</span><div class="checkgrid">${db.kps.map(kp=>{const sel=(prev?.kps||(prev?.kp?[prev.kp]:a.kps||[])).includes(kp.id);return `<label class="chkchip"><input type="checkbox" name="ckp_${esc(kp.id)}" ${sel?'checked':''}>${esc(kp.id)} · ${esc(kp.name)}</label>`}).join('')}</div></div>
 <div id="courseRoster">${rosterFields(a,prev)}</div><div id="courseQsWrap" data-next-idx="${qs.length}">${qs.map((q,j)=>courseQBlockHtml(j,q,qs.length>1)).join('')}</div><div class="row spacing">${btn('addCourseQ','+ 添加情境题','plus','outline slim')}</div>
 <label class="row spacing"><input type="checkbox" name="verified">已人工核对新版本、合规红线、题目和对客口径</label><button class="primary full">${prev?'留档旧成绩并下发新版复训':'发布并指派'}</button></form>`,true)
}
function makeCourse(f){
 const a=doc(f.k),old=classOf(f.renew)
 if(!valid(a)||!f.title.trim()||!f.due||f.due<today())return toast('请检查来源、名称和截止日')
 const qIdxs=Object.keys(f).filter(k=>/^title\d+$/.test(k)).map(k=>+k.slice(5)).sort((x,y)=>x-y)
 const questions=qIdxs.map(i=>[(f['title'+i]||'').trim(),[0,1,2].map(j=>(f['o'+i+j]||'').trim()),'ABC'.indexOf(f['right'+i]),(f['why'+i]||'').trim()])
 if(!questions.length||questions.some(([q,o,k,w])=>!q||!w||o.includes('')||new Set(o).size!=3))return toast('请完整填写题目、不同的选项和解析')
 if(!f.verified)return toast('请先核对课程并勾选确认')
 if(!canEdit(a)||$('.modal select[name=k]')?.selectedOptions[0]?.dataset.version!==a.v||old&&old.k!==a.id)return toast('请重新核对来源权限和版本')
 const roster=people.map((_,i)=>i).filter(i=>f['allow'+i]&&personAllows(a,i)&&roleMatch(f.role,people[i][1]))
 if(!roster.length)return toast('没有匹配所选岗位及知识范围的学员')
 const kps=db.kps.map(kp=>kp.id).filter(id=>f['ckp_'+id])
 const c={id:Math.max(0,...db.classes.map(c=>c.id))+1,k:a.id,kp:kps[0]||'',kps,v:a.v,published:false,featured:false,material:f.material.trim(),instructor:f.instructor.trim(),roster,sourceScope:scopeOf(a),title:f.title.trim(),role:f.role,due:f.due,questions,practice:!!old?.practice,progress:{}}
 return commitWorkflow(()=>{
  if(old)old.retired=true
  db.classes.unshift(c);recordNotice('新课程已定稿待上架 · '+c.title,null,'publish')
 },()=>{nav('publish');toast('课程已定稿，请在「上架发布」确认上架')})
}
function learnLinks(a){
 const c=mine().find(x=>x.k==a.id)
 const drill=allDrills().find(s=>s.k==a.id&&availableCase(s))
 return row(drill?btn('startCoach','情景演练','messages-square','light',drill.id):'',c?btn('course','参与场景训练','award','light',c.id):'',canEdit(a)?btn('buildCourse','创建关联课程','book-marked','outline',a.id):'')
}

function learningWidget(){
 const c=pendingCourses()[0]
 const rdy=calcReadiness(db.person)
 return section('学习与就绪度 '+tag(rdy.val!=null?'就绪度 '+rdy.val+' 分':pendingCourses().length+' 门待学',rdy.val>=80?'teal':'orange'),c?btn('course',`<div><b>${esc(c.title)}</b><small>${c.questions.length} 道场景题 · ${c.due} 截止</small></div>${ic('circle-arrow-right',22)}`,'','todayCourse',c.id):`<p>当前必修课已清空，可随时进行 5 分钟诊断测或陪练。</p>`,go('learn','进入学习中心','','link subtle'),'widget')
}

/* ========== 升级版：10 分钟门店晨会带教（先藏答案 + 匿名举手投票 + 60 秒对练 + 不记分） ========== */
function huddle(cid,j=0,reveal=false){
 const c=classOf(cid)
 if(!active(c)||c.published===false||!courseOwner(c))return toast('课程未上架或版本待复核')
 const [q,o,k,why]=c.questions[j],a=doc(c.k)
 const vk=cid+'-'+j
 db.huddleVotes||={};db.huddleVotes[vk]||=[0,0,0]
 const votes=db.huddleVotes[vk]
 const totalVotes=votes.reduce((s,n)=>s+n,0)
 openModal('☀️ 门店 10 分钟晨会 · 投屏带教模式（不记个人成绩）',`<div class="meeting"><div class="between wrap">${tag(c.role+' · 第 '+(j+1)+' / '+c.questions.length+' 题','orange')}<small>现场匿名举手投票：共 ${totalVotes} 票（点选项即可 +1 计数）</small></div><h2>${esc(q)}</h2>
 ${o.map((v,i)=>`<button type="button" class="choice huddle-opt ${reveal&&i==k?'correct':''}" data-a="huddleVote" data-v="${cid}-${j}-${i}-${reveal?1:0}"><b>${'ABC'[i]}</b><span>${esc(v)}</span><small class="vote-pill">${votes[i]} 人举手${totalVotes?' ('+Math.round(100*votes[i]/totalVotes)+'%)':''}</small></button>`).join('')}
 ${reveal?`${a.redline?`<div class="redline-box"><b>⚠️ 合规红线</b><p>${esc(a.redline)}</p></div>`:''}<div class="speech"><b>标准解析与依据</b><p>${esc(why)}</p>${btn('doc','核对知识原文 · KB-'+a.id+' v'+a.v,'book-open','link blueText',a.id)}</div><div class="summary"><b>🗣️ 两人 60 秒角色对练</b><p>一人扮客户发问，另一人先核对前提条件再用自己的话复述，切勿踩红线。</p><details><summary>展开示范口语</summary><p>${esc(release(a)?.body||a.say||a.answer)}</p></details></div>`:'<p class="spacing muted">先让同事独立举手判断（点击上方选项记录现场人数），讨论各自理由后再点击下方揭晓标准答案与红线。</p>'}
 <div class="between wrap spacing">${row(j?btn('showSlide','上一题','arrow-left','outline',cid+'-'+(j-1)):'',reveal?btn('showSlide','收起讲解','rotate-ccw','outline',cid+'-'+j):btn('showSlide','揭晓答案与讲解','lightbulb','primary',cid+'-'+j+'-1'))}${j<c.questions.length-1?btn('showSlide','下一题','arrow-right','light',cid+'-'+(j+1)):btn('close','结束带教','check','light')}</div><small>仅供门店集体讨论与演练，不计入个人考分。</small></div>`,true)
}
function practiceLink(a){
 const c=mine().find(c=>c.k==a.id&&!student(c).passed)
 return c?btn('course','去练习','award','link blueText',c.id):''
}
function branchStatus(x){return x.blocked?'过期/熔断拦截':x.id?'已命中':x.clarify||x.choose?'待澄清':x.comparison?'车型对比':x.manual?'转专员':'未命中'}
