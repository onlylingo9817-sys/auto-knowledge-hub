const colorFor=status=>({'已发布':'teal','草稿':'gray','已退回':'red','待审核':'orange','待受理':'orange','处理中':'blue','已解决':'teal','已归档':'gray','已过期':'red'}[status])
const statusTag=s=>tag(s,colorFor(s))
const field=(label,inside,extra='')=>`<label class="field ${extra}"><span>${label}</span>${inside}</label>`
const input=(n,v='',ph='',kind='text')=>`<input type="${kind}" name="${n}" value="${esc(v)}" placeholder="${esc(ph)}">`
const area=(n,v='',ph='',rows=3)=>`<textarea name="${n}" rows="${rows}" placeholder="${esc(ph)}">${esc(v)}</textarea>`
const select=(n,l,v)=>`<select name="${n}">${opts(l,v)}</select>`
function filterBar(all,tab,selected){
 return row(...all.map(k=>btn('tab',k+' '+tab.filter(x=>k=='全部'||x.status==k).length,'','chip '+(k==selected?'selected':''),k)))
}
function desk(){
 const audit=view.p=='review',tab=view.tab||(audit?'待审核':'全部'),words=view.words||''
 const items=[...db.review.filter(canDraft),...db.docs.filter(canEdit).map(a=>({...a,status:a.archived?'已归档':valid(a)?'已发布':'已过期'}))].filter(a=>!audit||['已退回','待审核'].includes(a.status))
 const list=items.filter(a=>(tab=='全部'||a.status==tab)&&norm(a.title+a.tags+a.owner+'KB'+a.id).includes(norm(words)))
 return pageHead(names[view.p],audit?'核对适用范围、来源与版本差异，退回修改或发布至全端。':'草稿、审核稿和已发布版本分开保存。修订期间旧版仍可查阅。',audit?go('manage','全部内容','files','outline'):row(rbutton('start','file-up','导入资料','outline'),btn('new','新建知识','plus','primary')))+
 `<section class="panel"><div class="filters">${filterBar(audit?['待审核','已退回']:['全部','草稿','待审核','已退回','已发布','已过期','已归档'],items,tab)}<form class="inlineform" data-f="words">${input('q',words,'搜索标题、编号或标签')}<button aria-label="筛选">${ic('search')}</button></form></div>
 ${list.length?list.map(a=>{let pending=a.status=='待审核',liveDoc=['已发布','已归档','已过期'].includes(a.status)
 return `<div class="record"><div><div class="row">${statusTag(a.status)}${scopeTag(a)}<b>${esc(a.title||'未命名知识')}</b></div><div class="muted">KB-${a.id} · v${esc(a.v)}　${depts[a.d]}专区 / ${esc(a.type)}　${esc(a.date)}</div>${!liveDoc&&a.note?'<p>修订说明 · '+esc(a.note)+'</p>':''}${!liveDoc&&a.reason?'<p class="err">退回意见 · '+esc(a.reason)+'</p>':''}</div><div class="row">${pending?btn('audit','审核','circle-check','light',a.id):liveDoc?row(btn('versions','版本','','link subtle',a.id),valid(a)?btn('archive','归档','','link subtle',a.id):'',btn('edit',byId(a.id)?'查看修订':a.archived?'恢复修订':'修订','pencil-line','outline',a.id)):btn('edit','继续编辑','pencil-line','outline',a.id)}</div></div>`}).join(''):empty('没有符合条件的内容','可以切换状态或清空搜索关键字。')}</section>`
}
function nextVer(a){const vs=a.v.split('.');return vs[0]+'.'+(+vs[1]+1)}
function edit(id,seed={}){
 const old=doc(id),draft=byId(id)
 if((old&&!canEdit(old))||(draft&&!canDraft(draft)))return toast('当前身份不能修订此内容')
 if(draft?.status=='待审核')return audit(id)
 const data=draft||{id:id?+id:null,d:0,title:'',type:'产品手册',m:'通用',area:'全国',v:'1.0',hits:0,tags:'',steps:[],ref:'',answer:'',say:'',end:'',note:'',past:[],...(old?{...old,note:'',v:nextVer(old)}:{}),...seed}
 nav('edit',{id:data.id,data})
}
function editor(){
 const a=view.data
 return `<form id="editor" data-f="editor"><div class="pagehead"><div><h1>${a.id?'编辑知识':'新建知识'}</h1><div class="muted">v${esc(a.v)} · 草稿不会进入一线检索。带 * 的字段为提审必填项。</div></div>${row(rbutton('import','file-up','导入资料','outline'),btn('draft','保存草稿','save','outline'),btn('preflight','预览并提审','send','primary'))}</div>
 ${a.reason?'<div class="warn">退回意见 · '+esc(a.reason)+'</div>':''}
 ${a.ticket?'<div class="summary">关联反馈 #'+a.ticket+' · '+esc(db.tickets.find(x=>x.id==a.ticket)?.msg)+'</div>':''}
 ${richPanel()}
 <div class="split"><div class="column">${section('知识摘要与检索','<p class="muted">以下字段按整篇范围可见，供搜索和 AI 使用。请勿复制受限段落。</p>'+field('标题 *',input('title',a.title,'用一句话说明要解决的问题'))+`<div class="twocol">${field('业务专区',select('d',depts,depts[a.d]))}${field('知识类型',select('type',Object.keys(types),a.type))}</div>`+field('核心结论 *',area('answer',a.answer,'直接、完整地回答一个问题，写明条件和例外。'))+field('操作要点 * · 每行一条，用「｜」分开小标题与说明',area('steps',a.steps.join('\n'),'核对信息｜先确认车型和年款。\n告知客户｜说明下一步安排。',6))+field('讲解参考 · 不会直接发布到对外页',area('say',a.say,'只填写可直接转述给客户的内容。')))}</div><div class="column">
 ${section('可见范围',scopePick(a))}${section('适用与检索',field('适用车型',select('m',['通用',...models],a.m))+field('适用地区',select('area',['全国','上海','杭州','北京','深圳','广州','成都'],a.area))+field('失效日期 · 留空为长期',input('end',a.end,'','date'))+field('检索词 * · 空格分隔',area('tags',a.tags,'客户问法、同义词和功能名称',2)))}
 ${section('发布依据',field('来源与章节 *',input('ref',a.ref,'例如，交付手册第 3 章'))+field('修订说明 *',area('note',a.note,'注明本次新增或修改的要点',2))+'<small>归属部门将根据所选业务专区自动匹配。</small>')}</div></div></form>`
}
function getDraft(){
 const data=Object.fromEntries(new FormData($('#editor')))
 for(const k in data)data[k]=data[k].trim()
 data.steps=data.steps.split('\n').map(x=>x.trim()).filter(Boolean)
 data.d=depts.indexOf(data.d);data.owner=teams[data.d]
 return {...view.data,...data,blocks:richSnapshot(),authorRole:whoAmI(),released:null,date:today(),archived:false}
}
function preflight(){
 const a=getDraft()
 for(const [n,k] of Object.entries({title:'标题',answer:'核心结论',steps:'操作要点',tags:'检索词',ref:'来源与章节',note:'修订说明'})){
  if(!a[n].length){$('#editor [name='+n+']').focus();return toast('请填写'+k)}
 }
 if(!isHQ()&&!mixedEditorAllowed(a))return toast('包含其他岗位专属内容，请调整分段范围后再提审')
 if(richInvalid(a))return toast('有内容与整篇范围冲突，请调整标红的章节')
 if(a.end&&a.end<today())return toast('失效日期不能早于今天')
 if(/1[3-9]\d{9}/.test([a.answer,a.title,a.say,a.steps.join(' '),a.tags,a.ref,a.note,...a.blocks.map(b=>b.label+' '+readPlain(b.html))].join(' ')))return toast('疑似含有手机号，请先脱敏')
 if([...db.docs,...db.review].filter(canRead).some(x=>x.id!=a.id&&norm(x.title)==norm(a.title)&&x.area==a.area&&x.m==a.m))return toast('已有同名知识，请检查适用范围或修订原文')
 openModal('发布前预览 · v'+a.v,previewArticle(a)+`<div class="summary">必填字段已齐全。请人工确认内容、出处和对客口径。</div>`+row(btn('close','继续修改','','outline'),btn('submit','确认提交审核','send','primary')),true)
}
let savingReview=false
async function persistReview(rollback){
 savingReview=true
 const shell=$('#app'),overlay=$('#overlay')
 shell.inert=overlay.inert=true
 try{
  if(await save())return true
 }finally{
  savingReview=false
  shell.inert=overlay.inert=false
 }
 db=rollback
 toast('本地写入失败，本次修改未生效。请释放空间或减少图片后重试。')
 return false
}
async function saveDraft(submit=false){
 if(savingReview)return
 const rollback=structuredClone(db)
 const a=getDraft()
 a.id=a.id||db.next++;a.status=submit?'待审核':'草稿';if(submit)delete a.reason
 db.review=[a,...db.review.filter(x=>x.id!=a.id)]
 if(a.ticket){let t=db.tickets.find(t=>t.id==a.ticket);t.related=a.id;t.state='处理中'}
 if(submit)db.notices.unshift({text:'有新的知识等待审核 · '+a.title,id:null,page:'review',actor:whoAmI()})
 if(!await persistReview(rollback))return
 window.finishedEdit=true
 dirty=false;nav(submit?'review':'manage',{tab:a.status},true);toast(submit?'已进入审核队列':'草稿已保存')
}
function previewArticle(a){return `<div class="sample"><h2>${esc(a.title)}</h2>${row(scopeTag(a),tag(depts[a.d]),tag(a.type),tag(a.m,'blue'),tag(a.area,'blue'),tag(a.end?'有效至 '+a.end:'长期有效'))}<div class="summary pre">${esc(a.answer)}</div>${steps(a)}${richRead(a,'review')}${a.say?'<div class="speech"><b>对客话术</b><p>'+esc(a.say)+'</p></div>':'<p class="muted">仅内部使用</p>'}<p>来源 · ${esc(a.ref)}</p><p>检索词 · ${esc(a.tags)}</p><p>修订说明 · ${esc(a.note||'首版')}</p></div>`}
function audit(id){
 if(!canDraft(byId(id))||byId(id).status!='待审核')return toast('当前没有可审核的稿件')
 const a=byId(id),old=doc(id)
 const changes=old?Object.entries({scope:'可见范围',title:'标题',d:'专区',type:'类型',answer:'核心结论',steps:'操作步骤',say:'对客话术',ref:'依据',tags:'检索词',m:'车型',area:'地区',end:'有效期'}).filter(([k])=>String(old[k])!=String(a[k])).map(([k,t])=>`<div class="difference"><b>${t}</b><del>${esc(k=='scope'?scopeNames[scopeOf(old)]:k=='d'?depts[old.d]:old[k]||'空')}</del><ins>${esc(k=='scope'?scopeNames[scopeOf(a)]:k=='d'?depts[a.d]:a[k]||'空')}</ins></div>`).join(''):''
 openModal('审核发布 · KB-'+id,`<h3>${old?'版本变更　v'+old.v+' → v'+a.v:'新增知识 · v1.0'}</h3>${blockChanges(old,a)}${changes||'<p class="muted">请核对完整内容与发布依据。</p>'}<div class="divider"></div>${previewArticle(a)}<div class="divider"></div><label class="row spacing"><input id="alsoTrain" type="checkbox">通过后${db.classes.some(c=>c.k==id&&!c.retired)?'复核关联课程并下发复训':'转为培训，编辑场景题'}</label>${field('审核意见 · 退回时必填',area('opinion','','请说明需要调整的内容',2))}<label class="row spacing"><input type="checkbox" id="verified">已核对来源、适用条件、分段范围和对客表述</label>${row(btn('reject','退回修改','undo-2','outline',id),btn('publish','通过并发布','check','primary',id))}`,true)
}
async function decide(id,ok){
 if(savingReview||!canDraft(byId(id))||byId(id).status!='待审核')return toast('当前没有可审核的稿件')
 const a=byId(id),opinion=$('.modal textarea').value.trim(),old=doc(id)
 if(!ok&&!opinion)return toast('请填写退回意见')
 if(ok&&!$('#verified').checked)return toast('请先勾选审核确认')
 if(ok&&a.end&&a.end<today())return toast('内容已过期，请退回修改')
 const rollback=structuredClone(db)
 if(!ok){a.status='已退回';a.reason=opinion;recordNotice('知识已退回 · '+a.title,null,'manage')}
 else{
  const past=old?[{...old,past:[]},...old.past]:[]
  if(old?.released)recordSecurityEvent('来源换版 · 原对外卡片停用',old)
  const published={...a,released:null,hits:old?.hits||0,date:today(),opinion,past,status:'已发布'}
  delete published.ticket
  db.docs=[published,...db.docs.filter(x=>x.id!=id)]
  db.review=db.review.filter(x=>x.id!=id);db.stats.pub++
  if(a.ticket){const t=db.tickets.find(x=>x.id==a.ticket);if(t){
    const individual=['服务跟进','交付异常'].includes(t.kind)
    t.state=individual?'处理中':'已解决';t.response='已发布《'+a.title+'》v'+a.v+(individual?'，请单独确认客户处理结果。':'');t.related=a.id;recordNotice('反馈 #'+a.ticket+(individual?' 关联知识已发布，待确认个案':' 已解决'),a.id)
   }}
  recordNotice('已发布 · '+a.title+' v'+a.v,a.id)
 }
 const link=ok&&$('#alsoTrain').checked
 const affected=db.classes.filter(c=>c.k==id&&!c.retired)
 if(ok&&affected.length)recordNotice('知识已更新，'+affected.length+' 门课程需复核',null,'training')
 if(!await persistReview(rollback))return
 closeModal();render(true);if(link&&canEdit(doc(id)))return buildCourse(+id,affected[0]?.id)
 toast(ok?'已发布，搜索和 AI 可使用新版':'已退回，作者可继续修改')
}
function versions(id){
 const a=doc(id)
 openModal('版本记录 · KB-'+id,[a,...a.past].map((x,i)=>!canRead(x)||(!isHQ()&&!mixedEditorAllowed(x))?'':`<div class="version"><div class="between"><b>v${esc(x.v)} · ${esc(x.date)}</b>${!i?statusTag(a.archived?'已归档':valid(a)?'已发布':'已过期'):byId(id)?tag('历史版本'):btn('restore','基于此版修订','undo-2','link blueText',id+'-'+i)}</div><details><summary>${esc(x.note||'查看该版内容')}</summary>${previewArticle(x)}</details></div>`).join(''),true)
}
function feedback(id='',q='',kind='内容纠错'){
 const a=doc(id)
 openModal('提交反馈',`<form data-f="feedback">${a?'<div class="summary">关联 《'+esc(a.title)+'》 v'+a.v+'</div>':''}<input type="hidden" name="id" value="${esc(id)}">${field('反馈类型',select('kind',['内容缺失','内容纠错','服务跟进','交付异常','体验建议'],a?kind:kind=='内容纠错'?'内容缺失':kind))}${field('问题描述 *',area('msg',q,'写明遇到的场景和期望，避免填写个人敏感信息。',5))}<p class="muted">工单会进入本地「反馈工单」列表，方便总部跟进。</p><div class="row spacing"><button class="primary">${ic('send')}提交工单</button>${btn('close','取消','','outline')}</div></form>`)
}
function submitTicket(kind,msg,id){
 if(!msg.trim())return toast('请填写问题描述')
 const t={id:db.tickets.length+1,kind,msg:msg.trim(),actor:whoAmI(),date:today(),by:roles[whoAmI()][0],state:'待受理',doc:+id,v:doc(id)?.v}
 db.tickets.unshift(t);notify('新增'+kind+'工单 #'+t.id,null,'ticket')
 return t
}
function tickets(){
 const tab=view.tab||'全部',items=db.tickets.filter(visibleTicket).map(t=>({...t,status:t.state})),list=items.filter(t=>tab=='全部'||t.state==tab)
 return pageHead('反馈工单','从问题受理到知识修订，处理结果将回传至消息中心。',btn('fb','提交反馈','plus','primary'))+`<section class="panel">${filterBar(['全部','待受理','处理中','已解决'],items,tab)}<div class="divider"></div>${list.length?list.map(t=>`<div class="record ticket"><div><div class="row">${statusTag(t.state)}<b>#${t.id}　${esc(t.kind)}</b><small>${esc(t.by)} · ${esc(t.date)}</small></div><p class="pre">${esc(t.msg)}</p>${t.doc&&doc(t.doc)?btn('doc','关联 '+esc(doc(t.doc).title)+' v'+t.v,'book-open','link blueText',t.doc):''}${t.response?'<div class="reply">处理结果 · '+esc(t.response)+'</div>':''}</div><div class="row">${t.state=='已解决'?(t.related?btn('doc','已发布知识','file-check-2','light',t.related):tag('已闭环','teal')):t.state=='待受理'?btn('accept','受理工单','check','light',t.id):t.related?(byId(t.related)?btn('edit','查看修订','pencil-line','outline',t.related):row(btn('doc','已发布知识','file-check-2','light',t.related),btn('resolve','回复并解决','','outline',t.id))):row(isOwner()?btn('convert','转为知识','file-plus-2','light',t.id):'',btn('resolve','回复并解决','','outline',t.id))}</div></div>`).join(''):empty('暂无此状态的工单')}</section>`
}
function statsPage(){
 const records=db.logs.filter(x=>!x.id||canRead(doc(x.id))),n=records.length,bad=records.filter(x=>!x.id),done=db.tickets.filter(visibleTicket).filter(t=>t.state=='已解决').length
 const kpis=[['可用知识',live().length+' 条','本地发布 '+db.stats.pub+' 次','library-big'],['知识阅读',db.stats.read+' 次','当前演示期间','eye'],['AI 命中率',n?Math.round(100-100*bad.length/n)+'%':'—',n+' 次提问，'+bad.filter(x=>branchStatus(x)=='未命中').length+' 条知识缺口','sparkles'],['工单解决率',Math.round(done/Math.max(1,db.tickets.filter(visibleTicket).length)*100)+'%',done+' / '+db.tickets.filter(visibleTicket).length+' 单已解决','circle-check-big']]
 const count=depts.map((d,i)=>live().filter(x=>x.d==i).length)
 const expires=live().filter(x=>x.end&&Date.parse(x.end)-Date.parse(today())<31*864e5)
 return pageHead('运营看板','基于本机演示记录，含预置内容和工单。AI 统计仅保留最近 300 次提问。',go('ticket','处理工单','messages-square','outline'))+
 `<div class="kpis">${kpis.map(([t,num,s,ico],i)=>`<section class="panel"><div class="between">${t}<i class="tile ${palette[i]}">${ic(ico)}</i></div><h1>${num}</h1><small>${s}</small></section>`).join('')}</div><div class="twocol">${section('有效知识分布',depts.map((d,i)=>`<button data-a="zone" data-v="${i}" class="bar"><span>${d}</span><div class="progress ${palette[i]}"><i style="width:${count[i]/Math.max(1,...count)*100}%"></i></div><b>${count[i]}</b></button>`).join(''))}${section('内容健康',`<p>待复核内容 · 30 天内到期 ${expires.length} 条</p>${expires.map(x=>btn('edit',esc(x.title)+' '+tag(x.end,'orange'),'calendar-clock','lineitem',x.id)).join('')}${btn('go','审核队列 · '+db.review.filter(a=>canDraft(a)&&a.status=='待审核').length+' 条待审'+ic('chevron-right',16),'file-clock','lineitem','review')}${btn('go','历史归档及过期 · '+db.docs.filter(a=>canRead(a)&&!effective(a)).length+' 条'+ic('chevron-right',16),'archive','lineitem','manage')}`)}</div>
 ${section('培训与知识更新',row(tag(db.classes.filter(active).length+' 门有效课程','blue'),tag(db.classes.filter(c=>courseOwner(c)&&!active(c)&&!c.retired).length+' 门待复核','orange'),go('training','查看错题与复训','arrow-up-right','link blueText')))}
 ${section('近期提问与知识缺口',n?records.slice(0,15).map(x=>`<div class="record">${row(tag(branchStatus(x),x.id?'teal':branchStatus(x)=='未命中'?'orange':'blue'),esc(x.q))}${x.id?btn('doc','KB-'+x.id+' v'+x.v,'book-open','link blueText',x.id):branchStatus(x)=='未命中'?btn('gap','登记缺口','plus','link blueText',x.q):btn('search','查看处理方式','arrow-up-right','link blueText',x.q)}</div>`).join(''):empty('还没有提问记录','从工作台搜索或打开 AI 问答后，这里会更新。',go('ai','前往提问','sparkles','light')))}`
}
