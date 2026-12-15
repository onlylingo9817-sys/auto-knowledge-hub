/* ========== 培训全链路与知识目录治理专属页面：培训工作台 / 课题池 / 上架发布 / 独立新建学习项目全页 / 知识目录页 / 培训配置中心 ========== */

/* ---------- 0. 知识治理 → 目录与标签（从培训配置迁回知识治理，明确 KB / KP / 学习项目三层边界） ---------- */
function catalogCfgPage(){
 const tree=catalogTree()
 const totalDocs=live().length
 const kpCnt=db.kps.length
 const clsCnt=db.classes.filter(c=>!c.retired).length+(db.drills||[]).length
 return pageHead('目录与标签','维护知识库一级与二级归口目录、车型与岗位多级分类体系。',row(btn('newFolderModal','新增二级目录','plus','primary')))+
 `<section class="panel"><div class="lineage-strip">
  <div class="lin-box"><b>① 知识库（KB · 知识治理）</b><small>${totalDocs} 条生效知识 · 按 5×${flatFolders().length} 目录归口维护</small><span>门店查用标准口径、SOP、政策与高频 QA</span></div>
  <span class="lin-arr">→</span>
  <div class="lin-box"><b>② 教学备料（KP · 培训备料）</b><small>${kpCnt} 个知识点 · ${clsCnt} 门课程/演练 · ${db.diagQuestions.length} 题</small><span>依据源知识加工出课程、考题与情景演练</span></div>
  <span class="lin-arr">→</span>
  <div class="lin-box"><b>③ 学习项目（Project · 组织实施）</b><small>${db.projects.length} 个项目 · 6 类任务节点与效果追踪</small><span>设定目标、人群、周期与线下分班并跟踪转化</span></div>
 </div></section>`+
 section('知识归口目录树（一级 × 二级）',tree.map(g=>`<div class="subcard spacing"><div class="between"><b>${esc(g.name)}</b><small class="muted">${g.children.length} 个二级目录 · ${live().filter(a=>g.children.some(c=>c.id==a.folder)).length} 条知识</small></div><div class="row spacing" style="margin-bottom:0">${g.children.map(c=>{const cnt=live().filter(a=>a.folder==c.id).length;const isCus=(db.customFolders||[]).some(x=>x.id==c.id);return `<span class="tag ${isCus?'orange':'gray'}">${esc(c.name)} (${cnt})${isCus?` <button type="button" data-a="delCustomFolder" data-v="${esc(c.id)}" title="删除自定义目录">×</button>`:''}</span>`}).join('')}</div></div>`).join(''),btn('newFolderModal','+ 新增二级目录','','link blueText'))+
 `<div class="twocol">`+
 section('车型多级分类体系',CAR_TREE.map(g=>`<div class="subcard spacing"><b>${esc(g.name)}</b><div class="row spacing" style="margin-bottom:0">${g.items.map(it=>tag(it.label,'blue')).join('')}</div></div>`).join(''))+
 section('岗位多级分类体系',POS_TREE.map(g=>`<div class="subcard spacing"><b>${esc(g.name)}</b><div class="row spacing" style="margin-bottom:0">${g.items.map(it=>tag(it.label,'purple')).join('')}</div></div>`).join(''))+
 `</div>`
}

/* ---------- 1. 培训工作台（闭环总览 + 今日待办分流 + 流程规则） ---------- */
function trainHomePage(){
 const sub=view.thSub||'work'
 const pendTopics=(db.topicsPool||[]).filter(t=>t.flow=='待评估')
 const unpubCls=db.classes.filter(c=>canPublishAsset(c)&&c.published===false)
 const unpubDr=(db.drills||[]).filter(d=>canPublishAsset(d)&&!d.published)
 const pendApps=db.enrollments.filter(e=>e.status=='待审批')
 const openRem=(db.remedials||[]).filter(r=>!r.done)
 const ovRem=openRem.filter(r=>r.due<today())
 const waitClose=db.projects.filter(p=>p.status=='待结项')
 const gapKps=db.kps.filter(k=>kpAssets(k.id).missing.length>0)
 const pubCnt=db.classes.filter(c=>canPublishAsset(c)&&c.published!==false).length+(db.drills||[]).filter(d=>canPublishAsset(d)&&d.published!==false).length

 const chainNodes=[
  ['01 发现问题','课题池',`${(db.topicsPool||[]).length} 个`,`${pendTopics.length} 待评估`,'topics'],
  ['02 知识备料','知识点与备料',`${db.kps.length} 点`,`${gapKps.length} 个有缺口`,'kp'],
  ...(maySeePage('publish')?[['03 定稿上架','上架发布',`${pubCnt} 已上架`,`${unpubCls.length+unpubDr.length} 待上架`,'publish']]:[]),
  ['04 组织实施','学习项目',`${db.projects.length} 项目`,`${pendApps.length} 待审 · ${openRem.length} 补训`,'projects'],
  ['05 门店落地','入店辅导与晨会',`${db.storeCoaching.length} 辅导`,`${db.classes.filter(c=>courseOwner(c)&&active(c)).length} 门场景课`,'training'],
  ['06 效果闭环','人员与效果',`${db.projects.filter(p=>p.status=='已结项').length} 已结项`,`${waitClose.length} 待结项`,'stats']
 ]

 const tabs=[['work','今日待办'],['overview','闭环总览'],['rules','三层边界与规则']]
 let body=''
 if(sub=='work'){
  const todos=[
   ...pendTopics.map(t=>({grp:'发现课题',tag:'待评估',color:'orange',title:t.title,meta:`${t.id} · ${t.kp} · ${t.src}`,act:'go',v:'topics',label:'去评估'})),
   ...unpubCls.map(c=>({grp:'定稿待上架',tag:'场景课',color:'blue',title:c.title,meta:`KB-${c.k} v${c.v} · ${c.role}`,act:'togglePubClass',v:c.id,label:'立即上架'})),
   ...unpubDr.map(d=>({grp:'定稿待上架',tag:'情景演练',color:'purple',title:d.title,meta:`${d.id} · ${(d.kps||[]).join('/')} · ${d.label}`,act:'togglePubDrill',v:d.id,label:'立即上架'})),
   ...pendApps.map(e=>({grp:'审批与补训',tag:'待审批',color:'orange',title:`${e.name}（${e.pos}）报名审批`,meta:`${e.city} · ${db.projects.find(p=>p.id==e.projId)?.name||e.projId}`,act:'goProjSub',v:'approve',label:'去审批'})),
   ...ovRem.map(r=>({grp:'审批与补训',tag:'逾期补训',color:'red',title:`${people[r.person]?.[0]||'学员'} · ${r.kp} 逾期未核销`,meta:`${r.src} · 截止 ${r.due}`,act:'goProjSub',v:'remedial',label:'去核销'})),
   ...waitClose.map(p=>({grp:'效果结项',tag:'待结项',color:'teal',title:p.name,meta:`${p.goal.name}：${p.goal.base}% → ${p.goal.current}%（目标 ${p.goal.target}%）`,act:'closeProjModal',v:p.id,label:'结项调优'})),
   ...gapKps.slice(0,4).map(k=>({grp:'备料缺口',tag:kpAssets(k.id).missing[0],color:'orange',title:`${k.id} · ${k.name}`,meta:`缺少：${kpAssets(k.id).missing.join(' / ')}`,act:'openKp',v:k.id,label:'去补齐'}))
  ]
  const fGrp=view.thGrp||'全部'
  const grps=['全部','发现课题','定稿待上架','审批与补训','效果结项','备料缺口']
  const list=todos.filter(x=>fGrp=='全部'||x.grp==fGrp)
  const pg=paginate(list,'thPg',10)
  body=section('待处理事项',`<div class="row" style="margin-bottom:12px">${grps.map(g=>{const n=g=='全部'?todos.length:todos.filter(x=>x.grp==g).length;return btn('thGrp',`${g} (${n})`,'','chip '+(fGrp==g?'selected':''),g)}).join('')}</div>`+
   (pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:105px">分类</th><th>事项内容</th><th style="width:110px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(x=>`<tr><td>${tag(x.tag,x.color)}</td><td><b>${esc(x.title)}</b><div class="muted" style="font-size:12px;margin-top:3px">${esc(x.meta)}</div></td><td style="text-align:right">${btn(x.act,x.label,'arrow-right','outline slim',x.v)}</td></tr>`).join('')}</tbody></table></div>${pg.barHtml}`:empty('今日待办已全部处理完毕')))
 }else if(sub=='overview'){
  const grads=db.enrollments.filter(e=>e.grad).length
  const rdyVals=people.map((p,i)=>p[1]==='总部运营'?null:calcReadiness(i).val).filter(v=>v!=null)
  const avgRdy=rdyVals.length?Math.round(rdyVals.reduce((a,b)=>a+b,0)/rdyVals.length):0
  body=`<div class="kpis"><section class="panel"><div class="muted">全员平均就绪度</div><h1>${avgRdy||'—'} 分</h1><small>达标线 ${db.cfg?.passScore||80} 分</small></section><section class="panel"><div class="muted">学习项目结业</div><h1>${grads} / ${db.enrollments.length}</h1><small>${db.projects.length} 个学习项目</small></section><section class="panel"><div class="muted">知识点备料完整率</div><h1>${Math.round(100*(db.kps.length-gapKps.length)/Math.max(1,db.kps.length))}%</h1><small>${db.kps.length-gapKps.length} / ${db.kps.length} 点齐全</small></section><section class="panel"><div class="muted">待核销补训</div><h1>${openRem.length}</h1><small>逾期 ${ovRem.length} 项</small></section></div>`+
  section('知识点备料健康度一览',`<div class="tblwrap"><table class="cms-table"><thead><tr><th>知识点</th><th style="width:70px">知识</th><th style="width:70px">课程</th><th style="width:70px">题库</th><th style="width:70px">演练</th><th style="width:120px">状态</th><th style="width:90px;text-align:right">操作</th></tr></thead><tbody>${db.kps.map(k=>{const a=kpAssets(k.id);return `<tr><td><div class="row" style="gap:6px">${tag(k.id,'purple')}<b>${esc(k.name)}</b></div></td><td>${a.docs.length}</td><td>${a.cls.length}</td><td>${a.qs.length}</td><td>${a.drills.length}</td><td>${a.missing.length?tag(a.missing.join('·'),'orange'):tag('齐全','teal')}</td><td style="text-align:right">${btn('openKp','管理','arrow-up-right','outline slim',k.id)}</td></tr>`}).join('')}</tbody></table></div>`)
 }else{
  body=section('知识 / 课件与备料 / 学习项目边界',`<div class="twocol">
   <div class="subcard"><h4>1. 知识（KB · 归属知识治理）</h4><p class="muted" style="margin-top:6px">面向一线随时查用的单一事实来源（SOP、政策、高频 QA、话术卡、产品手册）。按 5×19 归口目录维护，分 Minor/Major 版本发布。</p></div>
   <div class="subcard"><h4>2. 教学备料（课程 / 题库 / 演练 · 挂在 KP 下）</h4><p class="muted" style="margin-top:6px">基于源知识加工出的教学与考核资产，全部挂在知识点（KP）下并绑定源知识版本，需在「上架发布」确认上架后一线可见。</p></div>
   <div class="subcard"><h4>3. 学习项目（Project · 组织实施与效果闭环）</h4><p class="muted" style="margin-top:6px">面向特定人群、带业务目标、对照方式与时间周期的培训活动，按需组合「学习 / 练习 / 考试 / 检核 / 报名分班 / 情景演练」6 类节点。</p></div>
   <div class="subcard"><h4>4. 双圈雷达评估与人 × KP 补训核销</h4><p class="muted" style="margin-top:6px">5 大能力维度对比理论学考（蓝外圈）与实战开口（橙内圈），识别凹角短板并派发补训，复测达标后自动核销。</p></div>
  </div>`)
 }

 return pageHead('培训工作台','串联课题发现、备料上架、项目实施、入店辅导与效果调优。',row(isHQ()?btn('newTopicModal','提报课题','plus','outline'):'',isHQ()?btn('newProjModal','新建学习项目','plus','primary'):''))+
 `<section class="panel"><div class="chain-bar">${chainNodes.map(([step,name,num,subt,pg])=>`<button type="button" class="chain-step" data-a="go" data-v="${pg}"><small>${step}</small><b>${name}</b><strong>${num}</strong><span>${subt}</span></button>`).join('')}</div></section>`+
 `<div class="panel">${row(...tabs.map(([k,l])=>btn('thSub',l,'','chip '+(sub==k?'selected':''),k)))}</div>`+body
}

/* ---------- 2. 独立课题池 ---------- */
function topicsPage(){
 const q=norm(view.tpQ||''),fl=view.tpFlow||'全部',pr=view.tpPri||'全部'
 const all=db.topicsPool||[]
 const list=all.filter(t=>(fl=='全部'||t.flow==fl)&&(pr=='全部'||t.priority==pr)&&(!q||norm(t.id+t.title+t.note+t.src+t.kp+t.metric).includes(q)))
 const pg=paginate(list,'tpPg',10)
 return pageHead('课题池','汇聚质检、合规抽检与一线盲区问题，评估后转为学习项目或知识补齐。',row(isHQ()?btn('newTopicModal','提报课题','plus','primary'):''))+
 `<section class="panel"><div class="between wrap" style="margin-bottom:12px"><div class="row">${['全部','待评估','已采纳','已忽略'].map(s=>{const n=s=='全部'?all.length:all.filter(x=>x.flow==s).length;return btn('tpFlow',`${s} (${n})`,'','chip '+(fl==s?'selected':''),s)}).join('')}<select data-k="tpPri" aria-label="优先级筛选">${['全部','高','中','低'].map(o=>`<option value="${o}" ${o==pr?'selected':''}>优先级：${o}</option>`).join('')}</select></div><form class="inlineform" data-f="tpSearch">${input('q',view.tpQ||'','搜索课题名称、来源或知识点')}<button aria-label="搜索">${ic('search')}</button></form></div>`+
 (pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="min-width:260px">课题与痛点依据</th><th style="width:95px">关联 KP</th><th style="width:110px">来源</th><th style="width:82px">优先级</th><th style="width:85px">状态</th><th style="width:210px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(t=>`<tr><td><button type="button" class="link-title" data-a="viewTopic" data-v="${t.id}">${esc(t.title)}</button><div class="muted" style="font-size:12px;margin-top:3px">${esc(t.id)} · 目标：${esc(t.metric)} · ${esc(t.date)}</div></td><td>${btn('openKp',t.kp,'','link blueText',t.kp)}</td><td><small>${esc(t.src)}</small></td><td>${tag(t.priority,t.priority=='高'?'red':t.priority=='中'?'orange':'gray')}</td><td>${statusTag(t.flow)}</td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${t.flow=='待评估'&&isHQ()?row(btn('topicAdopt','立项','briefcase-business','primary slim',t.id),btn('topicToQa','补QA','','light slim',t.id),btn('topicIgnore','暂缓','','outline slim',t.id)):t.projectId?btn('go','看项目 '+t.projectId,'arrow-up-right','outline slim','projects'):btn('viewTopic','详情','','outline slim',t.id)}</div></td></tr>`).join('')}</tbody></table></div>${pg.barHtml}`:empty('暂无匹配课题'))+`</section>`
}

function viewTopicModal(id){
 const t=(db.topicsPool||[]).find(x=>x.id==id)
 if(!t)return
 const kp=db.kps.find(k=>k.id==t.kp)
 openModal(`课题详情 · ${t.id}`,`<div class="row spacing">${statusTag(t.flow)}${tag('优先级 '+t.priority,t.priority=='高'?'red':'orange')}${tag(t.kp,'purple')}<small class="muted">${esc(t.date)} · ${esc(t.src)}</small></div><h3>${esc(t.title)}</h3><p class="muted" style="margin-top:6px">目标岗位：${esc(t.positions.join('、'))} · 预期指标：${esc(t.metric)}</p>${kp?`<p class="muted">关联知识点：${esc(kp.id+' · '+kp.name)}</p>`:''}<div class="summary spacing"><b>痛点证据与依据</b><p>${esc(t.note)}</p></div><div class="row spacing">${t.flow=='待评估'&&isHQ()?row(btn('topicAdopt','采纳并建学习项目','briefcase-business','primary',t.id),btn('topicToQa','先补微知识 QA','plus','light',t.id),btn('topicIgnore','暂缓','','outline',t.id)):t.projectId?btn('go','查看关联学习项目 '+t.projectId,'arrow-up-right','primary','projects'):''}${btn('openKp','查看知识点','network','outline',t.kp)}</div>`)
}

/* ---------- 3. 上架发布队列（定稿 ≠ 上架 + 推荐位配置） ---------- */
function publishPage(){
 const tab=view.pubTab||'wait',q=norm(view.pubQ||''),kpF=view.pubKp||'全部'
 const items=[
  ...db.classes.filter(c=>canPublishAsset(c)).map(c=>({kind:'场景课',key:'c:'+c.id,id:c.id,title:c.title,kps:c.kps||(c.kp?[c.kp]:[]),role:c.role,meta:`依据 KB-${c.k} v${c.v} · ${c.questions.length} 题 · 截止 ${c.due}`,published:c.published!==false,featured:!!c.featured})),
  ...(db.drills||[]).filter(canPublishAsset).map(d=>({kind:'情景演练',key:'d:'+d.id,id:d.id,title:d.title,kps:d.kps||[],role:d.label,meta:`${d.id} · ${d.turns.length} 轮对话 · 依据 KB-${d.k}`,published:d.published!==false,featured:!!d.featured}))
 ]
 const counts={
  wait:items.filter(x=>!x.published).length,
  on:items.filter(x=>x.published).length,
  feat:items.filter(x=>x.published&&x.featured).length,
  all:items.length
 }
 const filtered=items.filter(x=>{
  const tabOk=tab=='all'||(tab=='wait'?!x.published:tab=='on'?x.published:x.published&&x.featured)
  const kpOk=kpF=='全部'||x.kps.includes(kpF)
  return tabOk&&kpOk&&(!q||norm(x.title+x.kind+x.role+x.meta+x.kps.join('')).includes(q))
 })
 const pg=paginate(filtered,'pubPg',10)

 return pageHead('上架发布','管理已定稿的课程与情景演练上架状态及首页推荐位，确认上架后对一线可见。',row(isOwner()?btn('buildCourse','新建课程','plus','outline'):'',isOwner()?btn('newDrillModal','新建演练','plus','primary'):''))+
 `<section class="panel"><div class="between wrap" style="margin-bottom:12px"><div class="row">${[['wait',`待上架 (${counts.wait})`],['on',`已上架 (${counts.on})`],['feat',`首页推荐位 (${counts.feat})`],['all',`全部 (${counts.all})`]].map(([k,l])=>btn('pubTab',l,'','chip '+(tab==k?'selected':''),k)).join('')}<select data-k="pubKp" aria-label="知识点筛选"><option value="全部" ${kpF=='全部'?'selected':''}>全部知识点</option>${db.kps.map(k=>`<option value="${k.id}" ${kpF==k.id?'selected':''}>${k.id} · ${esc(k.name)}</option>`).join('')}</select></div><form class="inlineform" data-f="pubSearch">${input('q',view.pubQ||'','搜索课程或演练名称')}<button aria-label="搜索">${ic('search')}</button></form></div>`+
 (pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:92px">类型</th><th style="min-width:240px">内容标题与依据</th><th style="width:120px">关联 KP</th><th style="width:95px">状态</th><th style="width:210px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(x=>`<tr><td>${tag(x.kind,x.kind=='场景课'?'teal':'orange')}</td><td><b>${esc(x.title)}</b>${x.featured?tag('首页推荐','blue'):''}<div class="muted" style="font-size:12px;margin-top:3px">${esc(x.meta)}</div></td><td>${x.kps.map(k=>tag(k,'purple')).join(' ')||'<span class="muted">未挂载</span>'}</td><td>${tag(x.published?'已上架':'待上架',x.published?'teal':'orange')}</td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${x.published?btn(x.kind=='场景课'?'toggleFeatClass':'toggleFeatDrill',x.featured?'取消推荐':'设推荐','','outline slim',x.id):''}${btn(x.kind=='场景课'?'togglePubClass':'togglePubDrill',x.published?'下架':'确认上架',x.published?'archive':'cloud-upload',(x.published?'outline':'primary')+' slim',x.id)}</div></td></tr>`).join('')}</tbody></table></div>${pg.barHtml}`:empty('当前分类下暂无内容'))+`</section>`
}

/* ---------- 4. 独立全页「新建学习项目」（完整还原 V6 五步配置 + 6 类学习模块 + 线下报名分班 + 灰度对照 + 右侧实时概览） ---------- */
let pfDraft=null

function defaultModulesForType(type,sub=''){
 const isOff=['新品训','新人训','进阶训','入店辅导'].includes(type)
 const hasDrill=['新品训','专题训','进阶训','入店辅导'].includes(type)
 return [{
  name:type=='新人训'?'入门必修与实车通关':type=='入店辅导'?'驻店陪访与复盘':'核心口径学习与考练',
  nodes:[
   {k:'learn',name:'学习',rel:'学堂内容',rule:'完成阅读并确认红线'},
   {k:'practice',name:'练习',rel:type=='专题训'?'有作业':'无',rule:'提交 1 份真实脱敏话术'},
   {k:'exam',name:'考试',rel:'有考试',passScore:db.cfg?.passScore||80,retake:2},
   {k:'check',name:'检核',rel:type=='入店辅导'?'有检核':'无',rule:'录音质检 / 现场抽检达标'},
   {k:'signup',name:'报名任务',rel:isOff?'线下班次培训':'无',signup:type=='新人训'||type=='进阶训'?'报名制':'指派制',quota:40,approver:'门店店长',signMode:'现场扫码签到',classesText:'华东 1 班（上海静安）\n华北 1 班（北京朝阳）',classPub:true},
   {k:'drill',name:'情景演练',rel:hasDrill?'有情景演练':'无',times:2,passScore:80}
  ]
 }]
}

function initProjectForm(seed={}){
 const type=seed.type||'新品训'
 const sub=TRAIN_SUBS[type]?(seed.sub||TRAIN_SUBS[type][0]):''
 const defKey=sub||type
 const def=TYPE_DEF[defKey]||TYPE_DEF['新品训']
 const start=today()
 const end=new Date(Date.parse(start)+10*864e5).toISOString().slice(0,10)
 pfDraft={
  name:seed.name||'',
  topicId:seed.topicId||'',
  type,sub,
  start,end,
  finishType:1,finishDays:7,finishTime:end,
  guide:'',
  positions:seed.positions?.length?[...seed.positions]:['零售顾问','试驾专员'],
  staffTag:'全员',
  regions:['华东','华北'],
  useMid:false,mids:'',
  kps:seed.kps?.length?[...seed.kps]:['KP-P01'],
  goalMain:seed.goalName||def.main,
  goalAux:[...(def.aux||[])],
  goalBase:70,goalTarget:92,goalDir:'高',
  cycle:def.cycle||21,
  rel:def.rel||'E',
  modules:defaultModulesForType(type,sub),
  openTile:null,
  modDirty:false,
  grayOn:false,grayPct:50,grayDays:14
 }
}

function openProjectForm(seed={}){
 if(!isHQ())return toast('仅总部运营可新建学习项目')
 initProjectForm(seed)
 nav('projectForm')
}

function applyPfType(type,sub=''){
 if(!pfDraft)return
 pfDraft.type=type
 pfDraft.sub=TRAIN_SUBS[type]?(sub||TRAIN_SUBS[type][0]):''
 const def=TYPE_DEF[pfDraft.sub||pfDraft.type]||TYPE_DEF['新品训']
 pfDraft.goalMain=def.main
 pfDraft.goalAux=[...(def.aux||[])]
 pfDraft.rel=def.rel
 pfDraft.cycle=def.cycle
 if(!pfDraft.modDirty)pfDraft.modules=defaultModulesForType(pfDraft.type,pfDraft.sub)
 pfDraft.openTile=null
}

function pfNodeSummary(n){
 if(n.rel=='无')return '未启用'
 if(n.k=='signup'&&n.rel=='线下班次培训')return `${n.signup} · ${n.signup=='报名制'?'名额 '+n.quota:'全员指派'} · ${n.approver}审批`
 if(n.k=='exam')return `及格 ${n.passScore||80} 分 · 补考 ${n.retake||2} 次`
 if(n.k=='drill')return `演练 ${n.times||2} 次 · 通关 ${n.passScore||80} 分`
 return n.rel
}

function pfOfflineNode(){
 for(const m of (pfDraft?.modules||[])){
  const n=m.nodes.find(x=>x.k=='signup'&&x.rel=='线下班次培训')
  if(n)return n
 }
 return null
}

function projectFormPage(){
 if(!pfDraft)initProjectForm()
 const F=pfDraft
 const defKey=F.sub||F.type
 const def=TYPE_DEF[defKey]||TYPE_DEF['新品训']
 const offNode=pfOfflineNode()
 const estPeople=Math.max(12,F.regions.length*18+F.positions.length*6+(F.useMid?F.mids.split(/[\n,，\s]+/).filter(Boolean).length:0))
 const targetCount=offNode&&offNode.signup=='报名制'?+offNode.quota||0:estPeople
 const maxLoad=Math.min(14,db.projects.filter(p=>p.status!='已结项').length+1)
 const limit=db.cfg?.limit||10
 const goalOk=F.goalDir=='低'?Number(F.goalTarget)<Number(F.goalBase):Number(F.goalTarget)>Number(F.goalBase)
 const activeNodes=F.modules.flatMap(m=>m.nodes.filter(n=>n.rel!='无'))
 const secOk={
  base:!!F.name.trim()&&F.start<=F.end,
  cover:F.positions.length>0&&(F.regions.length>0||(F.useMid&&F.mids.trim())),
  goal:!!F.goalMain&&goalOk&&F.kps.length>0,
  mod:activeNodes.length>0,
  gray:!F.grayOn||(F.grayPct>=10&&F.grayPct<=90)
 }
 const secLabels={base:'基础信息',cover:'覆盖人群',goal:'培训目标',mod:'学习模块',gray:'下发方式'}
 const miss=Object.keys(secLabels).filter(k=>!secOk[k])
 const rules=[
  {ok:F.kps.length>0,must:true,l:'至少关联 1 个知识点（KP）'},
  {ok:activeNodes.some(n=>n.k=='exam'||n.k=='drill'),must:false,l:'建议包含「考试」或「情景演练」检验掌握度'},
  {ok:!['新人训','进阶训'].includes(F.type)||!!offNode,must:false,l:F.type+'建议配置线下班次与报名分班'}
 ]
 const indOpts=[...new Set([...(db.indicators||[]).filter(i=>i.on).map(i=>i.name),...Object.values(TYPE_DEF).map(v=>v.main)])]

 const leftNav=`<div class="panel pf-nav">${Object.entries(secLabels).map(([k,l],i)=>`<button type="button" class="pf-nav-item ${secOk[k]?'ok':''}" data-a="pfJump" data-v="${k}"><i>${secOk[k]?'✓':i+1}</i><span>${l}</span></button>`).join('')}</div>`

 const sec1=`<section class="panel pf-sec" id="pf_base"><div class="pf-sech"><i>1</i><h3>基础信息</h3></div>
  <div class="pf-grid">
   <div class="pf-full">${field('项目名称 *',`<input name="pf_name" data-pf="name" value="${esc(F.name)}" maxlength="30" placeholder="例如：新一代 SU7 商政口径与试驾红线通关营">`)}</div>
   <div class="pf-full">${field('参考课题（可选，选中自动带入指标与岗位）',`<select data-pf-topic="1"><option value="">不参考，直接新建</option>${(db.topicsPool||[]).map(t=>`<option value="${t.id}" ${F.topicId==t.id?'selected':''}>${t.id} · [${t.priority}] ${esc(t.title)}</option>`).join('')}</select>`)}</div>
   <div class="pf-full"><div class="field"><span>培训类型 *（决定默认主指标、对照方式与推荐学习模块）</span>
    <div class="pf-type-grid">${TRAIN_TYPES.map(t=>`<button type="button" class="pf-type-opt ${F.type==t?'on':''}" data-a="pfType" data-v="${esc(t)}"><b>${esc(t)}</b><small>${({'新品训':'线上认证 + 展厅','专题训':'线上学练考','新人训':'线下班次 + 考核','进阶训':'线上 + 线下班次','入店辅导':'驻店陪访为主'})[t]||'自定义类型'}</small></button>`).join('')}</div>
    ${TRAIN_SUBS[F.type]?`<div class="row spacing" style="margin-bottom:0">${TRAIN_SUBS[F.type].map(s=>btn('pfSub',s,'','chip '+(F.sub==s?'selected':''),s)).join('')}</div>`:''}
   </div></div>
   <div>${field('项目下发周期 *',`<div class="row" style="flex-wrap:nowrap"><input type="date" data-pf="start" value="${esc(F.start)}"><span>~</span><input type="date" data-pf="end" value="${esc(F.end)}"></div>`)}</div>
   <div>${field('项目完成截止 *',`<div class="row" style="flex-wrap:nowrap"><select data-pf="finishType" style="width:115px"><option value="1" ${F.finishType==1?'selected':''}>灵活天数</option><option value="2" ${F.finishType==2?'selected':''}>指定日期</option></select>${F.finishType==1?`<span>下发后</span><input type="number" data-pf="finishDays" value="${F.finishDays}" style="width:72px"><span>天</span>`:`<input type="date" data-pf="finishTime" value="${esc(F.finishTime)}">`}</div>`)}</div>
   <div class="pf-full">${field('学员引导语（选填）',`<textarea data-pf="guide" rows="2" placeholder="向参训学员说明本次学习目标与时间安排…">${esc(F.guide)}</textarea>`)}</div>
  </div>
 </section>`

 const sec2=`<section class="panel pf-sec" id="pf_cover"><div class="pf-sech"><i>2</i><h3>覆盖人群</h3></div>
  <div class="pf-grid">
   <div class="pf-full"><div class="field"><span>覆盖岗位 *（多级按岗群筛选）</span>${cascadePickerHtml('pfPos',POS_TREE,F.positions,'pfpos_','选择覆盖岗位…','pfPos')}</div></div>
   <div><div class="field"><span>人员标签</span><div class="row">${['全员','新人（入职≤90天）'].map(x=>`<label class="chkchip"><input type="radio" name="pf_staffTag" data-pf="staffTag" value="${x}" ${F.staffTag==x?'checked':''}>${x}</label>`).join('')}</div></div></div>
   <div><div class="field"><span>门店大区 *</span><div class="row">${REGION_LIST.map(r=>`<label class="chkchip"><input type="checkbox" data-pf-reg="${esc(r)}" ${F.regions.includes(r)?'checked':''}>${esc(r)}</label>`).join('')}</div></div></div>
   <div class="pf-full"><label class="row" style="font-size:13px"><input type="checkbox" data-pf="useMid" ${F.useMid?'checked':''}><span>另外指定人员 MID 名单</span></label>${F.useMid?`<textarea data-pf="mids" rows="2" style="margin-top:8px" placeholder="输入 MID，逗号或换行分隔…">${esc(F.mids)}</textarea>`:''}</div>
  </div>
  <div class="row spacing" style="margin-bottom:0">${tag(`预估受训 ${targetCount} 人`,targetCount>=20?'teal':'orange')}${tag(`最忙门店叠加在途 ${maxLoad} 项（上限 ${limit}）`,maxLoad>limit?'red':'teal')}</div>
 </section>`

 const sec3=`<section class="panel pf-sec" id="pf_goal"><div class="pf-sech"><i>3</i><h3>培训目标</h3><small class="muted">提交后锁定指标与口径快照</small></div>
  <div class="pf-grid">
   <div>${field('主指标 *',`<select data-pf="goalMain">${indOpts.map(x=>`<option value="${esc(x)}" ${F.goalMain==x?'selected':''}>${esc(x)}${def.main==x?'（类型推荐）':''}</option>`).join('')}</select>`)}</div>
   <div>${field('对照方式',`<select data-pf="rel">${Object.entries(REL_METHOD).map(([k,v])=>`<option value="${k}" ${F.rel==k?'selected':''}>${k} · ${esc(v.n)}（可信度${v.trust}${def.rel==k?' · 推荐':''}）</option>`).join('')}</select>`)}</div>
   <div class="pf-full"><div class="field"><span>辅助指标（只观测，不影响达标判定）</span><div class="row">${indOpts.filter(x=>x!=F.goalMain).slice(0,5).map(x=>`<label class="chkchip"><input type="checkbox" data-pf-aux="${esc(x)}" ${F.goalAux.includes(x)?'checked':''}>${esc(x)}</label>`).join('')}</div></div></div>
   <div>${field('当前基线 (%)',`<input type="number" step="0.1" data-pf="goalBase" value="${F.goalBase}">`)}</div>
   <div>${field('目标值 (%) *',`<div class="row" style="flex-wrap:nowrap"><input type="number" step="0.1" data-pf="goalTarget" value="${F.goalTarget}" style="width:110px">${[5,8,10].map(d=>btn('pfPlus','+'+d+'pt','','outline slim',d)).join('')}</div>`)}</div>
   <div>${field('观察周期（天）*',`<input type="number" data-pf="cycle" value="${F.cycle}">`)}</div>
   <div>${field('指标方向',`<select data-pf="goalDir"><option value="高" ${F.goalDir=='高'?'selected':''}>越高越好</option><option value="低" ${F.goalDir=='低'?'selected':''}>越低越好</option></select>`)}</div>
   <div class="pf-full"><div class="field"><span>关联知识点（KP，决定关联课件/题库/演练范围）*</span><div class="checkgrid">${db.kps.map(k=>`<label class="chkchip"><input type="checkbox" data-pf-kp="${k.id}" ${F.kps.includes(k.id)?'checked':''}>${k.id} · ${esc(k.name.slice(0,12))}</label>`).join('')}</div></div></div>
  </div>
 </section>`

 const renderNodeEditor=(mi,ni,n)=>{
  const spec=NODE_KINDS.find(x=>x.k==n.k)||{subs:['无']}
  let extra=''
  if(n.rel!='无'){
   if(n.k=='exam')extra=`<div class="twocol spacing">${field('及格分数线',`<input type="number" data-pf-node="${mi}:${ni}:passScore" value="${n.passScore||80}">`)}${field('允许补考次数',`<input type="number" data-pf-node="${mi}:${ni}:retake" value="${n.retake||2}">`)}</div>`
   else if(n.k=='drill')extra=`<div class="twocol spacing">${field('要求演练次数',`<input type="number" data-pf-node="${mi}:${ni}:times" value="${n.times||2}">`)}${field('通关分数线',`<input type="number" data-pf-node="${mi}:${ni}:passScore" value="${n.passScore||80}">`)}</div>`
   else if(n.k=='signup'&&n.rel=='线下班次培训'){
    extra=`<div class="pf-grid spacing">
     <div>${field('参与方式',`<select data-pf-node="${mi}:${ni}:signup"><option value="报名制" ${n.signup=='报名制'?'selected':''}>报名制（学员自助报名+审批）</option><option value="指派制" ${n.signup=='指派制'?'selected':''}>指派制（直接下发名单）</option></select>`)}</div>
     <div>${field('报名名额上限',`<input type="number" data-pf-node="${mi}:${ni}:quota" value="${n.quota||40}">`)}</div>
     <div>${field('报名审批人',`<select data-pf-node="${mi}:${ni}:approver">${['门店店长','总部运营'].map(x=>`<option ${n.approver==x?'selected':''}>${x}</option>`).join('')}</select>`)}</div>
     <div>${field('签到核验方式',`<select data-pf-node="${mi}:${ni}:signMode">${['现场扫码签到','线下点名录入','学员本人定位签到'].map(x=>`<option ${n.signMode==x?'selected':''}>${x}</option>`).join('')}</select>`)}</div>
     <div class="pf-full">${field('预设线下班次（每行一个班次名称）',`<textarea rows="2" data-pf-node="${mi}:${ni}:classesText">${esc(n.classesText||'华东 1 班（上海静安）\n华北 1 班（北京朝阳）')}</textarea>`)}</div>
     <div class="pf-full"><label class="row" style="font-size:13px"><input type="checkbox" data-pf-node="${mi}:${ni}:classPub" ${n.classPub!==false?'checked':''}><span>发布项目时同步开放班次报名与分班</span></label></div>
    </div>`
   }else extra=`<div class="spacing">${field('完成/检核标准',`<input type="text" data-pf-node="${mi}:${ni}:rule" value="${esc(n.rule||'')}">`)}</div>`
  }
  return `<div class="pf-node-drawer"><div class="between"><b>配置任务节点 · ${esc(n.name)}</b><div class="row">${spec.subs.map(s=>btn('pfNodeRel',s,'','chip '+(n.rel==s?'selected':''),`${mi}:${ni}:${s}`)).join('')}</div></div>${extra}</div>`
 }

 const sec4=`<section class="panel pf-sec" id="pf_mod"><div class="between wrap"><div class="pf-sech" style="margin:0"><i>4</i><h3>学习模块与线下班次配置</h3></div>${btn('pfResetMod','恢复类型推荐配置','rotate-ccw','outline slim')}</div>
  <p class="muted" style="margin:8px 0 12px">点击下方 6 类任务磁贴开启/配置参数；选择「报名任务 → 线下班次培训」可完整配置报名制、名额、审批人与分班。</p>
  ${F.modules.map((m,mi)=>{
   const openIdx=F.openTile&&F.openTile[0]==mi?F.openTile[1]:-1
   return `<div class="pf-mod-card"><div class="between" style="margin-bottom:10px"><input class="pf-mod-name" data-pf-modname="${mi}" value="${esc(m.name)}" placeholder="模块名称…">${F.modules.length>1?btn('pfDelMod','删除模块','trash-2','link subtle',mi):''}</div>
    <div class="pf-tile-grid">${m.nodes.map((n,ni)=>`<button type="button" class="pf-tile ${n.rel!='无'?'on':''} ${openIdx==ni?'editing':''}" data-a="pfTile" data-v="${mi}:${ni}"><div class="between" style="width:100%"><b>${esc(n.name)}</b><span class="pf-dot">${n.rel!='无'?'已启':'未启'}</span></div><small>${esc(pfNodeSummary(n))}</small></button>`).join('')}</div>
    ${openIdx>=0?renderNodeEditor(mi,openIdx,m.nodes[openIdx]):''}
   </div>`
  }).join('')}
  ${btn('pfAddMod','+ 新增学习模块','','outline slim')}
 </section>`

 const sec5=`<section class="panel pf-sec" id="pf_gray"><div class="pf-sech"><i>5</i><h3>下发方式与灰度对照</h3></div>
  <div class="row">${`<label class="chkchip"><input type="radio" name="pf_gray" data-pf-gray="0" ${!F.grayOn?'checked':''}>一次性全量下发</label><label class="chkchip"><input type="radio" name="pf_gray" data-pf-gray="1" ${F.grayOn?'checked':''}>分批灰度下发（留出对照批评估效果）</label>`}</div>
  ${F.grayOn?`<div class="twocol spacing">${field('首批灰度比例 (%)',`<input type="number" min="10" max="90" data-pf="grayPct" value="${F.grayPct}">`)}${field('灰度观察天数',`<input type="number" min="7" max="60" data-pf="grayDays" value="${F.grayDays}">`)}</div><p class="muted">系统将按门店随机切分首批约 ${Math.round(targetCount*F.grayPct/100)} 人参训，其余约 ${Math.max(0,targetCount-Math.round(targetCount*F.grayPct/100))} 人进入对照批暂不干预。</p>`:''}
 </section>`

 const rightSum=`<div class="pf-sum">
  <section class="panel kbs-card"><h3>实时概览</h3>
   <dl class="pf-kv">
    <dt>项目</dt><dd><b>${esc(F.name)||'<span class="muted">未命名</span>'}</b></dd>
    <dt>类型</dt><dd>${esc(F.sub?F.type+' · '+F.sub:F.type)}</dd>
    <dt>周期</dt><dd>${esc(F.start)} ~ ${esc(F.end)}</dd>
    <dt>覆盖</dt><dd>${esc(F.regions.join('、')||'未选')} · 预估 ${targetCount} 人</dd>
    <dt>主指标</dt><dd>${esc(F.goalMain)}<br><b>${F.goalBase}% → ${F.goalTarget}%</b> ${goalOk?tag('合理','teal'):tag('需调整','orange')}</dd>
    <dt>对照</dt><dd>${F.rel} · ${esc(REL_METHOD[F.rel]?.n||'')}（${esc(REL_METHOD[F.rel]?.trust||'')}）</dd>
    <dt>线下</dt><dd>${offNode?`${offNode.signup} · ${offNode.approver}审批`:'纯线上学习'}</dd>
   </dl>
  </section>
  <section class="panel kbs-card"><h3>规则校验</h3>${rules.map(r=>`<div class="pf-rule ${r.ok?'ok':r.must?'err':'warn'}"><b>${r.ok?'✓':r.must?'!':'·'}</b><span>${esc(r.l)}</span></div>`).join('')}</section>
  <section class="panel kbs-card"><h3>任务节点预览</h3>${F.modules.map((m,i)=>`<div style="margin-top:8px"><b style="font-size:12.5px">${i+1}. ${esc(m.name)}</b><div class="row" style="gap:5px;margin-top:4px">${m.nodes.filter(n=>n.rel!='无').map(n=>tag(n.name+'·'+n.rel,'blue')).join('')||'<small class="muted">暂无启用节点</small>'}</div></div>`).join('')}</section>
 </div>`

 const dock=`<div class="panel pf-dock"><div class="row">${miss.length?`<span class="muted">待完善：${miss.map(k=>secLabels[k]).join('、')}</span>`:tag('必填项已完整，可发布','teal')}</div><div class="row">${go('projects','取消返回','','outline')}${btn('submitProjectForm','创建并发布学习项目','check','primary')}</div></div>`

 return pageHead('新建学习项目','配置项目基础信息、多级覆盖人群、目标口径、学习模块（含线下报名分班）与灰度对照。',go('projects','返回项目列表','arrow-left','outline'))+
 `<div class="pf-layout">${leftNav}<div class="pf-main">${sec1}${sec2}${sec3}${sec4}${sec5}${dock}</div>${rightSum}</div>`
}

function submitProjectForm(){
 if(!pfDraft)return
 const F=pfDraft
 if(!F.name.trim())return toast('请填写项目名称')
 if(!F.positions.length)return toast('请至少选择 1 个覆盖岗位')
 if(!F.kps.length)return toast('请至少关联 1 个知识点（KP）')
 const offNode=pfOfflineNode()
 const id='PRJ-'+String(db.projects.length+1).padStart(2,'0')
 const modLabels=F.modules.flatMap(m=>m.nodes.filter(n=>n.rel!='无').map(n=>n.name+'：'+n.rel))
 const classes=offNode?String(offNode.classesText||'').split('\n').map(s=>s.trim()).filter(Boolean):[]
 const base=+F.goalBase||70,target=+F.goalTarget||92
 return commitWorkflow(()=>{
  db.projects.unshift({
   id,name:F.name.trim(),topicId:F.topicId||'',kps:[...F.kps],positions:[...F.positions],
   areas:F.regions.length?[...F.regions]:['全国'],
   goal:{name:F.goalMain,unit:'%',base,target,current:base,dir:F.goalDir||'高'},
   modules:modLabels.length?modLabels:['知识与QA学习','KP诊断测验'],
   hasOffline:!!offNode,classPub:offNode?offNode.classPub!==false:false,
   classes:classes.length?classes:(offNode?['华东 1 班','华北 1 班']:[]),
   approver:offNode?.approver||'门店店长',
   status:'进行中',start:F.start,due:F.end,
   type:F.type,sub:F.sub,signup:offNode?.signup||'指派制',
   roster:F.useMid?'导入名单(MID)':'按覆盖角色',quota:offNode?+offNode.quota||0:0,
   rel:F.rel,cycle:+F.cycle||21,grayOn:!!F.grayOn,
   trend:{before:[base-3,base-1,base,base],after:[base+1,base+3,base+5,base+7],control:[base-2,base,base+1,base+1]},
   conclusion:'',log:[`${today()} 总部通过全页表单创建学习项目（${F.type}${F.sub?'·'+F.sub:''} / 对照 ${F.rel}）`]
  })
  if(F.topicId){const tp=db.topicsPool.find(x=>x.id==F.topicId);if(tp){tp.flow='已采纳';tp.projectId=id}}
  db.notices.unshift({text:'新学习项目开放 · '+F.name.trim(),id:null,page:'learn'})
 },()=>{pfDraft=null;nav('projects',{sub:'list'},true);toast('学习项目 '+id+' 已发布')})
}

/* ---------- 5. 培训配置中心（纯粹聚焦培训：考核与指标库 / 培训类型与模块 / 评价维度与权重 / 演示数据） ---------- */
function configPage(){
 const sub=view.cfgSub||'rules'
 const tabs=[['rules','指标库与阈值'],['typeDef','培训类型与模块'],['dims','评价维度与权重'],['data','演示数据与工作区']]
 let body=''
 if(sub=='rules'){
  body=`<div class="twocol">`+
  section('考核与预警阈值',`<form data-f="saveCfg">${field('默认知识点达标线（分）',input('passScore',String(db.cfg?.passScore||80),'','number'))}${field('政策临期提前预警天数',input('expWarn',String(db.cfg?.expWarn||14),'','number'))}${field('单次诊断测抽题数',input('diagCount',String(db.cfg?.diagCount||5),'','number'))}${field('每店每周在途任务上限',input('limit',String(db.cfg?.limit||10),'','number'))}<button class="primary spacing">保存配置</button></form>`)+
  section('评估指标库',`<div class="tblwrap"><table class="cms-table"><thead><tr><th>指标名称与口径</th><th style="width:75px">目标</th><th style="width:85px;text-align:right">状态</th></tr></thead><tbody>${(db.indicators||[]).map(ind=>`<tr><td><b>${esc(ind.name)}</b><div class="muted" style="font-size:12px">${esc(ind.src)} · ${esc(ind.formula)}</div></td><td>${ind.target}%</td><td style="text-align:right">${btn('toggleIndicator',ind.on?'已启用':'已停用','',(ind.on?'light':'outline')+' slim',ind.id)}</td></tr>`).join('')}</tbody></table></div>`,btn('newIndicatorModal','新增指标','plus','outline slim'))+
  `</div>`
 }else if(sub=='typeDef'){
  const rows=Object.entries(TYPE_DEF)
  body=`<div class="twocol">`+
  section('培训类型默认值',`<div class="tblwrap"><table class="cms-table"><thead><tr><th>培训类型</th><th>主指标</th><th>辅助指标</th><th style="width:150px">对照方式</th><th style="width:80px">观察周期</th></tr></thead><tbody>${rows.map(([k,v])=>`<tr><td><b>${esc(k)}</b>${TRAIN_SUBS[k]?`<div class="muted" style="font-size:12px">${TRAIN_SUBS[k].join(' / ')}</div>`:''}</td><td>${esc(v.main)}</td><td class="muted" style="font-size:12px">${v.aux.join(' / ')}</td><td>${tag(v.rel,v.rel=='A'||v.rel=='B'?'teal':v.rel=='F'||v.rel=='G'?'red':'blue')} ${esc(REL_METHOD[v.rel].n)}<div class="muted" style="font-size:12px">可信度 ${REL_METHOD[v.rel].trust}</div></td><td>${v.cycle} 天</td></tr>`).join('')}</tbody></table></div>`,btn('newTypeModal','新增培训类型','plus','outline slim'))+
  section('学习模块类型（6 类标准节点）',NODE_KINDS.map(n=>`<div class="row spacing" style="justify-content:space-between"><div class="row" style="gap:8px">${tag(n.name,'blue')}<small class="muted">${esc(n.subs.join(' / '))}</small></div><small class="muted">节点</small></div>`).join(''))+
  `</div>`+
  section('对照方式可信度（A–G）',`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:60px">代号</th><th style="width:160px">对照方式</th><th style="width:80px">可信度</th><th>说明</th></tr></thead><tbody>${Object.entries(REL_METHOD).map(([k,v])=>`<tr><td><b>${k}</b></td><td>${esc(v.n)}</td><td>${tag(v.trust,v.trust=='高'?'teal':v.trust=='中'?'blue':'red')}</td><td class="muted" style="font-size:12px">${esc(v.why)}</td></tr>`).join('')}</tbody></table></div>`)
 }else if(sub=='dims'){
  const dims=evalDimsOf()
  body=section('员工能力评价维度与双圈雷达权重',`<form data-f="saveEvalDims"><div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:150px">能力维度</th><th style="width:110px">权重 (%)</th><th style="width:110px">全城标尺</th><th>关联知识点（决定外圈学/考分）</th></tr></thead><tbody>${dims.map(d=>`<tr><td><b>${esc(d.name)}</b></td><td><input type="number" name="wt_${d.dk}" value="${d.weight}" style="width:76px"></td><td><input type="number" name="tg_${d.dk}" value="${d.target}" style="width:76px"></td><td>${d.kps.map(k=>tag(k,'purple')).join(' ')}</td></tr>`).join('')}</tbody></table></div><div class="between spacing" style="margin-bottom:0"><small class="muted">权重总计：${dims.reduce((s,d)=>s+Number(d.weight||0),0)}% · 实时驱动群体与个人双圈雷达图</small><button class="primary">保存维度配置</button></div></form>`)
 }else{
  body=workspacePanel()+section('本地存储与演示数据',`<p>当前数据存储于本地浏览器（共 ${db.docs.length} 条知识、${db.kps.length} 个知识点、${db.classes.length} 门课程、${(db.drills||[]).length} 个演练、${db.projects.length} 个学习项目）。</p><div class="row spacing">${btn('reset','恢复初始演示数据','rotate-ccw','danger')}</div>`)
 }
 return pageHead('配置中心','维护培训指标库、考核阈值、培训类型、能力维度权重与工作区数据。',go('catalogCfg','管理知识目录 →','list-tree','outline'))+
 `<div class="panel">${row(...tabs.map(([k,l])=>btn('cfgSub',l,'','chip '+(sub==k?'selected':''),k)))}</div>`+body
}

function newTypeModal(){
 openModal('新增培训类型',`<form data-f="addTrainType">${field('类型名称 *',input('name','','例如：季度复训'))}${field('主指标 *',select('main',(db.indicators||[]).map(i=>i.name).concat([...new Set(Object.values(TYPE_DEF).map(v=>v.main))]),TYPE_DEF['新品训'].main))}${field('辅助指标',input('aux','','用 / 分隔，例如：试驾→锁单率'))}<div class="twocol">${field('对照方式',`<select name="rel">${Object.entries(REL_METHOD).map(([k,v])=>`<option value="${k}">${k} ${v.n}</option>`).join('')}</select>`)}${field('观察周期（天）',input('cycle','21','','number'))}</div><button class="primary full spacing">保存类型</button></form>`)
}
function addTrainType(f){
 if(!f.name.trim())return toast('请填写类型名称')
 TYPE_DEF[f.name.trim()]={main:f.main||'考试通过率',aux:String(f.aux||'').split('/').map(x=>x.trim()).filter(Boolean),rel:f.rel||'A',cycle:+f.cycle||21}
 if(!TRAIN_TYPES.includes(f.name.trim()))TRAIN_TYPES.push(f.name.trim())
 save();closeModal();render(true);toast('已新增培训类型')
}

function newIndicatorModal(){
 openModal('新增业务评估指标',`<form data-f="addIndicator">${field('指标名称 *',input('name','','例如：试驾预约转化率'))}${field('数据来源 *',input('src','门店运营 / BI 看板'))}${field('计算口径（分子 ÷ 分母）*',input('formula','','成功转化数 ÷ 总接待数'))}<div class="twocol">${field('目标值 (%)',input('target','90','','number'))}${field('方向',select('dir',['高','低'],'高'))}</div><button class="primary full spacing">保存并启用</button></form>`)
}
function addIndicator(f){
 if(!f.name.trim())return toast('请填写指标名称')
 db.indicators||=[]
 db.indicators.push({id:'IND-'+String(db.indicators.length+1).padStart(2,'0'),name:f.name.trim(),src:f.src.trim()||'人工录入',cat:'biz',formula:f.formula.trim()||'达标数 ÷ 总数',dir:f.dir||'高',target:+f.target||90,on:true})
 save();closeModal();render(true);toast('已新增评估指标')
}
