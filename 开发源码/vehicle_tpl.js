/* ========== P1: 配置中心（字典管理 / 车型模板 / 任务规则） (vehicle_tpl.js) ========== */

function ensureDicts(){
 db.dicts||=structuredClone(DEFAULT_DICTS)
 db.dicts.powertrainTypes||=structuredClone(DEFAULT_DICTS.powertrainTypes)
 db.dicts.bodyTypes||=structuredClone(DEFAULT_DICTS.bodyTypes)
 db.dicts.vehicleStatuses||=structuredClone(DEFAULT_DICTS.vehicleStatuses)
 return db.dicts
}

function ensureVehicleTemplates(){
 if(!Array.isArray(db.vehicleTemplates)||!db.vehicleTemplates.length){
  db.vehicleTemplates=structuredClone(DEFAULT_VEHICLE_TEMPLATES)
 }
 return db.vehicleTemplates
}

function powertrainMeta(id){
 const list=ensureDicts().powertrainTypes
 const raw=String(id||'bev').trim().toLowerCase()
 const hit=list.find(x=>x.id===raw||x.label.toLowerCase()===raw||x.short===id)
 if(hit)return hit
 if(raw.includes('增程')||raw==='erev')return list.find(x=>x.id==='erev')||list[0]
 if(raw.includes('燃油')||raw==='ice')return list.find(x=>x.id==='ice')||list[0]
 return list[0]||{id:'bev',label:'纯电 BEV',short:'纯电',enabled:true,energyKpis:[{k:'cltc',label:'CLTC 续航',unit:'km'}]}
}

function powertrainOfBodyType(bt){
 const list=ensureDicts().bodyTypes
 const hit=list.find(x=>x.label===bt||x.id===bt)
 if(hit)return hit.powertrain||'bev'
 const s=String(bt||'')
 if(s.includes('增程'))return 'erev'
 if(s.includes('燃油'))return 'ice'
 return 'bev'
}

function templateOfPowertrain(pt){
 const tpls=ensureVehicleTemplates()
 const code=powertrainMeta(pt).id
 return tpls.find(t=>t.powertrain===code&&t.isDefault&&t.status==='published')
  ||tpls.find(t=>t.powertrain===code&&t.status==='published')
  ||tpls.find(t=>t.powertrain===code)
  ||tpls[0]
}

function templateOfVehicle(v){
 const tpls=ensureVehicleTemplates()
 if(v?.templateId){
  const exact=tpls.find(t=>t.id===v.templateId)
  if(exact)return exact
 }
 return templateOfPowertrain(v?.powertrain||powertrainOfBodyType(v?.bodyType))
}

function trimColumnsOf(veh){
 const tpl=templateOfVehicle(veh)
 if(tpl?.trimColumns?.length)return tpl.trimColumns
 return DEFAULT_VEHICLE_TEMPLATES[0].trimColumns
}

/* ---------- 配置中心 Tab: 字典管理 ---------- */
function dictsConfigPanel(){
 const dicts=ensureDicts()
 const pts=dicts.powertrainTypes||[]
 const bts=dicts.bodyTypes||[]
 return `<div class="column" style="gap:14px">
  ${section('能源类型字典（动力类型）',
   `<p class="muted" style="margin-top:0">新增或启停能源类型后，车型库顶部筛选芯片、新建车型向导和对比页指标会自动生效，无需改代码。</p>
   <div class="table-wrap"><table class="data-table">
    <thead><tr><th>编码</th><th>显示名称</th><th>简称</th><th>关键能源指标</th><th>状态</th><th>操作</th></tr></thead>
    <tbody>${pts.map(p=>`<tr>
     <td><code>${esc(p.id)}</code></td>
     <td><b>${esc(p.label)}</b></td>
     <td>${esc(p.short||p.label)}</td>
     <td>${(p.energyKpis||[]).map(k=>tag(k.label+(k.unit?' ('+k.unit+')':''),'blue')).join(' ')||'<span class="muted">默认</span>'}</td>
     <td>${p.enabled!==false?tag('启用','teal'):tag('停用','gray')}</td>
     <td>${btn('dictToggle',p.enabled!==false?'停用':'启用','','outline slim','powertrainTypes:'+p.id)}</td>
    </tr>`).join('')}</tbody>
   </table></div>`,
   btn('dictAddModal','新增能源类型','plus','primary slim','powertrainTypes'))}
  ${section('车身形态字典',
   `<div class="table-wrap"><table class="data-table">
    <thead><tr><th>标识</th><th>形态名称</th><th>默认关联能源</th><th>状态</th><th>操作</th></tr></thead>
    <tbody>${bts.map(b=>`<tr>
     <td><code>${esc(b.id)}</code></td>
     <td><b>${esc(b.label)}</b></td>
     <td>${tag(powertrainMeta(b.powertrain).label,'blue')}</td>
     <td>${b.enabled!==false?tag('启用','teal'):tag('停用','gray')}</td>
     <td>${btn('dictToggle',b.enabled!==false?'停用':'启用','','outline slim','bodyTypes:'+b.id)}</td>
    </tr>`).join('')}</tbody>
   </table></div>`,
   btn('dictAddModal','新增车身形态','plus','outline slim','bodyTypes'))}
 </div>`
}

function openDictAddModal(kind){
 if(!isHQ())return toast('仅总部运营可维护字典')
 const pts=ensureDicts().powertrainTypes
 if(kind==='bodyTypes'){
  openModal('新增车身形态字典',`<form data-f="dictAdd">
   <input type="hidden" name="kind" value="bodyTypes">
   <div class="grid2">
    ${field('编码（唯一英文）*',input('id','','例如：phev-mpv'))}
    ${field('形态名称 *',input('label','','例如：插混 MPV'))}
   </div>
   ${field('默认关联能源类型',`<select name="powertrain">${pts.map(p=>`<option value="${esc(p.id)}">${esc(p.label)}</option>`).join('')}</select>`)}
   <div class="row spacing"><button class="primary">保存字典项</button>${btn('close','取消','','outline')}</div>
  </form>`)
  return
 }
 openModal('新增能源类型字典',`<form data-f="dictAdd">
  <input type="hidden" name="kind" value="powertrainTypes">
  <div class="grid2">
   ${field('编码（唯一英文）*',input('id','','例如：phev'))}
   ${field('显示名称 *',input('label','','例如：插混 PHEV'))}
  </div>
  <div class="grid2">
   ${field('简称 *',input('short','','例如：插混'))}
   ${field('核心指标（逗号分隔，格式 key:名称:单位）',input('kpis','cltc:纯电续航:km,combCltc:综合续航:km,fuelCons:亏电油耗:L/100km',''))}
  </div>
  <div class="row spacing"><button class="primary">保存并生效</button>${btn('close','取消','','outline')}</div>
 </form>`)
}

function saveDictAdd(f){
 if(!isHQ())return toast('仅总部运营可维护字典')
 const kind=f.kind||'powertrainTypes'
 const id=(f.id||'').trim().toLowerCase().replace(/[^a-z0-9_-]/g,'')
 const label=(f.label||'').trim()
 if(!id||!label)return toast('请填写有效的英文编码和显示名称')
 const dicts=ensureDicts()
 const arr=dicts[kind]||[]
 if(arr.some(x=>x.id===id))return toast('该编码已存在：'+id)
 const item=kind==='bodyTypes'
  ?{id,label,powertrain:f.powertrain||'bev',enabled:true,order:arr.length+1}
  :{
   id,label,short:(f.short||label).trim(),enabled:true,order:arr.length+1,
   energyKpis:(f.kpis||'').split(/[,，]/).map(s=>s.trim()).filter(Boolean).map(seg=>{
    const [k,lbl,unit='']=seg.split(':').map(x=>x.trim())
    return {k:k||'metric',label:lbl||k||'指标',unit}
   })
  }
 return runTaskMutation(()=>{
  dicts[kind]=[...arr,item]
 },()=>{closeModal();render(true);toast('已新增字典项：'+label)})
}

function toggleDictItem(v){
 if(!isHQ())return toast('仅总部运营可维护字典')
 const [kind,id]=String(v||'').split(':')
 const arr=ensureDicts()[kind]||[]
 const item=arr.find(x=>x.id===id)
 if(!item)return toast('未找到字典项')
 return runTaskMutation(()=>{
  item.enabled=item.enabled===false
 },()=>{render(true);toast(`${item.label} 已${item.enabled?'启用':'停用'}`)})
}

/* ---------- 配置中心 Tab: 车型模板 ---------- */
function vehTplConfigPanel(){
 const tpls=ensureVehicleTemplates()
 const vehs=db.vehicles||[]
 return section('车型模板配置（驱动新建向导、版型矩阵与就绪度校验）',
  `<p class="muted" style="margin-top:0">按能源类型维护车型字段结构与版型列；模板发布新版本后，可一键向使用该模板的存量车型派发「模板升级补齐」任务。</p>
  <div class="column" style="gap:10px">${tpls.map(t=>{
   const used=vehs.filter(v=>v.templateId===t.id)
   const outdated=used.filter(v=>(v.templateVersion||1)<(t.version||1))
   return `<div class="panel" style="padding:14px">
    <div class="between wrap" style="gap:8px">
     <div class="row wrap" style="gap:6px">
      <b style="font-size:15px">${esc(t.name)}</b>
      ${tag(powertrainMeta(t.powertrain).label,'blue')}
      ${tag('v'+(t.version||1),'teal')}
      ${t.status==='published'?tag('已发布','teal'):tag('草稿','orange')}
      ${t.isDefault?tag('默认模板','purple'):''}
     </div>
     <div class="row wrap" style="gap:6px">
      ${btn('vehTplEditModal','编辑模板','pencil-line','outline slim',t.id)}
      ${btn('vehTplCopy','复制','copy','outline slim',t.id)}
      ${btn('vehTplPublish','发布新版本','upload','outline slim',t.id)}
      ${used.length?btn('vehTplUpgradeTasks',`生成补齐任务 (${used.length})`,'clipboard-check','outline slim',t.id):''}
     </div>
    </div>
    ${t.desc?`<p class="muted" style="margin:6px 0 8px">${esc(t.desc)}</p>`:''}
    <div class="row wrap" style="gap:6px;margin-bottom:6px">
     <small class="muted">版型列（scope=trim）：</small>
     ${(t.trimColumns||[]).map(c=>tag(c.label+(c.required?'*':'')+(fieldScopeOf(c,'trim')==='series'?' · 车系':' · 版型'),'gray')).join('')}
    </div>
    <div class="between wrap muted" style="font-size:12px">
     <span>模块：${(t.modules||[]).map(m=>m.label).join(' · ')}（必填项 ${(t.requiredFields||[]).length} 个）</span>
     <span>已绑定车型：<b>${used.length}</b> 款${outdated.length?`（其中 <b style="color:#d93025">${outdated.length}</b> 款版本滞后）`:''}</span>
    </div>
   </div>`
  }).join('')}</div>`,
  btn('vehTplNewModal','新建车型模板','plus','primary slim'))
}

function vehTplColRowHtml(c={key:'',label:'',required:false,ph:'',scope:'trim'}){
 const sc=fieldScopeOf(c,'trim')
 return `<div class="tpl-edit-row" data-vt-row="1">
  <input type="text" data-vt-f="label" value="${esc(c.label||'')}" placeholder="列名称（如：驱动形式）" style="flex:1.2;min-width:110px">
  <input type="text" data-vt-f="key" value="${esc(c.key||'')}" placeholder="字段标识（如：drive）" style="flex:1;min-width:95px">
  <select data-vt-f="scope" style="width:110px;flex:none" title="字段归属层级">
   <option value="trim" ${sc==='trim'?'selected':''}>按版型 trim</option>
   <option value="series" ${sc==='series'?'selected':''}>车系共性 series</option>
  </select>
  <input type="text" data-vt-f="ph" value="${esc(c.ph||'')}" placeholder="填报示例" style="flex:1.2;min-width:100px">
  <label class="row" style="gap:4px;font-size:12px;flex:none"><input type="checkbox" data-vt-f="required" ${c.required?'checked':''}>必填</label>
  <button type="button" class="link err slim" data-a="delTplEditRow" title="删除此列">删除</button>
 </div>`
}
function openVehTplModal(tplId=''){
 if(!isHQ())return toast('仅总部运营可维护车型模板')
 const tpls=ensureVehicleTemplates()
 const t=tplId?tpls.find(x=>x.id===tplId):null
 const pts=ensureDicts().powertrainTypes.filter(x=>x.enabled!==false)
 const cols=t?.trimColumns?.length?t.trimColumns:DEFAULT_VEHICLE_TEMPLATES[0].trimColumns
 const colsText=cols.map(c=>`${c.key}|${c.label}|${c.required?'1':'0'}|${c.ph||''}|${fieldScopeOf(c,'trim')}`).join('\n')
 const reqText=(t?.requiredFields||['power.platform','power.battery','smart.cabin','sales.pitch']).join(', ')
 openModal(t?'编辑车型模板 · '+t.name:'新建车型模板',`<form data-f="vehTplSave">
  <input type="hidden" name="id" value="${esc(t?.id||'')}">
  <div class="grid2">
   ${field('模板名称 *',input('name',t?.name||'','例如：插混 SUV 专用模板'))}
   ${field('适用能源类型 *',`<select name="powertrain">${pts.map(p=>`<option value="${esc(p.id)}" ${(t?.powertrain||'bev')===p.id?'selected':''}>${esc(p.label)}</option>`).join('')}</select>`)}
  </div>
  ${field('模板说明',input('desc',t?.desc||'','简要说明适用车型范围与口径要点'))}
  <div class="field">
   <div class="between wrap" style="margin-bottom:6px"><span>版型配置列（可视化逐行编辑）*</span>${btn('addVehTplColRow','+ 新增一列','plus','outline slim')}</div>
   <div id="vehTplRowsWrap" class="column" style="gap:6px">${cols.map(vehTplColRowHtml).join('')}</div>
   <details style="margin-top:8px"><summary class="muted" style="font-size:12px;cursor:pointer">批量文本模式（高级）</summary><div style="margin-top:6px">${area('trimCols',colsText,'name|版型名|1|标准版',4)}</div></details>
  </div>
  ${field('就绪度必填字段（逗号分隔）',input('requiredFields',reqText,'power.platform, power.battery, smart.cabin, sales.pitch'))}
  <label class="row spacing"><input type="checkbox" name="isDefault" ${t?.isDefault?'checked':''}>设为该能源类型的默认模板</label>
  <div class="row spacing"><button class="primary">保存模板</button>${btn('close','取消','','outline')}</div>
 </form>`,true)
}

function saveVehTpl(f,formEl){
 if(!isHQ())return toast('仅总部运营可维护车型模板')
 const name=(f.name||'').trim()
 if(!name)return toast('请填写模板名称')
 const origColsText=(formEl?.querySelector('textarea[name="trimCols"]')?.defaultValue||'').trim()
 const curColsText=(f.trimCols||'').trim()
 const textModified=!!curColsText&&curColsText!==origColsText
 let cols=[]
 if(!textModified&&formEl&&formEl.querySelectorAll('[data-vt-row]').length){
  cols=[...formEl.querySelectorAll('[data-vt-row]')].map((r,idx)=>{
   const label=(r.querySelector('[data-vt-f="label"]')?.value||'').trim()
   const key=(r.querySelector('[data-vt-f="key"]')?.value||'').trim()||('col_'+(idx+1))
   const ph=(r.querySelector('[data-vt-f="ph"]')?.value||'').trim()
   const required=!!r.querySelector('[data-vt-f="required"]')?.checked
   const rawScope=(r.querySelector('[data-vt-f="scope"]')?.value||'').trim()
   const scope=rawScope==='series'||rawScope==='trim'?rawScope:fieldScopeOf({key,label},'trim')
   return label?{key,label,required,ph,scope}:null
  }).filter(Boolean)
 }
 if(!cols.length){
  cols=(f.trimCols||'').split('\n').map(l=>l.trim()).filter(Boolean).map(line=>{
   const [key,label,req='0',ph='',rawScope='']=line.split('|').map(x=>x.trim())
   const scope=rawScope==='series'||rawScope==='trim'?rawScope:fieldScopeOf({key,label},'trim')
   return {key:key||'col',label:vehicleParamLabel(key,label||key),required:req==='1'||req==='true',ph,scope}
  })
 }
 if(!cols.length)return toast('请至少配置 1 个版型矩阵列')
 const reqFields=(f.requiredFields||'').split(/[,，\s]+/).map(s=>s.trim()).filter(Boolean)
 const pt=f.powertrain||'bev'
 const tpls=ensureVehicleTemplates()
 const existing=f.id?tpls.find(x=>x.id===f.id):null
 return runTaskMutation(()=>{
  if(f.isDefault){
   tpls.forEach(x=>{if(x.powertrain===pt)x.isDefault=false})
  }
  if(existing){
   existing.name=name;existing.powertrain=pt;existing.desc=(f.desc||'').trim()
   existing.trimColumns=cols;existing.requiredFields=reqFields;existing.isDefault=!!f.isDefault
  }else{
   const baseMods=structuredClone((templateOfPowertrain(pt)||DEFAULT_VEHICLE_TEMPLATES[0]).modules)
   tpls.push({
    id:'tpl-'+pt+'-'+Date.now().toString(36).slice(-4),
    name,powertrain:pt,version:1,status:'published',isDefault:!!f.isDefault,
    desc:(f.desc||'').trim(),trimColumns:cols,requiredFields:reqFields,modules:baseMods
   })
  }
 },()=>{closeModal();render(true);toast('车型模板已保存')})
}

function copyVehTpl(id){
 if(!isHQ())return toast('仅总部运营可复制模板')
 const tpls=ensureVehicleTemplates()
 const src=tpls.find(x=>x.id===id)
 if(!src)return toast('未找到模板')
 return runTaskMutation(()=>{
  const dup=structuredClone(src)
  dup.id=src.id+'-copy-'+Date.now().toString(36).slice(-3)
  dup.name=src.name+'（副本）'
  dup.version=1;dup.isDefault=false;dup.status='draft'
  tpls.push(dup)
 },()=>{render(true);toast('已复制模板：'+src.name)})
}

function publishVehTpl(id){
 if(!isHQ())return toast('仅总部运营可发布模板版本')
 const tpls=ensureVehicleTemplates()
 const t=tpls.find(x=>x.id===id)
 if(!t)return toast('未找到模板')
 let createdCount=0
 return runTaskMutation(()=>{
  t.version=(t.version||1)+1
  t.status='published'
  const res=emitChangeEvent({
   action:'vehicle_template.published',
   objectType:'vehicle_template',
   objectId:t.id,
   level:'major',
   summary:`车型模板「${t.name}」升级发布至 v${t.version}`,
   payload:{title:t.name+' v'+t.version}
  })
  createdCount=res.tasks.length
 },()=>{render(true);toast(`模板已发布至 v${t.version}`+(createdCount?`，已自动生成 ${createdCount} 条升级补齐任务`:''))})
}

function generateVehTplUpgradeTasks(id){
 if(!isHQ())return toast('仅总部运营可派发模板补齐任务')
 const tpls=ensureVehicleTemplates()
 const t=tpls.find(x=>x.id===id)
 if(!t)return toast('未找到模板')
 let createdCount=0
 return runTaskMutation(()=>{
  const res=emitChangeEvent({
   action:'vehicle_template.published',
   objectType:'vehicle_template',
   objectId:t.id,
   level:'major',
   summary:`手动触发车型模板「${t.name} v${t.version}」存量车型补齐核验`,
   payload:{title:t.name+' v'+t.version}
  })
  createdCount=res.tasks.length
 },()=>{render(true);toast(createdCount?`已生成 ${createdCount} 条模板补齐任务`:'相关车型均已有进行中的补齐任务（已自动去重）')})
}

/* ---------- 配置中心 Tab: 自动化任务规则 ---------- */
const TASK_TRIGGER_LABELS={
 'vehicle.created':'新建车型档案',
 'vehicle.field.changed':'车型参数/中台数据更新',
 'vehicle.status.changed':'车型上下线状态流转',
 'vehicle_template.published':'车型模板发布新版本',
 'doc.publish.major':'知识核心改版发布',
 'doc.publish.minor':'知识轻量修订发布',
 'doc.recall':'知识紧急熔断下架',
 'doc.confirmFresh':'知识复核顺延',
 'doc.renew':'知识到期续期',
 'dir.changed':'知识目录结构调整',
 'ticket.created':'一线提报反馈工单',
 'signoff.created':'发起定向必签通知',
 'search.blindspot':'搜问盲区高频聚合'
}
const TASK_ASSIGNEE_LABELS={
 hq_owner:'总部运营负责人',
 vehicle_owner:'产品营销负责人',
 dir_owner:'归属目录负责人',
 train_owner:'培训内容负责人',
 store_manager:'门店店长',
 role_actor:'触发操作人'
}
const CORE_TASK_RULE_IDS=['rule-doc-major-course','rule-ticket-handle','rule-veh-field','rule-doc-major-resign']
const isCoreTaskRule=r=>CORE_TASK_RULE_IDS.includes(r?.id)

function applyTaskRulePreset(mode){
 if(!isHQ())return toast('仅总部运营可切换任务规则策略')
 ensureTaskStore()
 const rules=db.taskRules||[]
 return runTaskMutation(()=>{
  rules.forEach(r=>{
   r.enabled=mode==='core'?isCoreTaskRule(r):true
  })
 },()=>{
  render(true)
  toast(mode==='core'
   ?'已切换为「上线精简模式」：仅启用核心 4 项规则，防待办过载'
   :`已切换为「全量联动模式」：全部 ${rules.length} 项联动规则已启用`)
 })
}

function taskRulesConfigPanel(){
 ensureTaskStore()
 const rules=db.taskRules||[]
 const enabledRules=rules.filter(r=>r.enabled!==false)
 const isAllOn=enabledRules.length===rules.length
 const isCoreOnly=enabledRules.length===CORE_TASK_RULE_IDS.length&&enabledRules.every(isCoreTaskRule)
 const modeBadge=isAllOn
  ?tag(`全量联动模式 · 已启用 ${enabledRules.length}/${rules.length}`,'blue')
  :isCoreOnly
   ?tag(`上线精简模式 · 仅启核心 ${enabledRules.length}/${rules.length}`,'teal')
   :tag(`自定义策略 · 已启用 ${enabledRules.length}/${rules.length}`,'orange')
 const presetBar=`<div class="task-rule-preset-bar">
  <div class="between wrap" style="gap:10px">
   <div class="row wrap" style="gap:8px">
    <b>规则启用策略</b>
    ${modeBadge}
    <small class="muted">生产一期建议优先启用核心 4 项防待办过载；演示完整闭环可一键开启全量联动</small>
   </div>
   <div class="row wrap" style="gap:8px">
    ${btn('taskRulePreset','上线精简模式（仅启核心 4 项，防待办过载）','shield-check',isCoreOnly?'primary slim':'outline slim','core')}
    ${btn('taskRulePreset','全量联动模式（全部启用，演示完整闭环）','layers',isAllOn?'primary slim':'outline slim','all')}
   </div>
  </div>
 </div>`
 return section('自动化任务派发规则',
  `<p class="muted" style="margin-top:0">控制系统在哪些业务变化发生时自动创建待办任务、默认分派给谁与处理时限，支持按上线阶段一键切换或逐条启停。</p>`+
  presetBar+
  `<div class="table-wrap"><table class="data-table">
   <thead><tr><th>规则名称</th><th>推荐分层</th><th>触发业务事件</th><th>生成任务类型</th><th>默认分派给</th><th>处理时限</th><th>状态</th><th>操作</th></tr></thead>
   <tbody>${rules.map(r=>`<tr>
    <td><b>${esc(r.name)}</b></td>
    <td>${isCoreTaskRule(r)?tag('核心推荐','orange'):tag('进阶可选','gray')}</td>
    <td>${esc(TASK_TRIGGER_LABELS[r.trigger]||r.name)}${r.whenStatus?` ${tag(r.whenStatus,'blue')}`:''}</td>
    <td>${tag((TASK_TYPE_META[r.taskType]||TASK_TYPE_META.general).label,(TASK_TYPE_META[r.taskType]||TASK_TYPE_META.general).color)}</td>
    <td>${esc(TASK_ASSIGNEE_LABELS[r.assigneeRule]||'总部运营')}</td>
    <td><b>${r.dueDays}</b> 天</td>
    <td>${r.enabled!==false?tag('启用','teal'):tag('停用','gray')}</td>
    <td><div class="row" style="gap:4px">${btn('taskRuleToggle',r.enabled!==false?'停用':'启用','','outline slim',r.id)}${btn('taskRuleEditModal','调整时限','','link blueText slim',r.id)}</div></td>
   </tr>`).join('')}</tbody>
  </table></div>`,
  btn('go','打开任务中心','clipboard-check','outline slim','tasks'))
}

function toggleTaskRule(id){
 if(!isHQ())return toast('仅总部运营可调整任务规则')
 ensureTaskStore()
 const r=(db.taskRules||[]).find(x=>x.id===id)
 if(!r)return toast('未找到规则')
 return runTaskMutation(()=>{
  r.enabled=r.enabled===false
 },()=>{render(true);toast(`规则「${r.name}」已${r.enabled?'启用':'停用'}`)})
}

function openTaskRuleEditModal(id){
 if(!isHQ())return toast('仅总部运营可调整任务规则')
 ensureTaskStore()
 const r=(db.taskRules||[]).find(x=>x.id===id)
 if(!r)return toast('未找到规则')
 openModal('编辑任务规则 · '+r.name,`<form data-f="taskRuleSave">
  <input type="hidden" name="id" value="${esc(r.id)}">
  <div class="grid2">
   ${field('截止天数（天）*',`<input type="number" name="dueDays" min="1" max="60" value="${r.dueDays||3}">`)}
   ${field('默认优先级',`<select name="priority"><option value="high" ${r.priority==='high'?'selected':''}>高优</option><option value="medium" ${r.priority==='medium'?'selected':''}>中优</option><option value="low" ${r.priority==='low'?'selected':''}>常规</option></select>`)}
  </div>
  <div class="row spacing"><button class="primary">保存规则</button>${btn('close','取消','','outline')}</div>
 </form>`)
}

function saveTaskRuleEdit(f){
 if(!isHQ())return toast('仅总部运营可调整任务规则')
 ensureTaskStore()
 const r=(db.taskRules||[]).find(x=>x.id===f.id)
 if(!r)return toast('未找到规则')
 const days=Math.max(1,Math.min(60,+f.dueDays||3))
 return runTaskMutation(()=>{
  r.dueDays=days;r.priority=f.priority||r.priority
 },()=>{closeModal();render(true);toast(`已更新规则「${r.name}」时限为 ${days} 天`)})
}

/* ---------- 配置中心 Tab: 知识模板 ---------- */
function knowTplConfigPanel(){
 const list=ensureKnowledgeTemplates()
 const docs=db.docs||[]
 return section('知识模板配置（驱动新建知识向导、正文骨架与审核周期）',
  `<p class="muted" style="margin-top:0">内置 6 大标准模板支持编辑、复制扩展与发布新版本；新增的自定义模板会即时出现在新建知识弹窗与模板库中，无需改代码。</p>
  <div class="column" style="gap:10px">${list.map(t=>{
   const used=docs.filter(a=>!a.archived&&(a.tpl===t.id||(!a.tpl&&inferTpl(a)===t.id))).length
   return `<div class="panel" style="padding:14px">
    <div class="between wrap" style="gap:8px">
     <div class="row wrap" style="gap:6px">
      ${ic(t.icon||'file-text',16)}
      <b style="font-size:15px">${esc(t.name)}</b>
      ${tag(t.badge||t.type||'模板',t.color||'blue')}
      ${tag('v'+(t.version||1),'teal')}
      ${t.status==='published'?tag('已发布','teal'):tag('草稿','orange')}
      ${t.builtIn?tag('内置','gray'):tag('自定义','purple')}
     </div>
     <div class="row wrap" style="gap:6px">
      ${btn('knowTplEditModal','编辑模板','pencil-line','outline slim',t.id)}
      ${btn('knowTplCopy','复制','copy','outline slim',t.id)}
      ${btn('knowTplPublish','发布新版本','upload','outline slim',t.id)}
     </div>
    </div>
    ${t.desc?`<p class="muted" style="margin:6px 0 8px">${esc(t.desc)}</p>`:''}
    <div class="row wrap" style="gap:6px;margin-bottom:6px">
     <small class="muted">正文骨架章节：</small>
     ${(t.sections||[]).map(s=>tag(s.label,'gray')).join('')||'<span class="muted">默认正文</span>'}
    </div>
    <div class="between wrap muted" style="font-size:12px">
     <span>类型：${esc(t.type||t.name)} · 粒度：${esc(GRANULARITIES[t.granularity]?.short||t.granularity||'标准知识')} · 默认复审周期：<b>${t.reviewCycle||90}</b> 天</span>
     <span>已使用文档：<b>${used}</b> 篇</span>
    </div>
   </div>`
  }).join('')}</div>`,
  btn('knowTplNewModal','新建知识模板','plus','primary slim'))
}

function knowTplSecRowHtml(s={label:'',access:'inherit',defaultHtml:''}){
 const plain=String(s.defaultHtml||'').replace(/<[^>]+>/g,'').replace(s.label||'','').trim()
 return `<div class="tpl-edit-row" data-kt-row="1">
  <input type="text" data-kt-f="label" value="${esc(s.label||'')}" placeholder="章节标题（如：适用前提）" style="flex:1.2;min-width:120px">
  <select data-kt-f="access" style="width:125px">
   <option value="inherit" ${(s.access||'inherit')==='inherit'?'selected':''}>继承全文权限</option>
   <option value="tech" ${s.access==='tech'?'selected':''}>仅技术组可见</option>
   <option value="support" ${s.access==='support'?'selected':''}>仅客服组可见</option>
  </select>
  <input type="text" data-kt-f="hint" value="${esc(plain)}" placeholder="默认引导正文（选填）" style="flex:1.4;min-width:120px">
  <button type="button" class="link err slim" data-a="delTplEditRow" title="删除此节">删除</button>
 </div>`
}
function openKnowTplModal(tplId=''){
 if(!isHQ())return toast('仅总部运营可维护知识模板')
 const list=ensureKnowledgeTemplates()
 const t=tplId?list.find(x=>x.id===tplId):null
 const secs=t?.sections?.length?t.sections:[{label:'背景与适用范围',access:'inherit',defaultHtml:'<h3>背景与适用范围</h3><p></p>'},{label:'核心口径与执行要点',access:'inherit',defaultHtml:'<h3>核心口径与执行要点</h3><p></p>'}]
 const secsText=secs.map(s=>`${s.label}|${s.access||'inherit'}|${(s.defaultHtml||'').replace(/\n/g,' ')}`).join('\n')
 const fieldsText=(t?.fields||[]).map(fld=>`${fld.k}|${fld.short||fld.label}|${fld.ph||''}`).join('\n')
 openModal(t?'编辑知识模板 · '+t.name:'新建知识模板',`<form data-f="knowTplSave">
  <input type="hidden" name="id" value="${esc(t?.id||'')}">
  <div class="grid2">
   ${field('模板名称 *',input('name',t?.name||'','例如：竞品对比速查卡'))}
   ${field('短标签 *',input('badge',t?.badge||'','例如：竞品卡'))}
  </div>
  <div class="grid2">
   ${field('归属内容类型',`<select name="type">${Object.keys(types).map(k=>`<option ${(t?.type||'产品手册')===k?'selected':''}>${k}</option>`).join('')}</select>`)}
   ${field('知识粒度',`<select name="granularity"><option value="qa" ${t?.granularity==='qa'?'selected':''}>微知识 · QA</option><option value="standard" ${(!t||t.granularity==='standard')?'selected':''}>标准知识</option><option value="material" ${t?.granularity==='material'?'selected':''}>资料课件</option></select>`)}
  </div>
  <div class="grid2">
   ${field('默认复审周期（天）',`<input type="number" name="reviewCycle" min="7" max="365" value="${t?.reviewCycle||90}">`)}
   ${field('主题色',`<select name="color">${[['blue','蓝色'],['teal','青绿'],['orange','橙色'],['purple','紫色'],['red','红色']].map(([c,lbl])=>`<option value="${c}" ${(t?.color||'blue')===c?'selected':''}>${lbl}</option>`).join('')}</select>`)}
  </div>
  ${field('模板用途说明',input('desc',t?.desc||'','简要说明该模板适用场景与撰写要求'))}
  <div class="field">
   <div class="between wrap" style="margin-bottom:6px"><span>正文骨架章节（可视化逐行编辑）*</span>${btn('addKnowTplSecRow','+ 新增章节','plus','outline slim')}</div>
   <div id="knowTplRowsWrap" class="column" style="gap:6px">${secs.map(knowTplSecRowHtml).join('')}</div>
   <details style="margin-top:8px"><summary class="muted" style="font-size:12px;cursor:pointer">批量文本模式（高级）</summary><div style="margin-top:6px">${area('sections',secsText,'背景与适用范围|inherit|<h3>背景</h3><p></p>',4)}</div></details>
  </div>
  ${field('扩展结构字段（可选）',area('fields',fieldsText,'rival|对标竞品|例如：Model Y / 极氪 001',2))}
  <div class="row spacing"><button class="primary">保存模板</button>${btn('close','取消','','outline')}</div>
 </form>`,true)
}

function saveKnowTpl(f,formEl){
 if(!isHQ())return toast('仅总部运营可维护知识模板')
 const name=(f.name||'').trim()
 if(!name)return toast('请填写模板名称')
 const origSecs=(formEl?.querySelector('textarea[name="sections"]')?.defaultValue||'').trim()
 const curSecs=(f.sections||'').trim()
 const textMod=!!curSecs&&curSecs!==origSecs
 let sections=[]
 if(!textMod&&formEl&&formEl.querySelectorAll('[data-kt-row]').length){
  sections=[...formEl.querySelectorAll('[data-kt-row]')].map((r,i)=>{
   const label=(r.querySelector('[data-kt-f="label"]')?.value||'').trim()
   const access=(r.querySelector('[data-kt-f="access"]')?.value||'inherit').trim()
   const hint=(r.querySelector('[data-kt-f="hint"]')?.value||'').trim()
   return label?{label,access,defaultHtml:`<h3>${esc(label)}</h3><p>${esc(hint)}</p>`}:null
  }).filter(Boolean)
 }
 if(!sections.length){
  sections=(f.sections||'').split('\n').map(l=>l.trim()).filter(Boolean).map((line,i)=>{
   const [label,access='inherit',...rest]=line.split('|')
   return {label:(label||('章节 '+(i+1))).trim(),access:(access||'inherit').trim(),defaultHtml:(rest.join('|')||'<h3>'+esc(label||'正文')+'</h3><p></p>').trim()}
  })
 }
 if(!sections.length)return toast('请至少配置 1 个正文骨架章节')
 const fields=(f.fields||'').split('\n').map(l=>l.trim()).filter(Boolean).map(line=>{
  const [k,short,ph='']=line.split('|').map(x=>x.trim())
  return {k:k||'ext',short:short||k||'扩展项',label:short||k||'扩展项',ph,rows:2}
 })
 const list=ensureKnowledgeTemplates()
 const existing=f.id?list.find(x=>x.id===f.id):null
 return runTaskMutation(()=>{
  if(existing){
   existing.name=name;existing.badge=(f.badge||name.slice(0,4)).trim()
   existing.type=f.type||existing.type||'产品手册'
   existing.granularity=f.granularity||existing.granularity||'standard'
   existing.reviewCycle=Math.max(7,Math.min(365,+f.reviewCycle||90))
   existing.color=f.color||existing.color||'blue'
   existing.desc=(f.desc||'').trim()
   existing.sections=sections
   if(fields.length||!existing.builtIn)existing.fields=fields
  }else{
   const id='ktpl-'+Date.now().toString(36).slice(-5)
   list.push({
    id,name,badge:(f.badge||name.slice(0,4)).trim(),icon:'file-text',
    color:f.color||'blue',granularity:f.granularity||'standard',
    type:f.type||'产品手册',reviewCycle:Math.max(7,Math.min(365,+f.reviewCycle||90)),
    needRich:true,needSteps:false,desc:(f.desc||'').trim(),
    fields,sections,builtIn:false,version:1,status:'published'
   })
  }
 },()=>{closeModal();render(true);toast('知识模板已保存并生效')})
}

function copyKnowTpl(id){
 if(!isHQ())return toast('仅总部运营可复制知识模板')
 const list=ensureKnowledgeTemplates()
 const src=list.find(x=>x.id===id)
 if(!src)return toast('未找到知识模板')
 return runTaskMutation(()=>{
  const dup=structuredClone(src)
  dup.id='ktpl-'+Date.now().toString(36).slice(-5)
  dup.name=src.name+'（副本）'
  dup.builtIn=false;dup.version=1;dup.status='draft'
  list.push(dup)
 },()=>{render(true);toast('已复制知识模板：'+src.name)})
}

function publishKnowTpl(id){
 if(!isHQ())return toast('仅总部运营可发布知识模板')
 const list=ensureKnowledgeTemplates()
 const t=list.find(x=>x.id===id)
 if(!t)return toast('未找到知识模板')
 return runTaskMutation(()=>{
  t.version=(t.version||1)+1
  t.status='published'
 },()=>{render(true);toast(`知识模板「${t.name}」已发布至 v${t.version}`)})
}

/* ---------- 配置中心 Tab: 检索规则与评测集 (P3) ---------- */
function runSearchEval(){
 const cases=searchEvalAll()
 const details=cases.map(c=>{
  const ans=resolveAnswer(c.q,{area:'全国'})
  const exp=c.expect||{}
  let ok=true,got=''
  if(exp.id!=null){ok=ans.id===exp.id;got=`id=${ans.id??'none'}`}
  else if(exp.blocked!=null){ok=ans.blocked===exp.blocked;got=`blocked=${ans.blocked??'none'}`}
  else if(exp.clarify){ok=!!ans.clarify;got=`clarify=${!!ans.clarify}`}
  else if(exp.manual){ok=!!ans.manual;got=`manual=${!!ans.manual}`}
  else if(exp.noAnswer){ok=!ans.id&&!ans.blocked&&!ans.clarify&&!ans.manual;got=ans.id?`id=${ans.id}`:'noAnswer'}
  return {id:c.id,q:c.q,tag:c.tag||'',ok,expected:JSON.stringify(exp),got,reason:ans.reason||''}
 })
 const passed=details.filter(d=>d.ok).length
 const total=details.length
 return {total,passed,failed:total-passed,rate:total?Math.round(100*passed/total):100,details}
}

function runSingleSearchProbe(qRaw){
 const q=(qRaw||'').trim()
 if(!q)return toast('请输入一句测试问题')
 const ans=resolveAnswer(q,{area:'全国'})
 const matchedRules=searchRulesAll().filter(r=>{
  if(r.enabled===false||!r.pattern)return false
  try{return new RegExp(r.pattern,'i').test(q)}catch{return false}
 })
 const topCands=(typeof scored==='function'?scored(q,{area:'全国'}):[]).slice(0,3).map(x=>({
  id:x.a.id,title:x.a.title,score:Math.round(x.score||x.s||0)
 }))
 view.searchProbeResult={q,ans,matchedRules:matchedRules.map(r=>({id:r.id,name:r.name,boost:r.boost||0,route:!!r.route,docId:r.docId||0})),topCands}
 render(true)
}
function addProbeToEval(){
 const pr=view.searchProbeResult
 if(!pr||!pr.q)return toast('请先在上方实测一条问题')
 const list=searchEvalAll()
 if(list.some(c=>c.q===pr.q))return toast('该测试问句已在评测集中')
 const expect=pr.ans.blocked!=null?{blocked:pr.ans.blocked}:pr.ans.id!=null?{id:pr.ans.id}:pr.ans.clarify?{clarify:true}:pr.ans.manual?{manual:true}:{noAnswer:true}
 const id='EV-'+String(list.length+1).padStart(2,'0')
 return runTaskMutation(()=>{
  list.push({id,q:pr.q,expect,tag:'实测新增'})
 },()=>{render(true);toast(`已将「${pr.q}」加入 AI 语料评测集（${id}）`)})
}
function formatEvalExpect(exp={}){
 if(exp.id!=null){const d=doc(exp.id);return `命中 KB-${exp.id}${d?'（'+d.title.slice(0,14)+'）':''}`}
 if(exp.blocked!=null)return `强制禁言拦截（KB-${exp.blocked}）`
 if(exp.clarify)return '触发代际/配置追问澄清'
 if(exp.manual)return '转人工专员处理'
 if(exp.noAnswer)return '拒答（无命中不编造）'
 return '自定义校验'
}
function boostTierLabel(b){
 const n=+b||0
 return n>=110?'置顶':n>=80?'高优':n>=45?'中优':'轻度'
}

function searchConfigPanel(){
 const rules=searchRulesAll()
 const evList=searchEvalAll()
 const lastRes=view.lastSearchEval||null
 const pr=view.searchProbeResult||null
 const probeHtml=pr?(()=>{
  const hitDoc=pr.ans.id?doc(pr.ans.id):null
  const statusTag=pr.ans.blocked?tag('过期/熔断强制拦截','red'):hitDoc?tag('已命中 KB-'+hitDoc.id,'teal'):pr.ans.clarify?tag('触发澄清追问','orange'):pr.ans.manual?tag('转人工处理','purple'):tag('未命中（防编造拒答）','gray')
  return `<div class="subcard" style="margin-top:10px;background:#f7faff;border-color:#d5e4ff">
   <div class="between wrap" style="gap:8px">
    <div class="row wrap" style="gap:6px">${statusTag}<b>${hitDoc?esc(hitDoc.title):pr.ans.blocked?'拦截已失效/下架知识 KB-'+pr.ans.blocked:esc(pr.ans.q||pr.q)}</b></div>
    ${btn('addProbeToEval','+ 一键加入评测集','plus','light slim')}
   </div>
   <div class="row wrap muted" style="gap:8px;margin-top:6px;font-size:12px">
    <span>触发规则：${pr.matchedRules.length?pr.matchedRules.map(r=>tag(`${r.name} (+${r.boost})`,r.route?'teal':'blue')).join(' '):'自然语义与相似问法召回'}</span>
   </div>
   ${pr.topCands.length?`<div class="muted" style="font-size:12px;margin-top:6px">候选得分拆解：${pr.topCands.map((c,i)=>`${i+1}. KB-${c.id}《${esc(c.title.slice(0,16))}》（${c.score}分）`).join('　')}</div>`:''}
  </div>`
 })():''
 return `<div class="column" style="gap:14px">
  ${section('单句搜问实测（改完规则或知识后立即验效果）',
   `<p class="muted" style="margin:-4px 0 10px;font-size:12.5px">输入一线可能提出的一句话，即时查看命中知识、触发的加权规则与候选得分拆解，并可一键沉淀为固定评测用例。</p>
   <form class="row wrap" style="gap:8px" data-f="searchProbeTest">
    <input type="text" name="q" value="${esc(pr?.q||'')}" placeholder="例如：冬季胎压标准怎么答复 / 10月免息还能用吗 / 20寸轮毂续航…" style="flex:1;min-width:240px">
    <button class="primary slim">${ic('search',14)} 立即实测</button>
   </form>${probeHtml}`)}
  ${section('搜问加权与优先推荐规则',
   `<p class="muted" style="margin-top:0">配置高频关键词触发时的优先级加权与定向推荐目标，修改后即时生效；召回同时自动覆盖每篇知识的「相似问法」。</p>
   <div class="table-wrap"><table class="data-table">
    <thead><tr><th>规则名称</th><th>触发关键词</th><th>优先命中目标</th><th>优先级</th><th>推荐方式</th><th>状态</th><th>操作</th></tr></thead>
    <tbody>${rules.map(r=>{
     const d=r.docId?doc(r.docId):null
     return `<tr>
      <td><b>${esc(r.name||r.id)}</b></td>
      <td><span style="font-size:12.5px">${esc(String(r.pattern||'').replace(/\|/g,' / '))}</span></td>
      <td>${d?tag('KB-'+d.id+' · '+d.title.slice(0,12),'blue'):r.docId?tag('KB-'+r.docId,'blue'):r.folder?tag(folderShort(r.folder),'purple'):tag('全库泛匹配','gray')}</td>
      <td><b>${boostTierLabel(r.boost)}</b> <small class="muted">(+${r.boost||0})</small></td>
      <td>${r.route?tag(r.requireSeries?'确认车系后推荐':'直接优先推荐','teal'):tag('仅排序加分','gray')}</td>
      <td>${r.enabled!==false?tag('启用','teal'):tag('停用','gray')}</td>
      <td><div class="row" style="gap:4px">${btn('searchRuleEditModal','编辑','','outline slim',r.id)}${btn('searchRuleToggle',r.enabled!==false?'停用':'启用','','outline slim',r.id)}${btn('searchRuleDel','删除','','link err slim',r.id)}</div></td>
     </tr>`
    }).join('')}</tbody>
   </table></div>`,
   btn('searchRuleNewModal','新增推荐规则','plus','primary slim'))}
  ${section(`AI 语料与检索评测集（测知识与 AI 回答质量 · 共 ${evList.length} 条固定用例）`,
   `<p class="muted" style="margin:-4px 0 10px;font-size:12.5px">本评测用于验证知识库语料与 AI 搜问命中/拦截质量；面向一线员工的掌握度评估请使用「随堂小测 / 认证考核 / 摸底测」。</p>`+
   `${lastRes?`<div class="${lastRes.failed?'warn':'summary'}" style="margin-bottom:10px"><b>最近 AI 语料评测结果：${lastRes.passed} / ${lastRes.total} 通过（通过率 ${lastRes.rate}%）</b></div>`:''}
   <div class="table-wrap"><table class="data-table">
    <thead><tr><th style="width:72px">编号</th><th>评测问题</th><th>预期结果</th><th>场景标签</th>${lastRes?'<th style="width:90px">实测</th>':''}</tr></thead>
    <tbody>${evList.map(c=>{
     const det=lastRes?.details?.find(d=>d.id===c.id)
     return `<tr><td><b>${esc(c.id)}</b></td><td><b>${esc(c.q)}</b></td><td><span style="font-size:12.5px">${esc(formatEvalExpect(c.expect))}</span></td><td>${tag(c.tag||'评测','gray')}</td>${lastRes?`<td>${det?.ok?tag('通过','teal'):tag('未通过','red')}</td>`:''}</tr>`
    }).join('')}</tbody>
   </table></div>`,
   btn('runSearchEvalNow','运行 AI 语料评测集','circle-play','primary slim'))}
 </div>`
}

function openSearchRuleModal(ruleId=''){
 if(!isHQ())return toast('仅总部运营可维护检索规则')
 const r=ruleId?searchRulesAll().find(x=>x.id===ruleId):null
 const allDocs=(db.docs||[]).filter(a=>!a.archived&&!a.recalled)
 const curBoost=r?.boost??90
 const curTier=curBoost>=110?'120':curBoost>=80?'90':curBoost>=45?'60':'30'
 openModal(r?'编辑推荐规则 · '+r.name:'新增推荐规则',`<form data-f="searchRuleSave">
  <input type="hidden" name="id" value="${esc(r?.id||'')}">
  <div class="grid2">
   ${field('规则名称 *',input('name',r?.name||'','例如：冬季胎压专题推荐'))}
   ${field('优先命中知识（选填）',`<select name="docId"><option value="">不指定具体知识（按目录或全库加权）</option>${allDocs.map(d=>`<option value="${d.id}" ${Number(r?.docId)===d.id?'selected':''}>KB-${d.id} · ${esc(d.title.slice(0,24))}</option>`).join('')}</select>`)}
  </div>
  ${field('触发关键词 *（多个词用空格、逗号或竖线隔开）',input('pattern',r?.pattern||'','例如：冷态胎压 冬季胎压标准'))}
  <div class="grid2">
   ${field('推荐优先级',`<select name="prioTier" data-k="searchRuleTier"><option value="120" ${curTier==='120'?'selected':''}>置顶优先 (+120)</option><option value="90" ${curTier==='90'?'selected':''}>高优先级 (+90)</option><option value="60" ${curTier==='60'?'selected':''}>中优先级 (+60)</option><option value="30" ${curTier==='30'?'selected':''}>轻度加分 (+30)</option></select>`)}
   ${field('加分分值（0–200）',input('boost',String(curBoost),'0–200','number'))}
  </div>
  <div class="row spacing">
   <label class="chkchip"><input type="checkbox" name="route" value="1" ${r?.route?'checked':''}>命中关键词时直接优先推荐该知识</label>
   <label class="chkchip"><input type="checkbox" name="requireSeries" value="1" ${r?.requireSeries?'checked':''}>需先明确车型代际</label>
  </div>
  <div class="row spacing"><button class="primary">保存推荐规则</button>${btn('close','取消','','outline')}</div>
 </form>`)
}

function saveSearchRule(f){
 if(!isHQ())return toast('仅总部运营可维护检索规则')
 const name=(f.name||'').trim()
 const rawPat=(f.pattern||'').trim()
 const pattern=rawPat.includes('|')?rawPat:rawPat.split(/[\s,，、]+/).filter(Boolean).join('|')
 if(!name||!pattern)return toast('请填写规则名称与触发关键词')
 try{new RegExp(pattern,'i')}catch{return toast('触发关键词格式无效')}
 const list=searchRulesAll()
 const existing=f.id?list.find(x=>x.id===f.id):null
 const docId=f.docId?+f.docId:0
 const obj={
  id:existing?.id||('sr-'+Date.now().toString(36).slice(-5)),
  name,pattern,docId,folder:(f.folder||'').trim(),
  boost:Math.max(0,Math.min(300,+(f.boost||f.prioTier||60))),
  route:!!f.route,requireSeries:!!f.requireSeries,
  clarifyMsg:existing?.clarifyMsg||'',missMsg:existing?.missMsg||'',
  enabled:existing?existing.enabled!==false:true
 }
 return runTaskMutation(()=>{
  if(existing)Object.assign(existing,obj)
  else list.unshift(obj)
 },()=>{closeModal();render(true);toast('推荐规则已保存并即时生效')})
}

function toggleSearchRule(id){
 if(!isHQ())return toast('仅总部运营可维护检索规则')
 const r=searchRulesAll().find(x=>x.id===id)
 if(!r)return toast('未找到规则')
 return runTaskMutation(()=>{r.enabled=r.enabled===false},()=>{render(true);toast(`检索规则「${r.name}」已${r.enabled?'启用':'停用'}`)})
}

function delSearchRule(id){
 if(!isHQ())return toast('仅总部运营可维护检索规则')
 const dicts=ensureTrainDicts()
 dicts.searchRules=(dicts.searchRules||[]).filter(x=>x.id!==id)
 save();render(true);toast('已删除检索规则')
}
