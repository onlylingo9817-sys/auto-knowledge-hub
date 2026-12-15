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
 ['总部演示账号','总部运营','总部运营中心','全国',365]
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
 ],orders:[
  {id:618,ix:1,who:'本人提车',city:'上海',note:'提车时需演示手机钥匙，核对实配轮胎。',state:'交付中',v:'3.0',done:[],events:['销售提交交接','交付已接单']},
  {id:619,ix:4,who:'单位提车',city:'杭州',note:'请核实单位资料清单，不套用个人清单。',state:'待接单',v:'3.0',done:[],events:['销售提交交接']}
 ],oid:618,focus:-1}
}
const classOf=id=>db.classes.find(c=>c.id==id)
const roleMatch=(role,pos)=>role=='全员'||pos==role||pos.includes(role)||role.includes(pos)
const members=c=>people.map((x,i)=>i).filter(i=>people[i][1]!=='总部运营'&&personAllows(doc(c.k),i)&&(!c.roster||c.roster.includes(i))&&roleMatch(c.role,people[i][1]))
const active=c=>c&&!c.retired&&allows(c.sourceScope||'staff')&&valid(doc(c.k))&&verCompatible(doc(c.k),c.v)
const student=(c,i=db.person)=>c.progress[i]||{attempts:[]}
const mine=()=>db.classes.filter(canStudy)
const pendingCourses=()=>mine().filter(c=>!student(c).passed)
const learningStatus=p=>p.passed?tag('已通过','teal'):p.exam?tag('待实操','purple'):p.attempts.length?tag('待重练','orange'):p.read?tag('学习中','blue'):tag('待学习')
const learnerControl=()=>!(isHQ()||isManager())?tag(current()[0]+' · '+current()[1],'blue'):pick('person',people.map(x=>x[0]+' · '+x[1]),current()[0]+' · '+current()[1],'切换演示学员')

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
 `<div class="zonebanner z1"><div><h1>${current()[0]}（${current()[1]}）· ${rdy.val!=null?'岗位就绪度 '+rdy.val+' 分':'待完成首次诊断测'}</h1><p>${pending?'还有 '+pending+' 门必修课待完成，':''}${myMistakes.length?'错题本有 '+myMistakes.length+' 道题待巩固。':'当前必修与错题状态良好！'}</p><div class="row">${pending?btn('course','继续必修课','circle-play','primary',pendingCourses()[0].id):btn('openDiag','开始诊断测','gauge','primary')}${myMistakes.length?btn('openMistakes','巩固错题本 ('+myMistakes.length+')','book-open','outline'):''}${canCoachManage()?go('training','入店辅导与晨会','chart-column-big','outline'):''}</div></div>${art(0)}</div>`+
 section('我的 5 维双圈能力雷达与各维度评分',`<div class="radar-grid">${renderDualRadarSvg(radar,{w:285,h:248,r:84})}${dimScoreTableHtml(radar)}</div>`+(concave.length?`<div class="warn" style="margin-top:10px">凹角预警：<b>${esc(concave.map(c=>c.label).join('、'))}</b> 理论已过关但实战开口得分偏低，建议立即开展情景演练。${go('coach','去情景演练 →','','link blueText')}</div>`:''))+
 `<div class="twocol">`+
 section('🎯 岗位就绪度与提升清单',rdy.items.length?rdy.items.map(x=>{
  const st=x.pass?tag('已过关','teal'):x.val>=65?tag('接近达标','orange'):tag('待提升','red')
  return `<div class="record"><div><div class="row">${st}<b>${esc(x.kp.id+' · '+x.kp.name)}</b></div><div class="progress"><i style="width:${x.val}%;background:${x.pass?'#0cad8f':x.val>=65?'#ed8b2d':'#d94342'}"></i></div><small class="muted">当前掌握 ${x.val} 分 / 达标线 ${x.kp.passScore} 分</small></div>${btn('openKp','学知识 / 刷题','arrow-up-right','outline slim',x.kid)}</div>`
 }).join(''):empty('尚未进行岗位诊断测','5 分钟按当前岗位与车系抽题，生成个人薄弱项提升清单',btn('openDiag','立即诊断测','gauge','primary')),btn('openDiag','重新诊断','refresh-cw','link blueText'))+
 section('📕 我的错题本与金牌话术',myMistakes.length?myMistakes.map(m=>{
  const dq=db.diagQuestions.find(x=>x.id==m.qid),a=doc(m.kb)
  if(!dq||!questionFor(dq,m.kp)||dq.kb!==m.kb)return tag("依据待复核")
  return `<div class="record"><div><div class="row">${tag(m.kp,'purple')}${tag('未巩固','red')}<b>${esc(dq?.q||'知识点错题')}</b></div>${a?.say?`<p class="tipinline">💬 金牌话术：${esc(a.say)}</p>`:''}</div><div class="row">${btn('openMistakes','重练巩固','check','light slim')}${a?btn('doc','查原文','book-open','link blueText',a.id):''}</div></div>`
 }).join(''):empty('错题本已清空 🎉','继续保持！诊断测或测验中答错的题目会自动沉淀于此'),myMistakes.length?btn('openMistakes','一键逐题巩固','circle-play','link blueText'):'')+
 `</div>`+
 pendingRemedials()+
 section('📋 我的学习项目（报名 / 签到 / 结业）',myProjs.length?myProjs.map(p=>{
  const en=db.enrollments.find(e=>e.projId==p.id&&e.person==db.person)
  return `<div class="record"><div><div class="row">${en?statusTag(en.grad?'已闭环':en.status):tag('开放报名','blue')}<b>${esc(p.name)}</b>${p.hasOffline?tag('含线下班次','purple'):''}</div><p class="muted">业务目标：${esc(p.goal.name)}（目标 ${p.goal.target}${p.goal.unit}） · 截止 ${esc(p.due)}${en?.cls?' · 分班：'+esc(en.cls):''}${en?.score!=null?' · 成绩 '+en.score+' 分':''}</p></div><div class="row">${learnerEnrollment(en,p)}</div></div>`
 }).join(''):empty('当前岗位暂无进行中的学习项目'))+
 section('📚 我的场景必修课',mine().map(c=>{const p=student(c);return `<div class="record"><div>${row(learningStatus(p),'<b>'+esc(c.title)+'</b>',c.kp?tag(c.kp,'purple'):'')}<p>${c.role} · ${c.questions.length} 道题${c.practice?' + 模拟交付实操':''} · KB-${c.k} v${c.v} · ${c.due} 截止 ${!p.passed&&today()>c.due?tag('已逾期','red'):''}</p></div>${btn('course',p.passed?'复习':p.exam?'去实操':p.attempts.length?'错题重练':'开始学习','book-open','light',c.id)}</div>`}).join('')||empty('暂无必修课'))+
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
 },()=>{
  render(true);toast(!p.exam?'请查看解析，重新回答错题':p.passed?'课程已通过，学习记录已更新':'答题通过，请继续完成实操')
  if(p.exam&&c.practice)$('[data-a="practice"]')?.scrollIntoView({block:'center'})
 })
}

function training(){
 const sub=view.trSub||'courses',q=norm(view.trQ||'')
 const courses=db.classes.filter(c=>courseOwner(c)&&active(c)),pending=db.classes.filter(c=>courseOwner(c)&&!active(c)&&!c.retired),list=courses.flatMap(c=>members(c).map(i=>student(c,i))),n=list.length,passed=list.filter(p=>p.passed).length,tried=list.filter(p=>p.attempts.length),first=courses.reduce((sum,c)=>sum+members(c).filter(i=>{const a=student(c,i).attempts[0];return a&&a.every((v,j)=>v==c.questions[j][2])}).length,0)
 const cards=[['有效场景课',courses.length+' 门'],['已完成任务',passed+' / '+n],['首次答题全对',tried.length?Math.round(100*first/tried.length)+'%':'—'],['入店辅导记录',db.storeCoaching.length+' 条']]
 const tabs=[['courses',`场景课程与晨会 (${courses.length})`],['store',`入店辅导工单 (${db.storeCoaching.length})`],['review',`学员演练点评 (${coaching().filter(r=>r.shared).length})`]]
 let body=''
 if(sub=='courses'){
  const filt=courses.filter(c=>!q||norm(c.title+c.role+(c.kp||'')).includes(q))
  const pg=paginate(filt,'trPg',10)
  body=(pending.length?section('来源已变更 · 待复核课程',pending.map(c=>`<div class="record"><div><b>${esc(c.title)}</b><p>引用 KB-${c.k} v${c.v} · ${valid(doc(c.k))?'现为 v'+doc(c.k).v:'来源已停用'}，历史成绩已保留。</p></div>${valid(doc(c.k))&&isOwner()?btn('renewCourse','复核并复训','refresh-cw','light',c.id):go('manage','查看来源','','outline')}</div>`).join('')):'')+
  section('场景课程与 10 分钟晨会带教',`<div class="between wrap" style="margin-bottom:12px"><small class="muted">支持一键投屏晨会、名单错题统计与上架状态切换</small><form class="inlineform" data-f="trSearch">${input('q',view.trQ||'','搜索课程名称或岗位')}<button aria-label="搜索">${ic('search')}</button></form></div>`+(pg.slice.length?pg.slice.map(c=>{let peopleIds=members(c),ok=peopleIds.filter(i=>student(c,i).passed).length
   return `<div class="record"><div><div class="row"><b>${esc(c.title)}</b>${tag(c.published===false?'待上架':'已上架',c.published===false?'orange':'teal')}${tag(c.role,'blue')}${c.kp?tag(c.kp,'purple'):''}${c.practice?tag('含实操','purple'):''}</div><p>KB-${c.k} v${c.v} · ${c.due} 截止 · ${ok}/${peopleIds.length} 已通过</p><div class="progress"><i style="width:${100*ok/Math.max(1,peopleIds.length)}%"></i></div></div>${row(c.published===false?'':btn('showSlide','晨会带教','circle-play','light slim',c.id+'-0'),btn('roster','名单与错题','chart-column-big','outline slim',c.id),c.published===false?tag('待上架'):ok<peopleIds.length?btn('remind','提醒未完成','bell','outline slim',c.id):peopleIds.length?tag('全员完成','teal'):tag('已收回','gray'))}</div>`}).join('')+pg.barHtml:empty('暂无匹配课程')))
 }else if(sub=='store'){
  const filt=db.storeCoaching.filter(s=>!q||norm(s.store+s.target+s.obs+s.action+s.kp).includes(q))
  const pg=paginate(filt,'trPg',10)
  body=section('入店辅导工单',`<div class="between wrap" style="margin-bottom:12px"><form class="inlineform" data-f="trSearch">${input('q',view.trQ||'','搜索门店、辅导对象或观察记录')}<button aria-label="搜索">${ic('search')}</button></form>${canCoachManage()?btn('addCoachLogModal','新建入店辅导','plus','primary slim'):''}</div>`+(pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th>门店 / 辅导对象</th><th style="width:95px">关联 KP</th><th>现场观察与改进动作</th><th style="width:95px">状态</th><th style="width:110px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(s=>`<tr><td><b>${esc(s.store)}</b><div class="muted" style="font-size:12px">${esc(s.target)} · ${esc(s.date)}</div></td><td>${tag(s.kp,'purple')}</td><td><div>${esc(s.obs)}</div><div class="muted" style="font-size:12px;margin-top:3px">改进：${esc(s.action)}</div></td><td>${tag(s.status,s.status=='优秀示范'?'teal':s.status=='待复查'?'orange':'blue')}</td><td style="text-align:right">${btn('viewCoachLog','详情','eye','outline slim',s.id)}</td></tr>`).join('')}</tbody></table></div>${pg.barHtml}`:empty('暂无入店辅导记录')))
 }else{
  body=section('学员提交的演练点评',coachHistory(true),go('coach','进入演练库','arrow-up-right','link blueText'))
 }
 return pageHead('入店辅导与晨会','管理场景课程、10 分钟晨会带教、入店辅导与演练点评。',row(go('learn','学员视角','book-marked','outline'),canCoachManage()?btn('addCoachLogModal','录入店辅导','notebook-pen','light'):'',isOwner()?btn('buildCourse','创建课程','plus','primary'):''))+
 `<div class="kpis">${cards.map(([k,v])=>`<section class="panel"><div class="muted">${k}</div><h1>${v}</h1></section>`).join('')}</div>`+
 `<div class="panel">${row(...tabs.map(([k,l])=>btn('trSub',l,'','chip '+(sub==k?'selected':''),k)))}</div>`+body
}

function viewCoachLog(id){
 const s=db.storeCoaching.find(x=>x.id==id)
 if(!s)return
 const kp=db.kps.find(k=>k.id==s.kp)
 openModal('入店辅导详情 · '+s.id,`<div class="row spacing">${tag(s.status,s.status=='优秀示范'?'teal':s.status=='待复查'?'orange':'blue')}${tag(s.kp,'purple')}<small class="muted">${esc(s.date)} · ${esc(s.by)}</small></div><h4>${esc(s.store)} · ${esc(s.target)}</h4>${kp?`<p class="muted">关联知识点：${esc(kp.id+' · '+kp.name)}</p>`:''}<div class="summary spacing"><b>现场观察记录</b><p>${esc(s.obs)}</p></div><div class="speech spacing"><b>带教与改进动作</b><p>${esc(s.action)}</p></div><div class="row spacing">${s.status!='优秀示范'?btn('coachLogStatus','标为已跟进','check','light slim',s.id+':已跟进'):''}${s.status!='待复查'?btn('coachLogStatus','标为待复查','clock-3','outline slim',s.id+':待复查'):''}${btn('openKp','查看关联知识点','arrow-up-right','outline slim',s.kp)}</div>`)
}

function addCoachLogModal(){
 openModal('录入入店辅导记录',`<form data-f="addCoachLog">${field('门店名称 *',input('store','上海静安体验店'))}${field('辅导对象（姓名与岗位）*',input('target','陈晓（零售顾问）'))}${field('关联知识点 (KP)',`<select name="kp">${db.kps.map(k=>`<option value="${k.id}">${k.id} · ${esc(k.name)}</option>`).join('')}</select>`)}${field('现场观察记录 *',area('obs','','记录接待/交付/试驾中的亮点或失误点',3))}${field('后续带教与改进动作 *',area('action','','例如：晨会 60 秒对练强化话术卡、指派复训',2))}${field('结论标签',select('status',['已跟进','待复查','优秀示范'],'已跟进'))}<button class="primary full spacing">保存辅导记录</button></form>`)
}
function saveCoachLog(f){
 if(!f.store.trim()||!f.obs.trim())return toast('请填写门店和现场观察记录')
 db.storeCoaching.unshift({id:'SC-'+String(db.storeCoaching.length+1).padStart(2,'0'),store:f.store.trim(),by:roles[whoAmI()][0],target:f.target.trim()||'门店员工',kp:f.kp,date:today(),obs:f.obs.trim(),action:f.action.trim()||'持续跟进',status:f.status})
 save();closeModal();render(true);toast('入店辅导记录已保存')
}

function roster(id){
 const c=classOf(id)
 openModal('学习明细 · '+c.title,instructorPanel(c)+members(c).map(i=>{const p=student(c,i);return `<div class="record"><div><b>${people[i].join(' · ')}</b><p>提交 ${p.attempts.length} 次 · ${p.passed||'未通过'}</p></div>${row(learningStatus(p),canCoachManage()?btn('asPerson','体验学员视角','arrow-right','link blueText',i):'')}</div>`}).join('')+'<h3 class="spacing">首次作答分析</h3>'+c.questions.map((q,j)=>{let attempts=members(c).map(i=>student(c,i).attempts[0]).filter(Boolean),misses=attempts.filter(x=>x[j]!=q[2]);return `<div class="summary"><b>${esc(q[0])}</b><p>${attempts.length} 人作答，${misses.length} 人答错</p>${q[1].map((v,i)=>`<p>${attempts.filter(x=>x[j]==i).length} 人 · ${esc(v)} ${i==q[2]?tag('正确','teal'):''}</p>`).join('')}${misses.length?btn('trainFeedback','提交讲解改进建议','message-square-plus','outline spacing',id+'-'+j):''}</div>`}).join(''),true)
}

function buildCourse(k,renew){
 const prev=classOf(renew),a=doc(k)||live().find(canEdit)
 if(!valid(a)||!canEdit(a))return toast('请先选择可维护的有效知识')
 const qs=prev?.questions||[['',['','',''],0,'']]
 openModal(prev?'复核新版并重新指派':'从知识创建场景必修课',`<form data-f="makeCourse"><input type="hidden" name="renew" value="${renew||''}">${field('知识依据',`<select name="k" data-k="courseDoc">${(prev?[a]:live().filter(canEdit)).map(d=>`<option data-version="${esc(d.v)}" value="${d.id}" ${d.id==a.id?'selected':''}>KB-${d.id} · ${esc(d.title)} · v${d.v}</option>`).join('')}</select>`)}<div class="summary" id="sampleSource">${esc(a.answer)}<p>${esc((a.steps||[]).join('　'))}</p></div>${field('课程名称',input('title',prev?.title||a.title))}<div class="twocol">${field('指派岗位',select('role',['全员',...ALL_POS_NAMES],prev?.role||(a.scope=='tech'?'技术专员':a.scope=='support'?'客服专员':a.positions?.[0]||'全员')))}${field('截止日期',input('due',new Date(Date.parse(today())+7*864e5).toISOString().slice(0,10),'','date'))}</div>
 <div class="field"><span>关联知识点（可多选）</span><div class="checkgrid">${db.kps.map(kp=>{const sel=(prev?.kps||(prev?.kp?[prev.kp]:a.kps||[])).includes(kp.id);return `<label class="chkchip"><input type="checkbox" name="ckp_${esc(kp.id)}" ${sel?'checked':''}>${esc(kp.id)} · ${esc(kp.name)}</label>`}).join('')}</div></div>
 <div id="courseRoster">${rosterFields(a,prev)}</div>${qs.map(([title,o,ans,why],j)=>`<div class="divider"></div>${field('情境题 '+(j+1),input('title'+j,title,'填写一个门店常见问题'))}${o.map((s,i)=>field('选项 '+'ABC'[i],input('o'+j+i,s))).join('')}${field('正确选项',select('right'+j,['A','B','C'],'ABC'[ans]))}${field('解析与依据',area('why'+j,why,'为什么这样处理？',2))}`).join('')}
 <label class="row spacing"><input type="checkbox" name="verified">已人工核对新版本、合规红线、题目和对客口径</label><button class="primary full">${prev?'留档旧成绩并下发新版复训':'发布并指派'}</button></form>`,true)
}
function makeCourse(f){
 const a=doc(f.k),old=classOf(f.renew)
 if(!valid(a)||!f.title.trim()||!f.due||f.due<today())return toast('请检查来源、名称和截止日')
 const questions=(old?.questions||[1]).map((_,i)=>[f['title'+i].trim(),[0,1,2].map(j=>f['o'+i+j].trim()),'ABC'.indexOf(f['right'+i]),f['why'+i].trim()])
 if(questions.some(([q,o,k,w])=>!q||!w||o.includes('')||new Set(o).size!=3))return toast('请完整填写题目、不同的选项和解析')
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
