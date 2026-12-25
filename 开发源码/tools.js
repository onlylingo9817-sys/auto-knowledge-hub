const issues=[{title:'App 远程控车无响应',id:110,stopOnYes:true,qs:['车辆状态是否已经刷新？','核对选中车辆和网络提示后是否恢复？']},{title:'未收到 OTA 升级推送',id:103,stopOnYes:true,qs:['系统升级页是否显示待安装任务？','是否已确认该车暂不在本次更新范围？']},{title:'车机蓝牙没有声音',id:118,stopOnYes:false,qs:['当前手机和车机的媒体来源是否一致？','在停车状态下核对音频输出后是否恢复？']},{title:'家充订单没有更新',id:107,stopOnYes:true,qs:['家充服务页是否显示最新进度？','服务商是否已给出新的跟进时间？']}]
function trouble(){
 const {issue=0,answers=[]}=view,x=issues[issue],a=doc(x.id),i=answers.length
 const finished=i>=x.qs.length||answers.at(-1)=='是'&&x.stopOnYes!==false
 const transfer=answers.at(-1)=='否'
 const text=[x.title,...answers.map((s,j)=>x.qs[j]+' '+s)].join('\n')
 return pageHead('服务排查','选择客户遇到的现象，按提示确认并记录结果。',btn('issue','重新排查','refresh-cw','outline',issue))+`<div class="split"><div class="column">${section('选择服务现象',row(...issues.map((e,j)=>btn('issue',e.title,'','chip '+(issue==j?'selected':''),j))))}
 ${section('排查记录',!valid(a)?empty('关联指引已失效','请转服务专员确认。',btn('gap','提交知识缺口','','outline',text)):`${answers.map((s,j)=>`<div class="between logitem"><p>${x.qs[j]}</p>${tag(s,s=='是'?'teal':'orange')}</div>`).join('')}
 ${finished?`<div class="summary"><b>${transfer?'建议转服务专员跟进':'已确认当前状态'}</b><p>${transfer?'请记录发生时间、设备版本和脱敏提示，生成服务工单。':'向客户说明当前状态和后续安排，确认还有没有其他疑问。'}</p></div>${row(btn('copy','复制排查记录','copy','outline',text),transfer?btn('serviceTicket','生成服务工单','message-square-plus','primary',text):btn('doneIssue','完成服务记录','check','primary',text))}`:`<div class="summary"><small>问题 ${i+1} / ${x.qs.length}</small><h3>${x.qs[i]}</h3></div>${row(btn('answer','是','check','primary','是'),btn('answer','否','x','outline','否'))}`}
 ${answers.length?btn('prevStep','上一步','arrow-left','link subtle spacing'):''}`)}
 ${db.serviceLogs?.length?section('已完成记录',db.serviceLogs.slice(0,5).map((x,si)=>`<div class="between logitem" style="align-items:flex-start;gap:8px"><p class="pre" style="margin:0;flex:1">${esc(x)}</p>${btn('delServiceLog','删除','trash-2','link err',si)}</div>`).join(''),btn('clearServiceLogs','清空记录','trash-2','link err')):''}</div>
 <div class="column">${valid(a)?section('关联处理指引',steps(a)+btn('doc','查看完整依据','book-open','link blueText',x.id)):''}</div></div>`
}

let prevCollapsedBeforeSplit=false
function toggleSplitPhone(){
 if(embedded)return
 if(dirty)return toast('请先保存草稿再开启手机分屏')
 splitPhone=!splitPhone
 let dock=$('#splitDock')
 if(!splitPhone){
  collapsed=prevCollapsedBeforeSplit
  dock?.remove();render(true);return
 }
 prevCollapsedBeforeSplit=collapsed
 collapsed=true
 if(!dock){
  dock=document.createElement('div');dock.id='splitDock'
  dock.innerHTML=`<div class="splitbar"><b>📱 零售通手机端 · 实时联调</b><div class="row">${btn('refreshSplit','刷新','refresh-cw','soft slim')}${btn('splitPreview','','x','soft slim')}</div></div><div class="splitbody"><iframe title="手机分屏联调" name="zq-split"></iframe></div><div class="splitfoot">左侧 PC 改口径/发必签 → 右侧手机端秒级同步</div>`
  document.body.append(dock)
  dock.querySelector('iframe').srcdoc='<!doctype html>'+template
 }
 render(true)
}
function syncSplitFrame(){
 if(!splitPhone||embedded)return
 const fr=$('#splitDock iframe')
 if(fr?.contentWindow?.putState&&!savingWorkflow&&!pendingSave)fr.contentWindow.putState(window.getState())
}

function preview(mode){
 if(dirty)return toast('请先保存草稿，再预览其他终端')
 previewMode=mode
 const width=mode=='phone'?390:850,height=mode=='phone'?844:1040,scale=Math.min(1,(innerHeight-112)/height,(innerWidth-30)/width)
 const currentFrame=$('#preview iframe[name="zq-preview"]')
 if(currentFrame){
  Object.assign(currentFrame.style,{width:width+'px',height:height+'px',transform:'scale('+scale+')'})
  Object.assign(currentFrame.parentElement.style,{width:width*scale+'px',height:height*scale+'px'})
  for(const button of $$('#preview [data-a=preview]'))button.className=button.dataset.v===mode?'light':'soft'
  return
 }
 actorAtPreview=whoAmI()
 $('#preview').innerHTML=`<div class="previewbar"><div class="row">${btn('endPreview','电脑端','monitor','soft')}${btn('preview','平板','tablet',mode=='pad'?'light':'soft','pad')}${btn('preview','手机','smartphone',mode=='phone'?'light':'soft','phone')}</div>${mini('endPreview','x','关闭预览')}</div><div class="frame" style="width:${width*scale}px;height:${height*scale}px"><iframe title="终端预览" name="zq-preview" style="width:${width}px;height:${height}px;transform:scale(${scale})"></iframe></div><div class="previewnote">可直接操作 · 与当前电脑端共享本地演示进度</div>`
 document.body.style.overflow='hidden'
 $('#preview iframe').srcdoc='<!doctype html>'+template
}
window.startFrom=(frameName)=>JSON.parse(JSON.stringify({view:frameName=='zq-split'?{p:'home'}:view,stack:[],conversation,ctx,homeTab}))
function endPreview(){
 if($('.publicframe')){$('#preview').innerHTML='';document.body.style.overflow='';return}
 const child=$('#preview iframe')?.contentWindow
 if(child&&child.allowLeave&&!child.allowLeave())return
 if(actorAtPreview!=whoAmI())purgeRoleView()
 else if(view.p=='edit'&&child?.finishedEdit)view={p:'manage'}
 $('#preview').innerHTML='';document.body.style.overflow='';render(true)
}
