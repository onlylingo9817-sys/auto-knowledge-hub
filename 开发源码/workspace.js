// 涉及多条记录的变更共用一次写入。同步存储时保留原有同步交互。
let savingWorkflow=false
function commitWorkflow(change,success){
 if(savingWorkflow||savingReview)return toast('正在保存，请稍候')
 const before=structuredClone(db)
 savingWorkflow=true
 const finish=ok=>{
  savingWorkflow=false
  $('#app').inert=$('#overlay').inert=false
  if(!ok){db=before;toast(embedded?'保存失败或主窗口已变化，请保留输入并刷新分屏':'保存失败，请保留输入并重试');return false}
  success()
  syncSplitFrame()
  return true
 }
 try{change()}catch(e){finish(false);throw e}
 const result=save()
 if(typeof result==='boolean')return finish(memoryOnly?true:result)
 $('#app').inert=$('#overlay').inert=true
 return result.then(finish,()=>finish(false))
}

function receiveWorkspace(next){
 if(!embedded||next.revision<=db.revision)return
 const switched=next.actor!==db.actor
 db=next
 if(switched){purgeRoleView();render();return}
 refreshSharedView()
}
// 声明式页面有效性校验表：各业务页面自声明依赖数据是否仍有效，避免特例分支散落
const pageValidators={
 course:()=>canStudy(classOf(view.id)),
 coach:()=>{const s=db.sessions?.[view.session],d=drillById(view.drillId);return !!s&&!!d&&verCompatible(doc(d.k),s.v)&&availableCase(d)},
 check:()=>valid(doc(102))&&(!view.practice||canStudy(classOf(view.practice))),
 search:()=>!view.ans?.id||(valid(doc(view.ans.id))&&verCompatible(doc(view.ans.id),view.ans.v)),
 ai:()=>!conversation.some(x=>x.id&&(!valid(doc(x.id))||!verCompatible(doc(x.id),x.v))),
 detail:()=>valid(doc(view.id)),
 projects:()=>maySeePage('projects'),
 signoff:()=>maySeePage('signoff')
}
function refreshSharedView(){
 // 保留正在填写的表单，提交时会重新核对当前版本。
 const checkPage=pageValidators[view.p]
 if(checkPage&&!checkPage()){render(true);return}
 if(modal?.title?.startsWith('必签新政')&&!db.signoffs.some(s=>modal.title.includes(s.id)&&signCurrent(s))){closeModal();toast('必签依据已变更，请重新打开任务')}
 if(modal&&typeof projExamState!=='undefined'&&projExamState){
  const st=projExamState,p=db.projects.find(x=>x.id===st.projId),e=db.enrollments.find(x=>x.id===st.enrollId)
  const staleQ=(st.qs||[]).some(q=>{const live=db.diagQuestions.find(x=>x.id===q.id);return !live||live.reviewStatus==='pending'||!assetCurrent(live)||JSON.stringify(q)!==JSON.stringify(live)})
  if(!p||!e||e.status!=='已通过'||e.grad||!projectOpen(p)||staleQ){
   projExamState=null;closeModal();toast('项目状态或考核题目已变更，已关闭本次在线考试，请重新进入')
  }
 }
 if(dirty||modal){
  const banner=$('.signbanner')
  if(banner)banner.outerHTML=signoffBannerHtml()
  return
 }
 render(true)
}
window.ackRevision=revision=>{db.revision=revision}
window.acceptWorkspace=(next,source)=>{
 if(embedded||pendingSave||savingWorkflow||savingReview||next.revision!==db.revision)return false
 const switched=next.actor!==db.actor
 if(switched&&dirty)return false
 return commitWorkflow(()=>{db=next},()=>{
  source.ackRevision(db.revision)
  if(switched)purgeRoleView()
  if(splitPhone||switched)refreshSharedView()
  if($('#preview iframe'))document.body.style.overflow='hidden'
 })
}

// v2 工作区保留原样。迁移到独立副本，只有在写入并回读成功后才切换。
const oldKey='mi.auto.demo.202612.v2'
let legacyPreview=null
function workspacePanel(){
 if(embedded||!isHQ()||memoryOnly)return ''
 try{
  const copy=key===copyKey
  const action=copy||localStorage.getItem(copyKey)?btn('workspaceSwitch',copy?'返回原工作区':'打开旧版迁移副本','','outline'):btn('legacyPreview','检查旧版工作区','','outline')
  return section('工作区管理',row(tag(copy?'旧版迁移副本':'当前工作区','blue'),action)+'<p>切换只影响本浏览器，两个工作区独立保存。</p>')
 }catch{return ''}
}
function checkLegacy(){
 if(memoryOnly)return
 try{
  if(!hasPrimary&&key===primaryKey&&localStorage.getItem(oldKey)&&!localStorage.getItem(copyKey))previewLegacy()
 }catch{}
}
function readSnapshot(store,name){
 return new Promise((resolve,reject)=>{
  const r=store.transaction('workspace').objectStore('workspace').get(name)
  r.onsuccess=()=>resolve(r.result)
  r.onerror=()=>reject(r.error)
 })
}
async function oldSnapshot(){
 if(memoryOnly)throw Error('当前为临时预览模式，未读取本地旧版工作区')
 let raw
 try{raw=localStorage.getItem(oldKey)}catch{throw Error('无法读取旧版工作区存储')}
 if(!raw)throw Error('未发现旧版工作区')
 if(JSON.parse(raw)?.largeKB){
  const store=await new Promise((resolve,reject)=>{
   const r=indexedDB.open('zq-knowledge-content-v4')
   r.onupgradeneeded=()=>r.transaction.abort()
   r.onerror=()=>reject(Error('无法读取旧版大容量资料'))
   r.onsuccess=()=>resolve(r.result)
  })
  try{raw=await readSnapshot(store,oldKey)}finally{store.close()}
 }
 const old=JSON.parse(raw)
 if(!old?.permissionsV1||!['docs','classes','review','notices'].every(k=>Array.isArray(old[k])))throw Error('旧版资料不完整，请在旧版中检查')
 return raw
}
function convertLegacy(raw){
 const old=JSON.parse(raw),seed=initial()
 const positions={销售:'零售顾问',服务:'服务顾问',交付:'交付专员',技术:'技术专员',客服:'客服专员'}
 const roster=['陈晓','林悦','周航','顾宁','许工','林清'].map((name,i)=>{
  const role=['销售','交付','服务','销售','技术','客服'][i]
  return people.findIndex(p=>p[0]===name&&p[1]===positions[role])
 })
 if(roster.some((i,n)=>i!==n))throw Error('旧版人员需人工核对')
 const enrich=a=>{
  const ref=seed.docs.find(x=>x.id===a.id)
  const tpl=inferTpl(a)
  return {tpl,granularity:TEMPLATES[tpl].granularity,folder:ref?.folder||'',
   cars:a.m&&a.m!=='通用'?[a.m]:['全车系'],positions:ref?.positions||[],
   kps:ref?.kps||[],reviewCycle:90,regionNotes:{},roleNotes:{},redline:'',steps:[],...a,
   past:(a.past||[]).map(enrich)}
 }
 const docs=old.docs.map(enrich),review=old.review.map(enrich)
 for(const item of seed.docs.filter(a=>a.id>=126&&a.id<=129)){
  if(![...docs,...review].some(a=>a.id===item.id))docs.push(item)
 }
 // 保留旧课内容、名单和每人答卷，给新试驾课单独保留 5 号。
 const ids=new Map(),sources=[0,101,102,103,106,123,124]
 const classes=old.classes.map(c=>{
  if(!Number.isInteger(c.id)||c.id<1||ids.has(c.id)||!c.progress)throw Error('课程编号或进度异常')
  const id=c.id>=5?c.id+1:c.id
  ids.set(c.id,id)
  const kp=c.k===sources[c.id]?(['','KP-P01','KP-D01','KP-A01','KP-D02','KP-A01','KP-A01'][c.id]||''):''
  const assigned=c.roster??roster
  if([...assigned,...Object.keys(c.progress)].some(i=>!roster.includes(+i)))throw Error('课程名单需人工核对')
  return {...c,id,kp,kps:kp?[kp]:[],role:positions[c.role]||c.role,roster:assigned,published:true}
 })
 classes.push(seed.classes.find(c=>c.id===5))
 for(const n of old.notices)if(n.course){
  if(!ids.has(n.course))throw Error('课程通知找不到对应课程')
  n.course=ids.get(n.course)
 }
 const drillId=i=>['DR-01','DR-02','DR-03'][i]
 const sessions={}
 for(const s of Object.values(old.sessions||{})){
  const id=drillId(s.i)
  if(!id)throw Error('演练进度需人工核对')
  sessions[s.person+'-'+id]={...s,drillId:id}
 }
 const coaching=(old.coaching||[]).map(s=>({...s,drillId:drillId(s.i)}))
 const next=Math.max(seed.next,old.next||0,...[...docs,...review,...(old.archives||[])].map(a=>(a.id||0)+1))
 return {...seed,...old,docs,review,classes,sessions,coaching,next,revision:0,richV4:true,permissionsV5:true,
  migration:{from:oldKey,at:today(),courseIds:Object.fromEntries(ids)}}
}
async function previewLegacy(){
 if(embedded||!isHQ()||key!==primaryKey||memoryOnly)return
 legacyPreview=null
 try{
  if(localStorage.getItem(copyKey))return toast('迁移副本已存在，请在全局设置切换')
  const raw=await oldSnapshot(),m=convertLegacy(raw)
  if(!isHQ()||key!==primaryKey)return
  const conflicts=m.review.filter(a=>byId(a.id)).map(a=>'KB-'+a.id)
  const attempts=m.classes.flatMap(c=>Object.values(c.progress)).reduce((sum,p)=>sum+(p.attempts?.length||0),0)
  const count=m.docs.reduce((sum,a)=>sum+a.past.length,0)
  legacyPreview={raw,revision:db.revision}
  openModal('旧版工作区预览',`<p>迁移副本将包含 ${m.review.length} 份草稿或待审稿、${m.classes.length} 门课、${attempts} 次答卷和 ${count} 个历史版本。</p><p>与当前同号的草稿或待审稿为 ${esc(conflicts.join('、')||'无')}。旧课 5、6 顺延为 6、7。未关联知识点的课程请在迁移后复核。</p><p>将备份两份数据并打开独立副本。可在「全局设置 → 系统状态与角色权限」中恢复演示数据。</p>${row(btn('legacyImport','创建并打开副本','','primary'),btn('close','保留当前工作区','','outline'))}`)
 }catch(e){toast('无法预览，原数据未变更。'+e.message)}
}
async function importLegacy(){
 if(embedded||!isHQ()||key!==primaryKey||!legacyPreview||savingWorkflow||memoryOnly)return
 if(pendingSave||!local)return toast('请等待当前工作区成功保存后再试')
 const {raw,revision}=legacyPreview
 savingWorkflow=true
 $('#app').inert=$('#overlay').inert=true
 try{
  if(localStorage.getItem(copyKey)||revision!==db.revision||raw!==await oldSnapshot())throw Error('数据已变化，请重新预览')
  const snapshot=JSON.stringify(convertLegacy(raw))
  const store=await kbStore()
  const entries=[[copyKey+'.backup-old',raw],[copyKey+'.backup-current',JSON.stringify(db)],[copyKey,snapshot]]
  await new Promise((resolve,reject)=>{
   const t=store.transaction('workspace','readwrite')
   t.oncomplete=resolve;t.onabort=()=>reject(t.error)
   for(const [name,value] of entries)t.objectStore('workspace').put(value,name)
  })
  for(const [name,value] of entries)if(await readSnapshot(store,name)!==value)throw Error('回读校验失败')
  localStorage.setItem(copyKey,JSON.stringify({largeKB:true}))
  localStorage.setItem(workspaceChoice,copyKey)
  location.reload()
 }catch(e){toast('迁移未切换工作区，请检查存储空间。'+e.message)}
 finally{savingWorkflow=false;$('#app').inert=$('#overlay').inert=false}
}
async function switchWorkspace(){
 if(embedded||!isHQ()||pendingSave||savingWorkflow||memoryOnly||!allowLeave())return
 const target=key===copyKey?primaryKey:copyKey
 try{
  let data=JSON.parse(localStorage.getItem(target))
  if(data?.largeKB)data=JSON.parse(await readSnapshot(await kbStore(),target))
  if(!Array.isArray(data?.docs))throw Error()
  localStorage.setItem(workspaceChoice,target)
  location.reload()
 }catch{toast('目标工作区不可读取，已保持原工作区')}
}
