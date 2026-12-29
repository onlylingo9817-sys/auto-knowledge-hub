async function copyText(s){
 try{await navigator.clipboard.writeText(s);toast('已复制到剪贴板')}
 catch{let t=document.createElement('textarea');t.value=s;document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();if(ok)toast('已复制到剪贴板');else openModal('长按或选中文本复制',area('copy',s,'',6))}
}
function customer(text){openModal('对客展示',`<div class="customer"><small>小米汽车 · 已审对外卡片，请以实际配置为准</small><p class="pre">${esc(text)}</p></div>${btn('copy','复制给客户','copy','primary full',text)}`)}
function toggle(arr,id){const i=arr.indexOf(id);if(i<0)arr.unshift(id);else arr.splice(i,1);save();return i<0}

function globalSearch(){
 openModal('⌘K 全局速搜（支持双模检索与过期拦截）',searchForm()+`<div class="between wrap spacing"><label class="row"><input type="checkbox" data-k="useAi" ${db.cfg?.useAi!==false?'checked':''}><span>同时开启 AI 智能总结</span></label><small class="muted">按 Enter 立即检索</small></div><div class="row spacing">${heroTopics.map(t=>btn('search',t,'','chip',t)).join('')}</div>${db.recent.length?`<div class="divider"></div><small class="muted">最近浏览</small>${db.recent.map(doc).filter(valid).slice(0,4).map(a=>btn('doc',`<span>${esc(a.title)}</span>${tag(folderShort(a.folder))}`,types[a.type]||'book-open','lineitem',a.id)).join('')}`:''}`,true)
}

function changePage(p){
 const raw=String(p||'')
 if(raw.startsWith('effect|'))return nav('stats',{statSub:'effect',statProj:raw.split('|')[1]||''})
 if(raw.startsWith('projects|')){
  const rest=raw.slice('projects|'.length),parts=rest.split('|'),knownSubs=['list','approve','remedial','calendar','resources']
  if(parts.length===1){
   if(knownSubs.includes(parts[0]))return nav('projects',{sub:parts[0]})
   return nav('projects',{sub:'list',prjFilter:'',prjQ:rest,enQ:''})
  }
  const [sub,filter,q]=parts
  return nav('projects',{sub:sub||'list',prjFilter:filter||'',...(q?{enQ:q}:{}),...(sub==='list'&&filter?{prjQ:filter}:{})})
 }
 if(p=='home'){if(!allowLeave())return;stack=[];dirty=false;nav(p,{},true)}
 else nav(p)
}
function archive(id){
 if(byId(id))return toast('已有在途修订，请先完成审核')
 openModal('确认归档',`<p>归档《${esc(doc(id).title)}》后，一线搜索和 AI 问答将停止引用。可从知识库管理恢复修订并重新发布。</p><div class="row spacing">${btn('confirmArchive','确认归档','archive','danger',id)}${btn('close','取消','','outline')}</div>`)
}
function convert(t,orig){
 const a=doc(t.doc)
 if(orig&&byId(t.doc))return toast('原文已有修订，请先处理或另建知识')
 closeModal()
 // KCS 在流捕获：按工单类型自动匹配最合适的标准模板与初始结构字段
 const autoTpl=t.kind=='服务跟进'?'trouble':t.kind=='交付异常'?'sop':t.kind=='合规风险举报'?'policy':'qa'
 const tplDef=TEMPLATES[autoTpl]
 const tplData=autoTpl=='trouble'?{symptom:t.msg}:autoTpl=='qa'?{condition:'源自一线搜问盲区 #'+t.id}:{}
 const seed={ticket:t.id,...(orig?{}:{tpl:autoTpl,granularity:tplDef.granularity,title:t.msg.split('\n')[0].slice(0,45),type:tplDef.type,d:a?.d??0,folder:a?.folder||'prod-yu7',tplData})}
 edit(orig?t.doc:null,seed)
}

function handle(act,v){
 const id=+v,t=db.tickets.find(x=>x.id==id)
 if(!guardAction(act,id,t,v))return toast('当前角色暂无该项操作权限')
 switch(act){
 case 'go':changePage(v);return
 case 'goStatsKp':return nav('stats',{statSub:'kp'})
 case 'trainRulesModal':return trainRulesModal()
 case 'switchModule':{
  const mod=TOP_MODULES.find(m=>m.id==v)
  if(!mod)return
  const target=maySeePage(mod.home)?mod.home:(mod.items.find(([p])=>maySeePage(p))?.[0]||'home')
  return changePage(target)
 }
 case 'grant':return grantCourse(id)
 case 'roleDialog':return roleDialog()
 case 'switchActor':return switchActor(v)
 case 'accessSub':view.sub=v;break
 case 'pickSimPos':view.simPos=v;break
 case 'publicPortal':return publicPortal()
 case 'publicEdit':return publicEdit(id)
 case 'publicAudit':return cardCheck(id)
 case 'withdraw':return cardCheck(id,true)
 case 'releaseCard':case 'rejectCard':case 'unpublishCard':return cardChange(id,act)
 case 'exportPublic':return exportPublic()
 case 'recall':return recallModal(id)
 case 'renew30':return renew30(id)
 case 'menu':more=!more;document.body.classList.toggle('showmenu',more);return
 case 'collapse':collapsed=!collapsed;document.body.classList.toggle('compact',collapsed);return
 case 'back':return back()
 case 'preview':return preview(v||'phone')
 case 'splitPreview':return toggleSplitPhone()
 case 'refreshSplit':{const fr=$('#splitDock iframe');if(fr)fr.srcdoc='<!doctype html>'+template;return}
 case 'endPreview':return endPreview()
 case 'find':return globalSearch()
 case 'close':return closeModal()
 case 'search':return search(v)
 case 'doc':return readDoc(id)
 case 'readDocSrc':{if(modal)closeModal();const [rid,rsrc]=String(v||'').split('|');return readDoc(+rid,rsrc||'知识中心')}
 case 'openPersonDoc':closeModal();return readDoc(+v,'知识中心')
 case 'ask':return ask(v)
 case 'rephrase':{const input=$('#chatinput')||$('#search');if(input){input.value=v;input.focus();input.select()}return}
 case 'diffModels':{const ids=v.split(',').filter(Boolean).map(m=>variants.findIndex(x=>x[0]==m));return nav('compare',{l:ids[0]??0,r:ids[1]??1})}
 case 'follow':return ask(v,true)
 case 'consult':ctx.m=doc(id).m=='通用'?'全部车型':doc(id).m;ctx.area=doc(id).area;conversation=[{q:doc(id).title,id,v:doc(id).v,mode:'answer'}];return nav('ai')
 case 'continue':{const dm=doc(view.ans?.id)?.m;if(ctx.m==='全部车型'&&dm&&dm!=='通用'&&models.includes(dm))ctx.m=dm;ctx.area=view.ans?.region||ctx.area||'全国';conversation=[view.ans];return nav('ai')}
 case 'searchQuickFollow':{if(view.ans)conversation=[view.ans];return ask(v,true)}
 case 'clearChat':conversation=[];render();$('#chatinput')?.focus();return
 case 'copy':return copyText(v)
 case 'customer':return release(doc(id))?customer(release(doc(id)).body):toast('暂无有效对外卡片')
 case 'showCompare':return customer(v)
 case 'json':return jsonView(doc(id))
 case 'tsSelFacet':{
  const b=event?.target?.closest('[data-a="tsSelFacet"]')
  const key=b?.getAttribute('data-ts-key')
  const facet=b?.getAttribute('data-ts-facet')
  const val=b?.getAttribute('data-ts-val')
  if(key&&facet&&val){
   if(!view.tsSessions)view.tsSessions={}
   const a=typeof findTsDocBySessionKey==='function'?findTsDocBySessionKey(key):view.data
   const ts=typeof getTsData==='function'?getTsData(a):(a?.troubleshoot||{steps:[]})
   if(!view.tsSessions[key]){
    const defs=typeof inferDefaultTsFacets==='function'?inferDefaultTsFacets(ts,''):{q1:null,q2:null}
    view.tsSessions[key]={q1:defs.q1,q2:defs.q2,queryText:'',focusStepId:null,doneSteps:{},skippedSteps:{},abnSteps:{},noteMap:{},rlChecked:{}}
   }
   const sess=view.tsSessions[key]
   const changed=sess[facet]!==val
   sess[facet]=val
   if(changed){
    sess.doneSteps={}
    sess.skippedSteps={}
    sess.abnSteps={}
    sess.abnormalSteps={}
    sess.rlChecked={}
    sess.noteMap={}
   }
   const matched=typeof getTsMatchedSteps==='function'?getTsMatchedSteps(ts,sess.q1,sess.q2):(ts.steps||[])
   if(changed){
    sess.focusStepId=matched[0]?.id||null
   }else{
    const firstPending=matched.find(s=>!sess.doneSteps?.[s.id]&&!sess.skippedSteps?.[s.id])
    sess.focusStepId=(sess.focusStepId&&matched.some(s=>s.id===sess.focusStepId)?sess.focusStepId:(firstPending||matched[0])?.id)||null
   }
   render()
  }
  return
 }
 case 'tsFocusStep':{
  const b=event?.target?.closest('[data-a="tsFocusStep"]')
  const key=b?.getAttribute('data-ts-key')
  const stepId=b?.getAttribute('data-ts-step')
  if(key&&stepId){
   if(!view.tsSessions)view.tsSessions={}
   if(!view.tsSessions[key])view.tsSessions[key]={q1:null,q2:null,focusStepId:null,doneSteps:{},skippedSteps:{},abnSteps:{},noteMap:{},rlChecked:{}}
   view.tsSessions[key].focusStepId=stepId
   render()
  }
  return
 }
 case 'tsStepOk':case 'tsStepNext':{
  const b=event?.target?.closest('[data-a]')
  const key=b?.getAttribute('data-ts-key')
  const stepId=b?.getAttribute('data-ts-step')
  if(key&&stepId){
   const sess=view.tsSessions?.[key]
   if(sess){
    sess.doneSteps[stepId]=true
    delete sess.abnSteps[stepId]
    delete sess.skippedSteps[stepId]
    const a=typeof findTsDocBySessionKey==='function'?findTsDocBySessionKey(key):view.data
    const ts=typeof getTsData==='function'?getTsData(a):(a?.troubleshoot||{steps:[]})
    const matched=typeof getTsMatchedSteps==='function'?getTsMatchedSteps(ts,sess.q1,sess.q2):(ts.steps||[])
    const currIdx=matched.findIndex(s=>s.id===stepId)
    if(currIdx>=0&&currIdx<matched.length-1){
     sess.focusStepId=matched[currIdx+1].id
    }
    render()
   }
  }
  return
 }
 case 'tsStepJump':{
  const b=event?.target?.closest('[data-a="tsStepJump"]')
  const key=b?.getAttribute('data-ts-key')
  const stepId=b?.getAttribute('data-ts-step')
  const targetId=b?.getAttribute('data-ts-target')
  if(key&&stepId&&targetId){
   const sess=view.tsSessions?.[key]
   if(sess){
    sess.doneSteps[stepId]=true
    delete sess.abnSteps[stepId]
    const a=typeof findTsDocBySessionKey==='function'?findTsDocBySessionKey(key):view.data
    const ts=typeof getTsData==='function'?getTsData(a):(a?.troubleshoot||{steps:[]})
    const matched=typeof getTsMatchedSteps==='function'?getTsMatchedSteps(ts,sess.q1,sess.q2):(ts.steps||[])
    const currIdx=matched.findIndex(s=>s.id===stepId)
    const targetIdx=matched.findIndex(s=>s.id===targetId)
    if(currIdx>=0&&targetIdx>currIdx){
     for(let i=currIdx+1;i<targetIdx;i++){
      sess.skippedSteps[matched[i].id]=true
     }
    }
    sess.focusStepId=targetId
    render()
   }
  }
  return
 }
 case 'tsStepAbn':{
  const b=event?.target?.closest('[data-a="tsStepAbn"]')
  const key=b?.getAttribute('data-ts-key')
  const stepId=b?.getAttribute('data-ts-step')
  if(key&&stepId){
   const sess=view.tsSessions?.[key]
   if(sess){
    sess.abnSteps[stepId]=true
    delete sess.doneSteps[stepId]
    render()
   }
  }
  return
 }
 case 'tsToggleRl':{
  const b=event?.target?.closest('[data-a="tsToggleRl"]')
  const key=b?.getAttribute('data-ts-key')
  const stepId=b?.getAttribute('data-ts-step')
  if(key&&stepId){
   const sess=view.tsSessions?.[key]
   if(sess){
    sess.rlChecked[stepId]=!sess.rlChecked[stepId]
    render()
   }
  }
  return
 }
 case 'tsResetRun':{
  const b=event?.target?.closest('[data-a="tsResetRun"]')
  const key=b?.getAttribute('data-ts-key')
  if(key&&view.tsSessions){
   const prevQ=view.tsSessions[key]?.queryText||''
   const a=typeof findTsDocBySessionKey==='function'?findTsDocBySessionKey(key):view.data
   const ts=typeof getTsData==='function'?getTsData(a):(a?.troubleshoot||{steps:[]})
   const defs=typeof inferDefaultTsFacets==='function'?inferDefaultTsFacets(ts,prevQ):{q1:null,q2:null}
   view.tsSessions[key]={q1:defs.q1,q2:defs.q2,queryText:prevQ,focusStepId:null,doneSteps:{},skippedSteps:{},abnSteps:{},noteMap:{},rlChecked:{}}
   render()
   toast('已重置本次排障轨迹')
  }
  return
 }
 case 'tsCopyScript':return copyText(v)
 case 'tsCopyTrace':{
  const b=event?.target?.closest('[data-a="tsCopyTrace"]')
  const key=b?.getAttribute('data-ts-key')
  let liveTrace=v||''
  if(key){
   const a=typeof findTsDocBySessionKey==='function'?findTsDocBySessionKey(key):view.data
   const ts=typeof getTsData==='function'?getTsData(a):(a?.troubleshoot||{steps:[]})
   const sess=view.tsSessions?.[key]||{q1:null,q2:null,doneSteps:{},skippedSteps:{},abnSteps:{},noteMap:{}}
   const matched=typeof getTsMatchedSteps==='function'?getTsMatchedSteps(ts,sess.q1,sess.q2):(ts.steps||[])
   if(typeof buildTsTraceText==='function')liveTrace=buildTsTraceText(a,ts,sess,matched)
  }
  copyText(liveTrace)
  return toast('已复制结构化排障轨迹摘要（供粘贴进工单系统）')
 }
 case 'tsPreviewMedia':{
  const b=event?.target?.closest('[data-a="tsPreviewMedia"]')
  const preset=b?.getAttribute('data-ts-preset')
  const title=b?.getAttribute('data-ts-title')||'媒体大图预览'
  if(preset){
   const svg=typeof renderTsPresetSvg==='function'?renderTsPresetSvg(preset,true):''
   if(svg){
    openModal('图卡大图预览 · '+title,`<div style="text-align:center"><div class="ts-preview-svg-box" style="max-width:760px;margin:0 auto">${svg}</div><p class="muted" style="margin-top:10px;font-size:13px">${esc(title)}</p></div>`,true)
   }
   return
  }
  const src=String(v||'').trim()
  const okSrc=/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(src)||/^https:\/\/[^\s"'<>]+$/i.test(src)
  if(!okSrc)return toast('不支持预览该媒体链接')
  openModal('媒体大图预览 · '+title,`<div style="text-align:center"><img src="${esc(src)}" style="max-width:100%;max-height:70vh;border-radius:8px"></div>`,true)
  return
 }
 case 'tsDemoPlay':{
  const b=event?.target?.closest('[data-a="tsDemoPlay"]')
  const key=b?.getAttribute('data-ts-key')
  const stepId=b?.getAttribute('data-ts-step')
  const frameVal=b?.getAttribute('data-ts-frame')
  if(key&&stepId){
   if(!view.tsDemoState)view.tsDemoState={}
   const stateKey=key+':'+stepId
   const st=view.tsDemoState[stateKey]||{activeIdx:0,playing:false}
   const total=Math.max(1,+(b?.getAttribute('data-ts-total'))||3)
   if(frameVal!==null&&frameVal!==undefined){
    st.activeIdx=Math.max(0,Math.min(total-1,+frameVal))
    st.playing=false
   }else{
    if(st.playing){
     st.playing=false
    }else{
     st.playing=true
     st.activeIdx=(st.activeIdx+1)%total
    }
   }
   view.tsDemoState[stateKey]=st
   render()
  }
  return
 }
 case 'tsEdTogglePreview':{
  view.tsEdPreviewMode = !view.tsEdPreviewMode;
  render();
  return;
 }
 case 'tsEdFocusStep':{
  const b = event?.target?.closest('[data-a="tsEdFocusStep"]');
  const stepId = b?.getAttribute('data-ts-step');
  if (stepId) {
   view.tsEdActiveStepId = stepId;
   render();
  }
  return;
 }
 case 'tsEdInitPreset':{
  if (!view.data.troubleshoot) view.data.troubleshoot = { emergencyText: '', q1: null, q2: null, steps: [] };
  const ts = view.data.troubleshoot;
  const kind = v;
  if (kind === '0') {
   ts.q1 = null;
   ts.q2 = null;
   ts.emergencyText = ts.emergencyText || '30秒应急处理：指导客户确认软件版本及基础配置。';
   ts.steps = [
    { id: 'st_init_1', title: '1. 基础软硬件与应用版本核查', script: '指导客户检查 App 版本与系统权限。', why: '排查版本兼容性', scope: 'all', q1: null, q2: null, redline: false, redlineText: '', altAction: 'none', altLabel: '', altTarget: '', media: [] },
    { id: 'st_init_2', title: '2. 核心功能及开关状态排查', script: '检查相关设置开关是否正确开启。', why: '确认配置状态', scope: 'all', q1: null, q2: null, redline: false, redlineText: '', altAction: 'none', altLabel: '', altTarget: '', media: [] },
    { id: 'st_init_3', title: '3. 重启及服务恢复确认', script: '重启相关软件或模块并测试功能恢复情况。', why: '清空临时状态', scope: 'all', q1: null, q2: null, redline: false, redlineText: '', altAction: 'none', altLabel: '', altTarget: '', media: [] }
   ];
  } else if (kind === '2') {
   ts.q1 = { label: '手机系统', options: [{ id: 'ios', label: 'iPhone' }, { id: 'mi', label: '小米' }] };
   ts.q2 = { label: '核心现象', options: [{ id: 'unlock', label: '靠近不解锁' }, { id: 'bind', label: '换机重绑失败' }] };
   ts.emergencyText = ts.emergencyText || '30秒应急救场：指导用户开启App蓝牙与定位权限，靠近车门稍作等待。';
   ts.steps = [
    { id: 'st_init_1', title: '检查 App 权限与蓝牙开关', script: '请确认 App 蓝牙与定位权限已设为始终允许。', why: '版本与权限要求', scope: 'all', q1: null, q2: null, redline: false, redlineText: '', altAction: 'none', altLabel: '', altTarget: '', media: [] },
    { id: 'st_init_2', title: '确认是否携带实体 NFC 卡片', script: '请问您随身是否携带有车辆实体 NFC 卡片？', why: '鉴权备份', scope: 'all_q1', q1: null, q2: 'unlock', redline: false, redlineText: '', altAction: 'jump', altLabel: '没带卡片 · 跳至无卡兜底', altTarget: 'st_init_4', media: [] },
    { id: 'st_init_3', title: '删除旧解绑与重新绑定', script: '请在 App 中解绑并重新发起配对。', why: '重置 BLE 安全配对', scope: 'all_q1', q1: null, q2: 'unlock', redline: true, redlineText: '已向客户确认无实体卡或无法恢复后再引导解绑', altAction: 'none', altLabel: '', altTarget: '', media: [] },
    { id: 'st_init_4', title: '无备用钥匙应急解锁兜底', script: '指导客户在 App 首页点击远程解锁。', why: '远端通信兜底', scope: 'all', q1: null, q2: null, redline: false, redlineText: '', altAction: 'none', altLabel: '', altTarget: '', media: [] }
   ];
  }
  view.tsEdActiveStepId = ts.steps[0]?.id || null;
  dirty = true; view.data.hasUserModified = true;
  if (typeof syncTroubleshootToDraft === 'function') syncTroubleshootToDraft(view.data, true);
  render();
  toast('已快速初始化排障引导步骤');
  return;
 }
 case 'tsEdOpenAddPhotoModal':{
  const b = event?.target?.closest('[data-a="tsEdOpenAddPhotoModal"]');
  const stepId = b?.getAttribute('data-ts-step');
  const presets = [
   { id: 'ios_loc', title: 'iOS 权限与定位服务设置指引' },
   { id: 'mi_bat', title: '系统省电策略与后台保活设置' },
   { id: 'nfc_card', title: '实体 NFC 卡片贴卡解绑与验卡区域' },
   { id: 'charge_ring', title: '充电口指示灯环状态与锁止位置' }
  ];
  openModal('添加图片到排障步骤', `<div class="ts-modal-sec">
   <b style="font-size:13.5px;color:#1e3a8a;display:block;margin-bottom:10px">🖼️ 方式一：点选内置红框指引图卡</b>
   <div class="ts-preset-grid">
    ${presets.map(p => `<button type="button" class="ts-preset-card" data-a="tsEdConfirmPresetPhoto" data-ts-step="${esc(stepId || '')}" data-ts-preset="${esc(p.id)}" data-ts-title="${esc(p.title)}">
     ${typeof renderTsPresetSvg === 'function' ? renderTsPresetSvg(p.id) : ''}
     <span class="ts-preset-card-title">${esc(p.title)}</span>
    </button>`).join('')}
   </div>
  </div>
  <div class="ts-modal-sec">
   <b style="font-size:13.5px;color:#1e3a8a;display:block;margin-bottom:8px">📤 方式二：上传本地图片</b>
   <p class="muted" style="font-size:12px;margin:0 0 10px">支持 JPG / PNG / WebP，自动压缩为轻量图卡直接嵌入排查步骤。</p>
   <div class="row wrap" style="gap:8px;align-items:center">
    <button type="button" class="btn primary slim" data-a="tsEdUploadPhoto" data-ts-step="${esc(stepId || '')}">选择本地图片并上传</button>
   </div>
  </div>`, true);
  return;
 }
 case 'tsEdOpenAddVideoModal':{
  const b = event?.target?.closest('[data-a="tsEdOpenAddVideoModal"]');
  const stepId = b?.getAttribute('data-ts-step');
  const demos = [
   { id: 'ios_perm', title: 'iOS 蓝牙与定位权限设置演示', frames: ['步骤 1：打开手机系统设置', '步骤 2：允许蓝牙与始终定位', '步骤 3：返回 App 自动连接'] },
   { id: 'nfc_unlock', title: '实体 NFC 卡片 B 柱刷卡解锁演示', frames: ['步骤 1：拿出实体 NFC 卡片', '步骤 2：对准主驾 B 柱感应区', '步骤 3：停留 1-2 秒解锁车辆'] },
   { id: 'charge_unlock', title: '后备箱应急拉环拔枪操作演示', frames: ['步骤 1：先停止充电并确认断电', '步骤 2：打开后备箱右侧检修盖', '步骤 3：匀速拉动绿色应急拉环拔枪'] }
  ];
  openModal('添加视频到排障步骤', `<div class="ts-modal-sec">
   <b style="font-size:13.5px;color:#1e3a8a;display:block;margin-bottom:8px">📤 方式一：上传本地视频 (≤8MB)</b>
   <p class="muted" style="font-size:12px;margin:0 0 10px">支持 MP4 / WebM，单文件限制 ≤8MB，超限自动拦截提示。</p>
   <div class="row wrap" style="gap:8px;align-items:center">
    <button type="button" class="btn primary slim" data-a="tsEdUploadVideo" data-ts-step="${esc(stepId || '')}">选择本地视频 (≤8MB)</button>
   </div>
  </div>
  <div class="ts-modal-sec">
   <b style="font-size:13.5px;color:#1e3a8a;display:block;margin-bottom:8px">🔗 方式二：粘贴网络视频链接 (https://...)</b>
   <form data-f="tsEdAddVideoUrlSubmit">
    <input type="hidden" name="stepId" value="${esc(stepId || '')}">
    ${field('视频标题', input('title', '操作演示视频', '例如：快充口解锁视频'))}
    ${field('视频链接 *', input('url', '', 'https://example.com/demo.mp4'))}
    <div class="row spacing" style="justify-content:flex-end;gap:8px;margin-top:8px">${btn('close', '取消', '', 'outline')}<button type="submit" class="primary slim">确认添加链接</button></div>
   </form>
  </div>
  <div class="ts-modal-sec">
   <b style="font-size:13.5px;color:#1e3a8a;display:block;margin-bottom:8px">🎬 方式三：点选内置离线演示动画</b>
   <div class="row wrap" style="gap:8px">
    ${demos.map(d => `<button type="button" class="btn outline slim" style="white-space:normal;text-align:left" data-a="tsEdConfirmPresetDemo" data-ts-step="${esc(stepId || '')}" data-ts-preset="${esc(d.id)}" data-ts-title="${esc(d.title)}">+ ${esc(d.title)}</button>`).join('')}
   </div>
  </div>`, true);
  return;
 }
 case 'tsEdDoUploadPhoto':{
  const b = event?.target?.closest('[data-a="tsEdDoUploadPhoto"]');
  const stepId = b?.getAttribute('data-ts-step');
  const inputs = [...document.querySelectorAll('input[data-ts-upload-photo="1"]')];
  const target = inputs.find(el => el.getAttribute('data-ts-step') === stepId);
  if (target) { target.value = ''; target.click(); }
  return;
 }
 case 'tsEdDoUploadVideo':{
  const b = event?.target?.closest('[data-a="tsEdDoUploadVideo"]');
  const stepId = b?.getAttribute('data-ts-step');
  const inputs = [...document.querySelectorAll('input[data-ts-upload-video="1"]')];
  const target = inputs.find(el => el.getAttribute('data-ts-step') === stepId);
  if (target) { target.value = ''; target.click(); }
  return;
 }
 case 'tsEdParseOld':view.tsEdParseOpen=!view.tsEdParseOpen;render();return
 case 'tsEdDoParse':{
  const text=$('#tsParseInput')?.value||''
  if(!text.trim())return toast('请先输入老文档正文')
  if(!view.data.troubleshoot)view.data.troubleshoot={emergencyText:'',q1:null,q2:null,steps:[]}
  const lines=text.split('\n').map(l=>l.trim()).filter(Boolean)
  const emgLine=lines.find(l=>l.includes('应急')||l.includes('救场'))
  if(emgLine)view.data.troubleshoot.emergencyText=emgLine
  const parsedSteps=[]
  lines.forEach(l=>{
   if(/步骤|第.*步|首先|再次|最后|断电|检查|确认/.test(l)&&l.length>5){
    parsedSteps.push({
     id:'st_'+(parsedSteps.length+1),
     title:l.slice(0,20),
     script:l,
     why:'来源于存量老文档拆解',
     scope:'all',
     q1:null,q2:null,
     redline:/严禁|必须|红线|禁止/.test(l),
     redlineText:/严禁|必须|红线|禁止/.test(l)?'请确认严格按操作规范要求执行':'',
     altAction:'none',altLabel:'',altTarget:'',media:[]
    })
   }
  })
  if(parsedSteps.length)view.data.troubleshoot.steps=parsedSteps
  view.tsEdParseOpen=false
  dirty=true;view.data.hasUserModified=true
  if(typeof syncTroubleshootToDraft==='function')syncTroubleshootToDraft(view.data,true)
  render()
  toast('已成功一键拆解 '+parsedSteps.length+' 个排障步骤')
  return
 }
 case 'tsEdSetQCount':{
  if(!view.data.troubleshoot)view.data.troubleshoot={emergencyText:'',q1:null,q2:null,steps:[]}
  const count=+v
  if(count===0){
   view.data.troubleshoot.q1=null
   view.data.troubleshoot.q2=null
  }else if(count===1){
   view.data.troubleshoot.q1=view.data.troubleshoot.q1||{label:'分类提问',options:[{id:'opt1',label:'场景一'},{id:'opt2',label:'场景二'}]}
   view.data.troubleshoot.q2=null
  }else if(count===2){
   view.data.troubleshoot.q1=view.data.troubleshoot.q1||{label:'分类一',options:[{id:'opt1',label:'场景一'},{id:'opt2',label:'场景二'}]}
   view.data.troubleshoot.q2=view.data.troubleshoot.q2||{label:'分类二',options:[{id:'sub1',label:'子现象一'},{id:'sub2',label:'子现象二'}]}
  }
  dirty=true;view.data.hasUserModified=true
  if(typeof syncTroubleshootToDraft==='function')syncTroubleshootToDraft(view.data,true)
  render()
  return
 }
 case 'tsEdSelFacet':{
  const b=event?.target?.closest('[data-a="tsEdSelFacet"]')
  const facet=b?.getAttribute('data-ts-facet')
  const val=b?.getAttribute('data-ts-val')
  if(facet&&val){
   if(!view.tsEdFacet)view.tsEdFacet={q1:null,q2:null}
   view.tsEdFacet[facet]=val
   const ts=view.data?.troubleshoot
   if(ts){
    const active=typeof getTsEdActiveFacet==='function'?getTsEdActiveFacet(ts):view.tsEdFacet
    const visible=typeof getTsMatchedSteps==='function'?getTsMatchedSteps(ts,active.q1,active.q2):(ts.steps||[])
    const firstThis=visible.find(s=>(s.scope||'all')==='this')
    view.tsEdActiveStepId=(firstThis||visible[0])?.id||null
   }
   render()
  }
  return
 }
 case 'tsEdAddOption':{
  const b=event?.target?.closest('[data-a="tsEdAddOption"]')
  const facet=b?.getAttribute('data-ts-facet')
  if(!view.data?.troubleshoot||!view.data.troubleshoot[facet])return
  openModal('新增分流子场景',`<form data-f="tsEdAddOptionSubmit">
   <input type="hidden" name="facet" value="${esc(facet)}">
   ${field('子场景选项名称 *',input('label','','例如：鸿蒙 / 超充桩 / 共享钥匙异常'))}
   <div class="row spacing" style="justify-content:flex-end;gap:8px">${btn('close','取消','','outline')}<button type="submit" class="primary">确认新增</button></div>
  </form>`)
  return
 }
 case 'tsEdDelOption':{
  const b=event?.target?.closest('[data-a="tsEdDelOption"]')
  const facet=b?.getAttribute('data-ts-facet')
  const optId=b?.getAttribute('data-ts-optid')
  if(view.data.troubleshoot&&view.data.troubleshoot[facet]){
   view.data.troubleshoot[facet].options=(view.data.troubleshoot[facet].options||[]).filter(o=>o.id!==optId)
   dirty=true;view.data.hasUserModified=true
   if(typeof syncTroubleshootToDraft==='function')syncTroubleshootToDraft(view.data,true)
   render()
  }
  return
 }
 case 'tsEdAddStep':{
  if(!view.data.troubleshoot)view.data.troubleshoot={emergencyText:'',q1:null,q2:null,steps:[]}
  const ts=view.data.troubleshoot
  ts.steps=ts.steps||[]
  const active=typeof getTsEdActiveFacet==='function'?getTsEdActiveFacet(ts):{q1:null,q2:null}
  const hasFacet=!!(ts.q1||ts.q2)
  const newStepId='st_'+Date.now().toString(36).slice(-4)+'_'+(ts.steps.length+1)
  view.tsEdActiveStepId=newStepId;
  ts.steps.push({
   id:newStepId,
   title:'新排查步骤 '+(ts.steps.length+1),
   script:'指导客户按步骤进行排查验证。',
   why:'检验系统状态。',
   scope:hasFacet?'this':'all',
   q1:ts.q1?active.q1:null,
   q2:ts.q2?active.q2:null,
   redline:false,
   redlineText:'',
   altAction:'none',
   altLabel:'',
   altTarget:'',
   media:[]
  })
  dirty=true;view.data.hasUserModified=true
  if(typeof syncTroubleshootToDraft==='function')syncTroubleshootToDraft(view.data,true)
  render()
  return
 }
 case 'tsEdDelStep':{
  const b=event?.target?.closest('[data-a="tsEdDelStep"]')
  const stepId=b?.getAttribute('data-ts-step')
  if(view.data.troubleshoot?.steps){
   view.data.troubleshoot.steps=view.data.troubleshoot.steps.filter(s=>s.id!==stepId)
   dirty=true;view.data.hasUserModified=true
   if(typeof syncTroubleshootToDraft==='function')syncTroubleshootToDraft(view.data,true)
   render()
  }
  return
 }
 case 'tsEdMoveStep':{
  const b=event?.target?.closest('[data-a="tsEdMoveStep"]')
  const stepId=b?.getAttribute('data-ts-step')
  const dir=b?.getAttribute('data-v')
  if(view.data.troubleshoot?.steps){
   const ts=view.data.troubleshoot
   const steps=ts.steps
   const active=typeof getTsEdActiveFacet==='function'?getTsEdActiveFacet(ts):{q1:null,q2:null}
   const visible=typeof getTsMatchedSteps==='function'?getTsMatchedSteps(ts,active.q1,active.q2):steps
   const vIdx=visible.findIndex(s=>s.id===stepId)
   const neighborId=dir==='up'&&vIdx>0?visible[vIdx-1].id:dir==='down'&&vIdx>=0&&vIdx<visible.length-1?visible[vIdx+1].id:null
   if(neighborId){
    const i1=steps.findIndex(s=>s.id===stepId)
    const i2=steps.findIndex(s=>s.id===neighborId)
    if(i1>=0&&i2>=0){[steps[i1],steps[i2]]=[steps[i2],steps[i1]]}
   }
   dirty=true;view.data.hasUserModified=true
   if(typeof syncTroubleshootToDraft==='function')syncTroubleshootToDraft(view.data,true)
   render()
  }
  return
 }
 case 'tsEdUploadPhoto':{
  const b=event?.target?.closest('[data-a="tsEdUploadPhoto"]')
  const stepId=b?.getAttribute('data-ts-step')
  const inputs=[...document.querySelectorAll('input[data-ts-upload-photo="1"]')]
  const target=inputs.find(el=>el.getAttribute('data-ts-step')===stepId)
  if(target){target.value='';target.click()}
  return
 }
 case 'tsEdUploadVideo':{
  const b=event?.target?.closest('[data-a="tsEdUploadVideo"]')
  const stepId=b?.getAttribute('data-ts-step')
  const inputs=[...document.querySelectorAll('input[data-ts-upload-video="1"]')]
  const target=inputs.find(el=>el.getAttribute('data-ts-step')===stepId)
  if(target){target.value='';target.click()}
  return
 }
 case 'tsEdPickPresetPhoto':{
  const b=event?.target?.closest('[data-a="tsEdPickPresetPhoto"]')
  const stepId=b?.getAttribute('data-ts-step')
  const presets=[
   {id:'ios_loc',title:'iOS 权限与定位服务设置指引'},
   {id:'mi_bat',title:'系统省电策略与后台保活设置'},
   {id:'nfc_card',title:'实体 NFC 卡片贴卡解绑与验卡区域'},
   {id:'charge_ring',title:'充电口指示灯环状态与锁止位置'}
  ]
  openModal('选择内置红框指引图卡',`<div class="ts-preset-grid">
   ${presets.map(p=>`<button type="button" class="ts-preset-card" data-a="tsEdConfirmPresetPhoto" data-ts-step="${esc(stepId||'')}" data-ts-preset="${esc(p.id)}" data-ts-title="${esc(p.title)}">
    ${typeof renderTsPresetSvg==='function'?renderTsPresetSvg(p.id):''}
    <span class="ts-preset-card-title">${esc(p.title)}</span>
   </button>`).join('')}
  </div>`,true)
  return
 }
 case 'tsEdConfirmPresetPhoto':{
  const b=event?.target?.closest('[data-a="tsEdConfirmPresetPhoto"]')
  const stepId=b?.getAttribute('data-ts-step')
  const preset=b?.getAttribute('data-ts-preset')
  const title=b?.getAttribute('data-ts-title')||('内置图卡 '+preset)
  if(preset&&['ios_loc','mi_bat','nfc_card','charge_ring'].includes(preset)){
   const step=view.data?.troubleshoot?.steps?.find(s=>s.id===stepId)
   if(step){
    step.media=step.media||[]
    step.media.push({kind:'image',title,preset,desc:'预设矢量卡'})
    dirty=true;view.data.hasUserModified=true
    if(typeof syncTroubleshootToDraft==='function')syncTroubleshootToDraft(view.data,true)
    closeModal()
    render()
    toast('已挂载内置红框图卡')
   }
  }
  return
 }
 case 'tsEdPickPresetVideo':{
  const b=event?.target?.closest('[data-a="tsEdPickPresetVideo"]')
  const stepId=b?.getAttribute('data-ts-step')
  const demos=[
   {id:'ios_perm',title:'iOS 蓝牙与定位权限设置演示',frames:['步骤 1：打开手机系统设置','步骤 2：允许蓝牙与始终定位','步骤 3：返回 App 自动连接']},
   {id:'nfc_unlock',title:'实体 NFC 卡片 B 柱刷卡解锁演示',frames:['步骤 1：拿出实体 NFC 卡片','步骤 2：对准主驾 B 柱感应区','步骤 3：停留 1-2 秒解锁车辆']},
   {id:'charge_unlock',title:'后备箱应急拉环拔枪操作演示',frames:['步骤 1：先停止充电并确认断电','步骤 2：打开后备箱右侧检修盖','步骤 3：匀速拉动绿色应急拉环拔枪']}
  ]
  openModal('添加演示动画或视频链接',`<div style="margin-bottom:12px">
   <b style="font-size:13px;display:block;margin-bottom:8px">🎬 快捷挂载离线演示动画：</b>
   <div class="row wrap" style="gap:8px">
    ${demos.map(d=>`<button type="button" class="btn outline slim" data-a="tsEdConfirmPresetDemo" data-ts-step="${esc(stepId||'')}" data-ts-preset="${esc(d.id)}" data-ts-title="${esc(d.title)}">+ ${esc(d.title)}</button>`).join('')}
   </div>
  </div>
  <div class="divider"></div>
  <form data-f="tsEdAddVideoUrlSubmit">
   <input type="hidden" name="stepId" value="${esc(stepId||'')}">
   ${field('视频标题',input('title','操作演示视频','例如：快充口解锁视频'))}
   ${field('视频链接（支持 https:// 视频直链/外链，或 ≤8MB 的 data:video/mp4） *',input('url','','https://example.com/demo.mp4'))}
   <div class="row spacing" style="justify-content:flex-end;gap:8px">${btn('close','取消','','outline')}<button type="submit" class="primary">确认添加</button></div>
  </form>`,true)
  return
 }
 case 'tsEdConfirmPresetDemo':{
  const b=event?.target?.closest('[data-a="tsEdConfirmPresetDemo"]')
  const stepId=b?.getAttribute('data-ts-step')
  const preset=b?.getAttribute('data-ts-preset')
  const title=b?.getAttribute('data-ts-title')||'离线演示动画'
  if(preset&&['ios_perm','nfc_unlock','charge_unlock'].includes(preset)){
   const step=view.data?.troubleshoot?.steps?.find(s=>s.id===stepId)
   if(step){
    step.media=step.media||[]
    step.media.push({kind:'demo_video',title,preset})
    dirty=true;view.data.hasUserModified=true
    if(typeof syncTroubleshootToDraft==='function')syncTroubleshootToDraft(view.data,true)
    closeModal()
    render()
    toast('已挂载离线演示动画')
   }
  }
  return
 }
 case 'tsEdDelMedia':{
  const b=event?.target?.closest('[data-a="tsEdDelMedia"]')
  const stepId=b?.getAttribute('data-ts-step')
  const mIdx=+b?.getAttribute('data-ts-midx')
  const step=view.data.troubleshoot?.steps?.find(s=>s.id===stepId)
  if(step&&step.media&&step.media[mIdx]!==undefined){
   step.media.splice(mIdx,1)
   dirty=true;view.data.hasUserModified=true
   if(typeof syncTroubleshootToDraft==='function')syncTroubleshootToDraft(view.data,true)
   render()
  }
  return
 }
 case 'tsEdFixCoverage':{
  if(!view.data?.troubleshoot)return
  const ts=view.data.troubleshoot
  ts.steps=ts.steps||[]
  ts.steps.push({
   id:'st_auto_'+Date.now().toString(36).slice(-4),
   title:'通用排查兜底步',
   script:'指导客户检查基础状态并联系官方客服进一步排查。',
   why:'全场景覆盖兜底。',
   scope:'all',
   q1:null,q2:null,
   redline:false,
   redlineText:'',
   altAction:'none',altLabel:'',altTarget:'',media:[]
  })
  dirty=true;view.data.hasUserModified=true
  if(typeof syncTroubleshootToDraft==='function')syncTroubleshootToDraft(view.data,true)
  const inModal=!!document.querySelector('.modal .pf-guard-card')
  if(inModal){closeModal();render();preflight()}else{render()}
  toast('已自动补充全场景通用排查兜底步骤')
  return
 }
 case 'helpful':toast(toggle(db.likes,id)?'已标记有帮助，感谢反馈':'已取消标记');break
 case 'dislike':{
  db.dislikes||=[]
  const added=toggle(db.dislikes,id)
  const a=doc(id)
  if(a){
   a.down=Math.max(0,(a.down||0)+(added?1:-1))
   if(added&&a.down>=3&&typeof emitChangeEvent==='function'){
    emitChangeEvent({action:'doc.low_rating',objectType:'doc',objectId:a.id,level:'major',summary:`《${a.title}》累计点踩 ${a.down} 次，需复核口径`,payload:{title:a.title,folder:a.folder,down:a.down}})
   }
   save()
  }
  if(added)return feedback(id,'对《'+a.title+'》点踩反馈：希望补充更清晰的执行口径或场景举例。','内容纠错')
  toast('已取消点踩');break
 }
 case 'fav':toast(toggle(db.fav,id)?'已加入我的收藏':'已取消收藏');break
 case 'zone':return nav('zone',{d:id})
 case 'filterD':view.d=id;break
 case 'pickFolder':view.folder=v;view.mgPg=1;view.libPg=1;break
 case 'openFolderInLib':return nav('lib',{folder:v,libPg:1})
 case 'toggleIncludeArchived':view.includeArchived=!view.includeArchived;view.libPg=1;break
 case 'toggleTree':
  if(v.startsWith('kp:')&&treeCollapsed[v]===undefined){
   const curBtn=t?.closest?.('button')
   treeCollapsed[v]=curBtn?curBtn.getAttribute('aria-expanded')==='true':true
  }else treeCollapsed[v]=!treeCollapsed[v]
  break
 case 'setLibMode':if(view.p!='lib')return nav('lib',{libMode:v});view.libMode=v;break
 case 'wikiDoc':view.wikiId=+v;if(doc(+v)){db.recent=[+v,...db.recent.filter(i=>i!==+v)].slice(0,30);doc(+v).hits++;save()}break
 case 'mgLayout':view.layout=v;break
 case 'setPage':{
  const [pk,num]=v.split(':');view[pk]=+num
  if(String(pk).startsWith('dr')&&typeof refreshDocReadDrawer==='function'){refreshDocReadDrawer();return}
  break
 }
 case 'statQuick':view.statQuick=view.statQuick===v?'':v;view.stStorePg=1;view.stPplPg=1;break
 case 'sigStatus':view.sigStatus=v;view.sigPg=1;break
 case 'clsOvToggle':view.clsOvExpanded=!view.clsOvExpanded;break
 case 'bulkMoveModal':return bulkMoveModal()
 case 'bulkRenew':return bulkRenew()
 case 'bulkArchive':return bulkArchive()
 case 'bulkClear':bulkSelected.clear();break
 case 'kpTab':{
  if(v==='qa'||v==='std'){view.kpTab='docs';view.kpDocType=v}
  else view.kpTab=v
  view.kpPg=1;view.kpQ='';break
 }
 case 'kpDocType':view.kpDocType=v;view.kpPg=1;break
 case 'kpQStatus':view.kpQStatus=v;view.kpPg=1;break
 case 'kpTreeFilter':view.kpTreeFilter=v;break
 case 'kpResetFilter':view.kpQ='';view.kpDocType='all';view.kpQStatus='all';view.kpPg=1;break
 case 'kpClearSearch':view.kpQ='';view.kpPg=1;break
 case 'aiGenKpQs':return openKpAiGen({kpId:v||view.kpId})
 case 'openKpAiGen':return openKpAiGen({kpId:v||view.kpId})
 case 'pfOpenAiWorkbench':{
  if(!isOwner())return toast('当前角色无权进入智能出题工作台')
  const [mi,ni]=String(v||'').split(':').map(Number)
  const lDocs=pfBoundLearnDocs(pfDraft)
  const fallback=db.docs.filter(a=>effective(a)&&canRead(a)&&(a.kps||[]).some(k=>(pfDraft?.kps||[]).includes(k))).slice(0,4)
  const srcDocs=lDocs.length?lDocs:fallback
  return openKpAiGen({kpId:pfDraft?.kps?.[0]||db.kps[0]?.id,kpIds:pfDraft?.kps||[],docIds:srcDocs.map(d=>d.id),returnTo:'projectForm',projectNodeKey:`${mi}:${ni}`,autoGenerate:false})
 }
 case 'kpAiGenRun':return kpAiGenRun(false)
 case 'kpAiGenRegenAll':return kpAiGenRun(true)
 case 'kpAiGenRegenOne':return kpAiGenRegenOne(v)
 case 'kpAiGenDropOne':{
  const st=ensureKpAiGenState()
  st.drafts=st.drafts.filter(d=>d._uid!==v)
  toast('已丢弃该道草稿')
  break
 }
 case 'kpAiGenToggleOne':{
  const st=ensureKpAiGenState()
  const d=st.drafts.find(x=>x._uid===v)
  if(d)d.checked=d.checked===false
  break
 }
 case 'kpAiGenSetAns':{
  const [uid,oiStr]=String(v||'').split(':')
  const oi=+oiStr
  const st=ensureKpAiGenState()
  const d=st.drafts.find(x=>x._uid===uid)
  if(d){
   if(qTypeOf(d)==='multi'){
    const arr=new Set(qAnsArray(d))
    if(arr.has(oi)){if(arr.size>1)arr.delete(oi)}else arr.add(oi)
    d.ans=[...arr].sort((a,b)=>a-b)
   }else{
    d.ans=oi
   }
  }
  break
 }
 case 'kpAiGenToggleDoc':{
  const st=ensureKpAiGenState(),did=+v
  st.docIds=st.docIds.includes(did)?st.docIds.filter(x=>x!==did):[...st.docIds,did]
  break
 }
 case 'kpAiGenToggleType':{
  const st=ensureKpAiGenState()
  if(st.types.includes(v)){if(st.types.length>1)st.types=st.types.filter(x=>x!==v)}
  else st.types=[...st.types,v]
  break
 }
 case 'kpAiGenCommitPending':return kpAiGenCommit(false)
 case 'kpAiGenConfirmCommit':return kpAiGenCommit(true)
 case 'kpAiGenBack':{
  const st=typeof kpAiGenState!=='undefined'?kpAiGenState:null
  if(st?.returnTo==='projectForm'&&pfDraft)return nav('projectForm')
  return nav('kp',{kpId:st?.kpId||view.kpId,kpTab:'q'})
 }
 case 'kpParseOpen':{
  view.kpParseOpen=true
  ensureKpParseState(v||view.kpId)
  break
 }
 case 'kpParseClose':view.kpParseOpen=false;break
 case 'kpParseSampleFree':{
  const st=ensureKpParseState(view.kpId)
  st.raw=AI_PARSE_SAMPLE_FREE
  st.items=parseFlexibleQuestionsText(st.raw,kpAssets(st.kpId).docs,st.kpId)
  toast('已填入自由文本示例并完成智能解析')
  break
 }
 case 'kpParseSampleTable':{
  const st=ensureKpParseState(view.kpId)
  st.raw=AI_PARSE_SAMPLE_TABLE
  st.items=parseFlexibleQuestionsText(st.raw,kpAssets(st.kpId).docs,st.kpId)
  toast('已填入表格粘贴示例并完成智能解析')
  break
 }
 case 'kpParseRun':{
  const st=ensureKpParseState(view.kpId)
  const ta=document.querySelector('[data-kp-parse-raw]')
  if(ta)st.raw=ta.value
  if(!String(st.raw||'').trim())return toast('请先粘贴题目文本或表格内容')
  st.items=parseFlexibleQuestionsText(st.raw,kpAssets(st.kpId).docs,st.kpId)
  toast(st.items.length?`已解析 ${st.items.length} 道题目草稿，请核对异常行后导入`:'未识别出有效题目，请检查格式')
  break
 }
 case 'kpParseToggle':{
  const st=ensureKpParseState()
  const it=st.items.find(x=>x._uid===v)
  if(it&&!it.hasError)it.checked=!it.checked
  break
 }
 case 'kpParseCommit':return kpParseCommit()
 case 'kpDiffOpen':{
  const did=+v
  if(view.p==='ticket')view.tkDiffDocId=+view.tkDiffDocId===did?0:did
  else view.kpDiffOpenId=+view.kpDiffOpenId===did?0:did
  break
 }
 case 'kpDiffClose':{
  if(v==='ticket'||view.p==='ticket')view.tkDiffDocId=0
  else view.kpDiffOpenId=0
  break
 }
 case 'kpDiffAdopt':return adoptDiffRevision(v)
 case 'kpDiffOpenWorkbench':{
  const dObj=doc(+v)
  if(!dObj)return toast('未找到知识文档')
  return openKpAiGen({kpId:(dObj.kps&&dObj.kps[0])||view.kpId,docIds:[dObj.id],returnTo:'kp',autoGenerate:true})
 }
 case 'newDrillAiModal':{
  const kpId=v||view.kpId||db.kps[0]?.id||''
  const docs=kpAssets(kpId).docs
  const dft=typeof generateDrillDraftFromDocs==='function'?generateDrillDraftFromDocs(docs,kpId):null
  return newDrillModal(kpId,'',dft)
 }
 case 'aiGenDrillScript':{
  if(!isOwner())return toast('无权生成演练脚本')
  const form=$('#drillEditorForm')
  const kbId=+(form?.querySelector('select[name="kb"]')?.value||0)
  const kpId=form?.querySelector('input[name="kp"]')?.value||v||view.kpId||''
  const srcDoc=kbId?doc(kbId):kpAssets(kpId).docs[0]
  if(!srcDoc)return toast('请先选择一篇依据知识')
  const dft=typeof generateDrillDraftFromDocs==='function'?generateDrillDraftFromDocs([srcDoc],kpId):null
  if(!dft)return toast('无法生成演练脚本')
  if(form){
   const setVal=(sel,val)=>{const el=form.querySelector(sel);if(el)el.value=val}
   setVal('input[name="title"]',dft.title)
   setVal('select[name="label"]',dft.label)
   setVal('input[name="role"]',dft.role)
   setVal('textarea[name="t1q"]',dft.t1q)
   setVal('textarea[name="t1p"]',dft.t1p)
   setVal('textarea[name="t1s"]',dft.t1s)
   setVal('textarea[name="t2q"]',dft.t2q)
   setVal('textarea[name="t2p"]',dft.t2p)
   setVal('textarea[name="t2s"]',dft.t2s)
   setVal('input[name="forbidden"]',dft.forbidden.join('、'))
   toast('已基于 KB-'+srcDoc.id+' 生成演练脚本草稿，请人工核对后保存（默认待上架）')
   return
  }
  return newDrillModal(kpId,'',dft)
 }
 case 'togglePublic':view.onlyPublic=!view.onlyPublic;view.libPg=1;break
 case 'toggleRedline':view.onlyRedline=!view.onlyRedline;view.libPg=1;break
 case 'toggleAi':db.cfg.useAi=!db.cfg.useAi;save();break
 case 'toggleOrig':view.expanded||={};view.expanded[id]=!view.expanded[id];break
 case 'jumpOrig':{
  if(!valid(doc(id))||doc(id).v!==view.ans?.v||!view.citedPage)return toast('引用已变化，请重新检索')
  view.srPg=view.citedPage;view.expanded||={};view.expanded[id]=true;render(true)
  setTimeout(()=>{const el=$('#orig-'+id);if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1200)}},30)
  return
 }
 case 'addCityNote':return cityNoteModal(id)
 case 'modelDocs':return nav('lib',{m:v})
 case 'openModel':window.scrollTo(0,0);if(view.p!=='models')return nav('models',{modelId:v||''});view.modelId=v||'';view.modelDocType='全部';delete view.vehEditMode;delete view.vehSpecOpen;delete view.vehQaOpen;delete view.vehQaCat;delete view.vehQaQuery;delete view.vehShowAllRedlines;delete view.vehDrawer;break
 case 'goVehAdmin':return nav('vehAdmin',{modelId:v||''})
 case 'openVehAdminModel':window.scrollTo(0,0);if(view.p!=='vehAdmin')return nav('vehAdmin',{modelId:v||''});view.modelId=v||'';view.modelDocType='全部';delete view.vehEditMode;delete view.vehSpecOpen;delete view.vehQaOpen;delete view.vehQaCat;delete view.vehQaQuery;delete view.vehShowAllRedlines;delete view.vehDrawer;break
 case 'setVehAdminStatus':view.vehAdminStatus=v;break
 case 'setVehAdminTab':view.vehAdminTab=v==='comp'?'comp':'own';break
 case 'goVehAdminComp':return nav('vehAdmin',{vehAdminTab:'comp'})
 case 'compFilterReset':view.compTargetFilter='all';view.compStatusFilter='all';view.compFreshFilter='all';view.compQuery='';break
 case 'compNew':return openCompAddWizardModal()
 case 'compEdit':return openCompEditModal(v)
 case 'compAiImport':return openCompAiImportModal()
 case 'compWizMode':return setCompWizMode(v)
 case 'compWizPoolPt':return setCompWizPoolPt(v)
 case 'compWizPoolPick':return pickCompWizPoolPreset(v)
 case 'compWizPoolUse':return useCompWizPoolPreset(v)
 case 'compWizEditExisting':return editExistingCompFromWizard(v)
 case 'compWizConfirm':return confirmCompWizard()
 case 'compLoadSample':return loadCompAiSample(v)
 case 'compExtract':return runCompAiExtract()
 case 'compBackToStep1':return backToCompAiStep1()
 case 'compAddObj':{syncCompModalStateFromDom();if(compModalState){const pk=compModalState.activePairKey||'__default__';if(pk!=='__default__'){compModalState.pairLinks=compModalState.pairLinks||{};const pl=compModalState.pairLinks[pk]||{myAdvantages:[],cmpAdvantages:[],focusTip:'',objectionScripts:[]};pl.objectionScripts=pl.objectionScripts||[];pl.objectionScripts.push({q:'',a:''});compModalState.pairLinks[pk]=pl}else{compModalState.objections=compModalState.objections||[];compModalState.objections.push({q:'',a:''})}renderCompEditorModal()}return}
 case 'compDelObj':{syncCompModalStateFromDom();if(compModalState){const pk=compModalState.activePairKey||'__default__';if(pk!=='__default__'&&Array.isArray(compModalState.pairLinks?.[pk]?.objectionScripts)){compModalState.pairLinks[pk].objectionScripts.splice(+v,1)}else if(Array.isArray(compModalState.objections)){compModalState.objections.splice(+v,1)}renderCompEditorModal()}return}
 case 'compSwitchPair':{syncCompModalStateFromDom();if(compModalState){compModalState.activePairKey=v||'__default__';renderCompEditorModal()}return}
 case 'cmpBackToAdmin':return backFromCompEditor()
 case 'cmpBackToAdminOwn':view.tplEditKey='';view.tplAddingField='';view.fieldDictDelKey='';return nav('vehAdmin',{vehAdminTab:'own'})
 case 'compSaveDraft':return saveCompetitorFromModal('draft')
 case 'compSaveOnline':return saveCompetitorFromModal('online')
 case 'compToggleAddExtra':{if(!isOwner()||!compModalState)return;syncCompModalStateFromDom();compModalState.manualExtraOpen=!compModalState.manualExtraOpen;refreshCompDynamicFields();return}
 case 'compAddExtraField':return addManualCompExtraField()
 case 'compAiToggleAddExtra':{if(!isOwner()||!compModalState)return;syncCompModalStateFromDom();compModalState.aiExtraOpen=!compModalState.aiExtraOpen;render(true);return}
 case 'compAiAddExtraRow':return addAiExtraRow()
 case 'compClearOrphan':return clearCompOrphanField(v)
 case 'compTrimAdd':return addCompTrim()
 case 'compTrimCopy':return copyCompTrim(v)
 case 'compTrimDel':return delCompTrimPrompt(v)
 case 'compTrimDelConfirm':return confirmDelCompTrim(v)
 case 'compTrimAnchor':return setCompTrimAnchor(v)
 case 'kpBizFilter':view.kpBizFilter=v||'all';break
 case 'compToggleStatus':return toggleCompetitorStatus(v)
 case 'compDelete':return promptDeleteCompetitor(v)
 case 'compDeleteConfirm':return confirmDeleteCompetitor(v)
 case 'compCopyScript':return copyText(v)
 case 'cmpViewMode':view.cmpViewMode=v==='public'?'public':'internal';break
 case 'cmpToggleMore':view.cmpShowMore=!view.cmpShowMore;break
 case 'vehL1OverrideModal':return openL1OverrideModal(v)
 case 'vehL1Restore':return restoreL1Master(v)
 case 'vehAdoptPending':return adoptL1PendingMaster(v)
 case 'vehSimMasterSync':return simulateL1MasterSync(v)
 case 'vehSimNewTrim':return simulateCommodityNewTrim(v)
 case 'vehToggleRowScope':return toggleVehicleRowScope(v)
 case 'vehL2EditModal':return openL2FieldModal(v)
 case 'vehAddL3FieldModal':return openAddL3FieldModal(v)
 case 'vehInlineClose':view.vehInlineEdit=null;break
 case 'vehL3Del':return delL3CustomField(v)
 case 'vehL3RowEdit':case 'vehL3EditRow':return openL3RowEditModal(v)
 case 'vehL3RowDel':case 'vehL3DelRow':return openL3RowDeleteModal(v)
 case 'vehL3DelConfirm':return confirmDelL3Row(v)
 case 'vehItemDelPrompt':case 'vehItemDel':return promptDeleteVehItem(v)
 case 'vehItemDelConfirm':case 'vehFixedDelConfirm':return confirmDelVehItem(v)
 case 'vehFixedDrawerDel':return promptDeleteVehItem(v)
 case 'vehTextEdit':return openVehTextEditModal(v)
 case 'vehRenameTrimModal':case 'vehRenameTrimOpen':case 'vehRenameTrim':return openVehTrimRenameModal(v)
 case 'vehCompManage':return goVehCompAdminFromDetail(v)
 case 'vehCompAddFor':return vehCompNewFromDetail(v)
 case 'vehCompEditFor':return vehCompEditFromDetail(v)
 case 'vehCompBackTab6':return backToVehCompTab6()
 case 'vehPromoteCustomField':return promoteCustomFieldToTemplate(v)
 case 'vehFieldTplMgr':return openFieldTplMgrModal(v)
 case 'vehFieldTplTab':view.tplGrpId=v||'';view.tplEditKey='';view.tplAddingField='';break
 case 'vehFieldTplToggleAdd':case 'fieldDictAddToggle':view.tplEditKey='';view.fieldDictDelKey='';view.tplAddingField=view.tplAddingField?'':'dict';break
 case 'vehFieldTplEditField':{const parts=String(v||'').split('|');const fkey=parts.length>1?parts.slice(1).join('|'):parts[0];const gid=parts.length>1?parts[0]:'';view.tplGrpId=gid||view.tplGrpId||'';view.tplAddingField='';view.fieldDictDelKey='';view.tplEditKey=view.tplEditKey===fkey?'':fkey;break}
 case 'vehFieldTplCancelEdit':case 'fieldDictCancelForm':view.tplEditKey='';view.tplAddingField='';view.fieldDictDelKey='';break
 case 'vehFieldTplDelField':{const parts=String(v||'').split('|');const k=parts[parts.length-1];if(view.fieldDictDelKey===k){view.fieldDictDelKey='';render(true);return}view.fieldDictDelKey=k;view.tplEditKey='';view.tplAddingField='';render(true);return}
 case 'fieldDictConfirmDel':return deleteUnifiedVehicleField(v)
 case 'fieldDictDelCancel':view.fieldDictDelKey='';render(true);return
 case 'fieldDictToggleEnable':return toggleUnifiedVehicleFieldEnabled(v)
 case 'fieldDictVtFilter':view.fieldDictVt=v||'all';view.fieldDictDelKey='';view.tplEditKey='';break
 case 'fieldDictSrcFilter':view.fieldDictSrc=v||'all';view.fieldDictDelKey='';view.tplEditKey='';break
 case 'fieldDictScopeFilter':view.fieldDictScope=v||'all';view.fieldDictDelKey='';view.tplEditKey='';break
 case 'fieldDictFilterReset':view.fieldDictVt='all';view.fieldDictSrc='all';view.fieldDictScope='all';view.fieldDictQ='';view.fieldDictDelKey='';view.tplEditKey='';view.tplAddingField='';break
 case 'fieldDictBack':{
  const ctx=view._fieldDictBack
  if(ctx&&ctx.modelId){
   const extra={modelId:ctx.modelId,vehEditMode:!!ctx.vehEditMode,vehTab:ctx.vehTab||'spec',vehAdminTab:ctx.vehAdminTab||'own',vehMasterUnlocked:!!ctx.vehMasterUnlocked,vehDiffOnly:!!ctx.vehDiffOnly}
   if(ctx.vehColdDismissed!==undefined)extra.vehColdDismissed=ctx.vehColdDismissed
   if(ctx.vehSpecOpen)extra.vehSpecOpen=structuredClone(ctx.vehSpecOpen)
   return nav(ctx.p==='models'?'models':'vehAdmin',extra)
  }
  view.tplEditKey='';view.tplAddingField='';view.fieldDictDelKey='';return nav('vehAdmin',{vehAdminTab:'own'})
 }
 case 'fieldDictGoFromTplSetting':{
  const pt=String(v||'bev').trim()
  closeModal()
  const validVt=typeof FIELD_VEHICLE_TYPE_DEFS!=='undefined'?FIELD_VEHICLE_TYPE_DEFS.some(d=>d.id===pt):['bev','erev','ice','perf','suv_mpv'].includes(pt)
  return nav('vehTplMgr',{vehTplMgrTab:'fields',fieldDictVt:validVt?pt:'all',fieldDictSrc:'all',fieldDictScope:'all',fieldDictQ:'',tplEditKey:'',tplAddingField:'',fieldDictDelKey:''})
 }
 case 'vehAnchorModal':return openVehAnchorModal(v)
 case 'compareWithComp':{
  const [mn,cid]=String(v||'').split('|')
  const vi=variants.findIndex(x=>x[0]===mn)
  const c=allCompetitors().find(x=>x.id===cid)
  const tr=c&&typeof resolveCompTrim==='function'?resolveCompTrim(c,'').trim:null
  return nav('compare',{cmpCols:[vi>=0?vi:0,'cmp:'+cid+(tr?':'+tr.trim:'')],diff:true})
 }
 case 'goTrainDrillAdmin':return nav('kp',{kpTab:'drill'})
 case 'setModelFilter':view.modelFilter=v;break
 case 'setModelPt':view.modelPt=v;break
 case 'setModelDocType':view.modelDocType=v;break
 case 'newVehicleWizard':return openVehicleWizardModal('blank')
 case 'vehWizardPreset':return openVehicleWizardModal(v||'blank')
 case 'editVehSec':{const [mn,sk]=v.split('|');return openVehicleSectionModal(mn,sk)}
 case 'setVehStatus':{const [mn,st]=v.split('|');return setVehicleStatus(mn,st)}
 case 'vehTab':if(modal)closeModal();view.vehTab=v;break
 case 'vehToggleDiffOnly':view.vehDiffOnly=!view.vehDiffOnly;break
 case 'vehOfflineModal':return openVehOfflineModal(v)
 case 'vehDelModal':return openVehDelModal(v)
 case 'confirmVehDelete':{const [mn,f]=String(v||'').split('|');return deleteVehicle(mn,{force:f==='1'})}
 case 'vehBaseToggleDel':{const box=$('#vehBaseDelConfirm');if(box)box.hidden=!box.hidden;return}
 case 'clearSearch':{
  const key=String(v||'')
  if(key){view[key]='';const pgMap={prjQ:'prjPg',enQ:'enPg',remQ:'remPg',calQ:'calPg',tkQ:'tkPg',taskQ:'taskPg',sigQ:'sigPg',statKpQ:'stKpPg',statStoreQ:'stStorePg',statPplQ:'stPplPg',caseQ:'casePg',words:'mgPg',accPg:'accPg'};if(pgMap[key])view[pgMap[key]]=1;if(key==='words'){view.words='';view.accPg=1};if(key==='planQ')view.planFilterLabel=''}
  break
 }
 case 'resetModelFilters':view.modelPt='all';view.modelQuery='';break
 case 'resetVehAdminFilters':view.vehAdminStatus='all';view.modelPt='all';view.modelQuery='';break
 case 'resetPrjFilters':view.prjStatus='全部';view.prjType='全部';view.prjMode='全部';view.prjAlertOnly=false;view.prjQ='';view.prjPg=1;break
 case 'resetEnFilters':view.enSt='全部';view.prjFilter='';view.enQ='';view.enClsFilter='all';view.enBatchSel=[];view.enBatchProj='';view.enPg=1;break
 case 'enClsFilter':view.enClsFilter=(view.enClsFilter===v?'all':v);view.enPg=1;break
 case 'resetCalFilters':view.calRegion='全部';view.calProvince='全部';view.calChannel='全部';view.calStoreType='全部';view.calOverOnly=false;view.calQ='';view.calPg=1;break
 case 'resetRemFilters':view.remSrc='全部';view.remSt='all';view.remQ='';view.remPg=1;break
 case 'resetPlanFilters':view.planQuarter='ALL';if(typeof isRegional==='function'&&!isRegional())view.planRegion='全部';view.planStatus='全部';view.planQ='';view.planFilterLabel='';view.planConflictOnly=false;break
 case 'resetLecFilters':if(typeof isRegional==='function'&&!isRegional())view.lecRegion='全部';view.lecLevel='全部';view.lecStatus='全部';view.lecQ='';break
 case 'resetResFilters':view.resKind='ALL';if(typeof isRegional==='function'&&!isRegional())view.resRegion='全部';view.resStatus='全部';view.resQ='';break
 case 'resetRoiSlotFilters':view.roiSlotQ='';break
 case 'resetSigFilters':view.sigStatus='全部';view.sigUrgent='全部';view.sigQ='';view.sigPg=1;break
 case 'closeSignoff':return closeSignoff(v)
 case 'toggleMobTree':view.mobTreeOpen=!view.mobTreeOpen;break
 case 'toggleTkOverOnly':view.tkOverOnly=!view.tkOverOnly;view.tkPg=1;break
 case 'resetTkFilters':view.tab='全部';view.tkSev='全部';view.tkOverOnly=false;view.tkQ='';view.tkCarFilter='';view.tkPg=1;break
 case 'resetStatKpFilters':view.statKpFilter='active';view.statKpDomain='全部';view.statKpQ='';view.stKpPg=1;break
 case 'resetStatStoreFilters':if(typeof isRegional==='function'&&!isRegional())view.statRegion='全部大区';view.statProvince='';view.statChannel='全部';view.statStoreType='全部';view.statStoreQ='';view.statBehindOnly=false;view.statQuick='';view.stStorePg=1;break
 case 'resetStatPplFilters':view.statProvince='';view.statStore='';view.statChannel='全部';view.statStoreType='全部';view.statPos='全部岗位';view.statPplQ='';view.statPplCare=false;view.statQuick='';view.statCorpusQuad='all';view.statCorpusDetailIdx='';view.stPplPg=1;break
 case 'resetMgFilters':view.folder='';view.tplFilter='全部类型';view.gran='全部粒度';view.m='全部车型';view.pos='全部岗位';view.tagPath='';view.mgReadFilter='全部';view.words='';view.mgMineOnly=false;view.mgMoreStatusOpen=false;view.tab=view.p==='review'?'待审核':'全部';view.mgPg=1;break
 case 'resetLibFilters':view.gran='全部粒度';view.sceneFilter='';view.onlyPublic=false;view.onlyRedline=false;view.includeArchived=false;view.folder='';view.m='全部车型';view.pos='全部岗位';view.type='全部类型';view.tagPath='';view.q='';view.libPg=1;break
 case 'resetCaseFilters':view.caseMine=false;view.caseRegion='全部';view.caseProvince='全部';view.caseCity='全部';view.caseChannel='全部';view.caseStoreType='全部';view.caseOwner='全部';view.caseAlert='全部';view.caseQ='';view.casePg=1;break
 case 'resetTaskFilters':view.taskOverdueOnly=false;view.taskType='全部';view.taskPrio='全部';view.taskQ='';view.taskPg=1;break
 case 'vehSyncCommodity':return openVehCommoditySyncModal(v)
 case 'vehToggleMasterUnlock':view.vehMasterUnlocked=!view.vehMasterUnlocked;break
 case 'vehToggleOfflineList':view.showOfflineModels=!view.showOfflineModels;break
 case 'vehToggleLegacyTools':view.vehShowLegacyTools=!view.vehShowLegacyTools;break
 case 'vehToggleSpecGrp':{const [gid,next]=v.split('|');view.vehSpecOpen=view.vehSpecOpen||{};view.vehSpecOpen[gid]=next==='1';break}
 case 'vehToggleAllRedlines':view.vehShowAllRedlines=!view.vehShowAllRedlines;break
 case 'vehQaCat':view.vehQaCat=v;break
 case 'vehToggleQa':{const idx=v.lastIndexOf('|'),qk=idx>=0?v.slice(0,idx):v,next=idx>=0?v.slice(idx+1):'1';view.vehQaOpen=view.vehQaOpen||{};view.vehQaOpen[qk]=next==='1';break}
 case 'vehToggleEditMode':{
  if(view.p!=='vehAdmin')return nav('vehAdmin',{modelId:view.modelId||'',vehEditMode:true})
  if(!view.vehEditMode){
   view.vehEditMode=true
   if(view.modelId&&typeof ensureVehDraft==='function'){const vr=vehRecordByName(view.modelId);if(vr)ensureVehDraft(vr)}
  }else{
   view.vehEditMode=false
  }
  delete view.vehDrawer;break
 }
 case 'vehSaveDraftExit':return vehSaveDraftExit(v)
 case 'vehDiscardDraft':return vehDiscardDraft(v)
 case 'vehOpenDiff':return openVehDiffModal(v)
 case 'vehOpenPublish':return openVehPublishModal(v)
 case 'vehConfirmAllFlags':return confirmAllVehFlags(v)
 case 'vehOpenAudit':return openVehAuditModal(v)
 case 'vehApprovePublish':return approveVehPublish(v)
 case 'vehRejectPublish':return rejectVehPublish(v)
 case 'vehRollbackVer':{const [mn,ver]=v.split('|');return rollbackVehVersion(mn,ver)}
 case 'vehApplyScheduledNow':return applyVehScheduledNow(v)
 case 'vehTlTab':if(view.vehDrawer?.mode==='timeline'){view.vehDrawer.tab=v;render();return}return
 case 'vehSmartSync':return openVehSmartSyncModal(v)
 case 'vehPreviewSrc':return openVehSourceDrawer(v)
 case 'vehCloseDrawer':return closeVehDrawer()
 case 'vehOpenAddMod':{const [mn,sc,tb]=v.split('|');return openVehAddModDrawer(mn,sc||'template',tb||'spec')}
 case 'vehOpenFieldDrawer':{const [mn,mid,fid,ai]=v.split('|');return openVehFieldDrawer(mn,mid,fid||'',ai==='ai')}
 case 'vehDrawerType':return vehDrawerChangeType(v)
 case 'vehDrawerAddRow':return vehDrawerAddRow()
 case 'vehDrawerDelRow':return vehDrawerDelRow(v)
 case 'vehDrawerAiFetch':return fetchVehDrawerAi(true)
 case 'vehDrawerAdoptAi':return adoptVehDrawerAi(Number(v))
 case 'vehToggleMod':{const [mn,mid,sc]=v.split('|');return toggleVehMod(mn,mid,sc||'template')}
 case 'vehMoveMod':{const [mn,mid,dir,sc]=v.split('|');return moveVehMod(mn,mid,dir,sc||'template')}
 case 'vehDelMod':{const [mn,mid,sc]=v.split('|');return deleteVehCustomMod(mn,mid,sc||'template')}
 case 'vehDelField':{const [mn,mid,fid]=v.split('|');return deleteVehField(mn,mid,fid)}
 case 'vehTplSetting':return openVehTplSettingModal(v||'bev')
 case 'vehTplSettingTab':return openVehTplSettingModal(v||'bev')
 case 'vehQuickRedline':return openVehQuickRedlineModal(v)
 case 'vehToggleLegacy':view.showLegacyModels=!view.showLegacyModels;break
 case 'cmpBarToggle':{
  const [mn,tn]=v.split('|')
  view.cmpBar=view.cmpBar||[]
  const idx=view.cmpBar.findIndex(it=>it.model===mn)
  if(idx>=0)view.cmpBar.splice(idx,1)
  else{
   if(view.cmpBar.length>=4)return toast('最多同屏对比 4 款车型')
   view.cmpBar.push({model:mn,trim:tn||''})
  }
  break
 }
 case 'cmpBarRemove':if(Array.isArray(view.cmpBar))view.cmpBar.splice(+v,1);break
 case 'cmpBarClear':view.cmpBar=[];break
 case 'cmpBarGo':{
  const bar=view.cmpBar||[]
  if(!bar.length)return toast('请先勾选需要对比的车型')
  const cols=bar.map(it=>{
   const exact=variants.findIndex(x=>x[0]===it.model&&x[1]===it.trim)
   if(exact>=0)return exact
   return variants.findIndex(x=>x[0]===it.model)
  }).filter(i=>i>=0)
  if(cols.length<2){
   const extra=variants.findIndex((_,i)=>!cols.includes(i))
   if(extra>=0)cols.push(extra)
  }
  return nav('compare',{cmpCols:cols,diff:true})
 }
 case 'vehOpenTimeline':return openVehTimelineDrawer(v)
 case 'vehEditBase':return openVehBaseModal(v)
 case 'vehReadinessModal':{
  const vr=typeof vehRecordByName==='function'?vehRecordByName(v):null
  const rdTarget=vr?(view.vehEditMode&&typeof ensureVehDraft==='function'?ensureVehDraft(vr):vr):null
  const rd=rdTarget?vehicleReadiness(rdTarget):null
  if(!rd)return toast('未找到车型档案')
  const items=(rd.items||[]).map(it=>`<div class="between wrap" style="padding:9px 11px;border:1px solid ${it.ok?'#bbf7d0':'#fecaca'};background:${it.ok?'#f0fdf4':'#fef2f2'};border-radius:9px;margin-bottom:7px"><div><b>${it.ok?'✓ ':'○ '}${esc(it.label)}</b><small class="muted" style="display:block">${esc(it.hint||'')}</small></div>${btn('vehTab','前往维护','arrow-right','outline slim',it.tab||'spec')}</div>`).join('')
  return openModal(`${esc(v)} · 档案完备度 ${rd.done}/${rd.total}`,`<p class="muted" style="margin-bottom:12px">点击下方任意项可直接跳转至对应 Tab 补齐。</p>${items}`)
 }
 case 'vehAiUpload':return openVehAiUploadModal(v)
 case 'vehCfgLoadSample':return loadVehCfgSample(v)
 case 'vehAiRunDemo':return runVehAiDemoExtract(v)
 case 'vehAiTab':if(view.vehDrawer?.mode==='aiExtract'){view.vehDrawer.tab=v;render();return}return
 case 'vehAiApply':return applyVehAiExtract()
 case 'vehInheritOpen':return openVehInheritModal(v)
 case 'vehDismissCold':view.vehColdDismissed=true;break
 case 'vehClearFocus':db.focus=-1;ctx.m='全部车型';save();break
 case 'vehAddTrim':return openAddTrimModal(v)
 case 'vehApplyTrimFieldAll':return applyTrimFieldToAll(v)
 case 'vehDupTrim':{const [mn,tn]=v.split('|');return dupVehTrim(mn,tn)}
 case 'vehDelTrim':{const [mn,tn]=v.split('|');return delVehTrim(mn,tn)}
 case 'confirmDelVehTrim':{const [mn,tn]=v.split('|');return delVehTrim(mn,tn,true)}
 case 'vehPriceAuto':{
  const {target:veh,isDraft}=vehWorkObj(v)
  if(veh){
   veh.priceManual=false
   const autoVal=syncVehiclePriceRange(veh)
   if(!isDraft)syncVehicleRegistries()
   const form=document.querySelector('form[data-f="saveVehicleBase"]')
   if(form){
    const chk=form.querySelector('input[name="priceManual"]')
    const rng=form.querySelector('input[name="priceRange"]')
    if(chk)chk.checked=false
    if(rng)rng.value=autoVal==='待定价'?'':autoVal
    const badge=form.querySelector('.veh-price-box .veh-flag-badge')
    if(badge){badge.className='veh-flag-badge is-auto';badge.textContent='版型自动汇总'}
   }
   toast(`已切换回版型自动汇总：${autoVal}`)
  }
  return
 }
 case 'vehExcelPaste':return openExcelPasteModal(v)
 case 'vehAddCustomRow':return openAddCustomSpecRowModal(v)
 case 'vehConfirmFlag':{const [mn,fk]=v.split('|');return confirmVehReviewFlag(mn,fk)}
 case 'vehOpenCallout':{const [mn,lbl,talk,rl,did]=v.split('|');return openVehCalloutDrawer(mn,lbl,talk,rl,did)}
 case 'vehFixedDrawer':{const [mn,kind,iid]=v.split('|');return openVehFixedDrawer(mn,kind,iid||'')}
 case 'vehFixedAiFetch':return fetchVehFixedAi()
 case 'vehToggleRlItem':view['vehRlExp_'+v]=!view['vehRlExp_'+v];break
 case 'cmpPreset':{const p=CMP_PRESETS.find(x=>x.id===v);if(p){const cols=resolvePresetCols(p);if(cols.length>=2){view.cmpCols=cols;delete view.l;delete view.r;view.cmpPicker=null}};break}
 case 'cmpAdd':{const cols=comparisonCols();if(cols.length>=4)return toast('最多同屏对比 4 款车型');view.cmpPicker={open:true,mode:'add',colPos:-1,q:'',camp:'all',pt:'all',series:''};render(true);setTimeout(()=>{const inp=document.getElementById('cmpPickerSearch');if(inp)inp.focus()},0);return}
 case 'cmpPickerOpen':{
  const [m,posStr]=String(v||'').split(':')
  const mode=m==='add'?'add':'replace'
  const colPos=mode==='add'?-1:(+posStr||0)
  const cur=view.cmpPicker
  if(cur?.open&&cur.mode===mode&&cur.colPos===colPos){view.cmpPicker=null;break}
  if(mode==='add'&&comparisonCols().length>=4)return toast('最多同屏对比 4 款车型')
  let initSeries=''
  if(mode==='replace'){
   const cols=comparisonCols()
   const curCol=cols[colPos]
   if(typeof isCompCol==='function'&&isCompCol(curCol)){
    const c=typeof compByCol==='function'?compByCol(curCol):null
    initSeries=c?'comp:'+String(c.brand||'竞品').trim():''
   }else if(typeof variants!=='undefined'&&variants[curCol]){
    initSeries='own:'+variants[curCol][0]
   }
  }
  view.cmpPicker={open:true,mode,colPos,q:'',camp:'all',pt:'all',series:initSeries}
  render(true);setTimeout(()=>{const inp=document.getElementById('cmpPickerSearch');if(inp)inp.focus()},0);return
 }
 case 'cmpPickerClose':view.cmpPicker=null;break
 case 'cmpPickerCamp':if(view.cmpPicker){view.cmpPicker.camp=v||'all';view.cmpPicker.series=''};break
 case 'cmpPickerPt':if(view.cmpPicker){view.cmpPicker.pt=v||'all';view.cmpPicker.series=''};break
 case 'cmpPickerSeries':if(view.cmpPicker){view.cmpPicker.series=v||''};break
 case 'cmpPickerClearQ':if(view.cmpPicker){view.cmpPicker.q='';render(true);setTimeout(()=>{const inp=document.getElementById('cmpPickerSearch');if(inp)inp.focus()},0);return};break
 case 'cmpPickerSelect':{
  const pk=view.cmpPicker
  if(!pk)return
  const cols=[...comparisonCols()]
  const parsed=String(v).startsWith('cmp:')?String(v):+v
  const normKey=x=>typeof normalizeCompColKey==='function'?normalizeCompColKey(x):String(x)
  if(pk.mode==='add'){
   if(cols.length>=4)return toast('最多同屏对比 4 款车型')
   if(cols.some(x=>normKey(x)===normKey(parsed)))return toast('该车型已在对比栏中')
   cols.push(parsed)
  }else{
   const pos=Math.max(0,Math.min(cols.length-1,pk.colPos||0))
   if(cols.some((x,i)=>i!==pos&&normKey(x)===normKey(parsed)))return toast('该车型已在其他列对比中')
   cols[pos]=parsed
  }
  view.cmpCols=cols
  view.cmpPicker=null
  break
 }
 case 'cmpRemove':{const cols=comparisonCols();if(cols.length<=2)return;cols.splice(+v,1);view.cmpCols=cols;view.cmpPicker=null;break}
 case 'scrollCmpSec':{const el=document.getElementById(v);if(el)el.scrollIntoView({behavior:'smooth',block:'start'});return}
 case 'homeTab':homeTab=id;break
 case 'switchHot':hotPage=1-hotPage;break
 case 'all':return nav(homeTab==2?'recent':homeTab==3?'fav':'lib',{sort:homeTab==1?'最多浏览':'最新发布'})
 case 'compareV':return nav('compare',{l:id})
 case 'chooseSeries':{
  const [model,...parts]=v.split('|'),q=parts.join('|')
  const revised=/su7/i.test(q)?q.replace(/su7/ig,model):model+' '+q
  if(view.p=='ai'){ctx.m=model;return ask(revised,true)}
  return search(revised)
 }
 case 'choosePair':{const ix=v?v.split(',').map(Number):[];return nav('compare',{l:ix[0]??1,r:ix[1]??4})}
 case 'useVariant':setFocus(id);toast('已切换当前接待车型');break
 case 'handoff':return blockForm(false)
 case 'resolveTask':return blockForm(true)
 case 'subject':task().subject=true;task().events.push('已核对'+task().who+'资料');save();break
 case 'finish':return finishDelivery()
 case 'renewList':{
  const o=task();o.events.push('复核新版 v'+doc(102).v+'，旧版已核验 '+o.done.length+' 项');o.done=[];o.v=doc(102).v;save();break}
 case 'startCoach':closeModal();return startCoach(v)
 case 'startProjDrill':{
  const [pid,did]=String(v||'').split('|')
  const p=db.projects.find(x=>x.id===pid),e=p?projectMyEnrollment(p):null
  if(!p||!e||e.status!=='已通过'||e.grad||!projectOpen(p))return toast('当前项目或参训状态不可进入演练')
  return startCoach(did,pid)
 }
 case 'markProjDocRead':{
  const [pid,did]=String(v||'').split('|'),p=db.projects.find(x=>x.id===pid),e=p?projectMyEnrollment(p):null
  if(!p||!e||e.status!=='已通过'||e.grad||!projectOpen(p))return toast('当前项目或参训状态不可标记已读')
  const pr=projProgress(e),ids=[...new Set([...(pr.readDocs||[]).map(Number),+did])]
  let autoG=false;return commitWorkflow(()=>{pr.readDocs=ids;e.actions??=[];e.actions.push({action:'read_doc',value:String(did),actor:whoAmI(),person:db.person,at:new Date().toISOString()});if(typeof tryProjectAutoGrad==='function')autoG=tryProjectAutoGrad(e,p)},()=>{render(true);toast(autoG?'资料已全部读完且考核达标，已自动结业！':'已记录资料已读')})
 }
 case 'markProjExtDone':return markProjectExtDone(v)
 case 'recordCoach':{const [n,f]=v.split('-');return recordCoach(+n,f=='1')}
 case 'trSub':view.trSub=v;view.trPg=1;break
 case 'viewCoachLog':return viewCoachLog(v)
 case 'coachLogStatus':{
  const [sid,st]=v.split(':'),s=db.storeCoaching.find(x=>x.id==sid)
  if(!s)return
  if(!canCoachManage()||(typeof coachStoreInScope==='function'&&!coachStoreInScope(s.store)))return toast('当前角色无权维护该门店观察状态')
  s.status=st;save();closeModal();render(true);toast('已更新状态为：'+st);return
 }
 case 'shareCoach':{
  const r=coaching().find(x=>x.id==id)
  if(!r||+r.person!==+db.person)return toast('仅可分享本人的演练记录')
  r.shared=true
  const st=people[r.person]?.[2]||current()[2]||''
  const dTitle=(typeof drillById==='function'&&drillById(r.drillId)?.title)||'接待情景演练'
  notify(`有新的接待陪练等待店长点评 · ${people[r.person]?.[0]||'学员'} · ${dTitle}`,null,'storeCoach',{targetRole:'manager',targetRoles:['manager','regional','hq'],targetStore:st,scMain:'daily'})
  closeModal();render(true);return toast('已提交，店长可在「门店辅导 → 日常带教与晨会」查看点评')
 }
 case 'course':return nav('course',{id})
 case 'readCourse':{
  const c=classOf(id);if(student(c).read)return;c.progress[db.person]={read:true,attempts:[]};save();render(true);$('.question')?.scrollIntoView({block:'center'});return}
 case 'practice':{
  const c=classOf(id),p=student(c)
  if(!c.practice||!p.exam)return toast('请先通过考试')
  if(p.exercise?.closed&&practiceTasks(c).length){
   p.pastExercises??=[]
   p.pastExercises.push(p.exercise);delete p.exercise
  }
  p.exercise||={tasks:practiceTasks(c),ix:1,v:c.v,who:'本人提车',note:'训练要求 · 登记的附件异常已由库管补齐，请填写复核结果，完成全部项目。',block:'随车附件缺件，暂停签收',done:[],events:['培训模拟单 · 仅供实操','登记异常 · 随车附件缺失']}
  save();return nav('check',{practice:id})
 }
 case 'buildCourse':{const [dk,kid]=String(v||'').split('|');return buildCourse(dk||undefined,undefined,kid||(view.p==='kp'?view.kpId:''))}
 case 'renewCourse':return buildCourse(classOf(id).k,id)
 case 'asPerson':db.person=id;save();return nav('learn')
 case 'roster':return roster(id)
 case 'showSlide':{const [cid,j,show]=v.split('-');return huddle(+cid,+j,!!show)}
 case 'huddleVote':{
  const [cid,j,opt,rev]=v.split('-')
  const vk=cid+'-'+j;db.huddleVotes||={};db.huddleVotes[vk]||=[0,0,0];db.huddleVotes[vk][+opt]++;save()
  return huddle(+cid,+j,rev=='1')
 }
 case 'remind':{
  const c=classOf(id),ids=members(c).filter(i=>!student(c,i).passed)
  ids.forEach(i=>db.notices.unshift({text:'学习提醒 · '+people[i][0]+'，请完成「'+c.title+'」',person:i,course:id,page:'learn'}))
  save();toast('已生成 '+ids.length+' 条本地学习提醒');break}
 case 'trainFeedback':{
  const [cid,j]=v.split('-'),c=classOf(cid)
  return feedback(c.k,'培训错题 · '+c.title+'\n'+c.questions[j][0]+'\n建议补充更直观的场景讲解。','内容纠错')
 }
 case 'editKpModal':return editKpModal(v)
 case 'editKpSubModal':return editKpModal(v,true)
 case 'editCoachLog':closeModal();return addCoachLogModal('edit:'+v)
 case 'addCoachLogModal':return addCoachLogModal(v)
 case 'openCoachCase':closeModal();view.caseViewStage='';view.caseStaffPos='全部岗位';view.caseStaffWeakOnly=false;if(view.p!=='storeCoach')return nav('storeCoach',{scMain:'coach',caseId:v||''});view.scMain='coach';view.caseId=v||'';break
 case 'scMain':view.scMain=v;delete view.caseId;break
 case 'caseStage':view.caseStage=v;view.casePg=1;break
 case 'toggleCaseMine':view.caseMine=!view.caseMine;view.casePg=1;break
 case 'caseView':view.caseView=v;break
 case 'scTab':view.scTab=v;break
 case 'logCat':view.logCat=v;view.logPg=1;break
 case 'pickCoachStaff':{const inp=$('.modal input[name="target"]');if(inp){inp.value=v;$$('#coachStaffChips .chip').forEach(b=>b.classList.toggle('selected',b.dataset.v===v))};return}
 case 'dispatchStoreDiag':{
  const c=(db.storeCases||[]).find(x=>x.id===v)
  if(!c)return
  const staff=people.map((p,idx)=>({p,idx})).filter(({p})=>p[2]===c.store&&!['总部运营','区域培训老师','门店店长'].includes(p[1]))
  const pending=staff.filter(({idx})=>!aggregatePersonDiagnosis(idx,c.store).hasData)
  const targets=pending.length?pending:staff
  targets.forEach(({p,idx})=>db.notices.unshift({text:`入店辅导摸底测通知 · 请 ${p[0]} 在「我的学习」完成 5 分钟摸底测`,recipient:idx,page:'learn'}))
  save();toast(`已向 ${targets.map(x=>x.p[0]).join('、')} 发送 5 分钟摸底测通知`);return
 }
 case 'dispatchPersonDiag':{
  const [cid,pIdx]=v.split('|'),p=people[+pIdx]
  if(!p)return
  db.notices.unshift({text:`入店辅导摸底测通知 · 请 ${p[0]} 在「我的学习」完成 5 分钟摸底测`,recipient:+pIdx,page:'learn'})
  save();toast(`已向 ${p[0]} 发送 5 分钟摸底测通知（对方在「我的学习」可直接开始）`);return
 }
 case 'startDiagForPerson':{
  const parts=String(v||'').split('|')
  const cid=parts.length>1?parts[0]:''
  const idx=+(parts.length>1?parts[1]:parts[0])
  if(!people[idx])return toast('未找到该员工信息')
  return openDiagModal('',{targetPerson:idx,stayOnPage:true,caseId:cid,source:'coach_proxy',title:`现场摸底代测 · ${people[idx][0]}`})
 }
 case 'newCoachCaseModal':return newCoachCaseModal()
 case 'viewCaseStage':{
  const [cid,st]=v.split('|')
  if(cid)view.caseId=cid
  view.caseViewStage=st
  break
 }
 case 'advanceCaseStage':{
  const [cid,st]=v.split('|'),c=(db.storeCases||[]).find(x=>x.id===cid)
  if(!c)return
  if(st==='30天陪跑'&&!(c.pdcas||[]).length)return toast('请先添加至少 1 条整改项，再开启 30 天陪跑')
  c.stage=st
  view.caseViewStage=st
  save();toast('已推进门店辅导阶段至：'+st)
  break
 }
 case 'setCaseStage':{const [cid,st]=v.split('|'),c=(db.storeCases||[]).find(x=>x.id===cid);if(c){c.stage=st;view.caseViewStage=st;save();toast('已切换辅导阶段为：'+st)};break}
 case 'setCaseCheck':{
  const [cid,ck,st]=v.split('|'),c=(db.storeCases||[]).find(x=>x.id===cid)
  if(c&&ck){
   const curSt=checkItemState(c.checks?.[ck])
   const nextSt=curSt===st?'unchecked':st
   setCheckStateObj(c,ck,nextSt)
   save()
  }
  break
 }
 case 'markUncheckedOk':{
  const c=(db.storeCases||[]).find(x=>x.id===v)
  if(c){
   let n=0;
   (typeof coachChecksForStore==='function'?coachChecksForStore(c.store):COACH_CHECKS).forEach(ch=>{if(checkItemState(c.checks?.[ch.k])==='unchecked'){setCheckStateObj(c,ch.k,'ok');n++}})
   save();toast(n?`已将 ${n} 项未检标准一键标为正常`:'当前没有未检项')
  }
  break
 }
 case 'toggleCaseCheck':{const [cid,ck]=v.split('|'),c=(db.storeCases||[]).find(x=>x.id===cid);if(c){const curSt=checkItemState(c.checks?.[ck]);setCheckStateObj(c,ck,curSt==='bad'?'ok':'bad');save()};break}
 case 'caseStaffPos':view.caseStaffPos=v||'全部岗位';break
 case 'toggleCaseStaffWeak':view.caseStaffWeakOnly=!view.caseStaffWeakOnly;break
 case 'editPersonWeakModal':{const [cid,pidx]=String(v||'').split('|');return editPersonWeakModal(cid,pidx)}
 case 'delPersonWeakNote':{
  const [pidx,wid,cid]=String(v||'').split('|'),idx=+pidx
  if(db.personWeakNotes?.[idx]){
   db.personWeakNotes[idx]=db.personWeakNotes[idx].filter(w=>w.id!==wid)
   save();render(true);toast('已移除该条短板标注')
   return editPersonWeakModal(cid,idx)
  }
  return
 }
 case 'checkToPdca':{const [cid,ck]=v.split('|'),c=(db.storeCases||[]).find(x=>x.id===cid),ch=(typeof coachChecksForStore==='function'?coachChecksForStore(c?.store):COACH_CHECKS).find(x=>x.k===ck);if(ch){const note=c?.checks?.[ck]?.note||'';return addPdcaModal(cid,{fromCheck:ck,cat:ch.cat,kp:ch.defKp||'',tag:ch.defTag||'',title:ch.defTitle,action:note?`针对「${note}」制定纠偏并抽检核销`:''})};return}
 case 'addPdcaModal':return addPdcaModal(v)
 case 'editPdcaModal':{const [cid,pid]=v.split('|');return addPdcaModal(cid,{editId:pid})}
 case 'delPdca':{
  const [cid,pid]=v.split('|'),c=(db.storeCases||[]).find(x=>x.id===cid)
  if(c){c.pdcas=(c.pdcas||[]).filter(p=>p.id!==pid);save();toast('已删除该条整改项')}
  break
 }
 case 'togglePdcaDone':{const [cid,pid]=v.split('|'),c=(db.storeCases||[]).find(x=>x.id===cid),p=c?.pdcas?.find(x=>x.id===pid);if(p){p.done=!p.done;save();toast(p.done?'改进项已标记达成':'已恢复为进行中')};break}
 case 'dispatchPdca':{const [cid,pid]=v.split('|');return dispatchPdcaModal(cid,pid)}
 case 'addWeekReviewModal':return addWeekReviewModal(v)
 case 'coachSummaryModal':return coachSummaryModal(v)
 case 'confirmCloseCoachCase':{
  const c=(db.storeCases||[]).find(x=>x.id===v)
  if(c){
   const fb=$('form[data-f="saveCoachSummary"] textarea[name="managerFeedback"]')?.value
   if(fb!=null)c.managerFeedback=fb.trim()
   c.stage='已结项';view.caseViewStage='已结项'
   save();closeModal();toast('已完成正式结项归档')
  }
  break
 }
 case 'promoteCoachShowcase':{
  const c=(db.storeCases||[]).find(x=>x.id===v)
  if(!c)return
  if(c.showcaseSaved)return toast('该门店已沉淀过优秀示范案例')
  const m=c.metric||{}
  db.storeCoaching.unshift({
   id:nextSeqId(db.storeCoaching,'SC-'),
   caseId:c.id,store:c.store,city:c.city||'上海',
   by:roles[whoAmI()][0],target:`${c.store}全体团队`,
   cat:'管理与意愿',kp:(c.pdcas||[]).find(p=>p.kp)?.kp||'',subPoint:'',customSub:'',
   date:today(),
   obs:`【30天辅导优秀示范】${m.name||'核心指标'}由 ${m.base}${m.unit} 提升至 ${m.current}${m.unit}（目标 ${m.target}${m.unit}）。`,
   action:`沉淀为大区示范案例推广；店长反馈：${c.managerFeedback||'30天闭环显著见效'}`,
   status:'优秀示范'
  })
  c.showcaseSaved=true
  save();toast('已沉淀为大区优秀示范案例，可在「巡店随手记」查看')
  break
 }
 case 'extendCoachCase':{
  const c=(db.storeCases||[]).find(x=>x.id===v)
  if(!c)return
  const baseTs=Math.max(Date.parse(today()),Date.parse(c.dueDate||today())||Date.parse(today()))
  c.dueDate=new Date(baseTs+14*864e5).toISOString().slice(0,10)
  c.stage='30天陪跑';view.caseViewStage='30天陪跑'
  c.reviews||=[]
  c.reviews.push({week:`续期启动 (${today()})`,date:today(),val:c.metric?.current||0,note:'针对未达标项转入 14 天续期陪跑，继续跟踪核心指标与整改项核销。'})
  save();toast('已转入续期陪跑（截止日顺延 14 天至 '+c.dueDate+'）')
  break
 }
 case 'remindCaseTasks':{
  const c=(db.storeCases||[]).find(x=>x.id===v)
  if(!c)return
  if(c.lastRemindDate===today())return toast('今日已催办过未完成学员，避免同日重复打扰')
  const open=caseDispatchedRems(c).filter(r=>!r.done)
  if(!open.length)return toast('当前没有待催办的补训任务')
  c.lastRemindDate=today()
  open.forEach(r=>{
   db.notices.unshift({text:'入店辅导补训提醒 · '+r.kp+' · '+r.reason,recipient:r.person,page:'learn'})
   if(typeof ensureTaskStore==='function'){
    const t=ensureTaskStore().find(x=>x.objectType==='remedial'&&String(x.objectId)===String(r.id)&&isTaskOpen(x))
    if(t){t.nudgedAt=today();t.nudges=(t.nudges||0)+1;t.lastNudgeAt=today()}
    else if(typeof syncRemedialTask==='function')syncRemedialTask(r)
   }
  })
  save();render(true);toast(`已向 ${open.length} 位未完成学员发送催办并同步更新任务中心（今日防重生效）`)
  return
 }
 case 'adoptSubPoint':{const idx=v.indexOf('|'),kid=v.slice(0,idx),txt=v.slice(idx+1),kp=db.kps.find(k=>k.id===kid);if(kp&&txt){kp.subPoints||=[];if(!kp.subPoints.includes(txt))kp.subPoints.push(txt);save();toast('已将「'+txt+'」正式纳入 '+kid+' 高频易错细项')};break}
 case 'diagnose':return nav('trouble',{issue:id})
 case 'issue':view.issue=id;view.answers=[];break
 case 'answer':(view.answers||=[]).push(v);break
 case 'prevStep':view.answers.pop();break
 case 'serviceTicket':return feedback(view.p=='trouble'?issues[view.issue||0].id:'',v,'服务跟进')
 case 'doneIssue':(db.serviceLogs||=[]).unshift(v);view.answers=[];save();toast('服务记录已保存');break
 case 'delServiceLog':if(Array.isArray(db.serviceLogs)){db.serviceLogs.splice(+v,1);save();toast('已删除记录')};break
 case 'clearServiceLogs':if(confirm('确定清空已完成的服务记录吗？')){db.serviceLogs=[];save();toast('已清空记录')};break
 case 'toggleShowAllFb':view.showAllFb=!view.showAllFb;break
 case 'clearNeedsReview':{const p=pages[+v];if(p){p.needsReview=false;p.html=(p.html||'').replace(/\s*data-needs-review="true"/g,'');if(view.data){view.data.blocks=pages;view.data.hasUserModified=true};dirty=true;if(typeof scheduleReadiness==='function')scheduleReadiness(true);toast('已标记为已校对')};break}
 case 'restoreAutoDraft':{const snap=view.edAutoDraft;if(snap&&view.data){Object.assign(view.data,{title:snap.title??view.data.title,answer:snap.answer??view.data.answer,folder:snap.folder||view.data.folder,tpl:snap.tpl||view.data.tpl,cars:snap.cars?.length?snap.cars:view.data.cars,start:snap.start??view.data.start,end:snap.end??view.data.end,ref:snap.ref??view.data.ref,similarQs:snap.similarQs||view.data.similarQs,blocks:structuredClone(snap.blocks||view.data.blocks||[]),hasUserModified:true});pages=structuredClone(view.data.blocks||[]);clearEdAutoDraft();delete view.edAutoDraft;dirty=true;toast('已恢复本地编辑快照')};break}
 case 'discardAutoDraft':clearEdAutoDraft();delete view.edAutoDraft;break
 case 'editTrainType':return newTypeModal(v)
 case 'delTrainType':return delTrainType(v)
 case 'newNodeKindModal':return openNodeKindModal('')
 case 'editNodeKindModal':return openNodeKindModal(v)
 case 'delNodeKind':return delNodeKind(v)
 case 'newRelMethodModal':return openRelMethodModal('')
 case 'editRelMethodModal':return openRelMethodModal(v)
 case 'delRelMethod':return delRelMethod(v)
 case 'applyProjTpl':return applyProjectTemplate(v)
 case 'saveProjTplModal':return openSaveProjTplModal()
 case 'newProjFromTpl':return openProjectForm({tplId:v})
 case 'delProjTpl':{
  if(!isHQ())return toast('仅总部运营可删除项目模板')
  const t=projectTemplatesAll().find(x=>x.id===v)
  if(!t)return toast('未找到项目模板')
  if(t.builtIn)return toast('内置项目模板不可删除，可编辑或另存自定义模板')
  db.projectTemplates=projectTemplatesAll().filter(x=>x.id!==v)
  save();toast('已删除项目模板');break
 }
 case 'editProjTpl':{
  if(!isHQ())return toast('仅总部运营可编辑项目模板')
  const t=projectTemplatesAll().find(x=>x.id===v)
  if(!t)return toast('未找到项目模板')
  openModal('编辑项目模板 · '+t.name,`<form data-f="editProjTpl"><input type="hidden" name="id" value="${esc(t.id)}">${field('模板名称 *',input('name',t.name,''))}${field('模板说明',input('desc',t.desc||'',''))}${field('默认指标',input('goalMain',t.goalMain||'考试通过率',''))}<div class="twocol">${field('基线 (%)',input('goalBase',String(t.goalBase??70),'','number'))}${field('目标 (%)',input('goalTarget',String(t.goalTarget??92),'','number'))}</div><div class="row spacing"><button class="primary">保存模板修改</button>${btn('close','取消','','outline')}</div></form>`)
  return
 }
 case 'confirmKpQ':{
  if(!isOwner())return toast('无权确认题库')
  const q=(db.diagQuestions||[]).find(x=>x.id===v)
  if(q){q.reviewStatus='confirmed';q.confirmedAt=today();q.confirmedBy=roles[whoAmI()][0];save();toast(`考题 ${q.id} 已确认入库 ✓`)}
  break
 }
 case 'confirmAllKpQs':{
  if(!isOwner())return toast('无权确认题库')
  let cnt=0
  ;(db.diagQuestions||[]).forEach(q=>{if(q.reviewStatus==='pending'&&linkedKps(q).includes(v)){q.reviewStatus='confirmed';q.confirmedAt=today();q.confirmedBy=roles[whoAmI()][0];cnt++}})
  save();toast(cnt?`已批量确认 ${cnt} 道考题入库 ✓`:'当前无待确认考题')
  break
 }
 case 'searchRuleNewModal':return openSearchRuleModal('')
 case 'searchRuleEditModal':return openSearchRuleModal(v)
 case 'searchRuleToggle':return toggleSearchRule(v)
 case 'searchRuleDel':return delSearchRule(v)
 case 'addProbeToEval':return addProbeToEval()
 case 'addKnowTplSecRow':{
  const wrap=$('#knowTplRowsWrap')
  if(wrap)wrap.insertAdjacentHTML('beforeend',knowTplSecRowHtml())
  return
 }
 case 'delTplEditRow':{
  const rowEl=document.activeElement?.closest('.tpl-edit-row')
  const parent=rowEl?.parentElement
  if(parent&&parent.querySelectorAll('.tpl-edit-row').length<=1)return toast('至少保留 1 行配置')
  rowEl?.remove()
  return
 }
 case 'runSearchEvalNow':{
  view.lastSearchEval=runSearchEval()
  render(true)
  return toast(`检索评测完成：${view.lastSearchEval.passed}/${view.lastSearchEval.total} 通过（${view.lastSearchEval.rate}%）`)
 }

 /* 创作台 & 审核流增强（v4 写时极简 + 交时防呆 + 管时下沉） */
 case 'toggleCreateDd':{view.createDdOpen=!view.createDdOpen;break}
 case 'newDirectCanvas':return openDirectNewCanvas()
 case 'openImportModal':return openSlimImportModal()
 case 'openTemplateGallery':return openTemplateGalleryModal()
 case 'applyTplFromGallery':return applyTemplateFromGallery(v)
 case 'saveAsDirTemplate':return saveAsDirTemplate()
 case 'pickTemplate':return openDirectNewCanvas()
 case 'pickTemplateInFolder':return openDirectNewCanvas({folder:v})
 case 'extractAnswerFromBody':return extractAnswerFromBody()
 case 'removeDocKp':{
  if(!view.data)return
  const cur=getDraft()
  cur.kps=(cur.kps||[]).filter(x=>x!==v)
  view.data=cur;dirty=true;cur.hasUserModified=true
  render(true);return toast('已移除关联知识点 '+v)
 }
 case 'newModalDemoCsv':{
  closeModal();openIngest({tab:'file'});setTimeout(()=>loadSampleCsv(),20);return
 }
 case 'newModalMode':{if(newModalState){newModalState.mode=v;renderNewKnowledgeModal()};return}
 case 'pickNewTpl':{if(newModalState){newModalState.tpl=v;newModalState.manualPickedTpl=true;if(!newModalState.manualPickedExtras)newModalState.quickExtras=defaultQuickExtrasForTpl(v);if(!newModalState.manualPickedAuth)newModalState.authority=['policy','sop'].includes(v)?'official':'standard';renderNewKnowledgeModal()};return}
 case 'pickNewAuthority':{if(newModalState){newModalState.authority=v;newModalState.manualPickedAuth=true;renderNewKnowledgeModal()};return}
 case 'newModalRemoveAtt':{
  if(newModalState){
   newModalState.parsedGroups.splice(+v,1)
   newModalState.parsedBlocks=newModalState.parsedGroups.flatMap(g=>g.items)
   const rec=recommendKnowledgeType(newModalState.parsedBlocks,newModalState.parsedBlocks.length)
   newModalState.recommendedTpl=newModalState.parsedBlocks.length?rec.tplId:null;newModalState.recReasons=rec.reasons
   if(!newModalState.manualPickedTpl&&newModalState.recommendedTpl)newModalState.tpl=newModalState.recommendedTpl
   renderNewKnowledgeModal()
  }
  return
 }
 case 'newModalLoadFeishu':return handleNewModalFeishu()
 case 'newModalDemoPdf':return handleNewModalDemoPdf()
 case 'startNewDoc':return startNewKnowledgeFromModal()
 case 'addSpecialSection':return addSpecialSectionToBody(v)
 case 'convertImportToManual':return convertImportToManual()
 case 'syncImportedFeishu':return syncImportedFeishu()
 case 'replaceImportedFile':return openIngest({tab:'file',mode:'replaceImport',targetTplId:tplOf(view.data||{}).id})
 case 'toggleEdOutline':{
  view.data=getDraft();view.edOutlineOpen=view.edOutlineOpen===false;break
 }
 case 'toggleEdProps':{
  view.data=getDraft()
  if(window.innerWidth<1180){view.edPropsDrawer=!view.edPropsDrawer;$('.ed3-props')?.classList.toggle('is-drawer-open',view.edPropsDrawer);return}
  view.edPropsOpen=view.edPropsOpen===false;break
 }
 case 'setEdRightTab':{view.data=getDraft();view.edRightTab=v;break}
 case 'toggleEdMoreProps':{view.data=getDraft();view.edMorePropsOpen=!view.edMorePropsOpen;break}
 case 'jumpMetaField':{
  view.data=getDraft()
  view.edPropsOpen=true;view.edRightTab='props'
  if(window.innerWidth<1180)view.edPropsDrawer=true
  render(true)
  setTimeout(()=>{
   const target=$(`#edField_${v}`)||$(`#editor [name="${v}"]`)
   if(target){target.scrollIntoView({behavior:'smooth',block:'center'});target.classList.add('field-flash');setTimeout(()=>target.classList.remove('field-flash'),1800);target.querySelector?.('select,input')?.focus?.()}
  },30)
  return
 }
 case 'toggleImportExclude':{
  const p=pages[+v]
  if(p){p.excluded=!p.excluded;if(view.data){view.data.blocks=structuredClone(pages);view.data.hasUserModified=true};dirty=true;toast(p.excluded?'已排除该页（不参与搜索与 AI 召回）':'已恢复该页')}
  break
 }
 case 'toggleEdMore':{
  view.data=getDraft();view.moreMenu=!view.moreMenu;break
 }
 case 'openApplyTypeSkeletonModal':return openApplyTypeSkeletonModal()
 case 'applySkeletonTypeDirect':return applySkeletonTypeDirect(v)
 case 'toggleTypeMenu':{view.data=getDraft();view.edTypeMenu=!view.edTypeMenu;break}
 case 'pickSwitchType':return handleSwitchKnowledgeType(v)
 case 'confirmSwitchType':return confirmSwitchType()
 case 'toggleEdPropsDrawer':{view.edPropsDrawer=!view.edPropsDrawer;$('.ed3-props')?.classList.toggle('is-drawer-open',view.edPropsDrawer);return}
 case 'toggleReadinessPop':{
  view.edReadinessOpen=!view.edReadinessOpen
  const pop=$('#edReadinessPop')
  if(pop){pop.hidden=!view.edReadinessOpen;if(view.edReadinessOpen)pop.innerHTML=renderReadinessListHtml(getReadinessChecks(getDraft()))}
  return
 }
 case 'jumpCheckAnchor':return jumpToReadinessAnchor(v)
 case 'jumpCheckAnchorFolder':{
  if(window.innerWidth<1280){view.edPropsDrawer=true;$('.ed3-props')?.classList.add('is-drawer-open')}
  const el=$('#editor [name="folder"]');el?.scrollIntoView({behavior:'smooth',block:'center'});el?.focus();return
 }
 case 'exemptPiiPrompt':return exemptPiiModal()
 case 'edReturnBack':return stack.length?back():nav('manage')
 case 'withdrawPendingToDraft':{
  const d=byId(id)
  if(d){d.status='草稿';save();closeModal();return edit(id)}
  return
 }
 case 'restoreArchived':{
  const a=doc(id)
  if(!a||!canEdit(a))return toast('无权恢复')
  const restored={...structuredClone(a),archived:false,status:'草稿',authorRole:whoAmI(),note:'从已归档恢复修订',baseVer:a.v}
  db.review=[restored,...db.review.filter(x=>x.id!=id)];save();closeModal();return edit(id,{_fromRestore:true})
 }
 case 'abandonRevision':{
  if(!confirm('放弃后修订内容会被删除，线上版本不受影响，确认放弃？'))return
  const curId=view.data?.id
  if(curId){db.review=db.review.filter(x=>x.id!=curId);releaseMyEditLock(curId);save()}
  clearEdAutoDraft();delete view.edAutoDraft
  dirty=false;view.moreMenu=false
  return curId&&valid(doc(curId))?readDoc(curId):nav('manage',{},true)
 }
 case 'deleteMyDraft':{
  if(!confirm('确定删除这篇草稿吗？删除后无法恢复。'))return
  const curId=view.data?.id
  if(curId){db.review=db.review.filter(x=>x.id!=curId);releaseMyEditLock(curId);save()}
  clearEdAutoDraft();delete view.edAutoDraft
  dirty=false;return nav('manage',{tab:'草稿'},true)
 }
 case 'saveAsMyDraft':{
  const cur=getDraft()
  const copy={...structuredClone(cur),id:null,status:'草稿',authorRole:whoAmI(),title:(cur.title||'未命名知识')+' - 副本',v:'1.0',reviewComments:[],past:[],readOnly:false,readOnlyReason:'',isTempDraft:false,hasUserModified:true}
  delete copy.baseVer;delete copy.switchedTypeFrom;delete copy.overwroteBody
  dirty=false;closeModal()
  return edit(null,copy)
 }
 case 'openRevDiffDrawer':return openRevDiffDrawer()
 case 'openRevImpactDrawer':return openRevImpactDrawer()
 case 'addAuditComment':{
  const [did,si]=v.split(':');return openAuditCommentInput(+did,+si)
 }
 case 'saveAuditComment':{
  const [did,si]=v.split(':'),a=byId(+did),b=(a?.blocks||[])[+si]
  const body=($('#auditCmBody')?.value||'').trim(),anchor=($('#auditCmAnchor')?.value||'').trim()
  if(!body)return toast('请填写批注意见')
  a.reviewComments||=[]
  a.reviewComments.push({id:'cm_'+Date.now().toString(36),kbId:a.id,baseVersion:a.v,sectionId:b?.uid||'',sectionLabel:b?.label||'正文',anchorText:anchor,body,author:roles[whoAmI()][0],createdAt:today(),status:'open',reply:''})
  a.reviewStarted=true;save()
  const slot=$(`#auditCmSlot-${si}`)
  if(slot)slot.innerHTML=`<div class="saved-inline-cm" style="margin:4px 0 10px;padding:7px 10px;border-radius:8px;background:#f0fdf4;border:1px solid #bbf7d0;font-size:12px;color:#047857">✓ 已保存段落批注：${esc(body)}</div>`
  else audit(+did)
  return toast('段落批注已就地保存')
 }
 case 'closeAuditInlineCm':document.querySelectorAll('.audit-inline-cm-slot').forEach(x=>{x.innerHTML=''});return
 case 'editScopeAcl':{
  const did=+v;if(!canEdit(doc(did)))return toast('当前身份不能编辑此内容')
  edit(did)
  view.edRightTab='props';view.edPropsOpen=true;render(true)
  const boxEl=document.getElementById('edField_aclTier')
  if(boxEl){boxEl.scrollIntoView({block:'center',behavior:'auto'});boxEl.classList.add('field-locate-flash');boxEl.querySelector('select')?.focus({preventScroll:true});setTimeout(()=>boxEl.classList.remove('field-locate-flash'),2400)}
  return
 }
 case 'mgPreviewDraft':{const d=byId(id);if(!d)return closeMgMorePop();closeMgMorePop();openModal('预览草稿 · KB-'+d.id,previewArticle(d,false),true);return}
 case 'mgDeleteDraftModal':{const d=byId(id);if(!d||!canDraft(d))return toast('当前身份不能删除该草稿');closeMgMorePop();openModal('删除草稿确认',`<div class="del-draft-confirm" data-draft-id="${esc(d.id)}"><p style="margin:0 0 8px">确定删除草稿《<b>${esc(d.title||'未命名草稿')}</b>》吗？</p><p class="muted" style="font-size:12.5px">${doc(d.id)?'仅删除本地草稿/修订稿，已发布的线上版本 v'+esc(doc(d.id).v)+' 不受影响。':'该草稿尚未发布，删除后不可恢复。'}</p><div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button type="button" class="danger" data-a="mgDeleteDraftConfirm" data-v="${esc(d.id)}">确认删除草稿</button></div></div>`);return}
 case 'mgDeleteDraftConfirm':{db.review=db.review.filter(x=>x.id!=id);if(typeof releaseMyEditLock==='function')releaseMyEditLock(id);save();closeModal();render(true);return toast('草稿已删除')}
 case 'toggleMgMoreStatus':view.mgMoreStatusOpen=!view.mgMoreStatusOpen;break
 case 'toggleMgMineOnly':view.mgMineOnly=!view.mgMineOnly;view.mgPg=1;break
 case 'resetAccessFilters':view.tab='全部';view.words='';view.accPg=1;break
 case 'resetDrFilters':view.drKp='全部';view.drQ='';view.drPg=1;break
 case 'tkMoreToggle':view.tkMoreId=view.tkMoreId===v?null:v;break
 case 'toggleMobLibFilter':view.mobFilterOpen=!view.mobFilterOpen;break
 case 'replyCommentPrompt':{
  const cur=getDraft(),c=cur.reviewComments?.[+v]
  if(!c)return
  const reply=prompt('回复审核意见：',c.reply||'')
  if(reply!==null){c.reply=reply.trim();view.data=cur;dirty=true;cur.hasUserModified=true;render(true)}
  return
 }
 case 'resolveReviewComment':{
  const cur=getDraft(),c=cur.reviewComments?.[+v]
  if(c){c.status='resolved';c.resolvedAt=today();view.data=cur;dirty=true;cur.hasUserModified=true;render(true);toast('已标记为已解决')}
  return
 }
 case 'jumpFirstComment':{
  const cur=view.data,open=(cur?.reviewComments||[]).find(c=>c.status!=='resolved')
  if(open){
   const si=pages.findIndex(p=>p.label===open.sectionLabel||p.uid===open.sectionId)
   if(si>=0)focusSectionInEditor(si,true)
  }
  $('#edCommentsBox')?.scrollIntoView({behavior:'smooth',block:'center'});return
 }
 case 'openUnifiedPreview':return openUnifiedPreview('read')
 case 'pvTab':{pvState.tab=v;return renderUnifiedPreviewModal()}
 case 'pvViewport':{pvState.viewport=v;return renderUnifiedPreviewModal()}
 case 'pvProofIdx':{pvState.proofIdx=+v;return renderUnifiedPreviewModal()}
 case 'pfNarrowInternal':{
  const cur=getDraft()
  cur.scope='staff';cur.internalOnly=true;cur._aclTierTouched=true
  view.data=cur;dirty=true;render(true);return preflight()
 }
 case 'pfAcceptCars':{
  const cur=getDraft()
  const picked=v.split('|').filter(Boolean)
  if(picked.length){cur.cars=picked;cur.m=picked[0];view.data=cur;dirty=true;render(true)}
  return preflight()
 }
 case 'publishMinorFast':return publishMinorFast()
 case 'runPvProbe':return runUnifiedProbe()
 case 'probeAddSimQ':{
  const cur=view.data||getDraft()
  cur.similarQs=[...new Set([...(cur.similarQs||[]),v])]
  cur.tags=cur.similarQs.join(' ')
  view.data=cur;dirty=true;cur.hasUserModified=true
  pvState.probeRes=`<div class="probe-hit"><b>✓ 已将「${esc(v)}」添加至相似问法</b><p style="margin:4px 0 0;font-size:12.5px">再次搜索该口语问法即可直接命中本知识。</p></div>`
  renderUnifiedPreviewModal();toast('已添加到相似问法');return
 }
 case 'aiAutofillAll':return aiAutofillAll()
 case 'createWithTpl':{const t=TEMPLATES[v]||TEMPLATES.manual;closeModal();return edit(null,{tpl:t.id,granularity:t.granularity,type:t.type,reviewCycle:t.reviewCycle,blocks:buildTemplateBlocks({tpl:t.id})})}
 case 'addSimilarQ':{
  const inp=$('#newSimQ'),val=(inp?.value||'').trim()
  if(!val)return toast('请输入一条相似问法')
  const cur=getDraft();cur.similarQs=[...(cur.similarQs||[]),val];cur.tags=cur.similarQs.join(' ');view.data=cur;dirty=true;cur.hasUserModified=true;break
 }
 case 'delSimilarQ':{
  const cur=getDraft();cur.similarQs=(cur.similarQs||[]).filter((_,i)=>i!=id);cur.tags=cur.similarQs.join(' ');view.data=cur;dirty=true;cur.hasUserModified=true;break
 }
 case 'autoSimilarQ':{
  const cur=getDraft(),st=aiPublicStats(cur)
  if(!st.ready&&!(cur.title||'').trim()){
   toast('请先在中间画布输入标题或正文内容，AI 才能基于正文推荐贴合的客户相似问')
   $('#paper .ProseMirror')?.focus()
   return
  }
  const gen=suggestSimilarQuestions(cur.title||st.pub[0]?.label||'',cur.cars)
  const merged=[...new Set([...(cur.similarQs||[]),...gen])]
  cur.similarQs=merged;cur.tags=merged.join(' ');cur.aiMarks=[...new Set([...(cur.aiMarks||[]),'simQs'])]
  view.data=cur;dirty=true;cur.hasUserModified=true;toast('已基于正文智能推荐 '+gen.length+' 条高频相似问');break
 }
 case 'confirmFresh':{const a=doc(id);if(a&&canEdit(a)){a.nextReviewAt=calcNextReview(today(),a.reviewCycle||90);securityEvent('复核确认仍有效 · 顺延至 '+a.nextReviewAt,a);if(typeof emitChangeEvent==='function')emitChangeEvent({action:'doc.confirmFresh',objectType:'doc',objectId:a.id,level:'info',summary:'复核确认有效，顺延至 '+a.nextReviewAt,payload:{title:a.title,nextReviewAt:a.nextReviewAt}});save();toast('已确认内容有效，下次复核日顺延至 '+a.nextReviewAt)};break}
 case 'new':return openTemplatePicker()
 case 'newQa':return edit(null,{tpl:'qa',granularity:'qa',type:'高频 QA',folder:'prod-su7'})
 case 'newQaForKp':{const kp=db.kps.find(k=>k.id==v);return openTemplatePicker({tpl:'qa',kps:[v],positions:kp?.positions||['零售顾问'],cars:kp?.cars||['全车系']})}
 case 'newStdForKp':{const kp=db.kps.find(k=>k.id==v);return openTemplatePicker({tpl:'sop',kps:[v],positions:kp?.positions||['零售顾问'],cars:kp?.cars||['全车系']})}
 case 'maskPii':return maskPiiInForm()
 case 'newFolderModal':return newFolderModal()
 case 'edit':return edit(id)
 case 'draft':return saveDraft()
 case 'preflight':return preflight()
 case 'submit':return saveDraft(true)
 case 'versions':return versions(id)
 case 'restore':{
  const [k,j]=v.split('-'),a=doc(k),old=a.past[j-1];if(!canEdit(a)||!canRead(old)||(!isHQ()&&!mixedEditorAllowed(old)))return toast('没有该版本的查看范围');return edit(k,{...old,past:a.past,v:nextVer(a),note:'基于 v'+old.v+' 恢复修订'})}
 case 'archive':return archive(id)
 case 'confirmArchive':{const a=doc(id);if(!a||!canEdit(a))return toast('文档不存在或无权归档');a.archived=true;a.released=null;securityEvent('归档并停用',a);notify('已归档 · '+a.title,null,'manage');closeModal();toast('已归档，已从检索中移除');break}
 case 'audit':return audit(id)
 case 'regenAiSummary':{
  const a=getDraft(),old=a.id?doc(a.id):null
  const txt=generateAiChangeSummary(old,a)
  const el=$('.modal [name=submitNote]')
  if(el)el.value=txt
  toast('已重新生成 AI 变更摘要');return
 }
 case 'switchReviewerIdentity':{
  const a=byId(id);if(!a)return
  const nextP=db.person===11?10:11
  db.person=nextP
  save()
  toast('已切换为审核人：'+people[nextP][0]+'（可继续审核流转）')
  return audit(id)
 }
 case 'advanceApprovalStep':{
  const a=byId(id);if(!a)return
  if(!canReviewDir(a.folder)){toast('当前角色不在该目录审核规则范围内，无法流转审批');return false}
  if(typeof isSelfReviewer==='function'&&isSelfReviewer(a))return toast('禁止自审：自己提交的知识不能由本人审批，请先切换为其他审核人身份')
  const flow=approvalFlowFor(a)
  if((a.approvalStep||1)<flow.steps.length-1){
   a.approvalStep=(a.approvalStep||1)+1
   save()
   toast('已通过当前节点，转入「'+flow.steps[a.approvalStep].label+'」')
   return audit(id)
  }
  return
 }
 case 'editDirRule':return selectCfgDir(v)
 case 'editDirRuleFromModal':closeModal();return selectCfgDir(v)
 case 'cfgTab':view.dirTab=v;break
 case 'tagSub':view.tagSub=v;break
 case 'toggleCfgTree':treeCollapsed['cfg_'+v]=!treeCollapsed['cfg_'+v];break
 case 'newPrimaryFolderModal':return newPrimaryFolderModal()
 case 'newFolderInParent':return newFolderModal(v)
 case 'moveFolderUp':return reorderChildFolder(v,-1)
 case 'moveFolderDown':return reorderChildFolder(v,1)
 case 'enableDirCustomRule':return enableDirCustomRule(v)
 case 'resetDirInherit':return resetDirInherit(v)
 case 'toggleDirCoOwner':{
  const [did,person]=v.split('|'),rules=ensureDirRules(),cur=dirRuleOf(did)
  const list=(cur.coOwners||[]).includes(person)?cur.coOwners.filter(x=>x!==person):[...(cur.coOwners||[]),person]
  rules[did]={...(rules[did]||{}),...(cur.isChild?{customRule:true}:{}),dept:cur.dept,owner:cur.owner,coOwners:list,approvalFlow:cur.approvalFlow,editScope:cur.editScope,reviewRoles:cur.reviewRoles,viewScopeObj:cur.viewScopeObj}
  save();toast('已更新目录协管员');break
 }
 case 'setDirFlow':{
  const [did,fl]=v.split('|'),rules=ensureDirRules(),cur=dirRuleOf(did)
  rules[did]={...(rules[did]||{}),...(cur.isChild?{customRule:true}:{}),dept:cur.dept,owner:cur.owner,coOwners:cur.coOwners,approvalFlow:fl,editScope:cur.editScope,reviewRoles:cur.reviewRoles,viewScopeObj:cur.viewScopeObj}
  save();toast('已切换目录审批流');break
 }
 case 'toggleDirReviewRole':{
  const [did,role]=v.split('|'),rules=ensureDirRules(),cur=dirRuleOf(did)
  const list=cur.reviewRoles.includes(role)?cur.reviewRoles.filter(x=>x!==role):[...cur.reviewRoles,role]
  if(!list.length)return toast('至少保留 1 个审批角色')
  rules[did]={...(rules[did]||{}),...(cur.isChild?{customRule:true}:{}),dept:cur.dept,owner:cur.owner,coOwners:cur.coOwners,approvalFlow:cur.approvalFlow,editScope:cur.editScope,reviewRoles:list,viewScopeObj:cur.viewScopeObj}
  save();toast('已更新审批角色');break
 }
 case 'setDirViewScope':{
  const [did,sc]=v.split('|'),rules=ensureDirRules(),cur=dirRuleOf(did)
  const nextObj=sc==='all'
   ?{mode:'all',channels:[],types:[],positions:[]}
   :(cur.viewScope==='all'?{mode:'custom',channels:['销售'],types:[],positions:[]}:cur.viewScopeObj)
  rules[did]={...(rules[did]||{}),...(cur.isChild?{customRule:true}:{}),dept:cur.dept,owner:cur.owner,coOwners:cur.coOwners,approvalFlow:cur.approvalFlow,editScope:cur.editScope,reviewRoles:cur.reviewRoles,viewScopeObj:nextObj}
  save();break
 }
 case 'toggleDirDefScene':{
  const [did,sc]=v.split('|'),cur=dirRuleOf(did)
  const list=cur.defaultScenes.includes(sc)?cur.defaultScenes.filter(x=>x!==sc):[...cur.defaultScenes,sc]
  if(!list.length)return toast('至少保留 1 个默认应用场景')
  patchDirAuthRule(did,{defaultScenes:list});toast('已更新默认应用场景');break
 }
 case 'toggleDirAuthFlag':{
  const [did,flag]=v.split('|'),cur=dirRuleOf(did)
  patchDirAuthRule(did,{[flag]:!cur[flag]});toast('已更新目录创作规则');break
 }
 case 'rmDirScopeChip':{
  const parts=v.split('|')
  return removeDirScopeChip(parts[0],parts[1],parts[2],parts.slice(3).join('|'))
 }
 case 'openPosPicker':{
  const [did,target]=v.split('|')
  return openPosScopePicker(did,target)
 }
 case 'ppChannel':if(posPickerState){posPickerState.channel=v;posPickerState.typeKey='';return renderPosScopePickerModal()}return
 case 'ppType':if(posPickerState){posPickerState.typeKey=v;return renderPosScopePickerModal()}return
 case 'ppClearQ':if(posPickerState){posPickerState.q='';return renderPosScopePickerModal()}return
 case 'ppSelectAll':if(posPickerState){
  if(posPickerState.selected.size>=ORG_TOTAL_POS)posPickerState.selected.clear()
  else ORG_POSITIONS.forEach(p=>posPickerState.selected.add(p.name))
  return renderPosScopePickerModal()
 }return
 case 'ppToggleCh':if(posPickerState){
  const chObj=ORG_CHANNELS.find(c=>c.channel===v);if(!chObj)return
  const allNames=chObj.types.flatMap(t=>t.items)
  const allOn=allNames.every(n=>posPickerState.selected.has(n))
  allNames.forEach(n=>allOn?posPickerState.selected.delete(n):posPickerState.selected.add(n))
  return renderPosScopePickerModal()
 }return
 case 'ppToggleType':if(posPickerState){
  const [ch,tp]=v.split('::')
  const tObj=ORG_CHANNELS.find(c=>c.channel===ch)?.types.find(t=>t.type===tp);if(!tObj)return
  const allOn=tObj.items.every(n=>posPickerState.selected.has(n))
  tObj.items.forEach(n=>allOn?posPickerState.selected.delete(n):posPickerState.selected.add(n))
  return renderPosScopePickerModal()
 }return
 case 'ppToggleVisible':if(posPickerState){
  const st=posPickerState,q=norm(st.q||'')
  const pool=ORG_POSITIONS.filter(p=>(st.channel==='全部'||p.channel===st.channel)&&(!st.typeKey||p.typeKey===st.typeKey)&&(!q||norm(p.name+p.type+p.channel).includes(q)))
  const allOn=pool.length>0&&pool.every(p=>st.selected.has(p.name))
  pool.forEach(p=>allOn?st.selected.delete(p.name):st.selected.add(p.name))
  return renderPosScopePickerModal()
 }return
 case 'ppTogglePos':if(posPickerState){
  if(posPickerState.selected.has(v))posPickerState.selected.delete(v)
  else posPickerState.selected.add(v)
  return renderPosScopePickerModal()
 }return
 case 'ppRemoveChip':if(posPickerState){
  const idx=v.indexOf('|'),kind=v.slice(0,idx),key=v.slice(idx+1)
  if(kind==='all')posPickerState.selected.clear()
  else if(kind==='channel')ORG_CHANNELS.find(c=>c.channel===key)?.types.forEach(t=>t.items.forEach(n=>posPickerState.selected.delete(n)))
  else if(kind==='type'){const [ch,tp]=key.split('::');ORG_CHANNELS.find(c=>c.channel===ch)?.types.find(t=>t.type===tp)?.items.forEach(n=>posPickerState.selected.delete(n))}
  else posPickerState.selected.delete(key)
  return renderPosScopePickerModal()
 }return
 case 'ppClearAll':if(posPickerState){posPickerState.selected.clear();return renderPosScopePickerModal()}return
 case 'ppConfirm':return confirmPosScopePicker()
 case 'orgPosCh':view.orgPosCh=v;view.orgPosType='全部';view.orgPosPg=1;break
 case 'viewOrgPosDirs':return viewOrgPosDirsModal(v)
 case 'newTagRoot':return newTagNodeModal('')
 case 'newTagChild':return newTagNodeModal(v)
 case 'selectTagNode':view.cfgTagId=v;break
 case 'toggleTagTree':treeCollapsed['tag_'+v]=!treeCollapsed['tag_'+v];break
 case 'delTagNode':return deleteTagNode(v)
 case 'exportKbOpsCsv':return exportKbOpsCsv()
 case 'verifyTaskOk':{const [sid,pid]=v.split(':');return verifyTaskSignoff(sid,+pid,true)}
 case 'verifyTaskNo':{const [sid,pid]=v.split(':');return verifyTaskSignoff(sid,+pid,false)}
 case 'remindSignoff':return remindSignoff(v)
 case 'reject':return decide(id,false)
 case 'publish':return decide(id,true)
 case 'tab':view.tab=v;if(view.p==='manage'||view.p==='review')view.mgPg=1;break
 case 'gap':return feedback('',v,'搜问盲区')
 case 'fb':return feedback(v,view.q||conversation.slice().reverse().find(x=>view.p=='ai'&&x.id==id)?.q||'')
 case 'accept':t.state='处理中';if(typeof syncTicketTaskStatus==='function')syncTicketTaskStatus(id,'in_progress');save();view.tab='处理中';toast('已受理，可补知识或转课题池');break
 case 'resolve':return openModal('回复并解决 #'+id,`<p>${esc(t.msg)}</p>${field('处理结果 *',area('result','','填写核实结论和跟进说明'))}${btn('resolved','确认解决','check','primary',id)}`)
 case 'resolved':{
  let response=$('.modal textarea').value.trim();if(!response)return toast('请填写处理结果')
  t.state='已解决';t.response=response
  if(typeof syncTicketTaskStatus==='function')syncTicketTaskStatus(id,'done',response)
  view.tab='已解决';notify('工单 #'+id+' 已解决',null,'ticket');closeModal();toast('已记录处理结果');break}
 case 'convert':if(!doc(t.doc))return convert(t,false)
  return openModal('转为知识',`<p>原反馈已关联《${esc(doc(t.doc).title)}》。可修订原文或针对新场景快速新建微知识 QA。</p><div class="row spacing">${btn('convertOld','修订原文','pencil-line','outline',id)}${btn('convertNew','新建微知识 QA','plus','primary',id)}</div>`)
 case 'convertOld':return convert(t,true)
 case 'convertNew':return convert(t,false)

 /* 定向必签 + 课题池 + 待维护 */
 case 'openSignRead':return openSignRead(v)
 case 'confirmSign':return confirmSign(v)
 case 'openSignQuiz':{
  const [signId,kpId]=String(v||'').split('|')
  const s=db.signoffs.find(x=>x.id===signId)
  closeModal()
  return openDiagModal(kpId||'',{miniCount:3,kbId:s?.kbId||0,stayOnPage:true,source:'signoff_quiz',signId})
 }
 case 'openDocQuiz':{
  const a=doc(v)
  if(!valid(a))return toast('该知识暂不可测')
  const kp=(a.kps&&a.kps[0])||''
  return openDiagModal(kp,{miniCount:2,kbId:a.id,stayOnPage:true,source:'doc_quiz',title:'随堂快测 · '+a.title.slice(0,18)})
 }
 case 'openSignCreate':return openSignCreateModal(v)
 case 'signCreateBack':return nav('signoff',{signView:''},true)
 case 'drillEditorBack':{
  const ret=view.drillEditor?.returnTo
  return nav(ret?.p||'kp',{kpTab:ret?.kpTab||'drill',kpView:ret?.kpView||'',kpId:ret?.kpId||view.kpId,drillEditor:null},true)
 }
 case 'signToProject':{const s=db.signoffs.find(x=>x.id==v);return newProjModal({name:'【未签速通训】'+s.title,positions:s.positions,kps:doc(s.kbId)?.kps||['KP-P01'],goalName:'必签与核心口径达标率'})}
 case 'hubSub':view.sub=v;break
 case 'newTopicModal':return newTopicModal()
 case 'ticketToTopic':return ticketToTopic(id)
 case 'topicAdopt':{const tp=db.topicsPool.find(x=>x.id==v);if(!tp)return;if(!tp.kp)return assignTopicKpModal(tp.id);return newProjModal({topicId:tp.id,name:tp.title,kps:tp.kp?[tp.kp]:[],positions:tp.positions,goalName:tp.metric})}
 case 'topicToQa':{const tp=db.topicsPool.find(x=>x.id==v);if(!tp)return;if(!tp.kp)return assignTopicKpModal(tp.id);return edit(null,{tpl:'qa',granularity:'qa',type:'高频 QA',title:tp.title,kps:tp.kp?[tp.kp]:[],positions:tp.positions,topicId:tp.id,note:'源自课题 '+tp.id})}
 case 'topicIgnore':{const tp=db.topicsPool.find(x=>x.id==v);if(tp){tp.flow='已忽略';save();toast('已暂缓该课题')};break}
 case 'clearReviewFlag':{const a=doc(id);if(!valid(a)||!(canEdit(a)||(typeof canHandleReviewAsset==='function'&&canHandleReviewAsset(a,null)))||reviewAssets(a).pending)return toast('请先完成关联资产复核');if(typeof canHandleReviewAsset==='function'&&!canHandleReviewAsset(a,null))return toast('该换版复核已分派给其他责任人');if(a){a.trainReviewPending=false;if(typeof syncDocReviewTaskDone==='function')syncDocReviewTaskDone(a.id,'','','确认关联课程与 KP 口径一致');save();toast('已确认关联课程与 KP 口径一致 ✓')};break}
 case 'assignReviewModal':return openAssignReviewModal(id)
 case 'assignTicketModal':return openAssignTicketModal(id)
 case 'dirImpactModal':return openDirImpactModal(v)

 /* KP 知识点 + 学习项目审批分班 + 补训核销 + 演练/题库/上架/配置 */
 case 'openKp':closeModal();if(!maySeePage('kp')||view.p==='learn')return openLearningPoint(v);if(view.p==='kp'){view.kpView='kb';view.kpId=v;view.kpPg=1;view.kpQ='';break}return nav('kp',{kpView:'kb',kpId:v})
 case 'goCoachKp':closeModal();return nav('coach',{drKp:v||'全部'})
 case 'openVerifyRemModal':return openVerifyRemModal(v)
 case 'kpView':if(v==='publish'&&!maySeePage('publish'))return toast('当前角色无权查看上架发布队列');view.kpView=v;view.pubPg=1;break
 case 'bindKpDocsModal':return bindKpDocsModal(v)
 case 'bindKpCoursesModal':return bindKpCoursesModal(v)
 case 'bindKpQsModal':return bindKpQsModal(v)
 case 'bindKpDrillsModal':return bindKpDrillsModal(v)
 case 'manageDocKp':return manageDocKpModal(id)
 case 'lkPage':if(linkerState){linkerState.pg=+v;renderLinkerModal()};return
 case 'lkSave':return saveLinker()
 case 'unbindKpDoc':{const [kid,did]=v.split(':'),a=doc(did);if(a){a.kps=(a.kps||[]).filter(x=>x!=kid);save();toast('已解除该知识与 '+kid+' 的关联')};break}
 case 'unbindKpQ':{const [kid,qid]=v.split(':'),q=db.diagQuestions.find(x=>x.id==qid);if(q){q.kps=(q.kps||(q.kp?[q.kp]:[])).filter(x=>x!=kid);if(q.kp==kid)q.kp=q.kps[0]||'';save();toast('已解除考题关联')};break}
 case 'unbindKpDrill':{const [kid,did]=v.split(':'),d=drillById(did);if(d){d.kps=(d.kps||[]).filter(x=>x!=kid);save();toast('已解除情景演练关联')};break}
 case 'editDiagQ':{const [kid,qid]=v.split(':');return newDiagQModal(kid,qid)}
 case 'newDrillModal':return newDrillModal(v)
 case 'editDrillModal':{const [kid,did]=v.split(':');return newDrillModal(kid,did)}
 case 'togglePubClass':return toggleAsset(classOf(id),false)
 case 'toggleFeatClass':return toggleAsset(classOf(id),true)
 case 'togglePubDrill':return toggleAsset(drillById(v),false)
 case 'toggleFeatDrill':return toggleAsset(drillById(v),true)
 case 'thMain':view.thMain=v;view.thPg=1;view.tpPg=1;break
 case 'thSub':view.thSub=v;view.thPg=1;break
 case 'thGrp':view.thGrp=v;view.thPg=1;break
 case 'goProjSub':return applyProjSubView(v||'approve',true)
 case 'tpFlow':view.tpFlow=v;view.tpPg=1;break
 case 'viewTopic':return viewTopicModal(v)
 case 'pubTab':view.pubTab=v;view.pubPg=1;break
 case 'cfgSub':view.cfgSub=v;break
 case 'kbCfgSub':
  if(v==='vehTpl'||v==='dicts')return nav('vehTplMgr',{vehTplMgrTab:v==='dicts'?'dicts':'fields'})
  view.kbCfgSub=v;break
 case 'vehTplMgrTab':view.vehTplMgrTab=v==='dicts'?'dicts':'fields';break
 case 'removeDocTagPath':{
  if(!view.data)break
  const rmPath=String(v||'')
  view.data.tagPaths=(view.data.tagPaths||[]).filter(p=>p!==rmPath)
  dirty=true;view.data.hasUserModified=true
  render(true)
  return
 }
 case 'trainCfgSub':view.trainCfgSub=v;break
 case 'delCustomFolder':return openDelFolderModal(v)
 case 'addCourseQ':{
  const wrap=$('#courseQsWrap')
  if(!wrap)return
  const next=+(wrap.dataset.nextIdx||wrap.children.length)
  wrap.dataset.nextIdx=next+1
  wrap.insertAdjacentHTML('beforeend',courseQBlockHtml(next,['',['','',''],0,''],true))
  wrap.querySelectorAll('.course-q-item').forEach((el,idx)=>{const num=el.querySelector('.cq-num');if(num)num.textContent=idx+1})
  return
 }
 case 'delCourseQ':{
  const wrap=$('#courseQsWrap'),item=wrap?.querySelector(`.course-q-item[data-cq-idx="${v}"]`)
  if(!wrap||!item||wrap.querySelectorAll('.course-q-item').length<=1)return toast('至少保留 1 道情境题')
  item.remove()
  wrap.querySelectorAll('.course-q-item').forEach((el,idx)=>{const num=el.querySelector('.cq-num');if(num)num.textContent=idx+1})
  return
 }
 case 'toggleIndicator':{const ind=(db.indicators||[]).find(x=>x.id==v);if(ind){ind.on=!ind.on;save();toast(ind.on?'已启用指标':'已停用指标')};break}
 case 'newIndicatorModal':return newIndicatorModal()
 case 'newTypeModal':return newTypeModal()
 case 'goCfgDims':return nav('trainConfig',{trainCfgSub:'rules'})
 case 'pfJump':{const el=$('#pf_'+v);if(el){if(el.tagName==='DETAILS')el.open=true;const det=el.closest?.('details');if(det)det.open=true;el.scrollIntoView({behavior:'smooth',block:'start'})}return}
 case 'pfType':if(pfDraft)pfDraft._dirty=true;applyPfType(v);break
 case 'pfSub':if(pfDraft)pfDraft._dirty=true;applyPfType(pfDraft.type,v);break
 case 'pfRefreshRefTopics':if(pfDraft){pfDraft._dirty=true;render(true)};break
 case 'pfPlus':if(pfDraft){const step=pfDraft.goalDir=='低'?-Number(v):Number(v);pfDraft.goalTarget=Math.max(0,Math.min(100,+(Number(pfDraft.goalBase||70)+step).toFixed(1)));pfDraft._dirty=true};break
 case 'pfTile':{const [mi,ni]=v.split(':').map(Number);const n=pfDraft.modules[mi].nodes[ni];const enabling=n.rel=='无';if(enabling){const sp=NODE_KINDS.find(x=>x.k==n.k);n.rel=n.k=='signup'?'线下班次培训':(sp?.subs?.[1]||'有');pfDraft.modDirty=true;pfDraft._dirty=true}pfDraft.openTile=(pfDraft.openTile&&pfDraft.openTile[0]==mi&&pfDraft.openTile[1]==ni)?null:[mi,ni];break}
 case 'pfNodeRel':{const [mi,ni,...r]=v.split(':'),rel=r.join(':');pfDraft.modules[+mi].nodes[+ni].rel=rel;pfDraft.modDirty=true;pfDraft._dirty=true;break}
 case 'pfResetMod':if(pfDraft){pfDraft.modDirty=true;pfDraft._dirty=true;pfDraft.modules=defaultModulesForType(pfDraft.type,pfDraft.sub,pfDraft.kps);pfDraft.openTile=null;toast('已恢复该类型推荐模块')};break
 case 'pfAddMod':if(pfDraft){pfDraft.modules.push({...defaultModulesForType(pfDraft.type,pfDraft.sub,pfDraft.kps)[0],name:'学习模块 '+(pfDraft.modules.length+1)});pfDraft.modDirty=true;pfDraft._dirty=true};break
 case 'pfDelMod':if(pfDraft&&pfDraft.modules.length>1){pfDraft.modules.splice(+v,1);pfDraft.openTile=null;pfDraft.modDirty=true;pfDraft._dirty=true};break
 case 'pfTplToggle':view.pfTplOpen=!view.pfTplOpen;view.pfTplQ='';if(view.pfTplOpen)setTimeout(pfPositionTplPop,0);break
 case 'pfTplSearchClear':view.pfTplQ='';if(pfDraft){render(true);const i=document.querySelector('[data-pf-tpl-q]');if(i){i.focus();try{i.setSelectionRange(i.value.length,i.value.length)}catch{}}}return
 case 'pfTplClear':if(pfDraft){pfDraft.templateId='';pfDraft._dirty=true;view.pfTplOpen=false};break
 case 'pfManageTemplates':if(pfDraft)pfDraft._dirty=false;return nav('trainConfig',{trainCfgSub:'projTpl'})
 case 'pfCollapseOffline':{
  const keep=[+String(v).split(':')[0],+String(v).split(':')[1]]
  pfDraft.modules.forEach((m,mi)=>m.nodes.forEach((n,ni)=>{(n.k==='signup'&&n.rel==='线下班次培训')&&(mi!==keep[0]||ni!==keep[1])&&(n.rel='无')}))
  pfDraft.modDirty=true;pfDraft._dirty=true
  toast('已关闭其他模块的线下报名，仅保留首套名额与审批配置')
  break
 }
 case 'pfLearnPick':{
  const [mi,ni,did]=v.split(':').map(Number),n=pfDraft?.modules[mi]?.nodes[ni]
  if(n){n.docIds=n.docIds||[];n.docIds=n.docIds.includes(did)?n.docIds.filter(x=>x!==did):[...n.docIds,did];pfDraft.modDirty=true;pfDraft._dirty=true}
  break
 }
 case 'pfNewStudyDoc':{
  const [mi,ni]=String(v||'').split(':').map(x=>parseInt(x,10))
  pfStudyDocReturnCtx={projName:pfDraft?.name||'未命名学习项目',mi:Number.isInteger(mi)?mi:-1,ni:Number.isInteger(ni)?ni:-1}
  if(typeof pfDraft!=='undefined'&&pfDraft)pfDraft._dirty=false
  dirty=false
  return openTemplatePicker({tpl:'script',scenes:['study','retail_topic'],authority:'experience',kps:[...(pfDraft?.kps||['KP-S01'])]})
 }
 case 'pfPaperMode':{
  const [mi,ni,mKey]=v.split(':'),n=pfDraft?.modules[+mi]?.nodes[+ni]
  if(n)n.paperMode=mKey
  break
 }
 case 'pfPaperPick':{
  const [mi,ni,qid]=v.split(':'),n=pfDraft?.modules[+mi]?.nodes[+ni]
  if(n){n.paperQIds=n.paperQIds||[];n.paperQIds=n.paperQIds.includes(qid)?n.paperQIds.filter(x=>x!==qid):[...n.paperQIds,qid];pfDraft.modDirty=true;pfDraft._dirty=true}
  break
 }
 case 'pfDrillPick':{
  const [mi,ni,did]=v.split(':'),n=pfDraft?.modules?.[+mi]?.nodes?.[+ni]
  if(n){n.drillIds=n.drillIds||[];n.drillIds=n.drillIds.includes(did)?n.drillIds.filter(x=>x!==did):[...n.drillIds,did];pfDraft.modDirty=true;pfDraft._dirty=true;render(true)}
  break
 }
 case 'confirmPaperPendingQs':{
  if(!isOwner())return toast('无权限')
  const [mi,ni]=String(v||'').split(':').map(Number),n=pfDraft?.modules?.[mi]?.nodes?.[ni]
  if(!n)return toast('未找到当前试卷配置节点')
  const idSet=new Set(n.paperQIds||[])
  let cnt=0
  ;(db.diagQuestions||[]).forEach(q=>{
   if(q.reviewStatus==='pending'&&idSet.has(q.id)){q.reviewStatus='confirmed';q.confirmedAt=today();q.confirmedBy=roles[whoAmI()][0];cnt++}
  })
  if(cnt){save();pfDraft.modDirty=true;pfDraft._dirty=true}
  toast(cnt?`已确认本卷 ${cnt} 道待审题入库，在线考核即可抽取`:'本卷当前没有待确认考题')
  break
 }
 case 'pfPaperSampleImport':{
  const [mi,ni]=v.split(':').map(Number),n=pfDraft?.modules[mi]?.nodes[ni]
  if(n){n.importText='客户说“听说要改款先观望”时第一步应如何回应？ | 共情接住并核算在手权益与交车周期 | 直接反驳绝对不改款 | 让客户等明年再来看 | A | 出自销冠分享破局三步法\n对“一线实战经验”类话术，对外沟通时应注意什么？ | 仅作内部打法参考，官方政策以总部口径为准 | 当成正式促销政策直接书面承诺 | 可直接导出对外客户卡片 | A | 经验分享不可替代官方强制政策';toast('已填入 2 道示例题，点击「解析导入并入卷」即可存入题库')}
  break
 }
 case 'pfPaperDoImport':{
  const [mi,ni]=v.split(':').map(Number),n=pfDraft?.modules[mi]?.nodes[ni]
  if(!n)break
  const raw=(n.importText||'').trim()
  if(!raw)return toast('请先输入或填入要导入的题目')
  const learnDocs=pfBoundLearnDocs(pfDraft),kbId=+(n.importKb||learnDocs[0]?.id||live()[0]?.id||101),srcDoc=doc(kbId)||live()[0]
  const kp=pfDraft.kps?.[0]||srcDoc?.kps?.[0]||'KP-P01'
  const parsed=typeof parseFlexibleQuestionsText==='function'?parseFlexibleQuestionsText(raw,[srcDoc,...learnDocs].filter(Boolean),kp):[]
  const validRows=parsed.filter(it=>!it.hasError&&!it.isDup)
  if(!validRows.length){
   const errMsg=parsed.find(it=>it.hasError)?.errors?.join('；')||'请检查题目格式或存在重复题'
   return toast('未能导入有效题目：'+errMsg)
  }
  const qRule=typeof questionGenRuleOf==='function'?questionGenRuleOf():{requireConfirm:true}
  const revStatus=qRule.requireConfirm!==false?'pending':'confirmed'
  const newIds=commitPaperQuestionsToBank(n,validRows.map(it=>({...it,kp:it.kp||kp,kb:it.kb||srcDoc.id,v:doc(it.kb||srcDoc.id)?.v||srcDoc.v,genSource:'import',reviewStatus:revStatus})),false)
  pfDraft._dirty=true
  n.importText='';n.paperMode='select'
  const skipCnt=parsed.length-validRows.length
  toast(`已智能导入 ${newIds.length} 道题至 ${kp} 题库${revStatus==='pending'?'（待确认）':''}${skipCnt?`，跳过异常/重复 ${skipCnt} 道`:''}`)
  break
 }
 case 'pfPaperDoGen':{
  const [mi,ni]=v.split(':').map(Number),n=pfDraft?.modules[mi]?.nodes[ni]
  if(!n)break
  const lDocs=pfBoundLearnDocs(pfDraft)
  const srcDocs=lDocs.length?lDocs:db.docs.filter(a=>effective(a)&&canRead(a)&&(a.kps||[]).some(k=>(pfDraft.kps||[]).includes(k))).slice(0,2)
  if(!srcDocs.length)return toast('请先在上方「学习」节点或 KP 中关联至少 1 篇知识')
  n.genDrafts=generateQuestionsFromDocs(srcDocs,pfDraft.kps||[])
  toast(`已根据 ${srcDocs.length} 篇学习内容生成 ${n.genDrafts.length} 道题目草稿`)
  break
 }
 case 'pfPaperCommitGen':{
  const [mi,ni]=v.split(':').map(Number),n=pfDraft?.modules[mi]?.nodes[ni]
  if(!n||!(n.genDrafts||[]).length)return toast('请先生成题目草稿')
  const qRule=typeof questionGenRuleOf==='function'?questionGenRuleOf():{requireConfirm:true}
  const newIds=commitPaperQuestionsToBank(n,n.genDrafts,false)
  pfDraft._dirty=true
  n.genDrafts=[];n.paperMode='select'
  toast(qRule.requireConfirm!==false?`已将生成的 ${newIds.length} 道题提交至「待确认」队列并入卷，请人工确认后开考`:`已将生成的 ${newIds.length} 道题确认入库并入卷，开考即可抽取`)
  break
 }
 case 'cancelProjectForm':{
  if(pfDraft&&pfDraft._dirty&&!confirm('当前项目配置尚未保存，确认放弃修改并返回列表？'))return
  pfDraft=null;dirty=false
  stack=stack.filter(s=>s.p!=='projectForm')
  return nav('projects',{sub:'list'},true)
 }
 case 'revokeGrad':return revokeProjectGrad(v)
 case 'submitProjectForm':return submitProjectForm()
 case 'statSub':if(v==='kbops')return nav('kbOps');view.statSub=v;break
 case 'statCorpusQuad':view.statCorpusQuad=v||'all';view.stPplPg=1;break
 case 'toggleStatCorpusDetail':view.statCorpusDetailIdx=view.statCorpusDetailIdx===String(v)?'':String(v||'');break
 case 'toggleCorpusEv':view.corpusEvKey=view.corpusEvKey===String(v)?'':String(v||'');break
 case 'toggleCorpusDispute':view.corpusDisputeKey=view.corpusDisputeKey===String(v)?'':String(v||'');break
 case 'toggleCorpusIngest':view.corpusIngestOpen=!view.corpusIngestOpen;break
 case 'openCorpusIngestModal':return openCorpusIngestModal(v)
 case 'confirmIssueVerified':return confirmIssueVerified(v)
 case 'fillSampleCorpusJson':return fillSampleCorpusJson()
 case 'statPplRank':view.statPplRank=v||'mastery';view.statSort=null;view.stPplPg=1;break
 case 'personRadarBase':{
  const [pIdx='',mode='national']=String(v||'').split('|')
  view.personRadarBase=mode==='store'?'store':'national'
  if(view.p==='stats'&&view.statSub==='person'&&!document.querySelector('.modal'))break
  if(pIdx&&typeof openPersonModal==='function')return openPersonModal(+pIdx)
  break
 }
 case 'openPersonPage':{
  const targetIdx=+v
  if(!people[targetIdx])return toast('人员不存在')
  if(typeof canViewPersonProfile==='function'&&!canViewPersonProfile(targetIdx))return toast('当前角色无权查看该人员能力档案')
  closeModal()
  if(['sales','testdrive','dcc','delivery','service','parts'].includes(whoAmI())&&targetIdx===+db.person){
   return nav('learn',{learnSub:'ability',statPersonIdx:targetIdx})
  }
  if(view.p==='stats'&&view.statSub&&view.statSub!=='person')view.statReturnSub=view.statSub
  else if(!view.statReturnSub)view.statReturnSub='people'
  if(+view.statPersonIdx!==targetIdx){view.personPkIdx='';view.evalIssueUi=null}
  view.statPersonIdx=targetIdx
  if(view.p!=='stats')return nav('stats',{statSub:'person',statPersonIdx:targetIdx})
  view.statSub='person'
  break
 }
 case 'openSelfAbility':{
  return nav('learn',{learnSub:'ability',statPersonIdx:+db.person})
 }
 case 'backFromSelfAbility':{
  return nav('learn',{learnTab:'profile'})
 }
 case 'backFromPersonPage':{
  if(view.p==='learn'&&view.learnSub==='ability')return nav('learn',{learnTab:'profile'})
  view.statSub=view.statReturnSub||'people'
  break
 }
 case 'personListSort':{
  view.personListSort=v==='mastery'?'mastery':'practice'
  break
 }
 case 'resolveCorpusDispute':return resolveCorpusDispute(v)
 case 'corpusDispatchDrill':{const [pi,kp]=String(v||'').split('|');return corpusDispatchDrill(+pi,kp)}
 case 'corpusDispatchRemedial':{const [pi,kp]=String(v||'').split('|');return corpusDispatchRemedial(+pi,kp)}
 case 'corpusEscalateHq':{const [pi,kp]=String(v||'').split('|');return corpusEscalateHq(+pi,kp)}
 case 'corpusPromoteShowcase':{const [pi,kp]=String(v||'').split('|');return corpusPromoteShowcase(+pi,kp)}
 case 'roiTab':view.roiTab=v;break
 case 'roiQuad':view.roiQuad=v;break
 case 'roiNewSlot':view.roiEditId='__NEW__';break
 case 'roiEditSlot':view.roiEditId=v;break
 case 'roiCancelEdit':view.roiEditId=null;break
 case 'roiDelSlot':return promptDeleteRoiSlot(v)
 case 'roiDelSlotConfirm':return confirmDeleteRoiSlot(v)
 case 'lecDelete':return promptDeleteLecturer(v)
 case 'lecDelConfirm':return confirmDeleteLecturer(v)
 case 'resDelete':return promptDeleteResource(v)
 case 'resDelConfirm':return confirmDeleteResource(v)
 case 'planDelSchedule':return promptDeleteSchedule(v)
 case 'planDelScheduleConfirm':return confirmDeleteSchedule(v)
 case 'exportRoiCsv':return exportRoiCsv()
 case 'resTab':view.resTab=v;if(view.p!=='projects')return nav('projects',{sub:'resources',resTab:v});break
 case 'planQuarter':view.planQuarter=v;break
 case 'planToggleConflict':view.planConflictOnly=!view.planConflictOnly;break
 case 'planEditBudget':view.planBudgetEditing=true;break
 case 'planCancelBudget':view.planBudgetEditing=false;break
 case 'planNewSchedule':view.planEditId='__NEW__';break
 case 'planEditSchedule':view.planEditId=v;break
 case 'planCancelEdit':view.planEditId=null;break
 case 'planCancelSchedule':return cancelSchedule(v)
 case 'exportScheduleCsv':return exportScheduleCsv()
 case 'lecNew':view.lecEditId='__NEW__';break
 case 'lecEdit':view.lecEditId=v;break
 case 'lecCancelEdit':view.lecEditId=null;break
 case 'lecToggleStatus':return toggleLecturerStatus(v)
 case 'lecViewSchedule':{
  view.resTab='plan';view.planQuarter='ALL';view.planConflictOnly=false;view.planStatus='全部'
  const l=(db.lecturers||[]).find(x=>x.id===v)
  if(l){
   view.planQ=l.name;view.planFilterLabel='讲师：'+l.name
   if(!isRegional())view.planRegion='全部'
   toast('已按讲师「'+l.name+'」筛选排期')
  }else toast('已跳转至排期计划')
  break
 }
 case 'resKind':view.resKind=v;break
 case 'resNew':view.resEditId='__NEW__';break
 case 'resEdit':view.resEditId=v;break
 case 'resCancelEdit':view.resEditId=null;break
 case 'resCycleStatus':return cycleResourceStatus(v)
 case 'resViewSchedule':{
  view.resTab='plan';view.planQuarter='ALL';view.planConflictOnly=false;view.planStatus='全部'
  const r=(db.resources||[]).find(x=>x.id===v)
  if(r){
   view.planQ=r.name;view.planFilterLabel='资源：'+r.name
   if(!isRegional())view.planRegion='全部'
   toast('已按资源「'+r.name+'」筛选排期')
  }else toast('已跳转至排期计划')
  break
 }
 case 'statKpFilter':view.statKpFilter=v;view.stKpPg=1;break
 case 'assignTopicKpModal':return assignTopicKpModal(v)
 case 'statSort':{
  const [stab,skey]=String(v||'').split(':')
  const cur=view.statSort&&view.statSort.tab===stab?view.statSort:null
  // 首次点击任意列头默认升序（↑），再次点击同列切为降序（↓）
  const dir=cur&&cur.key===skey?-cur.dir:1
  view.statSort={tab:stab,key:skey,dir};break
 }
 case 'statDrillProvince':view.statSub='store';view.statProvince=v;view.statStore='';view.statSort=null;break
 case 'statDrillStore':{
  const st=(typeof statsViewModel==='function'?statsViewModel().allStores:[]).find(x=>x.store===v)
  view.statSub='people';view.statProvince=st?st.province:'';view.statStore=v;view.statPos='全部岗位';view.statPplCare=false;view.statPplQ='';view.statSort=null;break
 }
 case 'statCrumb':
  if(v==='root'){view.statProvince='';view.statStore=''}else if(v==='province'){view.statStore=''}
  view.statSort=null;break
 case 'statStoreCoach':{
  const cs=(db.storeCases||[]).filter(c=>c.store===v)
  const active=cs.find(c=>c.stage!=='已结项')||cs[0]
  view.caseViewStage='';view.caseStaffPos='全部岗位';view.caseStaffWeakOnly=false
  if(view.p!=='storeCoach')return nav('storeCoach',active?{scMain:'coach',caseId:active.id}:{scMain:'coach',caseQ:v})
  view.scMain='coach';view.caseId=active?active.id:'';if(!active)view.caseQ=v;break
 }
 case 'exportStatsCsv':return exportStatsCsv()
 case 'mgReadFilter':view.readFilter=v;view.mgPg=1;break
 case 'mgRowMenu':view.mgRowMenu=view.mgRowMenu==id?null:id;break
 case 'openDocReadDrawer':return openDocReadDrawer(id)
 case 'docReadView':{if(!(isHQ()||isManager()||isRegional()))return toast('当前角色暂无阅读明细查看权限');view.docReadView=v;view.docReadMsg=null;refreshDocReadDrawer();return}
 case 'exportDocReadCsv':return exportDocReadCsv(id)
 case 'signoffDocUnread':return signoffDocUnread(id)
 case 'remindDocUnread':return remindDocUnread(id)
 case 'openPerson':return openPersonModal(+v)
 case 'togglePplCare':view.pplCare=!view.pplCare;view.pplPg=1;break
 case 'newRemModal':return newRemModal()
 case 'newRemForPerson':closeModal();return newRemModal(v)
 case 'remindRem':{
  const r=db.remedials.find(x=>x.id===v&&!x.done)
  if(!r||!canCoachManage())return toast('无法催办')
  const tasks=typeof ensureTaskStore==='function'?ensureTaskStore():(db.tasks||[])
  const t=tasks.find(x=>x.id==='TSK-REM-'+r.id&&isTaskOpen(x))||tasks.find(x=>x.objectType==='remedial'&&String(x.objectId)===String(r.id)&&isTaskOpen(x))
  if((t&&t.lastNudgeAt===today())||(!t&&r.lastRemindDate===today()))return toast('今日已催办过该学员，避免重复打扰')
  return commitWorkflow(()=>{
   db.notices.unshift({text:'补训催办 · '+r.kp+' · '+r.reason,recipient:r.person,page:'learn'})
   if(t){t.nudges=(t.nudges||0)+1;t.lastNudgeAt=today();t.updatedAt=today()}
   r.lastRemindDate=today()
  },()=>toast('已向 '+people[r.person][0]+' 发送催办提醒'))
 }
 case 'pickDocKpModal':return pickDocKpModal()
 case 'removeDocKp':{const cur=getDraft();cur.kps=(cur.kps||[]).filter(x=>x!=v);view.data=cur;dirty=true;break}
 case 'newKpModal':return newKpModal()
 case 'delKpModal':case 'kpDelModal':case 'promptDeleteKp':return delKpModal(v)
 case 'kpDelConfirm':return confirmDeleteKp(v)
 case 'newDiagQModal':return newDiagQModal(v)
 case 'projSub':applyProjSubView(v,false);break
 case 'openProjClasses':return openProjectClasses(v)
 case 'manageClassesModal':return manageClassesModal(v)
 case 'classDel':return deleteProjectClass(v)
 case 'batchAssignModal':return batchAssignModal(v)
 case 'batchSelPage':{
  const ids=String(v||'').split(',').filter(Boolean)
  if(!ids.length)return
  const prevFilter=view.prjFilter||''
  if(view.enBatchProj!==prevFilter){view.enBatchProj=prevFilter;view.enBatchSel=[]}
  const set=new Set(view.enBatchSel||[])
  const allOn=ids.every(id=>set.has(id))
  ids.forEach(id=>allOn?set.delete(id):set.add(id))
  view.enBatchSel=[...set]
  break
 }
 case 'baMode':return setBatchAssignMode(v)
 case 'syncProjRoster':return syncProjectAssignmentRoster(v)
 case 'viewProjDetail':return viewProjectDetail(v)
 case 'newProjModal':return newProjModal()
 case 'editProj':return openProjectForm({editId:v})
 case 'closeProjModal':return closeProjModal(v)
 case 'enrollProj':return enrollProject(v)
 case 'openProjExam':{const [pid,eid]=v.split('|');return openProjectExamModal(pid,eid)}
 case 'approveEnroll':{
  const pos=v.lastIndexOf('-')
  return enrollmentChange(v.slice(0,pos),v.slice(pos+1))
 }
 case 'reqCancelEnroll':return openCancelEnrollModal(v)
 case 'setRegionScope':view.regScope=v;if(v==='全国'){view.scopeChannel='全部';view.scopeStoreType='全部'};view.statRegion='';view.statProvince='';view.statStore='';view.stProvPg=1;view.stStorePg=1;view.stPplPg=1;view.pplPg=1;view.enPg=1;view.remPg=1;view.trPg=1;break
 case 'remindDocUnreadByManager':return typeof remindDocUnreadByManager==='function'?remindDocUnreadByManager(+v):undefined
 case 'remindSignoffByManager':{const [sid,st='']=String(v||'').split('|');return typeof remindSignoffByManager==='function'?remindSignoffByManager(sid,st):undefined}
 case 'openPushScope':{const [kind,oid]=v.split(':');return openPushScopeModal(kind,oid)}
 case 'feishuDigest':return feishuDigestModal()
 case 'goTopicsPool':return nav('trainHome',{thMain:'topics'})
 case 'goPublishQueue':return nav('kp',{kpView:'publish'})
 case 'goStoreCoachDaily':return nav('storeCoach',{scMain:'daily'})
 case 'openKbOpsStats':return nav('kbOps')
 case 'vehBasePickBody':{const inp=document.querySelector('.modal input[name="bodyType"]');if(inp){inp.value=v;inp.dispatchEvent(new Event('input',{bubbles:true}))}return}
 case 'sendFeishuDigest':{db.notices.unshift({text:'【演示模拟】飞书待办反馈摘要（'+activeRegionScope()+'）',id:null,page:'ticket'});save();closeModal();render(true);return toast('演示模拟：已生成本地摘要消息，未推送至外部飞书群')}
 case 'enSt':view.enSt=v;view.enPg=1;break
 case 'radarBase':view.radarBase=v;break
 case 'coachForPerson':closeModal();return addCoachLogModal(v)
 case 'signInProj':return enrollmentChange(v,'sign')
 case 'adminSignEnroll':return enrollmentChange(v,'adminSign')
 case 'batchAdminSign':return batchAdminSign(v)
 case 'assignClass':return enrollmentForm(v,'assign')
 case 'reassignClass':return enrollmentForm(v,'reassign')
 case 'gradeEnroll':return enrollmentForm(v,'grade')
 case 'openDiag':return openDiagModal(v)
 case 'openMistakes':return openMistakesModal(v||'')
 case 'fixMistake':return openDiagModal(v)
 case 'pickMistakeOpt':{
  const parts=String(v||'').split('|')
  const i=+(parts.pop())
  const key=parts.join('|')
  const [qid]=key.split('|')
  const q=db.diagQuestions.find(x=>String(x.id)===String(qid))
  const st=ensureMistakeState('__KEEP__')
  if(q&&typeof qTypeOf==='function'&&qTypeOf(q)==='multi'){
   const cur=new Set(Array.isArray(st.answers[key])?st.answers[key]:(st.answers[key]!=null?[+st.answers[key]]:[]))
   if(cur.has(i))cur.delete(i);else cur.add(i)
   st.answers[key]=[...cur].sort((a,b)=>a-b)
  }else{
   st.answers[key]=i
  }
  delete st.submitted[key]
  return openMistakesModal('__KEEP__')
 }
 case 'revealMistakeOne':{
  const key=String(v||'')
  const st=ensureMistakeState('__KEEP__')
  st.revealed[key]=true
  return openMistakesModal('__KEEP__')
 }
 case 'toggleMistakeRevealAll':{
  const st=ensureMistakeState('__KEEP__')
  st.revealAll=!st.revealAll
  return openMistakesModal('__KEEP__')
 }
 case 'submitMistakeRetry':{
  const key=String(v||'')
  const [qid,kp]=key.split('|')
  const st=ensureMistakeState('__KEEP__')
  const pick=st.answers[key]
  const hasPick=Array.isArray(pick)?pick.length>0:(pick!=null)
  if(!hasPick)return toast('请先选择答案选项后再提交')
  const m=(db.mistakes?.[db.person]||[]).find(x=>!x.fixed&&String(x.qid)===String(qid)&&String(x.kp||'')===String(kp||''))
  const q=db.diagQuestions.find(x=>String(x.id)===String(qid))
  if(!m||!q)return toast('该错题已处理或不存在')
  const ok=typeof isQAnswerCorrect==='function'?isQAnswerCorrect(q,pick):(pick===q.ans)
  st.submitted[key]={attempted:true,ok,picked:pick}
  if(ok){
   m.fixed=true;m.fixedAt=today();m.evidence='mistake-retry'
   st.passedSession=Array.isArray(st.passedSession)?st.passedSession:[]
   if(!st.passedSession.some(x=>x.key===key)){
    st.passedSession.push({key,qid:m.qid,kp:m.kp,q:q.q,revealedBefore:!!st.revealed[key]})
   }
   save();render(true)
   toast('回答正确，该错题已核销 ✓')
  }else{
   toast('回答有误，未核销；请查看解析后再巩固')
  }
  return openMistakesModal('__KEEP__')
 }
 case 'ackStaleMistake':{
  const [qid,kp]=String(v||'').split('|')
  const m=(db.mistakes?.[db.person]||[]).find(x=>!x.fixed&&String(x.qid)===String(qid)&&String(x.kp||'')===String(kp||''))
  if(!m)return toast('该条记录已处理')
  m.fixed=true;m.fixedAt=today();m.fixedReason='已阅最新依据'
  save();render(true);toast('已标记为已知悉')
  return openMistakesModal('__KEEP__')
 }
 case 'learnTab':view.learnTab=v||'all';break
 case 'learnProjFilter':view.learnProjFilter=v||'all';break
 case 'learnCourseFilter':view.learnCourseFilter=v||'all';break
 case 'clearLearnSearch':view[v]='';if(v==='misQ')view.misPg=1;if(v==='kpMapQ')view.kpDomainToggled={};break
 case 'setEvalIssueFilter':{
  const [pi='',f='open']=String(v??'').split('|')
  const pIdx=pi!==''&&Number.isFinite(+pi)?+pi:(view.p==='stats'&&view.statPersonIdx!=null?+view.statPersonIdx:+db.person)
  const flt=['open','todo','improving','ready_verify','verified'].includes(f)?f:'open'
  view.evalIssueUi={idx:pIdx,filter:flt,expanded:false}
  break
 }
 case 'toggleEvalIssuesExpand':{
  const pIdx=Number.isFinite(+v)&&String(v)!==''?+v:(view.p==='stats'&&view.statPersonIdx!=null?+view.statPersonIdx:+db.person)
  const cur=view.evalIssueUi&&+view.evalIssueUi.idx===pIdx?view.evalIssueUi:null
  view.evalIssueUi={idx:pIdx,filter:cur?.filter||'open',expanded:!cur?.expanded}
  break
 }
 case 'setKpMapStatus':view.kpMapStatus=['all','weak','gap_practice','untested','passed'].includes(v)?v:'all';view.kpDomainToggled={};break
 case 'setKpMapLevel':view.kpMapLevel=['all','redline','core','elective'].includes(v)?v:'all';view.kpDomainToggled={};break
 case 'clearKpMapFilters':view.kpMapStatus='all';view.kpMapLevel='all';view.kpMapQ='';view.kpDomainToggled={};break
 case 'toggleKpDomain':{
  const dom=String(v||'')
  view.kpDomainToggled=view.kpDomainToggled||{}
  const cur=typeof kpDomainEffectiveOpenOf==='function'?kpDomainEffectiveOpenOf(dom):true
  view.kpDomainToggled[dom]=!cur
  break
 }
 case 'toggleKpDomainMore':{
  const dom=String(v||'')
  view.kpDomainMore=view.kpDomainMore||{}
  view.kpDomainMore[dom]=!view.kpDomainMore[dom]
  break
 }
 case 'setMisTab':view.misTab=v==='fixed'?'fixed':'open';view.misPg=1;view.misKp='all';view.misQ='';break
 case 'setMisPg':view.misPg=Math.max(1,parseInt(v,10)||1);break
 case 'openReadHistoryModal':return typeof openReadHistoryModal==='function'?openReadHistoryModal(v!==''?+v:db.person):null
 case 'readHistPg':{if(view.readHistModal){view.readHistModal.pg=Math.max(1,parseInt(v,10)||1);if(typeof renderReadHistoryModal==='function')renderReadHistoryModal(true)}return}
 case 'clearReadHistQ':{if(view.readHistModal){view.readHistModal.q='';view.readHistModal.pg=1;const inp=$('#readHistQ');if(inp){inp.value='';inp.focus()}if(typeof renderReadHistoryModal==='function')renderReadHistoryModal(true)}return}
 case 'learnReadsPg':{view.learnReadsPg=Math.max(1,parseInt(v,10)||1);if(typeof refreshLearnReadsTab==='function')refreshLearnReadsTab(db.person);return}
 case 'clearLearnReadsQ':{view.learnReadsQ='';view.learnReadsPg=1;const inp=$('#learnReadsQ');if(inp){inp.value='';inp.focus()}if(typeof refreshLearnReadsTab==='function')refreshLearnReadsTab(db.person);return}
 case 'switchLearnDemo':{
  const raw=String(v??'').trim()
  const target=/^\d+$/.test(raw)?+raw:-1
  const allowed=!!(people[target]&&(isHQ()||(isManager()&&managerStores().includes(people[target][2]))||(isRegional()&&typeof learnerInRegion==='function'&&learnerInRegion(target))))
  if(!allowed)return toast('仅可切换权限范围内的学员视角')
  db.person=target;view.learnerFilter='';view.evalIssueUi=null;view.kpDomainToggled={};view.misPg=1;view.learnReadsQ='';view.learnReadsSrc='all';view.learnReadsPg=1;save()
  toast(`已切换至 ${people[target][0]}（${people[target][1]}）视角`)
  break
 }
 case 'remedialForKp':{const k=db.kps.find(x=>x.id==v);return newProjModal({name:'【回炉补训】'+k.name,kps:[k.id],positions:k.positions,goalName:k.name+' 达标率'})}

 case 'readAll':db.notices.filter(noticeVisible).forEach(n=>n.read=true);save();break
 case 'notice':{const n=db.notices[id];if(!n||!noticeVisible(n))return;n.read=true;save();if(n.signId)return openSignRead(n.signId);if(n.course){db.person=n.person;save();return nav('course',{id:n.course})}if(n.page=='signoff')return nav(maySeePage('signoff')?'signoff':'mySignoff');if(n.page=='mySignoff')return nav('mySignoff');if(valid(doc(n.id)))return readDoc(n.id);if(n.page==='storeCoach')return nav('storeCoach',{scMain:n.scMain||'daily'});return nav(n.page||'manage')}
 case 'anchor':return $('#s'+id)?.scrollIntoView({behavior:'smooth'})
 case 'print':return window.print()
 case 'legacyPreview':return previewLegacy()
 case 'legacyImport':return importLegacy()
 case 'workspaceSwitch':return switchWorkspace()
 case 'taskTab':view.taskTab=v;view.taskPg=1;break
 case 'taskPrio':view.taskPrio=v;view.taskPg=1;break
 case 'toggleTaskOverdue':view.taskOverdueOnly=!view.taskOverdueOnly;view.taskPg=1;break
 case 'taskJump':{
  const [dest,arg='']=String(v||'').split('|')
  if(dest==='kbConfig'){
   if(arg==='vehTpl'||arg==='dicts')return nav('vehTplMgr',{vehTplMgrTab:arg==='dicts'?'dicts':'fields'})
   return nav('kbConfig',{kbCfgSub:arg||'knowTpl'})
  }
  if(dest==='vehTplMgr')return nav('vehTplMgr',{vehTplMgrTab:arg||'fields'})
  if(dest==='trainConfig')return nav('trainConfig',{trainCfgSub:arg||'rules'})
  if(dest==='vehAdmin')return nav('vehAdmin',{modelId:arg||''})
  if(dest==='mySignoff')return nav('mySignoff')
  if(dest==='config'){
   if(arg==='vehTpl'||arg==='dicts')return nav('vehTplMgr',{vehTplMgrTab:arg==='dicts'?'dicts':'fields'})
   return nav('config',{cfgSub:arg||'taskRules'})
  }
  if(dest==='ticket')return nav('ticket',{sub:'blind',tab:'全部',tkQ:arg?'#'+arg:''})
  if(dest==='ticketSync')return nav('ticket',{sub:'sync'})
  if(dest==='catalogCfg')return nav('catalogCfg',{cfgDirId:arg||''})
  return nav(dest||'tasks')
 }
 case 'taskStart':return startTask(v)
 case 'taskCompleteModal':return openTaskCompleteModal(v)
 case 'taskAssignModal':return openTaskAssignModal(v)
 case 'taskNudge':return nudgeTask(v)
 case 'taskDismissModal':return openTaskDismissModal(v)
 case 'taskNewModal':return openTaskNewModal()
 case 'dictAddModal':return openDictAddModal(v)
 case 'dictToggle':return toggleDictItem(v)
 case 'knowTplNewModal':return openKnowTplModal('')
 case 'knowTplEditModal':return openKnowTplModal(v)
 case 'knowTplCopy':return copyKnowTpl(v)
 case 'knowTplPublish':return publishKnowTpl(v)
 case 'taskRuleToggle':return toggleTaskRule(v)
 case 'taskRulePreset':return applyTaskRulePreset(v)
 case 'taskRuleEditModal':return openTaskRuleEditModal(v)
 case 'restoreV7Backup':{
  if(typeof restoreV7Backup==='function'&&restoreV7Backup()){
   ensureVehicles();prepareAssets();accessInit();richInit()
   if(typeof refreshOverdueTasks==='function')refreshOverdueTasks()
   render(true);return toast('已从 v7 备份恢复工作区数据')
  }
  return toast('未找到可恢复的 v7 备份')
 }
 case 'vehicleReadinessTask':return createVehicleReadinessTasks(v)
 case 'confirmVehStatus':{const [mn,st]=v.split('|');return confirmVehicleStatus(mn,st)}
 case 'reset':return openModal('恢复演示数据',`<p>将清空本地新增内容、工单、签收和学习进度，恢复初始示例。此操作无法撤销。</p><div class="row spacing">${btn('confirmReset','确认恢复','rotate-ccw','danger')}${btn('close','取消','','outline')}</div>`)
 case 'confirmReset':db=initial();ensureVehicles();prepareAssets();accessInit();richInit();if(typeof refreshOverdueTasks==='function')refreshOverdueTasks();save();conversation=[];homeTab=hotPage=0;ctx.m='全部车型';ctx.area='全国';changePage('home');return toast('已恢复初始演示数据')
 default:return
  case 'clearPlanScheduleFilter':view.planQ='';view.planFilterLabel='';break
 case 'vehOpenCarTickets':{closeModal();const m=String(v||'');return nav('ticket',{sub:'blind',tab:'全部',tkSev:'全部',tkOverOnly:false,tkQ:'',tkCarFilter:m,tkPg:1})}
 case 'clearTkCarFilter':view.tkCarFilter='';view.tkPg=1;break
 case 'openLearnerProjDetail':return openLearnerProjDetailModal(v)
 case 'articleBack':{
  const top=stack.length?stack[stack.length-1]?.p:''
  if(top&&top!=='detail'&&top!=='edit'&&maySeePage(top)&&(typeof names!=='undefined'&&names[top]))return back()
  stack=[];dirty=false;return nav('lib',{},true)
 }
 case 'trainTypeDelConfirm':return confirmDelTrainType(v)
 case 'nodeKindDelConfirm':return confirmDelNodeKind(v)
 case 'relMethodDelConfirm':return confirmDelRelMethod(v)
 case 'tagNodeDelConfirm':return confirmDeleteTagNode(v)
 case 'pfSaveDocAndBack':return pfSaveDocAndBack()
 case 'pfCancelStudyDocReturn':return pfCancelStudyDocReturn()
}
 render(true)
}

function pfPositionTplPop(){
 const pop=document.querySelector('.pf-tpl-pop')
 if(!pop)return
 const combo=pop.closest('.pf-tpl-combo')
 if(!combo)return
 const anchor=combo.querySelector('.pf-tpl-field')||combo.querySelector('.pf-tpl-trigger')||combo
 const r=anchor.getBoundingClientRect()
 const vw=window.innerWidth,vh=window.innerHeight
 const narrow=vw<=600
 const popW=narrow?Math.max(200,vw-24):Math.min(Math.max(r.width,320),vw-24)
 const left=narrow?12:Math.max(12,Math.min(r.left,Math.max(12,vw-popW-12)))
 const roomBelow=Math.max(0,vh-r.bottom-12)
 const roomAbove=Math.max(0,r.top-12)
 const up=roomBelow<260&&roomAbove>roomBelow
 pop.classList.toggle('is-up',up)
 const availH=Math.max(160,Math.min(380,vh-24,(up?roomAbove:roomBelow)-6))
 pop.style.maxHeight=availH+'px'
 pop.style.width=popW+'px'
 pop.style.left=left+'px'
 pop.style.right='auto'
 pop.style.bottom='auto'
 const list=pop.querySelector('.pf-tpl-list')
 if(list)list.style.maxHeight=Math.max(90,availH-48)+'px'
 const pH=Math.min(pop.offsetHeight||availH,availH)
 const top=up?Math.max(12,r.top-6-pH):Math.max(12,Math.min(r.bottom+6,Math.max(12,vh-pH-12)))
 pop.style.top=top+'px'
}
function positionCascadePop(pop,wrap){
 if(!pop||!wrap)return
 const wasHidden=pop.hidden
 if(wasHidden)pop.hidden=false
 const r=wrap.getBoundingClientRect()
 const pw=Math.min(pop.offsetWidth||440,window.innerWidth-24)
 const ph=Math.min(pop.offsetHeight||320,window.innerHeight-24)
 let left=r.left
 if(left+pw>window.innerWidth-12)left=Math.max(12,r.right-pw)
 const maxTop=Math.max(12,window.innerHeight-ph-12)
 let top=Math.min(r.bottom+6,maxTop)
 if(top<12)top=12
 pop.style.left=Math.max(12,left)+'px'
 pop.style.top=top+'px'
 if(wasHidden&&!pop.closest('.cas-wrap.is-open'))pop.hidden=true
}
function closeAllCascades(exceptPop=null){
 $$('.cas-pop').forEach(p=>{
  if(p!==exceptPop){
   p.hidden=true
   p.closest('.cas-wrap')?.classList.remove('is-open')
  }
 })
}
function activateCascadeGroup(cid,gid){
 const pop=$('#cas_'+cid)
 if(!pop)return
 pop.querySelectorAll('[data-cas-grp-row]').forEach(r=>r.classList.toggle('is-active',r.dataset.casGrpRow===cid+':'+gid))
 if(!pop.classList.contains('is-searching')){
  pop.querySelectorAll('[data-cas-pane]').forEach(p=>{p.hidden=p.dataset.casPane!==cid+':'+gid})
 }
}
function syncCascadeBoundState(cid,pop){
 const reopen=(openSearch='')=>{
  render(true)
  const w=document.querySelector(`.cas-wrap[data-cas-id="${cid}"]`),p=$('#cas_'+cid)
  if(!w||!p)return
  closeAllCascades(p);p.hidden=false;w.classList.add('is-open')
  const qi=p.querySelector('[data-cas-q]');if(qi&&openSearch!=null){qi.value=openSearch;qi.dispatchEvent(new Event('input',{bubbles:true}))}
  positionCascadePop(p,w)
 }
 if(cid==='pfPos'&&typeof pfDraft!=='undefined'&&pfDraft){
  const q=pop.querySelector('[data-cas-q]')?.value||''
  pfDraft.positions=[...pop.querySelectorAll('input[data-cas-item]:checked')].map(x=>x.value)
  pfDraft._dirty=true
  reopen(q);return
 }
 if(cid==='pfKp'&&typeof pfDraft!=='undefined'&&pfDraft){
  const q=pop.querySelector('[data-cas-q]')?.value||''
  const prev=[...(pfDraft.kps||[])]
  pfDraft.kps=[...pop.querySelectorAll('input[data-cas-item]:checked')].map(x=>x.value)
  if(typeof pfSyncNodeRecommendations==='function')pfSyncNodeRecommendations(prev)
  pfDraft._dirty=true
  reopen(q);return
 }
 if(cid==='pfStore'&&typeof pfDraft!=='undefined'&&pfDraft){
  const q=pop.querySelector('[data-cas-q]')?.value||''
  pfDraft.stores=[...pop.querySelectorAll('input[data-cas-item]:checked')].map(x=>x.value)
  pfDraft._dirty=true
  reopen(q);return
 }
 if(cid==='edCars'||cid==='edPos'){
  dirty=true
  if(view.data){view.data.hasUserModified=true;if(cid==='edPos')view.data.positions=getEditorPositionsLive()}
  if(cid==='edPos'&&$('#editor [name=aclTier]'))syncEditorAclMeta($('#editor [name=aclTier]').value,getEditorPositionsLive())
  if(typeof scheduleReadiness==='function')scheduleReadiness(true)
  if(typeof scheduleRevBar==='function')scheduleRevBar()
 }
}
function syncProjectLiveOverview(){
 if(typeof pfDraft==='undefined'||!pfDraft)return
 const F=pfDraft,kv=$('#pfSumKv'),dock=$('#pfDockStatus')
 if(!kv&&!dock)return
 const goalOk=F.goalDir=='低'?Number(F.goalTarget)<Number(F.goalBase):Number(F.goalTarget)>Number(F.goalBase)
 if(kv){
  const off=(typeof pfOfflineNode==='function'?pfOfflineNode():null)
  const est=Math.max(12,(F.regions||[]).length*18+(F.positions||[]).length*6+(F.useMid?String(F.mids||'').split(/[\n,，\s]+/).filter(Boolean).length:0))
  const tcnt=off&&off.signup=='报名制'?+off.quota||0:est
  kv.innerHTML=`<dt>项目</dt><dd><b>${esc(F.name)||'<span class="muted">未命名</span>'}</b></dd><dt>类型</dt><dd>${esc(F.sub?F.type+' · '+F.sub:F.type)}</dd><dt>周期</dt><dd>${esc(F.start)} ~ ${esc(F.finishType==1?addDays(F.start,+F.finishDays||0):(F.finishTime||F.end))}</dd><dt>覆盖</dt><dd>${esc((F.regions||[]).join('、')||'未选')} · 预估 ${tcnt} 人</dd><dt>主指标</dt><dd>${esc(F.goalMain)}<br><b>${F.goalBase}% → ${F.goalTarget}%</b> ${goalOk?tag('合理','teal'):tag('需调整','orange')}</dd><dt>对照</dt><dd>${esc(F.rel||'E')}</dd><dt>线下</dt><dd>${off?esc(`${off.signup} · ${off.approver}审批`):'纯线上学习'}</dd>`
 }
 if(dock){
  const miss=[]
  if(!String(F.name||'').trim()||!F.start||!F.finishType||F.finishType==1&&!(+F.finishDays>0))miss.push('基础信息')
  if(!(F.positions||[]).length||!(F.kps||[]).length||!((F.regions||[]).length||(F.useMid&&String(F.mids||'').trim())))miss.push('人群与知识点')
  if(!(F.modules||[]).flatMap(m=>m.nodes||[]).some(n=>n.rel!='无'))miss.push('学习与考核')
  if(!F.goalMain||!goalOk||(F.grayOn&&(F.grayPct<10||F.grayPct>90)))miss.push('进阶评估（可选）')
  dock.innerHTML=miss.length?`<span class="muted">待完善：${miss.join('、')}</span>`:tag('核心配置已完整，可发布','teal')
 }
}
function pfPaintBoundedList(kind,mi,ni,q){
 const box=document.querySelector(`[data-pf-list="${kind}:${mi}:${ni}"]`)
 if(!box)return
 const nq=norm(q||'')
 const rows=[...box.querySelectorAll('.pf-pick-row')]
 let shown=0
 rows.forEach(row=>{
  const hit=!nq||norm(row.textContent||'').includes(nq)
  row.hidden=!hit
  if(hit)shown++
 })
 let empty=box.querySelector('.pf-list-empty')
 if(shown){
  if(empty)empty.remove()
 }else{
  if(!empty){empty=document.createElement('p');empty.className='muted pf-list-empty';empty.style.cssText='padding:10px;text-align:center';box.append(empty)}
  empty.textContent='暂无匹配项，请调整搜索关键词'
 }
}
document.addEventListener('mouseover',event=>{
 const grpRow=event.target.closest('[data-cas-grp-row]')
 if(grpRow){
  const [cid,gid]=grpRow.dataset.casGrpRow.split(':')
  activateCascadeGroup(cid,gid)
 }
})
document.addEventListener('click',event=>{
 const kppClr=event.target.closest('[data-kpp-clear]')
 if(kppClr){
  event.stopPropagation()
  const wrap=kppClr.closest('.kpp-wrap')
  if(wrap){
   const hid=wrap.querySelector('input[name="kp"]'),valEl=wrap.querySelector('.kpp-val'),pop=wrap.querySelector('.kpp-pop')
   if(hid)hid.value=''
   if(valEl){valEl.textContent='暂不关联主知识点 / 待定（点击搜索）';valEl.classList.add('muted')}
   kppClr.hidden=true
   wrap.querySelectorAll('.kpp-opt').forEach(o=>o.classList.toggle('is-sel',o.classList.contains('kpp-none')))
   if(pop)pop.hidden=true
   const subSel=$('#coachSubSel');if(subSel)subSel.innerHTML=kpSubOptionsHtml('')
  }
  return
 }
 const kppTog=event.target.closest('[data-kpp-toggle]')
 if(kppTog){
  event.preventDefault();event.stopPropagation()
  const pid=kppTog.dataset.kppToggle,pop=$('#kpp_'+pid)
  $$('.kpp-pop').forEach(p=>{if(p!==pop)p.hidden=true})
  if(pop){
   pop.hidden=!pop.hidden
   if(!pop.hidden){const qi=pop.querySelector('[data-kpp-q]');if(qi){qi.value='';qi.dispatchEvent(new Event('input',{bubbles:true}));qi.focus()}}
  }
  return
 }
 const kppPick=event.target.closest('[data-kpp-pick]')
 if(kppPick){
  event.preventDefault();event.stopPropagation()
  const [pid,kpId]=kppPick.dataset.kppPick.split('|')
  const wrap=document.querySelector(`.kpp-wrap[data-kpp-id="${pid}"]`)
  if(wrap){
   const hid=wrap.querySelector('input[name="kp"]'),valEl=wrap.querySelector('.kpp-val'),clr=wrap.querySelector('.kpp-clr'),pop=wrap.querySelector('.kpp-pop')
   const kp=kpId?(db.kps||[]).find(k=>k.id===kpId):null
   if(hid)hid.value=kpId||''
   if(valEl){valEl.textContent=kp?`${kp.id} · ${kp.name}`:'暂不关联主知识点 / 待定（点击搜索）';valEl.classList.toggle('muted',!kp)}
   if(clr)clr.hidden=!kp
   wrap.querySelectorAll('.kpp-opt').forEach(o=>o.classList.toggle('is-sel',o===kppPick))
   if(pop)pop.hidden=true
   const subSel=$('#coachSubSel');if(subSel)subSel.innerHTML=kpSubOptionsHtml(kpId||'')
  }
  return
 }
 if(!event.target.closest('.kpp-wrap'))$$('.kpp-pop').forEach(p=>{p.hidden=true})
 const casPick=event.target.closest('[data-cas-pick]')
 if(casPick){
  event.stopPropagation()
  const raw=casPick.dataset.casPick,idx=raw.indexOf(':')
  const k=raw.slice(0,idx),val=raw.slice(idx+1)
  view[k]=val;view.libPg=1;view.mgPg=1;view.pplPg=1
  closeAllCascades()
  render(true)
  return
 }
 const casRm=event.target.closest('[data-cas-rm]')
 if(casRm){
  event.stopPropagation()
  const [cid,val]=casRm.dataset.casRm.split(':')
  const pop=$('#cas_'+cid)
  const box=pop?.querySelector(`input[data-cas-item][value="${CSS.escape(val)}"]`)
  if(box){box.checked=false;box.dispatchEvent(new Event('change',{bubbles:true}))}
  return
 }
 const casAllBtn=event.target.closest('[data-cas-select-all]')
 if(casAllBtn){
  event.stopPropagation()
  const cid=casAllBtn.dataset.casSelectAll,pop=$('#cas_'+cid)
  if(pop){
   const searching=pop.classList.contains('is-searching')
   pop.querySelectorAll('input[data-cas-item]').forEach(box=>{
    const it=box.closest('.cas-item')
    if(searching&&(!it||it.hidden))return
    box.checked=!(cid==='edCars'&&box.value==='全车系')
   })
   refreshCascadeTrigger(cid)
   syncCascadeBoundState(cid,pop)
  }
  return
 }
 const casClrBtn=event.target.closest('[data-cas-clear]')
 if(casClrBtn){
  event.stopPropagation()
  const cid=casClrBtn.dataset.casClear,pop=$('#cas_'+cid)
  if(pop){
   pop.querySelectorAll('input[data-cas-item]').forEach(box=>{box.checked=false})
   refreshCascadeTrigger(cid)
   syncCascadeBoundState(cid,pop)
  }
  return
 }
 const casGrpRow=event.target.closest('[data-cas-grp-row]')
 if(casGrpRow&&event.target.tagName!=='INPUT'){
  const [cid,gid]=casGrpRow.dataset.casGrpRow.split(':')
  activateCascadeGroup(cid,gid)
  return
 }
 const casDone=event.target.closest('[data-cas-done]')
 if(casDone){
  event.stopPropagation()
  const cid=casDone.dataset.casDone,pop=$('#cas_'+cid)
  if(pop){pop.hidden=true;pop.closest('.cas-wrap')?.classList.remove('is-open')}
  return
 }
 const casTg=event.target.closest('[data-cas-toggle]')
 if(casTg){
  const cid=casTg.dataset.casToggle,pop=$('#cas_'+cid),wrap=casTg.closest('.cas-wrap')
  closeAllCascades(pop)
  if(pop){
   const willOpen=pop.hidden
   pop.hidden=!willOpen
   wrap?.classList.toggle('is-open',willOpen)
   if(willOpen){
    if(!wrap?.dataset.casSingle)refreshCascadeTrigger(cid)
    const wRect=wrap.getBoundingClientRect()
    const pW=Math.min(pop.offsetWidth||440,window.innerWidth-24)
    const pH=Math.min(pop.offsetHeight||320,window.innerHeight-24)
    const maxTop=Math.max(12,window.innerHeight-pH-12)
    let left=wRect.left
    if(left+pW>window.innerWidth-12)left=Math.max(12,wRect.right-pW)
    const top=Math.min(wRect.bottom+6,maxTop)
    pop.style.left=Math.max(12,left)+'px'
    pop.style.top=Math.max(12,top)+'px'
    pop.querySelector('input[type=text]')?.focus()
   }
  }
  return
 }
 if(event.target.closest('[data-cas-all],[data-cas-select-all],[data-cas-clear]'))return
 if(event.target.closest('[data-cas-item]')){
  const item=event.target.closest('[data-cas-item]')
  const cid=String(item?.dataset?.casItem||'').split(':')[0]
  if(cid)refreshCascadeTrigger(cid)
  return
 }
 if(event.target.closest('[data-cas-q]'))return
 if(event.target.closest('[data-pf-tpl-combo]')&&!event.target.closest('.pf-tpl-pop')&&!event.target.closest('[data-a]'))return
 if(!event.target.closest('[data-pf-tpl-combo]')&&view.pfTplOpen){view.pfTplOpen=false;render(true);return}
 if(!event.target.closest('.cas-wrap'))closeAllCascades()
 if(view.createDdOpen&&!event.target.closest('.create-dd-wrap')){view.createDdOpen=false;$('.create-dd-pop')?.remove()}
 if(view.mgRowMenu&&!event.target.closest('.mg-more-pop,[data-a="mgRowMenu"]')){if(typeof closeMgMorePop==='function')closeMgMorePop();else view.mgRowMenu=null}
 if(view.moreMenu&&!event.target.closest('.ed3-more-pop,[data-a="toggleEdMore"]')){view.moreMenu=false;$('.ed3-more-pop')?.remove()}
 if(view.insertMenuOpen&&!event.target.closest('.ins-dd-wrap')){view.insertMenuOpen=false;$('#insertDdPop')?.remove()}
 if(view.edTypeMenu&&!event.target.closest('.ed-type-dd-wrap')){view.edTypeMenu=false;$('.ed-type-pop')?.remove()}
 if(view.edReadinessOpen&&!event.target.closest('.ed-rd-wrap')){view.edReadinessOpen=false;$('#edReadinessPop')?.setAttribute('hidden','')}
 if(linkerState){
  const pv=event.target.closest('[data-lk-prev]')
  if(pv){const id=pv.dataset.lkPrev;linkerState.previewId=linkerState.previewId==id?null:id;renderLinkerModal();return}
  const tg=event.target.closest('[data-lk-toggle]')
  if(tg&&event.target.tagName!='INPUT'){
   const id=tg.dataset.lkToggle
   if(linkerState.selected.has(id))linkerState.selected.delete(id);else linkerState.selected.add(id)
   renderLinkerModal();return
  }
 }
 const b=event.target.closest('[data-a]')
 if(b){
  if(b.closest('.mg-more-pop')&&typeof closeMgMorePop==='function')closeMgMorePop()
  if(b.closest('.tk-more-pop'))view.tkMoreId=null
  handle(b.dataset.a,b.dataset.v||'')
 }
})
document.addEventListener('submit',e=>{
 e.preventDefault()
 const f=e.target.dataset.f,x=Object.fromEntries(new FormData(e.target))
 if(['addTagNode','saveTagNodeDetail','addInlineChildTag','addTrainType','addIndicator'].includes(f)&&!isHQ()){toast('仅总部运营可修改该配置');return false}
 if(f==='dictAdd'&&!isOwner()){toast('仅总部或专业负责人可维护字典');return false}
 if(f==='taskNew'&&!canCreateManualTask()){toast('仅非一线岗位可新建常规任务');return false}
 if(f==='taskAssign'&&!isOwner()){toast('仅总部或专业负责人可指派任务');return false}
 if(f==='taskDismiss'&&!isOwner()){toast('仅总部或专业负责人可忽略任务');return false}
 if(e.target.querySelectorAll?.('input[name="vehicleTypes"]').length){
  x.vehicleTypes=[...e.target.querySelectorAll('input[name="vehicleTypes"]:checked')].map(el=>el.value)
  if((f==='addFieldTplRow'||f==='editFieldTplRow')&&!x.vehicleTypes.length){toast('请至少选择 1 项适用车辆类型');return}
 }
 if(f=='enrollment'){
  const result=enrollmentChange(x.id,x.action,x.value)
  return result
 }
 if(f=='classAdd')return addProjectClass(x)
 if(f=='classRename')return renameProjectClass(x)
 if(f=='classCapSave')return saveProjectClassCap(x)
 if(f=='classRowSave')return saveProjectClassRow(x)
 if(f=='batchAssignSubmit')return submitBatchAssign(x)
 if(f=='submitCancelEnroll')return submitCancelEnroll(x)
 if(f=='savePushScope')return savePushScope(x,e.target)
 if(f=='grant')return saveGrant(x)
 if(f=='card')return submitCard(x)
 if(f=='recallDoc')return confirmRecall(x)
 if(f=='addCityNote')return saveCityNote(x)
 if(f=='tsEdAddOptionSubmit'){
  const facet=x.facet,label=String(x.label||'').trim()
  if(!label)return toast('请填写子场景选项名称')
  const qObj=view.data?.troubleshoot?.[facet]
  if(qObj){
   qObj.options=qObj.options||[]
   const newId='opt_'+Date.now().toString(36).slice(-4)
   qObj.options.push({id:newId,label})
   if(!view.tsEdFacet)view.tsEdFacet={q1:null,q2:null}
   view.tsEdFacet[facet]=newId
   dirty=true;view.data.hasUserModified=true
   if(typeof syncTroubleshootToDraft==='function')syncTroubleshootToDraft(view.data,true)
   closeModal()
   render()
   toast('已新增子场景：'+label)
  }
  return
 }
 if(f=='tsEdAddVideoUrlSubmit'){
  const stepId=x.stepId,title=String(x.title||'操作演示视频').trim()||'操作演示视频',trimmed=String(x.url||'').trim()
  if(!trimmed)return toast('请填写视频链接')
  const step=view.data?.troubleshoot?.steps?.find(s=>s.id===stepId)
  if(!step)return closeModal()
  if(trimmed.startsWith('data:video/')){
   if(typeof isSafeTsVideoSrc!=='function'||!isSafeTsVideoSrc(trimmed)){
    return toast('视频超过 8MB，请压缩后上传或改用视频链接')
   }
  }else if(!/^https:\/\/[^\s"'<>]+$/i.test(trimmed)){
   return toast('仅支持 https:// 视频链接或 ≤8MB 的 MP4/WebM 视频')
  }
  step.media=step.media||[]
  step.media.push({kind:'video',title,src:trimmed,desc:'视频链接'})
  dirty=true;view.data.hasUserModified=true
  if(typeof syncTroubleshootToDraft==='function')syncTroubleshootToDraft(view.data,true)
  closeModal()
  render()
  toast('已添加视频媒体')
  return
 }
 if(f=='addFolder')return saveNewFolder(x)
 if(f=='addPrimaryFolder')return saveNewPrimaryFolder(x)
 if(f=='addDirGroup')return saveNewDirGroup(x)
 if(f=='saveDirRule')return saveDirRule(x)
 if(f=='addTagNode')return saveTagNode(x)
 if(f=='saveTagNodeDetail')return saveTagNodeDetail(x)
 if(f=='addInlineChildTag')return addInlineChildTag(x)
 if(f=='orgPosSearch'){view.orgPosQ=x.q;view.orgPosPg=1;render(true);return}
 if(f=='submitTaskSignoff')return submitTaskSignoff(x)
 if(f=='exemptPii')return confirmExemptPii(x)
 if(f=='bulkMove')return confirmBulkMove(x)
 if(f=='kpSearch'){view.kpQ=x.q;view.kpPg=1;render(true);return}
 if(f=='enSearch'){view.enQ=x.q;view.enPg=1;render(true);return}
 if(f=='tkSearch'){view.tkQ=x.q;view.tkPg=1;render(true);return}
 if(f=='drSearch'){view.drQ=x.q;render(true);return}
 if(f=='trSearch'){view.trQ=x.q;view.trPg=1;render(true);return}
 if(f=='prjSearch'){view.prjQ=x.q;view.prjPg=1;render(true);return}
 if(f=='calSearch'){view.calQ=(x.q||'').trim();view.calPg=1;render(true);return}
 if(f=='planSearch'){view.planQ=(x.q||'').trim();view.planFilterLabel='';render(true);return}
 if(f=='lecSearch'){view.lecQ=(x.q||'').trim();render(true);return}
 if(f=='resSearch'){view.resQ=(x.q||'').trim();render(true);return}
 if(f=='roiSlotSearch'){view.roiSlotQ=(x.q||'').trim();render(true);return}
 if(f=='sigSearch'){view.sigQ=(x.q||'').trim();view.sigPg=1;render(true);return}
 if(f=='mySignSearch'){view.mySignQ=(x.q||'').trim();render(true);return}
 if(f=='statKpSearch'){view.statKpQ=(x.q||'').trim();view.stKpPg=1;render(true);return}
 if(f=='remSearch'){view.remQ=x.q;view.remPg=1;render(true);return}
 if(f=='pplSearch'){view.pplQ=x.q;view.pplPg=1;render(true);return}
 if(f=='statStoreSearch'){view.statStoreQ=x.q;view.stStorePg=1;render(true);return}
 if(f=='saveRoiSlot')return saveRoiSlot(x)
 if(f=='saveCorpusSignalIngest')return saveCorpusSignalIngest(x)
 if(f=='runCorpusJsonImport'){view.corpusJsonDraft=x.jsonText||'';return importExternalCorpusJson(x.jsonText||'')}
 if(f=='submitCorpusDispute')return submitCorpusDispute(x)
 if(f=='saveBudgetPlan')return saveBudgetPlan(x)
 if(f=='saveSchedule')return saveSchedule(x,e.target)
 if(f=='saveLecturer')return saveLecturer(x,e.target)
 if(f=='saveResource')return saveResource(x)
 if(f=='statPplSearch'){view.statPplQ=x.q;view.stPplPg=1;render(true);return}
 if(f=='docReadSearch'){view.docReadQ=x.q;view.drProvPg=1;view.drStorePg=1;view.drReadPg=1;view.drUnreadPg=1;refreshDocReadDrawer();return}
 if(f=='misSearch'){view.misQ=x.q;view.misPg=1;render(true);return}
 if(f=='tpSearch'){view.tpQ=x.q;view.tpPg=1;render(true);return}
 if(f=='pubSearch'){view.pubQ=x.q;view.pubPg=1;render(true);return}
 if(f=='saveDrill')return saveDrill(x)
 if(f=='addRem')return addRem(x)
 if(f=='confirmVerifyRem')return confirmVerifyRem(x)
 if(f=='addIndicator')return addIndicator(x)
 if(f=='addTrainType')return addTrainType(x)
 if(f=='saveEvalDims'){
  if(!isHQ())return toast('仅总部运营可修改评价维度')
  const nextDims=evalDimsOf().map(d=>({...d,weight:Math.max(0,+x['wt_'+d.dk]||0),target:Math.max(0,Math.min(100,+x['tg_'+d.dk]||0))}))
  const totalWt=nextDims.reduce((s,d)=>s+d.weight,0)
  if(totalWt!==100)return toast('权重总计必须等于 100%，当前为 '+totalWt+'%')
  db.evalDims=nextDims
  save();render(true);return toast('能力评价维度配置已保存')
 }
 if(f=='saveCfg'){if(!isHQ()||!Number.isInteger(+x.diagCount)||+x.diagCount<1||+x.passScore<1||+x.passScore>100||(x.limit!==undefined&&x.limit!==''&&(!Number.isInteger(+x.limit)||+x.limit<1)))return toast('请填写正整数题量、在途上限及 1 至 100 分的达标线');db.cfg.passScore=+x.passScore||80;db.cfg.diagCount=+x.diagCount||5;if(x.limit)db.cfg.limit=+x.limit||10;save();render(true);return toast('配置已保存')}
 if(f=='saveKbGovCfg'){if(!isHQ()||!Number.isInteger(+x.expWarn)||+x.expWarn<1||!['每日 09:00','每周一 09:00','关闭'].includes(x.feishuDigest))return toast('请填写正整数预警天数并选择有效的摘要频率');db.cfg.expWarn=+x.expWarn;db.cfg.feishuDigest=x.feishuDigest;save();render(true);return toast('知识治理配置已保存（飞书摘要为演示模拟）')}
 if(f=='createSignoff')return createSignoff(x,e.target)
 if(f=='addTopic')return addTopic(x)
 if(f=='addKp'||f=='saveEditKp'){x.positions=[...e.target.querySelectorAll('input[name^="kpPos_"]:checked')].map(el=>el.value);x.cars=[...e.target.querySelectorAll('input[name^="kpCar_"]:checked')].map(el=>el.value)}
 if(f=='addKp')return addKp(x)
 if(f=='saveEditKp')return saveEditKp(x)
 if(f=='saveTopicKp')return saveTopicKp(x)
 if(f=='caseSearch'){view.caseQ=x.q;view.casePg=1;render(true);return}
 if(f=='logSearch'){view.logQ=x.q;view.logPg=1;render(true);return}
 if(f=='saveKpDocs')return saveKpDocs(x,e.target)
 if(f=='saveKpCourses')return saveKpCourses(x,e.target)
 if(f=='saveDocKps')return saveDocKps(x,e.target)
 if(f=='addDiagQ')return addDiagQ(x,e.target)
 if(f=='closeProject')return closeProject(x)
 if(f=='submitDiag')return submitDiag(x,new FormData(e.target))
 if(f=='submitProjExam')return submitProjectExam(x,new FormData(e.target))
 if(f=='addCoachLog')return saveCoachLog(x)
 if(f=='saveNewCoachCase')return saveNewCoachCase(x)
 if(f=='saveAddPdca')return saveAddPdca(x)
 if(f=='confirmDispatchPdca')return confirmDispatchPdca(x,e.target)
 if(f=='saveWeekReview')return saveWeekReview(x)
 if(f=='saveCoachSummary')return saveCoachSummary(x)
 if(f=='savePersonWeakNote')return savePersonWeakNote(x)
 if(f=='saveNewVehicle'){x._fromForm='1';return saveNewVehicle(x)}
 if(f=='saveVehOffline')return confirmVehOffline(x)
 if(f=='confirmVehCommoditySync')return applyVehCommoditySync(x)
 if(f=='saveVehicleSection')return saveVehicleSection(x)
 if(f=='saveVehFieldDrawer')return saveVehFieldDrawer()
 if(f=='addVehCustomMod')return addVehCustomMod(x)
 if(f=='applyVehSmartSync')return applyVehSmartSync(x)
 if(f=='saveVehicleBase')return saveVehicleBase(x)
 if(f=='applyVehInherit')return applyVehInherit(x)
 if(f=='addVehTrim')return addVehTrim(x)
 if(f=='addCustomSpecRow')return addCustomSpecRow(x)
 if(f=='confirmRowScopeToSeries')return confirmRowScopeToSeries(x)
 if(f=='applyExcelPaste')return applyExcelPaste(x)
 if(f=='parseVehConfigSheet')return submitVehConfigSheet(x)
 if(f=='assignReviewSave')return saveReviewAssign(x)
 if(f=='assignTicketSave')return saveTicketAssign(x)
 if(f=='saveVehFixedDrawer')return saveVehFixedDrawer(x)
 if(f=='saveVehTextField')return saveVehTextField(x)
 if(f=='saveVehTrimRename')return saveVehTrimRename(x)
 if(f=='submitVehPublish')return submitVehPublish(x)
 if(f=='vehQaSearch'){view.vehQaQuery=(x.q||'').trim();render(true);return}
 if(f=='modelSearch'){view.modelQuery=(x.q||'').trim();render(true);return}
 if(f=='compSearch'){view.compQuery=(x.q||'').trim();render(true);return}
if(f=='saveL1Override')return saveL1Override(x)
if(f=='saveL2FieldVal')return saveL2FieldVal(x)
if(f=='saveL3CustomField')return saveL3CustomField(x)
if(f=='saveL3RowEdit')return saveL3RowEdit(x)
if(f=='addFieldTplRow')return addFieldTplRow(x)
if(f=='editFieldTplRow')return editFieldTplRow(x)
if(f=='saveVehAnchor')return saveVehAnchor(x)
 if(f=='taskSearch'){view.taskQ=(x.q||'').trim();view.taskPg=1;render(true);return}
 if(f=='taskNew')return saveNewManualTask(x)
 if(f=='taskComplete')return completeTask(x.id,x.evidence||'')
 if(f=='taskAssign')return assignTask(x.id,x.assignee||'',x.assigneeRole||'')
 if(f=='taskDismiss')return dismissTask(x.id,x.reason||'')
 if(f=='dictAdd')return saveDictAdd(x)
 if(f=='saveDirCustomTpl')return saveDirCustomTemplate(x)
 if(f=='knowTplSave')return saveKnowTpl(x,e.target)
 if(f=='confirmDelFolder')return confirmDelFolder(x)
 if(f=='taskRuleSave')return saveTaskRuleEdit(x)
 if(f=='saveNodeKind')return saveNodeKind(x)
 if(f=='saveRelMethod')return saveRelMethod(x)
 if(f=='saveQuestionGenRule')return saveQuestionGenRule(x)
 if(f=='saveProjTpl')return saveProjectTemplate(x)
 if(f=='editProjTpl'){
  if(!isHQ())return toast('仅总部运营可编辑项目模板')
  const t=projectTemplatesAll().find(z=>z.id===x.id)
  if(!t)return toast('未找到项目模板')
  if(!x.name.trim())return toast('请填写模板名称')
  t.name=x.name.trim();t.desc=(x.desc||'').trim();t.goalMain=x.goalMain||t.goalMain
  t.goalBase=+x.goalBase||t.goalBase;t.goalTarget=+x.goalTarget||t.goalTarget
  save();closeModal();render(true);return toast('已更新项目模板')
 }
 if(f=='searchRuleSave')return saveSearchRule(x)
 if(f=='searchProbeTest')return runSingleSearchProbe(x.q)
 if(f=='coach')return submitCoach(x)
 if(f=='coachReply')return coachReply(x)
 if(f=='block')return saveBlock(x)
 if(f=='makeCourse')return makeCourse(x)
 if(f=='quiz')return quiz(x,new FormData(e.target))
 if(f=='search'){closeModal();search(x.q);return}
 if(f=='searchFollow'){const q=(x.q||'').trim();if(!q)return toast('请输入追问问题');if(view.ans)conversation=[view.ans];return ask(q,true)}
 if(f=='ask')ask(x.q,true)
 if(f=='words'){view.words=x.q;view.mgPg=1;view.accPg=1;render()}
 if(f=='editor')preflight()
 if(f=='feedback'){
  const t=submitTicket(x.kind,x.msg,x.id)
  if(!t)return
  closeModal()
  if(maySeePage('ticket')){
   nav('ticket',{sub:'blind'});toast('工单 #'+t.id+' 已提交至待维护工作台')
  }else{
   render(true)
   const slaDays=t.kind==='合规风险举报'?1:t.kind==='内容纠错'?3:(t.kind==='搜问盲区'||t.kind==='内容缺失')?7:5
   openModal('工单提交回执 · #'+t.id,`
    <div class="summary" style="margin-top:0">
     <div class="row wrap" style="gap:6px;margin-bottom:6px">${tag('已受理排队','teal')}${tag(t.kind,'blue')}<b>工单编号：#${t.id}</b></div>
     <p style="margin:4px 0 0;font-size:13px"><b>问题描述：</b>${esc(t.msg)}</p>
     <p class="muted" style="margin:6px 0 0;font-size:12.5px">已推送至 <b>${esc(t.assignee||'总部运营')}</b> 处理，预计响应时限 <b>${slaDays} 天</b>内（截止 ${esc(t.dueAt||'-')}）。处理进展将通过右上角消息铃铛同步提醒你。</p>
    </div>
    <div class="row spacing" style="justify-content:flex-end;margin-bottom:0">${btn('close','留在当前页','check','primary')}</div>
   `)
   toast('工单 #'+t.id+' 已提交，总部将在 '+slaDays+' 天内响应')
  }
 }
})
document.addEventListener('input',e=>{
 if(e.target.dataset.tsNoteInput==='1'){
  const key=e.target.getAttribute('data-ts-key')
  const stepId=e.target.getAttribute('data-ts-step')
  if(key&&stepId){
   if(!view.tsSessions)view.tsSessions={}
   if(!view.tsSessions[key])view.tsSessions[key]={q1:null,q2:null,focusStepId:null,doneSteps:{},skippedSteps:{},abnSteps:{},noteMap:{},rlChecked:{}}
   if(!view.tsSessions[key].noteMap)view.tsSessions[key].noteMap={}
   view.tsSessions[key].noteMap[stepId]=e.target.value
   const a=typeof findTsDocBySessionKey==='function'?findTsDocBySessionKey(key):view.data
   const ts=typeof getTsData==='function'?getTsData(a):(a?.troubleshoot||{steps:[]})
   const sess=view.tsSessions[key]
   const matched=typeof getTsMatchedSteps==='function'?getTsMatchedSteps(ts,sess.q1,sess.q2):(ts.steps||[])
   if(typeof buildTsTraceText==='function'){
    const liveTrace=buildTsTraceText(a,ts,sess,matched)
    document.querySelectorAll('.ts-trace-text').forEach(el=>{
     if(el.getAttribute('data-ts-trace-for')===key)el.textContent=liveTrace
    })
   }
  }
  return
 }
 if(e.target.dataset.tsEdField){
  const field=e.target.dataset.tsEdField
  if(!view.data)return
  if(!view.data.troubleshoot)view.data.troubleshoot={emergencyText:'',q1:null,q2:null,steps:[]}
  const ts=view.data.troubleshoot
  if(field==='emergencyText'){ts.emergencyText=e.target.value}
  else if(field==='q1Label'&&ts.q1){ts.q1.label=e.target.value}
  else if(field==='q2Label'&&ts.q2){ts.q2.label=e.target.value}
  else if(['title','script','why','altLabel','redlineText'].includes(field)){
   const stepId=e.target.getAttribute('data-ts-step')
   const step=(ts.steps||[]).find(s=>s.id===stepId)
   if(step)step[field]=e.target.value
  }
  dirty=true;view.data.hasUserModified=true
  if(typeof syncTroubleshootToDraft==='function')syncTroubleshootToDraft(view.data,true)
  if(typeof scheduleReadiness==='function')scheduleReadiness()
  return
 }
 if(e.target.dataset.k==='fieldDictQ'){
  if(e.isComposing||window.__imeComposing?.fieldDictQ)return
  const pos=e.target.selectionStart
  view.fieldDictQ=e.target.value
  render(true)
  const inp=document.querySelector('[data-k="fieldDictQ"]');if(inp){inp.focus();try{inp.setSelectionRange(pos,pos)}catch{}}
  return
 }
 if(e.target.dataset.k==='vehBaseBody'){
  if(e.isComposing||window.__imeComposing?.vehBaseBody)return
  if(typeof updateVehBaseMatchPreviewDom==='function')updateVehBaseMatchPreviewDom()
  return
 }
 if(e.target.dataset.aiDocQ==='1'&&typeof ensureKpAiGenState==='function'){
  if(e.isComposing)return
  const pos=e.target.selectionStart
  const st=ensureKpAiGenState()
  st.docQ=e.target.value;render(true)
  const inp=document.querySelector('[data-ai-doc-q="1"]');if(inp){inp.focus();try{inp.setSelectionRange(pos,pos)}catch{}}
  return
 }
 if(e.target.dataset.aiEdit&&typeof ensureKpAiGenState==='function'){
  const [uid,field,oi]=e.target.dataset.aiEdit.split(':')
  const d=ensureKpAiGenState().drafts.find(x=>x._uid===uid)
  if(d){
   if(field==='opt'&&oi!=null)d.opts[+oi]=e.target.value
   else if(field==='q'||field==='why')d[field]=e.target.value
  }
  return
 }
 if(e.target.dataset.kpParseRaw==='1'&&typeof ensureKpParseState==='function'){
  ensureKpParseState().raw=e.target.value;return
 }
 if(e.target.dataset.parseEdit&&typeof ensureKpParseState==='function'){
  const [uid,field]=e.target.dataset.parseEdit.split(':')
  const it=ensureKpParseState().items.find(x=>x._uid===uid)
  if(it&&field==='q'){it.q=e.target.value}
  return
 }
 if(e.target.dataset.k==='readHistQ'){
  if(e.isComposing||window.__imeComposing?.readHistQ)return
  if(view.readHistModal){view.readHistModal.q=e.target.value;view.readHistModal.pg=1;if(typeof renderReadHistoryModal==='function')renderReadHistoryModal(true)}
  return
 }
 if(e.target.dataset.k==='learnReadsQ'){
  if(e.isComposing||window.__imeComposing?.learnReadsQ)return
  view.learnReadsQ=e.target.value;view.learnReadsPg=1
  if(typeof refreshLearnReadsTab==='function')refreshLearnReadsTab(db.person)
  return
 }
 if(['learnerFilter','learnOpenQ','learnMisQ','learnCourseQ','kpMapQ','misQ'].includes(e.target.dataset.k)){
  const k=e.target.dataset.k
  if(e.isComposing||window.__imeComposing?.[k])return
  const pos=e.target.selectionStart
  view[k]=e.target.value
  if(k==='misQ')view.misPg=1
  if(k==='kpMapQ')view.kpDomainToggled={}
  render(true)
  const inp=document.querySelector(`[data-k="${k}"]`);if(inp){inp.focus();try{inp.setSelectionRange(pos,pos)}catch{}}
  return
 }
 if(e.target.dataset.k==='cmpPickerQ'){
  if(e.isComposing)return
  if(!view.cmpPicker)return
  const pos=e.target.selectionStart
  view.cmpPicker.q=e.target.value
  view.cmpPicker.series=''
  render(true)
  const inp=document.getElementById('cmpPickerSearch')
  if(inp){inp.focus();try{inp.setSelectionRange(pos,pos)}catch{}}
  return
 }
 if(e.target.dataset.k==='remPersonQ'){
  const form=e.target.closest('form')
  const q=norm(e.target.value),sel=form?.querySelector('[data-rem-person-sel]')
  if(sel){
   let firstVis=null
   ;[...sel.options].forEach(opt=>{const hit=!q||norm(opt.textContent).includes(q);opt.hidden=!hit;if(hit&&firstVis==null)firstVis=opt})
   if(sel.selectedOptions[0]?.hidden&&firstVis){
    sel.value=firstVis.value
    if(typeof remKpOptionsForPerson==='function'){
     const kpSel=form.querySelector('[data-rem-kp-sel]')
     const hint=form.querySelector('#remKpHint')
     const btnEl=form.querySelector('[data-rem-submit]')
     const info=remKpOptionsForPerson(sel.value)
     if(kpSel)kpSel.innerHTML=info.optionsHtml
     if(hint)hint.innerHTML=info.hintHtml
     if(btnEl)btnEl.disabled=info.count===0
    }
   }
  }
  return
 }
 if(e.target.dataset.k==='coachCaseStoreQ'){
  const q=norm(e.target.value),sel=e.target.closest('form')?.querySelector('select[name="storePick"]')
  if(sel){
   ;[...sel.options].forEach(opt=>{if(opt.value==='__custom__'){opt.hidden=false;return};opt.hidden=!!q&&!norm(opt.textContent).includes(q)})
  }
  return
 }
 if(e.target.dataset.k==='coachCustomStore'){
  const city=typeof storeCityInferred==='function'?storeCityInferred(e.target.value):''
  const citySel=e.target.closest('form')?.querySelector('select[name="city"]')||$('.modal select[name="city"]')
  if(city&&citySel){
   if(![...citySel.options].some(o=>o.value===city))citySel.add(new Option(city,city))
   citySel.value=city
  }
  return
 }
 if(e.target.dataset.k==='psFilter'){
  const q=norm(e.target.value),form=e.target.closest('form')
  form?.querySelectorAll('[data-ps-lbl]').forEach(lb=>{lb.hidden=!!q&&!String(lb.dataset.psLbl||'').includes(q)})
  return
 }
 if(e.target.dataset.k==='psRule'&&typeof pushScopeReachPreview==='function'){
  const form=e.target.closest('form'),bar=$('#psReachBar')
  if(form&&bar){const r=pushScopeReachPreview(form);bar.innerHTML=`实时预计命中：<b>${r.count}</b> 人 · <b>${r.stores}</b> 家门店（直营/授权按下方规则生效）`}
  return
 }
 if(e.target.dataset.k==='kbSelectFilter'||e.target.dataset.k==='roiOptFilter'||e.target.dataset.k==='corpusOptFilter'){
  if(e.isComposing)return
  const q=norm(e.target.value)
  const sel=e.target.dataset.target?e.target.closest('form')?.querySelector(`select[name="${e.target.dataset.target}"]`):e.target.nextElementSibling
  if(sel&&sel.tagName==='SELECT'){
   let firstVis=null
   ;[...sel.options].forEach(opt=>{
    const hay=norm((opt.dataset.q||'')+' '+opt.textContent)
    const hit=!q||hay.includes(q)||opt.value===''
    opt.hidden=!hit
    if(hit&&firstVis==null)firstVis=opt
   })
   if(sel.selectedOptions[0]?.hidden&&firstVis)sel.value=firstVis.value
  }
  return
 }
 if(e.target.dataset.k==='roiCheckFilter'){
  if(e.isComposing)return
  const q=norm(e.target.value)
  const grid=e.target.parentElement?.querySelector('.roi-check-grid')
  if(grid){
   grid.querySelectorAll('.roi-check-item').forEach(lb=>{
    const hay=norm((lb.dataset.q||'')+' '+lb.textContent)
    lb.hidden=!!q&&!hay.includes(q)
   })
  }
  return
 }
 if(e.target.dataset.k==='sgRule'&&typeof signoffReachPreview==='function'){
  const form=e.target.closest('form'),bar=$('#sgReachPreview')
  if(form&&bar){const r=signoffReachPreview(form);bar.innerHTML=typeof fmtSignoffReachText==='function'?fmtSignoffReachText(r):`实时预计命中：<b>${r.count}</b> 人 · <b>${r.stores}</b> 家门店`}
  return
 }
 if(e.target.dataset.k==='courseKpQ'){filterBuildCourseKpLabels(e.target.value);return}
 if(e.target.matches?.('form[data-f="addDiagQ"] [data-dq-opt-input]')){refreshDiagOptTextLabels(e.target.closest('form'));return}
 if(e.target.dataset.k==='rosterRule'){
  const bar=e.target.closest('.roster-rule-bar'),grid=bar?.parentElement?.querySelector('.member-grid')
  if(bar&&grid){
   const reg=bar.querySelector('[data-rf="region"]')?.value||'全部'
   const ch=bar.querySelector('[data-rf="channel"]')?.value||'全部'
   const st=bar.querySelector('[data-rf="storeType"]')?.value||'全部'
   const q=norm(bar.querySelector('[data-rf="q"]')?.value||'')
   grid.querySelectorAll('label[data-r-q]').forEach(lb=>{
    const ok=(reg==='全部'||lb.dataset.rReg===reg)&&(ch==='全部'||lb.dataset.rCh===ch)&&(st==='全部'||lb.dataset.rSt===st)&&(!q||String(lb.dataset.rQ||'').includes(q))
    lb.hidden=!ok
   })
   const total=grid.querySelectorAll('input[type="checkbox"]').length
   const sel=grid.querySelectorAll('input[type="checkbox"]:checked').length
   const stat=bar.querySelector('.roster-stat');if(stat)stat.innerHTML=`已选 <b>${sel}</b> / ${total} 人`
  }
  return
 }
 if(e.target.dataset.k==='clsOvQ'){
  if(e.isComposing||window.__imeComposing?.clsOvQ)return
  const pos=e.target.selectionStart
  view.clsOvQ=e.target.value;render(true)
  const inp=document.querySelector('[data-k="clsOvQ"]');if(inp){inp.focus();try{inp.setSelectionRange(pos,pos)}catch{}}
  return
 }
 if(e.target.dataset.k==='clsMgrQ'){
  if(e.isComposing||window.__imeComposing?.clsMgrQ)return
  const pid=e.target.dataset.clsPid||'',pos=e.target.selectionStart
  view.clsMgrQ=e.target.value;manageClassesModal(pid)
  const inp=document.querySelector('[data-k="clsMgrQ"]');if(inp){inp.focus();try{inp.setSelectionRange(pos,pos)}catch{}}
  return
 }
 if(e.target.dataset.k==='coachLogStore'){const dl=$('#coachTargetList'),chips=$('#coachStaffChips'),cur=$('.modal input[name="target"]')?.value||'';if(dl)dl.innerHTML=storeStaffOptionsHtml(e.target.value);if(chips)chips.innerHTML=storeStaffChipsHtml(e.target.value,cur);return}
 if(e.target.dataset.kppQ){
  const pid=e.target.dataset.kppQ,q=norm(e.target.value),pop=$('#kpp_'+pid)
  if(!pop)return
  pop.querySelectorAll('.kpp-opt').forEach(opt=>{const hit=!q||norm(opt.dataset.kppLabel||'').includes(q);opt.hidden=!hit})
  pop.querySelectorAll('.kpp-grp').forEach(grp=>{
   const any=[...grp.querySelectorAll('.kpp-opt')].some(opt=>!opt.hidden)
   grp.hidden=!any
  })
  return
 }
 if(e.target.dataset.casQ){
  const cid=e.target.dataset.casQ,q=norm(e.target.value),pop=$('#cas_'+cid)
  if(!pop)return
  if(q){
   pop.classList.add('is-searching')
   pop.querySelectorAll('.cas-pane').forEach(pane=>{
    let any=false
    pane.querySelectorAll('.cas-item').forEach(it=>{const hit=norm(it.dataset.casLabel||'').includes(q);it.hidden=!hit;if(hit)any=true})
    pane.hidden=!any
   })
  }else{
   pop.classList.remove('is-searching')
   pop.querySelectorAll('.cas-item').forEach(it=>{it.hidden=false})
   const actRow=pop.querySelector('.cas-grp-row.is-active')||pop.querySelector('.cas-grp-row')
   if(actRow){const [,gid]=actRow.dataset.casGrpRow.split(':');activateCascadeGroup(cid,gid)}
  }
  const w=pop.closest('.cas-wrap');if(w)positionCascadePop(pop,w)
  return
 }
 if(e.target.dataset.pfTplQ!=null){
  view.pfTplQ=e.target.value
  const wrap=e.target.closest('.pf-tpl-combo')
  if(wrap){
   const q=norm(e.target.value)
   wrap.querySelectorAll('.pf-tpl-group').forEach(grp=>{
    let any=false
    grp.querySelectorAll('.pf-tpl-opt').forEach(opt=>{const hit=!q||norm(opt.dataset.pfTplLabel||'').includes(q);opt.hidden=!hit;if(hit)any=true})
    grp.hidden=!any
   })
  }
  if(typeof pfPositionTplPop==='function')pfPositionTplPop()
  return
 }
 if(pfDraft&&e.target.dataset.pf&&['INPUT','TEXTAREA'].includes(e.target.tagName)&&e.target.type!=='checkbox'&&e.target.type!=='radio'){
  pfDraft[e.target.dataset.pf]=e.target.value;pfDraft._dirty=true
  if(['start','finishDays','finishTime'].includes(e.target.dataset.pf)){if(pfDraft.finishType==1)pfDraft.finishTime=addDays(pfDraft.start,+pfDraft.finishDays||0);if(typeof pfSyncDraftEnd==='function')pfSyncDraftEnd()}
  syncProjectLiveOverview();return
 }
 if(pfDraft&&e.target.dataset.pfModname!=null){pfDraft.modules[+e.target.dataset.pfModname].name=e.target.value;pfDraft.modDirty=true;pfDraft._dirty=true;return}
 if(pfDraft&&e.target.dataset.pfStage){
  const [si,prop]=e.target.dataset.pfStage.split(':');if(pfDraft.newbieStages?.[+si])pfDraft.newbieStages[+si][prop]=e.target.value;pfDraft._dirty=true;return
 }
 if(pfDraft&&e.target.dataset.pfNode&&['INPUT','TEXTAREA'].includes(e.target.tagName)&&e.target.type!=='checkbox'){
  const [mi,ni,prop]=e.target.dataset.pfNode.split(':');pfDraft.modules[+mi].nodes[+ni][prop]=e.target.value;if(prop!=='learnQ'&&prop!=='qFilter'&&prop!=='drillQ'){pfDraft.modDirty=true;pfDraft._dirty=true}
  if(['learnQ','qFilter','drillQ'].includes(prop)){const kind=prop==='learnQ'?'docs':prop==='qFilter'?'qs':'drills';pfPaintBoundedList(kind,mi,ni,e.target.value)}
  syncProjectLiveOverview();return
 }
 if(pfDraft&&e.target.dataset.pfListQ){
  const [kind,mi,ni]=e.target.dataset.pfListQ.split(':');const map={docs:'learnQ',qs:'qFilter',drills:'drillQ'},prop=map[kind]||'learnQ'
  const node=pfDraft.modules?.[+mi]?.nodes?.[+ni]
  if(node){node[prop]=e.target.value;pfDraft._dirty=true;pfPaintBoundedList(kind,mi,ni,e.target.value)}
  return
 }
 if(e.target.id=='lkSearch'&&linkerState){
  if(e.isComposing||window.__imeComposing?.lkSearch)return
  const pos=e.target.selectionStart
  linkerState.q=e.target.value;linkerState.pg=1;renderLinkerModal()
  const inp=$('#lkSearch');if(inp){inp.focus();try{inp.setSelectionRange(pos,pos)}catch{}}
  return
 }
 if(['lecQ','resQ','taskQ'].includes(e.target.dataset.k)){
  if(e.isComposing||window.__imeComposing?.[e.target.dataset.k])return
  const k=e.target.dataset.k,val=e.target.value,pos=e.target.selectionStart
  view[k]=val
  if(k==='taskQ')view.taskPg=1
  clearTimeout(window.__roiSearchTimer)
  window.__roiSearchTimer=setTimeout(()=>{
   render(true)
   const next=$(`[data-k="${k}"]`);if(next){next.focus();try{next.setSelectionRange(pos,pos)}catch{}}
  },150)
  return
 }
 if(e.target.name==='pfSummary'){
  const pv=$('#pfPreviewSum');if(pv)pv.textContent=e.target.value.trim()||'（将自动截取正文首段）'
  return
 }
 if(e.target.dataset.impNote!=null){
  const p=pages[+e.target.dataset.impNote]
  if(p){p.reviewNote=e.target.value;if(view.data)view.data.blocks=structuredClone(pages);dirty=true}
  return
 }
 if(e.target.closest('#editor')){
  dirty=true
  if(view.data)view.data.hasUserModified=true
  if(typeof scheduleReadiness==='function')scheduleReadiness()
  if(typeof scheduleRevBar==='function')scheduleRevBar()
 }
 if(e.target.id=='handoff'){task().note=e.target.value.trim();save()}
 if(e.target.dataset.k=='treeQ'||e.target.dataset.k=='kpTreeQ'||e.target.dataset.k=='cfgTreeQ'||e.target.dataset.k=='cfgTagQ'){
  if(e.isComposing||window.__treeImeComposing)return
  const k=e.target.dataset.k,val=e.target.value,pos=e.target.selectionStart
  view[k]=val
  clearTimeout(window.__treeSearchTimer)
  window.__treeSearchTimer=setTimeout(()=>{
   render(true)
   const next=$(`[data-k="${k}"]`);if(next){next.focus();try{next.setSelectionRange(pos,pos)}catch{}}
  },150)
 }
})
function refreshCascadeTrigger(cid){
 const wrap=document.querySelector(`.cas-wrap[data-cas-id="${cid}"]`),pop=$('#cas_'+cid)
 if(!wrap||!pop)return
 const checked=[...pop.querySelectorAll('input[data-cas-item]:checked')]
 pop.querySelectorAll('input[data-cas-all]').forEach(gBox=>{
  const gid=gBox.dataset.casAll.split(':')[1]
  const all=[...pop.querySelectorAll(`input[data-cas-item="${cid}:${gid}"]`)]
  const cnt=all.filter(x=>x.checked).length
  gBox.checked=all.length>0&&cnt===all.length
  gBox.indeterminate=cnt>0&&cnt<all.length
  const row=gBox.closest('.cas-grp-row')
  if(row){
   row.classList.toggle('has-sel',cnt>0)
   let cntEl=row.querySelector('.cas-grp-cnt')
   if(cnt>0){
    if(!cntEl){cntEl=document.createElement('em');cntEl.className='cas-grp-cnt';row.querySelector('.cas-arrow')?.before(cntEl)}
    cntEl.textContent=cnt+'/'+all.length
   }else if(cntEl)cntEl.remove()
  }
 })
 pop.querySelectorAll('.cas-item').forEach(it=>{
  const box=it.querySelector('input[data-cas-item]')
  it.classList.toggle('is-sel',!!box?.checked)
 })
 const pillsEl=wrap.querySelector('.cas-pills'),caretEl=wrap.querySelector('.cas-caret')
 const ph=wrap.dataset.casPh||'请选择…'
 if(pillsEl)pillsEl.innerHTML=checked.length?checked.map(x=>`<span class="cas-pill">${esc(x.closest('label')?.querySelector('.cas-item-txt')?.textContent||x.value)}<button type="button" data-cas-rm="${esc(cid)}:${esc(x.value)}" title="移除">×</button></span>`).join(''):`<span class="muted">${esc(ph)}</span>`
 if(caretEl)caretEl.innerHTML=(checked.length?`<em>${checked.length}</em>`:'')+ic('chevron-down',15)
}
document.addEventListener('change',e=>{
 const el=e.target,k=el.dataset.k,v=el.value
 if(el.dataset.tsUploadPhoto==='1'){
  const stepId=el.getAttribute('data-ts-step')
  const file=el.files?.[0]
  el.value=''
  if(!file)return
  if(file.size>25*1024*1024){toast('图片超过 25MB，请压缩后再上传');return}
  Promise.resolve().then(()=>photoSrc(file)).then(src=>{
   const step=view.data?.troubleshoot?.steps?.find(s=>s.id===stepId)
   if(step){
    step.media=step.media||[]
    step.media.push({kind:'image',title:file.name,src,desc:'本地图片'})
    dirty=true;view.data.hasUserModified=true
    if(typeof syncTroubleshootToDraft==='function')syncTroubleshootToDraft(view.data,true)
    render()
    toast('已上传并压缩图片')
   }
  }).catch(err=>toast(err?.message||'请选择 25 MB 内的 PNG、JPG、GIF 或 WebP 图片'))
  return
 }
 if(el.dataset.tsUploadVideo==='1'){
  const stepId=el.getAttribute('data-ts-step')
  const file=el.files?.[0]
  el.value=''
  if(!file)return
  if(!/^video\/(mp4|webm)$/i.test(file.type)&&!/\.(mp4|webm)$/i.test(file.name)){
   toast('仅支持 MP4 或 WebM 格式视频')
   return
  }
  if(file.size>8*1024*1024){
   toast('视频超过 8MB，请压缩后上传或改用视频链接')
   return
  }
  const reader=new FileReader()
  reader.onload=ev=>{
   const src=String(ev.target?.result||'')
   if(typeof isSafeTsVideoSrc!=='function'||!isSafeTsVideoSrc(src)){
    toast('视频超过 8MB，请压缩后上传或改用视频链接')
    return
   }
   const step=view.data?.troubleshoot?.steps?.find(s=>s.id===stepId)
   if(step){
    step.media=step.media||[]
    step.media.push({kind:'video',title:file.name,src,desc:'本地视频'})
    dirty=true;view.data.hasUserModified=true
    if(typeof syncTroubleshootToDraft==='function')syncTroubleshootToDraft(view.data,true)
    render()
    toast('已上传本地演示视频')
   }
  }
  reader.readAsDataURL(file)
  return
 }
 if(el.dataset.tsEdField){
  const field=el.dataset.tsEdField
  if(!view.data)return
  if(!view.data.troubleshoot)view.data.troubleshoot={emergencyText:'',q1:null,q2:null,steps:[]}
  const ts=view.data.troubleshoot
  const stepId=el.getAttribute('data-ts-step')
  const step=stepId?(ts.steps||[]).find(s=>s.id===stepId):null
  let needRender=false
  if(field==='emergencyText'){ts.emergencyText=v}
  else if(field==='q1Label'&&ts.q1){ts.q1.label=v;needRender=true}
  else if(field==='q2Label'&&ts.q2){ts.q2.label=v;needRender=true}
  else if(step){
   if(field==='scope'){
    const active=typeof getTsEdActiveFacet==='function'?getTsEdActiveFacet(ts):{q1:null,q2:null}
    step.scope=v
    if(v==='all'){step.q1=null;step.q2=null}
    else if(v==='all_q1'){step.q1=null;step.q2=ts.q2?(step.q2||active.q2):null}
    else{step.q1=ts.q1?(step.q1||active.q1):null;step.q2=ts.q2?(step.q2||active.q2):null}
    needRender=true
   }else if(field==='altAction'){
    step.altAction=v
    if(v==='jump'){
     const others=(ts.steps||[]).filter(o=>o.id!==step.id)
     if(others.length&&(!step.altTarget||!others.some(o=>o.id===step.altTarget)))step.altTarget=others[0].id
    }
    needRender=true
   }else if(field==='altTarget'){
    step.altTarget=v
   }else if(field==='redline'){
    step.redline=!!el.checked
    needRender=true
   }else if(['title','script','why','altLabel','redlineText'].includes(field)){
    step[field]=v
   }
  }
  dirty=true;view.data.hasUserModified=true
  if(typeof syncTroubleshootToDraft==='function')syncTroubleshootToDraft(view.data,true)
  if(needRender)render()
  else if(typeof scheduleReadiness==='function')scheduleReadiness()
  return
 }
 if(el.matches?.('input[name="vehicleTypes"]')){
  const form=el.closest('form')
  const boxes=form?[...form.querySelectorAll('input[name="vehicleTypes"]')]:[el]
  const allBox=boxes.find(b=>b.value==='all')
  if(el.value==='all'&&el.checked){boxes.forEach(b=>{if(b!==el)b.checked=false})}
  else if(el.value!=='all'&&el.checked&&allBox){allBox.checked=false}
  boxes.forEach(b=>b.closest('.fd-vt-chk')?.classList.toggle('is-on',b.checked))
  return
 }
 if(k==='diagQType'){const f0=el.closest('form');updateDiagQTypeUI(el.value,f0?.dataset.prevQtype||'');if(f0)f0.dataset.prevQtype=el.value;return}
 if(el.matches?.('form[data-f="addDiagQ"] select[name="ans"]')){syncDiagAnsFromSelect(el);return}
 if(el.matches?.('form[data-f="addDiagQ"] [data-diag-ans-chk]')){syncDiagAnsFromChecks(el.closest('form'));return}
 if(k==='courseKpQ'){filterBuildCourseKpLabels(el.value);return}
 if(el.name==='parentId'&&el.closest('form[data-f="saveDirRule"]')){autoSaveDirBase(el.closest('form').querySelector('[name="dirId"]')?.value||view.cfgDirId);return}
 if(k==='vehBasePt'){if(typeof updateVehBaseMatchPreviewDom==='function')updateVehBaseMatchPreviewDom();return}
 if(el.dataset.aiParam&&typeof ensureKpAiGenState==='function'){
  const st=ensureKpAiGenState()
  if(el.dataset.aiParam==='difficulty')st.difficulty=v
  else if(el.dataset.aiParam==='count')st.count=Math.max(1,Math.min(20,+v||4))
  return
 }
 if(el.dataset.parseEdit&&typeof ensureKpParseState==='function'){
  const [uid,field]=el.dataset.parseEdit.split(':')
  const it=ensureKpParseState().items.find(x=>x._uid===uid)
  if(it&&field==='kb'){it.kb=+v;it.v=doc(+v)?.v||it.v}
  return
 }
 if(el.dataset.planLive==='1'&&typeof updateLiveSchedulePreview==='function'){updateLiveSchedulePreview();return}
 if(k==='planRegion'){view.planRegion=v;render(true);return}
 if(k==='planStatus'){view.planStatus=v;render(true);return}
 if(k==='planConflictOnly'){view.planConflictOnly=el.checked;render(true);return}
 if(k==='prjAlertOnly'){view.prjAlertOnly=el.checked;view.prjPg=1;render(true);return}
 if(k==='statKpDomain'){view.statKpDomain=v;view.stKpPg=1;render(true);return}
 if(k==='tkSev'){view.tkSev=v;view.tkPg=1;render(true);return}
 if(['pubKp','tpPri','remSrc','remSt','drKp','taskPrio'].includes(k)){view[k]=v;view.pubPg=1;view.tpPg=1;view.remPg=1;view.drPg=1;view.taskPg=1;render(true);return}
 if(k==='lecRegion'||k==='lecLevel'||k==='lecStatus'||k==='lecQ'){view[k]=v;render(true);return}
 if(k==='resRegion'||k==='resStatus'||k==='resQ'){view[k]=v;render(true);return}
 if(el.dataset.baPick!=null){
  const eid=el.dataset.baPick
  if(view.enBatchProj!==(view.prjFilter||'')){view.enBatchProj=view.prjFilter||'';view.enBatchSel=[]}
  const set=new Set(view.enBatchSel||[])
  if(el.checked)set.add(eid);else set.delete(eid)
  view.enBatchSel=[...set];render(true);return
 }
 if(el.dataset.baAll!=null){
  const ids=String(el.dataset.baAll||'').split(',').filter(Boolean)
  if(view.enBatchProj!==(view.prjFilter||'')){view.enBatchProj=view.prjFilter||'';view.enBatchSel=[]}
  const set=new Set(view.enBatchSel||[])
  ids.forEach(id=>el.checked?set.add(id):set.delete(id))
  view.enBatchSel=[...set];render(true);return
 }
 if(el.dataset.baTarget!==undefined){if(batchAssignState){batchAssignState.target=v;renderBatchAssignModal()}return}
 if(el.dataset.baManual!==undefined){if(batchAssignState){batchAssignState.manual=batchAssignState.manual||{};batchAssignState.manual[el.dataset.baManual]=v;renderBatchAssignModal()}return}
 if(k==='scopeRegion'){view.regScope=v;view.statRegion='';view.statProvince='';view.statStore='';view.stProvPg=1;view.stStorePg=1;view.stPplPg=1;view.enPg=1;view.remPg=1;view.trPg=1;return render(true)}
 if(k==='scopeChannel'||k==='scopeStoreType'){view[k]=v;view.statRegion='';view.statProvince='';view.statStore='';view.stProvPg=1;view.stStorePg=1;view.stPplPg=1;return render(true)}
 if(k==='mgrActiveStore'){view.mgrActiveStore=v;return render(true)}
 if(k==='docReadProvince'||k==='docReadStore'||k==='docReadPos'||k==='docReadChannel'||k==='docReadStoreType'||k==='docReadSort'){
  view[k]=v
  if(k==='docReadProvince')view.docReadStore='全部'
  view.drProvPg=1;view.drStorePg=1;view.drReadPg=1;view.drUnreadPg=1
  if(typeof refreshDocReadDrawer==='function')refreshDocReadDrawer()
  return
 }
 if(k==='psRule'&&typeof pushScopeReachPreview==='function'){
  const form=el.closest('form'),bar=$('#psReachBar')
  if(form&&bar){const r=pushScopeReachPreview(form);bar.innerHTML=`实时预计命中：<b>${r.count}</b> 人 · <b>${r.stores}</b> 家门店（直营/授权按下方规则生效）`}
  return
 }
 if(k==='remPersonChange'){
  const form=el.closest('form')
  if(form&&typeof remKpOptionsForPerson==='function'){
   const kpSel=form.querySelector('[data-rem-kp-sel]')
   const hint=form.querySelector('#remKpHint')
   const btnEl=form.querySelector('[data-rem-submit]')
   const info=remKpOptionsForPerson(el.value)
   if(kpSel)kpSel.innerHTML=info.optionsHtml
   if(hint)hint.innerHTML=info.hintHtml
   if(btnEl)btnEl.disabled=info.count===0
  }
  return
 }
 if(k==='sgRule'&&typeof signoffReachPreview==='function'){
  const form=el.closest('form'),bar=$('#sgReachPreview')
  if(form&&bar){const r=signoffReachPreview(form);bar.innerHTML=typeof fmtSignoffReachText==='function'?fmtSignoffReachText(r):`实时预计命中：<b>${r.count}</b> 人 · <b>${r.stores}</b> 家门店`}
  return
 }
 if(k==='rosterRule'){
  const bar=el.closest('.roster-rule-bar'),grid=bar?.parentElement?.querySelector('.member-grid')
  if(bar&&grid){
   const reg=bar.querySelector('[data-rf="region"]')?.value||'全部'
   const ch=bar.querySelector('[data-rf="channel"]')?.value||'全部'
   const st=bar.querySelector('[data-rf="storeType"]')?.value||'全部'
   const q=norm(bar.querySelector('[data-rf="q"]')?.value||'')
   grid.querySelectorAll('label[data-r-q]').forEach(lb=>{
    const ok=(reg==='全部'||lb.dataset.rReg===reg)&&(ch==='全部'||lb.dataset.rCh===ch)&&(st==='全部'||lb.dataset.rSt===st)&&(!q||String(lb.dataset.rQ||'').includes(q))
    lb.hidden=!ok
   })
  }
  return
 }
 if(k==='clsOvFullOnly'){view.clsOvFullOnly=el.checked;return render(true)}
 if(k==='clsMgrFullOnly'){view.clsMgrFullOnly=el.checked;return manageClassesModal(el.dataset.clsPid||'')}
 if(k==='baUnmatchedOnly'){if(batchAssignState){batchAssignState.unmatchedOnly=el.checked;renderBatchAssignModal()}return}
 if(k==='calRegion'||k==='calProvince'||k==='calChannel'||k==='calStoreType'){view[k]=v;view.calPg=1;return render(true)}
 if(k==='calOverOnly'){view.calOverOnly=el.checked;view.calPg=1;return render(true)}
 if(k==='sigUrgent'){view.sigUrgent=v;view.sigPg=1;return render(true)}
 if(k==='chStore'||k==='chStatus'){view[k]=v;view.chPg=1;return render(true)}
 if(k==='caseRegion'||k==='caseProvince'||k==='caseChannel'||k==='caseStoreType'){view[k]=/^全部(大区|省份)$/.test(v)?'全部':v;view.casePg=1;return render(true)}
 if(k==='statProvince'){view.statProvince=v;view.statStore='';view.stStorePg=1;view.stPplPg=1;return render(true)}
 // D3：切换大区时同步清空省份 / 门店残留筛选，避免跨区残留形成假死 0 行空表
 if(k==='statRegion'){view.statRegion=v;view.statProvince='';view.statStore='';view.stStorePg=1;view.stPplPg=1;return render(true)}
 if(k==='statRange'||k==='statStore'||k==='statPos'||k==='statChannel'||k==='statStoreType'){view[k]=v;view.stProvPg=1;view.stStorePg=1;view.stPplPg=1;return render(true)}
 if(k==='statBehindOnly'){view.statBehindOnly=el.checked;view.stStorePg=1;return render(true)}
 if(k==='statPplCare'){view.statPplCare=el.checked;view.stPplPg=1;return render(true)}
 if(String(k).endsWith('PgSize')&&String(k).startsWith('dr')){
  view[k]=+v;view[k.replace(/Size$/,'')]=1
  if(typeof refreshDocReadDrawer==='function')refreshDocReadDrawer()
  return
 }
 if(k==='vehCopyFromTrim'){const src=el.value;if(src)copyTrimConfigFrom(el.dataset.car||view.modelId,el.dataset.trim||'',src);return}
 if(el.dataset.vehCell){const [mn,tn,key]=el.dataset.vehCell.split('|');updateVehSpecCell(mn,tn,key,el.value,false);return}
 if(el.dataset.vehSt){const [mn,tn,key]=el.dataset.vehSt.split('|');updateVehSpecCell(mn,tn,key,el.value,true);return}
 if(k==='wizPt'){
  view._wizPt=v
  const ptMap={bev:'纯电标准参数模板（v1）',erev:'增程标准参数模板（v1）',ice:'燃油标准参数模板（v1）'}
  const hint=$('#wizPtHint');if(hint)hint.textContent=`将自动加载「${ptMap[v]||ptMap.bev}」`
  el.closest('.veh-pt-cards')?.querySelectorAll('.veh-pt-card').forEach(c=>c.classList.toggle('on',c.querySelector('input')?.checked))
  return
 }
 if(k==='cmpBarChk'){
  const mn=el.dataset.model,tn=el.dataset.trim||''
  view.cmpBar=view.cmpBar||[]
  const idx=view.cmpBar.findIndex(it=>it.model===mn)
  if(el.checked){
   if(idx<0){
    if(view.cmpBar.length>=4){el.checked=false;return toast('最多同屏对比 4 款车型')}
    view.cmpBar.push({model:mn,trim:tn})
   }
  }else if(idx>=0)view.cmpBar.splice(idx,1)
  return render(true)
 }
 if(k==='cmpBarTrim'){const i=+el.dataset.idx;if(view.cmpBar?.[i])view.cmpBar[i].trim=v;return render(true)}
 if(k==='vehFocusTrimPick'){setFocus(+v);toast('已切换当前接待车型');return render(true)}
 if(k==='aiPickTrims'){if(view.vehDrawer?.mode==='aiExtract')view.vehDrawer.pickTrims=el.checked;return}
 if(k==='aiPickTrimRow'){if(view.vehDrawer?.mode==='aiExtract'&&Array.isArray(view.vehDrawer.pickTrimRows))view.vehDrawer.pickTrimRows[+el.dataset.idx]=el.checked;return}
 if(k==='aiPickFld'){if(view.vehDrawer?.mode==='aiExtract'&&Array.isArray(view.vehDrawer.pickFields))view.vehDrawer.pickFields[+el.dataset.idx]=el.checked;return}
 if(k==='aiPickHl'){if(view.vehDrawer?.mode==='aiExtract'&&Array.isArray(view.vehDrawer.pickHighlights))view.vehDrawer.pickHighlights[+el.dataset.idx]=el.checked;return}
 if(k==='aiPickRl'){if(view.vehDrawer?.mode==='aiExtract'&&Array.isArray(view.vehDrawer.pickRules))view.vehDrawer.pickRules[+el.dataset.idx]=el.checked;return}
 if(k==='compAiFile'){
  const file=el.files?.[0]
  if(!file)return
  const reader=new FileReader()
  reader.onload=()=>{
   const ta=$('#compAiRaw')
   if(ta)ta.value=String(reader.result||'')
   if(compModalState)compModalState.sourceFile=file.name
   toast('已读取文件：'+file.name+'，点击「AI 智能提取候选」进入二次确认')
  }
  reader.readAsText(file)
  return
 }
 if(k==='vehCfgFile'){
  const file=el.files?.[0],carName=el.dataset.car
  if(!file||!carName)return
  const reader=new FileReader()
  reader.onload=()=>{
   const ta=document.querySelector('form[data-f="parseVehConfigSheet"] textarea[name="raw"]')
   const fn=document.querySelector('form[data-f="parseVehConfigSheet"] input[name="fileName"]')
   if(ta)ta.value=String(reader.result||'')
   if(fn)fn.value=file.name
   toast('已读取配置文件：'+file.name+'，点击「解析配置表并预览候选」继续')
  }
  reader.readAsText(file)
  return
 }
 if(el.dataset.aChange==='autoSaveDirRule'){
  const form=el.closest('form[data-f=saveDirRule]')
  if(form)return saveDirRule(Object.fromEntries(new FormData(form)))
 }
 if(k==='orgPosType'){view.orgPosType=v;view.orgPosPg=1;return render(true)}
 if(el.id==='pvActor'){pvState.actor=v;return renderUnifiedPreviewModal()}
 if(el.id==='pvShowHidden'){pvState.showHidden=el.checked;return renderUnifiedPreviewModal()}
 if(el.id==='pvProbeActor'){pvState.probeActor=v;pvState.probeQ=$('#pvProbeQ')?.value||'';return runUnifiedProbe()}
 if(e.target.name==='swMode'&&switchTypeState){
  switchTypeState.mode=v;return renderSwitchTypeModal()
 }
 if(e.target.dataset.swMap!=null&&switchTypeState){
  const m=switchTypeState.mappings[+e.target.dataset.swMap]
  if(m)m.targetLabel=v
  return renderSwitchTypeModal()
 }
 if(el.dataset.k==='newExtraChk'&&newModalState){
  const checked=el.checked
  newModalState.manualPickedExtras=true
  if(checked)newModalState.quickExtras=[...new Set([...(newModalState.quickExtras||[]),v])]
  else newModalState.quickExtras=(newModalState.quickExtras||[]).filter(x=>x!==v)
  el.closest('.new-extra-chip')?.classList.toggle('on',checked)
  return
 }
 if(el.dataset.k==='newSceneChk'&&newModalState){
  const checked=el.checked
  if(checked)newModalState.scenes=[...new Set([...(newModalState.scenes||[]),v])]
  else newModalState.scenes=(newModalState.scenes||[]).filter(x=>x!==v)
  el.closest('.new-extra-chip')?.classList.toggle('on',checked)
  const btnEl=$('[data-a="startNewDoc"]')
  if(btnEl)btnEl.disabled=!((newModalState.mode==='manual'||newModalState.parsedBlocks.length>0)&&(newModalState.scenes||[]).length>0)
  return
 }
 if(el.dataset.k==='editSceneChk'){
  const form=$('#editor')
  const checkedScenes=form?KNOWLEDGE_SCENES.filter(s=>form.querySelector(`input[name="scene_${s.id}"]`)?.checked).map(s=>s.id):[]
  if(view.data){view.data.scenes=checkedScenes;view.data.hasUserModified=true}
  if($('#edMetaSceneText'))$('#edMetaSceneText').textContent=scenesLabelText({scenes:checkedScenes})
  if($('#sceneTip'))$('#sceneTip').textContent=checkedScenes.includes('ai')?'勾选「一线 AI 搜问」后可被 AI 召回':'未勾选「一线 AI 搜问」：仅用于前台专题/学堂，不进入日常 AI 搜问'
  dirty=true
  if(typeof scheduleReadiness==='function')scheduleReadiness(true)
  return
 }
 if(el.dataset.casAll){
  const [cid,gid]=el.dataset.casAll.split(':'),pop=$('#cas_'+cid)
  if(cid==='edCars'&&el.checked){
   if(gid==='all')pop?.querySelectorAll('input[data-cas-item]').forEach(b=>{if(b.value!=='全车系')b.checked=false})
   else{const allB=pop?.querySelector('input[data-cas-item][value="全车系"]');if(allB)allB.checked=false}
  }
  pop?.querySelectorAll(`input[data-cas-item="${cid}:${gid}"]`).forEach(box=>{box.checked=el.checked})
  refreshCascadeTrigger(cid)
  syncCascadeBoundState(cid,pop)
  return
 }
 if(el.dataset.casItem){
  const [cid]=el.dataset.casItem.split(':'),pop=$('#cas_'+cid)
  if(cid==='edCars'){
   if(v==='全车系'&&el.checked)pop.querySelectorAll('input[data-cas-item]').forEach(b=>{if(b.value!=='全车系')b.checked=false})
   else if(v!=='全车系'&&el.checked){const allB=pop.querySelector('input[data-cas-item][value="全车系"]');if(allB)allB.checked=false}
  }
  refreshCascadeTrigger(cid)
  syncCascadeBoundState(cid,pop)
  return
 }
 if(pfDraft){
  if(el.dataset.pfTopic){
   const tp=(db.topicsPool||[]).find(x=>x.id==v);pfDraft.topicId=v
   if(tp){
    pfDraft.name=tp.title;pfDraft.kps=[tp.kp];pfDraft.positions=[...tp.positions]
    const nums=String(tp.metric||'').match(/\d+(?:\.\d+)?/g)||[]
    const label=String(tp.metric||'').split(/\s+/)[0].replace(/\d+(?:\.\d+)?%?/g,'').trim()
    pfDraft.goalMain=label||pfDraft.goalMain
    if(nums.length>=2){pfDraft.goalBase=+nums[0];pfDraft.goalTarget=+nums[1]}
    else if(nums.length===1){pfDraft.goalTarget=+nums[0]}
   }
   pfDraft._dirty=true;render(true);return
  }
  if(el.dataset.pf){pfDraft[el.dataset.pf]=el.type==='checkbox'?el.checked:el.dataset.pf=='finishType'?+v:v;if(el.dataset.pf==='areaNationwide'&&el.checked){pfDraft.regions=[...REGION_LIST];pfDraft.stores=[]}pfDraft._dirty=true;if(['finishType','finishDays','finishTime','start'].includes(el.dataset.pf)){if(pfDraft.finishType==1)pfDraft.finishTime=addDays(pfDraft.start,+pfDraft.finishDays||0);if(typeof pfSyncDraftEnd==='function')pfSyncDraftEnd()}if(el.tagName==='SELECT'||el.type==='checkbox'||el.type==='radio'||el.type==='date')render(true);return}
  if(el.dataset.pfReg){const r=el.dataset.pfReg;pfDraft.regions=el.checked?[...new Set([...pfDraft.regions,r])]:pfDraft.regions.filter(x=>x!=r);pfDraft.areaNationwide=false;pfDraft._dirty=true;render(true);return}
  if(el.dataset.pfStore){const st=el.dataset.pfStore;pfDraft.stores=el.checked?[...new Set([...(pfDraft.stores||[]),st])]:(pfDraft.stores||[]).filter(x=>x!=st);pfDraft._dirty=true;render(true);return}
  if(el.dataset.pfAux){const a=el.dataset.pfAux;pfDraft.goalAux=el.checked?[...new Set([...pfDraft.goalAux,a])]:pfDraft.goalAux.filter(x=>x!=a);pfDraft._dirty=true;render(true);return}
  if(el.dataset.pfKp){const kid=el.dataset.pfKp;pfDraft.kps=el.checked?[...new Set([...pfDraft.kps,kid])]:pfDraft.kps.filter(x=>x!=kid);pfDraft._dirty=true;render(true);return}
  if(el.dataset.pfGray!=null){pfDraft.grayOn=el.dataset.pfGray=='1';pfDraft._dirty=true;render(true);return}
  if(el.dataset.pfNode){
   const [mi,ni,prop]=el.dataset.pfNode.split(':')
   const node=pfDraft.modules[+mi].nodes[+ni]
   if(prop==='classPlanMode'){
    node.classPlanMode=v==='after_signup'?'after_signup':'preset'
    if(node.classPlanMode==='after_signup'){node.classesText='';node.classPub=false}
    else if(!String(node.classesText||'').trim()){node.classesText='华东 1 班（上海静安）\n华北 1 班（北京朝阳）'}
    pfDraft.modDirty=true;pfDraft._dirty=true;render(true);return
   }
   node[prop]=el.type==='checkbox'?el.checked:v
   if(prop!=='learnQ'&&prop!=='qFilter'){pfDraft.modDirty=true;pfDraft._dirty=true}
   if(el.tagName==='SELECT'||el.type==='checkbox'||prop==='learnQ'||prop==='qFilter')render(true)
   return
  }
 }
 if(linkerState){
  if(el.dataset.lkToggle){const id=el.dataset.lkToggle;if(el.checked)linkerState.selected.add(id);else linkerState.selected.delete(id);renderLinkerModal();return}
  if(el.id=='lkFilter'){linkerState.filter=v;linkerState.pg=1;renderLinkerModal();return}
  if(el.id=='lkUnbound'){linkerState.onlyUnbound=el.checked;linkerState.pg=1;renderLinkerModal();return}
 }
 if(el.closest('#editor')&&!k&&['folder','start','end','ref','owner','title','answer'].includes(el.name)){
  if(el.name==='folder'&&el.value&&!canEditDir(el.value,whoAmI())){
   toast('当前岗位不在目标目录编写与维护范围内，无法迁入该目录')
   el.value=view.data?.folder||''
   return false
  }
  dirty=true;if(view.data){view.data.hasUserModified=true;if(el.name==='folder')view.data.folder=el.value}
  if(['start','end','ref'].includes(el.name)){view.data=getDraft();const strip=$('.ed-meta-chips');if(strip){render(true);return}}
  if(typeof scheduleReadiness==='function')scheduleReadiness(true)
  if(typeof scheduleRevBar==='function')scheduleRevBar()
  return
 }
 if(el.dataset.checkNote){const [cid,ck]=el.dataset.checkNote.split('|'),c=(db.storeCases||[]).find(x=>x.id===cid);if(c){c.checks||={};c.checks[ck]||={bad:true,note:''};c.checks[ck].note=el.value.trim();save();toast('已保存异常说明')}return}
 if(k==='editTagPathChk'){
  if(view.data){
   view.data=getDraft()
   view.data.tagPaths=[...el.closest('#editor').querySelectorAll('input[name="tagPathPick"]:checked')].map(x=>x.value)
   view.data.hasUserModified=true
  }
  dirty=true;render(true)
  return
 }
 if(k==='tagPath'){view.tagPath=v;view.libPg=1;view.mgPg=1;render(true);return}
 if(!k)return
 if(k==='commodityPick'){view._wizSpu=v;if(typeof updateCommodityPreviewDom==='function')updateCommodityPreviewDom(v);return}
 if(k==='commoditySearch'){view._wizSearch=v;if(typeof filterCommoditySelectDom==='function')filterCommoditySelectDom(v);return}
 if(k==='coachLogStore'){const dl=$('#coachTargetList'),chips=$('#coachStaffChips'),cur=$('.modal input[name="target"]')?.value||'';if(dl)dl.innerHTML=storeStaffOptionsHtml(v);if(chips)chips.innerHTML=storeStaffChipsHtml(v,cur);return}
 if(['caseCity','caseOwner','caseAlert'].includes(k)){view[k]=/^全部(城市|老师|状态)$/.test(v)?'全部':v;view.casePg=1;return render(true)}
 if(k=='coachCat'){const isCap=v==='能力与话术',kpW=$('#coachKpWrap'),tagW=$('#coachTagWrap'),tagSel=$('#coachTagSel');if(kpW)kpW.hidden=!isCap;if(tagW)tagW.hidden=isCap;if(tagSel&&!isCap){const list=COACH_OPS_TAGS[v]||COACH_OPS_TAGS['运营与合规'];tagSel.innerHTML=list.map(t=>`<option value="${esc(t)}">${esc(t)}</option>`).join('')}return}
 if(k=='coachKp'){const subSel=$('#coachSubSel');if(subSel)subSel.innerHTML=kpSubOptionsHtml(v);return}
 if(k==='coachCaseStorePick'){
  const cw=$('#coachCustomStoreWrap'),dw=$('#coachDupWarn'),citySel=$('.modal select[name="city"]')
  if(cw)cw.hidden=v!=='__custom__'
  const dup=v!=='__custom__'?(db.storeCases||[]).find(c=>c.store===v&&c.stage!=='已结项'):null
  if(dw){
   dw.hidden=!dup
   if(dup)dw.innerHTML=`<div class="between wrap" style="gap:8px"><span>⚠️ <b>${esc(dup.store)}</b> 已有在途辅导档案（${esc(dup.id)} · ${esc(dup.stage)}），建议直接进入原档案避免重复建档。</span>${btn('openCoachCase','一键进入现有档案 →','','light slim',dup.id)}</div>`
  }
  const inferredCity=v!=='__custom__'&&typeof storeCityInferred==='function'?storeCityInferred(v):''
  const hitCity=inferredCity||people.find(p=>p[2]===v)?.[3]
  if(citySel&&hitCity){
   if(![...citySel.options].some(o=>o.value===hitCity))citySel.add(new Option(hitCity,hitCity))
   citySel.value=hitCity
  }
  return
 }
 if(k==='weakKpPick'){const subSel=$('#weakSubSel');if(subSel)subSel.innerHTML=kpSubOptionsHtml(v);return}
 if(k==='taskType'){view.taskType=v;view.taskPg=1;return render(true)}
 if(k==='searchRuleTier'){const bi=el.form?.querySelector('input[name="boost"]');if(bi)bi.value=v;return}
 if(k=='signSource')return changeSignSource(el)
 if(k=='verCmp'){view.verL=+($('#verCmpL')?.value??1);view.verR=+($('#verCmpR')?.value??0);return versions(+el.dataset.v)}
 if(k=='aclTier'){
  const parsed=parseAclValue(v)
  const f=$('#editor')
  if(f){
   const sc=f.querySelector('input[name="scope"]'),io=f.querySelector('input[name="internalOnly"]')
   if(sc)sc.value=parsed.scope
   if(io)io.value=parsed.internalOnly?'1':''
  }
  const cBox=$('#customPosBox')
  if(cBox)cBox.hidden=v!=='custom_pos'
  if(view.data){
   view.data._aclTierTouched=true
   view.data.restrictPositions=!!parsed.restrictPositions
   if(!parsed.restrictPositions)view.data.positions=positionsForAcl(v,getEditorPositionsLive())
   else view.data.positions=getEditorPositionsLive()
  }
  const livePos=v==='custom_pos'?getEditorPositionsLive():positionsForAcl(v,[])
  if($('#scopeTip'))$('#scopeTip').textContent=aclTip(v)
  syncEditorAclMeta(v,livePos)
  dirty=true;if(view.data)view.data.hasUserModified=true;refreshList()
  if(typeof scheduleReadiness==='function')scheduleReadiness(true)
  if(typeof scheduleRevBar==='function')scheduleRevBar()
  return
 }
 if(k=='scope'){refreshList();if($('#scopeTip'))$('#scopeTip').textContent=scopeTip(v);return}
 if(k=='reviewCycleEdit'){
  if(view.data){view.data.reviewCycle=+v;view.data.reviewCycleEdited=true;view.data.hasUserModified=true}
  dirty=true;render(true);return
 }
 if(k=='switchTplSelect'){return handleSwitchKnowledgeType(v)}
 if(k=='editAuthority'){
  const meta=AUTHORITY_LEVELS.find(x=>x.id===v)||AUTHORITY_LEVELS[1]
  if(view.data){view.data.authority=v;view.data.hasUserModified=true}
  if($('#authTip'))$('#authTip').textContent=meta.tip
  if($('#edMetaAuthText'))$('#edMetaAuthText').textContent=meta.label
  const refReq=typeof isRefRequired==='function'?isRefRequired(view.data):v==='official'
  const impSrc=typeof hasImportSource==='function'?hasImportSource(view.data):false
  if($('#refLabel'))$('#refLabel').textContent='依据来源'+(refReq?' *':'')
  if($('#refTip'))$('#refTip').textContent=impSrc?'已复用顶部原件来源，可按需补充备注':(refReq?'请填发文公告号 / 归口部门 / 原创制定':'选填；原创经验可留空或填归口部门')
  dirty=true
  if(typeof scheduleReadiness==='function')scheduleReadiness(true)
  return
 }
 if(k=='editCar'){
  const form=$('#editor')
  if(v=='全车系'&&el.checked)CAR_OPTIONS.slice(1).forEach(c=>{const box=form.querySelector(`input[name="car_${c}"]`);if(box)box.checked=false})
  else if(v!='全车系'&&el.checked){const allBox=form.querySelector('input[name="car_全车系"]');if(allBox)allBox.checked=false}
  dirty=true;return
 }
 if(k=='bulkAll'){
  $$('[data-k="bulkOne"]').forEach(box=>{const bid=+box.value;if(el.checked)bulkSelected.add(bid);else bulkSelected.delete(bid)})
  render(true);return
 }
 if(k=='bulkOne'){const bid=+v;if(el.checked)bulkSelected.add(bid);else bulkSelected.delete(bid);render(true);return}
 if(k=='treeQ'||k=='kpTreeQ')return
 if(k.endsWith('Size')){view[k]=+v;view[k.replace('Size','')]=1;render(true);return}
 if(k=='useAi'){db.cfg.useAi=el.checked;save();render(true);return}
 if(k=='tpSrc'){view.tpSrc=v;view.tpPg=1;return render(true)}
 if(k=='vehCloneSrc'){
  const src=(db.vehicles||[]).find(x=>x.name===v),form=$('#vehWizardForm')
  if(src&&form){
   const set=(n,val)=>{const inp=form.elements[n];if(inp)inp.value=val||''}
   set('bodyType',src.bodyType);set('tagline',src.tagline);set('targetUsers',src.targetUsers)
   set('redline',src.sales?.redline);set('trimsText',formatTrimsText(src.trims))
   set('highlights',src.sales?.highlights);set('optionNotes',src.sales?.optionNotes)
   set('objText',formatObjectionsText(src.sales?.objections))
   set('powerArch',src.power?.arch);set('smartAdas',src.smart?.adas)
   set('serviceParts',src.service?.partsNote)
   let hid=form.elements['_cloneFrom']
   if(!hid){hid=document.createElement('input');hid.type='hidden';hid.name='_cloneFrom';form.append(hid)}
   hid.value=src.name
   toast('已继承「'+src.name+'」的版型与基础维度，请填写新车名与差异项')
  }
  return
 }
 if(k=='focusCar'){setFocus(el.selectedIndex-1);toast('已更新接待车型')}
 else if(k=='person'&&(isHQ()||isManager()||isRegional())){
  const idx=+el.value,p=people[idx]
  if(p&&(isHQ()||(isManager()&&p[2]===managerStore())||(isRegional()&&(typeof learnerInRegion==='function'?learnerInRegion(idx):personInScope(idx))))){db.person=idx;view.evalIssueUi=null;view.kpDomainToggled={};view.misPg=1;view.misKp='all';view.learnReadsQ='';view.learnReadsSrc='all';view.learnReadsPg=1;save()}
  else el.value=String(db.person)
 }
 else if(k==='misKp'){view.misKp=v||'all';view.misPg=1;return render(true)}
 else if(k=='courseDoc'){const a=doc(v);$('#courseRoster').innerHTML=rosterFields(a);el.form.elements.role.value=a.scope=='tech'?'技术专员':a.scope=='support'?'客服专员':a.positions?.[0]||'全员';$('#sampleSource').innerHTML=esc(a.answer)+'<p>'+esc((a.steps||[]).join('　'))+'</p>';el.form.elements.title.value=a.title;el.form.elements.verified.checked=false;return}
 else if(k=='step')toggle(task().done,+v)
 else if(k=='car'){task().model=v;save()}
 else if(k=='cmpCol'){const cols=comparisonCols();cols[+el.dataset.col]=String(el.value).startsWith('cmp:')?String(el.value):+el.value;view.cmpCols=cols}
 else if(k=='compTargetFilter'){view.compTargetFilter=v;return render(true)}
 else if(k=='compStatusFilter'){view.compStatusFilter=v;return render(true)}
 else if(k=='compFreshFilter'){view.compFreshFilter=v;return render(true)}
 else if(k=='diff')view.diff=el.checked
else if(k=='hideEmpty')view.hideEmpty=el.checked
 else if(k=='l'||k=='r'){
  const i=el.selectedIndex,[l,r]=comparisonIds()
  if(k=='l'&&i==r)view.r=l
  if(k=='r'&&i==l)view.l=r
  view[k]=i
 }else if(k=='aiM'||k=='area'){
  ctx[k=='aiM'?'m':'area']=v;conversation=[]
  if(view.p==='search'&&view.q){
   const effM=(ctx.m&&ctx.m!='全部车型')?ctx.m:(focusCar()?.[0]||'全部车型')
   view.ans=resolveAnswer(view.q,{m:effM,area:ctx.area})
   view.srPg=1
  }
 }
 else if(el.tagName==='SELECT'&&['prjStatus','prjType','prjMode','prjFilter'].includes(k)){
  view[k]=v
  if(k==='prjFilter'){view.enQ='';view.enClsFilter='all';view.enBatchSel=[];view.enBatchProj=v}
  if(k==='prjStatus'||k==='prjType'||k==='prjMode')view.prjPg=1
  return render(true)
 }
 else if(k==='readHistQ'||k==='learnReadsQ')return
 else if(k==='readHistSrc'){if(view.readHistModal){view.readHistModal.src=v||'all';view.readHistModal.pg=1;if(typeof renderReadHistoryModal==='function')renderReadHistoryModal(true)}return}
 else if(k==='learnReadsSrc'){view.learnReadsSrc=v||'all';view.learnReadsPg=1;if(typeof refreshLearnReadsTab==='function')refreshLearnReadsTab(db.person);return}
 else if(['tplFilter','gran','sceneFilter','m','pos','type','tagPath'].includes(k)){view[k]=v;view.mgPg=1;view.libPg=1}
 else view[k]=v
 render(true)
})
document.addEventListener('keydown',e=>{
 if(modal&&$('#newKnowledgeModal')&&e.key==='Enter'&&e.target.tagName!=='TEXTAREA'&&e.target.id!=='newModalFeishu'){
  e.preventDefault();startNewKnowledgeFromModal();return
 }
 if(!modal&&view.p=='edit'&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()=='s'){e.preventDefault();saveDraft();return}
 if(!modal&&view.p=='edit'&&e.key=='Escape'&&$('.writing.fullscreen')){richAction('expand');return}
 if(e.target.closest('.ProseMirror')&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()=='k'){e.preventDefault();richAction('link');return}
 if(e.key=='Escape'){
  if(modal)closeModal()
  else if(view.mgRowMenu&&typeof closeMgMorePop==='function')closeMgMorePop()
  else if($('#preview iframe'))endPreview()
  else if(more)handle('menu','')
  else if(embedded){try{parent.endPreview()}catch{}}
 }
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()=='k'){e.preventDefault();if(!modal)globalSearch()}
})
window.addEventListener('resize',()=>{if(view.mgRowMenu&&typeof positionMgMorePop==='function')positionMgMorePop()})
document.addEventListener('scroll',()=>{if(view.mgRowMenu&&typeof positionMgMorePop==='function')positionMgMorePop()},true)
startApp(()=>{ensureVehicles();accessInit();richInit();if(typeof refreshOverdueTasks==='function')refreshOverdueTasks();ctx.m=focusCar()?.[0]||'全部车型';if(embedded){try{const init=parent.startFrom(window.name);if(init){view=init.view;stack=init.stack;conversation=init.conversation;Object.assign(ctx,init.ctx);homeTab=init.homeTab}}catch{}}
render();if(!embedded)checkLegacy()})

let chosenIndex=-1
function hideMatches(){
 $('#matches')?.remove()
 $('#search')?.setAttribute('aria-expanded','false')
 chosenIndex=-1
}
function showMatches(el){
 if(el.closest('.modal'))return
 hideMatches()
 const q=el.value.trim()
 const found=q?scored(q).slice(0,4).map(x=>x.a):db.recent.map(doc).filter(valid).slice(0,3)
 const blocked=q?findBlockedDocs(q).slice(0,1):[]
 if(!found.length&&!blocked.length&&!q)return
 const d=document.createElement('div');d.id='matches';d.setAttribute('aria-label','搜索联想')
 d.innerHTML=`${q?btn('search','<span>搜索并提问「'+esc(q)+'」</span>'+ic('corner-down-left',16),'sparkles','match query',q):''}${blocked.map(b=>btn('search','<span>⚠️ '+esc(b.title)+'</span>'+tag(b.recalled?'已熔断':'已过期','red'),'triangle-alert','match',q)).join('')}${found.length?'<small>'+(q?'直接打开有效知识':'最近浏览')+'</small>':''}${found.map(a=>btn('doc','<span>'+esc(a.title)+'</span>'+tag(folderShort(a.folder)),types[a.type]||'book-open','match',a.id)).join('')}`
 const rect=el.form.getBoundingClientRect()
 el.setAttribute('aria-expanded','true')
 const below=innerHeight-rect.bottom-14,above=rect.top-78
 d.style.left=rect.left+'px';d.style.width=rect.width+'px'
 if(above>below&&below<200){d.style.bottom=(innerHeight-rect.top+6)+'px';d.style.maxHeight=above+'px'}
 else{d.style.top=(rect.bottom+6)+'px';d.style.maxHeight=Math.max(100,below)+'px'}
 d.addEventListener('mousedown',e=>e.preventDefault())
 d.addEventListener('click',hideMatches)
 document.body.append(d)
}
window.__imeComposing=window.__imeComposing||{}
document.addEventListener('compositionstart',e=>{
 const k=e.target?.dataset?.k||''
 if(['treeQ','kpTreeQ','cfgTreeQ','cfgTagQ'].includes(k))window.__treeImeComposing=true
 if(['learnerFilter','learnOpenQ','learnMisQ','learnCourseQ','clsOvQ','clsMgrQ','lecQ','resQ','taskQ','fieldDictQ','vehBaseBody','kpMapQ','misQ','readHistQ','learnReadsQ'].includes(k))window.__imeComposing[k]=true
 if(e.target?.id==='lkSearch')window.__imeComposing.lkSearch=true
})
document.addEventListener('compositionend',e=>{
 const k=e.target?.dataset?.k||''
 if(k==='fieldDictQ'){
  window.__imeComposing[k]=false
  const pos=e.target.selectionStart,val=e.target.value
  view.fieldDictQ=val
  render(true)
  const next=document.querySelector('[data-k="fieldDictQ"]');if(next){next.focus();try{next.setSelectionRange(pos,pos)}catch{}}
  return
 }
 if(k==='vehBaseBody'){
  window.__imeComposing[k]=false
  if(typeof updateVehBaseMatchPreviewDom==='function')updateVehBaseMatchPreviewDom()
  return
 }
 if(k==='cmpPickerQ'&&view.cmpPicker){
  const pos=e.target.selectionStart
  view.cmpPicker.q=e.target.value
  view.cmpPicker.series=''
  render(true)
  const inp=document.getElementById('cmpPickerSearch');if(inp){inp.focus();try{inp.setSelectionRange(pos,pos)}catch{}}
  return
 }
 if(e.target?.id==='lkSearch'&&linkerState){
  window.__imeComposing.lkSearch=false
  const pos=e.target.selectionStart
  linkerState.q=e.target.value;linkerState.pg=1;renderLinkerModal()
  const inp=$('#lkSearch');if(inp){inp.focus();try{inp.setSelectionRange(pos,pos)}catch{}}
  return
 }
 if(k==='readHistQ'){
  window.__imeComposing[k]=false
  if(view.readHistModal){view.readHistModal.q=e.target.value;view.readHistModal.pg=1;if(typeof renderReadHistoryModal==='function')renderReadHistoryModal(true)}
  return
 }
 if(k==='learnReadsQ'){
  window.__imeComposing[k]=false
  view.learnReadsQ=e.target.value;view.learnReadsPg=1
  if(typeof refreshLearnReadsTab==='function')refreshLearnReadsTab(db.person)
  return
 }
 if(['learnerFilter','learnOpenQ','learnMisQ','learnCourseQ','clsOvQ','clsMgrQ','lecQ','resQ','taskQ','kpMapQ','misQ'].includes(k)){
  window.__imeComposing[k]=false
  const pos=e.target.selectionStart,val=e.target.value
  view[k]=val
  if(k==='taskQ')view.taskPg=1
  if(k==='misQ')view.misPg=1
  if(k==='kpMapQ')view.kpDomainToggled={}
  if(k==='clsMgrQ'){
   const pid=e.target.dataset.clsPid||''
   manageClassesModal(pid)
  }else{
   render(true)
  }
  const next=$(`[data-k="${k}"]`);if(next){next.focus();try{next.setSelectionRange(pos,pos)}catch{}}
  return
 }
 if(!['treeQ','kpTreeQ','cfgTreeQ','cfgTagQ'].includes(k))return
 window.__treeImeComposing=false
 const pos=e.target.selectionStart;view[k]=e.target.value
 clearTimeout(window.__treeSearchTimer)
 window.__treeSearchTimer=setTimeout(()=>{
  render(true)
  const next=$(`[data-k="${k}"]`);if(next){next.focus();try{next.setSelectionRange(pos,pos)}catch{}}
 },150)
})
document.addEventListener('input',e=>{if(e.target.id=='search'&&!e.isComposing)showMatches(e.target)})
document.addEventListener('change',e=>{
 if(e.target?.matches?.('[data-comp-s1-target]')){
  const sel=$$('[data-comp-s1-target]').filter(el=>el.checked).map(el=>el.dataset.compS1Target)
  if(compModalState)compModalState.step1Targets=sel
  if(typeof renderCompStep1UnionPreview==='function')renderCompStep1UnionPreview(sel)
 }
 if(e.target?.matches?.('[data-comp-target]')){
  if(typeof refreshCompDynamicFields==='function')refreshCompDynamicFields()
 }
 if(e.target?.matches?.('[data-comp-trim-f]')&&typeof syncCompTrimFieldFromEl==='function'){
  syncCompTrimFieldFromEl(e.target)
 }
 if(e.target?.matches?.('#planScheduleForm select[name="projId"]')){
  const form=e.target.form||e.target.closest('form'),cs=form?.querySelector('select[name="className"]')
  if(cs&&typeof projClassOptionsForSchedule==='function')cs.innerHTML=projClassOptionsForSchedule(e.target.value,'')
 }
 if(e.target?.matches?.('[data-comp-wiz-veh]')&&typeof updateCompWizVehSelection==='function'){
  updateCompWizVehSelection()
 }
 if(e.target?.matches?.('select[data-comp-f="powerType"]')&&compModalState){
  syncCompModalStateFromDom()
  renderCompPageKeepMatrixScroll()
 }
})
document.addEventListener('compositionend',e=>{if(e.target.id=='search')showMatches(e.target)})
document.addEventListener('focusin',e=>{if(e.target.id=='search')showMatches(e.target);else if(!e.target.closest('#matches'))hideMatches()})
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#matches,.qbox'))hideMatches()})
document.addEventListener('keydown',e=>{
 if(!$('#matches')||e.isComposing||e.target.id!='search')return
 const items=$$('#matches button')
 if(e.key=='Escape'){e.preventDefault();e.stopImmediatePropagation();hideMatches();return}
 if(e.key=='Enter'&&chosenIndex>=0){e.preventDefault();items[chosenIndex].click();return}
 if(e.key=='Enter'||e.key=='Tab'){hideMatches();return}
 if(e.key!='ArrowDown'&&e.key!='ArrowUp')return
 e.preventDefault()
 chosenIndex=e.key=='ArrowDown'?(chosenIndex+1)%items.length:chosenIndex<1?items.length-1:chosenIndex-1
 items.forEach((b,i)=>b.classList.toggle('focus',i==chosenIndex))
 items[chosenIndex].scrollIntoView({block:'nearest'})
},true)
window.addEventListener('scroll',()=>{if(typeof view!=='undefined'&&view.pfTplOpen&&typeof pfPositionTplPop==='function')pfPositionTplPop()},{passive:true})
window.addEventListener('scroll',hideMatches,{passive:true})
window.addEventListener('resize',()=>{hideMatches();closeAllCascades();if(typeof view!=='undefined'&&view.pfTplOpen&&typeof pfPositionTplPop==='function')pfPositionTplPop()})
document.addEventListener('scroll',e=>{if(!e.target?.closest?.('.cas-pop'))closeAllCascades()},true)

let dragFolderId=null
document.addEventListener('dragstart',e=>{
 const row=e.target.closest('[data-drag-folder]')
 if(row){dragFolderId=row.dataset.dragFolder;e.dataTransfer.effectAllowed='move'}
})
document.addEventListener('dragover',e=>{
 const grp=e.target.closest('[data-drop-parent]')
 if(grp&&dragFolderId){e.preventDefault();grp.classList.add('is-drop-over')}
})
document.addEventListener('dragleave',e=>{
 const grp=e.target.closest('[data-drop-parent]')
 if(grp&&!grp.contains(e.relatedTarget))grp.classList.remove('is-drop-over')
})
document.addEventListener('drop',e=>{
 const grp=e.target.closest('[data-drop-parent]')
 $$('.cfg-grp-node.is-drop-over').forEach(x=>x.classList.remove('is-drop-over'))
 if(grp&&dragFolderId){e.preventDefault();moveChildFolder(dragFolderId,grp.dataset.dropParent);dragFolderId=null}
})
document.addEventListener('dragend',()=>{dragFolderId=null;$$('.cfg-grp-node.is-drop-over').forEach(x=>x.classList.remove('is-drop-over'))})
document.addEventListener('input',e=>{
 if(e.target?.id==='compWizPoolQ'&&typeof filterCompWizPoolCards==='function')filterCompWizPoolCards()
 if(e.target?.matches?.('[data-comp-scan]'))updateCompRedlineBanner()
 if(e.target?.matches?.('[data-comp-trim-f]')&&typeof syncCompTrimFieldFromEl==='function'){
  syncCompTrimFieldFromEl(e.target)
  return
 }
 if(e.target?.matches?.('[data-comp-union-val]')&&compModalState?.unionRows){
  const i=+e.target.dataset.compUnionVal
  const r=compModalState.unionRows[i]
  if(!r)return
  const val=String(e.target.value||'').trim()
  const isUnv=!val||val==='待核实'
  r.value=val
  const chk=document.querySelector(`[data-comp-union-pick="${i}"]`)
  const srcCell=document.querySelector(`[data-cmp-union-src="${i}"]`)
  const stCell=document.querySelector(`[data-cmp-union-st="${i}"]`)
  const rowEl=document.querySelector(`[data-cmp-union-row="${i}"]`)
  if(!isUnv){
   r.picked=true
   r.manualFilled=true
   e.target.classList.remove('is-unverified')
   if(chk)chk.checked=true
   if(srcCell)srcCell.innerHTML='<span class="vf-mbadge is-manual">人工</span>'
   if(stCell)stCell.innerHTML='<span class="vf-mbadge is-manual">已手补</span>'
   if(rowEl)rowEl.classList.remove('is-cal-warn')
  }else{
   r.manualFilled=false
   r.picked=false
   e.target.classList.add('is-unverified')
   if(chk)chk.checked=false
   if(srcCell)srcCell.innerHTML='<span class="vf-mbadge is-ai">AI</span>'
   if(stCell)stCell.innerHTML='<span class="vf-mbadge is-master">待核实</span>'
  }
 }
})

document.addEventListener('focusout',e=>{
 if(e.target.matches?.('form[data-f="saveDirRule"] input[name="dirName"]')){
  const id=e.target.closest('form')?.querySelector('[name="dirId"]')?.value||view.cfgDirId
  setTimeout(()=>autoSaveDirBase(id),0)
 }
})
