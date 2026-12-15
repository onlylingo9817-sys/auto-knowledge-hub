/* ========== 培训全链路专属页面：培训工作台 / 独立课题池 / 上架发布队列 / 配置中心 ========== */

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
  ...(maySeePage('publish')?[[ '03 定稿上架','上架发布',`${pubCnt} 已上架`,`${unpubCls.length+unpubDr.length} 待上架`,'publish']]:[]),
  ['04 组织实施','学习项目',`${db.projects.length} 项目`,`${pendApps.length} 待审 · ${openRem.length} 补训`,'projects'],
  ['05 门店落地','入店辅导与晨会',`${db.storeCoaching.length} 辅导`,`${db.classes.filter(c=>courseOwner(c)&&active(c)).length} 门场景课`,'training'],
  ['06 效果闭环','人员与效果',`${db.projects.filter(p=>p.status=='已结项').length} 已结项`,`${waitClose.length} 待结项`,'stats']
 ]

 const tabs=[['work','今日待办'],['overview','闭环总览'],['rules','流程规则']]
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
  const rdyVals=people.map((_,i)=>calcReadiness(i).val).filter(v=>v!=null)
  const avgRdy=rdyVals.length?Math.round(rdyVals.reduce((a,b)=>a+b,0)/rdyVals.length):0
  body=`<div class="kpis"><section class="panel"><div class="muted">全员平均就绪度</div><h1>${avgRdy||'—'} 分</h1><small>达标线 ${db.cfg?.passScore||80} 分</small></section><section class="panel"><div class="muted">学习项目结业</div><h1>${grads} / ${db.enrollments.length}</h1><small>${db.projects.length} 个学习项目</small></section><section class="panel"><div class="muted">知识点备料完整率</div><h1>${Math.round(100*(db.kps.length-gapKps.length)/Math.max(1,db.kps.length))}%</h1><small>${db.kps.length-gapKps.length} / ${db.kps.length} 点齐全</small></section><section class="panel"><div class="muted">待核销补训</div><h1>${openRem.length}</h1><small>逾期 ${ovRem.length} 项</small></section></div>`+
  section('知识点备料健康度一览',`<div class="tblwrap"><table class="cms-table"><thead><tr><th>知识点</th><th style="width:70px">知识</th><th style="width:70px">课程</th><th style="width:70px">题库</th><th style="width:70px">演练</th><th style="width:120px">状态</th><th style="width:90px;text-align:right">操作</th></tr></thead><tbody>${db.kps.map(k=>{const a=kpAssets(k.id);return `<tr><td><div class="row" style="gap:6px">${tag(k.id,'purple')}<b>${esc(k.name)}</b></div></td><td>${a.docs.length}</td><td>${a.cls.length}</td><td>${a.qs.length}</td><td>${a.drills.length}</td><td>${a.missing.length?tag(a.missing.join('·'),'orange'):tag('齐全','teal')}</td><td style="text-align:right">${btn('openKp','管理','arrow-up-right','outline slim',k.id)}</td></tr>`}).join('')}</tbody></table></div>`)
 }else{
  body=section('培训闭环流转规则',`<div class="twocol">
   <div class="subcard"><h4>1. 发现与课题立项</h4><p class="muted" style="margin-top:6px">来自录音质检、合规抽检、一线搜问盲区的共性问题进入「课题池」，评估后可转为「学习项目」或先补微知识 QA。</p></div>
   <div class="subcard"><h4>2. 知识点四维备料</h4><p class="muted" style="margin-top:6px">以知识点 (KP) 为枢纽统一挂载「知识 + 课程 + 题库 + 情景演练」，源知识换版时自动标黄提醒复核，历史成绩不清空。</p></div>
   <div class="subcard"><h4>3. 定稿与上架分离</h4><p class="muted" style="margin-top:6px">新建课程与情景演练默认「待上架」，须在「上架发布」确认上架后一线端才可见，支持首页推荐位配置。</p></div>
   <div class="subcard"><h4>4. 人 × 知识点补训核销</h4><p class="muted" style="margin-top:6px">换版重考、实操回炉、错题专项统一收编至补训核销队列，按人 × 知识点跟踪，复测达标后自动关闭。</p></div>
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
  ...db.classes.filter(c=>canPublishAsset(c)).map(c=>({kind:'场景课',key:'c:'+c.id,id:c.id,title:c.title,kps:c.kps||(c.kp?[c.kp]:[]),role:c.role,meta:`KB-${c.k} v${c.v} · ${c.questions.length} 题 · 截止 ${c.due}`,published:c.published!==false,featured:!!c.featured})),
  ...(db.drills||[]).filter(canPublishAsset).map(d=>({kind:'情景演练',key:'d:'+d.id,id:d.id,title:d.title,kps:d.kps||[],role:d.label,meta:`${d.id} · ${d.turns.length} 轮对话 · KB-${d.k}`,published:d.published!==false,featured:!!d.featured}))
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

 return pageHead('上架发布','管理课程与情景演练的上架状态及推荐位，定稿内容确认上架后对一线可见。',row(isOwner()?btn('buildCourse','新建课程','plus','outline'):'',isOwner()?btn('newDrillModal','新建演练','plus','primary'):''))+
 `<section class="panel"><div class="between wrap" style="margin-bottom:12px"><div class="row">${[['wait',`待上架 (${counts.wait})`],['on',`已上架 (${counts.on})`],['feat',`首页推荐位 (${counts.feat})`],['all',`全部 (${counts.all})`]].map(([k,l])=>btn('pubTab',l,'','chip '+(tab==k?'selected':''),k)).join('')}<select data-k="pubKp" aria-label="知识点筛选"><option value="全部" ${kpF=='全部'?'selected':''}>全部知识点</option>${db.kps.map(k=>`<option value="${k.id}" ${kpF==k.id?'selected':''}>${k.id} · ${esc(k.name)}</option>`).join('')}</select></div><form class="inlineform" data-f="pubSearch">${input('q',view.pubQ||'','搜索课程或演练名称')}<button aria-label="搜索">${ic('search')}</button></form></div>`+
 (pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:92px">类型</th><th style="min-width:240px">内容标题与信息</th><th style="width:120px">关联 KP</th><th style="width:95px">状态</th><th style="width:210px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(x=>`<tr><td>${tag(x.kind,x.kind=='场景课'?'teal':'orange')}</td><td><b>${esc(x.title)}</b>${x.featured?tag('首页推荐','blue'):''}<div class="muted" style="font-size:12px;margin-top:3px">${esc(x.meta)}</div></td><td>${x.kps.map(k=>tag(k,'purple')).join(' ')||'<span class="muted">未挂载</span>'}</td><td>${tag(x.published?'已上架':'待上架',x.published?'teal':'orange')}</td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${x.published?btn(x.kind=='场景课'?'toggleFeatClass':'toggleFeatDrill',x.featured?'取消推荐':'设推荐','','outline slim',x.id):''}${btn(x.kind=='场景课'?'togglePubClass':'togglePubDrill',x.published?'下架':'确认上架',x.published?'archive':'cloud-upload',(x.published?'outline':'primary')+' slim',x.id)}</div></td></tr>`).join('')}</tbody></table></div>${pg.barHtml}`:empty('当前分类下暂无内容'))+`</section>`
}

/* ---------- 4. 配置中心（目录与标签 / 指标库与阈值 / 培训类型与模块 / 演示数据） ---------- */
function configPage(){
 const sub=view.cfgSub||'catalog'
 const tabs=[['catalog','目录与标签'],['rules','指标库与阈值'],['typeDef','培训类型与模块'],['data','演示数据']]
 let body=''
 if(sub=='catalog'){
  const tree=catalogTree()
  body=section('知识目录结构（一级 × 二级）',tree.map(g=>`<div class="subcard spacing"><div class="between"><b>${esc(g.name)}</b><small class="muted">${g.children.length} 个二级目录</small></div><div class="row spacing" style="margin-bottom:0">${g.children.map(c=>{const cnt=live().filter(a=>a.folder==c.id).length;const isCus=(db.customFolders||[]).some(x=>x.id==c.id);return `<span class="tag ${isCus?'orange':'gray'}">${esc(c.name)} (${cnt})${isCus?` <button type="button" data-a="delCustomFolder" data-v="${esc(c.id)}" title="删除自定义目录">×</button>`:''}</span>`}).join('')}</div></div>`).join(''),btn('newFolderModal','新增二级目录','plus','primary slim'))
 }else if(sub=='rules'){
  body=`<div class="twocol">`+
  section('考核与预警阈值',`<form data-f="saveCfg">${field('默认知识点达标线（分）',input('passScore',String(db.cfg?.passScore||80),'','number'))}${field('政策临期提前预警天数',input('expWarn',String(db.cfg?.expWarn||14),'','number'))}${field('单次诊断测抽题数',input('diagCount',String(db.cfg?.diagCount||5),'','number'))}<button class="primary spacing">保存配置</button></form>`)+
  section('评估指标库',`<div class="tblwrap"><table class="cms-table"><thead><tr><th>指标名称与口径</th><th style="width:75px">目标</th><th style="width:85px;text-align:right">状态</th></tr></thead><tbody>${(db.indicators||[]).map(ind=>`<tr><td><b>${esc(ind.name)}</b><div class="muted" style="font-size:12px">${esc(ind.src)} · ${esc(ind.formula)}</div></td><td>${ind.target}%</td><td style="text-align:right">${btn('toggleIndicator',ind.on?'已启用':'已停用','',(ind.on?'light':'outline')+' slim',ind.id)}</td></tr>`).join('')}</tbody></table></div>`,btn('newIndicatorModal','新增指标','plus','outline slim'))+
  `</div>`
 }else if(sub=='typeDef'){
  const rows=Object.entries(TYPE_DEF)
  body=`<div class="twocol">`+
  section('培训类型默认值',`<div class="tblwrap"><table class="cms-table"><thead><tr><th>培训类型</th><th>主指标</th><th>辅助指标</th><th style="width:150px">对照方式</th><th style="width:80px">观察周期</th></tr></thead><tbody>${rows.map(([k,v])=>`<tr><td><b>${esc(k)}</b>${TRAIN_SUBS[k]?`<div class="muted" style="font-size:12px">${TRAIN_SUBS[k].join(' / ')}</div>`:''}</td><td>${esc(v.main)}</td><td class="muted" style="font-size:12px">${v.aux.join(' / ')}</td><td>${tag(v.rel,v.rel=='A'||v.rel=='B'?'teal':v.rel=='F'||v.rel=='G'?'red':'blue')} ${esc(REL_METHOD[v.rel].n)}<div class="muted" style="font-size:12px">可信度 ${REL_METHOD[v.rel].trust}</div></td><td>${v.cycle} 天</td></tr>`).join('')}</tbody></table></div>`,btn('newTypeModal','新增培训类型','plus','outline slim'))+
  section('学习模块类型',NODE_KINDS.map(n=>`<div class="row spacing" style="justify-content:space-between"><div class="row" style="gap:8px">${tag(n.name,'blue')}<small class="muted">${esc(n.subs.join(' / '))}</small></div><small class="muted">节点</small></div>`).join(''))+
  `</div>`+
  `<div class="twocol">`+
  section('下发约束',`<div class="tblwrap"><table class="cms-table"><tbody><tr><td>每店每周在途上限</td><td><b>${(db.cfg&&db.cfg.limit)||10}</b> 条</td></tr><tr><td>考试及格线</td><td><b>${(db.cfg&&db.cfg.passScore)||80}</b> 分</td></tr><tr><td>知识临期预警</td><td><b>${(db.cfg&&db.cfg.expWarn)||14}</b> 天</td></tr><tr><td>禁说词</td><td>${(db.cfg&&db.cfg.banned||['最低价','保证','绝对','100%','稳赚','包退']).map(t=>tag(t,'red')).join(' ')}</td></tr></tbody></table></div>`)+
  section('对照方式可信度',`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:60px">代号</th><th>方式</th><th style="width:80px">可信度</th><th>说明</th></tr></thead><tbody>${Object.entries(REL_METHOD).map(([k,v])=>`<tr><td><b>${k}</b></td><td>${esc(v.n)}</td><td>${tag(v.trust,v.trust=='高'?'teal':v.trust=='中'?'blue':'red')}</td><td class="muted" style="font-size:12px">${esc(v.why)}</td></tr>`).join('')}</tbody></table></div>`)+
  `</div>`
 }else{
  body=workspacePanel()+section('本地存储与演示数据',`<p>当前数据存储于本地浏览器（共 ${db.docs.length} 条知识、${db.kps.length} 个知识点、${db.classes.length} 门课程、${(db.drills||[]).length} 个演练、${db.projects.length} 个学习项目）。</p><div class="row spacing">${btn('reset','恢复初始演示数据','rotate-ccw','danger')}</div>`)
 }
 return pageHead('配置中心','维护目录结构、考核阈值、培训类型与评估指标库。')+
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
