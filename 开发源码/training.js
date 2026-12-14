const people=[['陈晓','销售'],['林悦','交付'],['周航','服务'],['顾宁','销售'],['许工','技术'],['林清','客服']]
const current=()=>people[db.person]
function initialOps(){
 return {person:0,classes:[
 {id:1,k:101,v:'2.1',title:'展厅接待 · SU7 续航怎么讲',role:'全员',due:'2026-12-18',questions:[
 ['客户说「SU7 Pro 能跑多远？」第一步怎么做？',['确认是第一代还是新一代，再核对轮胎','直接回答 902 km','按提车日期判断代际'],0,'同名配置跨代参数不同，先识别适用的参数表。'],
 ['客户选装了其他尺寸轮毂，能承诺 902 km 吗？',['可以，所有 Pro 都相同','不承诺，核对具体配置和工况','直接套用标准版参数'],1,'19 英寸钻石轮毂长续航胎有对应条件，标称续航也不等于实际里程。']],progress:{1:{read:true,attempts:[[1,1],[0,1]],passed:'2026-12-13'},2:{read:true,attempts:[[0,0]]}}},
 {id:2,k:102,v:'3.0',title:'交付实操 · 验车与异常处理',role:'全员',practice:true,due:'2026-12-17',questions:[['随车附件和清单不一致，如何处理？',['先签收再查','只在聊天里提醒','记录异常并暂停签收，复核解决结果'],2,'有异议时先登记并跟进，只在确认无误后完成交付。']],progress:{}},
 {id:3,k:103,v:'1.2',title:'服务接待 · OTA 推送答疑',role:'服务',due:'2026-12-18',questions:[['某车还未收到升级通知，应该怎么回应？',['承诺周五收到','核对代际、配置和软件版本，查对应官方通知','只看同车型的社交平台截图'],1,'功能发布和该车实际收到推送是两件事。']],progress:{}},
 {id:4,k:106,v:'2.3',title:'交车带教 · 手机钥匙开通',role:'交付',due:'2026-12-15',questions:[['需要验证身份时谁来操作？',['车主本人','专员代收验证码','让同行人员代办'],0,'车主在本人设备上完成操作。']],progress:{}}
 ],orders:[{id:618,ix:1,who:'本人提车',city:'上海',note:'提车时需演示手机钥匙，核对实配轮胎。',state:'交付中',v:'3.0',done:[],events:['销售提交交接','交付已接单']},{id:619,ix:4,who:'单位提车',city:'杭州',note:'请核实单位资料清单，不套用个人清单。',state:'待接单',v:'3.0',done:[],events:['销售提交交接']}],oid:618,focus:-1}
}
const classOf=id=>db.classes.find(c=>c.id==id)
const members=c=>people.map((x,i)=>i).filter(i=>personAllows(doc(c.k),i)&&(!c.roster||c.roster.includes(i))&&(c.role=='全员'||people[i][1]==c.role))
const active=c=>c&&!c.retired&&allows(c.sourceScope||'staff')&&valid(doc(c.k))&&doc(c.k).v==c.v
const student=(c,i=db.person)=>c.progress[i]||{attempts:[]}
const mine=()=>db.classes.filter(c=>active(c)&&members(c).includes(db.person))
const pendingCourses=()=>mine().filter(c=>!student(c).passed)
const learningStatus=p=>p.passed?tag('已通过','teal'):p.exam?tag('待实操','purple'):p.attempts.length?tag('待重练','orange'):p.read?tag('学习中','blue'):tag('待学习')
const learnerControl=()=>!isHQ()?tag(current().join(' · '),'blue'):pick('person',people.slice(0,4).map(x=>x.join(' · ')),current().join(' · '),'切换演示学员')
function learning(){
 const count=mine().length,pending=pendingCourses().length
 return pageHead('我的学习','仅显示当前学员有权学习的有效课程。旧版成绩可在学习档案查看。',row(learnerControl(),go('coach','接待陪练','messages-square','primary')))+
 `<div class="zonebanner z1"><div><h1>${current()[0]}，已通过 ${count-pending} / ${count} 门</h1><p>${pending?'还有 '+pending+' 门必修课，完成场景题后可回到工作现场。':'当前学习任务已完成，可回看知识或换个岗位体验。'}</p>${pending?btn('course','继续学习','circle-play','primary',pendingCourses()[0].id):isOwner()?go('training','查看培训管理','chart-column-big','outline'):go('lib','继续查阅','book-open','outline')}</div>${art(0)}</div>`+
 section('我的必修课',mine().map(c=>{const p=student(c);return `<div class="record"><div>${row(learningStatus(p),'<b>'+esc(c.title)+'</b>')}<p>${c.role} · ${c.questions.length} 道题${c.practice?' + 实操':''} · KB-${c.k} v${c.v} · ${c.due} 截止 ${!p.passed&&today()>c.due?tag('已逾期','red'):''}</p></div>${btn('course',p.passed?'复习':p.exam?'去实操':p.attempts.length?'错题重练':'开始学习','book-open','light',c.id)}</div>`}).join('')||empty('暂无必修课'))+
 section('学习档案',db.classes.filter(c=>canRead(doc(c.k))&&allows(c.sourceScope||'staff')&&members(c).includes(db.person)&&(c.progress[db.person]?.passed||!active(c)&&c.progress[db.person])).map(c=>`<div class="record"><div><b>${esc(c.title)} · v${c.v}</b><p>${student(c).attempts.length} 次作答 · ${student(c).passed||'未通过'}</p></div>${active(c)?tag('当前有效','teal'):tag('历史版本')}</div>`).join('')||'<p>完成的课程与历史记录会保存在这里。</p>')
}
function coursePage(){
 const c=classOf(view.id)
 if(!active(c)||!members(c).includes(db.person))return empty('当前学员或版本已变化','请重新查看学习任务。',go('learn','我的学习','','primary'))
 const a=doc(c.k),p=student(c),last=p.attempts.at(-1),score=last?.filter((x,j)=>x==c.questions[j][2]).length||0
 const brief=section('01　阅读依据',`<h2>${esc(a.title)}</h2><div class="summary">${esc(a.answer)}</div>${steps(a)}${richRead(a,'course',roleAt(db.person))}${c.material?`<div class="privateHandout">${row(ic('shield-check'),'<b>限定讲义</b>',tag('仅本期指派学员','purple'))}<p class="pre">${esc(c.material)}</p><small>${current().join(' · ')}　·　仅供培训，不得外传</small></div>`:''}${row(btn('doc','查看完整原文','book-open','outline',a.id),!p.read?btn('readCourse','已读，开始答题','check','primary',c.id):tag('已读','teal'))}`)
 const test=section('02　场景判断',!p.read?'<p class="muted">请先读完知识，确认已读后解锁题目。</p>':`<form data-f="quiz">${c.questions.map(([title,opts,right,why],j)=>`<div class="question"><h4>${j+1}. ${esc(title)}</h4>${opts.map((o,k)=>`<label class="choice ${last&&last[j]==k?(k==right?'correct':'incorrect'):''}"><input type="radio" name="q${j}" value="${k}" ${p.exam||last?.[j]==right?'disabled':''} ${last?.[j]==k?'checked':''}>${esc(o)}</label>`).join('')}${last?`<p class="explain">${last[j]==right?'回答正确':'上次选择有误'} · ${esc(why)}</p>`:''}</div>`).join('')}${!p.exam?`<button class="primary">${last?'重新提交错题':'提交答案'}</button>`:tag('已全部答对','teal')}</form>`)
 return pageHead(esc(c.title),`${current().join(' · ')}　/　KB-${c.k} v${c.v}　/　${c.due} 截止`,learningStatus(p))+
 `<div class="split"><div class="column">${brief}${test}${c.practice?section('03　交付实操',`<p>在独立训练单内完成验车、处理附件异常并勾选清单。不会影响业务单。</p>${p.exam&&!p.passed?btn('practice','打开训练清单','clipboard-check','primary spacing',c.id):tag(p.passed?'实操已通过':'答题全对后解锁',p.passed?'teal':'gray')}`):''}</div><div class="column">${section('本次要求',`<p>${c.questions.length} 道场景题全部正确${c.practice?'，并独立完成一次模拟交付':''}。答错可查原文并重试，保留首次作答。</p><div class="divider"></div>${last?'<h3>最近成绩　'+score+' / '+c.questions.length+'</h3><p>已提交 '+p.attempts.length+' 次</p>':''}${p.passed?'<div class="speech">已于 '+p.passed+' 通过</div>':''}${row(go('learn','学习记录','award','light'),btn('fb','反馈内容','message-square-plus','outline',c.k))}`)}</div></div>`
}
function quiz(f){
 const c=classOf(view.id),p=student(c),last=p.attempts.at(-1)||[]
 const result=c.questions.map((q,i)=>last[i]===q[2]?last[i]:f['q'+i]==null?-1:+f['q'+i])
 if(result.includes(-1))return toast('还有题目没有作答')
 p.attempts.push(result);p.exam=result.every((v,i)=>v==c.questions[i][2])
 if(p.exam&&!c.practice)p.passed=today()
 save();render(true);toast(!p.exam?'请查看解析，重新回答错题':p.passed?'课程已通过，学习记录已更新':'答题通过，请继续完成实操')
 if(p.exam&&c.practice)$('[data-a="practice"]')?.scrollIntoView({block:'center'})
}
function training(){
 const courses=db.classes.filter(c=>courseOwner(c)&&active(c)),pending=db.classes.filter(c=>courseOwner(c)&&!active(c)&&!c.retired),list=courses.flatMap(c=>members(c).map(i=>student(c,i))),n=list.length,passed=list.filter(p=>p.passed).length,tried=list.filter(p=>p.attempts.length),first=courses.reduce((sum,c)=>sum+members(c).filter(i=>{const a=student(c,i).attempts[0];return a&&a.every((v,j)=>v==c.questions[j][2])}).length,0)
 const cards=[['有效课程',courses.length+' 门'],['已完成任务',passed+' / '+n],['首次答题全对',tried.length?Math.round(100*first/tried.length)+'%':'—'],['版本待复核',pending.length+' 门']]
 return pageHead('培训管理','课程绑定知识版本，统计仅包含当前有效的指派。首次全对按已答题人次统计。',row(go('learn','学员视角','book-marked','outline'),btn('buildCourse','创建课程','plus','primary')))+
 `<div class="kpis">${cards.map(([k,v])=>`<section class="panel"><div class="muted">${k}</div><h1>${v}</h1></section>`).join('')}</div>`+
 (pending.length?section('来源已变更 · 已暂停旧题',pending.map(c=>`<div class="record"><div><b>${esc(c.title)}</b><p>引用 v${c.v} · ${valid(doc(c.k))?'现为 v'+doc(c.k).v:'来源已停用'}，保留旧成绩。</p></div>${valid(doc(c.k))?btn('renewCourse','复核并复训','refresh-cw','light',c.id):go('manage','查看来源','','outline')}</div>`).join('')):'')+
 section('课程与完成情况',courses.map(c=>{let peopleIds=members(c),ok=peopleIds.filter(i=>student(c,i).passed).length
 return `<div class="record"><div><div class="row"><b>${esc(c.title)}</b>${tag(c.role,'blue')}${c.practice?tag('含实操','purple'):''}${c.material?tag('限定讲义','purple'):''}</div><p>KB-${c.k} v${c.v} · ${c.due} 截止 · ${ok}/${peopleIds.length} 已通过</p><div class="progress"><i style="width:${100*ok/Math.max(1,peopleIds.length)}%"></i></div></div>${row(btn('showSlide','晨会带教','circle-play','link blueText',c.id+'-0'),btn('roster','名单与错题','chart-column-big','outline',c.id),ok<peopleIds.length?btn('remind','提醒未完成','bell','light',c.id):peopleIds.length?tag('全员完成','teal'):tag('已收回','gray'))}</div>`}).join('')||empty('暂无生效课程'))+
 (isHQ()?section('店长点评 · 接待陪练',coachHistory(true),go('coach','进入练习库','arrow-up-right','link blueText')):'')+
 section('知识与培训联动',`<p>在文章底部或审核窗口选择「转为培训」，带入版本与原文。来源更新后，旧课暂停，培训负责人需要复核原题与解析再下发。学员完成新版后可在学习档案查阅旧成绩。</p>`)
}
function roster(id){
 const c=classOf(id)
 openModal('学习明细 · '+c.title,instructorPanel(c)+members(c).map(i=>{const p=student(c,i);return `<div class="record"><div><b>${people[i].join(' · ')}</b><p>提交 ${p.attempts.length} 次 · ${p.passed||'未通过'}</p></div>${row(learningStatus(p),isHQ()&&i<4?btn('asPerson','体验学员视角','arrow-right','link blueText',i):'')}</div>`}).join('')+'<h3 class="spacing">首次作答分析</h3>'+c.questions.map((q,j)=>{let attempts=members(c).map(i=>student(c,i).attempts[0]).filter(Boolean),misses=attempts.filter(x=>x[j]!=q[2]);return `<div class="summary"><b>${esc(q[0])}</b><p>${attempts.length} 人作答，${misses.length} 人答错</p>${q[1].map((v,i)=>`<p>${attempts.filter(x=>x[j]==i).length} 人 · ${esc(v)} ${i==q[2]?tag('正确','teal'):''}</p>`).join('')}${misses.length?btn('trainFeedback','提交讲解改进建议','message-square-plus','outline spacing',id+'-'+j):''}</div>`}).join(''),true)
}
function buildCourse(k,renew){
 const prev=classOf(renew),a=doc(k)||live().find(canEdit)
 if(!valid(a)||!canEdit(a))return toast('请先选择可维护的有效知识')
 const qs=prev?.questions||[['',['','',''],0,'']]
 openModal(prev?'复核新版并重新指派':'从知识创建必修课',`<form data-f="makeCourse"><input type="hidden" name="renew" value="${renew||''}">${field('知识依据',`<select name="k" data-k="courseDoc">${(prev?[a]:live().filter(canEdit)).map(d=>`<option value="${d.id}" ${d.id==a.id?'selected':''}>${esc(d.title)} · v${d.v}</option>`).join('')}</select>`)}<div class="summary" id="sampleSource">${esc(a.answer)}<p>${esc(a.steps.join('　'))}</p></div>${field('课程名称',input('title',prev?.title||a.title))}<div class="twocol">${field('指派岗位',select('role',['全员',...depts.slice(0,3),'技术','客服'],prev?.role||(a.scope=='tech'?'技术':a.scope=='support'?'客服':a.scope=='joint'?'全员':depts[a.d])))}${field('截止日期',input('due',new Date(Date.parse(today())+7*864e5).toISOString().slice(0,10),'','date'))}</div>
 <div id="courseRoster">${rosterFields(a,prev)}</div>${qs.map(([title,o,ans,why],j)=>`<div class="divider"></div>${field('情境题 '+(j+1),input('title'+j,title,'填写一个门店常见问题'))}${o.map((s,i)=>field('选项 '+'ABC'[i],input('o'+j+i,s))).join('')}${field('正确选项',select('right'+j,['A','B','C'],'ABC'[ans]))}${field('解析与依据',area('why'+j,why,'为什么这样处理？',2))}`).join('')}
 <label class="row spacing"><input type="checkbox" name="verified">已人工核对新版本、题目和对客口径</label><button class="primary full">${prev?'下发新版复训':'发布并指派'}</button></form>`,true)
}
function makeCourse(f){
 const a=doc(f.k),old=classOf(f.renew)
 if(!valid(a)||!f.title.trim()||!f.due||f.due<today())return toast('请检查来源、名称和截止日')
 const questions=(old?.questions||[1]).map((_,i)=>[f['title'+i].trim(),[0,1,2].map(j=>f['o'+i+j].trim()),'ABC'.indexOf(f['right'+i]),f['why'+i].trim()])
 if(questions.some(([q,o,k,w])=>!q||!w||o.includes('')||new Set(o).size!=3))return toast('请完整填写题目、不同的选项和解析')
 if(!f.verified)return toast('请先核对课程并勾选确认')
 if(!canEdit(a))return toast('当前身份无法指派该来源')
 const roster=people.map((_,i)=>i).filter(i=>f['allow'+i]&&personAllows(a,i)&&(f.role=='全员'||people[i][1]==f.role))
 if(!roster.length)return toast('没有匹配所选岗位及知识范围的学员')
 if(old)old.retired=true
 const c={id:db.classes.length+1,k:a.id,v:a.v,material:f.material.trim(),instructor:f.instructor.trim(),roster,sourceScope:scopeOf(a),title:f.title.trim(),role:f.role,due:f.due,questions,practice:!!old?.practice,progress:{}}
 db.classes.unshift(c);notify('新必修课 · '+c.title+' / '+c.role,null,'learn');nav('training');toast('已指派给 '+members(c).length+' 位演示学员')
}
function learnLinks(a){
 const c=mine().find(x=>x.k==a.id)
 const index=cases.findIndex(s=>s.k==a.id&&availableCase(s))
 return row(index>=0?btn('startCoach','模拟接待','messages-square','light',index):'',c?btn('course','参与场景训练','award','light',c.id):'',canEdit(a)?btn('buildCourse','转为培训','book-marked','outline',a.id):'')
}


function learningWidget(){
 const c=pendingCourses()[0]
 return section('学习任务 '+tag(pendingCourses().length+' 门待学','orange'),c?btn('course',`<div><b>${esc(c.title)}</b><small>${c.questions.length} 道场景题 · ${c.due} 截止</small></div>${ic('circle-arrow-right',22)}`,'','todayCourse',c.id):`<p>已完成当前学员的必修课</p>`,go('learn','全部课程','','link subtle'),'widget')
}

function huddle(cid,j=0,reveal=false){
 const c=classOf(cid)
 if(!active(c))return toast('课程版本待复核')
 const [q,o,k,why]=c.questions[j],participants=members(c).map(i=>student(c,i).attempts[0]).filter(Boolean),n=participants.filter(x=>x[j]!=k).length,a=doc(c.k)
 openModal('门店晨会 · 带教模式',`<div class="meeting"><div class="between">${tag(c.role+' · 第 '+(j+1)+' / '+c.questions.length+' 题','orange')}<small>${participants.length?participants.length+' 人首答，'+n+' 人答错':'还没有首次作答记录'}</small></div><h2>${esc(q)}</h2>${o.map((v,i)=>`<div class="choice ${reveal&&i==k?'correct':''}"><b>${'ABC'[i]}</b>${esc(v)}${reveal?'<small>'+participants.filter(x=>x[j]==i).length+' 人选择</small>':''}</div>`).join('')}
 ${reveal?`<div class="speech"><b>讲解要点</b><p>${esc(why)}</p>${btn('doc','核对知识原文 · v'+a.v,'book-open','link blueText',a.id)}</div><h4>两人演练</h4><p>请一位同事扮演客户，另一位先确认条件，再用自己的话解释。最后一起核对下方参考。</p><details><summary>展开参考表达</summary><p>${esc(a.say||a.answer)}</p></details>`:'<p class="spacing">先请同事独立判断，再讨论每种回答可能造成的影响。</p>'}
 <div class="between wrap spacing">${row(j?btn('showSlide','上一题','arrow-left','outline',cid+'-'+(j-1)):'',reveal?btn('showSlide','收起讲解','rotate-ccw','outline',cid+'-'+j):btn('showSlide','揭晓答案与解析','lightbulb','primary',cid+'-'+j+'-1'))}${j<c.questions.length-1?btn('showSlide','下一题','arrow-right','light',cid+'-'+(j+1)):btn('close','结束带教','check','light')}</div><small>仅供集体讨论，不计入个人成绩。每位同事需在「我的学习」独立完成。</small></div>`,true)
}
function practiceLink(a){
 const c=mine().find(c=>c.k==a.id&&!student(c).passed)
 return c?btn('course','去练习','award','link blueText',c.id):''
}
function branchStatus(x){return x.id?'已命中':x.clarify||x.choose?'待澄清':x.comparison?'车型对比':x.manual?'转专员':'未命中'}
