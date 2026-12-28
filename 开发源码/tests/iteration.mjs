import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HTML_PATH = path.resolve(__dirname, '../../知擎汽车知识库.html');
const FILE_URL = 'file://' + encodeURI(HTML_PATH);

const results = [];
function pass(id, title, detail = '') {
  results.push({ id, title, ok: true, detail });
  console.log(`PASS [${id}] ${title}${detail ? ' — ' + detail : ''}`);
}
function fail(id, title, detail = '') {
  results.push({ id, title, ok: false, detail });
  console.error(`FAIL [${id}] ${title}${detail ? ' — ' + detail : ''}`);
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function run() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });

  // I01: v7 -> v8 无损迁移 + .bak.v7 备份与恢复
  try {
    await page.goto(FILE_URL);
    await page.waitForSelector('header');
    const mig = await page.evaluate(() => {
      const wsKey = typeof primaryKey !== 'undefined' ? primaryKey : 'mi.auto.fusion.202612.v7';
      if (!localStorage.getItem(wsKey)) save();
      const cur = JSON.parse(localStorage.getItem(wsKey));
      const v7 = structuredClone(cur);
      delete v7.schemaVersion;
      delete v7.dicts;
      delete v7.vehicleTemplates;
      delete v7.taskRules;
      delete v7.changeEvents;
      v7.tasks = { services: ['旧版服务排查记录A'] };
      v7.vehicles = (v7.vehicles || []).map(v => {
        const c = structuredClone(v);
        c.powertrain = (c.bodyType || '').includes('增程') ? '增程 EREV' : '纯电 BEV';
        delete c.templateId;
        return c;
      });
      localStorage.setItem(wsKey, JSON.stringify(v7));
      localStorage.removeItem(wsKey + '.bak.v7');
      return { wsKey, docCount: (v7.docs || []).length, vehCount: (v7.vehicles || []).length };
    });
    await page.reload();
    await page.waitForSelector('header');
    const after = await page.evaluate((wsKey) => {
      const d = JSON.parse(localStorage.getItem(wsKey));
      const bak = localStorage.getItem(wsKey + '.bak.v7');
      return {
        schemaVersion: d.schemaVersion,
        hasBak: !!bak,
        docCount: (d.docs || []).length,
        vehCount: (d.vehicles || []).length,
        serviceLogs: d.serviceLogs,
        tasksIsArray: Array.isArray(d.tasks),
        powertrains: (d.vehicles || []).map(v => v.powertrain)
      };
    }, mig.wsKey);
    assert(after.schemaVersion === 8, 'schemaVersion 应为 8');
    assert(after.hasBak, '应自动生成 .bak.v7 备份');
    assert(after.docCount === mig.docCount, '文档数量迁移前后应一致');
    assert(Array.isArray(after.serviceLogs) && after.serviceLogs.includes('旧版服务排查记录A'), '旧服务记录应迁入 db.serviceLogs');
    assert(after.tasksIsArray, 'db.tasks 应为任务数组');
    assert(after.powertrains.every(p => ['bev', 'erev', 'ice'].includes(p)), '车型 powertrain 应归一化为字典 ID');
    pass('I01', 'v7→v8 无损迁移与备份', `docs=${after.docCount}, serviceLogs=${after.serviceLogs.length}`);
  } catch (e) {
    fail('I01', 'v7→v8 无损迁移与备份', e.message);
  }

  // I02: 顶栏任务徽标与首页「今天要办的事」卡片 + 任务中心 3 Tab 收敛与超期筛选
  try {
    await page.click('[data-a="go"][data-v="home"]');
    await page.waitForSelector('.home-tasks-card');
    const hasBadge = await page.locator('[data-a="go"][data-v="tasks"]').count();
    assert(hasBadge > 0, '顶栏应有任务中心入口');
    await page.click('[data-a="go"][data-v="tasks"]');
    await page.waitForSelector('.task-kpis');
    const tabs = await page.locator('[data-a="taskTab"]').count();
    const hasOverdueChip = await page.locator('[data-a="toggleTaskOverdue"]').count();
    assert(tabs === 3 && hasOverdueChip > 0, `任务中心应收敛为 3 个分栏 Tab 且带已超期筛选芯片（tabs=${tabs}）`);
    pass('I02', '任务中心入口与首页卡片', `tabs=${tabs}`);
  } catch (e) {
    fail('I02', '任务中心入口与首页卡片', e.message);
  }

  // I03: 手动新建任务 + 状态流转（开始/完成/指派/忽略）+ 同类去重
  try {
    await page.click('[data-a="taskNewModal"]');
    await page.fill('form[data-f="taskNew"] input[name="title"]', '核对冬季续航话术口径');
    await page.click('form[data-f="taskNew"] button.primary');
    await page.waitForTimeout(150);
    const taskId = await page.evaluate(() => {
      const t = (db.tasks || []).find(x => x.title === '核对冬季续航话术口径');
      return t ? t.id : null;
    });
    assert(!!taskId, '新建任务应写入 db.tasks');
    await page.click(`[data-a="taskStart"][data-v="${taskId}"]`);
    const st1 = await page.evaluate(id => db.tasks.find(x => x.id === id)?.status, taskId);
    assert(st1 === 'in_progress', '点击开始后状态应为 in_progress');
    await page.click(`[data-a="taskCompleteModal"][data-v="${taskId}"]`);
    await page.fill('form[data-f="taskComplete"] textarea[name="evidence"]', '已核对完成并同步门店');
    await page.click('form[data-f="taskComplete"] button.primary');
    const st2 = await page.evaluate(id => db.tasks.find(x => x.id === id)?.status, taskId);
    assert(st2 === 'done', '提交回执后状态应为 done');
    pass('I03', '任务全生命周期流转', `taskId=${taskId}`);
  } catch (e) {
    fail('I03', '任务全生命周期流转', e.message);
  }

  // I04: 知识与检索配置（动态字典 + 车型模板）+ 全局设置（任务规则）
  try {
    await page.evaluate(() => nav('kbConfig', { kbCfgSub: 'dicts' }));
    await page.waitForTimeout(100);
    assert(await page.evaluate(() => view.p === 'vehTplMgr' && view.vehTplMgrTab === 'dicts'), '旧 kbConfig/dicts 入口应兼容重定向至 vehTplMgr 字典子 Tab');
    await page.click('[data-a="dictAddModal"][data-v="powertrainTypes"]');
    await page.fill('form[data-f="dictAdd"] input[name="id"]', 'phev');
    await page.fill('form[data-f="dictAdd"] input[name="label"]', '插电混动 PHEV');
    await page.fill('form[data-f="dictAdd"] input[name="short"]', 'PHEV');
    await page.click('form[data-f="dictAdd"] button.primary');
    const hasPhev = await page.evaluate(() => (db.dicts?.powertrainTypes || []).some(x => x.id === 'phev'));
    assert(hasPhev, '新增 PHEV 动力类型应落入 db.dicts.powertrainTypes');

    const tplCnt = await page.evaluate(() => (db.vehicleTemplates || []).length);
    assert(tplCnt >= 3, '默认应有至少 3 套车型模板（BEV/EREV/ICE）');

    await page.evaluate(() => nav('config', { cfgSub: 'taskRules' }));
    await page.waitForTimeout(100);
    const ruleCnt = await page.evaluate(() => (db.taskRules || []).length);
    assert(ruleCnt >= 5, '默认应有任务规则');
    pass('I04', '域内配置字典/车型模板与全局任务规则', `tpls=${tplCnt}, rules=${ruleCnt}`);
  } catch (e) {
    fail('I04', '域内配置字典/车型模板与全局任务规则', e.message);
  }

  // I05 + I10: 车型后台动态动力筛选 + 燃油车 ICE 建档 + 自动触发任务 + 完备度进度条 + 状态切换预检
  try {
    await page.evaluate(() => nav('vehAdmin'));
    await page.waitForTimeout(100);
    const phevChip = await page.locator('[data-a="setModelPt"][data-v="phev"]').count();
    assert(phevChip > 0, '车型档案管理动力筛选应动态出现新增的 PHEV');

    await page.click('[data-a="newVehicleWizard"]');
    await page.selectOption('form[data-f="saveNewVehicle"] select[name="spuCode"]', 'SPU-ICE-2027');
    await page.click('form[data-f="saveNewVehicle"] button.primary');
    await page.waitForTimeout(150);

    const iceState = await page.evaluate(() => {
      const v = (db.vehicles || []).find(x => x.name === '燃油示范 SUV');
      const tasks = (db.tasks || []).filter(t => t.objectId === '燃油示范 SUV');
      return { found: !!v, powertrain: v?.powertrain, templateId: v?.templateId, taskCount: tasks.length, editMode: !!view.vehEditMode };
    });
    assert(iceState.found && iceState.powertrain === 'ice', '应成功建立燃油车 ICE 档案');
    assert(iceState.editMode, '新建后应自动进入维护模式');
    assert(iceState.taskCount >= 1, '新建车型应自动触发下游联动任务');

    const hasColdBanner = await page.locator('.veh-cold-banner').count();
    assert(hasColdBanner > 0, '冷启动新车在维护态应展示冷启动引导条');

    await page.click('[data-a="vehEditBase"]');
    await page.waitForSelector('.modal [data-a="setVehStatus"][data-v="燃油示范 SUV|在售主力"]');
    await page.click('.modal [data-a="setVehStatus"][data-v="燃油示范 SUV|在售主力"]');
    await page.waitForSelector('[data-a="confirmVehStatus"]');
    await page.click('[data-a="confirmVehStatus"]');
    const newStatus = await page.evaluate(() => (db.vehicles || []).find(x => x.name === '燃油示范 SUV')?.status);
    assert(newStatus === '在售主力', '状态预检弹窗确认后应切换为在售主力');
    pass('I05', 'ICE 车型建档/完备度/状态预检/自动任务联动', `autoTasks=${iceState.taskCount}`);
  } catch (e) {
    fail('I05', 'ICE 车型建档/完备度/状态预检/自动任务联动', e.message);
  }

  // P1-A (方案 I04): 版型列可配置闭环（可视化新增列 -> trimColumnsOf -> formatTrimsText/parseTrimsText -> 渲染与内联编辑）
  try {
    // Item 46 Wave 1：旧车型模板编辑面板已下线，版型列统一在参数字段主表维护并驱动解析/渲染/编辑保存
    await page.evaluate(() => nav('vehTplMgr', { vehTplMgrTab: 'fields', fieldDictVt: 'all', fieldDictQ: '' }));
    await page.waitForSelector('[data-a="fieldDictAddToggle"]');
    await page.click('[data-a="fieldDictAddToggle"]');
    await page.waitForSelector('form[data-f="addFieldTplRow"]');
    await page.uncheck('#fieldDictAddForm input[name="vehicleTypes"][value="all"]');
    await page.check('#fieldDictAddForm input[name="vehicleTypes"][value="ice"]');
    await page.fill('#fieldDictAddForm input[name="label"]', '变速箱型号');
    await page.fill('#fieldDictAddForm input[name="ph"]', '爱信 8AT');
    await page.selectOption('#fieldDictAddForm select[name="scope"]', 'trim');
    await page.click('#fieldDictAddForm button[type="submit"]');
    await page.waitForTimeout(150);

    const roundTrip = await page.evaluate(() => {
      const v = (db.vehicles || []).find(x => x.name === '燃油示范 SUV');
      const cols = trimColumnsOf(v);
      const gCol = cols.find(c => c.label === '变速箱型号');
      const vals1 = { name: '2.0T 舒享版', price: '20.99 万', trimStatus: '在售', drive: '前置前驱', fuelCons: '7.1 L/100km', engine: '2.0T 185kW', displacement: '2.0T 185kW', [gCol?.key || 'gearbox']: '爱信 8AT' };
      const vals2 = { ...vals1, name: '2.0T 豪华版', fuelCons: '7.2 L/100km' };
      const vals3 = { ...vals1, name: '2.0T 四驱旗舰', drive: '适时四驱', fuelCons: '7.6 L/100km', [gCol?.key || 'gearbox']: '采埃孚 8AT' };
      const raw = [vals1, vals2, vals3].map(o => cols.map(c => o[c.key] || c.ph || '标配').join('\t')).join('\n');
      const parsed = parseTrimsText(raw, cols);
      const formatted = formatTrimsText(parsed, cols);
      window.__p1aGearKey = gCol?.key || '';
      return { gKey: gCol?.key || '', hasGearboxCol: !!gCol, parsedLen: parsed.length, g2: gCol ? readTrimFieldValue(parsed[2], gCol.key) : '', formattedLines: formatted.split('\n').length };
    });
    assert(roundTrip.hasGearboxCol && roundTrip.gKey, '统一字段主表新增变速箱字段后，trimColumnsOf 应按主表单源投影该列');
    assert(roundTrip.parsedLen === 3 && roundTrip.g2 === '采埃孚 8AT', 'parseTrimsText 应按主表列解析 3 行版型与变速箱列');
    assert(roundTrip.formattedLines === 3, 'formatTrimsText 应按主表列序列化 3 行版型');

    const gKey = roundTrip.gKey;
    await page.evaluate(() => nav('vehAdmin', { modelId: '燃油示范 SUV', vehEditMode: true, vehTab: 'spec' }));
    await page.waitForSelector('[data-a="vehExcelPaste"]');
    await page.click('[data-a="vehExcelPaste"]');
    const pasteRaw = await page.evaluate(() => {
      const v = (db.vehicles || []).find(x => x.name === '燃油示范 SUV');
      const cols = trimColumnsOf(v);
      const gk = window.__p1aGearKey;
      const base = { trimStatus: '在售', drive: '前置前驱', fuelCons: '7.1 L/100km', price: '20.99 万' };
      const mk = (name, over) => cols.map(c => ({ ...base, ...over })[c.key] || (c.key === 'name' ? name : (c.key === gk ? '爱信 8AT' : '标配'))).join('\t');
      return [mk('2.0T 舒享版', {}), mk('2.0T 豪华版', { fuelCons: '7.2 L/100km' }), mk('2.0T 四驱旗舰', { drive: '适时四驱', fuelCons: '7.6 L/100km', [gk]: '采埃孚 8AT' })].join('\n');
    });
    await page.fill('form[data-f="applyExcelPaste"] textarea[name="raw"]', pasteRaw);
    await page.click('form[data-f="applyExcelPaste"] button.primary');
    await page.waitForSelector('.vtm-table');

    const matrixCheck = await page.evaluate((gk) => {
      const txt = document.querySelector('.vtm-table')?.innerText || '';
      const inp = document.querySelector(`input[data-veh-cell="燃油示范 SUV|2.0T 四驱旗舰|${gk}"]`);
      if (inp) { inp.value = '采埃孚 8AT Pro'; inp.dispatchEvent(new Event('change', { bubbles: true })); }
      const { target } = vehWorkObj('燃油示范 SUV');
      const rowObj = (target?.trims || []).find(t => t.trim === '2.0T 四驱旗舰');
      const saved = rowObj ? (rowObj[gk] ?? readTrimFieldValue(rowObj, gk)) : undefined;
      return { hasColLabel: txt.includes('变速箱型号'), hasVal: txt.includes('2.0T 四驱旗舰'), saved };
    }, gKey);
    assert(matrixCheck.hasColLabel && matrixCheck.hasVal, '转置参数矩阵应渲染主表自定义列「变速箱型号」与 3 个版型');
    assert(matrixCheck.saved === '采埃孚 8AT Pro', '主表自定义列内联编辑应正确写回车型档案');
    pass('P1-A', '版型列可配闭环（模板列驱动解析/渲染/编辑保存）', `trims=3, gearbox=${matrixCheck.saved}`);
  } catch (e) {
    fail('P1-A', '版型列可配闭环（模板列驱动解析/渲染/编辑保存）', e.message);
  }

  // P1-B (方案 P1 配置表导入候选确认): 解析列映射 + 字段候选确认 + 完备度/预检联动
  try {
    await page.evaluate(() => nav('vehAdmin'));
    await page.click('[data-a="newVehicleWizard"]');
    await page.selectOption('form[data-f="saveNewVehicle"] select[name="spuCode"]', 'SPU-ICE-TEST-2027');
    await page.click('form[data-f="saveNewVehicle"] button.primary');
    await page.waitForSelector('[data-a="vehAiUpload"]');

    const beforeRd = await page.evaluate(() => vehicleReadiness(vehRecordByName('燃油导入测试 SUV')).done);
    await page.click('[data-a="vehAiUpload"]');
    await page.waitForSelector('[data-a="vehCfgLoadSample"]');
    await page.click('[data-a="vehCfgLoadSample"]');
    await page.click('form[data-f="parseVehConfigSheet"] button[type="submit"]');
    await page.waitForSelector('.veh-drawer');

    const drawerInfo = await page.evaluate(() => ({
      txt: document.querySelector('.veh-drawer')?.innerText || '',
      hasMap: (view.vehDrawer?.columnMap || []).length >= 4,
      fieldCnt: (view.vehDrawer?.fieldCandidates || []).length
    }));
    assert(drawerInfo.hasMap && drawerInfo.txt.includes('模板列自动映射'), '配置表解析后应展示模板列自动映射候选');
    assert(drawerInfo.fieldCnt >= 4, '应抽取至少 4 项档案字段候选');

    await page.click('[data-a="vehAiTab"][data-v="fields"]');
    await page.waitForSelector('input[data-k="aiPickFld"]');
    await page.click('[data-a="vehAiApply"]');
    await page.waitForTimeout(120);

    const afterImport = await page.evaluate(() => {
      const v = vehRecordByName('燃油导入测试 SUV');
      const { target } = vehWorkObj('燃油导入测试 SUV');
      const rd = vehicleReadiness(v);
      return {
        rdDone: rd.done,
        rdTotal: rd.total,
        trimCnt: (target?.trims || []).length,
        hasRedline: !!(target?.sales?.redline),
        hasSource: !!(target?.fieldSources?.trims?.source)
      };
    });
    assert(afterImport.trimCnt >= 2 && afterImport.hasRedline && afterImport.hasSource, '确认后应写回版型、字段候选与来源溯源');
    assert(afterImport.rdTotal === 7, `移除交付核验清单后车型完备度分母应为 7（actual=${afterImport.rdTotal}）`);
    assert(afterImport.rdDone > beforeRd, `导入后档案完备度应提升（${beforeRd} -> ${afterImport.rdDone}）`);

    await page.click('[data-a="vehEditBase"]');
    await page.waitForSelector('.modal [data-a="setVehStatus"][data-v="燃油导入测试 SUV|在售主力"]');
    await page.click('.modal [data-a="setVehStatus"][data-v="燃油导入测试 SUV|在售主力"]');
    const preflightTxt = await page.locator('.modal').innerText();
    assert(preflightTxt.includes(`${afterImport.rdDone}/7`), '状态流转预检应联动展示导入后的最新完备度');
    await page.click('.modal [data-a="close"]');
    pass('P1-B', '车型配置表导入候选确认与完备度/预检联动', `readiness ${beforeRd}/7 -> ${afterImport.rdDone}/7`);
  } catch (e) {
    fail('P1-B', '车型配置表导入候选确认与完备度/预检联动', e.message);
  }

  // P2-A (方案 I07/I08/I09): 知识模板配置化 + 目录绑定 + Major 发布任务包 vs Minor 不建复核任务
  try {
    await page.evaluate(() => nav('kbConfig', { kbCfgSub: 'knowTpl' }));
    await page.waitForSelector('[data-a="knowTplNewModal"]');
    await page.click('[data-a="knowTplNewModal"]');
    await page.fill('form[data-f="knowTplSave"] input[name="name"]', '竞品速查卡模板');
    await page.fill('form[data-f="knowTplSave"] input[name="badge"]', '竞品卡');
    await page.waitForSelector('#knowTplRowsWrap');
    await page.locator('#knowTplRowsWrap [data-kt-row]').nth(0).locator('[data-kt-f="label"]').fill('核心对比点');
    await page.locator('#knowTplRowsWrap [data-kt-row]').nth(1).locator('[data-kt-f="label"]').fill('对客避坑口径');
    await page.click('form[data-f="knowTplSave"] button.primary');
    await page.waitForTimeout(120);

    const ktplRes = await page.evaluate(() => {
      const t = (db.knowledgeTemplates || []).find(x => x.name === '竞品速查卡模板');
      if (!t) return { found: false };
      patchDirAuthRule('prod-su7', { knowledgeTemplateId: t.id });
      openDirectNewCanvas({ folder: 'prod-su7' });
      const labels = (pages || []).map(b => b.label);
      dirty = false;
      return { found: true, id: t.id, tplApplied: view.data?.tpl === t.id, labels };
    });
    assert(ktplRes.found && ktplRes.tplApplied && ktplRes.labels.includes('核心对比点'), '新建知识模板并绑定目录后，在该目录新建知识应自动带出骨架');

    const pubRes = await page.evaluate(() => {
      const beforeIds = new Set((db.tasks || []).map(t => t.id));
      const maj = emitChangeEvent({ action: 'doc.publish.major', objectType: 'doc', objectId: 101, level: 'major', summary: 'KB-101 核心改版发布', payload: { title: doc(101).title, folder: doc(101).folder, v: '2.2' } });
      const majorTypes = maj.tasks.map(t => t.type);
      const min = emitChangeEvent({ action: 'doc.publish.minor', objectType: 'doc', objectId: 102, level: 'minor', summary: 'KB-102 轻量修订发布', payload: { title: doc(102).title, folder: doc(102).folder, v: '2.1.1' } });
      const minorReviewTasks = min.tasks.filter(t => ['review_course', 'review_question', 'review_drill'].includes(t.type));
      return { majorTypes, minorReviewCount: minorReviewTasks.length, addedCount: (db.tasks || []).filter(t => !beforeIds.has(t.id)).length };
    });
    assert(pubRes.majorTypes.includes('review_course') && pubRes.majorTypes.includes('review_question') && pubRes.majorTypes.includes('review_drill'), 'Major 发布应自动生成课程/题目/演练复核任务包');
    assert(pubRes.minorReviewCount === 0, 'Minor 发布不应生成下游资产复核任务');
    pass('P2-A', '知识模板配置化与 Major/Minor 发布任务包分化', `majorTasks=${pubRes.majorTypes.join(',')}`);
  } catch (e) {
    fail('P2-A', '知识模板配置化与 Major/Minor 发布任务包分化', e.message);
  }

  // P2-B (方案 I13): 换版复核按人分派 + 非负责人看不到处理按钮 + 复核完成自动核销任务
  try {
    await page.evaluate(() => {
      const a = doc(101);
      a.v = '2.2';
      a.trainReviewPending = true;
      nav('ticket', { sub: 'sync' });
    });
    await page.waitForSelector('[data-a="assignReviewModal"][data-v="101"]');
    await page.click('[data-a="assignReviewModal"][data-v="101"]');
    await page.selectOption('form[data-f="assignReviewSave"] select[name="assigneeRole"]', 'tech');
    await page.fill('form[data-f="assignReviewSave"] input[name="assignee"]', '张技术复核');
    await page.click('form[data-f="assignReviewSave"] button.primary');
    await page.waitForTimeout(120);

    const nonOwnerCheck = await page.evaluate(() => {
      const tasks = (db.tasks || []).filter(t => t.objectType === 'doc' && String(t.objectId) === '101' && ['review_course', 'review_question', 'review_drill'].includes(t.type) && isTaskOpen(t));
      const allAssignedTech = tasks.length >= 3 && tasks.every(t => t.assigneeRole === 'tech' && t.assignee === '张技术复核');
      const htmlAsHq = reviewActions(doc(101));
      const hasActionBtnAsNonOwner = /data-a="(renewCourse|editDiagQ|editDrillModal)"/.test(htmlAsHq);
      return { taskCount: tasks.length, allAssignedTech, hasActionBtnAsNonOwner, showsOwnerTag: htmlAsHq.includes('张技术复核') };
    });
    assert(nonOwnerCheck.allAssignedTech, '分派后所有关联换版复核任务责任人应同步为 tech / 张技术复核');
    assert(!nonOwnerCheck.hasActionBtnAsNonOwner && nonOwnerCheck.showsOwnerTag, '非被分派负责人不应看到复核处理按钮，仅显示已派责任人');

    // 改派回 hq 并完成题目和演练复核，校验关联任务自动闭环核销
    await page.click('[data-a="assignReviewModal"][data-v="101"]');
    await page.selectOption('form[data-f="assignReviewSave"] select[name="assigneeRole"]', 'hq');
    await page.fill('form[data-f="assignReviewSave"] input[name="assignee"]', '总部运营');
    await page.click('form[data-f="assignReviewSave"] button.primary');
    await page.waitForTimeout(100);

    await page.evaluate(() => newDiagQModal('KP-P01', 'DQ-1'));
    await page.click('[data-f="addDiagQ"] button.primary');
    await page.evaluate(() => newDrillModal('KP-P01', 'DR-01'));
    await page.click('[data-f="saveDrill"] button.primary');

    const closedCheck = await page.evaluate(() => {
      const qTask = (db.tasks || []).find(t => t.objectType === 'doc' && String(t.objectId) === '101' && t.type === 'review_question' && String(t.targetId) === 'DQ-1');
      const dTask = (db.tasks || []).find(t => t.objectType === 'doc' && String(t.objectId) === '101' && t.type === 'review_drill' && String(t.targetId) === 'DR-01');
      return { qDone: qTask?.status === 'done' && !!qTask?.closedAt, dDone: dTask?.status === 'done' && !!dTask?.closedAt };
    });
    assert(closedCheck.qDone && closedCheck.dDone, '完成题目与演练复核后，对应任务中心任务应自动闭环为 done');
    pass('P2-B', '换版复核按人分派、权限隔离与任务自动核销', `assignedTasks=${nonOwnerCheck.taskCount}`);
  } catch (e) {
    fail('P2-B', '换版复核按人分派、权限隔离与任务自动核销', e.message);
  }

  // P2-C (方案 I12 + 工单 SLA/负责人): 工单 SLA 时限、超期标记、负责人指派与任务联动闭环
  try {
    const tkInfo = await page.evaluate(() => {
      const t = submitTicket('合规风险举报', '展厅海报疑似出现旧版免息截止日期，请紧急核实', 101);
      nav('ticket', { sub: 'blind' });
      return { id: t.id, dueAt: t.dueAt, expectedDue: addDays(today(), 1), assignee: t.assignee };
    });
    assert(tkInfo.dueAt === tkInfo.expectedDue, '合规风险举报工单 SLA 应为 1 天');
    await page.waitForSelector(`[data-a="assignTicketModal"][data-v="${tkInfo.id}"]`);
    await page.click(`[data-a="assignTicketModal"][data-v="${tkInfo.id}"]`);
    await page.selectOption('form[data-f="assignTicketSave"] select[name="assigneeRole"]', 'support');
    await page.fill('form[data-f="assignTicketSave"] input[name="assignee"]', '王合规专员');
    await page.fill('form[data-f="assignTicketSave"] input[name="dueAt"]', '2026-12-01');
    await page.click('form[data-f="assignTicketSave"] button.primary');
    await page.waitForTimeout(120);

    const slaState = await page.evaluate(tid => {
      const t = db.tickets.find(x => x.id === tid);
      const task = (db.tasks || []).find(x => x.objectType === 'ticket' && String(x.objectId) === String(tid));
      const mainTxt = document.querySelector('main')?.innerText || '';
      return {
        assignee: t?.assignee,
        taskAssignee: task?.assignee,
        taskRole: task?.assigneeRole,
        overdue: ticketOverdue(t),
        showsOverdue: mainTxt.includes('处理已超期'),
        showsAssignee: mainTxt.includes('负责人：王合规专员')
      };
    }, tkInfo.id);
    assert(slaState.assignee === '王合规专员' && slaState.taskAssignee === '王合规专员' && slaState.taskRole === 'support', '指派工单负责人应同步更新工单与任务中心任务');
    assert(slaState.overdue && slaState.showsOverdue && slaState.showsAssignee, '超期工单应展示 SLA 超期标记与负责人');

    await page.click(`[data-a="resolve"][data-v="${tkInfo.id}"]`);
    await page.fill('.modal textarea', '已下架旧海报并核对最新口径');
    await page.click(`[data-a="resolved"][data-v="${tkInfo.id}"]`);
    const tkDone = await page.evaluate(tid => {
      const t = db.tickets.find(x => x.id === tid);
      const task = (db.tasks || []).find(x => x.objectType === 'ticket' && String(x.objectId) === String(tid));
      return t?.state === '已解决' && task?.status === 'done';
    }, tkInfo.id);
    assert(tkDone, '工单解决后对应任务应自动闭环为 done');
    pass('P2-C', '工单 SLA 时限、超期提醒、负责人指派与任务闭环', `ticket=#${tkInfo.id}`);
  } catch (e) {
    fail('P2-C', '工单 SLA 时限、超期提醒、负责人指派与任务闭环', e.message);
  }

  // P2-D (方案 I11): 目录改名 / 移动 / 删除影响面计算、事件触发与任务生成闭环
  try {
    await page.evaluate(() => nav('catalogCfg'));
    await page.click('[data-a="editDirRule"][data-v="prod-su7"]');
    await page.click('[data-a="dirImpactModal"][data-v="prod-su7"]');
    const impModalTxt = await page.locator('.modal').innerText();
    assert(impModalTxt.includes('目录变更影响面预览') && impModalTxt.includes('已发布知识'), '应支持打开目录影响面预览弹窗');
    await page.click('.modal [data-a="close"]');

    await page.fill('.cat-inspector [name="dirName"]', 'SU7 系列核心专题');
    await page.click('form[data-f="saveDirRule"] button[type="submit"]');
    await page.waitForTimeout(100);

    await page.evaluate(() => moveChildFolder('prod-yu7', 'sales'));
    await page.waitForTimeout(100);

    const dirEvtCheck = await page.evaluate(() => {
      const renEvt = (db.changeEvents || []).find(e => e.action === 'dir.renamed' && e.objectId === 'prod-su7');
      const movEvt = (db.changeEvents || []).find(e => e.action === 'dir.moved' && e.objectId === 'prod-yu7');
      const renTask = (db.tasks || []).find(t => t.ruleId === 'rule-dir-rename' && t.objectId === 'prod-su7');
      const movTask = (db.tasks || []).find(t => t.ruleId === 'rule-dir-move' && t.objectId === 'prod-yu7');
      return {
        hasRenEvt: !!renEvt && (renEvt.impact?.docs?.length || 0) > 0,
        hasMovEvt: !!movEvt,
        hasRenTask: !!renTask,
        hasMovTask: !!movTask
      };
    });
    assert(dirEvtCheck.hasRenEvt && dirEvtCheck.hasRenTask, '目录改名应计算影响面、写入 dir.renamed 事件并生成核验任务');
    assert(dirEvtCheck.hasMovEvt && dirEvtCheck.hasMovTask, '目录移动应写入 dir.moved 事件并生成归属核验任务');

    // 验证自定义目录删除影响面与迁移任务
    const delDirId = await page.evaluate(() => {
      const id = 'cf-test-del';
      db.customFolders = db.customFolders || [];
      db.customFolders.push({ id, parent: 'prod', name: '待删除临时目录', d: 0 });
      db.docs.unshift({ ...structuredClone(doc(101)), id: 998, folder: id, title: '临时目录测试文档' });
      save();
      openDelFolderModal(id);
      return id;
    });
    await page.waitForSelector('form[data-f="confirmDelFolder"]');
    await page.click('form[data-f="confirmDelFolder"] button.danger');
    await page.waitForTimeout(100);
    const delCheck = await page.evaluate(id => {
      const migratedDoc = doc(998);
      const delTask = (db.tasks || []).find(t => t.ruleId === 'rule-dir-migrate' && t.objectId === id);
      return { movedOut: !!migratedDoc && migratedDoc.folder !== id, hasDelTask: !!delTask };
    }, delDirId);
    assert(delCheck.movedOut && delCheck.hasDelTask, '目录删除后应迁出文档并生成 dir_migrate 任务');
    // 清理本用例临时注入的 998 文档，避免污染后续「零浏览沉睡文档」等全量统计断言
    await page.evaluate(() => { db.docs = db.docs.filter(a => a.id !== 998); save(); });
    pass('P2-D', '目录改名/移动/删除影响面计算与任务联动闭环');
  } catch (e) {
    fail('P2-D', '目录改名/移动/删除影响面计算与任务联动闭环', e.message);
  }

  // P3-A: 培训字典可配（培训类型+子类、节点种类、对照方式）并在新建项目页即时生效
  try {
    await page.evaluate(() => nav('trainConfig', { trainCfgSub: 'trainDict' }));
    await page.waitForSelector('[data-a="newTypeModal"]');
    await page.click('[data-a="newTypeModal"]');
    await page.fill('form[data-f="addTrainType"] input[name="name"]', '季度复训');
    await page.fill('form[data-f="addTrainType"] input[name="subs"]', '春季复训 / 冬季复训');
    await page.fill('form[data-f="addTrainType"] input[name="cycle"]', '15');
    await page.click('form[data-f="addTrainType"] button.primary');
    await page.waitForTimeout(100);

    await page.click('[data-a="newNodeKindModal"]');
    await page.fill('form[data-f="saveNodeKind"] input[name="k"]', 'workshop');
    await page.fill('form[data-f="saveNodeKind"] input[name="name"]', '共创工作坊');
    await page.fill('form[data-f="saveNodeKind"] input[name="subs"]', '无 / 门店共创 / 区域复盘');
    await page.click('form[data-f="saveNodeKind"] button.primary');
    await page.waitForTimeout(100);

    await page.click('[data-a="newRelMethodModal"]');
    await page.fill('form[data-f="saveRelMethod"] input[name="k"]', 'H');
    await page.fill('form[data-f="saveRelMethod"] input[name="n"]', '区域配对抽样');
    await page.fill('form[data-f="saveRelMethod"] input[name="why"]', '按门店规模配对抽样对照');
    await page.click('form[data-f="saveRelMethod"] button.primary');
    await page.waitForTimeout(100);

    await page.evaluate(() => openProjectForm());
    await page.waitForSelector('[data-a="pfType"][data-v="季度复训"]');
    await page.click('[data-a="pfType"][data-v="季度复训"]');
    const pfCheck = await page.evaluate(() => ({
      hasType: trainTypesAll().includes('季度复训'),
      subs: trainSubsOf('季度复训'),
      hasNode: nodeKindsAll().some(n => n.k === 'workshop'),
      hasRelH: !!relMethodsAll().H,
      pfType: pfDraft?.type,
      pfSub: pfDraft?.sub,
      pfCycle: pfDraft?.cycle
    }));
    assert(pfCheck.hasType && pfCheck.subs?.includes('春季复训') && pfCheck.pfType === '季度复训' && pfCheck.pfSub === '春季复训', '新增培训类型与子类应即时在新建项目生效');
    assert(pfCheck.hasNode && pfCheck.hasRelH && pfCheck.pfCycle === 15, '新增节点种类与对照方式应落入 db.dicts 并驱动项目表单');
    pass('P3-A', '培训字典可配（类型/子类/节点/对照方式）并即时生效', `type=${pfCheck.pfType}/${pfCheck.pfSub}`);
  } catch (e) {
    fail('P3-A', '培训字典可配（类型/子类/节点/对照方式）并即时生效', e.message);
  }

  // P3-B: 学习项目模板（存为模板 -> 从模板新建并保留手工修改 -> 发布落地）
  try {
    await page.fill('[name="pf_name"]', '2027 季度通关示范营');
    await page.click('[data-a="saveProjTplModal"]');
    await page.fill('form[data-f="saveProjTpl"] input[name="name"]', '季度通关复用模板');
    await page.click('form[data-f="saveProjTpl"] button.primary');
    await page.waitForTimeout(100);

    const tplId = await page.evaluate(() => projectTemplatesAll().find(t => t.name === '季度通关复用模板')?.id || '');
    assert(!!tplId, '应成功保存学习项目模板到 db.projectTemplates');

    await page.evaluate(id => openProjectForm({ tplId: id }), tplId);
    await page.fill('[name="pf_name"]', '由模板新建的华东冲刺营');
    await page.click('[data-a="submitProjectForm"]');
    await page.waitForTimeout(120);

    const createdProj = await page.evaluate(id => {
      const p = db.projects[0];
      return { name: p?.name, templateId: p?.templateId, type: p?.type, cycle: p?.cycle };
    }, tplId);
    assert(createdProj.name === '由模板新建的华东冲刺营' && createdProj.templateId === tplId && createdProj.type === '季度复训', '从模板新建项目应继承模板默认值并保留手工修改');
    pass('P3-B', '学习项目模板存为模板/从模板新建闭环', `tplId=${tplId}`);
  } catch (e) {
    fail('P3-B', '学习项目模板存为模板/从模板新建闭环', e.message);
  }

  // P3-C: 题库生成规则可配 + 生成入 KP 待确认队列 + 确认后进入诊断抽题
  try {
    await page.evaluate(() => nav('trainConfig', { trainCfgSub: 'qRule' }));
    await page.fill('form[data-f="saveQuestionGenRule"] input[name="maxCount"]', '3');
    await page.check('form[data-f="saveQuestionGenRule"] input[name="qt_steps"]');
    await page.selectOption('form[data-f="saveQuestionGenRule"] select[name="kpStrategy"]', 'primary_only');
    await page.check('form[data-f="saveQuestionGenRule"] input[name="requireConfirm"]');
    await page.click('form[data-f="saveQuestionGenRule"] button.primary');
    await page.waitForTimeout(100);

    const genRes = await page.evaluate(() => {
      const qs = generateQuestionsFromDocs([doc(102)], ['KP-D01', 'KP-P01']);
      openProjectForm({ kps: ['KP-D01'] });
      const examNode = pfDraft.modules[0].nodes.find(n => n.k === 'exam');
      const newIds = commitPaperQuestionsToBank(examNode, qs);
      const added = db.diagQuestions.find(x => x.id === newIds[0]);
      const inDiagBefore = questionFor(added, 'KP-D01', 1);
      return { len: qs.length, hasStepsQ: qs.some(q => q.qType === 'steps'), kps: added?.kps, status: added?.reviewStatus, inDiagBefore, qid: newIds[0] };
    });
    assert(genRes.len <= 3 && genRes.hasStepsQ, '出题规则修改后应按配置生成步骤题并受 maxCount 限制');
    assert(genRes.kps?.length === 1 && genRes.kps[0] === 'KP-D01', 'primary_only 策略应仅绑定主 KP');
    assert(genRes.status === 'pending' && genRes.inDiagBefore === false, '待确认题目在人工确认前不应进入诊断抽题');

    await page.evaluate(() => nav('kp', { kpId: 'KP-D01', kpTab: 'q' }));
    await page.waitForSelector(`[data-a="confirmKpQ"][data-v="${genRes.qid}"]`);
    await page.click(`[data-a="confirmKpQ"][data-v="${genRes.qid}"]`);
    const afterConfirm = await page.evaluate(qid => {
      const q = db.diagQuestions.find(x => x.id === qid);
      return { status: q?.reviewStatus, inDiagAfter: questionFor(q, 'KP-D01', 1) };
    }, genRes.qid);
    assert(afterConfirm.status === 'confirmed' && afterConfirm.inDiagAfter === true, '在 KP 题库确认入库后应允许进入诊断抽题');
    pass('P3-C', '题库生成规则可配与 KP 待确认入库闭环', `qid=${genRes.qid}, count=${genRes.len}`);
  } catch (e) {
    fail('P3-C', '题库生成规则可配与 KP 待确认入库闭环', e.message);
  }

  // P3-D: 培训强待办统一收口至 db.tasks（去除课题/备料噪音，并在源事项完成后自动核销）
  try {
    await page.evaluate(() => nav('trainHome', { thSub: 'work' }));
    await page.waitForSelector('main');
    const thCheck = await page.evaluate(() => {
      const txt = document.querySelector('main')?.innerText || '';
      const trTasks = (db.tasks || []).filter(t => String(t.id).startsWith('TSK-TR-') && isTaskOpen(t));
      const noNoise = !(db.tasks || []).some(t => String(t.id).startsWith('TSK-TR-topic-') || String(t.id).startsWith('TSK-TR-kp-'));
      // 模拟一个待结项项目完成结项 -> 校验对应 TSK-TR-prj-* 自动核销为 done
      const prj = (db.projects || []).find(p => p.status === '待结项');
      let autoClosed = false;
      if (prj) {
        const origStatus = prj.status;
        prj.status = '已结项';
        syncTrainingTasks();
        const tk = db.tasks.find(x => x.id === 'TSK-TR-prj-' + prj.id);
        autoClosed = tk?.status === 'done';
        prj.status = origStatus;
        syncTrainingTasks();
      }
      return { hasUnifiedBanner: txt.includes('与任务中心实时同步'), noNoise, trCount: trTasks.length, autoClosed };
    });
    assert(thCheck.hasUnifiedBanner && thCheck.noNoise && thCheck.trCount >= 1 && thCheck.autoClosed, `培训工作台强待办应统一收口、无课题/备料噪音并自动核销（${JSON.stringify(thCheck)}）`);
    pass('P3-D', '培训强待办统一收口与自动核销（无噪音）', `syncedTrainTasks=${thCheck.trCount}`);
  } catch (e) {
    fail('P3-D', '培训强待办统一收口与自动核销（无噪音）', e.message);
  }

  // P3-E (方案 I16): 检索规则配置中心热配置 + similarQs 召回 + 评测集全通过
  try {
    await page.evaluate(() => nav('kbConfig', { kbCfgSub: 'searchCfg' }));
    await page.waitForSelector('[data-a="searchRuleNewModal"]');
    await page.click('[data-a="searchRuleNewModal"]');
    await page.fill('form[data-f="searchRuleSave"] input[name="name"]', '冬季冷态胎压指引');
    await page.selectOption('form[data-f="searchRuleSave"] select[name="docId"]', '108');
    await page.fill('form[data-f="searchRuleSave"] input[name="pattern"]', '冷态胎压|冬季胎压标准');
    await page.fill('form[data-f="searchRuleSave"] input[name="boost"]', '95');
    await page.check('form[data-f="searchRuleSave"] input[name="route"]');
    await page.click('form[data-f="searchRuleSave"] button.primary');
    await page.waitForTimeout(100);

    await page.click('[data-a="runSearchEvalNow"]');
    await page.waitForTimeout(100);
    const evalState = await page.evaluate(() => {
      const ruleHit = resolveAnswer('冬季胎压标准怎么答复', { area: '全国' });
      const d = doc(108);
      d.similarQs = [...(d.similarQs || []), '冬天掉电太快咋跟客户讲'];
      const simHit = resolveAnswer('冬天掉电太快咋跟客户讲', { area: '全国' });
      return {
        evalRate: view.lastSearchEval?.rate,
        evalTotal: view.lastSearchEval?.total,
        ruleHitId: ruleHit.id,
        simHitId: simHit.id
      };
    });
    assert(evalState.evalTotal >= 10 && evalState.evalRate === 100, `检索评测集应 100% 通过（actual=${evalState.evalRate}%）`);
    assert(evalState.ruleHitId === 108 && evalState.simHitId === 108, '新增检索规则与 similarQs 相似问应均能命中 KB-108');
    pass('P3-E', '检索规则热配置、similarQs 召回与评测集验证（I16）', `eval=${evalState.evalTotal}/${evalState.evalTotal} (100%)`);
  } catch (e) {
    fail('P3-E', '检索规则热配置、similarQs 召回与评测集验证（I16）', e.message);
  }

  // I06: 车型状态流转双向联动（「预热草稿→在售主力」上市核验任务 + 「在售主力→历史保有」历史清理任务）
  try {
    const launchCheck = await page.evaluate(() => {
      const t = (db.tasks || []).find(x => x.objectId === '燃油示范 SUV' && x.type === 'vehicle_launch_check');
      return { found: !!t, id: t?.id, status: (db.vehicles || []).find(v => v.name === '燃油示范 SUV')?.status };
    });
    assert(launchCheck.status === '在售主力' && launchCheck.found, '预热草稿→在售主力应自动生成 vehicle_launch_check 上市检查任务');

    await page.evaluate(() => nav('vehAdmin', { modelId: '燃油示范 SUV', vehEditMode: true, vehTab: 'spec' }));
    await page.click('[data-a="vehEditBase"]');
    await page.waitForSelector('.modal [data-a="setVehStatus"][data-v="燃油示范 SUV|历史保有"]');
    await page.click('.modal [data-a="setVehStatus"][data-v="燃油示范 SUV|历史保有"]');
    await page.waitForSelector('[data-a="confirmVehStatus"]');
    await page.click('[data-a="confirmVehStatus"]');
    await page.waitForTimeout(100);

    const legacyCheck = await page.evaluate(() => {
      const v = (db.vehicles || []).find(x => x.name === '燃油示范 SUV');
      const t = (db.tasks || []).find(x => x.objectId === '燃油示范 SUV' && x.type === 'vehicle_legacy_cleanup');
      const evt = (db.changeEvents || []).find(e => e.action === 'vehicle.status.changed' && e.objectId === '燃油示范 SUV' && e.payload?.toStatus === '历史保有');
      return { status: v?.status, hasTask: !!t, taskId: t?.id, hasEvt: !!evt };
    });
    assert(legacyCheck.status === '历史保有' && legacyCheck.hasTask && legacyCheck.hasEvt, '在售主力→历史保有应自动生成 vehicle_legacy_cleanup 清理任务并记录变更事件');
    pass('I06', '车型状态流转双向联动（上市核验 + 历史清理）', `launch=${launchCheck.id}, legacy=${legacyCheck.taskId}`);
  } catch (e) {
    fail('I06', '车型状态流转双向联动（上市核验 + 历史清理）', e.message);
  }

  // I14: 全 11 角色在 tasks / vehAdmin / kbConfig / trainConfig / config / mySignoff 等新架构下的页面可见性与写操作越权防护矩阵
  try {
    const matrix = await page.evaluate(() => {
      const orig = db.actor;
      const roleKeys = Object.keys(roles);
      const l4Roles = ['sales', 'testdrive', 'dcc', 'delivery', 'service', 'parts'];
      const report = [];
      for (const rk of roleKeys) {
        db.actor = rk;
        const canTasks = maySeePage('tasks');
        const canMySignoff = maySeePage('mySignoff');
        const canConfig = maySeePage('config');
        const canKbConfig = maySeePage('kbConfig');
        const canTrainConfig = maySeePage('trainConfig');
        const canVehAdmin = maySeePage('vehAdmin');
        const canManage = maySeePage('manage');
        const canProjects = maySeePage('projects');
        const canAccess = maySeePage('access');
        const canSignoffAdmin = maySeePage('signoff');
        const visMods = visibleTopModules().map(m => m.id);
        nav('tasks');
        const tasksRendered = view.p === 'tasks' && !!document.querySelector('.task-kpis');
        const canDict = guardAction('dictAddModal');
        const canVehTpl = guardAction('vehFieldTplMgr');
        const canKnowTpl = guardAction('knowTplNewModal');
        const canSearchRule = guardAction('searchRuleNewModal');
        const canRuleToggle = guardAction('taskRuleToggle');
        const canRulePreset = guardAction('taskRulePreset');
        const canPublishPage = maySeePage('publish');
        const canNewVeh = guardAction('newVehicleWizard');
        const canNewDrill = guardAction('newDrillModal');
        const canAssignRev = guardAction('assignReviewModal');
        const canAssignTk = guardAction('assignTicketModal');
        const isHqRole = rk === 'hq';
        const isOwnRole = ['hq', 'tech', 'support'].includes(rk);
        const isMgmtOrOwn = ['hq', 'regional', 'manager', 'tech', 'support'].includes(rk);
        const isL4 = l4Roles.includes(rk);
        report.push({
          rk, canTasks, canMySignoff, tasksRendered, visMods,
          l4ModsOk: isL4 ? (visMods.length === 1 && visMods[0] === 'workhub') : visMods.length === 3,
          hqOnlyOk: isHqRole === (canConfig && canKbConfig && canTrainConfig && canKnowTpl && canSearchRule && canRuleToggle && canRulePreset)
            && (isHqRole || (!canConfig && !canKbConfig && !canTrainConfig && !canKnowTpl && !canSearchRule && !canRuleToggle && !canRulePreset)),
          ownerOnlyOk: isOwnRole === (canManage && canVehAdmin && canPublishPage && canNewVeh && canNewDrill && canAssignRev && canAssignTk && canDict && canVehTpl)
            && (isOwnRole || (!canManage && !canVehAdmin && !canPublishPage && !canNewVeh && !canNewDrill && !canAssignRev && !canAssignTk && !canDict && !canVehTpl)),
          mgmtOk: isMgmtOrOwn === (canProjects && canAccess && canSignoffAdmin)
            && (isMgmtOrOwn || (!canProjects && !canAccess && !canSignoffAdmin))
        });
      }
      db.actor = orig;
      nav('home');
      return { count: roleKeys.length, report };
    });
    assert(matrix.count === 11, `角色总数应为 11（actual=${matrix.count}）`);
    const bad = matrix.report.filter(r => !r.canTasks || !r.canMySignoff || !r.tasksRendered || !r.l4ModsOk || !r.hqOnlyOk || !r.ownerOnlyOk || !r.mgmtOk);
    assert(bad.length === 0, '存在角色权限矩阵不匹配：' + JSON.stringify(bad));
    pass('I14', '全 11 角色前后台分离/配置域拆分/越权防护权限矩阵', `roles=${matrix.count}/11`);
  } catch (e) {
    fail('I14', '全 11 角色前后台分离/配置域拆分/越权防护权限矩阵', e.message);
  }

  // P4-A: 一线极简闭环（必签 -> 3 题随堂小测 -> 错题写入错题本并触发补训与 db.tasks -> 复测达标自动核销）
  try {
    // 总部下发一条针对零售顾问的新必签（关联 KB-122 / KP-T01），确保闭环干净可测
    const signId = await page.evaluate(() => {
      switchActor('hq');
      nav('signoff');
      openSignCreateModal(122);
      const f = document.querySelector('form[data-f="createSignoff"]');
      f.elements.title.value = '【必签】辅助驾驶红线随堂小测闭环验证';
      f.querySelectorAll('input[name^="sp_"]').forEach(el => { el.checked = (el.name === 'sp_零售顾问'); });
      f.requestSubmit();
      return db.signoffs[0]?.id || '';
    });
    assert(!!signId, '应成功创建定向必签任务');

    await page.evaluate(() => { switchActor('sales'); nav('home'); });
    await page.waitForSelector('.signbanner [data-a="openSignRead"]');
    await page.click('.signbanner [data-a="openSignRead"]');
    await page.waitForSelector('[data-a="confirmSign"]');
    await page.click('[data-a="confirmSign"]');
    await page.waitForSelector('[data-a="openSignQuiz"]');

    const afterSign = await page.evaluate(sid => ({
      logged: db.signLogs.some(l => l.signId === sid && l.person === db.person),
      hasQuizBtn: !!document.querySelector('[data-a="openSignQuiz"]')
    }), signId);
    assert(afterSign.logged && afterSign.hasQuizBtn, '签收应立即落盘并展示「立即完成 3 题随堂小测」引导入口');

    await page.click('[data-a="openSignQuiz"]');
    await page.waitForSelector('form[data-f="submitDiag"]');
    const quizMeta = await page.evaluate(() => {
      const f = document.querySelector('form[data-f="submitDiag"]');
      const qids = (f?.elements?.qids?.value || '').split(',').filter(Boolean);
      // 故意答错第一道 KP-T01 题，其余答对
      let wrongQid = '';
      for (const qid of qids) {
        const q = db.diagQuestions.find(x => x.id === qid);
        const isTarget = !wrongQid && (q.kp === 'KP-T01' || (q.kps || []).includes('KP-T01'));
        const pick = isTarget ? (q.ans === 0 ? 1 : 0) : q.ans;
        if (isTarget) wrongQid = qid;
        const radio = f.querySelector(`input[name="dq_${qid}"][value="${pick}"]`);
        if (radio) radio.checked = true;
      }
      f.requestSubmit();
      return { count: qids.length, wrongQid };
    });
    assert(quizMeta.count === 3 && !!quizMeta.wrongQid, `随堂小测应抽取 3 题（actual=${quizMeta.count}）并选中 KP-T01 错题`);
    await page.waitForTimeout(120);

    const afterWrong = await page.evaluate(wq => {
      const m = (db.mistakes[db.person] || []).find(x => x.qid === wq && !x.fixed);
      const rem = (db.remedials || []).find(r => !r.done && r.person === db.person && r.kp === 'KP-T01');
      const task = rem ? (db.tasks || []).find(t => t.objectType === 'remedial' && String(t.objectId) === String(rem.id) && isTaskOpen(t)) : null;
      nav('home');
      const homeHasTask = (document.querySelector('.home-tasks-card')?.innerText || '').includes('KP-T01');
      return { hasMistake: !!m, remId: rem?.id || '', taskId: task?.id || '', taskRole: task?.assigneeRole, homeHasTask };
    }, quizMeta.wrongQid);
    assert(afterWrong.hasMistake, '答错题目应自动记入 db.mistakes 错题本');
    assert(!!afterWrong.remId && !!afterWrong.taskId && afterWrong.taskRole === 'sales', '错题应触发 db.remedials 补训并同步至 db.tasks 个人待办');
    assert(afterWrong.homeHasTask, '一线首页「今天要办的事」应展示该 KP-T01 错题补训待办');

    // 通过任务入口定向复测全部答对，验证错题/补训/db.tasks 三方自动核销
    await page.evaluate(() => openDiagModal('KP-T01'));
    await page.waitForSelector('form[data-f="submitDiag"]');
    await page.evaluate(() => {
      const f = document.querySelector('form[data-f="submitDiag"]');
      for (const qid of f.elements.qids.value.split(',').filter(Boolean)) {
        const q = db.diagQuestions.find(x => x.id === qid);
        const radio = f.querySelector(`input[name="dq_${qid}"][value="${q.ans}"]`);
        if (radio) radio.checked = true;
      }
      f.requestSubmit();
    });
    await page.waitForTimeout(120);

    const afterRetest = await page.evaluate(({ wq, remId, taskId }) => {
      const m = (db.mistakes[db.person] || []).find(x => x.qid === wq);
      const rem = (db.remedials || []).find(r => r.id === remId);
      const task = (db.tasks || []).find(t => t.id === taskId);
      switchActor('hq');
      return {
        mistakeFixed: !!m?.fixed,
        remDone: !!rem?.done && !!rem?.evidence,
        taskDone: task?.status === 'done' && !!task?.closedAt && !!task?.evidence
      };
    }, { wq: quizMeta.wrongQid, remId: afterWrong.remId, taskId: afterWrong.taskId });
    assert(afterRetest.mistakeFixed && afterRetest.remDone && afterRetest.taskDone, '复测达标后应自动核销错题、补训与 db.tasks 待办任务');
    pass('P4-A', '一线极简闭环（必签→3题小测→错题本→补训与任务自动核销）', `sign=${signId}, rem=${afterWrong.remId}, task=${afterWrong.taskId}`);
  } catch (e) {
    await page.evaluate(() => { if (whoAmI() !== 'hq') switchActor('hq'); }).catch(() => {});
    fail('P4-A', '一线极简闭环（必签→3题小测→错题本→补训与任务自动核销）', e.message);
  }

  // I15: 390×844 移动端视口专项验收（零水平溢出 + 首页任务置顶 + 任务中心/详情首屏三件套/表格容器滚动/问答/必签/反馈可操作）
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => {
      // 给 KB-126（同时具备先给结论、合规红线与已发布对外30秒话术）注入一张宽参数表，专门验证移动端 .table-wrap 容器内横向滚动不撑宽整页
      const d = doc(126);
      if (d && !(d.blocks || []).some(b => b.label === '移动端宽表验证')) {
        d.blocks = [...(d.blocks || []), {
          label: '移动端宽表验证',
          access: 'inherit',
          html: '<table><thead><tr><th>版型</th><th>轮毂规格</th><th>CLTC续航</th><th>电机功率</th><th>电池容量</th><th>智驾硬件</th></tr></thead><tbody><tr><td>新一代 SU7 Pro</td><td>19英寸钻石轮毂长续航胎</td><td>902 km</td><td>220 kW</td><td>94.3 kWh</td><td>双Orin-X</td></tr></tbody></table>'
        }];
      }
      switchActor('sales');
      nav('home');
    });
    await page.waitForSelector('.home-tasks-card');
    const mobHome = await page.evaluate(() => {
      const card = document.querySelector('.home-tasks-card');
      const zones = document.querySelector('.zones');
      return {
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        cardVisible: !!card && card.getBoundingClientRect().height > 0,
        cardAboveZones: !!card && !!zones && card.getBoundingClientRect().top < zones.getBoundingClientRect().top
      };
    });
    assert(mobHome.overflow <= 0, `移动端首页出现水平溢出（+${mobHome.overflow}px）`);
    assert(mobHome.cardVisible && mobHome.cardAboveZones, '移动端首页「今天要办的事」卡片应置顶展示');

    // 任务中心 390x844 检查
    await page.click('header [data-a="go"][data-v="tasks"]');
    await page.waitForSelector('.task-kpis');
    const mobTasks = await page.evaluate(() => {
      const btns = [...document.querySelectorAll('.task-card-acts button')];
      const clipped = btns.some(b => b.getBoundingClientRect().right > window.innerWidth + 1);
      return { overflow: document.documentElement.scrollWidth - window.innerWidth, clipped };
    });
    assert(mobTasks.overflow <= 0 && !mobTasks.clipped, `移动端任务中心溢出或按钮截断（overflow=${mobTasks.overflow}, clipped=${mobTasks.clipped}）`);

    // 知识详情页 390x844 唯一顶区摘要卡 + 正文红线/对客话术不重复 + .table-wrap 检查
    await page.evaluate(() => readDoc(126));
    await page.waitForSelector('.article .doc-summary-card');
    const mobDetail = await page.evaluate(() => {
      const art = document.querySelector('.article');
      const hasLegacyTrio = !!art?.querySelector('.article-trio');
      const summaryCnt = art?.querySelectorAll('.doc-summary-card').length || 0;
      const redlineCnt = art?.querySelectorAll('[data-type="feishu-callout"][data-theme="danger"]').length || 0;
      const sayCnt = art?.querySelectorAll('[data-type="feishu-callout"][data-theme="speech"]').length || 0;
      const wrap = document.querySelector('.table-wrap');
      return {
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        hasLegacyTrio, summaryCnt, redlineCnt, sayCnt,
        hasTableWrap: !!wrap,
        wrapWithinViewport: !!wrap && wrap.getBoundingClientRect().right <= window.innerWidth + 1
      };
    });
    assert(mobDetail.overflow <= 0, `移动端知识详情出现水平溢出（+${mobDetail.overflow}px）`);
    assert(!mobDetail.hasLegacyTrio && mobDetail.summaryCnt === 1 && mobDetail.redlineCnt === 1 && mobDetail.sayCnt === 1, `移动端知识详情应满足 1:1 唯一摘要/红线/对客话术无重复（${JSON.stringify(mobDetail)}）`);
    assert(mobDetail.hasTableWrap && mobDetail.wrapWithinViewport, '宽参数表应包裹在 .table-wrap 容器内横向滚动而不撑宽整页');

    // 移动端 AI 问答检查
    await page.evaluate(() => nav('ai'));
    await page.fill('#chatinput', '20寸轮毂续航怎么讲');
    await page.click('.chatfoot button.primary');
    await page.waitForSelector('.aibox');
    const mobAi = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      hasAnswer: (document.querySelector('.aibox')?.innerText || '').length > 20
    }));
    assert(mobAi.overflow <= 0 && mobAi.hasAnswer, `移动端问答页异常（overflow=${mobAi.overflow}）`);

    // 移动端必签预览 + 3 题随堂小测入口检查
    await page.evaluate(() => openSignRead(db.signoffs[0].id));
    await page.waitForSelector('.modal');
    const mobSign = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      modalFits: (document.querySelector('.modal')?.getBoundingClientRect().right || 0) <= window.innerWidth + 1,
      hasQuizEntry: !!document.querySelector('[data-a="openSignQuiz"]')
    }));
    await page.click('.modal [data-a="close"]');
    assert(mobSign.overflow <= 0 && mobSign.modalFits && mobSign.hasQuizEntry, `移动端必签弹窗异常（${JSON.stringify(mobSign)}）`);

    // 移动端反馈弹窗检查
    await page.evaluate(() => readDoc(126));
    await page.click('[data-a="fb"]');
    await page.waitForSelector('.modal');
    const mobModal = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      modalFits: (document.querySelector('.modal')?.getBoundingClientRect().right || 0) <= window.innerWidth + 1
    }));
    await page.click('.modal [data-a="close"]');
    assert(mobModal.overflow <= 0 && mobModal.modalFits, `移动端弹窗溢出（overflow=${mobModal.overflow}）`);

    await page.evaluate(() => { switchActor('hq'); nav('home'); });
    await page.setViewportSize({ width: 1440, height: 900 });
    pass('I15', '390×844 移动端零溢出、首页置顶、详情三件套与交互闭环', 'home/tasks/detail/ai/signoff/modal all 0px overflow');
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => { if (whoAmI() !== 'hq') switchActor('hq'); }).catch(() => {});
    fail('I15', '390×844 移动端零溢出、首页置顶、详情三件套与交互闭环', e.message);
  }

  // I17-rollback: 写入失败事务回滚验证（新建/完成任务失败时回滚，恢复后正常落盘）
  try {
    const rb = await page.evaluate(async () => {
      nav('tasks', { taskTab: 'mine' });
      const origWriteLarge = writeLarge;
      const origLargeStore = largeStore;
      // 先找一条未关闭任务用于测试完成失败回滚
      const openTk = (db.tasks || []).find(t => isTaskOpen(t));
      const openId = openTk?.id || '';
      const beforeStatus = openTk?.status || '';
      const beforeLen = (db.tasks || []).length;
      const beforeRev = db.revision;

      let failCreateRolledBack = false;
      let failCompleteRolledBack = false;
      let recoveredOk = false;
      try {
        largeStore = true;
        writeLarge = async () => { throw new Error('模拟持久化写入失败'); };
        await saveNewManualTask({ title: '写入失败应回滚的任务', assigneeRole: 'hq', priority: 'high' });
        failCreateRolledBack =
          db.tasks.length === beforeLen &&
          db.revision === beforeRev &&
          !db.tasks.some(t => t.title === '写入失败应回滚的任务');

        if (openId) {
          await completeTask(openId, '不应落盘的依据');
          const afterTk = db.tasks.find(t => t.id === openId);
          failCompleteRolledBack = afterTk?.status === beforeStatus && !afterTk?.closedAt && db.revision === beforeRev;
        } else {
          failCompleteRolledBack = true;
        }
      } finally {
        writeLarge = origWriteLarge;
        largeStore = origLargeStore;
      }
      // 恢复后执行一次新建任务，确认可以正常提交
      await saveNewManualTask({ title: '恢复后正常落盘任务', assigneeRole: 'hq', priority: 'medium' });
      recoveredOk = db.tasks.some(t => t.title === '恢复后正常落盘任务');
      return { failCreateRolledBack, failCompleteRolledBack, recoveredOk };
    });
    assert(rb.failCreateRolledBack && rb.failCompleteRolledBack, '写入失败时新建/完成任务应完整回滚，不留半条脏数据');
    assert(rb.recoveredOk, '存储恢复后任务提交应正常落盘');
    pass('I17-rollback', '任务写入失败事务回滚与恢复落盘验证');
  } catch (e) {
    fail('I17-rollback', '任务写入失败事务回滚与恢复落盘验证', e.message);
  }

  // I17: 一线角色权限隔离（不可新增字典/不可改规则/不可强行新建车型/不可分派复核或工单）
  try {
    const perm = await page.evaluate(() => {
      const orig = db.actor;
      db.actor = 'sales';
      const canDict = guardAction('dictAddModal');
      const canRule = guardAction('taskRuleToggle');
      const canVeh = guardAction('newVehicleWizard');
      const canAssignRev = guardAction('assignReviewModal');
      const canAssignTk = guardAction('assignTicketModal');
      const canTaskStart = guardAction('taskStart');
      db.actor = orig;
      return { canDict, canRule, canVeh, canAssignRev, canAssignTk, canTaskStart };
    });
    assert(!perm.canDict && !perm.canRule && !perm.canVeh && !perm.canAssignRev && !perm.canAssignTk, '一线角色不应具备配置/建档/分派写权限');
    assert(perm.canTaskStart, '一线角色应可处理自己的任务');
    pass('I17', '角色权限边界校验');
  } catch (e) {
    fail('I17', '角色权限边界校验', e.message);
  }

  // I18-legacy-vehicles: 迁移后既有纯电/增程车型详情渲染非空与关键字段保留回归
  try {
    const legacyVehCheck = await page.evaluate(() => {
      const targets = ['新一代 SU7', '大型增程 SUV（示范）'];
      const out = [];
      for (const name of targets) {
        const v = (db.vehicles || []).find(x => x.name === name);
        nav('models', { modelId: name, vehEditMode: false, vehTab: 'spec' });
        const mainTxt = document.querySelector('main')?.innerText || '';
        const tableRows = document.querySelectorAll('.vtm-table tbody tr').length;
        out.push({
          name,
          found: !!v,
          pt: v?.powertrain,
          tplId: v?.templateId,
          nonBlank: mainTxt.trim().length > 120,
          hasName: mainTxt.includes(name),
          tableRows,
          hasTrimVal: (v?.trims || []).length > 0 && mainTxt.includes(v.trims[0].trim)
        });
      }
      return out;
    });
    for (const item of legacyVehCheck) {
      assert(item.found && item.nonBlank && item.hasName && item.tableRows >= 2 && item.hasTrimVal, `既有车型「${item.name}」详情渲染异常：${JSON.stringify(item)}`);
    }
    pass('I18-legacy-vehicles', '迁移后既有纯电/增程车型详情非空与关键字段保留回归', legacyVehCheck.map(x => `${x.name}(${x.pt},rows=${x.tableRows})`).join(', '));
  } catch (e) {
    fail('I18-legacy-vehicles', '迁移后既有纯电/增程车型详情非空与关键字段保留回归', e.message);
  }

  // W1-A: 6 个高危真 Bug 回归防护（体检备注落盘 / 详情无重复①且默认全展开+对比增程燃油 / 入店补训闭环 / 复核分派防死锁 / 编辑保留 tplData + KP 绑定）
  try {
    // 1. 入店体检异常备注保存落盘
    await page.evaluate(() => {
      switchActor('hq');
      ensureCoachData();
      const c = db.storeCases[0];
      c._origStage = c.stage;
      c.stage = '摸底中';
      c.checks = c.checks || {};
      c.checks[COACH_CHECKS[0].k] = { bad: true, note: '' };
      save();
      nav('storeCoach', { caseId: c.id });
    });
    const checkNoteSel = 'input[data-check-note]';
    await page.waitForSelector(checkNoteSel);
    await page.locator(checkNoteSel).first().fill('展厅车价牌缺 20 寸轮毂续航备注');
    await page.locator(checkNoteSel).first().dispatchEvent('change');
    const savedCheckNote = await page.evaluate(() => {
      const c = db.storeCases[0];
      const note = c?.checks?.[COACH_CHECKS[0].k]?.note || '';
      if (c._origStage) { c.stage = c._origStage; delete c._origStage; save(); }
      return note;
    });
    assert(savedCheckNote === '展厅车价牌缺 20 寸轮毂续航备注', `入店体检备注未落盘（actual="${savedCheckNote}"）`);

    // 2. 车型详情默认全展开、无重复①分组、切换仅看差异后再关闭不反折底盘智驾、对比页增程/燃油参数齐全
    await page.evaluate(() => nav('models', { modelId: '新一代 SU7', vehEditMode: false, vehTab: 'spec' }));
    const specCheck = await page.evaluate(() => {
      const grpTitles = [...document.querySelectorAll('.vtm-group-btn')].map(b => b.innerText.trim());
      const dupOne = grpTitles.filter(t => t.startsWith('①')).length;
      const rowsDefault = document.querySelectorAll('.vtm-table tbody tr:not(.vtm-group-row)').length;
      const hasChassisDefault = (document.querySelector('.vtm-table')?.innerText || '').includes('底盘与悬架配置');
      const hasAdasDefault = (document.querySelector('.vtm-table')?.innerText || '').includes('智驾硬件平台');
      return { dupOne, rowsDefault, hasChassisDefault, hasAdasDefault };
    });
    assert(specCheck.dupOne === 1, `不应出现重复①分组（actual=${specCheck.dupOne}）`);
    assert(specCheck.hasChassisDefault && specCheck.hasAdasDefault && specCheck.rowsDefault >= 7, `车型详情默认应全展开所有参数（${JSON.stringify(specCheck)}）`);
    await page.click('[data-a="vehToggleDiffOnly"]');
    await page.click('[data-a="vehToggleDiffOnly"]');
    const afterToggle = await page.evaluate(() => (document.querySelector('.vtm-table')?.innerText || '').includes('底盘与悬架配置'));
    assert(afterToggle, '切换仅看差异再展开全部参数后，底盘与智驾分组不得反向折叠');

    const cmpErevCheck = await page.evaluate(() => {
      const erevIdx = variants.findIndex(v => v[0] === '大型增程 SUV（示范）');
      const iceIdx = variants.findIndex(v => v[0] === '燃油示范 SUV');
      nav('compare', { cmpCols: [0, erevIdx, iceIdx].filter(i => i >= 0), diff: false });
      const txt = document.querySelector('.cmp-table')?.innerText || '';
      return { hasComb: txt.includes('CLTC 综合续航') && txt.includes('1,420 km'), hasFuel: txt.includes('WLTC 亏电油耗') && txt.includes('5.9 L/100km') };
    });
    assert(cmpErevCheck.hasComb && cmpErevCheck.hasFuel, `车型对比页应完整展示增程综合续航与亏电油耗（${JSON.stringify(cmpErevCheck)}）`);

    // 3. 入店辅导派发知识类补训不再写死实操回炉，一线可打开复测并核销
    const coachRemCheck = await page.evaluate(() => {
      const c = db.storeCases[0];
      c.pdcas = c.pdcas || [];
      const pid = 'PD-W1TEST';
      if (!c.pdcas.some(p => p.id === pid)) {
        c.pdcas.push({ id: pid, cat: '能力与话术', kp: 'KP-P01', title: '20寸轮毂续航口径统一', owner: '店长', action: '复测达标', due: today(), done: false, dispatchedIds: [] });
      }
      const fakeForm = document.createElement('form');
      fakeForm.innerHTML = '<input type="checkbox" name="dp_0" checked>';
      confirmDispatchPdca({ caseId: c.id, pdcaId: pid, due: today(), reason: '入店补训验证' }, fakeForm);
      const r = db.remedials[0];
      switchActor('sales');
      nav('learn');
      const learnTxt = document.querySelector('main')?.innerText || '';
      switchActor('hq');
      return { src: r?.src, targetsLen: (r?.targets || []).length, hasRetestBtn: learnTxt.includes('定向复测') && !learnTxt.includes('等待实操课') };
    });
    assert(coachRemCheck.src === '入店辅导补训' && coachRemCheck.targetsLen > 0 && coachRemCheck.hasRetestBtn, `入店辅导知识类补训应走定向复测闭环（${JSON.stringify(coachRemCheck)}）`);

    // 4. 换版复核分派防死锁：不含无权角色 manager/regional，分派给 tech 后 tech 可正常执行复核
    const revAssignCheck = await page.evaluate(() => {
      const a = doc(101);
      a.trainReviewPending = true;
      openAssignReviewModal(101);
      const opts = [...document.querySelectorAll('.modal select[name="assigneeRole"] option')].map(o => o.value);
      closeModal();
      saveReviewAssign({ docId: 101, assigneeRole: 'tech', assignee: '技术复核员' });
      switchActor('tech');
      const techCanHandle = canHandleReviewAsset(doc(101), null);
      const techHtml = reviewActions(doc(101));
      switchActor('hq');
      saveReviewAssign({ docId: 101, assigneeRole: 'hq', assignee: '总部运营' });
      return { hasMgrOrReg: opts.includes('manager') || opts.includes('regional'), techCanHandle, techHasBtn: /data-a="(renewCourse|editDiagQ|editDrillModal|clearReviewFlag)"/.test(techHtml) };
    });
    assert(!revAssignCheck.hasMgrOrReg && revAssignCheck.techCanHandle && revAssignCheck.techHasBtn, `换版复核分派应杜绝死锁（${JSON.stringify(revAssignCheck)}）`);

    // 5. 编辑存量知识保留 tplData 并完整水合进正文编辑器 + 右栏关联知识点入口可用
    const edCheck = await page.evaluate(() => {
      const d = doc(101);
      const origTplData = structuredClone(d.tplData || {});
      d.tplData = { ...origTplData, customKeep: 'keep-me-v1' };
      edit(101);
      view.data.hasUserModified = true;
      const draft = getDraft();
      const hasKpBtn = !!document.querySelector('#edField_kps [data-a="pickDocKpModal"]');
      const bodyHydrated = (draft.blocks || []).some(b => readPlain(b.html).includes('2026 年 3 月上市公开口径'));
      d.tplData = origTplData;
      dirty = false;
      return { keptTplData: draft.tplData?.customKeep === 'keep-me-v1', hasKpBtn, bodyHydrated };
    });
    assert(edCheck.keptTplData && edCheck.hasKpBtn && edCheck.bodyHydrated, `编辑存量知识应保留 tplData、无损水合正文并展示关联知识点入口（${JSON.stringify(edCheck)}）`);
    pass('W1-A', '6 处高危真 Bug 全面回归防护通过');
  } catch (e) {
    await page.evaluate(() => { dirty = false; switchActor('hq'); }).catch(() => {});
    fail('W1-A', '6 处高危真 Bug 全面回归防护通过', e.message);
  }

  // W1-B: 车型档案管理（vehAdmin）商品中台下拉引入 + 增量同步（保留运营层+生成核对待办）+ 双轨下线隐藏
  try {
    await page.evaluate(() => { switchActor('hq'); nav('vehAdmin'); });
    await page.click('[data-a="newVehicleWizard"]');
    await page.selectOption('form[data-f="saveNewVehicle"] select[name="spuCode"]', 'SPU-YU7GT-2027');
    await page.selectOption('form[data-f="saveNewVehicle"] select[name="status"]', '在售主力');
    await page.selectOption('form[data-f="saveNewVehicle"] select[name="inheritFrom"]', 'YU7');
    await page.click('form[data-f="saveNewVehicle"] button.primary');
    await page.waitForTimeout(120);

    const impVeh = await page.evaluate(() => {
      const v = vehRecordByName('YU7 GT');
      return { found: !!v, spu: v?.spuCode, trims: (v?.trims || []).length, inhRedline: !!v?.sales?.redline, fromCC: !!v?.fromCommodityCenter, onVehAdmin: view.p === 'vehAdmin' };
    });
    assert(impVeh.found && impVeh.spu === 'SPU-YU7GT-2027' && impVeh.trims === 2 && impVeh.inhRedline && impVeh.fromCC && impVeh.onVehAdmin, `商品中台下拉引入 YU7 GT 失败（${JSON.stringify(impVeh)}）`);

    // 增量同步中台参数（验证不覆盖运营层红线 + 自动生成核对待办）
    await page.evaluate(() => {
      const su7 = vehRecordByName('新一代 SU7');
      su7.sales.redline = '【人工锁定红线】测试保留不被中台覆盖';
      nav('vehAdmin', { modelId: '新一代 SU7', vehEditMode: false, vehTab: 'spec' });
    });
    await page.click('[data-a="vehSyncCommodity"]');
    await page.waitForSelector('form[data-f="confirmVehCommoditySync"]');
    await page.click('form[data-f="confirmVehCommoditySync"] button.primary');
    await page.waitForTimeout(120);

    const syncCheck = await page.evaluate(() => {
      const su7 = vehRecordByName('新一代 SU7');
      const syncTask = (db.tasks || []).find(t => t.type === 'vehicle_sync_doc' && String(t.targetId) === '新一代 SU7');
      return {
        redlineKept: su7.sales.redline === '【人工锁定红线】测试保留不被中台覆盖',
        hasDiffs: (su7.lastSyncDiffs || []).length > 0,
        hasTask: !!syncTask
      };
    });
    assert(syncCheck.redlineKept && syncCheck.hasDiffs && syncCheck.hasTask, `中台增量同步应保留运营层红线并生成核对待办（${JSON.stringify(syncCheck)}）`);

    // 下线隐藏 YU7 GT -> 验证一线与前台车型库/对比页均不可见，车型档案管理后台可筛选已下线并重新上线
    await page.evaluate(() => nav('vehAdmin', { modelId: 'YU7 GT', vehEditMode: false, vehTab: 'spec' }));
    await page.click('[data-a="vehOfflineModal"]');
    await page.fill('form[data-f="saveVehOffline"] textarea[name="reason"]', '预售配置调整临时下线');
    await page.click('form[data-f="saveVehOffline"] button.danger');
    await page.waitForTimeout(100);

    const offCheck = await page.evaluate(() => {
      switchActor('sales');
      nav('models');
      const listTxt = document.querySelector('main')?.innerText || '';
      nav('compare');
      const cmpOpts = [...document.querySelectorAll('select[data-k="cmpCol"] option')].map(o => o.textContent || '');
      switchActor('hq');
      nav('vehAdmin', { vehAdminStatus: '已下线' });
      const adminOfflineTxt = document.querySelector('main')?.innerText || '';
      const hasReOnlineBtn = !!document.querySelector('[data-a="setVehStatus"][data-v="YU7 GT|在售主力"]');
      return { hiddenInList: !listTxt.includes('YU7 GT'), hiddenInCompare: !cmpOpts.some(s => s.includes('YU7 GT')), adminSeesOffline: adminOfflineTxt.includes('YU7 GT') && hasReOnlineBtn };
    });
    assert(offCheck.hiddenInList && offCheck.hiddenInCompare && offCheck.adminSeesOffline, `下线后应立即对一线车型库与对比页隐藏并在后台可重新上线（${JSON.stringify(offCheck)}）`);
    pass('W1-B', '商品中台下拉引入、增量同步与双轨下线隐藏闭环');
  } catch (e) {
    await page.evaluate(() => { switchActor('hq'); }).catch(() => {});
    fail('W1-B', '商品中台下拉引入、增量同步与双轨下线隐藏闭环', e.message);
  }

  // W1-C: 精简导入弹窗 1440×900 零垂直滚动无重复项 + 编辑页右栏 4 组默认全展开含 KP 绑定与摘要提取
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => { switchActor('hq'); nav('manage'); openSlimImportModal(); });
    await page.waitForSelector('#newKnowledgeModal');
    const modalCheck = await page.evaluate(() => {
      const m = document.querySelector('.modal');
      return {
        noScroll: m.scrollHeight <= m.clientHeight + 2,
        h: Math.round(m.getBoundingClientRect().height),
        dupCount: document.querySelectorAll('#newModalFolder,input[data-k=newSceneChk],[data-a=pickNewAuthority],[data-a=pickNewTpl]').length
      };
    });
    assert(modalCheck.noScroll && modalCheck.dupCount === 0, `精简导入弹窗应零滚动且无重复字段（${JSON.stringify(modalCheck)}）`);
    await page.click('.modal [data-a="close"]');

    await page.click('header [data-a="pickTemplate"]');
    await page.waitForSelector('#editor');
    const edPanelCheck = await page.evaluate(() => {
      const groups = [...document.querySelectorAll('.ed3-prop-card .prop-gtitle')].map(x => x.innerText.trim());
      const allVisible = ['#edField_folder', '#edField_cars', '#edField_kps', '#edField_answer', '#edField_simQs', '#edField_scenes', '#edField_authority', '#edField_ref'].every(sel => {
        const el = document.querySelector(sel);
        return !!el && el.getBoundingClientRect().height > 0;
      });
      const noMoreBtn = document.querySelectorAll('[data-a="toggleEdMoreProps"]').length === 0;
      dirty = false;
      return { groupCount: groups.length, allVisible, noMoreBtn };
    });
    assert(edPanelCheck.groupCount === 4 && edPanelCheck.allVisible && edPanelCheck.noMoreBtn, `编辑页右栏应按 4 组默认全展开（${JSON.stringify(edPanelCheck)}）`);
    pass('W1-C', '精简导入弹窗零滚动与编辑页右栏 4 组全展开验证', `modalH=${modalCheck.h}px, groups=${edPanelCheck.groupCount}`);
  } catch (e) {
    await page.evaluate(() => { dirty = false; }).catch(() => {});
    fail('W1-C', '精简导入弹窗零滚动与编辑页右栏 4 组全展开验证', e.message);
  }

  // W1-D: 1280×800 手机分屏自动折叠侧栏且顶栏/主区零溢出 + 390×844 车型详情 .veh-rail 满宽且红线置顶
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.evaluate(() => { switchActor('hq'); nav('home'); });
    await page.click('header [data-a="splitPreview"]');
    await page.waitForSelector('#splitDock iframe');
    const split1280 = await page.evaluate(() => {
      const hdr = document.querySelector('header');
      const stage = document.querySelector('.stage');
      const dock = document.querySelector('#splitDock');
      const hdrRect = hdr.getBoundingClientRect();
      const dockRect = dock.getBoundingClientRect();
      return {
        collapsed,
        hdrOverflow: hdr.scrollWidth - hdr.clientWidth,
        stageOverflow: stage.scrollWidth - stage.clientWidth,
        hdrNoOverlapDock: hdrRect.right <= dockRect.left + 2
      };
    });
    await page.click('header [data-a="splitPreview"]');
    assert(split1280.collapsed && split1280.hdrOverflow <= 1 && split1280.stageOverflow <= 1 && split1280.hdrNoOverlapDock, `1280px 分屏存在溢出或遮挡（${JSON.stringify(split1280)}）`);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => { switchActor('sales'); nav('models', { modelId: '新一代 SU7', vehTab: 'spec' }); });
    const mobVeh = await page.evaluate(() => {
      const rail = document.querySelector('.veh-rail');
      const main = document.querySelector('.veh-main');
      return {
        tagName: rail?.tagName,
        railW: Math.round(rail?.getBoundingClientRect().width || 0),
        railAboveMain: (rail?.getBoundingClientRect().top || 9999) < (main?.getBoundingClientRect().top || 0),
        overflow: document.documentElement.scrollWidth - window.innerWidth
      };
    });
    assert(mobVeh.tagName === 'DIV' && mobVeh.railW >= 340 && mobVeh.railAboveMain && mobVeh.overflow <= 0, `390px 车型详情 .veh-rail 异常（${JSON.stringify(mobVeh)}）`);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => { switchActor('hq'); nav('home'); });
    pass('W1-D', '1280px 分屏零溢出与 390px 车型详情 .veh-rail 满宽置顶验证', `railW=${mobVeh.railW}px`);
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => { if (splitPhone) toggleSplitPhone(); switchActor('hq'); }).catch(() => {});
    fail('W1-D', '1280px 分屏零溢出与 390px 车型详情 .veh-rail 满宽置顶验证', e.message);
  }

  // W2-A: 入店辅导 6 项正向三态体检 + 备注失焦保存 + 防重新建 + 顶部步骤切换不篡改阶段
  try {
    const initCheck = await page.evaluate(() => {
      switchActor('hq');
      // 还原 CASE-01 的初始检查态（避免受 W1-A 影响）
      const seedC1 = initial().storeCases.find(x => x.id === 'CASE-01');
      const liveC1 = db.storeCases.find(x => x.id === 'CASE-01');
      liveC1.checks = structuredClone(seedC1.checks);
      liveC1.stage = '30天陪跑';
      nav('storeCoach', { caseId: 'CASE-01', caseViewStage: '摸底中' });
      const states = COACH_CHECKS.map(ch => checkItemState(liveC1.checks[ch.k]));
      const labels = COACH_CHECKS.map(ch => ch.label);
      return {
        badN: states.filter(s => s === 'bad').length,
        okN: states.filter(s => s === 'ok').length,
        unN: states.filter(s => s === 'unchecked').length,
        neutralLabels: labels.every(l => !/未蓝V|超时|隐患|未执行|薄弱/.test(l)),
        stageUnchangedByView: liveC1.stage === '30天陪跑'
      };
    });
    assert(initCheck.badN === 2 && initCheck.okN === 3 && initCheck.unN === 1 && initCheck.neutralLabels && initCheck.stageUnchangedByView, `CASE-01 应为正向 6 项且呈 2异常/3正常/1未检（${JSON.stringify(initCheck)}）`);

    // 点击「未检项一键标正常」与点击顶部步骤条切查看视图，绝不篡改 c.stage
    await page.click('[data-a="markUncheckedOk"]');
    await page.click('[data-a="viewCaseStage"][data-v="CASE-01|现场辅导"]');
    const afterStepView = await page.evaluate(() => {
      const c = db.storeCases.find(x => x.id === 'CASE-01');
      return {
        stageStill30d: c.stage === '30天陪跑',
        viewStage: view.caseViewStage,
        unCount: COACH_CHECKS.filter(ch => checkItemState(c.checks[ch.k]) === 'unchecked').length
      };
    });
    assert(afterStepView.stageStill30d && afterStepView.viewStage === '现场辅导' && afterStepView.unCount === 0, `顶部步骤切换不应篡改实际阶段，且未检项一键标正常应生效（${JSON.stringify(afterStepView)}）`);

    // 切回摸底视图验证三态切换与备注失焦保存
    await page.click('[data-a="viewCaseStage"][data-v="CASE-01|摸底中"]');
    const firstNote = page.locator('input[data-check-note]').first();
    await firstNote.fill('Wave2 异常备注实测落盘');
    await firstNote.dispatchEvent('change');
    const noteSaved = await page.evaluate(() => db.storeCases.find(x => x.id === 'CASE-01').checks.tel2h.note === 'Wave2 异常备注实测落盘');
    assert(noteSaved, '异常备注失焦保存失败');

    // 验证「新建门店辅导」下拉防重拦截
    await page.evaluate(() => nav('storeCoach'));
    await page.click('[data-a="newCoachCaseModal"]');
    await page.selectOption('select[name="storePick"]', '上海静安体验店');
    const dupBlocked = await page.evaluate(() => {
      const before = db.storeCases.length;
      const warnVisible = !document.getElementById('coachDupWarn')?.hidden;
      saveNewCoachCase({ storePick: '上海静安体验店', city: '上海' });
      const after = db.storeCases.length;
      closeModal();
      return { warnVisible, blocked: before === after };
    });
    assert(dupBlocked.warnVisible && dupBlocked.blocked, `已有在途档案门店应弹出防重提示并拦截重复创建（${JSON.stringify(dupBlocked)}）`);
    pass('W2-A', '入店辅导 6 项正向三态体检 + 防重新建 + 顶部步骤切换不篡改阶段');
  } catch (e) {
    fail('W2-A', '入店辅导 6 项正向三态体检 + 防重新建 + 顶部步骤切换不篡改阶段', e.message);
  }

  // W2-B: 门店人员四源能力档案聚合 + 手工标注双向同步 + 现场代测不改 db.person + 整改项增删改 + 多周走势/防重催办/草稿结项
  try {
    const staffDiagCheck = await page.evaluate(() => {
      switchActor('hq');
      nav('storeCoach', { caseId: 'CASE-01', caseViewStage: '摸底中' });
      const tblText = document.querySelector('.tblwrap')?.innerText || '';
      const luDiag = aggregatePersonDiagnosis(7, '上海静安体验店');
      return {
        managerNotInFrontlineTable: !tblText.includes('宋晨'),
        hasLuYuan: tblText.includes('陆远'),
        luHasData: luDiag.hasData && luDiag.sources.includes('实战') && luDiag.sources.includes('巡店') && luDiag.weakTags.length >= 1,
        noFalsePendingForLu: !/陆远[\s\S]{0,60}待摸底/.test(tblText)
      };
    });
    assert(staffDiagCheck.managerNotInFrontlineTable && staffDiagCheck.hasLuYuan && staffDiagCheck.luHasData && staffDiagCheck.noFalsePendingForLu, `门店人员四源聚合应排除店长并自动拉取陆远实战/巡店数据（${JSON.stringify(staffDiagCheck)}）`);

    // 培训老师手工标注薄弱项 -> 双向同步至个人能力档案 openPersonModal
    await page.click('[data-a="editPersonWeakModal"][data-v="CASE-01|7"]');
    await page.selectOption('form[data-f="savePersonWeakNote"] select[name="kp"]', 'KP-T01');
    await page.fill('form[data-f="savePersonWeakNote"] textarea[name="note"]', '高架试驾前需口播智驾接管边界');
    await page.click('form[data-f="savePersonWeakNote"] button.primary');
    const weakSync = await page.evaluate(() => {
      const notes = db.personWeakNotes?.[7] || [];
      openPersonModal(7);
      const modalTxt = document.querySelector('.modal')?.innerText || '';
      closeModal();
      return {
        saved: notes.some(n => n.note.includes('高架试驾前需口播智驾接管边界')),
        shownInPersonModal: modalTxt.includes('入店辅导标注') && modalTxt.includes('高架试驾前需口播智驾接管边界')
      };
    });
    assert(weakSync.saved && weakSync.shownInPersonModal, `手工标注短板应双向同步至个人能力档案（${JSON.stringify(weakSync)}）`);

    // 现场代测：不改全局 db.person 且交卷后留在 storeCoach
    const beforePerson = await page.evaluate(() => db.person);
    await page.click('[data-a="startDiagForPerson"][data-v="CASE-01|7"]');
    await page.waitForSelector('form[data-f="submitDiag"]');
    await page.evaluate(() => {
      const f = document.querySelector('form[data-f="submitDiag"]');
      const names = [...new Set([...f.querySelectorAll('input[type=radio]')].map(i => i.name))];
      names.forEach(n => {
        const qid = n.slice(3);
        const q = db.diagQuestions.find(x => x.id === qid);
        const inp = f.querySelector(`input[name="${n}"][value="${q ? q.ans : 0}"]`);
        if (inp) inp.checked = true;
      });
    });
    await page.click('form[data-f="submitDiag"] button.primary');
    const proxyCheck = await page.evaluate((bp) => ({
      personUnchanged: db.person === bp,
      stayedOnStoreCoach: view.p === 'storeCoach',
      luReadinessUpdated: calcReadiness(7).val != null
    }), beforePerson);
    assert(proxyCheck.personUnchanged && proxyCheck.stayedOnStoreCoach && proxyCheck.luReadinessUpdated, `现场代测不应修改全局 db.person 且应留在 storeCoach 刷新诊断（${JSON.stringify(proxyCheck)}）`);

    // 第 2 步整改项编辑与删除 + 第 3 步多周保留 & 催办当日防重 + 第 4 步草稿不结项 & 正式结项闭环
    const step234 = await page.evaluate(() => {
      const c = db.storeCases.find(x => x.id === 'CASE-01');
      const origTitle = c.pdcas[0].title;
      // 编辑整改项
      saveAddPdca({ caseId: 'CASE-01', editId: c.pdcas[0].id, cat: '能力与话术', kp: 'KP-P01', title: origTitle + '（已编辑）', owner: '陈晓', action: '晨会复盘', due: '2026-12-25' });
      const editedOk = c.pdcas[0].title.endsWith('（已编辑）');
      // 新增并删除临时整改项（先临时移 1 条确保 <3 或直接验证删除）
      const beforeLen = c.pdcas.length;
      const lastId = c.pdcas[beforeLen - 1].id;
      handle('delPdca', 'CASE-01|' + lastId);
      const deletedOk = c.pdcas.length === beforeLen - 1;
      // 第 3 步多周复盘不覆盖旧周次
      const prevRevCount = c.reviews.length;
      const prevVal = c.reviews[0].val;
      saveWeekReview({ caseId: 'CASE-01', week: 'W3 周复盘', val: '39', note: '试驾前口播已达标' });
      const multiWeekOk = c.reviews.length === prevRevCount + 1 && c.reviews[0].val === prevVal && c.reviews.at(-1).val === 39;
      // 催办当日防重（确保存在至少 1 条未完成补训绑定到本门店）
      const openRemId = 'RM-W2-REMIND';
      db.remedials.unshift({ id: openRemId, person: 0, kp: 'KP-P01', src: '入店辅导补训', reason: 'Wave2 催办防重验证', due: addDays(today(), 5), done: false, doneAt: '', targets: [] });
      c.pdcas[0].dispatchedIds = [...new Set([...(c.pdcas[0].dispatchedIds || []), openRemId])];
      c.lastRemindDate = '';
      handle('remindCaseTasks', 'CASE-01');
      const noticeCntAfterFirst = db.notices.length;
      handle('remindCaseTasks', 'CASE-01');
      const remindDedupOk = c.lastRemindDate === today() && db.notices.length === noticeCntAfterFirst;
      db.remedials = db.remedials.filter(r => r.id !== openRemId);
      c.pdcas[0].dispatchedIds = c.pdcas[0].dispatchedIds.filter(id => id !== openRemId);
      // 第 4 步保存草稿不改阶段 vs 正式结项改阶段
      saveCoachSummary({ caseId: 'CASE-01', mode: 'draft', managerFeedback: '草稿反馈内容' });
      const draftKeptStage = c.stage === '30天陪跑' && c.managerFeedback === '草稿反馈内容';
      handle('confirmCloseCoachCase', 'CASE-01');
      const closedOk = c.stage === '已结项';
      handle('promoteCoachShowcase', 'CASE-01');
      const showcaseOk = !!c.showcaseSaved && db.storeCoaching[0]?.status === '优秀示范';
      return { editedOk, deletedOk, multiWeekOk, remindDedupOk, draftKeptStage, closedOk, showcaseOk };
    });
    assert(Object.values(step234).every(Boolean), `第 2/3/4 步全流程闭环校验失败（${JSON.stringify(step234)}）`);
    pass('W2-B', '门店人员四源聚合、短板双向同步、现场代测无副作用与 2/3/4 步全闭环');
  } catch (e) {
    fail('W2-B', '门店人员四源聚合、短板双向同步、现场代测无副作用与 2/3/4 步全闭环', e.message);
  }

  // W2-C: 必签小测优先同文档且不强跳 + 项目考过滤 pending + 知识详情学练直达 + 多级审批流与线下批量点名签到
  try {
    // 1. 必签小测优先抽取 q.kb === s.kbId 且交卷后留在原页弹出解析卡
    await page.evaluate(() => {
      switchActor('sales');
      nav('home');
      const s = db.signoffs.find(x => x.kbId === 122) || db.signoffs[0];
      openDiagModal('KP-T01', { miniCount: 3, kbId: 122, stayOnPage: true, source: 'signoff_quiz', signId: s.id, title: '必签随堂小测（3 题）' });
    });
    const signQuizFirst = await page.evaluate(() => {
      const f = document.querySelector('form[data-f="submitDiag"]');
      const qids = (f?.querySelector('input[name="qids"]')?.value || '').split(',').filter(Boolean);
      const firstQ = db.diagQuestions.find(x => x.id === qids[0]);
      // 全答对提交
      qids.forEach(qid => {
        const q = db.diagQuestions.find(x => x.id === qid);
        const inp = f.querySelector(`input[name="dq_${qid}"][value="${q ? q.ans : 0}"]`);
        if (inp) inp.checked = true;
      });
      return { firstKb: firstQ?.kb, count: qids.length };
    });
    await page.click('form[data-f="submitDiag"] button.primary');
    const signQuizAfter = await page.evaluate(() => {
      const resTxt = document.querySelector('.modal')?.innerText || '';
      const stayedOnHome = view.p === 'home';
      closeModal();
      return { stayedOnHome, hasResultModal: resTxt.includes('本次得分') && resTxt.includes('留在当前页') };
    });
    assert(signQuizFirst.firstKb === 122 && signQuizFirst.count === 3 && signQuizAfter.stayedOnHome && signQuizAfter.hasResultModal, `必签小测应优先抽 KB-122 且交卷留在当前页弹解析（${JSON.stringify({ signQuizFirst, signQuizAfter })}）`);

    // 2. 项目在线考核过滤 pending 题 + 知识详情学练直达（未上架 DR-05 不展示）
    const examAndDetail = await page.evaluate(() => {
      switchActor('hq');
      // 给一个临时待确认题塞入项目 paperQIds，验证开考自动过滤 pending 题
      const pendQ = { id: 'DQ-PEND-W2', kp: 'KP-P01', kb: 101, v: doc(101).v, q: '待确认测试题', opts: ['A', 'B', 'C'], ans: 0, why: 'w', reviewStatus: 'pending' };
      db.diagQuestions.push(pendQ);
      const tmpP = { id: 'PRJ-W2', name: 'Wave2 考核过滤验证', kps: ['KP-P01'], positions: ['零售顾问'], hasOffline: false, status: '进行中', due: addDays(today(), 10), paperQIds: ['DQ-PEND-W2', 'DQ-1'], goal: { name: '达标率', unit: '%', base: 70, target: 90, current: 70, dir: '高' }, modules: ['考试'], approver: '总部运营', log: [] };
      const tmpE = { id: 'EN-W2', projId: 'PRJ-W2', person: 0, name: '陈晓', pos: '零售顾问', city: '上海', status: '已通过', cls: '', signed: false, score: null, grad: false, at: today() };
      db.projects.unshift(tmpP);
      db.enrollments.unshift(tmpE);
      switchActor('sales');
      openProjectExamModal('PRJ-W2', 'EN-W2');
      const examQids = (projExamState?.qs || []).map(q => q.id);
      closeModal();
      // 检查 KB-101 详情页含学练直达，KB-104（DR-05 未上架）绝不显示 DR-05
      readDoc(101);
      const hasLearnStrip101 = !!document.querySelector('.doc-learn-strip') && !!document.querySelector('[data-a="openDocQuiz"]');
      readDoc(104);
      const hasUnpubDrill104 = !!document.querySelector('[data-a="startCoach"][data-v="DR-05"]');
      // 清理临时对象
      db.diagQuestions = db.diagQuestions.filter(q => q.id !== 'DQ-PEND-W2');
      db.projects = db.projects.filter(p => p.id !== 'PRJ-W2');
      db.enrollments = db.enrollments.filter(e => e.id !== 'EN-W2');
      return { pendingFiltered: !examQids.includes('DQ-PEND-W2') && examQids.includes('DQ-1'), hasLearnStrip101, hasUnpubDrill104 };
    });
    assert(examAndDetail.pendingFiltered && examAndDetail.hasLearnStrip101 && !examAndDetail.hasUnpubDrill104, `项目考过滤 pending 与知识详情学练直达校验失败（${JSON.stringify(examAndDetail)}）`);

      // 3. 线下班次管理端单人/批量点名签到 + 统一题库同步场景课
    const rollCallAndUnified = await page.evaluate(() => {
      switchActor('hq');
      // 确认 classOf(2) 从统一题库 DQ-6 同步
      const qs2 = courseQuestions(classOf(2));
      const unifiedSyncOk = qs2.length >= 1 && qs2[0][4] === 'DQ-6';
      // 构造一个进行中线下班次项目及已分班未签到报名记录，验证单人/批量点名签到（与系统时钟解耦）
      const tmpOffP = { id: 'PRJ-RC-W2', name: 'Wave2 线下点名验证营', kps: ['KP-P01'], positions: ['零售顾问'], areas: ['全国'], hasOffline: true, classPub: true, classes: ['华北 1 班（北京朝阳）'], approver: '总部运营', status: '进行中', due: addDays(today(), 10), goal: { name: '签到率', unit: '%', base: 80, target: 100, current: 80, dir: '高' }, modules: ['线下班次'], log: [] };
      const tmpEn = { id: 'EN-RC-W2', projId: 'PRJ-RC-W2', person: 3, name: '顾宁', pos: '零售顾问', city: '北京', status: '已通过', cls: '华北 1 班（北京朝阳）', signed: false, score: null, grad: false, at: today() };
      db.projects.unshift(tmpOffP);
      db.enrollments.unshift(tmpEn);
      view.enSt = '全部';
      view.enQ = '';
      nav('projects', { sub: 'approve' });
      const hasBatchBtn = !!document.querySelector('[data-a="batchAdminSign"]');
      const hasRowBtn = !!document.querySelector('[data-a="adminSignEnroll"][data-v="EN-RC-W2"]');
      batchAdminSign('PRJ-RC-W2');
      const rollOk = hasBatchBtn && hasRowBtn && tmpEn.signed === true;
      db.enrollments = db.enrollments.filter(e => e.id !== 'EN-RC-W2');
      db.projects = db.projects.filter(p => p.id !== 'PRJ-RC-W2');
      return { unifiedSyncOk, rollOk };
    });
    assert(rollCallAndUnified.unifiedSyncOk && rollCallAndUnified.rollOk, `统一题库同步与线下批量点名签到失败（${JSON.stringify(rollCallAndUnified)}）`);
    pass('W2-C', '必签小测不强跳、项目考过滤 pending、详情学练直达、统一题库与线下批量点名签到');
  } catch (e) {
    await page.evaluate(() => { closeModal(); switchActor('hq'); }).catch(() => {});
    fail('W2-C', '必签小测不强跳、项目考过滤 pending、详情学练直达、统一题库与线下批量点名签到', e.message);
  }

  // W3-A: 任务中心 3 Tab 收敛 + 业务派生任务禁空点完成与精准跳转 + L4 首页零待办隐藏任务卡
  try {
    const taskCheck = await page.evaluate(() => {
      switchActor('hq');
      nav('tasks', { taskTab: 'mine' });
      const tabs = document.querySelectorAll('[data-a="taskTab"]').length;
      const derivedCards = [...document.querySelectorAll('.task-card[data-task-kind="derived"]')];
      const derivedHasManualComplete = derivedCards.some(el => !!el.querySelector('[data-a="taskCompleteModal"]'));
      // 验证直接调用 completeTask 也会拦截业务派生任务
      const oneDerived = (db.tasks || []).find(t => isTaskOpen(t) && !isManualGeneralTask(t));
      let apiBlocked = true;
      if (oneDerived) {
        completeTask(oneDerived.id, '尝试空点完成');
        apiBlocked = oneDerived.status !== 'done';
      }
      // 验证精准跳转：工单直达带 #id、模板直达 kbConfig|vehTpl（兼容旧 config|vehTpl）、目录直达 catalogCfg
      handle('taskJump', 'config|vehTpl');
      const jumpedVehTpl = view.p === 'vehTplMgr';
      handle('taskJump', 'catalogCfg|prod');
      const jumpedDir = view.p === 'catalogCfg' && view.cfgDirId === 'prod';
      handle('taskJump', 'ticket|1');
      const jumpedTicket = view.p === 'ticket' && view.tkQ === '#1';

      // 验证 L4 一线（如 parts 备件专员无待办时）首页彻底隐藏 .home-tasks-card
      switchActor('parts');
      const savedTasks = structuredClone(db.tasks);
      const savedRems = structuredClone(db.remedials);
      db.tasks.forEach(t => { if (isTaskMine(t)) t.status = 'done'; });
      db.remedials.forEach(r => { if (r.person === db.person) r.done = true; });
      nav('home');
      const l4ZeroHidden = !document.querySelector('.home-tasks-card');
      // 恢复
      db.tasks = savedTasks;
      db.remedials = savedRems;
      switchActor('hq');
      return { tabs, derivedCount: derivedCards.length, derivedHasManualComplete, apiBlocked, jumpedVehTpl, jumpedDir, jumpedTicket, l4ZeroHidden };
    });
    assert(taskCheck.tabs === 3 && !taskCheck.derivedHasManualComplete && taskCheck.apiBlocked && taskCheck.jumpedVehTpl && taskCheck.jumpedDir && taskCheck.jumpedTicket && taskCheck.l4ZeroHidden, `任务中心去假闭环与 L4 首页降噪校验失败（${JSON.stringify(taskCheck)}）`);
    pass('W3-A', '任务中心 3 Tab、业务派生禁空点完成与精准跳转、L4 零待办隐藏任务卡');
  } catch (e) {
    await page.evaluate(() => switchActor('hq')).catch(() => {});
    fail('W3-A', '任务中心 3 Tab、业务派生禁空点完成与精准跳转、L4 零待办隐藏任务卡', e.message);
  }

  // W3-B: 域内配置 + 全局设置全面去技术化（零代码术语暴露）+ 单句搜问实测框与一键入评测集 + 顶栏齿轮直达
  try {
    await page.evaluate(() => { switchActor('hq'); nav('home'); });
    const hasGear = await page.locator('header [data-a="go"][data-v="config"]').count();
    assert(hasGear === 1, '总部顶栏应有全局设置齿轮直达入口');
    await page.click('header [data-a="go"][data-v="config"]');
    await page.waitForSelector('.cfg-shortcuts-grid');

    // 遍历全局设置 + 知识与检索配置 + 培训规则与配置全部子页，扫描是否存在底层变量/代码术语暴露
    const techLeak = await page.evaluate(() => {
      const badRe = /\b(db\.dicts|db\.searchEval|db\.projectTemplates|resolveAnswer|generateQuestionsFromDocs|vehicle\.field\.changed|dir_owner|hq_owner|train_owner|bodyTypes|relMethods|nodeKinds|typeDef)\b/;
      const checks = [
        ['config', { cfgSub: 'taskRules' }],
        ['config', { cfgSub: 'data' }],
        ['kbConfig', { kbCfgSub: 'knowTpl' }],
        ['kbConfig', { kbCfgSub: 'searchCfg' }],
        ['kbConfig', { kbCfgSub: 'vehTpl' }],
        ['trainConfig', { trainCfgSub: 'rules' }],
        ['trainConfig', { trainCfgSub: 'projTpl' }],
        ['trainConfig', { trainCfgSub: 'qRule' }],
        ['trainConfig', { trainCfgSub: 'trainDict' }]
      ];
      const leaks = [];
      for (const [pg, extra] of checks) {
        nav(pg, extra);
        const txt = document.querySelector('main')?.innerText || '';
        const m = txt.match(badRe);
        if (m) leaks.push(`${pg}/${Object.values(extra)[0]}:${m[0]}`);
      }
      return leaks;
    });
    assert(techLeak.length === 0, `配置页存在底层技术变量暴露：${techLeak.join(', ')}`);

    // 单句搜问实测框运行 + 一键加入评测集（知识治理 -> 知识与检索配置）
    await page.evaluate(() => nav('kbConfig', { kbCfgSub: 'searchCfg' }));
    await page.fill('form[data-f="searchProbeTest"] input[name="q"]', 'YU7 露营空间够大吗实测问句');
    await page.click('form[data-f="searchProbeTest"] button.primary');
    await page.waitForSelector('[data-a="addProbeToEval"]');
    const evalBefore = await page.evaluate(() => searchEvalAll().length);
    await page.click('[data-a="addProbeToEval"]');
    const evalAfter = await page.evaluate(() => searchEvalAll().length);
    assert(evalAfter === evalBefore + 1, `单句搜问实测应支持一键加入评测集（${evalBefore} -> ${evalAfter}）`);
    // 清理临时评测用例
    await page.evaluate(() => { db.searchEval = db.searchEval.filter(x => x.q !== 'YU7 露营空间够大吗实测问句'); save(); });
    pass('W3-B', '域内配置与全局设置去技术化、单句搜问实测入评测集与顶栏齿轮直达');
  } catch (e) {
    fail('W3-B', '域内配置与全局设置去技术化、单句搜问实测入评测集与顶栏齿轮直达', e.message);
  }

  // W3-C: 学习项目进阶评估默认折叠 + 项目编辑保存 + 顶栏红点降噪 + 分组角色切换 + L4 顶栏主 CTA 为 AI 搜问
  try {
    const projAndNav = await page.evaluate(() => {
      switchActor('hq');
      // 1. 总部顶栏工作台红点应为 0（不再把一线学习算到总部头上）
      nav('home');
      const hqWorkhubBadge = moduleBadge(TOP_MODULES[0]);
      // 2. 新建学习项目：进阶效果评估区 #pf_adv 默认折叠
      openProjectForm();
      const advFold = document.getElementById('pf_adv');
      const advClosedByDefault = !!advFold && !advFold.open;
      // 3. 已建学习项目编辑并保存
      const targetProj = db.projects.find(p => p.status !== '已结项');
      const origName = targetProj.name;
      openProjectForm({ editId: targetProj.id });
      pfDraft.name = origName + '（已编辑）';
      submitProjectForm();
      const editedSaved = targetProj.name === origName + '（已编辑）';
      targetProj.name = origName;
      // 4. 分组角色切换弹窗（4 组无 L1-L4 前缀）
      roleDialog();
      const roleGroups = [...document.querySelectorAll('.role-group-hd')].map(x => x.textContent.trim());
      closeModal();
      // 5. L4 一线顶栏主 CTA 为 AI 搜问（而非对外预览）
      switchActor('sales');
      nav('home');
      const l4CtaText = document.querySelector('header .primary.new')?.innerText?.trim() || '';
      const hasLearnToday = !!document.querySelector('.learn-today-card') || (() => { nav('learn'); return !!document.querySelector('.learn-today-card'); })();
      switchActor('hq');
      return { hqWorkhubBadge, advClosedByDefault, editedSaved, roleGroups, l4CtaText, hasLearnToday };
    });
    assert(
      projAndNav.hqWorkhubBadge === 0 &&
      projAndNav.advClosedByDefault &&
      projAndNav.editedSaved &&
      projAndNav.roleGroups.length === 4 &&
      projAndNav.roleGroups.every(g => !/^L[1-4]/.test(g)) &&
      projAndNav.l4CtaText.includes('AI 搜问') &&
      projAndNav.hasLearnToday,
      `Wave 3 项目/学习/导航/角色切换校验失败（${JSON.stringify(projAndNav)}）`
    );
    pass('W3-C', '项目进阶区折叠与编辑、总部红点降噪、分组角色切换与一线学习分层');
  } catch (e) {
    await page.evaluate(() => { closeModal(); switchActor('hq'); }).catch(() => {});
    fail('W3-C', '项目进阶区折叠与编辑、总部红点降噪、分组角色切换与一线学习分层', e.message);
  }

  // IA-A: 方案 A 工作台纯前台化验收（models / coach 零后台按钮、隐藏未上线与已下线车型、运营轻量外链直达后台）
  try {
    const iaA = await page.evaluate(() => {
      switchActor('hq');
      // 1. 工作台车型库列表（即便以 HQ 身份查看，也不得混入未上线/已下线车型或后台运维按钮）
      nav('models');
      const listHtml = document.querySelector('main')?.innerHTML || '';
      const listTxt = document.querySelector('main')?.innerText || '';
      const badListBtns = ['newVehicleWizard', 'vehTplSetting', 'setVehStatus', 'vehOfflineModal', 'vehSyncCommodity', 'vehToggleOfflineList']
        .filter(a => !!document.querySelector(`main [data-a="${a}"]`));
      const hidesDraftAndOffline = !listTxt.includes('燃油导入测试 SUV') && !listTxt.includes('YU7 GT');
      const hasListJump = !!document.querySelector('main [data-a="goVehAdmin"]');

      // 2. 工作台车型详情（纯阅读态：默认全展开参数、无任何编辑/同步/上下线按钮，仅留「去车型后台管理 ↗」）
      nav('models', { modelId: '新一代 SU7', vehTab: 'spec' });
      const badDetailBtns = ['vehToggleEditMode', 'vehSyncCommodity', 'setVehStatus', 'vehOfflineModal', 'vehEditBase', 'vehAddTrim', 'vehExcelPaste', 'vehToggleMasterUnlock', 'vehToggleLegacyTools']
        .filter(a => !!document.querySelector(`main [data-a="${a}"]`));
      const hasDiffSwitch = !!document.querySelector('main [data-a="vehToggleDiffOnly"]');
      const hasDetailJump = !!document.querySelector('main [data-a="goVehAdmin"][data-v="新一代 SU7"]');
      // 点击详情页「去车型后台管理 ↗」直达 vehAdmin 并自动定位该车型
      handle('goVehAdmin', '新一代 SU7');
      const jumpedVehAdmin = view.p === 'vehAdmin' && view.modelId === '新一代 SU7' && !!document.querySelector('main [data-a="vehToggleEditMode"]');

      // 3. 工作台情景演练（零新增/编辑/上下架按钮，仅留「去培训后台维护演练 ↗」）
      nav('coach');
      const badCoachBtns = ['newDrillModal', 'editDrillModal', 'togglePubDrill', 'toggleFeatDrill']
        .filter(a => !!document.querySelector(`main [data-a="${a}"]`));
      const hasCoachJump = !!document.querySelector('main [data-a="goTrainDrillAdmin"]');
      handle('goTrainDrillAdmin', '');
      const jumpedKpDrill = view.p === 'kp' && view.kpTab === 'drill' && !!document.querySelector('main [data-a="newDrillModal"]');

      // 4. 工作台知识详情编辑入口明确为「去知识治理编辑 ↗」
      readDoc(101);
      const editBtnText = document.querySelector('main [data-a="edit"]')?.innerText?.trim() || '';
      const editInGov = moduleOfPage('edit') === 'gov';

      return { badListBtns, hidesDraftAndOffline, hasListJump, badDetailBtns, hasDiffSwitch, hasDetailJump, jumpedVehAdmin, badCoachBtns, hasCoachJump, jumpedKpDrill, editBtnText, editInGov };
    });
    assert(
      iaA.badListBtns.length === 0 &&
      iaA.hidesDraftAndOffline &&
      iaA.hasListJump &&
      iaA.badDetailBtns.length === 0 &&
      iaA.hasDiffSwitch &&
      iaA.hasDetailJump &&
      iaA.jumpedVehAdmin &&
      iaA.badCoachBtns.length === 0 &&
      iaA.hasCoachJump &&
      iaA.jumpedKpDrill &&
      iaA.editBtnText.includes('去知识管理编辑') &&
      iaA.editInGov,
      `IA-A 工作台纯前台化验收失败（${JSON.stringify(iaA)}）`
    );
    pass('IA-A', '工作台纯前台化验收（车型库/演练零后台按钮 + 轻量直达后台）');
  } catch (e) {
    fail('IA-A', '工作台纯前台化验收（车型库/演练零后台按钮 + 轻量直达后台）', e.message);
  }

  // IA-B: 方案 A 后台按域拆分验收（vehAdmin / kbConfig / trainConfig / 培训演练维护 / 轻量全局设置与旧路由兼容）
  try {
    const iaB = await page.evaluate(() => {
      switchActor('hq');
      // 1. 知识治理 -> 车型档案管理（全状态筛选 + 前台预览）
      nav('vehAdmin');
      const statusChips = document.querySelectorAll('main [data-a="setVehAdminStatus"]').length;
      const hasImportBtn = !!document.querySelector('main [data-a="newVehicleWizard"]');
      nav('vehAdmin', { modelId: '新一代 SU7' });
      const hasFrontPreview = !!document.querySelector('main [data-a="openModel"][data-v="新一代 SU7"]');

      // 2. 知识治理 -> 检索与配置（瘦身为 2 块配置；旧 vehTpl/dicts 兼容重定向至参数字段管理）
      nav('kbConfig', { kbCfgSub: 'knowTpl' });
      const kbTabs = document.querySelectorAll('main [data-a="kbCfgSub"]').length;
      const hasKnowTpl = !!document.querySelector('main [data-a="knowTplNewModal"]');
      nav('kbConfig', { kbCfgSub: 'vehTpl' });
      const hasVehTplRedirect = view.p === 'vehTplMgr' && !document.querySelector('main [data-a="vehTplNewModal"]');
      nav('kbConfig', { kbCfgSub: 'dicts' });
      const hasVehTplAndDicts = view.p === 'vehTplMgr' && view.vehTplMgrTab === 'dicts' && !!document.querySelector('main [data-a="dictAddModal"]') && hasVehTplRedirect;
      nav('kbConfig', { kbCfgSub: 'searchCfg' });
      handle('runSearchEvalNow', '');
      const evalPassed = view.lastSearchEval?.rate === 100 && view.lastSearchEval?.total >= 12;

      // 3. 培训 -> 知识点与备料（演练库统一维护：新建 + 上下架）
      nav('kp', { kpId: 'KP-P01', kpTab: 'drill' });
      const hasKpDrillOps = !!document.querySelector('main [data-a="newDrillModal"]') && !!document.querySelector('main [data-a="togglePubDrill"]');

      // 4. 培训 -> 培训规则与配置（4 块专属配置）
      nav('trainConfig', { trainCfgSub: 'rules' });
      const trTabs = document.querySelectorAll('main [data-a="trainCfgSub"]').length;
      const hasRulesForm = !!document.querySelector('form[data-f="saveCfg"]');
      nav('trainConfig', { trainCfgSub: 'projTpl' });
      const hasProjTpl = document.querySelector('main')?.innerText?.includes('学习项目模板库');
      nav('trainConfig', { trainCfgSub: 'qRule' });
      const hasQRule = !!document.querySelector('form[data-f="saveQuestionGenRule"]');
      nav('trainConfig', { trainCfgSub: 'trainDict' });
      const hasTrDict = !!document.querySelector('main [data-a="newTypeModal"]') && !!document.querySelector('main [data-a="newNodeKindModal"]');

      // 5. 顶栏齿轮 -> 轻量全局设置（2 张快捷卡 + 2 个全局 Tab + 旧 cfgSub 兼容分流）
      nav('config');
      const shortcutKb = !!document.querySelector('.cfg-shortcuts-grid [data-a="go"][data-v="kbConfig"]');
      const shortcutTr = !!document.querySelector('.cfg-shortcuts-grid [data-a="go"][data-v="trainConfig"]');
      const hasTaskRules = !!document.querySelector('main [data-a="taskRuleToggle"]');
      nav('config', { cfgSub: 'data' });
      const hasRoleMatrix = document.querySelector('main')?.innerText?.includes('11 角色权限与前后台隔离概览');
      nav('config', { cfgSub: 'searchCfg' });
      const legacyKbRedirect = view.p === 'kbConfig' && view.kbCfgSub === 'searchCfg';
      nav('config', { cfgSub: 'rules' });
      const legacyTrRedirect = view.p === 'trainConfig' && view.trainCfgSub === 'rules';

      return { statusChips, hasImportBtn, hasFrontPreview, kbTabs, hasKnowTpl, hasVehTplAndDicts, evalPassed, hasKpDrillOps, trTabs, hasRulesForm, hasProjTpl, hasQRule, hasTrDict, shortcutKb, shortcutTr, hasTaskRules, hasRoleMatrix, legacyKbRedirect, legacyTrRedirect };
    });
    assert(
      iaB.statusChips === 5 && iaB.hasImportBtn && iaB.hasFrontPreview &&
      iaB.kbTabs === 2 && iaB.hasKnowTpl && iaB.hasVehTplAndDicts && iaB.evalPassed &&
      iaB.hasKpDrillOps &&
      iaB.trTabs === 4 && iaB.hasRulesForm && iaB.hasProjTpl && iaB.hasQRule && iaB.hasTrDict &&
      iaB.shortcutKb && iaB.shortcutTr && iaB.hasTaskRules && iaB.hasRoleMatrix &&
      iaB.legacyKbRedirect && iaB.legacyTrRedirect,
      `IA-B 后台按域拆分验收失败（${JSON.stringify(iaB)}）`
    );
    pass('IA-B', '后台按域拆分验收（vehAdmin/kbConfig/trainConfig/演练收口/轻量全局设置）');
  } catch (e) {
    fail('IA-B', '后台按域拆分验收（vehAdmin/kbConfig/trainConfig/演练收口/轻量全局设置）', e.message);
  }

  // IA-C: 方案 A L4 一线视野纯净与权限防护验收（隐藏后台一级模块、工作台「我的必签」消费闭环、强跳越权拦截）
  try {
    const iaC = await page.evaluate(() => {
      // 确保有一条针对试驾专员的待签必签用于闭环验证
      switchActor('hq');
      const testSignId = 'SG-IAA-TD';
      db.signoffs = db.signoffs.filter(s => s.id !== testSignId);
      db.signLogs = db.signLogs.filter(l => l.signId !== testSignId);
      db.signoffs.unshift({
        id: testSignId, kind: 'notice', kbId: 122, v: doc(122).v,
        title: '【必签】试驾安全红线与辅助驾驶口径确认',
        positions: ['试驾专员'], areas: ['全国'], due: '2026-12-30',
        summary: '试驾前必须三核一签，严禁口播自动驾驶。', createdAt: today(), submissions: {}
      });

      const checkedRoles = ['sales', 'testdrive', 'delivery'];
      const roleAudit = [];
      for (const rk of checkedRoles) {
        switchActor(rk);
        nav('home');
        const topMods = visibleTopModules().map(m => m.id);
        const headerHasGovOrTrain = !!document.querySelector('header [data-a="switchModule"][data-v="gov"], header [data-a="switchModule"][data-v="train"]');
        const headerHasGear = !!document.querySelector('header [data-a="go"][data-v="config"]');
        const sideHasMySignoff = !!document.querySelector('aside [data-a="go"][data-v="mySignoff"]');
        const sideHasCompare = !!document.querySelector('aside [data-a="go"][data-v="compare"]');
        const sideHasTasks = !!document.querySelector('aside [data-a="go"][data-v="tasks"]');
        // 强行导航至后台页均应被拦截回 home
        const blockedPages = ['vehAdmin', 'kbConfig', 'trainConfig', 'config', 'signoff', 'access', 'manage', 'projects'];
        const allBlocked = blockedPages.every(pg => { nav(pg); return view.p === 'home'; });
        roleAudit.push({ rk, topMods, headerHasGovOrTrain, headerHasGear, sideHasMySignoff, sideHasCompare, sideHasTasks, allBlocked });
      }

      // 试驾专员进入工作台「我的必签」完成签收 + 触发 3 题随堂小测（无后台治理按钮）
      switchActor('testdrive');
      nav('mySignoff');
      const mySignNoAdmin = !document.querySelector('main [data-a="openSignCreate"]')
        && !document.querySelector('main [data-a="remindSignoff"]')
        && !document.querySelector('main [data-a="signToProject"]')
        && !(document.querySelector('main')?.innerText || '').includes('全店签收率');
      openSignRead(testSignId);
      confirmSign(testSignId);
      const signedOk = db.signLogs.some(l => l.signId === testSignId && l.person === db.person);
      const hasQuizCta = !!document.querySelector('[data-a="openSignQuiz"]');
      closeModal();
      nav('mySignoff');
      const historyShown = (document.querySelector('main')?.innerText || '').includes('已签收') && !!document.querySelector('main [data-a="openSignQuiz"]');

      // 清理临时测试数据并切回 HQ
      db.signoffs = db.signoffs.filter(s => s.id !== testSignId);
      db.signLogs = db.signLogs.filter(l => l.signId !== testSignId);
      switchActor('hq');
      nav('home');
      return { roleAudit, mySignNoAdmin, signedOk, hasQuizCta, historyShown };
    });
    const badRole = iaC.roleAudit.filter(r => r.topMods.length !== 1 || r.topMods[0] !== 'workhub' || r.headerHasGovOrTrain || r.headerHasGear || !r.sideHasMySignoff || !r.sideHasCompare || !r.sideHasTasks || !r.allBlocked);
    assert(badRole.length === 0 && iaC.mySignNoAdmin && iaC.signedOk && iaC.hasQuizCta && iaC.historyShown, `IA-C L4 一线纯净视野与权限防护失败（${JSON.stringify(iaC)}）`);
    pass('IA-C', 'L4 一线隐藏后台模块、工作台「我的必签」闭环与越权拦截验收');
  } catch (e) {
    await page.evaluate(() => { closeModal(); switchActor('hq'); }).catch(() => {});
    fail('IA-C', 'L4 一线隐藏后台模块、工作台「我的必签」闭环与越权拦截验收', e.message);
  }

  // IA-D: 彻底移除「交付标准核验清单（自查参考）」前后台展示与维护入口 + 旧数据 extraChecklists 无损兼容 + KB-102 正常知识完好
  try {
    const chkRemoved = await page.evaluate(() => {
      switchActor('hq');
      const su7 = vehRecordByName('新一代 SU7');
      // 模拟旧工作区 JSON 残留 extraChecklists 字段，验证读取与渲染不报错且不展示
      su7.extraChecklists = [{ id: 'legacy-chk-1', t: '旧核验步骤', d: '兼容旧数据测试' }];
      const rd = vehicleReadiness(su7);

      // 1. 工作台前台车型详情（含「选装与试驾」Tab 与右侧快捷工具）
      nav('models', { modelId: '新一代 SU7', vehTab: 'delivery' });
      const frontTxt = document.querySelector('main')?.innerText || '';
      const frontBad = /交付标准核验清单|试驾 \/ PDI 交付核验清单|交付核验速查|新增核验步骤|旧核验步骤/.test(frontTxt)
        || !!document.querySelector('main [data-k="vehChkToggle"], main [data-a="go"][data-v="check"]');

      // 2. 知识治理后台车型档案管理详情（维护态，含「选装与试驾」Tab）
      nav('vehAdmin', { modelId: '新一代 SU7', vehEditMode: true, vehTab: 'delivery' });
      const adminTxt = document.querySelector('main')?.innerText || '';
      const adminBad = /交付标准核验清单|试驾 \/ PDI 交付核验清单|交付核验速查|新增核验步骤|旧核验步骤/.test(adminTxt)
        || !!document.querySelector('main [data-k="vehChkToggle"], main [data-a="go"][data-v="check"], main [data-a="vehFixedDrawer"][data-v*="|checklist|"]');
      view.vehEditMode = false;

      // 3. 直接访问 check（无 practice）不再渲染「交付标准核验清单（自查参考）」
      nav('check');
      const checkPageTxt = document.querySelector('main')?.innerText || '';
      const checkPageBad = /交付标准核验清单|自查参考/.test(checkPageTxt)
        || !!document.querySelector('main [data-a="resetSelfCheck"], main [data-k="selfCheckStep"]');

      // 4. 首页快捷工具（交付专员 / 销售）、交付专区、车型对比页均不再出现交付核验清单入口
      switchActor('delivery');
      nav('home');
      const delivHomeHasCheck = !!document.querySelector('main [data-a="go"][data-v="check"]');
      nav('zone', { d: 1 });
      const delivZoneHasCheck = !!document.querySelector('main [data-a="go"][data-v="check"]');
      nav('compare', { diff: false });
      const cmpHasDeliveryCheck = (document.querySelector('main')?.innerText || '').includes('交付核验与随车标准');

      // 5. 正常交付知识 KB-102 仍可正常阅读
      readDoc(102);
      const kb102Ok = (document.querySelector('main')?.innerText || '').includes('新车交付标准流程与验车清单');

      // 清理临时字段并恢复 HQ
      delete su7.extraChecklists;
      switchActor('hq');
      nav('home');
      return {
        rdTotal: rd.total,
        rdHasDelivery: rd.items.some(it => it.k === 'delivery'),
        frontBad,
        adminBad,
        checkPageBad,
        delivHomeHasCheck,
        delivZoneHasCheck,
        cmpHasDeliveryCheck,
        kb102Ok
      };
    });
    assert(
      chkRemoved.rdTotal === 7 &&
      !chkRemoved.rdHasDelivery &&
      !chkRemoved.frontBad &&
      !chkRemoved.adminBad &&
      !chkRemoved.checkPageBad &&
      !chkRemoved.delivHomeHasCheck &&
      !chkRemoved.delivZoneHasCheck &&
      !chkRemoved.cmpHasDeliveryCheck &&
      chkRemoved.kb102Ok,
      `交付标准核验清单移除校验失败（${JSON.stringify(chkRemoved)}）`
    );
    pass('IA-D', '彻底移除交付标准核验清单（前后台/完备度7项/旧extraChecklists兼容/KB-102完好）');
  } catch (e) {
    await page.evaluate(() => { view.vehEditMode = false; switchActor('hq'); }).catch(() => {});
    fail('IA-D', '彻底移除交付标准核验清单（前后台/完备度7项/旧extraChecklists兼容/KB-102完好）', e.message);
  }

  // KP-UX: 知识点与备料页深度交互、4 维收敛、空态去重与多视口防裁切几何验收
  try {
    const errStart = errors.length;
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => {
      switchActor('hq');
      if (splitPhone) { splitPhone = false; }
      if (!db.kps.some(k => k.id === 'KP-P03')) {
        db.kps.unshift({
          id: 'KP-P03',
          name: 'N90 MAX 核心配置、选装与对客口径',
          domain: '产品与车型',
          cars: ['N90 MAX'],
          positions: ['零售顾问', '试驾专员', 'DCC专员', '交付专员'],
          owner: '产品营销部',
          passScore: 80,
          subPoints: ['N90 MAX版型与续航口径', 'N90 MAX选装影响防错', 'N90 MAX合规红线边界']
        });
      }
      nav('kp', { kpId: 'KP-P03', kpTab: 'docs' });
    });
    await page.waitForSelector('.kp-content-panel');

    // 1. 左侧目录选中项指示条与文字零重叠、绿点不被拉伸、「仅看待补」筛选、角标明确为「缺 N 项」
    const leftAudit = await page.evaluate(() => {
      const chosen = document.querySelector('.kp-node.chosen');
      const bef = chosen ? getComputedStyle(chosen, '::before') : null;
      const body = chosen ? chosen.querySelector('.kp-node-body') : null;
      const barRight = bef ? (parseFloat(bef.left) + parseFloat(bef.width)) : 999;
      const textLeft = (chosen && body) ? (body.getBoundingClientRect().left - chosen.getBoundingClientRect().left) : 0;
      const indicatorGap = Math.round((textLeft - barRight) * 10) / 10;
      const p03Badge = chosen?.querySelector('.kp-alert-gap')?.innerText?.trim() || '';
      const okDot = document.querySelector('.kp-node .kp-ok-dot');
      const okDotW = okDot ? Math.round(okDot.getBoundingClientRect().width) : 0;
      const allCount = document.querySelectorAll('.kp-node').length;
      const pubBadge = document.querySelector('.kp-pub-btn .kp-pub-badge')?.innerText?.trim() || '';
      return { indicatorGap, p03Badge, okDotW, allCount, pubBadge };
    });
    assert(leftAudit.indicatorGap >= 9, `选中项左侧指示条应与文字留足间距，当前仅 ${leftAudit.indicatorGap}px`);
    assert(leftAudit.p03Badge === '缺 4 项', `空知识点角标应为「缺 4 项」，当前为 ${leftAudit.p03Badge}`);
    assert(leftAudit.okDotW > 0 && leftAudit.okDotW <= 12, `完整知识点绿点不应被拉伸，当前宽 ${leftAudit.okDotW}px`);
    assert(+leftAudit.pubBadge >= 1, `上架发布队列按钮应展示待上架徽标，当前=${leftAudit.pubBadge}`);

    // 切换「仅看待补」筛选，验证列表仅保留缺口知识点
    await page.click('.kp-tree-filters [data-a="kpTreeFilter"][data-v="gap"]');
    const gapAudit = await page.evaluate(() => {
      const nodes = [...document.querySelectorAll('.kp-node')];
      const allHaveGap = nodes.length > 0 && nodes.every(n => kpAssets(n.dataset.v).missing.length > 0);
      return { gapCount: nodes.length, allHaveGap };
    });
    assert(gapAudit.allHaveGap && gapAudit.gapCount < leftAudit.allCount, `仅看待补筛选异常（${JSON.stringify(gapAudit)}）`);
    await page.click('.kp-tree-filters [data-a="kpTreeFilter"][data-v="all"]');

    // 2. 4 个一级 Tab 与顶部 4 维备料进度条点击联动 + 旧路由向后兼容 + 「管理细项」唤醒弹窗
    const tabAndLinkAudit = await page.evaluate(() => {
      const tabBtns = [...document.querySelectorAll('.kp-tab-bar .kp-tab-btn')];
      const tabKeys = tabBtns.map(b => b.dataset.v);
      const pillBtns = [...document.querySelectorAll('.kp-health-row .kp-pill-stat')];
      const pillKeys = pillBtns.map(b => b.dataset.v);
      return { tabKeys, pillKeys };
    });
    assert(JSON.stringify(tabAndLinkAudit.tabKeys) === JSON.stringify(['docs', 'course', 'q', 'drill']), `一级 Tab 应收敛为 4 维：${JSON.stringify(tabAndLinkAudit.tabKeys)}`);
    assert(JSON.stringify(tabAndLinkAudit.pillKeys) === JSON.stringify(['docs', 'course', 'q', 'drill']), `顶部 4 维备料条应与 4 个 Tab 对齐：${JSON.stringify(tabAndLinkAudit.pillKeys)}`);

    // 点击顶部「题库 0 · 待补」胶囊直接切到关联题库，且无知识时给出「去关联知识」引导一键切回关联知识
    await page.click('.kp-health-row .kp-pill-stat[data-v="q"]');
    const emptyQAudit = await page.evaluate(() => ({
      tab: view.kpTab,
      toolbarCount: document.querySelectorAll('.kp-toolbar').length,
      bindQCount: document.querySelectorAll('[data-a="bindKpQsModal"]').length,
      newQCount: document.querySelectorAll('[data-a="newDiagQModal"]').length,
      hasPrereq: !!document.querySelector('.kp-empty-prereq'),
      hasJumpDocsBtn: !!document.querySelector('.kp-empty-acts [data-a="kpTab"][data-v="docs"]')
    }));
    assert(
      emptyQAudit.tab === 'q' &&
      emptyQAudit.toolbarCount === 0 &&
      emptyQAudit.bindQCount === 1 &&
      emptyQAudit.newQCount === 1 &&
      emptyQAudit.hasPrereq &&
      emptyQAudit.hasJumpDocsBtn,
      `KP-P03 题库空态联动与去重失败（${JSON.stringify(emptyQAudit)}）`
    );
    await page.click('.kp-empty-acts [data-a="kpTab"][data-v="docs"]');
    const emptyDocsAudit = await page.evaluate(() => ({
      tab: view.kpTab,
      toolbarCount: document.querySelectorAll('.kp-toolbar').length,
      bindDocCount: document.querySelectorAll('[data-a="bindKpDocsModal"]').length,
      newQaCount: document.querySelectorAll('[data-a="newQaForKp"]').length,
      newStdCount: document.querySelectorAll('[data-a="newStdForKp"]').length
    }));
    assert(
      emptyDocsAudit.tab === 'docs' &&
      emptyDocsAudit.toolbarCount === 0 &&
      emptyDocsAudit.bindDocCount === 1 &&
      emptyDocsAudit.newQaCount === 1 &&
      emptyDocsAudit.newStdCount === 1,
      `KP-P03 关联知识空态不应重复展示工具栏按钮（${JSON.stringify(emptyDocsAudit)}）`
    );

    // 「+ 管理细项」可唤醒编辑弹窗并聚焦细项输入框
    await page.click('[data-a="editKpSubModal"][data-v="KP-P03"]');
    const subModalAudit = await page.evaluate(() => ({
      hasForm: !!document.querySelector('form[data-f="saveEditKp"]'),
      focusedSub: document.activeElement?.name === 'subPoints'
    }));
    assert(subModalAudit.hasForm && subModalAudit.focusedSub, `点击「管理细项」应唤醒编辑弹窗并聚焦细项输入框（${JSON.stringify(subModalAudit)}）`);
    await page.click('.modal [data-a="close"]');

    // 3. 旧路由向后兼容 + 有数据态 KP-P01 子筛选（全部 / 微知识 QA / 标准知识）与页签内搜索
    const compatAndFilterAudit = await page.evaluate(() => {
      nav('kp', { kpId: 'KP-P01', kpTab: 'qa' });
      const qaMapped = view.kpTab === 'docs' && view.kpDocType === 'qa';
      const qaRows = document.querySelectorAll('.kp-tab-body tbody tr').length;
      nav('kp', { kpId: 'KP-P01', kpTab: 'std' });
      const stdMapped = view.kpTab === 'docs' && view.kpDocType === 'std';
      const stdRows = document.querySelectorAll('.kp-tab-body tbody tr').length;
      handle('kpDocType', 'all');
      const allRows = document.querySelectorAll('.kp-tab-body tbody tr').length;
      return { qaMapped, qaRows, stdMapped, stdRows, allRows, hasToolbar: !!document.querySelector('.kp-toolbar') };
    });
    assert(
      compatAndFilterAudit.qaMapped &&
      compatAndFilterAudit.stdMapped &&
      compatAndFilterAudit.hasToolbar &&
      compatAndFilterAudit.qaRows > 0 &&
      compatAndFilterAudit.stdRows > 0 &&
      compatAndFilterAudit.allRows === compatAndFilterAudit.qaRows + compatAndFilterAudit.stdRows,
      `旧路由兼容与 KP-P01 关联知识子筛选异常（${JSON.stringify(compatAndFilterAudit)}）`
    );

    // 页签内搜索过滤可用
    await page.fill('form[data-f="kpSearch"] input[name="q"]', '20 英寸轮毂');
    await page.click('form[data-f="kpSearch"] .kp-search-submit');
    const searchAudit = await page.evaluate(() => ({
      rows: document.querySelectorAll('.kp-tab-body tbody tr').length,
      hasClear: !!document.querySelector('[data-a="kpClearSearch"]')
    }));
    assert(searchAudit.rows >= 1 && searchAudit.rows < compatAndFilterAudit.allRows && searchAudit.hasClear, `页签内搜索应正确过滤知识行（${JSON.stringify(searchAudit)}）`);
    await page.click('[data-a="kpClearSearch"]');

    // 4. 多视口防裁切几何实测：1440×900 / 1280×800 / 1280×800+手机分屏 / 390×844 × (KP-P03, KP-P01) × 4 Tabs
    const viewports = [
      { name: '1440×900', w: 1440, h: 900, split: false },
      { name: '1280×800', w: 1280, h: 800, split: false },
      { name: '1280×800+分屏', w: 1280, h: 800, split: true },
      { name: '390×844', w: 390, h: 844, split: false }
    ];
    const geoViolations = [];
    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await page.evaluate(sp => {
        if (splitPhone !== sp) { splitPhone = sp; render(true); }
      }, vp.split);
      for (const kpId of ['KP-P03', 'KP-P01']) {
        for (const tab of ['docs', 'course', 'q', 'drill']) {
          await page.evaluate(([id, t]) => nav('kp', { kpId: id, kpTab: t }), [kpId, tab]);
          const g = await page.evaluate(() => {
            const docOverflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
            const clipped = [];
            const cards = [...document.querySelectorAll('.kp-hero-panel, .kp-content-panel, .kp-tree')];
            for (const card of cards) {
              const cr = card.getBoundingClientRect();
              const els = card.querySelectorAll('button, input, form, .kp-pill-stat, .kp-tab-btn, .kp-sub-chip, .kp-tf-chip');
              for (const el of els) {
                if (el.closest('.tblwrap')) continue;
                const r = el.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) continue;
                if (r.right > cr.right + 1.5 || r.left < cr.left - 1.5) {
                  clipped.push({ cls: el.className, txt: (el.innerText || el.placeholder || '').slice(0, 20), rRight: Math.round(r.right), cRight: Math.round(cr.right) });
                }
              }
            }
            return { docOverflow, clipped };
          });
          if (g.docOverflow > 1 || g.clipped.length > 0) {
            geoViolations.push({ vp: vp.name, kpId, tab, ...g });
          }
        }
      }
    }
    assert(geoViolations.length === 0, `KP 页多视口存在裁切或水平溢出（${JSON.stringify(geoViolations.slice(0, 3))}）`);
    assert(errors.length === errStart, `KP-UX 实测期间产生控制台报错：${errors.slice(errStart).join(' | ')}`);

    // 清理临时测试 KP-P03 并恢复默认桌面视口
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => {
      splitPhone = false;
      db.kps = db.kps.filter(k => k.id !== 'KP-P03');
      save();
      nav('home');
    });
    pass('KP-UX', '知识点与备料 4 维联动/空态去重/左目录打磨与 4 视口×2KP×4Tab(32态) 零裁切验收', `gap=${leftAudit.indicatorGap}px, 32/32 0px overflow`);
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => { closeModal(); splitPhone = false; db.kps = db.kps.filter(k => k.id !== 'KP-P03'); switchActor('hq'); }).catch(() => {});
    fail('KP-UX', '知识点与备料 4 维联动/空态去重/左目录打磨与 4 视口×2KP×4Tab(32态) 零裁切验收', e.message);
  }

  // DEMO-FINAL: 对外演示与 PRD 终验收口（培训 6 菜单收敛 + 旧路由兼容鉴权 + 店长今日驾驶舱 + 搜问上下文同步与快查结果页 + 任务规则上线预设）
  try {
    const demoFinal = await page.evaluate(() => {
      // 1. 培训后台 6 菜单精确收敛 + 旧路由透明兼容重定向与越权拦截
      switchActor('hq');
      nav('trainHome');
      const trainSideItems = [...document.querySelectorAll('aside .navgroup button[data-a="go"]')].map(b => b.dataset.v);
      const trainDefItems = TOP_MODULES.find(m => m.id === 'train').items.map(([p]) => p);

      nav('topics');
      const topicsRedirectOk = view.p === 'trainHome' && view.thMain === 'topics' && (document.querySelector('main')?.innerText || '').includes('课题与痛点依据');
      nav('publish');
      const publishRedirectOk = view.p === 'kp' && view.kpView === 'publish' && (document.querySelector('main')?.innerText || '').includes('备料统一发布定位');
      nav('training');
      const trainingRedirectOk = view.p === 'storeCoach' && view.scMain === 'daily' && (document.querySelector('main')?.innerText || '').includes('10 分钟晨会带教');

      nav('projects');
      const projSubOk = (document.querySelector('main .pagehead')?.innerText || '').includes('统一承载新人训、新品认证、专题考评与课程下发实施');
      nav('lib');
      const libSubOk = (document.querySelector('main .pagehead')?.innerText || '').includes('按目录与专区浏览知识文档（问具体问题推荐用顶部 AI 搜问）');

      // 2. 门店店长专属「本店今日驾驶舱」（hq / sales 不误显；manager 显示真实本店三件事且越权拦截 publish）
      nav('home');
      const hqHasCockpit = !!document.querySelector('#mgrCockpit');

      switchActor('manager');
      nav('home');
      const mgrCockpit = document.querySelector('#mgrCockpit');
      const mgrTxt = mgrCockpit?.innerText || '';
      const mgrHasCockpit = !!mgrCockpit
        && mgrTxt.includes('本店今日驾驶舱')
        && mgrTxt.includes('新政必签进度')
        && mgrTxt.includes('人员薄弱与补训')
        && mgrTxt.includes('今日晨会与入店辅导')
        && mgrTxt.includes('上海静安体验店')
        && !!mgrCockpit.querySelector('[data-a="go"][data-v="signoff"]')
        && !!mgrCockpit.querySelector('[data-a="goProjSub"][data-v="remedial"]')
        && !!mgrCockpit.querySelector('[data-a="openCoachCase"]')
        && !!mgrCockpit.querySelector('[data-a="showSlide"]');
      // 店长越权访问 publish 仍必须被拦截回 home
      nav('publish');
      const mgrPublishBlocked = view.p === 'home';

      // 3. 一线首页搜框与 AI 搜问上下文（车型/城市）双向同步 + 展厅 10 秒快查结果页（AI 结论 + 红线 + 一键追问 + 关联车型快捷卡 + 原文依据）
      switchActor('sales');
      nav('home');
      const salesHasCockpit = !!document.querySelector('#mgrCockpit');
      // 越权访问 topics / publish / training 均拦截回 home
      const salesBlockedOld = ['topics', 'publish', 'training'].every(pg => { nav(pg); return view.p === 'home'; });

      nav('home');
      const homeM = document.querySelector('main select[data-k="aiM"]');
      homeM.value = '新一代 SU7';
      homeM.dispatchEvent(new Event('change', { bubbles: true }));
      const homeA = document.querySelector('main select[data-k="area"]');
      homeA.value = '上海';
      homeA.dispatchEvent(new Event('change', { bubbles: true }));
      nav('ai');
      const aiSyncedFromHome = ctx.m === '新一代 SU7' && ctx.area === '上海'
        && document.querySelector('main select[data-k="aiM"]')?.value === '新一代 SU7'
        && document.querySelector('main select[data-k="area"]')?.value === '上海';

      // 从 AI 搜问反向修改上下文，切回首页验证双向同步
      const aiM = document.querySelector('main select[data-k="aiM"]');
      aiM.value = 'YU7';
      aiM.dispatchEvent(new Event('change', { bubbles: true }));
      const aiA = document.querySelector('main select[data-k="area"]');
      aiA.value = '北京';
      aiA.dispatchEvent(new Event('change', { bubbles: true }));
      nav('home');
      const homeSyncedFromAi = document.querySelector('main select[data-k="aiM"]')?.value === 'YU7'
        && document.querySelector('main select[data-k="area"]')?.value === '北京';

      // 重置上下文并搜问车型口径，验证搜问结果页结构
      ctx.m = '全部车型'; ctx.area = '全国';
      search('新一代 SU7 Pro 续航');
      const srHasAi = !!document.querySelector('.aibox');
      const srHasRedline = !!document.querySelector('.aibox .redline-box');
      const srHasFollowInput = !!document.querySelector('form[data-f="searchFollow"] input[name="q"]');
      const srHasVehCard = !!document.querySelector('.sr-veh-strip .sr-veh-card') && (document.querySelector('.sr-veh-strip')?.innerText || '').includes('新一代 SU7');
      const srHasOrigList = !!document.querySelector('#orig-101');

      // 4. 全局设置自动化任务规则上线策略预设（默认全量联动 -> 一键切换精简核心 4 项 -> 恢复全量联动 + 分层标签）
      switchActor('hq');
      nav('config', { cfgSub: 'taskRules' });
      const totalRules = db.taskRules.length;
      const defaultAllEnabled = db.taskRules.every(r => r.enabled !== false);
      const hasPresetBar = !!document.querySelector('.task-rule-preset-bar');
      const cfgTxt = document.querySelector('main')?.innerText || '';
      const hasTierLabels = cfgTxt.includes('核心推荐') && cfgTxt.includes('进阶可选');

      handle('taskRulePreset', 'core');
      const coreEnabledIds = db.taskRules.filter(r => r.enabled !== false).map(r => r.id);
      handle('taskRulePreset', 'all');
      const restoredAllEnabled = db.taskRules.every(r => r.enabled !== false);

      nav('home');
      return {
        trainSideItems, trainDefItems, topicsRedirectOk, publishRedirectOk, trainingRedirectOk,
        projSubOk, libSubOk,
        hqHasCockpit, mgrHasCockpit, mgrPublishBlocked, salesHasCockpit, salesBlockedOld,
        aiSyncedFromHome, homeSyncedFromAi,
        srHasAi, srHasRedline, srHasFollowInput, srHasVehCard, srHasOrigList,
        totalRules, defaultAllEnabled, hasPresetBar, hasTierLabels, coreCount: coreEnabledIds.length, restoredAllEnabled
      };
    });

    const expected6 = ['trainHome', 'kp', 'projects', 'storeCoach', 'stats', 'trainConfig'];
    assert(
      JSON.stringify(demoFinal.trainSideItems) === JSON.stringify(expected6) &&
      JSON.stringify(demoFinal.trainDefItems) === JSON.stringify(expected6) &&
      demoFinal.topicsRedirectOk && demoFinal.publishRedirectOk && demoFinal.trainingRedirectOk &&
      demoFinal.projSubOk && demoFinal.libSubOk &&
      !demoFinal.hqHasCockpit && demoFinal.mgrHasCockpit && demoFinal.mgrPublishBlocked &&
      !demoFinal.salesHasCockpit && demoFinal.salesBlockedOld &&
      demoFinal.aiSyncedFromHome && demoFinal.homeSyncedFromAi &&
      demoFinal.srHasAi && demoFinal.srHasRedline && demoFinal.srHasFollowInput && demoFinal.srHasVehCard && demoFinal.srHasOrigList &&
      demoFinal.defaultAllEnabled && demoFinal.hasPresetBar && demoFinal.hasTierLabels &&
      demoFinal.coreCount === 4 && demoFinal.restoredAllEnabled,
      `DEMO-FINAL 终验收口校验失败（${JSON.stringify(demoFinal)}）`
    );
    pass('DEMO-FINAL', '培训6菜单收敛+旧路由兼容/店长今日驾驶舱/搜问上下文同步与车型快捷卡/任务规则上线预设', `train=6, core=${demoFinal.coreCount}/${demoFinal.totalRules}`);
  } catch (e) {
    await page.evaluate(() => { ctx.m = '全部车型'; ctx.area = '全国'; switchActor('hq'); nav('home'); }).catch(() => {});
    fail('DEMO-FINAL', '培训6菜单收敛+旧路由兼容/店长今日驾驶舱/搜问上下文同步与车型快捷卡/任务规则上线预设', e.message);
  }

  // PRJ-A: Batch A 学习项目安全/数据不丢/学考补训真闭环/移动端防遮挡专项回归
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => {
      dirty = false; pfDraft = null; projExamState = null; closeModal();
      switchActor('hq');
      window.__prjABackup = structuredClone({
        projects: db.projects, enrollments: db.enrollments, remedials: db.remedials,
        mistakes: db.mistakes, readiness: db.readiness, attemptLog: db.attemptLog,
        diagQuestions: db.diagQuestions, tasks: db.tasks || [], notices: db.notices, topicsPool: db.topicsPool
      });
    });

    // A. H02 非 HQ 拦截结项与提交、角色切换清空草稿、结项任务按钮按 HQ 展示
    const h02 = await page.evaluate(() => {
      openProjectForm({ editId: 'PRJ-05' });
      const hadDraft = !!pfDraft;
      switchActor('tech'); // switchActor 内部 purgeRoleView 应清空 pfDraft
      const draftClearedOnSwitch = pfDraft === null && hadDraft;
      const beforeStatus = db.projects.find(p => p.id === 'PRJ-05').status;
      handle('closeProjModal', 'PRJ-05');
      const modalBlocked = !document.querySelector('form[data-f="closeProject"]');
      closeProject({ pid: 'PRJ-05', decision: '业务变更 · 终止归档', note: '越权结项尝试' });
      const closeBlocked = db.projects.find(p => p.id === 'PRJ-05').status === beforeStatus;
      pfDraft = { name: '越权建项测试', positions: ['零售顾问'], kps: ['KP-P01'], modules: [], regions: ['华东'], goalBase: 70, goalTarget: 90 };
      const prjCntBefore = db.projects.length;
      submitProjectForm();
      handle('submitProjectForm', '');
      const submitBlocked = db.projects.length === prjCntBefore;
      pfDraft = null;
      const nonHqJump = taskJumpBtn({ id: 'T-X', objectType: 'project', type: 'train_close', objectId: 'PRJ-05', status: 'open', assigneeRole: 'tech', title: '结项' });
      const jumpOk = !nonHqJump.includes('closeProjModal');
      switchActor('hq');
      closeModal();
      return { draftClearedOnSwitch, modalBlocked, closeBlocked, submitBlocked, jumpOk };
    });
    assert(h02.draftClearedOnSwitch && h02.modalBlocked && h02.closeBlocked && h02.submitBlocked && h02.jumpOk, `H02 权限硬守卫校验失败（${JSON.stringify(h02)}）`);

    // B. H01 编辑 PRJ-08 保留「全国」、空试卷不乱灌题、原 modules 业务描述不被重写
    const origPrj08Modules = await page.evaluate(() => [...(db.projects.find(p => p.id === 'PRJ-08').modules || [])]);
    await page.evaluate(() => { openProjectForm({ editId: 'PRJ-08' }); });
    const h01Draft = await page.evaluate(() => {
      const ex = pfDraft.modules.flatMap(m => m.nodes).find(n => n.k === 'exam');
      return { areaNationwide: pfDraft.areaNationwide, examPaperLen: (ex.paperQIds || []).length, modDirty: pfDraft.modDirty };
    });
    await page.fill('[name="pf_name"]', 'PRJ-08 全国编辑保留验证');
    await page.click('[data-a="submitProjectForm"]');
    await page.waitForTimeout(120);
    const h01After = await page.evaluate((origMods) => {
      const p = db.projects.find(x => x.id === 'PRJ-08');
      return { areas: p.areas, paperLen: (p.paperQIds || []).length, modulesSame: JSON.stringify(p.modules) === JSON.stringify(origMods), hasNC: !!p.nodeConfig, viewP: view.p };
    }, origPrj08Modules);
    assert(h01Draft.areaNationwide && h01Draft.examPaperLen === 0 && !h01Draft.modDirty &&
      JSON.stringify(h01After.areas) === JSON.stringify(['全国']) && h01After.paperLen === 0 && h01After.modulesSame && h01After.hasNC,
      `H01 编辑保留校验失败（draft=${JSON.stringify(h01Draft)}, after=${JSON.stringify(h01After)}）`);

    // C. H10 仅确认本卷待审题，不波及无关 KP 待审题，且写入审计字段
    await page.evaluate(() => {
      const pushP = (id, kp, kb) => {
        if (!db.diagQuestions.some(q => q.id === id)) {
          db.diagQuestions.push({ id, kp, kps: [kp], kb, v: doc(kb).v, q: '待审题 ' + id, opts: ['甲', '乙', '丙'], ans: 0, why: 'test', reviewStatus: 'pending', genSource: 'auto' });
        }
      };
      pushP('DQ-PRJA-PIN', 'KP-P01', 101);
      pushP('DQ-PRJA-UNREL', 'KP-B01', 128);
      openProjectForm({ kps: ['KP-P01'] });
      const exIdx = pfDraft.modules[0].nodes.findIndex(n => n.k === 'exam');
      pfDraft.modules[0].nodes[exIdx].paperQIds = [...new Set([...(pfDraft.modules[0].nodes[exIdx].paperQIds || []), 'DQ-PRJA-PIN'])];
      pfDraft.openTile = [0, exIdx];
      pfDraft.modules[0].nodes[exIdx].paperMode = 'select';
      render(true);
    });
    const btnTxtBefore = await page.locator('[data-a="confirmPaperPendingQs"]').first().innerText();
    await page.locator('[data-a="confirmPaperPendingQs"]').first().click();
    const h10 = await page.evaluate(() => {
      const inQ = db.diagQuestions.find(q => q.id === 'DQ-PRJA-PIN');
      const unQ = db.diagQuestions.find(q => q.id === 'DQ-PRJA-UNREL');
      const beforeUn = unQ.reviewStatus;
      switchActor('sales');
      handle('confirmPaperPendingQs', '0:2');
      const afterNonOwnerUn = unQ.reviewStatus;
      dirty = false; pfDraft = null;
      switchActor('hq');
      return { inStatus: inQ.reviewStatus, hasAudit: !!inQ.confirmedAt && !!inQ.confirmedBy, unStatus: beforeUn, nonOwnerUnChanged: afterNonOwnerUn === 'pending' };
    });
    assert(btnTxtBefore.includes('确认本卷待审题入库') && h10.inStatus === 'confirmed' && h10.hasAudit && h10.unStatus === 'pending' && h10.nonOwnerUnChanged,
      `H10 作用域收窄校验失败（btn=${btnTxtBefore}, res=${JSON.stringify(h10)}）`);

    // M13-pre. allowLeave 在 projectForm 有未保存脏态时受确认框保护（取消则留下，确认后放行）
    await page.evaluate(() => { openProjectForm(); });
    await page.fill('[name="pf_name"]', '测试离开确认保护');
    page.once('dialog', d => d.dismiss());
    const allowDismissed = await page.evaluate(() => allowLeave() === false && pfDraft?._dirty === true);
    page.once('dialog', d => d.accept());
    const allowAccepted = await page.evaluate(() => allowLeave() === true && pfDraft?._dirty === false);
    assert(allowDismissed && allowAccepted, 'M13 allowLeave 脏态确认保护失败');
    await page.evaluate(() => { dirty = false; pfDraft = null; });

    // D. M13 取消返回彻底作废草稿，点顶栏 back 不复活
    await page.evaluate(() => { openProjectForm(); });
    await page.fill('[name="pf_name"]', 'M13取消后不可复活草稿营');
    await page.locator('[data-a="cancelProjectForm"]').scrollIntoViewIfNeeded().catch(() => {});
    page.once('dialog', d => d.accept());
    await page.evaluate(() => handle('cancelProjectForm', ''));
    await page.waitForTimeout(80);
    await page.evaluate(() => back());
    const m13 = await page.evaluate(() => ({
      viewP: view.p, draftIsNull: pfDraft === null,
      notCreated: !db.projects.some(p => p.name === 'M13取消后不可复活草稿营')
    }));
    assert(m13.viewP !== 'projectForm' && m13.draftIsNull && m13.notCreated, `M13 取消复活校验失败（${JSON.stringify(m13)}）`);

    // E. H09 AI 入卷严格遵循 qRule.requireConfirm 人工门禁（先 pending，显式确认本卷待审题后 confirmed）
    const h09 = await page.evaluate(() => {
      dirty = false; pfDraft = null;
      openProjectForm({ kps: ['KP-P01'] });
      const ex = pfDraft.modules[0].nodes.find(n => n.k === 'exam');
      const nodeKey = '0:' + pfDraft.modules[0].nodes.indexOf(ex);
      ex.paperMode = 'generate';
      handle('pfPaperDoGen', nodeKey);
      const draftLen = ex.genDrafts.length;
      const beforeIds = new Set(ex.paperQIds || []);
      handle('pfPaperCommitGen', nodeKey);
      const newIds = (ex.paperQIds || []).filter(id => !beforeIds.has(id));
      const requireConfirm = questionGenRuleOf().requireConfirm !== false;
      const pendingBeforeConfirm = newIds.filter(id => db.diagQuestions.find(q => q.id === id && q.genSource === 'auto' && q.reviewStatus === 'pending')).length;
      if (requireConfirm) handle('confirmPaperPendingQs', nodeKey);
      const committedIds = newIds.filter(id => db.diagQuestions.find(q => q.id === id && q.genSource === 'auto' && q.reviewStatus === 'confirmed' && q.confirmedBy));
      dirty = false; pfDraft = null;
      return { draftLen, newCount: newIds.length, requireConfirm, pendingBeforeConfirm, committedConfirmedCount: committedIds.length };
    });
    assert(h09.draftLen >= 1 && h09.newCount >= h09.draftLen && (!h09.requireConfirm || h09.pendingBeforeConfirm >= h09.draftLen) && h09.committedConfirmedCount >= h09.draftLen, `H09 AI 入卷 requireConfirm 门禁与显式确认校验失败（${JSON.stringify(h09)}）`);

    // F. H04 / H06 / H07 / H08 混合项目完整「学→考→补训→结业」链路
    await page.evaluate(() => {
      const mkQ = (id, kp, kb, ans) => ({ id, kp, kps: [kp], kb, v: doc(kb).v, q: 'PRJA专测题 ' + id, opts: ['正确项', '错误项一', '错误项二'], ans, why: 'test', reviewStatus: 'confirmed', version: 1 });
      db.diagQuestions.push(mkQ('DQ-PRJA-Q1', 'KP-P01', 101, 0), mkQ('DQ-PRJA-Q2', 'KP-P01', 101, 0), mkQ('DQ-PRJA-QB', 'KP-B01', 128, 0));
      db.diagQuestions.push({ id: 'DQ-PRJA-QPEND', kp: 'KP-P01', kps: ['KP-P01'], kb: 101, v: doc(101).v, q: 'PRJA未确认题', opts: ['正确项', '错误项一', '错误项二'], ans: 0, why: 't', reviewStatus: 'pending' });
      window.__s01Before = { ready: db.readiness?.[0]?.scores?.['KP-S01'] ?? null };
      // 隔离陈晓在 KP-P01 上已有的非实操未完成补训与错题，避免干扰断言
      db.remedials.forEach(r => { if (r.person === 0 && r.kp === 'KP-P01' && r.src !== '实操回炉') r.done = true; });
      db.mistakes[0] = (db.mistakes[0] || []).filter(m => m.kp !== 'KP-P01');

      openProjectForm();
      pfDraft.name = 'BatchA混合学考闭环验证营';
      pfDraft.kps = ['KP-P01', 'KP-S01']; // KP-S01 故意不在试卷中出题，验证空 KP 不伪造分
      const sg = pfDraft.modules.flatMap(m => m.nodes).find(n => n.k === 'signup');
      sg.rel = '线下班次培训'; sg.signup = '报名制'; sg.classPub = true; sg.approver = '总部运营';
      sg.signMode = '线下点名录入'; sg.classesText = 'A班\nB班'; sg.quota = 10;
      const ex = pfDraft.modules.flatMap(m => m.nodes).find(n => n.k === 'exam');
      ex.rel = '有考试'; ex.paperQIds = ['DQ-PRJA-Q1', 'DQ-PRJA-Q2']; ex.passScore = 90; ex.retake = 3;
      submitProjectForm();
    });
    await page.waitForTimeout(120);

    const setupMixed = await page.evaluate(() => {
      const p = db.projects.find(x => x.name === 'BatchA混合学考闭环验证营');
      db.enrollments.unshift({ id: nextSeqId(db.enrollments, 'EN-'), projId: p.id, person: 0, name: '陈晓', pos: '零售顾问', city: '上海', status: '已通过', cls: 'A班', signed: false, score: null, grad: false, at: today(), actions: [] });
      const e = db.enrollments.find(x => x.projId === p.id && x.person === 0);
      window.__prjAIds = { pid: p.id, eid: e.id };
      switchActor('sales');
      nav('learn');
      return {
        hasOffline: p.hasOffline, signMode: p.signMode, ncPass: p.nodeConfig?.passScore, ncRetake: p.nodeConfig?.retake,
        examBtnOnLearn: !!document.querySelector(`[data-a="openProjExam"][data-v="${p.id}|${e.id}"]`),
        selfSignAllowed: enrollmentAllowed(e, p, 'sign'),
        selfSignBtnOnLearn: !!document.querySelector(`[data-a="signInProj"][data-v="${e.id}"]`)
      };
    });
    assert(setupMixed.hasOffline && setupMixed.signMode === '线下点名录入' && setupMixed.ncPass === 90 && setupMixed.ncRetake === 3 &&
      setupMixed.examBtnOnLearn && !setupMixed.selfSignAllowed && !setupMixed.selfSignBtnOnLearn,
      `H04 混合项目考试入口/线下点名禁本人签到失败（${JSON.stringify(setupMixed)}）`);

    // 管理端点名签到可用
    const adminSignOk = await page.evaluate(async ({ pid, eid }) => {
      dirty = false; switchActor('hq');
      const p = db.projects.find(x => x.id === pid), e = db.enrollments.find(x => x.id === eid);
      const canAdmin = enrollmentAllowed(e, p, 'adminSign');
      await enrollmentChange(eid, 'adminSign');
      switchActor('sales'); nav('learn');
      return { canAdmin, signed: e.signed, stillHasExamBtnAfterSign: !!document.querySelector(`[data-a="openProjExam"][data-v="${pid}|${eid}"]`) };
    }, await page.evaluate(() => window.__prjAIds));
    assert(adminSignOk.canAdmin && adminSignOk.signed && adminSignOk.stillHasExamBtnAfterSign, `管理端点名签到后学员在线考入口异常（${JSON.stringify(adminSignOk)}）`);

    // H08 岗位不适配过滤 / 配置卷全部 pending 时不静默换卷
    const drawCheck = await page.evaluate(({ pid, eid }) => {
      const p = db.projects.find(x => x.id === pid);
      p.paperQIds = ['DQ-PRJA-Q1', 'DQ-PRJA-QB']; // QB 属于备件专员 KP，不适配零售顾问
      openProjectExamModal(pid, eid);
      const drawn = (projExamState?.qs || []).map(q => q.id);
      closeModal(); projExamState = null;
      p.paperQIds = ['DQ-PRJA-QPEND']; // 全部未确认 -> 必须明确提示且不开考不 fallback
      openProjectExamModal(pid, eid);
      const pendingOnlyBlocked = !projExamState && !document.querySelector('form[data-f="submitProjExam"]');
      const toastTxt = document.getElementById('toast')?.textContent || '';
      p.paperQIds = ['DQ-PRJA-Q1', 'DQ-PRJA-Q2'];
      return { drawn, pendingOnlyBlocked, toastHasTip: toastTxt.includes('尚未确认或已失效') };
    }, await page.evaluate(() => window.__prjAIds));
    assert(JSON.stringify(drawCheck.drawn) === JSON.stringify(['DQ-PRJA-Q1']) && drawCheck.pendingOnlyBlocked && drawCheck.toastHasTip,
      `H08/H09 抽题岗位与 pending 拦截失败（${JSON.stringify(drawCheck)}）`);

    // 第 1 次考试：答错 Q1（答对 Q2），分数 50 不及格 -> 错题入册 + 自动生成补训与任务，空 KP-S01 不伪造
    await page.evaluate(({ pid, eid }) => {
      openProjectExamModal(pid, eid);
      const f = { 'pe_DQ-PRJA-Q1': '1', 'pe_DQ-PRJA-Q2': '0' };
      window.__prjAFailP = submitProjectExam(f);
    }, await page.evaluate(() => window.__prjAIds));
    await page.waitForTimeout(200);
    const afterFail = await page.evaluate(({ pid, eid }) => {
      const p = db.projects.find(x => x.id === pid), e = db.enrollments.find(x => x.id === eid);
      const mis = (db.mistakes[0] || []).filter(m => !m.fixed);
      const rem = db.remedials.find(r => r.person === 0 && r.kp === 'KP-P01' && r.src !== '实操回炉' && !r.done);
      const t = rem && (db.tasks || []).find(t => t.objectType === 'remedial' && String(t.objectId) === String(rem.id) && isTaskOpen(t));
      window.__prjARemId = rem?.id || '';
      return {
        grad: e.grad, score: e.score,
        q1MisKp: mis.find(m => m.qid === 'DQ-PRJA-Q1')?.kp || '',
        noCrossMis: !mis.some(m => (m.qid === 'DQ-PRJA-Q1' || m.qid === 'DQ-PRJA-Q2') && m.kp !== 'KP-P01'),
        remCreated: !!rem, taskOpen: !!t,
        noFakeS01Attempt: !db.attemptLog.some(a => String(a.id).startsWith('pe-' + pid + '-') && a.kp === 'KP-S01'),
        noFakeS01Ready: (db.readiness?.[0]?.scores?.['KP-S01'] ?? null) === window.__s01Before?.ready
      };
    }, await page.evaluate(() => window.__prjAIds));
    assert(!afterFail.grad && afterFail.score === 50 && afterFail.q1MisKp === 'KP-P01' && afterFail.noCrossMis &&
      afterFail.remCreated && afterFail.taskOpen && afterFail.noFakeS01Attempt && afterFail.noFakeS01Ready,
      `H07/H08 不及格错题补训与空 KP 跳过失败（${JSON.stringify(afterFail)}）`);

    // 在途报名取消交卷拦截 + 开考后来源题变更拦截
    const inflight = await page.evaluate(async ({ pid, eid }) => {
      const p = db.projects.find(x => x.id === pid), e = db.enrollments.find(x => x.id === eid);
      openProjectExamModal(pid, eid);
      const opened1 = !!projExamState;
      e.status = '已取消';
      await submitProjectExam({ 'pe_DQ-PRJA-Q1': '0', 'pe_DQ-PRJA-Q2': '0' });
      const cancelBlocked = opened1 && !e.grad && e.score === 50 && projExamState === null;
      e.status = '已通过';
      openProjectExamModal(pid, eid);
      const liveQ = db.diagQuestions.find(q => q.id === 'DQ-PRJA-Q1'), origTxt = liveQ.q;
      liveQ.q = origTxt + '（换版修改）';
      await submitProjectExam({ 'pe_DQ-PRJA-Q1': '0', 'pe_DQ-PRJA-Q2': '0' });
      const versionBlocked = !e.grad && e.score === 50 && projExamState === null;
      liveQ.q = origTxt;
      openProjectExamModal(pid, eid);
      p.status = '已结项';
      refreshSharedView();
      const sharedViewClosed = projExamState === null && !document.querySelector('form[data-f="submitProjExam"]');
      p.status = '进行中';
      return { cancelBlocked, versionBlocked, sharedViewClosed };
    }, await page.evaluate(() => window.__prjAIds));
    assert(inflight.cancelBlocked && inflight.versionBlocked && inflight.sharedViewClosed, `H08 在途取消/换版交卷拦截失败（${JSON.stringify(inflight)}）`);

    // 第 2 次考试满分通过 -> 同步核销错题、补训与任务中心任务并结业；成绩在档案展示；revokeGrad 独立可用
    await page.evaluate(async ({ pid, eid }) => {
      openProjectExamModal(pid, eid);
      await submitProjectExam({ 'pe_DQ-PRJA-Q1': '0', 'pe_DQ-PRJA-Q2': '0' });
    }, await page.evaluate(() => window.__prjAIds));
    await page.waitForTimeout(200);
    const afterPass = await page.evaluate(async ({ pid, eid, remId }) => {
      const p = db.projects.find(x => x.id === pid), e = db.enrollments.find(x => x.id === eid);
      const rem = db.remedials.find(x => x.id === remId);
      const t = (db.tasks || []).find(x => x.id === 'TSK-REM-' + remId);
      const m = (db.mistakes[0] || []).find(x => x.qid === 'DQ-PRJA-Q1' && x.kp === 'KP-P01');
      // 普通 grade 在 grad=true 时仍不可覆盖（R02 契约）
      await enrollmentChange(eid, 'grade', '12');
      const gradBeforeRevoke = e.grad === true;
      const normalGradeStillBlocked = e.score === 100 && e.grad === true;
      // 个人档案展示分数且过滤已取消
      db.enrollments.push({ id: nextSeqId(db.enrollments, 'EN-'), projId: 'PRJ-CANCEL-XYZ', person: 0, name: '陈晓', status: '已取消', score: 11, grad: false, at: today(), cls: '' });
      db.projects.push({ id: 'PRJ-CANCEL-XYZ', name: '已取消不应展示的项目XYZ', status: '已结项', modules: [], kps: [], positions: ['零售顾问'], log: [], goal: { name: 'x', base: 1, target: 2, current: 1 } });
      openPersonModal(0);
      const personTxt = document.querySelector('.modal')?.innerText || '';
      closeModal();
      // revokeGrad 仅 HQ 可用
      switchActor('sales');
      handle('revokeGrad', eid);
      const nonHqRevokeBlocked = e.grad === true;
      dirty = false; switchActor('hq');
      const gradHtmlHasRevoke = enrollmentButtons(e, p).includes('revokeGrad');
      handle('revokeGrad', eid);
      const hqRevokeOk = e.grad === false && e.score === null && e.actions.some(a => a.action === 'revokeGrad');
      switchActor('tech');
      openPersonModal(0);
      const techModalHasRemBtn = !!document.querySelector('.modal [data-a="newRemForPerson"], .modal [data-a="coachForPerson"]');
      closeModal();
      nav('projects', { sub: 'approve' });
      const techProjectsTxt = document.querySelector('main')?.innerText || '';
      const techMasked = techProjectsTxt.includes('项目公开进度概览') && !techProjectsTxt.includes('陈晓');
      switchActor('sales');
      openPersonModal(3); // L4 看他人被拦截
      const l4OtherBlocked = !document.querySelector('.modal');
      dirty = false; switchActor('hq');
      return {
        gradAndRemSync: rem?.done === true && t?.status === 'done' && m?.fixed === true && rem?.evidence ? true : false,
        gradBeforeRevoke,
        actualGradAfterExam: !!db.attemptLog.some(a => String(a.id).startsWith('pe-' + pid + '-') && a.kp === 'KP-P01' && a.passed),
        normalGradeStillBlocked,
        personShowsScore: personTxt.includes('100分') && personTxt.includes('BatchA混合学考闭环验证营') && !personTxt.includes('已取消不应展示的项目XYZ'),
        nonHqRevokeBlocked, gradHtmlHasRevoke, hqRevokeOk, techNoRemBtn: !techModalHasRemBtn, techMasked, l4OtherBlocked
      };
    }, { ...(await page.evaluate(() => window.__prjAIds)), remId: await page.evaluate(() => window.__prjARemId) });
    assert(afterPass.gradAndRemSync && afterPass.gradBeforeRevoke && afterPass.actualGradAfterExam && afterPass.normalGradeStillBlocked &&
      afterPass.personShowsScore && afterPass.nonHqRevokeBlocked && afterPass.gradHtmlHasRevoke && afterPass.hqRevokeOk &&
      afterPass.techNoRemBtn && afterPass.techMasked && afterPass.l4OtherBlocked,
      `H07/H06/M11 通过核销/档案回流/撤销结业失败（${JSON.stringify(afterPass)}）`);

    // H06 线下手工录分写入 attemptLog(source: proj_grade) 与 readiness；补考次数 retake 超限拦截
    const gradeFlow = await page.evaluate(async () => {
      const p = db.projects.find(x => x.name === 'BatchA混合学考闭环验证营');
      const offP = { ...structuredClone(p), id: nextSeqId(db.projects, 'PRJ-'), name: 'PRJA线下录分测试营', hasOffline: true, kps: ['KP-P01'], classes: ['1班'], classPub: true, paperQIds: [], goal: { name: '通过率', unit: '%', base: 60, target: 90, current: 60, dir: '高' }, log: [], modules: ['线下'] };
      db.projects.push(offP);
      const enId = nextSeqId(db.enrollments, 'EN-');
      const e = { id: enId, projId: offP.id, person: 3, name: '顾宁', pos: '零售顾问', city: '北京', status: '已通过', cls: '1班', signed: true, score: null, grad: false, at: today(), actions: [] };
      db.enrollments.push(e);
      await enrollmentChange(enId, 'grade', '91');
      const gradeSynced = e.grad === true && e.score === 91 && db.attemptLog.some(a => a.source === 'proj_grade' && a.projId === offP.id && a.person === 3) && (db.readiness?.[3]?.scores?.['KP-P01'] || 0) >= 91;
      // retake 限制：构造 nodeConfig.retake=0 的纯线上项目，第一次不及格后第二次开考被拦截
      const exQ = 'DQ-PRJA-Q1';
      const rtP = { ...structuredClone(offP), id: nextSeqId(db.projects, 'PRJ-'), name: 'PRJA限补考测试营', hasOffline: false, classPub: false, classes: [], kps: ['KP-P01'], paperQIds: [exQ], nodeConfig: { examEnabled: true, passScore: 80, retake: 0 }, log: [] };
      db.projects.push(rtP);
      const rtEnId = nextSeqId(db.enrollments, 'EN-');
      const rtE = { id: rtEnId, projId: rtP.id, person: 7, name: '陆远', pos: '试驾专员', city: '上海', status: '已通过', cls: '', signed: false, score: null, grad: false, at: today(), actions: [] };
      db.enrollments.push(rtE);
      switchActor('testdrive'); // person 7
      openProjectExamModal(rtP.id, rtEnId);
      const firstOpened = !!projExamState;
      await submitProjectExam({ ['pe_' + exQ]: '1' }); // Q1 ans=0，选 1 答错
      const firstFailed = !rtE.grad && rtE.actions.some(a => a.action === 'online_exam');
      const stateBeforeRetake = projExamState;
      projExamState = stateBeforeRetake;
      openProjectExamModal(rtP.id, rtEnId);
      const secondBlocked = !projExamState && !document.querySelector('form[data-f="submitProjExam"]');
      // nodeConfig.passScore=90 优先于全局 80：答 4/5 得 80 分不应结业
      switchActor('hq');
      const extraQ = [3, 4, 5].map(n => ({ id: 'DQ-PRJA-Q' + n, kp: 'KP-P01', kps: ['KP-P01'], kb: 101, v: doc(101).v, q: 'PRJA专测题Q' + n, opts: ['正确项', '错误项一', '错误项二'], ans: 0, why: 't', reviewStatus: 'confirmed', version: 1 }));
      db.diagQuestions.push(...extraQ);
      const p90 = { ...structuredClone(rtP), id: nextSeqId(db.projects, 'PRJ-'), name: 'PRJA项目及格线优先测试', kps: ['KP-P01'], paperQIds: ['DQ-PRJA-Q1', 'DQ-PRJA-Q2', 'DQ-PRJA-Q3', 'DQ-PRJA-Q4', 'DQ-PRJA-Q5'], nodeConfig: { examEnabled: true, passScore: 90, retake: 5 }, log: [] };
      db.projects.push(p90);
      const en90Id = nextSeqId(db.enrollments, 'EN-');
      const e90 = { id: en90Id, projId: p90.id, person: 7, name: '陆远', pos: '试驾专员', city: '上海', status: '已通过', cls: '', signed: false, score: null, grad: false, at: today(), actions: [] };
      db.enrollments.push(e90);
      switchActor('testdrive');
      openProjectExamModal(p90.id, en90Id);
      await submitProjectExam({ 'pe_DQ-PRJA-Q1': '1', 'pe_DQ-PRJA-Q2': '0', 'pe_DQ-PRJA-Q3': '0', 'pe_DQ-PRJA-Q4': '0', 'pe_DQ-PRJA-Q5': '0' });
      const pass90Gated = e90.score === 80 && e90.grad === false;
      dirty = false; switchActor('hq');
      return { gradeSynced, firstOpened, firstFailed, secondBlocked, pass90Gated };
    });
    assert(gradeFlow.gradeSynced && gradeFlow.firstOpened && gradeFlow.firstFailed && gradeFlow.secondBlocked && gradeFlow.pass90Gated,
      `H06 线下成绩回流与补考限制失败（${JSON.stringify(gradeFlow)}）`);

    // H12 任务中心实操回炉直达实操课 + 催办计数 nudges 与同日防重；M10 低优指标结项默认达标与复盘必填、分母去噪
    await page.evaluate(() => {
      const c2 = classOf(2); c2.retired = false; c2.published = true; c2.v = doc(c2.k).v;
      dirty = false; switchActor('hq');
      addRem({ person: '1', kp: 'KP-D01', src: '实操回炉', reason: 'PRJA实操回炉直达验证', due: addDays(today(), 3) });
    });
    const h12setup = await page.evaluate(() => {
      const r = db.remedials.find(x => x.reason === 'PRJA实操回炉直达验证');
      syncRemedialTask(r);
      const t = db.tasks.find(x => x.id === 'TSK-REM-' + r.id);
      window.__prjAPracRemId = r?.id || '';
      handle('remindRem', r.id);
      const n1 = t?.nudges || 0;
      handle('remindRem', r.id); // 同日第二次应防重
      const n2 = t?.nudges || 0;
      switchActor('delivery'); nav('tasks', { taskTab: 'mine' });
      // 任务卡可能在第 1 页（unshift 的 TSK-REM 在数组头部）
      const cardBtn = document.querySelector(`[data-task-id="TSK-REM-${r.id}"] .task-card-acts [data-a="course"]`);
      if (cardBtn) cardBtn.click();
      return { taskAct: t?.trainAct, n1, n2, jumpActFound: !!cardBtn, viewP: view.p, viewId: +view.id };
    });
    assert(h12setup.taskAct === 'course' && h12setup.n1 === 1 && h12setup.n2 === 1 && h12setup.jumpActFound && h12setup.viewP === 'course' && h12setup.viewId === 2,
      `H12 实操回炉直达实操课与催办防重失败（${JSON.stringify(h12setup)}）`);

    const m10 = await page.evaluate(() => {
      switchActor('hq'); dirty = false;
      const lowP = { id: 'PRJ-M10-LOW', name: '低优指标结项测试', status: '进行中', due: addDays(today(), 5), modules: ['专项'], kps: ['KP-T01'], positions: ['零售顾问'], log: [], conclusion: '', goal: { name: '禁说词出现率', unit: '%', base: 12, target: 4, current: 3, dir: '低' } };
      db.projects.push(lowP);
      handle('closeProjModal', lowP.id);
      const defaultDecision = document.querySelector('.modal select[name="decision"]')?.value || '';
      closeProject({ pid: lowP.id, decision: defaultDecision, note: '   ' });
      const emptyNoteBlocked = lowP.status === '进行中';
      closeModal();
      closeProject({ pid: lowP.id, decision: defaultDecision, note: '已达成低优指标目标' });
      const validNoteClosed = lowP.status === '已结项';
      const gP = { id: 'PRJ-M10-GOAL', name: '分母去噪测试', status: '进行中', due: addDays(today(), 5), modules: [], kps: ['KP-P01'], positions: ['零售顾问'], log: [], goal: { name: '通过率', unit: '%', base: 70, target: 90, current: 70, dir: '高' } };
      db.projects.push(gP);
      db.enrollments.push(
        { id: nextSeqId(db.enrollments, 'EN-'), projId: gP.id, person: 0, status: '已通过', grad: true, at: today() },
        { id: nextSeqId(db.enrollments, 'EN-'), projId: gP.id, person: 3, status: '待审批', grad: false, at: today() },
        { id: nextSeqId(db.enrollments, 'EN-'), projId: gP.id, person: 8, status: '候补', grad: false, at: today() }
      );
      syncProjectGoal(gP);
      return { defaultDecision, emptyNoteBlocked, validNoteClosed, goalCurrent: gP.goal.current, goalTarget: gP.goal.target };
    });
    assert(m10.defaultDecision === '达标复制推广至全国' && m10.emptyNoteBlocked && m10.validNoteClosed && m10.goalCurrent === m10.goalTarget,
      `M10 低优结项与分母去噪失败（${JSON.stringify(m10)}）`);

    // G. M15 / L01 移动端 390×844 实测：吸底保存键任意滚动位置可点中且不触底栏，左上角不露字不劫持点击
    await page.evaluate(() => { dirty = false; pfDraft = null; switchActor('hq'); openProjectForm({ editId: 'PRJ-06' }); });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(100);
    const m15Checks = [];
    for (const y of [0, 600, 1500]) {
      await page.evaluate(yy => window.scrollTo(0, yy), y);
      await page.waitForTimeout(60);
      const hitOk = await page.evaluate(() => {
        const btn = document.querySelector('[data-a="submitProjectForm"]');
        if (!btn) return false;
        const r = btn.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return !!(hit && (hit === btn || btn.contains(hit)) && !hit.closest('.footnav'));
      });
      m15Checks.push(hitOk);
    }
    const origPrj06Name = await page.evaluate(() => db.projects.find(p => p.id === 'PRJ-06').name);
    await page.fill('[name="pf_name"]', origPrj06Name + '-移动端实测');
    await page.locator('[data-a="submitProjectForm"]').click({ timeout: 5000 });
    await page.waitForTimeout(120);
    const mobileSaved = await page.evaluate(orig => ({ ok: db.projects.find(p => p.id === 'PRJ-06').name === orig + '-移动端实测', viewP: view.p }), origPrj06Name);
    assert(m15Checks.every(Boolean) && mobileSaved.ok, `M15 移动端保存按钮被遮挡或点不中（hits=${JSON.stringify(m15Checks)}, saved=${JSON.stringify(mobileSaved)}）`);

    await page.evaluate(() => { dirty = false; nav('projects', { sub: 'list' }); more = false; document.body.classList.remove('showmenu'); window.scrollTo(0, 0); });
    await page.waitForTimeout(80);
    const l01Before = await page.evaluate(() => {
      const aside = document.querySelector('aside');
      const hit = document.elementFromPoint(5, 75);
      return { viewP: view.p, asideHidden: getComputedStyle(aside).visibility === 'hidden' && getComputedStyle(aside).pointerEvents === 'none', noAsideAtCorner: !(hit && hit.closest('aside')), hitTag: hit?.tagName };
    });
    await page.mouse.click(5, 75);
    await page.waitForTimeout(60);
    const afterCornerClickP = await page.evaluate(() => view.p);
    await page.click('header [data-a="menu"]');
    await page.waitForTimeout(80);
    const drawerVisible = await page.evaluate(() => {
      const cs = getComputedStyle(document.querySelector('aside'));
      return cs.visibility === 'visible' && cs.pointerEvents !== 'none' && document.body.classList.contains('showmenu');
    });
    assert(l01Before.asideHidden && l01Before.noAsideAtCorner && afterCornerClickP === l01Before.viewP && drawerVisible,
      `L01 隐藏侧栏露字/劫持点击或抽屉展开恢复失败（before=${JSON.stringify(l01Before)}, after=${afterCornerClickP}, drawer=${drawerVisible}）`);

    // 清理还原快照与视图状态
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => {
      const b = window.__prjABackup;
      if (b) {
        db.projects = b.projects; db.enrollments = b.enrollments; db.remedials = b.remedials;
        db.mistakes = b.mistakes; db.readiness = b.readiness; db.attemptLog = b.attemptLog;
        db.diagQuestions = b.diagQuestions; db.tasks = b.tasks; db.notices = b.notices; db.topicsPool = b.topicsPool;
      }
      delete window.__prjABackup;
      dirty = false; pfDraft = null; projExamState = null; more = false; closeModal();
      document.body.classList.remove('showmenu');
      switchActor('hq'); nav('home'); save();
    });
    pass('PRJ-A', 'Batch A 学习项目安全守卫/编辑不丢字段/在线考与补训真闭环/实操回炉跳转/移动端防遮挡专项回归');
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => {
      const b = window.__prjABackup;
      if (b) {
        db.projects = b.projects; db.enrollments = b.enrollments; db.remedials = b.remedials;
        db.mistakes = b.mistakes; db.readiness = b.readiness; db.attemptLog = b.attemptLog;
        db.diagQuestions = b.diagQuestions; db.tasks = b.tasks; db.notices = b.notices; db.topicsPool = b.topicsPool;
        delete window.__prjABackup;
      }
      dirty = false; pfDraft = null; projExamState = null; closeModal();
      switchActor('hq'); nav('home');
    }).catch(() => {});
    fail('PRJ-A', 'Batch A 学习项目安全守卫/编辑不丢字段/在线考与补训真闭环/实操回炉跳转/移动端防遮挡专项回归', e.message);
  }

  // PRJ-B: Batch B 可搜索多选选择器 + 剩余 16 项学习项目全链路回归
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => {
      dirty = false; pfDraft = null; projExamState = null; closeModal(); switchActor('hq');
      window.__prjBBackup = structuredClone({
        projects: db.projects, enrollments: db.enrollments, remedials: db.remedials, mistakes: db.mistakes,
        readiness: db.readiness, attemptLog: db.attemptLog, diagQuestions: db.diagQuestions, tasks: db.tasks || [],
        notices: db.notices, topicsPool: db.topicsPool, docs: db.docs, drills: db.drills, projectTemplates: db.projectTemplates,
        classes: db.classes
      });
    });

    // 1. 模板 Combobox + 关联知识点分类多选 + 连续多选不关闭 + 完整标题
    await page.evaluate(() => { switchActor('hq'); openProjectForm(); });
    await page.waitForSelector('.pf-tpl-trigger');
    await page.locator('.pf-tpl-trigger').click();
    await page.waitForSelector('.pf-tpl-pop');
    await page.fill('[data-pf-tpl-q]', '新人');
    await page.waitForTimeout(80);
    const tplSearchCnt = await page.locator('.pf-tpl-opt:visible').count();
    assert(tplSearchCnt >= 1, `模板下拉搜索应过滤出新人模板（count=${tplSearchCnt}）`);
    await page.locator('.pf-tpl-opt:visible').first().click();
    await page.waitForTimeout(100);
    const tplApplied = await page.evaluate(() => ({ id: pfDraft.templateId, type: pfDraft.type, kps: pfDraft.kps.length }));
    assert(tplApplied.id === 'ptpl-newbie' && tplApplied.type === '新人训', `模板下拉选择应套用模板（${JSON.stringify(tplApplied)}）`);

    // N2: 模板下拉搜索点「清空」后：搜索框值清空、已套用模板不变、下拉保持打开且输入框保持焦点
    await page.locator('.pf-tpl-trigger').click();
    await page.waitForSelector('.pf-tpl-pop');
    await page.fill('[data-pf-tpl-q]', '新人');
    await page.waitForTimeout(60);
    await page.locator('[data-a="pfTplSearchClear"]').click();
    await page.waitForTimeout(80);
    const tplCleared = await page.evaluate(() => {
      const inp = document.querySelector('[data-pf-tpl-q]');
      return {
        value: inp ? inp.value : null,
        hasPop: !!document.querySelector('.pf-tpl-pop'),
        pfTplOpen: view.pfTplOpen === true,
        templateId: pfDraft.templateId,
        focused: !!inp && document.activeElement === inp,
        activeTag: document.activeElement ? document.activeElement.tagName : ''
      };
    });
    assert(tplCleared.value === '' && tplCleared.hasPop && tplCleared.pfTplOpen && tplCleared.templateId === 'ptpl-newbie' && tplCleared.focused,
      `N2 模板搜索清空后应保持下拉打开、模板保留且输入框保持焦点（${JSON.stringify(tplCleared)}）`);
    await page.evaluate(() => { handle('pfTplToggle', ''); });
    await page.waitForTimeout(60);

    await page.locator('.cas-wrap[data-cas-id="pfKp"] .cas-trigger').scrollIntoViewIfNeeded();
    await page.locator('.cas-wrap[data-cas-id="pfKp"] .cas-trigger').click();
    await page.waitForTimeout(80);
    const kpFull = await page.evaluate(() => {
      const pop = document.getElementById('cas_pfKp');
      const item = pop?.querySelector('.cas-item-txt');
      const c = pop?.querySelector('.cas-cols');
      return { popOpen: !!pop && !pop.hidden, fullText: item?.textContent || '', noEllipsis: item ? getComputedStyle(item).textOverflow === 'clip' : false, maxH: c ? getComputedStyle(c).maxHeight : '' };
    });
    assert(kpFull.popOpen && kpFull.fullText.length > 16 && kpFull.noEllipsis && kpFull.maxH !== 'none', `关联知识点多选弹层应完整显示标题且限高滚动（${JSON.stringify(kpFull)}）`);
    await page.fill('[data-cas-q="pfKp"]', 'S01');
    await page.waitForTimeout(60);
    const filteredKp = await page.locator('#cas_pfKp .cas-item:visible').count();
    const kpGeom = await page.evaluate(() => {
      const pop = document.getElementById('cas_pfKp');
      const items = [...pop.querySelectorAll('.cas-item')];
      const visible = items.filter(x => getComputedStyle(x).display !== 'none' && x.offsetHeight > 0);
      const hidden = items.filter(x => getComputedStyle(x).display === 'none' && x.offsetHeight === 0);
      const done = pop.querySelector('[data-cas-done]')?.getBoundingClientRect();
      return { visibleCount: visible.length, hiddenCount: hidden.length, doneBottom: done?.bottom || 9999, vh: window.innerHeight, displayNone: hidden.every(x => getComputedStyle(x).display === 'none') };
    });
    assert(filteredKp === 1 && kpGeom.visibleCount === 1 && kpGeom.hiddenCount >= 1 && kpGeom.displayNone, `知识点多选弹层搜索应仅视觉显示命中项（${JSON.stringify(kpGeom)}）`);
    assert(kpGeom.doneBottom <= kpGeom.vh, `知识点多选弹层底部「完成」必须落在视口内（${JSON.stringify(kpGeom)}）`);
    await page.locator('#cas_pfKp .cas-item:visible input').first().check();
    await page.waitForTimeout(100);
    const afterOneKp = await page.evaluate(() => ({
      stillOpen: !document.getElementById('cas_pfKp').hidden,
      queryKept: document.querySelector('[data-cas-q="pfKp"]')?.value || '',
      kps: [...pfDraft.kps]
    }));
    assert(afterOneKp.stillOpen && afterOneKp.queryKept === 'S01' && afterOneKp.kps.length >= 2, `多选弹层勾选后应保持打开并保留搜索词（${JSON.stringify(afterOneKp)}）`);
    await page.fill('[data-cas-q="pfKp"]', 'KP-');
    await page.waitForTimeout(60);
    await page.locator('#cas_pfKp .cas-item:visible input').nth(1).check();
    await page.waitForTimeout(80);
    const twoKps = await page.evaluate(() => pfDraft.kps.length);
    assert(twoKps >= 3, '连续勾选多项应累计生效且不关闭弹层');
    await page.evaluate(() => document.querySelector('[data-cas-done="pfKp"]').click());
    assert(await page.evaluate(() => document.getElementById('cas_pfKp').hidden), '点击完成应关闭多选弹层');

    // 指定门店搜索多选
    await page.locator('.cas-wrap[data-cas-id="pfStore"] .cas-trigger').scrollIntoViewIfNeeded();
    await page.locator('.cas-wrap[data-cas-id="pfStore"] .cas-trigger').click();
    await page.waitForTimeout(80);
    await page.fill('[data-cas-q="pfStore"]', '上海');
    await page.waitForTimeout(60);
    assert(await page.locator('#cas_pfStore .cas-item:visible').count() >= 1, '指定门店弹层应支持按城市搜索');
    await page.locator('#cas_pfStore .cas-item:visible input').first().check();
    await page.waitForTimeout(80);
    assert(await page.evaluate(() => !document.getElementById('cas_pfStore').hidden && pfDraft.stores.length >= 1), '指定门店多选勾选后应保持打开并写入 stores');
    await page.evaluate(() => document.querySelector('[data-cas-done="pfStore"]').click());

    // M05: 脏态套用模板确认保护 + 模板完整度对称存取 + builtIn 删除拦截
    const m05 = await page.evaluate(() => {
      const p = db.projects.find(x => x.id === 'PRJ-01');
      pfDraft.name = 'M05保留项目名'; pfDraft.topicId = 'TP-02';
      const before = { id: pfDraft.templateId, name: pfDraft.name, kps: [...pfDraft.kps], topicId: pfDraft.topicId };
      pfDraft._dirty = true;
      let asked = '';
      const origConfirm = window.confirm;
      window.confirm = msg => { asked = msg; return false; };
      applyProjectTemplate('ptpl-newcar');
      const blocked = { asked, templateId: pfDraft.templateId, name: pfDraft.name };
      window.confirm = () => true;
      applyProjectTemplate('ptpl-newcar');
      window.confirm = origConfirm;
      const after = { templateId: pfDraft.templateId, name: pfDraft.name, topicId: pfDraft.topicId, kps: [...pfDraft.kps], stores: [...(pfDraft.stores || [])], grayDays: pfDraft.grayDays, maxSignupAttempts: pfDraft.maxSignupAttempts, newbieStages: pfDraft.newbieStages?.length || 0 };
      pfDraft.newbieStages[0].task = 'M05模板对称任务';
      pfDraft.maxSignupAttempts = 4; pfDraft.grayDays = 21; pfDraft.stores = ['上海静安体验店'];
      saveProjectTemplate({ name: 'M05对称存取验证模板', desc: '验证字段完整性' });
      const saved = projectTemplatesAll().find(t => t.name === 'M05对称存取验证模板');
      const symmetry = { std: saved?.newbieStages?.[0]?.task, attempts: saved?.maxSignupAttempts, grayDays: saved?.grayDays, stores: saved?.stores || [] };
      if (saved) saved.builtIn = true;
      const prevLen = projectTemplatesAll().length;
      handle('delProjTpl', saved?.id || '');
      const builtInKept = projectTemplatesAll().length === prevLen && projectTemplatesAll().some(t => t.name === 'M05对称存取验证模板');
      if (saved) { db.projectTemplates = db.projectTemplates.filter(t => t.id !== saved.id); }
      return { blocked, after, symmetry, builtInKept, topicKept: after.topicId === before.topicId && after.name === before.name };
    });
    assert(m05.blocked.asked.includes('覆盖') && m05.blocked.templateId !== 'ptpl-newcar' && m05.after.templateId === 'ptpl-newcar' && m05.after.name === 'M05保留项目名' && m05.topicKept && m05.symmetry.std === 'M05模板对称任务' && m05.symmetry.attempts === 4 && m05.symmetry.grayDays === 21 && m05.symmetry.stores.includes('上海静安体验店') && m05.builtInKept, `M05 模板脏态确认/完整度对称/builtIn 防线校验失败（${JSON.stringify(m05)}）`);
    // F2/N3: 编辑 PRJ-08 套用模板真实更新类型/知识点/模块并关闭下拉，且保留编辑上下文与项目名
    const editTpl = await page.evaluate(() => {
      dirty = false; pfDraft = null; closeModal();
      openProjectForm({ editId: 'PRJ-08' });
      const before = { editId: pfDraft.editId, name: pfDraft.name, type: pfDraft.type, kps: [...pfDraft.kps], templateId: pfDraft.templateId };
      view.pfTplOpen = true; render(true);
      const origConfirm = window.confirm; window.confirm = () => true;
      applyProjectTemplate('ptpl-newbie');
      window.confirm = origConfirm;
      const after = { editId: pfDraft.editId, name: pfDraft.name, type: pfDraft.type, kps: [...pfDraft.kps], templateId: pfDraft.templateId, modules: pfDraft.modules.length, popOpen: !!view.pfTplOpen, hasNewbieModule: JSON.stringify(pfDraft.modules).includes('报名') || JSON.stringify(pfDraft.modules).includes('班次') };
      dirty = false; pfDraft = null;
      return { before, after };
    });
    assert(editTpl.after.editId === 'PRJ-08' && editTpl.after.name === editTpl.before.name && editTpl.after.type === '新人训' && editTpl.after.templateId === 'ptpl-newbie' && JSON.stringify(editTpl.after.kps) !== JSON.stringify(editTpl.before.kps) && editTpl.after.modules >= 1 && !editTpl.after.popOpen, `F2 编辑态套用模板应真实切换配置并关闭下拉（${JSON.stringify(editTpl)}）`);

    // F4: 修改灵活天数后触发整页重渲染，周期不得回退到旧 end
    const f4 = await page.evaluate(() => {
      dirty = false; pfDraft = null; closeModal(); openProjectForm();
      pfDraft.start = '2026-12-10'; pfDraft.finishType = 1; pfDraft.finishDays = 12; pfDraft._dirty = true;
      render(true);
      const before = document.querySelector('#pfSumKv')?.innerText || '';
      render(true);
      const after = document.querySelector('#pfSumKv')?.innerText || '';
      const expect = addDays('2026-12-10', 12);
      dirty = false; pfDraft = null;
      return { before, after, expect };
    });
    assert(f4.before.includes(f4.expect) && f4.after.includes(f4.expect), `F4 重渲染后周期应保持计算截止日（${JSON.stringify(f4)}）`);

    // F5/F6/N1: 弹层定位与列头文案
    const f56 = await page.evaluate(() => {
      dirty = false; pfDraft = null; closeModal(); openProjectForm();
      const kpPop = document.getElementById('cas_pfKp');
      const titles = { kp: kpPop?.querySelectorAll('.cas-col-hd')[0]?.textContent || '', kp2: kpPop?.querySelectorAll('.cas-col-hd')[1]?.textContent || '', store: [...document.querySelectorAll('#cas_pfStore .cas-col-hd')].map(x => x.textContent), pos: [...document.querySelectorAll('#cas_pfPos .cas-col-hd')].map(x => x.textContent) };
      const trig = document.querySelector('.cas-wrap[data-cas-id="pfKp"] .cas-trigger'); trig.click();
      const open = document.getElementById('cas_pfKp');
      const panes = [...open.querySelectorAll('[data-cas-pane]')];
      const paneHeights = panes.map(p => ({ hidden: p.hidden, h: p.offsetHeight, display: getComputedStyle(p).display }));
      return { titles, paneHeights };
    });
    assert(f56.titles.kp === '能力域' && f56.titles.kp2 === '知识点' && f56.titles.store.join('/') === '大区/门店' && f56.titles.pos.join('/') === '岗位分组/具体岗位', `N1 级联选择器列头文案应按选择器精准显示（${JSON.stringify(f56.titles)}）`);
    assert(f56.paneHeights.filter(x => x.h > 0).length === 1 && f56.paneHeights.filter(x => x.hidden).every(x => x.h === 0), `F1/F5 覆盖岗位仅当前激活分组应可见（${JSON.stringify(f56.paneHeights)}）`);
    await page.evaluate(() => { view.pfTplOpen = false; closeModal(); pfDraft = null; });

    // 2. H05 节点消费：演练剧本选择与回写、资料已读、外部课、练习/检核
    const h05setup = await page.evaluate(() => {
      dirty = false; pfDraft = null; closeModal();
      openProjectForm();
      pfDraft.name = 'PRJB节点消费验证营';
      pfDraft.kps = ['KP-P01'];
      const nodes = pfDraft.modules[0].nodes;
      const drill = nodes.find(n => n.k === 'drill');
      drill.rel = '有情景演练'; drill.drillIds = ['DR-02']; drill.times = 2; drill.passScore = 80;
      const practice = nodes.find(n => n.k === 'practice'); practice.rel = '有作业'; practice.rule = '提交 1 份脱敏话术并现场检核';
      const check = nodes.find(n => n.k === 'check'); check.rel = '有检核'; check.rule = '录音质检达标';
      const signup = nodes.find(n => n.k === 'signup'); signup.rel = '线下班次培训'; signup.signup = '指派制'; signup.classesText = '华东 1 班';
      pfDraft.modules[0].nodes.unshift({ k: 'learn', name: '清河大学', rel: '清河大学课程', rule: '完成外部课', extCourseId: 'QH-PRJB-01', extCourseUrl: 'https://qinghe.mi.com/course/prjb' });
      submitProjectForm();
      const p = db.projects.find(x => x.name === 'PRJB节点消费验证营');
      if (!p) return { pid: '', err: 'project not found', draft: { name: pfDraft?.name, positions: pfDraft?.positions, kps: pfDraft?.kps }, viewP: view.p, toast: document.getElementById('toast')?.textContent };
      return { pid: p?.id, enrollCount: db.enrollments.filter(e => e.projId === p?.id).length, drillIds: p?.nodeConfig?.drillIds || [], extCourses: p?.extCourses || [] };
    });
    assert(h05setup.pid && h05setup.drillIds.includes('DR-02') && h05setup.extCourses.some(c => c.id === 'QH-PRJB-01'), `H05 节点配置应落库（${JSON.stringify(h05setup)}）`);

    await page.evaluate(pid => { dirty = false; switchActor('sales'); nav('learn'); window.__prjbPid = pid; }, h05setup.pid);
    await page.waitForTimeout(120);
    const h05learn = await page.evaluate(() => {
      const pid = window.__prjbPid, p = db.projects.find(x => x.id === pid), e = db.enrollments.find(x => x.projId === pid && x.person === db.person);
      const txt = document.querySelector('main')?.innerText || '';
      return { hasAssigned: !!e && e.status === '已通过', pFound: !!p, hasDoc: txt.includes('资料已读'), hasExt: txt.includes('QH-PRJB-01'), hasPractice: txt.includes('提交 1 份脱敏话术并现场检核'), hasDrill: txt.includes('DR-02') };
    });
    assert(h05learn.hasAssigned && h05learn.hasExt && h05learn.hasPractice && (h05learn.hasDoc || h05learn.hasDrill), `学员端应展示 H05 节点消费入口（${JSON.stringify(h05learn)}）`);
    const h05consume = await page.evaluate(() => {
      const pid = window.__prjbPid, e = db.enrollments.find(x => x.projId === pid && x.person === db.person);
      handle('markProjDocRead', pid + '|101');
      handle('markProjExtDone', pid);
      markProjectDrillDone(pid, 'DR-02', 92, true);
      const pr = projProgress(e);
      startCoach('DR-02', pid);
      const sess = db.sessions[view.session];
      if (!sess) return { before: { docs: pr.readDocs.length, ext: pr.extDone.length, drills: pr.drills.length }, session: false, pid, viewP: view.p, toast: document.getElementById('toast')?.textContent };
      sess.answers = ['先暂缓签收，我会对照清单清点并记录缺件，再请您核对确认。', '请您和我一起当面复核实物与清单，确认无误后再完成签收。'];
      return { before: { docs: pr.readDocs.length, ext: pr.extDone.length, drills: pr.drills.length }, session: !!sess, pid };
    });
    assert(h05consume.before.docs >= 1 && h05consume.before.ext >= 1 && h05consume.before.drills >= 1 && h05consume.session, `H05 已读/外部课/演练进度应写入 enrollment（${JSON.stringify(h05consume.before)}）`);
    await page.evaluate(() => {
      const r = db.sessions[view.session];
      if (r) {
        r.answers = ['先暂缓签收，我会对照清单清点并记录缺件，再请您核对确认。', '请您和我一起当面复核实物与清单，确认无误后再完成签收。'];
        r.redlineHits = [];
        const origLen = r.answers.length;
        r.answers.length = 0;
        for (let i = 0; i < r.answers.length + 2; i++) {
          const msg = ['先暂缓签收，我会对照清单清点并记录缺件，再请您核对确认。', '请您和我一起当面复核实物与清单，确认无误后再完成签收。'][i];
          if (i < 1) r.answers.push(msg);
          else { submitCoach({ message: msg }); break; }
        }
      }
    });
    await page.waitForTimeout(160);
    const drillBack = await page.evaluate(() => {
      const pid = window.__prjbPid, e = db.enrollments.find(x => x.projId === pid && x.person === db.person);
      return { drills: (e?.progress?.drills || []).includes('DR-02'), actions: (e?.actions || []).filter(a => a.action === 'drill_done').length, eid: e?.id, viewP: view.p, toast: document.getElementById('toast')?.textContent };
    });
    assert(drillBack.drills && drillBack.actions >= 1, `演练达标后应回写项目完成进度（${JSON.stringify(drillBack)}）`);

    // 3. H11 覆盖范围拦截 + 未来 start 未生效 + 指派制自动名单 + 区域老师跨区审批拦截
    const h11 = await page.evaluate(() => {
      dirty = false; switchActor('hq');
      const cdc = { id: 'PRJ-H11-CDC', name: '华东静安新人项目H11', kps: ['KP-P01'], positions: ['零售顾问'], areas: ['华东'], stores: ['上海静安体验店'], staffTag: '新人（入职≤90天）', status: '进行中', start: '2026-12-01', due: '2027-01-10', signup: '报名制', quota: 5, approver: '总部运营', modules: ['线上'], log: [] };
      db.projects.unshift(cdc);
      const hqP = { id: 'PRJ-H11-HQ', name: '华东总部审批H11', kps: ['KP-P01'], positions: ['零售顾问'], areas: ['全国'], status: '进行中', start: '2026-12-01', due: '2027-01-10', signup: '报名制', quota: 5, approver: '总部运营', modules: ['线上'], log: [] };
      db.projects.unshift(hqP);
      db.enrollments.push({ id: 'EN-H11-X', projId: hqP.id, person: 3, name: '顾宁', pos: '零售顾问', city: '北京', status: '待审批', grad: false, at: today() });
      const chenMatchCdc = projectScopeMatch(cdc, 0);
      const tangMatchCdc = projectScopeMatch(cdc, 8);
      const guMatchPrj01 = projectScopeMatch(db.projects.find(p => p.id === 'PRJ-01'), 3);
      const chenSeePrj10 = (() => { switchActor('sales'); nav('learn'); return (document.querySelector('main')?.innerText || '').includes('西安经开店转化率提升'); })();
      switchActor('hq');
      const fut = { id: 'PRJ-H11-FUT', name: '未来项目H11', kps: ['KP-P01'], positions: ['零售顾问'], areas: ['全国'], status: '进行中', start: addDays(today(), 7), due: addDays(today(), 20), signup: '指派制', approver: '门店店长', modules: ['线上'], log: [] };
      db.projects.unshift(fut);
      const futOpen = projectOpen(fut);
      switchActor('sales'); enrollProject(fut.id);
      const futEnroll = db.enrollments.some(e => e.projId === fut.id && e.person === db.person);
      switchActor('hq');
      syncProjectAssignments(fut, true);
      const futAuto = db.enrollments.filter(e => e.projId === fut.id && e.status === '已通过').length;
      const before = db.enrollments.find(e => e.id === 'EN-H11-X')?.status;
      db.enrollments.find(e => e.id === 'EN-H11-X').status = '取消待审';
      switchActor('regional');
      const hqPNow = db.projects.find(p => p.id === 'PRJ-H11-HQ');
      const regCanCancel = enrollmentAllowed(db.enrollments.find(e => e.id === 'EN-H11-X'), hqPNow, 'approveCancel');
      const syncedReg = syncTrainingTasks();
      const regSeesCancelTask = trainTaskVisibleInHome(syncedReg.find(t => t.id === 'TSK-TR-en-EN-H11-X'));
      db.enrollments.find(e => e.id === 'EN-H11-X').status = '待审批';
      const regCanApprove = enrollmentAllowed(db.enrollments.find(e => e.id === 'EN-H11-X'), hqPNow, 'ok');
      enrollmentChange('EN-H11-X', 'ok');
      const after = db.enrollments.find(e => e.id === 'EN-H11-X')?.status;
      switchActor('hq');
      return { chenMatchCdc, tangMatchCdc, guMatchPrj01, chenSeePrj10, futOpen, futEnroll, futAuto, regCanApprove, regCanCancel, regSeesCancelTask, before, after };
    });
    assert(!h11.chenMatchCdc && !h11.tangMatchCdc && h11.guMatchPrj01 && !h11.chenSeePrj10 && !h11.futOpen && !h11.futEnroll && h11.futAuto >= 1 && !h11.regCanApprove && !h11.regCanCancel && !h11.regSeesCancelTask && h11.before === '待审批' && h11.after === '待审批', `H11 范围/未来生效/指派/区域隔离校验失败（${JSON.stringify(h11)}）`);

    // 4. M01 classPub 一键开放 + M02 候补防插队/过期不递补 + M03 今日必做口径
    const m012 = await page.evaluate(async () => {
      dirty = false; switchActor('hq');
      const p = { id: 'PRJ-M01-WAIT', name: 'M01班次与候补验证营', kps: ['KP-P01'], positions: ['零售顾问'], areas: ['全国'], hasOffline: true, classPub: false, classes: ['A班', 'B班'], approver: '总部运营', status: '进行中', start: '2026-12-01', due: '2027-01-10', signup: '报名制', quota: 1, modules: ['线下'], log: [] };
      db.projects.unshift(p);
      db.enrollments.push(
        { id: 'EN-M01-A', projId: p.id, person: 0, name: '陈晓', pos: '零售顾问', city: '上海', status: '已通过', cls: 'A班', signed: false, score: null, grad: false, at: today(), actions: [] },
        { id: 'EN-M01-W', projId: p.id, person: 1, name: '林悦', pos: '零售顾问', city: '杭州', status: '候补', cls: '', signed: false, score: null, grad: false, at: today(), waitAt: '2026-12-13 10:00', actions: [] }
      );
      const pOpenBefore = p.classPub;
      openProjectClasses(p.id);
      const pOpenAfter = p.classPub;
      enrollmentChange('EN-M01-A', 'reassign', 'B班');
      const reassigned = db.enrollments.find(e => e.id === 'EN-M01-A').cls;
      const waitAtBefore = db.enrollments.find(e => e.id === 'EN-M01-W').waitAt;
      const waitRow = db.enrollments.find(e => e.id === 'EN-M01-W');
      waitRow.status = '候补';
      enrollmentChange('EN-M01-W', 'ok');
      const waitAfter = db.enrollments.find(e => e.id === 'EN-M01-W');
      const notReset = waitAfter.status === '候补' && waitAfter.waitAt === waitAtBefore;
      // 过期项目取消不递补
      const oldP = { id: 'PRJ-M02-OLD', name: '已截止项目M02', kps: ['KP-P01'], positions: ['零售顾问'], areas: ['全国'], status: '进行中', start: '2026-11-01', due: '2026-12-01', signup: '报名制', quota: 1, approver: '总部运营', modules: ['线上'], log: [] };
      db.projects.unshift(oldP);
      db.enrollments.push(
        { id: 'EN-M02-C', projId: oldP.id, person: 0, name: '陈晓', pos: '零售顾问', city: '上海', status: '取消待审', grad: false, at: today(), actions: [] },
        { id: 'EN-M02-W', projId: oldP.id, person: 1, name: '林悦', pos: '零售顾问', city: '杭州', status: '候补', grad: false, at: today(), waitAt: '2026-12-13 10:00', actions: [] }
      );
      const canRegCancel = enrollmentAllowed(db.enrollments.find(e => e.id === 'EN-M02-C'), oldP, 'approveCancel');
      enrollmentChange('EN-M02-C', 'approveCancel');
      const oldCancelled = db.enrollments.find(e => e.id === 'EN-M02-C').status === '已取消';
      const oldWaitStill = db.enrollments.find(e => e.id === 'EN-M02-W').status === '候补';
      // M03 今日必做：销售陈晓应有正式参训任务；另建公开报名制项目验证「开放报名推荐」
      const openP = { id: 'PRJ-M03-OPEN', name: 'M03开放报名验证营', kps: ['KP-P01'], positions: ['零售顾问'], areas: ['全国'], status: '进行中', start: '2026-12-01', due: '2027-01-10', signup: '报名制', quota: 10, approver: '总部运营', modules: ['线上'], log: [] };
      db.projects.unshift(openP);
      switchActor('sales'); nav('learn');
      const txt = document.querySelector('main')?.innerText || '';
      const todayCard = document.querySelector('.learn-today-card')?.innerText || '';
      const m03 = { hasAssignedSection: txt.includes('我的参训任务'), hasOpenSection: txt.includes('开放报名推荐'), excludesExpired: !todayCard.includes('M02已截止') && !todayCard.includes('已截止项目M02'), excludesGrad: !todayCard.includes('PRJ-01 已闭环') };
      switchActor('hq');
      return { pOpenBefore, pOpenAfter, reassigned, notReset, canRegCancel, oldCancelled, oldWaitStill, m03 };
    });
    assert(!m012.pOpenBefore && m012.pOpenAfter && m012.reassigned === 'B班' && m012.notReset && m012.oldCancelled && m012.oldWaitStill && m012.m03.hasAssignedSection && m012.m03.hasOpenSection && m012.m03.excludesExpired && m012.m03.excludesGrad, `M01/M02/M03 校验失败（${JSON.stringify(m012)}）`);

    // KPP 弹窗搜索同样受全局 [hidden] 约束（F1）
    const kppF1 = await page.evaluate(() => {
      dirty = false; switchActor('hq');
      openModal('KPP过滤验证', `<form data-f="noop">${kpSearchPickerHtml('prjbKpp','',' ')}</form>`);
      const wrap = document.querySelector('.kpp-wrap[data-kpp-id="prjbKpp"]');
      wrap.querySelector('[data-kpp-toggle]').click();
      const qi = wrap.querySelector('[data-kpp-q]');
      qi.value = '不存在的知识点ZZZ'; qi.dispatchEvent(new Event('input', { bubbles: true }));
      const opts = [...wrap.querySelectorAll('.kpp-opt')];
      return { hiddenAll: opts.every(o => getComputedStyle(o).display === 'none' && o.offsetHeight === 0), count: opts.length };
    });
    assert(kppF1.hiddenAll && kppF1.count >= 1, `F1 KPP 搜索无命中时所有选项应真正隐藏（${JSON.stringify(kppF1)}）`);
    await page.evaluate(() => closeModal());

    // 5. M04 列表筛选 + M09 详情抽屉/看效果/分母 + M06 课题联动 + M07 任务审批归属 + M12 换版项目影响
    await page.evaluate(() => { dirty = false; switchActor('hq'); nav('projects', { sub: 'list' }); });
    await page.waitForSelector('.panel [data-k="prjStatus"]');
    const m04filters = await page.evaluate(() => ({ status: !!document.querySelector('[data-k="prjStatus"]'), type: !!document.querySelector('[data-k="prjType"]'), seatTxt: document.body.innerText.includes('在训席位上限') }));
    assert(m04filters.status && m04filters.type && m04filters.seatTxt, `M04 项目状态/类型筛选与席位文案缺失（${JSON.stringify(m04filters)}）`);
    await page.selectOption('[data-k="prjStatus"]', '已截止');
    await page.waitForTimeout(100);
    const deadlineFilter = await page.evaluate(() => ({ text: document.querySelector('main')?.innerText || '', cards: [...document.querySelectorAll('main section.panel h3')].map(x => x.innerText) }));
    assert(deadlineFilter.text.includes('已截止'), '状态筛选应支持已截止项目');
    await page.selectOption('[data-k="prjStatus"]', '全部');
    await page.click('[data-a="viewProjDetail"]');
    await page.waitForSelector('.pf-detail-kpis');
    const detail = await page.evaluate(() => ({ title: document.querySelector('.modal h3')?.innerText || '', kpiCount: document.querySelectorAll('.pf-detail-kpi').length, txt: document.querySelector('.modal')?.innerText || '' }));
    assert(detail.kpiCount >= 6 && detail.txt.includes('审批通过率') && detail.txt.includes('结业率') && detail.txt.includes('有效资料 / 试题比'), `M09 项目详情应展示真实指标（${JSON.stringify(detail)}）`);
    await page.evaluate(() => closeModal());
    await page.evaluate(() => { delete view.statProj; nav('projects', { sub: 'list' }); });
    await page.waitForSelector('main [data-a="go"][data-v^="effect|"]');
    const statTarget = await page.evaluate(() => {
      const card = [...document.querySelectorAll('main section.panel')].find(s => s.querySelector('[data-a="viewProjDetail"]'));
      return { expect: card?.querySelector('[data-a="viewProjDetail"]')?.dataset.v || '' };
    });
    await page.locator('main [data-a="go"][data-v^="effect|"]').first().click();
    await page.waitForTimeout(100);
    const statAfter = await page.evaluate(() => ({ viewP: view.p, statSub: view.statSub, statProj: view.statProj }));
    assert(statAfter.viewP === 'stats' && statAfter.statSub === 'effect' && statAfter.statProj === statTarget.expect, `「看效果」应直达对应项目走势（${JSON.stringify({ ...statTarget, ...statAfter })}）`);
    await page.evaluate(() => nav('projects', { sub: 'list' }));
    await page.waitForTimeout(80);
    const prjOne = page.locator('main section.panel').filter({ has: page.locator('[data-a="viewProjDetail"][data-v="PRJ-01"]') });
    await prjOne.locator('[data-a="projSub"][data-v^="projects|approve|"]').click();
    await page.waitForTimeout(100);
    const locApproval = await page.evaluate(() => {
      const row = document.querySelector('.approve-table tr[data-proj-id="PRJ-01"]');
      return { viewP: view.p, sub: view.sub, filter: view.prjFilter, enQ: view.enQ, rowFound: !!row, located: row?.classList.contains('row-locate') || false, selectVal: document.querySelector('[data-k="prjFilter"]')?.value || '', inputVal: document.querySelector('form[data-f="enSearch"] input[name="q"]')?.value || '' };
    });
    assert(locApproval.viewP === 'projects' && locApproval.sub === 'approve' && locApproval.filter === 'PRJ-01' && locApproval.rowFound && locApproval.located && locApproval.selectVal === 'PRJ-01', `「报名与候补」应精准定位项目并高亮（${JSON.stringify(locApproval)}）`);
    const locViaSub = await page.evaluate(() => { dirty = false; closeModal(); handle('goProjSub', 'approve|PRJ-01|顾宁'); return { p: view.p, sub: view.sub, prjFilter: view.prjFilter, enQ: view.enQ }; });
    assert(locViaSub.p === 'projects' && locViaSub.sub === 'approve' && locViaSub.prjFilter === 'PRJ-01' && locViaSub.enQ === '顾宁', `F3 goProjSub 过滤参数不得被 nav 抹掉（${JSON.stringify(locViaSub)}）`);
    const locTopicList = await page.evaluate(() => { dirty = false; handle('goProjSub', 'list|PRJ-01|TP-01'); return { p: view.p, sub: view.sub, prjQ: view.prjQ, prjFilter: view.prjFilter }; });
    assert(locTopicList.p === 'projects' && locTopicList.sub === 'list' && locTopicList.prjQ === 'PRJ-01', `F3 课题「看项目」应精准过滤目标项目（${JSON.stringify(locTopicList)}）`);
    const m06 = await page.evaluate(() => {
      dirty = false; switchActor('hq'); openProjectForm();
      const sel = document.querySelector('[data-pf-topic="1"]');
      const opts = [...sel.options].map(o => o.value);
      pfDraft.goalMain = '特殊课题指标';
      pfDraft.goalBase = 70; pfDraft.goalTarget = 90;
      render(true);
      const hasDynamic = [...document.querySelectorAll('[data-pf="goalMain"] option')].some(o => o.value === '特殊课题指标');
      nav('trainHome', { thMain: 'topics' });
      const topicLink = document.querySelector('[data-a="goProjSub"][data-v^="list|PRJ-01"]');
      return { excludesAdopted: !opts.includes('TP-01'), includesUnadopted: opts.includes('TP-02') || opts.includes('TP-03'), hasDynamic, topicLink: !!topicLink };
    });
    assert(m06.excludesAdopted && m06.hasDynamic && m06.topicLink, `M06 课题指标/排除已采纳/看项目定位校验失败（${JSON.stringify(m06)}）`);
    const m07 = await page.evaluate(() => {
      dirty = false; switchActor('hq');
      db.enrollments.push({ id: 'EN-M07-HQ', projId: 'PRJ-01', person: 0, name: '陈晓', pos: '零售顾问', city: '上海', status: '待审批', grad: false, at: today() });
      const p = db.projects.find(x => x.id === 'PRJ-01'); p.approver = '总部运营';
      const synced = syncTrainingTasks();
      const t = synced.find(x => x.id === 'TSK-TR-en-EN-M07-HQ');
      const action = taskJumpBtn(t, true);
      const supportVisible = (() => { switchActor('support'); return trainTaskVisibleInHome(t); })();
      switchActor('hq');
      return { role: t?.assigneeRole, actionHasProject: action.includes('approve|PRJ-01|陈晓'), supportVisible };
    });
    assert(m07.role === 'hq' && m07.actionHasProject && !m07.supportVisible, `M07 审批归属/精准定位/支持角色过滤失败（${JSON.stringify(m07)}）`);
    const m12 = await page.evaluate(() => {
      dirty = false; switchActor('hq');
      const p = db.projects.find(x => x.id === 'PRJ-01');
      const refs = projectRefsForDoc(101).map(x => x.id);
      const evt = emitChangeEvent({ action: 'doc.publish.major', objectType: 'doc', objectId: 101, level: 'major', summary: 'KB-101 核心改版', payload: { title: doc(101).title, folder: doc(101).folder, v: doc(101).v } });
      const task = evt.tasks.find(t => t.type === 'review_project' && t.objectId === 'PRJ-01');
      const cardTxt = (() => { nav('projects', { sub: 'list' }); return document.querySelector('main')?.innerText || ''; })();
      return { refs, impactProjects: (evt.impact.projects || []).map(x => x.id), taskProject: task?.objectId || '', taskCount: evt.tasks.filter(t => t.type === 'review_project').length, staleBadge: cardTxt.includes('源知识换版待复核'), validPaperBadge: cardTxt.includes('有效 ') && cardTxt.includes('题') };
    });
    assert(m12.refs.includes('PRJ-01') && m12.impactProjects.includes('PRJ-01') && m12.taskCount >= 1 && m12.staleBadge && m12.validPaperBadge, `M12 学习项目换版影响面与有效真题比例校验失败（${JSON.stringify(m12)}）`);

    // 6. 多视口零水平溢出（1440×900 / 1280×800+手机分屏 / 390×844）
    const overflowChecks = [];
    const measureView = async (vw, vh, split) => {
      await page.setViewportSize({ width: vw, height: vh });
      await page.evaluate(s => { dirty = false; closeModal(); splitPhone = !!s; switchActor('hq'); nav('projects', { sub: 'list' }); render(); }, split);
      await page.waitForTimeout(120);
      const listOv = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      overflowChecks.push({ name: `${vw}x${vh}${split ? '+split' : ''} list`, ov: listOv });
      await page.evaluate(() => { closeModal(); switchActor('hq'); openProjectForm({ editId: 'PRJ-01' }); });
      await page.waitForTimeout(80);
      const formOv = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      const formCols = await page.evaluate(() => getComputedStyle(document.querySelector('.pf-layout')).gridTemplateColumns);
      overflowChecks.push({ name: `${vw}x${vh}${split ? '+split' : ''} form`, ov: formOv, cols: formCols });
      await page.locator('.cas-wrap[data-cas-id="pfKp"] .cas-trigger').scrollIntoViewIfNeeded();
      await page.locator('.cas-wrap[data-cas-id="pfKp"] .cas-trigger').click();
      await page.waitForTimeout(80);
      const kpPopGeom = await page.evaluate(() => {
        const pop = document.getElementById('cas_pfKp');
        const done = pop?.querySelector('[data-cas-done]')?.getBoundingClientRect();
        const cols = pop?.querySelector('.cas-cols');
        return { open: !!pop && !pop.hidden, doneBottom: Math.round(done?.bottom || 9999), vh: window.innerHeight, colsOverflow: getComputedStyle(cols || pop).overflow, popMaxH: pop ? getComputedStyle(pop).maxHeight : '' };
      });
      overflowChecks.push({ name: `${vw}x${vh}${split ? '+split' : ''} kp-pop`, ov: 0, poly: kpPopGeom });
      assert(kpPopGeom.open && kpPopGeom.doneBottom <= kpPopGeom.vh, `${vw}x${vh} 下知识点弹层「完成」应在视口内可点（${JSON.stringify(kpPopGeom)}）`);
      // F5-residual: 输入搜索词后弹层高度变化须重新夹紧视口，底部「完成」按钮保持在视口内且可点
      const measureKpPop = () => page.evaluate(() => {
        const pop = document.getElementById('cas_pfKp');
        const doneBtn = pop?.querySelector('[data-cas-done]');
        const pr = pop ? pop.getBoundingClientRect() : null;
        const dr = doneBtn ? doneBtn.getBoundingClientRect() : null;
        const hit = dr ? document.elementFromPoint(dr.left + dr.width / 2, dr.top + dr.height / 2) : null;
        return {
          open: !!pop && !pop.hidden,
          popTop: Math.round(pr ? pr.top : -9999), popBottom: Math.round(pr ? pr.bottom : 9999), popH: Math.round(pr ? pr.height : 0),
          doneTop: Math.round(dr ? dr.top : -9999), doneBottom: Math.round(dr ? dr.bottom : 9999),
          vh: window.innerHeight,
          doneClickable: !!(doneBtn && hit && (hit === doneBtn || doneBtn.contains(hit))),
          query: pop?.querySelector('[data-cas-q]')?.value || ''
        };
      });
      await page.fill('[data-cas-q="pfKp"]', 'KP-');
      await page.waitForTimeout(80);
      const kpPopSearchGeom = await measureKpPop();
      overflowChecks.push({ name: `${vw}x${vh}${split ? '+split' : ''} kp-pop-search`, ov: 0, poly: kpPopSearchGeom });
      assert(kpPopSearchGeom.open && kpPopSearchGeom.popTop >= 0 && kpPopSearchGeom.popBottom <= kpPopSearchGeom.vh &&
        kpPopSearchGeom.doneTop >= 0 && kpPopSearchGeom.doneBottom <= kpPopSearchGeom.vh && kpPopSearchGeom.doneClickable,
        `${vw}x${vh} 下知识点弹层搜索「KP-」后应重新夹紧视口且「完成」可点（${JSON.stringify(kpPopSearchGeom)}）`);
      // 勾选任一未选知识点（走 syncCascadeBoundState → reopen 路径，保留搜索词重开弹层）
      await page.locator('#cas_pfKp input[data-cas-item][value="KP-P02"]').check();
      await page.waitForTimeout(120);
      const kpPopReopenGeom = await measureKpPop();
      overflowChecks.push({ name: `${vw}x${vh}${split ? '+split' : ''} kp-pop-reopen`, ov: 0, poly: kpPopReopenGeom });
      assert(kpPopReopenGeom.open && kpPopReopenGeom.query === 'KP-' && kpPopReopenGeom.popTop >= 0 && kpPopReopenGeom.popBottom <= kpPopReopenGeom.vh &&
        kpPopReopenGeom.doneTop >= 0 && kpPopReopenGeom.doneBottom <= kpPopReopenGeom.vh && kpPopReopenGeom.doneClickable,
        `${vw}x${vh} 下知识点弹层搜索中勾选重开后仍应夹紧视口且「完成」可点（${JSON.stringify(kpPopReopenGeom)}）`);
      await page.evaluate(() => document.querySelector('[data-cas-done="pfKp"]')?.click());
      // F6-clip: 模板下拉改 fixed 脱离 .pf-sec 裁切；三视口（1280×800+分屏保持 scrollY=0 默认位置）下弹层/首项/末项完整可点
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(80);
      const scrollYBeforeTpl = await page.evaluate(() => Math.round(window.scrollY));
      await page.locator('.pf-tpl-trigger').scrollIntoViewIfNeeded();
      await page.locator('.pf-tpl-trigger').click();
      await page.waitForTimeout(80);
      const tplPopGeom = await page.evaluate(() => {
        const pop = document.querySelector('.pf-tpl-pop');
        const list = pop?.querySelector('.pf-tpl-list');
        const r = pop?.getBoundingClientRect();
        const lr = list?.getBoundingClientRect();
        const first = pop?.querySelector('.pf-tpl-opt[data-v="ptpl-newcar"]') || pop?.querySelector('.pf-tpl-opt');
        const fr = first?.getBoundingClientRect();
        const hitFirst = fr ? document.elementFromPoint(fr.left + fr.width / 2, fr.top + fr.height / 2) : null;
        return {
          open: !!pop, pos: pop ? getComputedStyle(pop).position : '',
          top: Math.round(r?.top ?? -9999), bottom: Math.round(r?.bottom ?? 9999),
          left: Math.round(r?.left ?? -9999), right: Math.round(r?.right ?? 9999),
          vw: window.innerWidth, vh: window.innerHeight, scrollY: Math.round(window.scrollY),
          listOverflow: list ? getComputedStyle(list).overflowY : '', listBottom: Math.round(lr?.bottom || 0), listH: Math.round(lr?.height || 0),
          firstV: first?.dataset?.v || '',
          firstTop: Math.round(fr?.top ?? -9999), firstBottom: Math.round(fr?.bottom ?? 9999),
          firstInView: !!fr && fr.top >= 0 && fr.bottom <= window.innerHeight && fr.left >= 0 && fr.right <= window.innerWidth,
          firstHitSelf: !!(first && hitFirst && first.contains(hitFirst))
        };
      });
      overflowChecks.push({ name: `${vw}x${vh}${split ? '+split' : ''} tpl-pop`, ov: Math.max(0, tplPopGeom.right - tplPopGeom.vw), poly: tplPopGeom });
      assert(tplPopGeom.open && tplPopGeom.pos === 'fixed' && tplPopGeom.top >= 0 && tplPopGeom.bottom <= tplPopGeom.vh && tplPopGeom.left >= 0 && tplPopGeom.right <= tplPopGeom.vw,
        `${vw}x${vh} 下模板下拉应完整落在视口内（${JSON.stringify(tplPopGeom)}）`);
      assert(scrollYBeforeTpl === 0 && tplPopGeom.scrollY === 0, `${vw}x${vh}${split ? '+split' : ''} 下 F6-clip 断言须保持默认 scrollY=0（${JSON.stringify({ scrollYBeforeTpl, geom: tplPopGeom })}）`);
      assert(tplPopGeom.firstV === 'ptpl-newcar' && tplPopGeom.firstInView && tplPopGeom.firstHitSelf,
        `${vw}x${vh} 下模板下拉首项 ptpl-newcar 应在视口内且 elementFromPoint 命中自身（${JSON.stringify(tplPopGeom)}）`);
      // 末项：滚动列表后仍在视口内且 elementFromPoint 命中自身
      await page.locator('.pf-tpl-opt').last().scrollIntoViewIfNeeded();
      await page.waitForTimeout(60);
      const tplLastGeom = await page.evaluate(() => {
        const pop = document.querySelector('.pf-tpl-pop');
        const opts = pop ? [...pop.querySelectorAll('.pf-tpl-opt')] : [];
        const last = opts[opts.length - 1];
        const r = last?.getBoundingClientRect();
        const hit = r ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
        const pr = pop?.getBoundingClientRect();
        return {
          open: !!pop, lastV: last?.dataset?.v || '',
          lastTop: Math.round(r?.top ?? -9999), lastBottom: Math.round(r?.bottom ?? 9999),
          lastInView: !!r && r.top >= 0 && r.bottom <= window.innerHeight && r.left >= 0 && r.right <= window.innerWidth,
          lastHitSelf: !!(last && hit && last.contains(hit)),
          popTop: Math.round(pr?.top ?? -9999), popBottom: Math.round(pr?.bottom ?? 9999), vh: window.innerHeight
        };
      });
      overflowChecks.push({ name: `${vw}x${vh}${split ? '+split' : ''} tpl-pop-last`, ov: 0, poly: tplLastGeom });
      assert(tplLastGeom.open && tplLastGeom.lastInView && tplLastGeom.lastHitSelf && tplLastGeom.popTop >= 0 && tplLastGeom.popBottom <= tplLastGeom.vh,
        `${vw}x${vh} 下模板下拉末项滚动后应在视口内且 elementFromPoint 命中自身（${JSON.stringify(tplLastGeom)}）`);
      // 真实 Playwright 点击首项 ptpl-newcar：无超时、成功套用并关闭下拉（此前勾选过知识点处于脏态，接受覆盖确认弹窗）
      let tplClickFirstOk = false;
      const onTplDialog = d => d.accept();
      page.on('dialog', onTplDialog);
      try {
        await page.locator('.pf-tpl-opt[data-v="ptpl-newcar"]').click({ timeout: 4000 });
        await page.waitForTimeout(100);
        tplClickFirstOk = await page.evaluate(() => !document.querySelector('.pf-tpl-pop') && pfDraft?.templateId === 'ptpl-newcar');
      } catch (e) {
        tplClickFirstOk = false;
      } finally {
        page.off('dialog', onTplDialog);
      }
      assert(tplClickFirstOk, `${vw}x${vh} 下真实点击模板首项 ptpl-newcar 应成功套用并关闭下拉（无超时）`);
      await page.evaluate(() => { view.pfTplOpen = false; render(true); });
      await page.evaluate(() => { dirty = false; pfDraft = null; closeModal(); switchActor('hq'); nav('projects', { sub: 'approve' }); window.scrollTo(0, 0); });
      await page.waitForTimeout(100);
      await page.evaluate(() => window.scrollTo(0, 0));
      const apprOv = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth - window.innerWidth;
        const tr = document.querySelector('.approve-table tbody tr');
        const cardLayout = window.innerWidth <= 600 ? getComputedStyle(tr).display : 'table-row';
        const firstBtn = tr?.querySelector('[data-a]')?.getBoundingClientRect();
        return { overflow, cardLayout, firstBtnVisible: !firstBtn || firstBtn.top < window.innerHeight, firstBtnTop: Math.round(firstBtn?.top || 0), scrollY: Math.round(window.scrollY) };
      });
      overflowChecks.push({ name: `${vw}x${vh}${split ? '+split' : ''} approve`, ov: apprOv.overflow, card: apprOv.cardLayout, btn: apprOv.firstBtnVisible, btnTop: apprOv.firstBtnTop, scrollY: apprOv.scrollY });
      await page.evaluate(() => { nav('projects', { sub: 'list' }); const b = document.querySelector('[data-a="viewProjDetail"]'); b?.click(); });
      await page.waitForTimeout(100);
      const modalOv = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth + Math.max(0, (document.querySelector('.modal')?.getBoundingClientRect().right || 0) - window.innerWidth));
      overflowChecks.push({ name: `${vw}x${vh}${split ? '+split' : ''} detail`, ov: modalOv });
      await page.evaluate(() => { closeModal(); splitPhone = false; document.body.classList.remove('split-open'); });
    };
    await measureView(1440, 900, false);
    await measureView(1280, 800, true);
    await measureView(390, 844, false);
    assert(overflowChecks.every(x => x.ov <= 0), `PRJ-B 多视口存在水平溢出（${JSON.stringify(overflowChecks)}）`);
    assert(overflowChecks.some(x => x.name.includes('390x844') && x.card === 'flex' && x.btn), `390×844 审批列表应切换为移动卡片且操作按钮首屏可见（${JSON.stringify(overflowChecks)}）`);
    assert(overflowChecks.some(x => x.name.includes('1280x800+split form') && x.cols.split(' ').length === 1), `1280×800 手机分屏下项目表单应收敛为单列（${JSON.stringify(overflowChecks)}）`);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => {
      const b = window.__prjBBackup;
      if (b) {
        db.projects = b.projects; db.enrollments = b.enrollments; db.remedials = b.remedials; db.mistakes = b.mistakes;
        db.readiness = b.readiness; db.attemptLog = b.attemptLog; db.diagQuestions = b.diagQuestions; db.tasks = b.tasks;
        db.notices = b.notices; db.topicsPool = b.topicsPool; db.docs = b.docs; db.drills = b.drills;
        db.projectTemplates = b.projectTemplates; db.classes = b.classes;
      }
      delete window.__prjBBackup; delete window.__prjbPid;
      dirty = false; pfDraft = null; projExamState = null; splitPhone = false; document.body.classList.remove('split-open');
      closeModal(); switchActor('hq'); nav('home'); save();
    });
    pass('PRJ-B', 'Batch B 可搜索多选选择器与学习项目全链路回归（模板/知识点/门店/节点消费/范围指派/候补/筛选定位/详情统计/换版影响/多视口）', `ov=${overflowChecks.map(x => x.ov).join('/')}`);
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => {
      const b = window.__prjBBackup;
      if (b) {
        db.projects = b.projects; db.enrollments = b.enrollments; db.remedials = b.remedials; db.mistakes = b.mistakes;
        db.readiness = b.readiness; db.attemptLog = b.attemptLog; db.diagQuestions = b.diagQuestions; db.tasks = b.tasks;
        db.notices = b.notices; db.topicsPool = b.topicsPool; db.docs = b.docs; db.drills = b.drills;
        db.projectTemplates = b.projectTemplates; db.classes = b.classes;
      }
      delete window.__prjBBackup; delete window.__prjbPid;
      dirty = false; pfDraft = null; projExamState = null; splitPhone = false; document.body.classList.remove('split-open');
      closeModal(); switchActor('hq'); nav('home');
    }).catch(() => {});
    fail('PRJ-B', 'Batch B 可搜索多选选择器与学习项目全链路回归（模板/知识点/门店/节点消费/范围指派/候补/筛选定位/详情统计/换版影响/多视口）', e.message);
  }

  // DOC-ALIGN: 知识详情页高亮块与新建/编辑页字段 1:1 拉齐专项验收
  try {
    await page.evaluate(() => {
      window.__docAlignBackup = {
        docs: structuredClone(db.docs),
        review: structuredClone(db.review),
        next: db.next
      };
      switchActor('hq');
    });

    // 1. 新建手工知识（填搜索摘要 + 正文插入提示高亮块/合规红线/对客话术）-> 发布 -> 详情页断言各自仅出现 1 次且无孤儿块
    await page.evaluate(() => {
      openDirectNewCanvas({ folder: 'prod-su7' });
    });
    await page.fill('#editor [name="title"]', 'DOC-ALIGN 1对1所编即所见验证');
    await page.fill('#editor [name="answer"]', '核心摘要唯一展示：试驾需核验原件并按报备路线行驶。');
    await page.evaluate(() => {
      pages = [
        freshPage('<p>标准展厅接待说明正文段落。</p><div data-type="feishu-callout" data-theme="info" data-icon="💡"><p>提示高亮块：发车前先确认电量与胎压。</p></div>', '接待要点'),
        freshPage('<div data-type="feishu-callout" data-theme="danger" data-icon="⚠️"><p>严禁无驾驶证原件发车或承诺脱手驾驶。</p></div>', '合规红线'),
        freshPage('<div data-type="feishu-callout" data-theme="speech" data-icon="💬"><p>您好，出发前我们先核验驾照原件并签署试驾协议。</p></div>', '对客话术')
      ];
      view.data.blocks = pages;
      mountUnifiedEditor(0, false);
    });
    const newDocId = await page.evaluate(async () => {
      const d = getDraft();
      d.id = db.next++;
      d.status = '已发布';
      d.v = '1.0';
      d.date = today();
      d.start = today();
      db.docs.unshift(d);
      dirty = false;
      save();
      readDoc(d.id);
      return d.id;
    });
    await page.waitForSelector('.article .doc-summary-card');

    const newCheck = await page.evaluate(() => {
      const art = document.querySelector('.article');
      const txt = art?.innerText || '';
      const countOcc = s => (txt.split(s).length - 1);
      return {
        hasLegacyTrio: !!art.querySelector('.article-trio'),
        hasLegacySubcards: !!art.querySelector('.obj-bubble, .batch-pill, .kcs-grid, .okcard, .warncard'),
        hasOrphanWarn: !!art.querySelector('.warn'),
        hasOrphanRegion: txt.includes('地区与岗位贴士'),
        summaryCnt: art.querySelectorAll('.doc-summary-card').length,
        infoCalloutCnt: art.querySelectorAll('[data-type="feishu-callout"][data-theme="info"]').length,
        dangerCalloutCnt: art.querySelectorAll('[data-type="feishu-callout"][data-theme="danger"]').length,
        speechCalloutCnt: art.querySelectorAll('[data-type="feishu-callout"][data-theme="speech"]').length,
        summaryOcc: countOcc('核心摘要唯一展示'),
        redlineOcc: countOcc('严禁无驾驶证原件发车'),
        sayOcc: countOcc('我们先核验驾照原件并签署试驾协议'),
        syncedRedline: (doc(view.id)?.redline || '').includes('严禁无驾驶证原件发车'),
        syncedSay: (doc(view.id)?.say || '').includes('先核验驾照原件并签署试驾协议'),
        overflow1440: document.documentElement.scrollWidth - window.innerWidth
      };
    });
    assert(
      !newCheck.hasLegacyTrio && !newCheck.hasLegacySubcards && !newCheck.hasOrphanWarn && !newCheck.hasOrphanRegion &&
      newCheck.summaryCnt === 1 && newCheck.infoCalloutCnt === 1 && newCheck.dangerCalloutCnt === 1 && newCheck.speechCalloutCnt === 1 &&
      newCheck.summaryOcc === 1 && newCheck.redlineOcc === 1 && newCheck.sayOcc === 1 &&
      newCheck.syncedRedline && newCheck.syncedSay && newCheck.overflow1440 <= 0,
      `新建手工知识详情页 1:1 校验失败（${JSON.stringify(newCheck)}）`
    );

    // 删空搜索摘要并保存后，详情页顶区摘要卡不再占位
    await page.evaluate(id => { dirty = false; edit(id); }, newDocId);
    await page.fill('#editor [name="answer"]', '');
    const emptyAnswerCheck = await page.evaluate(id => {
      const saved = getDraft();
      const orig = doc(id);
      db.docs = [{ ...orig, ...saved, status: '已发布' }, ...db.docs.filter(x => x.id !== id)];
      dirty = false;
      save();
      readDoc(id);
      return {
        cnt: document.querySelectorAll('.article .doc-summary-card').length,
        ans: doc(id)?.answer
      };
    }, newDocId);
    assert(emptyAnswerCheck.cnt === 0 && emptyAnswerCheck.ans === '', `删空搜索摘要后详情页顶区摘要卡不应占位（${JSON.stringify(emptyAnswerCheck)}）`);

    // 2. 存量文档 KB-101 / KB-102 / KB-103：打开编辑页修改原属结构块/红线/话术并保存 -> 详情页新内容生效、旧内容不残留、不丢字段
    const legacyCases = [
      { id: 101, secMatch: '产品参数与说明', oldSub: '2026 年 3 月上市公开口径', newSub: '2026 Q4 更新版产品批次口径', oldRed: '严禁直接承诺', newRed: '严禁对客户口头保证实际续航里程', oldSay: '如果主要关注标称续航', newSay: '新版对客话术：按实际选配轮毂核对续航' },
      { id: 102, secMatch: '前置条件与准备', oldSub: '核对预约时段', newSub: '新版交付前准备：核验电子订单与证件', oldRed: '先签收后补发', newRed: '新版交付红线：缺件必须阻断签收并建单', oldSay: '我们会一起核对订单', newSay: '新版交付话术：逐项核验无异议后再签收' },
      { id: 103, secMatch: '事件背景与环境', oldSub: '车友群里别人都收到', newSub: '新版现象描述：部分车辆未弹出升级提醒', oldRed: '凭社交平台截图', newRed: '新版OTA红线：严禁口头承诺具体推送日期', oldSay: '可以一起核对您的车型', newSay: '新版OTA话术：以车机系统更新页官方推送为准' }
    ];
    for (const lc of legacyCases) {
      const res = await page.evaluate(c => {
        edit(c.id);
        const structSec = pages.find(b => b.label === c.secMatch);
        const redSec = pages.find(b => isRedlineHeading(b.label));
        const saySec = pages.find(b => isSayHeading(b.label));
        const loadedAll = !!(structSec && redSec && saySec &&
          readPlain(structSec.html).includes(c.oldSub) &&
          readPlain(redSec.html).includes(c.oldRed) &&
          readPlain(saySec.html).includes(c.oldSay));
        if (structSec) structSec.html = `<p>${c.newSub}</p>`;
        if (redSec) redSec.html = `<div data-type="feishu-callout" data-theme="danger" data-icon="⚠️"><p>${c.newRed}</p></div>`;
        if (saySec) saySec.html = `<div data-type="feishu-callout" data-theme="speech" data-icon="💬"><p>${c.newSay}</p></div>`;
        view.data.blocks = pages;
        mountUnifiedEditor(0, false);
        const saved = getDraft();
        const orig = doc(c.id);
        const updated = { ...orig, ...saved, status: '已发布' };
        db.docs = [updated, ...db.docs.filter(x => x.id !== c.id)];
        dirty = false;
        save();
        readDoc(c.id);
        const art = document.querySelector('.article');
        const txt = art?.innerText || '';
        const occ = s => txt.split(s).length - 1;
        return {
          loadedAll,
          hasLegacyTrio: !!art.querySelector('.article-trio'),
          hasNewSub: occ(c.newSub) === 1,
          hasNewRed: occ(c.newRed) === 1,
          hasNewSay: occ(c.newSay) === 1,
          noOldSub: !txt.includes(c.oldSub),
          noOldRed: !txt.includes(c.oldRed),
          noOldSay: !txt.includes(c.oldSay),
          redSynced: (doc(c.id).redline || '').includes(c.newRed),
          saySynced: (doc(c.id).say || '').includes(c.newSay),
          keptTitle: txt.includes(orig.title),
          keptAnswer: occ(orig.answer) === 1,
          overflow1440: document.documentElement.scrollWidth - window.innerWidth
        };
      }, lc);
      assert(
        res.loadedAll && !res.hasLegacyTrio && res.hasNewSub && res.hasNewRed && res.hasNewSay &&
        res.noOldSub && res.noOldRed && res.noOldSay && res.redSynced && res.saySynced &&
        res.keptTitle && res.keptAnswer && res.overflow1440 <= 0,
        `存量知识 KB-${lc.id} 编辑保存与详情页 1:1 校验失败（${JSON.stringify(res)}）`
      );
    }

    // 3. 导入仅预览文档对齐校验（仅元信息 + 摘要卡如有 + 原件预览，无孤儿高亮块）
    const impAlign = await page.evaluate(() => {
      const impDoc = {
        ...structuredClone(doc(101)),
        id: db.next++,
        title: '导入仅预览对齐验证文档',
        contentMode: 'import',
        importInfo: { kind: 'pdf', name: '门店交车规范.pdf', pagesCount: 2 },
        importLead: '重点关注第 2 页验车要求。',
        answer: '本导入文档仅展示原件预览与摘要。',
        redline: '',
        say: '',
        tplData: { batch: '旧字段不应被额外渲染' },
        blocks: [
          freshPage('<p>第 1 页：交车前车辆清洁检查。</p>', '第 1 页'),
          freshPage('<p>第 2 页：随车资料当面核验签收。</p>', '第 2 页')
        ],
        released: null
      };
      db.docs.unshift(impDoc);
      readDoc(impDoc.id);
      const art = document.querySelector('.article');
      const txt = art?.innerText || '';
      return {
        summaryCnt: art.querySelectorAll('.doc-summary-card').length,
        hasLead: !!art.querySelector('.imp-lead-read'),
        hasPages: txt.includes('交车前车辆清洁检查') && txt.includes('随车资料当面核验签收'),
        noLegacyTrio: !art.querySelector('.article-trio'),
        noOrphanWarn: !art.querySelector('.warn'),
        noLegacyTplData: !txt.includes('旧字段不应被额外渲染')
      };
    });
    assert(impAlign.summaryCnt === 1 && impAlign.hasLead && impAlign.hasPages && impAlign.noLegacyTrio && impAlign.noOrphanWarn && impAlign.noLegacyTplData,
      `导入仅预览文档对齐失败（${JSON.stringify(impAlign)}）`);

    // 4. 390×844 移动端详情页零水平溢出校验（新建手工知识 + 存量 KB-101/KB-102/KB-103）
    await page.setViewportSize({ width: 390, height: 844 });
    for (const checkId of [newDocId, 101, 102, 103]) {
      await page.evaluate(id => readDoc(id), checkId);
      await page.waitForSelector('.article');
      const mobOv = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert(mobOv <= 0, `390×844 移动端 KB-${checkId} 详情页水平溢出（+${mobOv}px）`);
    }
    await page.setViewportSize({ width: 1440, height: 900 });

    // 还原快照
    await page.evaluate(() => {
      if (window.__docAlignBackup) {
        db.docs = window.__docAlignBackup.docs;
        db.review = window.__docAlignBackup.review;
        db.next = window.__docAlignBackup.next;
        delete window.__docAlignBackup;
      }
      dirty = false;
      save();
      nav('home');
    });
    pass('DOC-ALIGN', '知识详情页高亮块与新建/编辑页字段 1:1 拉齐（无重复/无孤儿/存量编辑不丢不残留/双视口零溢出）');
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => {
      if (window.__docAlignBackup) {
        db.docs = window.__docAlignBackup.docs;
        db.review = window.__docAlignBackup.review;
        db.next = window.__docAlignBackup.next;
        delete window.__docAlignBackup;
      }
      dirty = false;
      nav('home');
    }).catch(() => {});
    fail('DOC-ALIGN', '知识详情页高亮块与新建/编辑页字段 1:1 拉齐（无重复/无孤儿/存量编辑不丢不残留/双视口零溢出）', e.message);
  }

  // STATS-VIEW: 学情与文章浏览统计体系（省/店/人三级下钻 + 文章阅读明细 + 阅读覆盖闭环）
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    const sv0 = await page.evaluate(() => {
      switchActor('hq'); closeModal(); dirty = false; splitPhone = false; document.body.classList.remove('split-open');
      window.__statsViewBackup = {
        viewLogs: structuredClone(db.viewLogs), signoffs: structuredClone(db.signoffs), signLogs: structuredClone(db.signLogs),
        notices: structuredClone(db.notices), docs: structuredClone(db.docs), recent: structuredClone(db.recent),
        stats: structuredClone(db.stats), enrollments: structuredClone(db.enrollments), projects: structuredClone(db.projects)
      };
      // 1) 省份字段补全 + cityToProvince 映射 + v7→v8 无损迁移兜底
      const pmap = {
        上海: cityToProvince('上海'), 北京: cityToProvince('北京'), 杭州: cityToProvince('杭州'), 宁波: cityToProvince('宁波'),
        深圳: cityToProvince('深圳'), 广州: cityToProvince('广州'), 成都: cityToProvince('成都'), 西安: cityToProvince('西安'),
        苏州: cityToProvince('苏州', '华东'), 南京: cityToProvince('南京'), 天津: cityToProvince('天津')
      };
      const peopleProvinceOk = people.every((p, i) => !!p[5] && p[5] === cityToProvince(p[3], p[4]));
      const storesProvinceOk = storeCatalog().every(s => !!s.province && s.province === cityToProvince(s.city));
      const storeCasesProvinceOk = (db.storeCases || []).every(c => !!c.province);
      const migOld = structuredClone(db);
      delete migOld.schemaVersion; delete migOld.viewLogs; delete migOld.orgProvinceMap;
      migOld.storeCases.forEach(c => delete c.province); migOld.storeCoaching.forEach(c => delete c.province);
      migOld.tasks = { services: ['v7-keep-service'] };
      migOld.serviceLogs = [];
      const bakKey = primaryKey + '.bak.v7', prevBak = localStorage.getItem(bakKey);
      let mig = null;
      try { mig = migrateWorkspace(migOld); } finally { if (prevBak !== null) localStorage.setItem(bakKey, prevBak); else localStorage.removeItem(bakKey); }
      const migParts = { sv: mig.schemaVersion, arr: Array.isArray(mig.viewLogs), len: mig.viewLogs?.length, badCases: (mig.storeCases || []).filter(c => !c.province).map(c => c.id + ':' + c.city), badCoach: (mig.storeCoaching || []).filter(c => !c.province).map(c => c.id + ':' + c.city), org: mig.orgProvinceMap?.['上海静安体验店'], svc: !!(mig.serviceLogs || []).includes('v7-keep-service') };
      const migOk = migParts.sv === 8 && migParts.arr && migParts.len === 0 && migParts.badCases.length === 0 && migParts.badCoach.length === 0 && migParts.org === '上海市' && migParts.svc;
      // 种子台账口径：来源覆盖 5 类 + 零浏览 ≥1 篇 + 低覆盖(<50%) ≥2 篇
      const seedLogs = (db.viewLogs || []).length;
      const seedSources = [...new Set((db.viewLogs || []).map(l => l.source))].sort();
      // 以 initial() 生成的种子台账判定零浏览 / 低覆盖，避免同一轮前置测试新建的文档干扰
      const seedSnap = initial();
      const keepLogs = db.viewLogs;
      let covs = [];
      db.viewLogs = seedSnap.viewLogs;
      try {
        covs = seedSnap.docs.filter(a => valid(a) && !['tech', 'support', 'joint'].includes(scopeOf(a))).map(a => {
          const c = docReadCoverage(a, { actor: 'hq' });
          return { id: a.id, total: c.total, read: c.readCount, rate: c.ratePct, views: c.views };
        });
      } finally { db.viewLogs = keepLogs; }
      const zeroDocs = covs.filter(c => c.views === 0).map(c => c.id);
      const lowDocs = covs.filter(c => c.views > 0 && c.total > 0 && c.rate < 50).map(c => c.id);
      // 2) recordDocView：真实 readDoc 计数、同人同篇同日合并、render 重绘不重复累加、新记录落盘
      switchActor('sales');
      const person = db.person;
      const logsOf = id => (db.viewLogs || []).filter(l => +l.person === +person && +l.docId === +id);
      const beforeRow = statsPeopleRows({ actor: 'hq', range: 'all' }).find(r => r.idx === db.person);
      const beforeOf101 = logsOf(101);
      nav('lib'); readDoc(101, 'AI搜问');
      const afterOpen = logsOf(101);
      const s1 = afterOpen.reduce((s, l) => s + (+l.views || 0), 0), b0 = beforeOf101.reduce((s, l) => s + (+l.views || 0), 0);
      render(true); render(true); render(true);
      const s2 = logsOf(101).reduce((s, l) => s + (+l.views || 0), 0);
      nav('home'); readDoc(101, '学习项目');
      const s3 = logsOf(101).reduce((s, l) => s + (+l.views || 0), 0), recs3 = logsOf(101).length;
      nav('lib'); readDoc(101);
      const latest101 = logsOf(101)[0];
      const afterRow = statsPeopleRows({ actor: 'hq', range: 'all' }).find(r => r.idx === db.person);
      const open121Before = logsOf(121).length;
      const rec121 = recordDocView(121, '首页推荐');
      const rec121b = recordDocView(121, 'AI搜问');
      const open121After = logsOf(121);
      const persisted = (() => { try { const d = JSON.parse(localStorage.getItem(primaryKey) || '{}'); return (d.viewLogs || []).some(l => l.id === rec121.id); } catch { return false; } })();
      // 3) 聚合一致性 + 时间范围联动 + CSV
      const sum = (arr, k) => arr.reduce((s, x) => s + (+x[k] || 0), 0);
      const peAll = statsPeopleRows({ actor: 'hq', range: 'all' }), stAll = statsStoreRows({ actor: 'hq', range: 'all' }), prAll = statsProvinceRows({ actor: 'hq', range: 'all' });
      const pe7 = statsPeopleRows({ actor: 'hq', range: '7d' }), st7 = statsStoreRows({ actor: 'hq', range: '7d' }), pr7 = statsProvinceRows({ actor: 'hq', range: '7d' });
      const pe30 = statsPeopleRows({ actor: 'hq', range: '30d' }), pr30 = statsProvinceRows({ actor: 'hq', range: '30d' });
      const provinceFromStoreOk = prAll.every(p => {
        const ss = stAll.filter(s => s.province === p.province);
        return p.stores === ss.length && p.headcount === sum(ss, 'headcount') && p.readDocsSum === sum(ss, 'readDocsSum') && p.views === sum(ss, 'views') && p.signDone === sum(ss, 'signDone') && p.grad === sum(ss, 'grad');
      });
      const storeFromPersonOk = stAll.every(s => {
        const pp = peAll.filter(r => r.store === s.store);
        return s.headcount === pp.length && s.readDocsSum === sum(pp, 'readDocs') && s.views === sum(pp, 'views') && s.signDone === sum(pp, 'signDone') && s.grad === sum(pp, 'grad') && s.needTrain === pp.filter(r => r.needTrain).length;
      });
      const sumsOk = sum(prAll, 'headcount') === peAll.length && sum(stAll, 'headcount') === peAll.length && sum(prAll, 'readDocsSum') === sum(peAll, 'readDocs') && sum(stAll, 'readDocsSum') === sum(peAll, 'readDocs') && sum(prAll, 'views') === sum(peAll, 'views') && sum(stAll, 'views') === sum(peAll, 'views');
      const rangeOk = sum(prAll, 'views') > sum(pr7, 'views') && sum(pr7, 'views') > 0 && sum(pr7, 'views') <= sum(pr30, 'views') && sum(pr30, 'views') <= sum(prAll, 'views') && pe7.some(r => r.lastAt) && pe7.every(r => !r.lastAt || r.lastAt.slice(0, 10) >= statsRangeCutoff('7d'));
      // D2：buildStatsCsv 内置角色白名单守卫（仅 hq / manager / regional 可导出人员行），此处先切回总部再验 CSV 内容
      switchActor('hq');
      const csvRows = statsPeopleRows({ actor: 'hq', range: 'all' });
      const csv = buildStatsCsv(csvRows);
      const csvEsc = buildStatsCsv([{ ...csvRows[0], name: '陈,晓"测试' }]);
      return {
        pmap, peopleProvinceOk, storesProvinceOk, storeCasesProvinceOk, migOk, migParts,
        seedLogs, seedSources, zeroDocs, lowDocs,
        view: {
          person, b0, s1, s2, s3, recsBefore: beforeOf101.length, recs3, latestSource: latest101?.source, latestVersion: latest101?.docVersion,
          latestAt: latest101?.at || '', rowDeltaViews: afterRow.views - beforeRow.views, rowAfterDocs: afterRow.readDocs,
          open121Before, rec121: rec121 && { ...rec121 }, rec121b: rec121b && { ...rec121b }, open121After: open121After.length, persisted
        },
        agg: { provinces: prAll.map(p => p.province), stores: stAll.map(s => s.store), head: peAll.length, provinceFromStoreOk, storeFromPersonOk, sumsOk, rangeOk, allViews: sum(prAll, 'views'), v7: sum(pr7, 'views'), v30: sum(pr30, 'views'), pe7Cnt: pe7.length, pe30Cnt: pe30.length },
        csv: { bom: csv.charCodeAt(0) === 0xFEFF, head: csv.split('\n')[0], hasName: csv.includes('陈晓'), hasStore: csv.includes('上海静安体验店'), escOk: csvEsc.includes('"陈,晓""测试"') }
      };
    });
    const pv = sv0;
    assert(pv.peopleProvinceOk && pv.storesProvinceOk && pv.storeCasesProvinceOk, `省份字段补全失败（${JSON.stringify({ peopleProvinceOk: pv.peopleProvinceOk, storesProvinceOk: pv.storesProvinceOk, storeCasesProvinceOk: pv.storeCasesProvinceOk })}）`);
    assert(pv.pmap['上海'] === '上海市' && pv.pmap['北京'] === '北京市' && pv.pmap['杭州'] === '浙江省' && pv.pmap['宁波'] === '浙江省' && pv.pmap['深圳'] === '广东省' && pv.pmap['广州'] === '广东省' && pv.pmap['成都'] === '四川省' && pv.pmap['西安'] === '陕西省' && pv.pmap['苏州'] === '江苏省' && pv.pmap['南京'] === '江苏省' && pv.pmap['天津'] === '天津市', `cityToProvince 映射错误（${JSON.stringify(pv.pmap)}）`);
    assert(pv.migOk, `v7→v8 迁移应无损兜底 viewLogs / province / orgProvinceMap（${JSON.stringify(pv.migParts)}）`);
    assert(pv.seedLogs >= 70 && pv.seedSources.length === 5, `种子 viewLogs 不足或来源渠道未覆盖 5 类（${pv.seedLogs} / ${JSON.stringify(pv.seedSources)}）`);
    assert(pv.zeroDocs.length >= 1 && pv.zeroDocs.length <= 2 && pv.lowDocs.length >= 2, `零浏览 / 低覆盖文档数量不符合预期（zero=${JSON.stringify(pv.zeroDocs)}, low=${JSON.stringify(pv.lowDocs)}）`);
    assert(pv.view.s1 === pv.view.b0 + 1, `readDoc 应使同人同篇阅读次数 +1（${JSON.stringify(pv.view)}）`);
    assert(pv.view.s2 === pv.view.s1, `render 重绘不应重复累加（${JSON.stringify(pv.view)}）`);
    assert(pv.view.s3 === pv.view.s2 + 1 && pv.view.recs3 === pv.view.recsBefore, `同人同篇同日应合并为 1 条并累加 views（${JSON.stringify(pv.view)}）`);
    assert(pv.view.latestSource === '知识中心' && pv.view.rowDeltaViews === 3 && pv.view.rowAfterDocs >= 12, `阅读来源 / 统计聚合未联动（${JSON.stringify(pv.view)}）`);
    assert(pv.view.open121Before === 0 && pv.view.open121After === 1 && pv.view.rec121 && pv.view.rec121.views === 1 && pv.view.rec121b.views === 2 && pv.view.rec121b.source === 'AI搜问' && pv.view.rec121b.docVersion && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(pv.view.rec121.at) && pv.view.persisted, `新留痕创建 / 合并 / 落盘失败（${JSON.stringify(pv.view)}）`);
    assert(pv.agg.head === 10 && pv.agg.provinceFromStoreOk && pv.agg.storeFromPersonOk && pv.agg.sumsOk, `省=店=人聚合一致性失败（${JSON.stringify(pv.agg)}）`);
    assert(pv.agg.rangeOk, `7d/30d/all 时间范围联动失败（${JSON.stringify(pv.agg)}）`);
    assert(pv.csv.bom && pv.csv.head.includes('姓名') && pv.csv.head.includes('省份') && pv.csv.head.includes('文章阅读篇数') && pv.csv.hasName && pv.csv.hasStore && pv.csv.escOk, `buildStatsCsv BOM / 表头 / 转义校验失败（${JSON.stringify(pv.csv)}）`);

    // ===== stats 4 Tab UI：切换 / 省→店→人下钻 / 面包屑回退 / 列头排序 / CSV =====
    await page.evaluate(() => { switchActor('hq'); nav('stats'); });
    await page.waitForSelector('.stat-tab-bar');
    const tabLabels = await page.locator('.stat-tab-bar [data-a="statSub"]').allTextContents();
    assert(JSON.stringify(tabLabels) === JSON.stringify(['按省份', '按门店', '按人员', '项目效果走势']), `stats 应收口为 4 个 Tab（actual=${JSON.stringify(tabLabels)}）`);
    const provHead = await page.locator('.stat-table thead').innerText();
    assert(['省份（所属大区）', '门店数', '在岗人数', '必签完成率', '项目结业率', '考核均分', '演练达标率', '人均文章阅读篇数', '待补训人数'].every(t => provHead.includes(t)), `按省份表头缺失（${provHead}）`);
    assert(await page.locator('.stat-table tbody tr.stat-row').count() === 4, '按省份表应展示 4 个省份');
    // 省 → 店下钻
    await page.locator('.stat-table tr.stat-row[data-v="浙江省"]').click();
    await page.waitForTimeout(80);
    const drill1 = await page.evaluate(() => ({ sub: view.statSub, prov: view.statProvince, crumb: document.querySelector('.stat-crumb')?.innerText || '', rows: [...document.querySelectorAll('.stat-table tbody tr.stat-row')].map(r => r.dataset.v), hasCoachBtn: document.querySelectorAll('.stat-coach-btn').length }));
    assert(drill1.sub === 'store' && drill1.prov === '浙江省' && drill1.crumb.includes('全国') && drill1.crumb.includes('浙江省') && drill1.rows.length === 1 && drill1.rows[0] === '杭州滨江交付中心', `省区下钻门店失败（${JSON.stringify(drill1)}）`);
    assert(await page.locator('[data-a="statCrumb"][data-v="root"]').count() === 1, '面包屑应提供一键回退全国');
    await page.locator('[data-a="statCrumb"][data-v="root"]').click();
    await page.waitForTimeout(80);
    assert(await page.locator('.stat-table tbody tr.stat-row').count() === 7, '面包屑回退全国后门店红黑榜应恢复 7 家门店/中心');
    // 店 → 人下钻
    await page.locator('.stat-table tr.stat-row[data-v="上海静安体验店"]').click();
    await page.waitForTimeout(80);
    const drill2 = await page.evaluate(() => ({ sub: view.statSub, prov: view.statProvince, store: view.statStore, crumb: document.querySelector('.stat-crumb')?.innerText || '', names: [...document.querySelectorAll('.stat-table .person-chip')].map(b => b.textContent), head: document.querySelector('.stat-table thead')?.innerText || '' }));
    assert(drill2.sub === 'people' && drill2.prov === '上海市' && drill2.store === '上海静安体验店' && drill2.crumb.includes('全国') && drill2.crumb.includes('上海市') && drill2.crumb.includes('上海静安体验店') && JSON.stringify(drill2.names.slice().sort()) === JSON.stringify(['陈晓', '宋晨', '陆远'].sort()), `门店下钻人员失败（${JSON.stringify(drill2)}）`);
    assert(['姓名 / 岗位', '省 · 店', '岗位就绪度', '必签完成（已签/应签）', '参训项目（结业/参训）', '考核均分', '文章阅读（篇数/次）', '待补训', '最近活跃时间'].every(t => drill2.head.includes(t)), `按人员表头缺失（${drill2.head}）`);
    // 逐级回退：省份面包屑 → 上海市 6 人；全国 → 10 人
    await page.locator('[data-a="statCrumb"][data-v="province"]').click();
    await page.waitForTimeout(80);
    const afterProvCrumb = await page.evaluate(() => ({ store: view.statStore, rows: document.querySelectorAll('.stat-table tr.stat-person-row').length }));
    assert(afterProvCrumb.store === '' && afterProvCrumb.rows === 6, `点击省份面包屑应回退至上海市 6 人（${JSON.stringify(afterProvCrumb)}）`);
    await page.locator('[data-a="statCrumb"][data-v="root"]').click();
    await page.waitForTimeout(80);
    assert(await page.locator('.stat-table tr.stat-person-row').count() === 10, '点击全国面包屑应回退至全员 10 人');
    // 列头排序：按省份在岗人数正 / 倒序切换
    await page.locator('.stat-tab-bar [data-a="statSub"][data-v="province"]').click();
    await page.waitForTimeout(80);
    const sortBtn = page.locator('.stat-table [data-a="statSort"][data-v="province:headcount"]');
    await sortBtn.click();
    await page.waitForTimeout(60);
    const ascOrder = await page.evaluate(() => ({ dir: view.statSort?.dir, arrow: document.querySelector('.stat-table [data-a="statSort"][data-v="province:headcount"]')?.innerText, vals: [...document.querySelectorAll('.stat-table tbody tr.stat-row')].map(r => +r.children[2].innerText) }));
    await page.locator('.stat-table [data-a="statSort"][data-v="province:headcount"]').click();
    await page.waitForTimeout(60);
    const descOrder = await page.evaluate(() => ({ dir: view.statSort?.dir, arrow: document.querySelector('.stat-table [data-a="statSort"][data-v="province:headcount"]')?.innerText, vals: [...document.querySelectorAll('.stat-table tbody tr.stat-row')].map(r => +r.children[2].innerText) }));
    assert(ascOrder.dir === 1 && ascOrder.arrow.includes('↑') && ascOrder.vals[0] <= ascOrder.vals[ascOrder.vals.length - 1] && descOrder.dir === -1 && descOrder.arrow.includes('↓') && descOrder.vals[0] >= descOrder.vals[descOrder.vals.length - 1], `列头排序正 / 倒序切换失败（${JSON.stringify({ ascOrder, descOrder })}）`);
    // 时间范围下拉联动 & 导出 CSV
    await page.selectOption('.stat-range-bar [data-k="statRange"]', '7d');
    await page.waitForTimeout(80);
    const range7Ctrl = await page.evaluate(() => ({ range: view.statRange, note: document.querySelector('.stat-range-bar')?.innerText || '', vals: [...document.querySelectorAll('.stat-table tbody tr.stat-row')].map(r => +r.children[7].innerText.replace(/[^\d.]/g, '')) }));
    assert(range7Ctrl.range === '7d' && /近 7 天/.test(range7Ctrl.note) && /基准日/.test(range7Ctrl.note), `时间范围口径标注缺失（${JSON.stringify(range7Ctrl)}）`);
    await page.evaluate(() => { view.statRange = 'all'; render(true); });
    // 按人员 CSV 导出按钮存在且导出函数返回带 BOM 的真实 CSV
    await page.locator('.stat-tab-bar [data-a="statSub"][data-v="people"]').click();
    await page.waitForTimeout(80);
    assert(await page.locator('[data-a="exportStatsCsv"]').count() === 1, '按人员 Tab 应提供一键导出 CSV');
    const csvExport = await page.evaluate(() => { const c = exportStatsCsv(); return { bom: c.charCodeAt(0) === 0xFEFF, len: c.length, hasName: c.includes('陈晓') }; });
    assert(csvExport.bom && csvExport.len > 100 && csvExport.hasName, `exportStatsCsv 导出内容异常（${JSON.stringify(csvExport)}）`);
    // 雷达仍渲染（U04 兼容） & openPersonModal 文章浏览记录 + 点击跳原文
    assert(await page.locator('.radar-box svg polygon').count() >= 5, '按人员 Tab 应保留 5 维双圈能力雷达');
    await page.locator('[data-a="openPerson"][data-v="0"]').first().click();
    await page.waitForSelector('.modal .person-read-history');
    const personModal = await page.evaluate(() => ({
      rows: document.querySelectorAll('.person-read-table tbody tr').length,
      title: document.querySelector('.modal h3')?.innerText || '',
      firstDoc: document.querySelector('.person-read-table [data-a="openPersonDoc"]')?.dataset.v || '',
      txt: document.querySelector('.person-read-history')?.innerText || ''
    }));
    assert(personModal.rows >= 5 && personModal.firstDoc && /文章浏览记录/.test(personModal.txt) && /KB-/.test(personModal.txt) && /次/.test(personModal.txt), `个人档案文章浏览记录分区缺失（${JSON.stringify(personModal)}）`);
    const firstPersonDocId = await page.evaluate(() => +document.querySelector('.person-read-table [data-a="openPersonDoc"]').dataset.v);
    await page.locator('.person-read-table [data-a="openPersonDoc"]').first().click();
    await page.waitForSelector('.article');
    const afterPersonDoc = await page.evaluate(id => ({
      p: view.p, id: view.id, modal: !!document.querySelector('.modal'),
      hqLog: (db.viewLogs || []).filter(l => +l.person === 10 && +l.docId === +id).reduce((s, l) => s + (+l.views || 0), 0)
    }), firstPersonDocId);
    assert(afterPersonDoc.p === 'detail' && afterPersonDoc.id === firstPersonDocId && !afterPersonDoc.modal && afterPersonDoc.hqLog >= 1, `个人档案文章记录应关闭弹窗并直达原文且实时留痕（${JSON.stringify(afterPersonDoc)}）`);

    // ===== 5 类角色隔离（hq / regional / manager / tech / sales） =====
    const roleIso = await page.evaluate(() => {
      const out = {};
      const staffNames = people.slice(0, 10).map(p => p[0]);
      // hq
      switchActor('hq'); nav('stats');
      out.hq = { tabs: [...document.querySelectorAll('.stat-tab-bar [data-a="statSub"]')].map(b => b.textContent), provinces: [...document.querySelectorAll('.stat-table tbody tr.stat-row')].map(r => r.dataset.v) };
      // regional：仅华东
      switchActor('regional'); nav('stats');
      const regProv = [...document.querySelectorAll('.stat-table tbody tr.stat-row')].map(r => r.dataset.v);
      const regProvOpts = [...document.querySelectorAll('[data-k="statProvince"] option')].map(o => o.value).filter(Boolean);
      switchActor('regional'); nav('stats', { statSub: 'store' });
      const regStoreNames = [...document.querySelectorAll('.stat-table tbody tr.stat-row')].map(r => r.dataset.v);
      switchActor('regional'); nav('stats', { statSub: 'people' });
      const regNames = [...document.querySelectorAll('.stat-table .person-chip')].map(b => b.textContent);
      const regCsv = buildStatsCsv(statsViewModel().peopleRows);
      const regScope = docReadSummary(119, { actor: 'regional' });
      out.regional = { tabs: [...document.querySelectorAll('.stat-tab-bar [data-a="statSub"]')].map(b => b.textContent), regProv, regProvOpts, regStoreNames, regNames, regCsv, regAud: regScope.audience.map(i => people[i][0]), regInRegion: regNames.every(n => ['陈晓', '林悦', '周航', '许工', '宋晨', '陆远', '方舟'].includes(n)) };
      // manager：默认直落按人员并锁定本店
      switchActor('manager'); nav('stats');
      const mgrStoreOpts = [...document.querySelectorAll('[data-k="statStore"] option')].map(o => o.value);
      out.manager = {
        tabs: [...document.querySelectorAll('.stat-tab-bar [data-a="statSub"]')].map(b => b.textContent),
        tabCount: document.querySelectorAll('.stat-tab-bar [data-a="statSub"]').length,
        sub: statsResolveSub(view.statSub, 'manager'),
        names: [...document.querySelectorAll('.stat-table .person-chip')].map(b => b.textContent),
        storeOpts: mgrStoreOpts,
        hasExport: !!document.querySelector('[data-a="exportStatsCsv"]'),
        csv: buildStatsCsv(statsViewModel().peopleRows),
        canOther: guardAction('openPerson', 3), canOwn: guardAction('openPerson', 0),
        aud: docReadSummary(119, { actor: 'manager' }).audience.map(i => people[i][0])
      };
      // tech / support：仅省 / 店聚合，无个人明细
      switchActor('tech'); nav('stats');
      const techMain = document.querySelector('main')?.innerText || '';
      out.tech = { tabs: [...document.querySelectorAll('.stat-tab-bar [data-a="statSub"]')].map(b => b.textContent), leaked: staffNames.filter(n => techMain.includes(n)), hasPersonBtn: !!document.querySelector('[data-a="openPerson"]'), hasExport: !!document.querySelector('[data-a="exportStatsCsv"]'), openPersonGuard: guardAction('openPerson', 0), writeGuard: guardAction('signoffDocUnread', 105), resolvePeople: statsResolveSub('people', 'tech') };
      openPersonModal(0);
      out.tech.modalBlocked = !document.querySelector('.modal');
      closeModal();
      switchActor('support'); nav('stats');
      const supMain = document.querySelector('main')?.innerText || '';
      out.support = { tabs: [...document.querySelectorAll('.stat-tab-bar [data-a="statSub"]')].map(b => b.textContent), leaked: staffNames.filter(n => supMain.includes(n)), writeGuard: guardAction('remindDocUnread', 105) };
      // sales（L4）：不可进后台 stats；learn 仅本人最近阅读
      switchActor('sales'); nav('stats');
      out.sales = { blockedP: view.p };
      nav('learn');
      const card = document.querySelector('.learn-recent-card');
      const cardTitles = [...document.querySelectorAll('.learn-recent-item .learn-recent-title')].map(x => x.textContent);
      const ownRows = personReadHistoryRows(db.person).slice(0, 5).map(r => doc(r.docId)?.title || ('KB-' + r.docId));
      const ownAll = (db.viewLogs || []).filter(l => +l.person === +db.person);
      const otherPersonLogs = (db.viewLogs || []).filter(l => +l.person !== +db.person);
      out.sales.learn = {
        hasCard: !!card && (card.querySelector('h3')?.innerText || '').includes('我最近阅读的知识'),
        cardTitles, ownTitles: ownRows,
        onlyOwn: ownAll.length > 0 && cardTitles.every(t => ownRows.includes(t)) && cardTitles.length <= 5 && !cardTitles.some(t => otherPersonLogs.some(l => { const d = doc(l.docId); return d && d.title === t && !ownAll.some(o => +o.docId === +l.docId); }))
      };
      switchActor('manager'); nav('learn');
      out.sales.mgrLearnTitles = [...document.querySelectorAll('.learn-recent-item .learn-recent-title')].map(x => x.textContent);
      out.sales.mgrOwnTitles = personReadHistoryRows(db.person).slice(0, 5).map(r => doc(r.docId)?.title || ('KB-' + r.docId));
      switchActor('hq');
      return out;
    });
    assert(roleIso.hq.tabs.length === 4 && roleIso.hq.provinces.length === 4, `hq 应看全国 4 省与 4 Tab（${JSON.stringify(roleIso.hq)}）`);
    assert(roleIso.regional.tabs.length === 4 && JSON.stringify(roleIso.regional.regProv.slice().sort()) === JSON.stringify(['上海市', '浙江省'].sort()) && roleIso.regional.regProvOpts.every(p => ['上海市', '浙江省'].includes(p)) && roleIso.regional.regInRegion && !roleIso.regional.regNames.includes('顾宁') && !roleIso.regional.regNames.includes('唐宁') && !roleIso.regional.regCsv.includes('顾宁') && !roleIso.regional.regCsv.includes('唐宁') && roleIso.regional.regAud.every(n => ['陈晓', '周航'].includes(n)), `regional 大区隔离失败（${JSON.stringify(roleIso.regional)}）`);
    assert(roleIso.manager.tabs.length === 2 && JSON.stringify(roleIso.manager.tabs) === JSON.stringify(['按人员', '项目效果走势']) && roleIso.manager.sub === 'people' && JSON.stringify(roleIso.manager.names.slice().sort()) === JSON.stringify(['陈晓', '宋晨', '陆远'].sort()) && roleIso.manager.storeOpts.every(v => v === '' || v === '上海静安体验店') && roleIso.manager.hasExport && roleIso.manager.csv.includes('陈晓') && !roleIso.manager.csv.includes('顾宁') && !roleIso.manager.csv.includes('唐宁') && roleIso.manager.canOther === false && roleIso.manager.canOwn === true && roleIso.manager.aud.every(n => ['陈晓', '宋晨'].includes(n)), `manager 本店锁定隔离失败（${JSON.stringify(roleIso.manager)}）`);
    assert(JSON.stringify(roleIso.tech.tabs) === JSON.stringify(['按省份', '按门店']) && roleIso.tech.leaked.length === 0 && !roleIso.tech.hasPersonBtn && !roleIso.tech.hasExport && roleIso.tech.openPersonGuard === false && roleIso.tech.writeGuard === false && roleIso.tech.modalBlocked && roleIso.tech.resolvePeople === 'province', `tech 公开聚合隔离失败（${JSON.stringify(roleIso.tech)}）`);
    assert(JSON.stringify(roleIso.support.tabs) === JSON.stringify(['按省份', '按门店']) && roleIso.support.leaked.length === 0 && roleIso.support.writeGuard === false, `support 公开聚合隔离失败（${JSON.stringify(roleIso.support)}）`);
    assert(roleIso.sales.blockedP === 'home' && roleIso.sales.learn.hasCard && roleIso.sales.learn.onlyOwn && JSON.stringify(roleIso.sales.mgrLearnTitles) === JSON.stringify(roleIso.sales.mgrOwnTitles), `L4 stats 拦截 / learn 本人最近阅读隔离失败（${JSON.stringify(roleIso.sales)}）`);

    // ===== manage 阅读覆盖列 / 沉睡 & 低覆盖筛选 / 单篇 4 视图抽屉 / CSV / 必签催读闭环 =====
    await page.evaluate(() => { switchActor('hq'); nav('manage'); });
    await page.waitForSelector('.read-filter-bar');
    const mgManage = await page.evaluate(() => ({ head: document.querySelector('.cms-table thead')?.innerText || '', chips: [...document.querySelectorAll('.read-filter-bar .chip')].map(c => c.textContent), hasWrap: !!document.querySelector('.table-wrap .cms-table'), coverageBtns: document.querySelectorAll('.read-cov-btn').length }));
    assert(['阅读覆盖'].every(t => mgManage.head.includes(t)) && mgManage.hasWrap && mgManage.coverageBtns > 0, `manage 阅读覆盖列缺失（${JSON.stringify(mgManage)}）`);
    assert(JSON.stringify(mgManage.chips) === JSON.stringify(['全部', '零浏览沉睡文档', '低覆盖(<50%)']), `阅读覆盖筛选芯片缺失（${JSON.stringify(mgManage.chips)}）`);
    await page.locator('.read-filter-bar [data-a="mgReadFilter"][data-v="zero"]').click();
    await page.waitForTimeout(80);
    const zeroFilter = await page.evaluate(() => ({ rows: [...document.querySelectorAll('.cms-table tbody tr')].map(r => r.innerText), covTxt: [...document.querySelectorAll('.read-cov-cell')].map(c => c.innerText) }));
    assert(zeroFilter.rows.length === 2 && zeroFilter.covTxt.every(t => t.includes('零浏览')) && zeroFilter.rows.some(t => t.includes('KB-107')) && zeroFilter.rows.some(t => t.includes('KB-121')), `零浏览沉睡文档筛选未真实命中（${JSON.stringify(zeroFilter)}）`);
    await page.locator('.read-filter-bar [data-a="mgReadFilter"][data-v="low"]').click();
    await page.waitForTimeout(80);
    const lowFilter = await page.evaluate(() => ({ rows: [...document.querySelectorAll('.cms-table tbody tr')].map(r => r.innerText), covTxt: [...document.querySelectorAll('.read-cov-cell')].map(c => c.innerText) }));
    assert(lowFilter.rows.length === 3 && lowFilter.covTxt.every(t => t.includes('低覆盖 <50%')) && ['KB-105', 'KB-119', 'KB-120'].every(id => lowFilter.rows.some(t => t.includes(id))), `低覆盖(<50%)筛选未真实命中（${JSON.stringify(lowFilter)}）`);
    await page.locator('.read-filter-bar [data-a="mgReadFilter"][data-v="全部"]').click();
    await page.waitForTimeout(80);
    // 打开单篇阅读明细抽屉（KB-105）
    await page.evaluate(() => openDocReadDrawer(105));
    await page.waitForSelector('.modal .doc-read-kpis');
    const drawer0 = await page.evaluate(() => ({
      kpis: [...document.querySelectorAll('.doc-read-kpis section')].map(s => s.innerText.replace(/\n/g, ' ')),
      src: document.querySelector('.doc-read-sources-card')?.innerText || '',
      views: [...document.querySelectorAll('.doc-read-tabs-bar [data-a="docReadView"]')].map(b => b.textContent),
      tableRows: document.querySelectorAll('.doc-read-table tbody tr').length,
      inTableWrap: !!document.querySelector('.doc-read-view .table-wrap .doc-read-table'),
      hasFilters: ['docReadProvince', 'docReadStore', 'docReadPos'].every(k => !!document.querySelector(`.modal [data-k="${k}"]`)) && !!document.querySelector('.modal form[data-f="docReadSearch"]'),
      hasExport: !!document.querySelector('.modal [data-a="exportDocReadCsv"]')
    }));
    assert(drawer0.kpis[0].includes('应覆盖人数 4') && drawer0.kpis[1].includes('已读人数 1') && drawer0.kpis[2].includes('25%') && drawer0.kpis[3].includes('累计浏览次 1'), `阅读明细 KPI 口径异常（${JSON.stringify(drawer0.kpis)}）`);
    assert(['AI搜问', '知识中心', '定向必签', '学习项目', '首页推荐'].every(s => drawer0.src.includes(s)) && drawer0.views.length === 4 && drawer0.tableRows >= 2 && drawer0.inTableWrap && drawer0.hasFilters && drawer0.hasExport, `阅读明细抽屉结构 / 筛选 / 来源分布缺失（${JSON.stringify(drawer0)}）`);
    // 4 视图切换 + 省/店/岗位筛选联动
    await page.locator('.modal [data-a="docReadView"][data-v="store"]').click();
    await page.waitForTimeout(50);
    const drStore = await page.evaluate(() => ({ rows: document.querySelectorAll('.doc-read-table tbody tr').length, txt: document.querySelector('.doc-read-view')?.innerText || '' }));
    assert(drStore.rows >= 2 && drStore.txt.includes('上海静安体验店') && drStore.txt.includes('北京朝阳合生汇店'), `抽屉按门店汇总视图异常（${JSON.stringify(drStore)}）`);
    await page.locator('.modal [data-a="docReadView"][data-v="read"]').click();
    await page.waitForTimeout(50);
    const drRead = await page.evaluate(() => document.querySelector('.doc-read-view')?.innerText || '');
    assert(drRead.includes('宋晨') && drRead.includes('知识中心'), `抽屉已读人员明细异常（${drRead}）`);
    await page.locator('.modal [data-a="docReadView"][data-v="unread"]').click();
    await page.waitForTimeout(50);
    const drUnread = await page.evaluate(() => ({ txt: document.querySelector('.doc-read-view')?.innerText || '', rows: document.querySelectorAll('.doc-read-table tbody tr').length, hasSign: !!document.querySelector('.modal [data-a="signoffDocUnread"]'), hasRemind: !!document.querySelector('.modal [data-a="remindDocUnread"]') }));
    assert(drUnread.rows === 3 && ['陈晓', '周航', '顾宁'].every(n => drUnread.txt.includes(n)) && drUnread.hasSign && drUnread.hasRemind, `抽屉未读人员名单 / 闭环按钮异常（${JSON.stringify(drUnread)}）`);
    // 筛选：省份=北京市 → 未读仅顾宁且 KPI 应覆盖 1 人；再重置全部
    await page.selectOption('.modal [data-k="docReadProvince"]', '北京市');
    await page.waitForTimeout(80);
    const drFiltered = await page.evaluate(() => ({ kpi0: document.querySelector('.doc-read-kpis section')?.innerText.replace(/\n/g, ' '), rows: document.querySelectorAll('.doc-read-table tbody tr').length, txt: document.querySelector('.doc-read-view')?.innerText || '' }));
    assert(drFiltered.kpi0.includes('应覆盖人数 1') && drFiltered.rows === 1 && drFiltered.txt.includes('顾宁') && !drFiltered.txt.includes('陈晓'), `抽屉省份筛选联动失败（${JSON.stringify(drFiltered)}）`);
    await page.selectOption('.modal [data-k="docReadProvince"]', '全部');
    await page.waitForTimeout(80);
    // 抽屉 CSV（省 / 未读）BOM + 转义
    const docCsv = await page.evaluate(() => {
      const s = docReadSummary(105);
      const c1 = buildDocReadCsv('province', s), c2 = buildDocReadCsv('unread', s), c3 = buildDocReadCsv('store', s), c4 = buildDocReadCsv('read', s);
      const esc = buildDocReadCsv('unread', { unreadRows: [{ name: '陈,晓"测试', pos: '零售顾问', province: '上海市', region: '华东', store: '上海静安体验店', city: '上海', lastActive: '' }] });
      const exported = exportDocReadCsv(105);
      return { b1: c1.charCodeAt(0) === 0xFEFF, b2: c2.charCodeAt(0) === 0xFEFF, h1: c1.split('\n')[0], h2: c2.split('\n')[0], hasProv: c1.includes('上海市') && c1.includes('北京市') && c1.includes('33%'), hasUnread: c2.includes('陈晓') && c2.includes('未读'), hasStore: c3.includes('上海静安体验店'), hasRead: c4.includes('宋晨'), escOk: esc.includes('"陈,晓""测试"'), exportedBom: exported.charCodeAt(0) === 0xFEFF };
    });
    assert(docCsv.b1 && docCsv.b2 && docCsv.h1.includes('省份') && docCsv.h2.includes('姓名') && docCsv.hasProv && docCsv.hasUnread && docCsv.hasStore && docCsv.hasRead && docCsv.escOk && docCsv.exportedBom, `buildDocReadCsv / 导出 CSV 校验失败（${JSON.stringify(docCsv)}）`);
    // 闭环动作：对未读人员发起定向必签（真实写入 + 防重复）→ 催读提醒（真实写入 + 防重复）
    const beforeAct = await page.evaluate(() => ({ signoffs: db.signoffs.length, notices: db.notices.length, logs: db.signLogs.length }));
    await page.locator('.modal [data-a="signoffDocUnread"]').click();
    await page.waitForTimeout(100);
    const afterSign1 = await page.evaluate(() => {
      const sg = db.signoffs[0];
      return {
        len: db.signoffs.length, sg: sg && { id: sg.id, kbId: sg.kbId, personIds: sg.personIds, positions: sg.positions, title: sg.title, due: sg.due, source: sg.source },
        targets: sg ? signProgress(sg).targets.map(t => t.name) : [],
        notices: db.notices.filter(n => n.kind === 'doc_signoff' && n.signId === sg?.id).map(n => n.recipient).sort(),
        msg: document.querySelector('.doc-read-result')?.innerText || ''
      };
    });
    assert(afterSign1.len === beforeAct.signoffs + 1 && afterSign1.sg && afterSign1.sg.kbId === 105 && JSON.stringify(afterSign1.sg.personIds) === JSON.stringify([0, 2, 3]) && afterSign1.sg.positions.includes('零售顾问') && JSON.stringify(afterSign1.targets.slice().sort()) === JSON.stringify(['陈晓', '周航', '顾宁'].sort()) && JSON.stringify(afterSign1.notices) === JSON.stringify([0, 2, 3]) && afterSign1.msg.includes('3 位未读人员') && afterSign1.msg.includes('已签跳过 0 人') && afterSign1.msg.includes('已发跳过 0 人'), `未读人员定向必签写入异常（${JSON.stringify(afterSign1)}）`);
    await page.locator('.modal [data-a="signoffDocUnread"]').click();
    await page.waitForTimeout(100);
    const afterSign2 = await page.evaluate(() => ({ len: db.signoffs.length, msg: document.querySelector('.doc-read-result')?.innerText || '', notices: db.notices.filter(n => n.kind === 'doc_signoff').length }));
    assert(afterSign2.len === afterSign1.len && afterSign2.msg.includes('已签 0 人') && afterSign2.msg.includes('已发待签 3 人') && afterSign2.notices === 3, `定向必签防重复创建失败（${JSON.stringify(afterSign2)}）`);
    await page.locator('.modal [data-a="remindDocUnread"]').click();
    await page.waitForTimeout(100);
    const afterRem1 = await page.evaluate(() => ({ n: db.notices.filter(n => n.kind === 'doc_remind' && +n.docId === 105).map(n => n.recipient).sort(), msg: document.querySelector('.doc-read-result')?.innerText || '' }));
    assert(JSON.stringify(afterRem1.n) === JSON.stringify([0, 2, 3]) && afterRem1.msg.includes('3 位未读人员') && afterRem1.msg.includes('已发跳过 0 人'), `催读提醒写入异常（${JSON.stringify(afterRem1)}）`);
    await page.locator('.modal [data-a="remindDocUnread"]').click();
    await page.waitForTimeout(100);
    const afterRem2 = await page.evaluate(() => ({ n: db.notices.filter(n => n.kind === 'doc_remind' && +n.docId === 105).length, msg: document.querySelector('.doc-read-result')?.innerText || '' }));
    assert(afterRem2.n === 3 && afterRem2.msg.includes('已向 0 位') && afterRem2.msg.includes('今日已发跳过 3 人'), `催读提醒防重复发送失败（${JSON.stringify(afterRem2)}）`);
    // 目标人员必签页与消息中心可见 + 已签后跳过已签计数
    const visibleForTarget = await page.evaluate(() => {
      closeModal(); switchActor('sales'); nav('mySignoff');
      const signTxt = document.querySelector('main')?.innerText || '';
      const pendingHas = myPendingSignoffs().some(s => s.kbId === 105 && s.personIds?.includes(db.person));
      nav('inbox');
      const inboxTxt = document.querySelector('main')?.innerText || '';
      const sg = db.signoffs.find(s => s.kbId === 105);
      openSignRead(sg.id); const canConfirm = !!document.querySelector('[data-a="confirmSign"]'); closeModal();
      confirmSign(sg.id);
      const signed = db.signLogs.some(l => l.signId === sg.id && +l.person === db.person);
      return { pendingHas, signTxtHas: signTxt.includes('定向必签'), inboxHas: inboxTxt.includes('催读提醒'), canConfirm, signed };
    });
    assert(visibleForTarget.pendingHas && visibleForTarget.signTxtHas && visibleForTarget.inboxHas && visibleForTarget.canConfirm && visibleForTarget.signed, `未读催办结果在必签 / 消息侧不可见或无法签收（${JSON.stringify(visibleForTarget)}）`);
    const afterSignedSkip = await page.evaluate(() => {
      switchActor('hq'); openDocReadDrawer(105);
      view.docReadView = 'unread'; refreshDocReadDrawer();
      const before = db.signoffs.length;
      const res = signoffDocUnread(105);
      return { res, before, after: db.signoffs.length, msg: view.docReadMsg?.text || '' };
    });
    assert(afterSignedSkip.res.created === 0 && afterSignedSkip.res.skippedSigned === 1 && afterSignedSkip.res.skippedSent === 2 && afterSignedSkip.after === afterSignedSkip.before && afterSignedSkip.msg.includes('已签 1 人') && afterSignedSkip.msg.includes('已发待签 2 人'), `已签 / 已发跳过提示不精准（${JSON.stringify(afterSignedSkip)}）`);
    await page.evaluate(() => closeModal());

    // ===== 多视口：1440×900 / 1280×800+手机分屏 / 390×844 零溢出 & 弹窗不裁切 =====
    const vpChecks = [];
    const measureStatsViewport = async (vw, vh, split) => {
      await page.setViewportSize({ width: vw, height: vh });
      await page.evaluate(s => { closeModal(); dirty = false; splitPhone = !!s; switchActor('hq'); nav('stats'); render(); window.scrollTo(0, 0); }, split);
      await page.waitForTimeout(100);
      for (const tab of ['province', 'store', 'people', 'effect']) {
        await page.evaluate(t => { view.statSub = t; render(true); window.scrollTo(0, 0); }, tab);
        await page.waitForTimeout(60);
        const g = await page.evaluate(() => ({ ov: document.documentElement.scrollWidth - window.innerWidth, mainOv: Math.max(0, (document.querySelector('main')?.scrollWidth || 0) - (document.querySelector('main')?.clientWidth || 0)), wrapOk: !document.querySelector('.stat-table') || !!document.querySelector('.table-wrap .stat-table') }));
        vpChecks.push({ name: `${vw}x${vh}${split ? '+split' : ''} stats:${tab}`, ov: g.ov, mainOv: g.mainOv });
        assert(g.ov <= 0 && g.mainOv <= 0 && g.wrapOk, `${vw}x${vh}${split ? '+split' : ''} stats ${tab} 存在水平溢出或未包裹 .table-wrap（${JSON.stringify(g)}）`);
      }
      // openPersonModal 不裁切 & 不溢出
      await page.evaluate(() => { view.statSub = 'people'; render(true); openPersonModal(0); });
      await page.waitForSelector('.modal .person-read-history');
      const pm = await page.evaluate(() => {
        const m = document.querySelector('.modal'), mb = document.querySelector('.modal-body'), r = m.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, vw: window.innerWidth, vh: window.innerHeight, ov: document.documentElement.scrollWidth - window.innerWidth, bodyOv: mb.scrollWidth - mb.clientWidth, hasHist: !!document.querySelector('.person-read-history') };
      });
      vpChecks.push({ name: `${vw}x${vh}${split ? '+split' : ''} personModal`, ov: pm.ov + pm.bodyOv, left: Math.round(pm.left), right: Math.round(pm.right) });
      assert(pm.ov <= 0 && pm.bodyOv <= 1 && pm.hasHist && pm.left >= -1 && pm.right <= pm.vw + 1 && pm.top >= -1 && pm.bottom <= pm.vh + 1, `${vw}x${vh}${split ? '+split' : ''} 个人能力档案弹窗被裁切或溢出（${JSON.stringify(pm)}）`);
      // manage 列表 & 阅读明细抽屉
      await page.evaluate(() => { closeModal(); nav('manage'); window.scrollTo(0, 0); });
      await page.waitForSelector('.read-cov-btn');
      const mg = await page.evaluate(() => ({ ov: document.documentElement.scrollWidth - window.innerWidth, wrapOk: !!document.querySelector('.table-wrap .cms-table'), covCol: (document.querySelector('.cms-table thead')?.innerText || '').includes('阅读覆盖') }));
      vpChecks.push({ name: `${vw}x${vh}${split ? '+split' : ''} manage`, ov: mg.ov });
      assert(mg.ov <= 0 && mg.wrapOk && mg.covCol, `${vw}x${vh}${split ? '+split' : ''} manage 列表溢出或缺少阅读覆盖列（${JSON.stringify(mg)}）`);
      await page.evaluate(() => openDocReadDrawer(105));
      await page.waitForSelector('.modal .doc-read-kpis');
      for (const dv of ['province', 'store', 'read', 'unread']) {
        await page.locator(`.modal [data-a="docReadView"][data-v="${dv}"]`).click();
        await page.waitForTimeout(50);
        const d = await page.evaluate(() => {
          const m = document.querySelector('.modal'), mb = document.querySelector('.modal-body'), r = m.getBoundingClientRect();
          return { ov: document.documentElement.scrollWidth - window.innerWidth, bodyOv: mb.scrollWidth - mb.clientWidth, left: r.left, right: r.right, top: r.top, bottom: r.bottom, vw: window.innerWidth, vh: window.innerHeight, wrapOk: !document.querySelector('.doc-read-table') || !!document.querySelector('.table-wrap .doc-read-table') };
        });
        vpChecks.push({ name: `${vw}x${vh}${split ? '+split' : ''} drawer:${dv}`, ov: d.ov + Math.max(0, d.bodyOv), right: Math.round(d.right) });
        assert(d.ov <= 0 && d.bodyOv <= 1 && d.left >= -1 && d.right <= d.vw + 1 && d.top >= -1 && d.bottom <= d.vh + 1 && d.wrapOk, `${vw}x${vh}${split ? '+split' : ''} 阅读明细抽屉 ${dv} 被裁切或溢出（${JSON.stringify(d)}）`);
      }
      // learn 最近阅读卡
      await page.evaluate(() => { closeModal(); switchActor('sales'); nav('learn'); window.scrollTo(0, 0); });
      await page.waitForSelector('.learn-recent-card');
      const lr = await page.evaluate(() => ({ ov: document.documentElement.scrollWidth - window.innerWidth, hasCard: !!document.querySelector('.learn-recent-card'), items: document.querySelectorAll('.learn-recent-item').length }));
      vpChecks.push({ name: `${vw}x${vh}${split ? '+split' : ''} learn`, ov: lr.ov });
      assert(lr.ov <= 0 && lr.hasCard && lr.items >= 1, `${vw}x${vh}${split ? '+split' : ''} learn 最近阅读卡溢出或缺失（${JSON.stringify(lr)}）`);
      await page.evaluate(() => { closeModal(); splitPhone = false; document.body.classList.remove('split-open'); switchActor('hq'); nav('home'); window.scrollTo(0, 0); });
    };
    await measureStatsViewport(1440, 900, false);
    await measureStatsViewport(1280, 800, true);
    await measureStatsViewport(390, 844, false);
    await page.setViewportSize({ width: 1440, height: 900 });

    // ===== 盲审缺陷回归（D1–D6 / O4 / O6） =====
    // D1: tech / support 不可越权打开阅读明细抽屉、切换视图或导出；内容管理覆盖率仅纯文本（O5）
    const d1 = await page.evaluate(() => {
      const out = {};
      for (const role of ['tech', 'support']) {
        closeModal();
        switchActor(role);
        const guardDrawer = guardAction('openDocReadDrawer', 105);
        const guardView = guardAction('docReadView', 'unread');
        const guardCsv = guardAction('exportDocReadCsv', 105);
        view.docReadDocId = 0;
        openDocReadDrawer(105);
        const drawerBlocked = !document.querySelector('.modal');
        const csvOut = buildDocReadCsv('unread', docReadSummary(105));
        const csvBlocked = csvOut.charCodeAt(0) === 0xFEFF && csvOut.split('\n').length === 1 && !csvOut.includes('陈晓') && !csvOut.includes('周航') && !csvOut.includes('顾宁');
        nav('manage');
        const drawerBtns = document.querySelectorAll('[data-a="openDocReadDrawer"]').length;
        const plainCov = document.querySelectorAll('.read-cov-cell .read-cov-plain').length;
        out[role] = { guardDrawer, guardView, guardCsv, drawerBlocked, csvBlocked, drawerBtns, plainCov };
      }
      switchActor('hq'); nav('home'); closeModal();
      return out;
    });
    assert(d1.tech.guardDrawer === false && d1.tech.guardView === false && d1.tech.guardCsv === false && d1.tech.drawerBlocked && d1.tech.csvBlocked && d1.tech.drawerBtns === 0 && d1.tech.plainCov > 0, `D1 tech 阅读明细越权防护失败（${JSON.stringify(d1)}）`);
    assert(d1.support.guardDrawer === false && d1.support.guardView === false && d1.support.guardCsv === false && d1.support.drawerBlocked && d1.support.csvBlocked && d1.support.drawerBtns === 0 && d1.support.plainCov > 0, `D1 support 阅读明细越权防护失败（${JSON.stringify(d1)}）`);

    // D2: tech / support 拿不到人员明细且 CSV 仅 BOM + 表头；regional / manager 伪造越权范围参数被钳制（O1）
    const d2 = await page.evaluate(() => {
      const out = {};
      for (const role of ['tech', 'support']) {
        switchActor(role);
        const vm = statsViewModel();
        const fullRows = statsPeopleRows({ actor: 'hq', range: 'all' });
        const csvDirect = buildStatsCsv(fullRows);
        const firstLine = csvDirect.split('\n')[0].replace(/^\uFEFF/, '');
        out[role] = {
          peopleRows: vm.peopleRows.length, allPeople: vm.allPeople.length,
          provinceRows: vm.provinceRows.length, storeRows: vm.storeRows.length,
          csvLines: csvDirect.split('\n').length, bom: csvDirect.charCodeAt(0) === 0xFEFF,
          csvHeaderOk: firstLine.includes('姓名') && firstLine.includes('省份') && firstLine.includes('文章阅读篇数'),
          csvHasPerson: ['陈晓', '周航', '顾宁', '宋晨'].some(n => csvDirect.includes(n)),
          exportGuard: guardAction('exportStatsCsv', 0)
        };
      }
      switchActor('regional');
      const regRows = statsPeopleRows({ actor: 'regional', regionalScope: '全国' });
      const regVm = statsViewModel({ actor: 'regional', regionalScope: '全国' });
      const regStores = statsStoreRows({ actor: 'regional', regionalScope: '全国' });
      out.regionalClamp = {
        rows: regRows.map(r => r.name), allEast: regRows.length > 0 && regRows.every(r => r.region === '华东'),
        noOut: !regRows.some(r => ['顾宁', '唐宁', '林清'].includes(r.name)),
        vmAllEast: regVm.peopleRows.length > 0 && regVm.peopleRows.every(r => r.region === '华东'),
        vmProv: regVm.provinceRows.map(p => p.province).sort(),
        storeAllEast: regStores.length > 0 && regStores.every(s => s.region === '华东')
      };
      switchActor('manager');
      const mgrRows = statsPeopleRows({ actor: 'manager', managerStore: '北京朝阳合生汇店' });
      const mgrVm = statsViewModel({ actor: 'manager', managerStore: '北京朝阳合生汇店' });
      out.managerClamp = {
        rows: mgrRows.map(r => r.name), allOwn: mgrRows.length > 0 && mgrRows.every(r => r.store === managerStore()),
        vmAllOwn: mgrVm.peopleRows.length > 0 && mgrVm.peopleRows.every(r => r.store === managerStore()),
        noOut: !mgrRows.some(r => ['顾宁', '唐宁'].includes(r.name))
      };
      switchActor('hq'); nav('home');
      return out;
    });
    for (const role of ['tech', 'support']) {
      const x = d2[role];
      assert(x.peopleRows === 0 && x.allPeople === 0 && x.provinceRows >= 1 && x.storeRows >= 1 && x.csvLines === 1 && x.bom && x.csvHeaderOk && !x.csvHasPerson && x.exportGuard === false, `D2 ${role} 人员明细越权导出防护失败（${JSON.stringify(x)}）`);
    }
    assert(d2.regionalClamp.allEast && d2.regionalClamp.noOut && d2.regionalClamp.vmAllEast && JSON.stringify(d2.regionalClamp.vmProv) === JSON.stringify(['上海市', '浙江省'].sort()) && d2.regionalClamp.storeAllEast, `D2 regional 伪造 regionalScope 越权钳制失败（${JSON.stringify(d2.regionalClamp)}）`);
    assert(d2.managerClamp.allOwn && d2.managerClamp.vmAllOwn && d2.managerClamp.noOut, `D2 manager 伪造 managerStore 越权钳制失败（${JSON.stringify(d2.managerClamp)}）`);

    // D3: 大区→省份级联（华北大区 + 浙江省残留自动复位、无 0 行假死表、面包屑 / KPI 显示大区名）
    const d3a = await page.evaluate(() => {
      switchActor('hq');
      nav('stats', { statSub: 'store' });
      view.statRegion = '华北大区';
      view.statProvince = '浙江省';
      view.statStore = '上海静安体验店';
      render(true);
      const vm = statsViewModel();
      const out = {
        provinces: vm.provinces.slice(),
        rows: vm.storeRows.map(s => s.store),
        effRegion: vm.filters.region, effProvince: vm.filters.province, effStore: vm.filters.store,
        crumbRoot: document.querySelector('.stat-crumb > div')?.innerText || '',
        kpi: document.querySelector('.kpis')?.innerText || '',
        tableRows: document.querySelectorAll('.stat-table tbody tr.stat-row').length
      };
      view.statRegion = ''; view.statProvince = ''; view.statStore = '';
      render(true);
      return out;
    });
    assert(JSON.stringify(d3a.provinces) === JSON.stringify(['北京市']) && d3a.rows.length > 0 && d3a.effRegion === '华北' && d3a.effProvince === '' && d3a.effStore === '' && d3a.crumbRoot.includes('华北大区') && !d3a.crumbRoot.includes('全国') && d3a.kpi.includes('华北大区') && d3a.tableRows > 0, `D3 大区→省份级联 / 越界复位失败（${JSON.stringify(d3a)}）`);
    await page.evaluate(() => { switchActor('hq'); nav('stats', { statSub: 'store' }); view.statProvince = '浙江省'; view.statStore = '杭州滨江交付中心'; render(true); });
    await page.selectOption('.stat-filters [data-k="statRegion"]', '华北');
    await page.waitForTimeout(80);
    const d3b = await page.evaluate(() => ({
      region: view.statRegion, province: view.statProvince, store: view.statStore,
      rows: [...document.querySelectorAll('.stat-table tbody tr.stat-row')].map(r => r.dataset.v),
      provOpts: [...document.querySelectorAll('.stat-filters [data-k="statProvince"] option')].map(o => o.value).filter(Boolean)
    }));
    assert(d3b.region === '华北' && d3b.province === '' && d3b.store === '' && d3b.rows.length > 0 && d3b.provOpts.includes('北京市') && !d3b.provOpts.includes('浙江省'), `D3 切换大区未清空省份 / 门店残留（${JSON.stringify(d3b)}）`);
    await page.evaluate(() => { view.statRegion = ''; view.statProvince = ''; view.statStore = ''; switchActor('hq'); nav('home'); });

    // D4: sales 在「我的学习」点击「我最近阅读的知识」首项 → 来源记「学习项目」且当日 views 精确 +1 合并
    await page.evaluate(() => { switchActor('sales'); nav('learn'); window.scrollTo(0, 0); });
    await page.waitForSelector('.learn-recent-card .learn-recent-item[data-a="readDocSrc"]');
    const d4Before = await page.evaluate(() => {
      const btn = document.querySelector('.learn-recent-card .learn-recent-item[data-a="readDocSrc"]');
      const docId = +String(btn.dataset.v).split('|')[0];
      const day = today();
      const cur = (db.viewLogs || []).filter(l => +l.person === +db.person && +l.docId === +docId && String(l.at || '').slice(0, 10) === day);
      return { docId, dataV: btn.dataset.v, beforeSum: cur.reduce((s, l) => s + (+l.views || 0), 0), beforeRecs: cur.length, person: db.person };
    });
    await page.locator('.learn-recent-card .learn-recent-item[data-a="readDocSrc"]').first().click();
    await page.waitForSelector('.article');
    const d4After = await page.evaluate(b => {
      const day = today();
      const cur = (db.viewLogs || []).filter(l => +l.person === +b.person && +l.docId === +b.docId && String(l.at || '').slice(0, 10) === day);
      const sum = cur.reduce((s, l) => s + (+l.views || 0), 0);
      return { sum, delta: sum - b.beforeSum, recs: cur.length, recDelta: cur.length - b.beforeRecs, source: cur[0]?.source, viewP: view.p, viewId: view.id };
    }, d4Before);
    assert(d4Before.dataV.endsWith('|学习项目') && d4Before.dataV.split('|')[0] === String(d4Before.docId) && d4After.delta === 1 && d4After.source === '学习项目' && d4After.recDelta === 0 && d4After.viewP === 'detail' && d4After.viewId === d4Before.docId, `D4 学习页最近阅读来源 / 计数异常（${JSON.stringify({ before: d4Before, after: d4After })}）`);

    // D5: manager / regional 在「我的学习」仅可切换本店 / 本大区学员；learnRecentReadsHtml 拒绝渲染范围外人员阅读明细；越界当前学员安全回退
    const d5 = await page.evaluate(() => {
      const out = {};
      switchActor('manager'); nav('learn');
      const mgrOpts = [...document.querySelectorAll('select[data-k="person"] option')].map(o => ({ v: o.value, t: o.textContent }));
      const mgrOutHtml = learnRecentReadsHtml(3);
      const mgrSelfHtml = learnRecentReadsHtml(0);
      out.manager = {
        optCount: mgrOpts.length, opts: mgrOpts.map(o => o.t),
        hasOutside: mgrOpts.some(o => /顾宁|唐宁|林清/.test(o.t)),
        allOwnStore: mgrOpts.length > 0 && mgrOpts.every(o => people[+o.v]?.[2] === managerStore()),
        outHtmlEmpty: mgrOutHtml === '', outHtmlHasName: mgrOutHtml.includes('顾宁'),
        selfHtmlOk: mgrSelfHtml.includes('learn-recent-card') && mgrSelfHtml.includes('learn-recent-item')
      };
      switchActor('regional'); nav('learn');
      const regOpts = [...document.querySelectorAll('select[data-k="person"] option')].map(o => ({ v: o.value, t: o.textContent }));
      const regOutHtml = learnRecentReadsHtml(3);
      out.regional = {
        optCount: regOpts.length, opts: regOpts.map(o => o.t),
        hasOutside: regOpts.some(o => /顾宁|唐宁|林清|总部演示账号/.test(o.t)),
        allInRegion: regOpts.length > 0 && regOpts.every(o => learnerInRegion(+o.v)),
        outHtmlEmpty: regOutHtml === '', outHtmlHasName: regOutHtml.includes('顾宁')
      };
      switchActor('hq'); nav('learn');
      const hqOpts = [...document.querySelectorAll('select[data-k="person"] option')].map(o => o.textContent);
      out.hq = { optCount: hqOpts.length, hasAll: hqOpts.some(t => t.includes('顾宁')) && hqOpts.some(t => t.includes('唐宁')) && hqOpts.some(t => t.includes('林清')) };
      // 越界当前学员安全回退：manager 时若 db.person 为他店人员，进入我的学习应自动回退至本店默认学员
      switchActor('manager');
      const savedPerson = db.person;
      db.person = 3;
      nav('learn');
      out.fallback = { person: db.person, inStore: people[db.person]?.[2] === managerStore(), hasCard: !!document.querySelector('.learn-recent-card') };
      db.person = savedPerson; save();
      switchActor('hq'); nav('home');
      return out;
    });
    assert(d5.manager.optCount === 3 && d5.manager.allOwnStore && !d5.manager.hasOutside && d5.manager.outHtmlEmpty && !d5.manager.outHtmlHasName && d5.manager.selfHtmlOk, `D5 manager 学员范围隔离失败（${JSON.stringify(d5.manager)}）`);
    assert(d5.regional.optCount >= 1 && d5.regional.allInRegion && !d5.regional.hasOutside && d5.regional.outHtmlEmpty && !d5.regional.outHtmlHasName, `D5 regional 学员范围隔离失败（${JSON.stringify(d5.regional)}）`);
    assert(d5.hq.optCount === 12 && d5.hq.hasAll, `D5 hq 学员切换候选异常（${JSON.stringify(d5.hq)}）`);
    assert(d5.fallback.person === 6 && d5.fallback.inStore && d5.fallback.hasCard, `D5 manager 越界当前学员未安全回退（${JSON.stringify(d5.fallback)}）`);

    // R1: 数据视角 regScope × 大区级联：setRegionScope 清空残留 statRegion/Province/Store；regScope 与 statRegion 冲突时越界 fRegion 自动复位为「全部大区」，绝不出现 0 家空表
    await page.evaluate(() => { switchActor('hq'); nav('stats', { statSub: 'store' }); view.statRegion = '华北'; render(true); });
    const r1Pre = await page.evaluate(() => ({ rows: [...document.querySelectorAll('.stat-table tbody tr.stat-row')].map(r => r.dataset.v), region: view.statRegion }));
    await page.evaluate(() => { handle('setRegionScope', '华东'); });
    const r1a = await page.evaluate(() => {
      const vm = statsViewModel();
      return {
        regScope: view.regScope, statRegion: view.statRegion, statProvince: view.statProvince, statStore: view.statStore,
        storeRows: vm.storeRows.map(s => s.store), filters: vm.filters,
        label: statsScopeLabel(vm.actor, vm),
        crumbRoot: document.querySelector('.stat-crumb > div')?.innerText || ''
      };
    });
    assert(r1Pre.rows.length === 2 && r1Pre.region === '华北', `R1 前置：华北筛选应命中 2 家门店（${JSON.stringify(r1Pre)}）`);
    assert(r1a.regScope === '华东' && r1a.statRegion === '' && r1a.statProvince === '' && r1a.statStore === '' && r1a.storeRows.length > 0 && r1a.storeRows.every(s => ['上海静安体验店', '上海浦东服务中心', '杭州滨江交付中心', '华东技术支持中心'].includes(s)) && r1a.filters.region === '全部大区' && r1a.label === '华东大区' && r1a.crumbRoot.includes('华东大区'), `R1 setRegionScope 未清空残留或门店为空（${JSON.stringify(r1a)}）`);
    const r1b = await page.evaluate(() => {
      view.regScope = '华东'; view.statRegion = '华北'; view.statProvince = '北京市'; view.statStore = '北京朝阳合生汇店';
      render(true);
      const vm = statsViewModel();
      const domRows = [...document.querySelectorAll('.stat-table tbody tr.stat-row')].map(r => r.dataset.v);
      const sel = document.querySelector('.stat-filters [data-k="statRegion"]');
      const selVal = sel ? sel.value : '';
      const selOpts = sel ? [...sel.options].map(o => o.value) : [];
      return {
        storeRows: vm.storeRows.map(s => s.store), domRows, provinces: vm.provinces.slice(),
        filters: vm.filters, label: statsScopeLabel(vm.actor, vm),
        crumbRoot: document.querySelector('.stat-crumb > div')?.innerText || '',
        kpi: document.querySelector('.kpis')?.innerText || '', selVal, selOpts
      };
    });
    assert(r1b.storeRows.length > 0 && JSON.stringify(r1b.domRows) === JSON.stringify(r1b.storeRows) && r1b.storeRows.every(s => ['上海静安体验店', '上海浦东服务中心', '杭州滨江交付中心', '华东技术支持中心'].includes(s)) && r1b.filters.region === '全部大区' && r1b.filters.province === '' && r1b.filters.store === '' && JSON.stringify(r1b.provinces.slice().sort()) === JSON.stringify(['上海市', '浙江省'].sort()) && r1b.label === '华东大区' && r1b.crumbRoot.includes('华东大区') && r1b.kpi.includes('华东大区') && r1b.selVal === '全部大区' && r1b.selOpts.includes('华东') && !r1b.selOpts.includes('华北'), `R1 regScope 与 statRegion 冲突态未复位（${JSON.stringify(r1b)}）`);
    await page.evaluate(() => { view.regScope = ''; view.statRegion = ''; view.statProvince = ''; view.statStore = ''; switchActor('hq'); nav('home'); });

    // R2: learnRecentReadsHtml 去掉管理角色自豁免：manager / regional 强改 db.person=3 后直调 learnRecentReadsHtml(3) 与 learnRecentReadsHtml() 均返回空；合法范围仍正常
    const r2 = await page.evaluate(() => {
      const out = {};
      switchActor('manager');
      const savedMgr = db.person;
      db.person = 3;
      const mgrDirect = learnRecentReadsHtml(3), mgrDefault = learnRecentReadsHtml();
      db.person = savedMgr; save();
      out.manager = { directEmpty: mgrDirect === '', defaultEmpty: mgrDefault === '', directLen: mgrDirect.length, defaultLen: mgrDefault.length };
      switchActor('regional');
      const savedReg = db.person;
      db.person = 3;
      const regDirect = learnRecentReadsHtml(3), regDefault = learnRecentReadsHtml();
      db.person = savedReg; save();
      out.regional = { directEmpty: regDirect === '', defaultEmpty: regDefault === '', directLen: regDirect.length, defaultLen: regDefault.length };
      switchActor('manager');
      out.managerOwnOk = learnRecentReadsHtml().includes('learn-recent-card');
      out.managerSameStoreOk = learnRecentReadsHtml(0).includes('learn-recent-card');
      switchActor('regional');
      out.regionalOwnOk = learnRecentReadsHtml().includes('learn-recent-card');
      switchActor('hq'); nav('home');
      return out;
    });
    assert(r2.manager.directEmpty && r2.manager.defaultEmpty && r2.regional.directEmpty && r2.regional.defaultEmpty && r2.managerOwnOk && r2.managerSameStoreOk && r2.regionalOwnOk, `R2 learnRecentReadsHtml 授权校验失败（${JSON.stringify(r2)}）`);

    // O4: 非生效文档（模拟过期）覆盖率单元格纯文本 —、不可点，且阅读明细抽屉拒绝打开
    const o4 = await page.evaluate(() => {
      switchActor('hq'); nav('manage');
      const a = doc(105);
      const prevEnd = a.end;
      a.end = '2020-01-01';
      view.words = 'KB-105'; view.mgPg = 1;
      render(true);
      const row = [...document.querySelectorAll('.cms-table tbody tr')].find(tr => tr.innerText.includes('KB-105'));
      const cell = row?.querySelector('.read-cov-cell');
      const hasBtn = !!cell?.querySelector('[data-a="openDocReadDrawer"]');
      const txt = cell?.innerText || '';
      closeModal(); view.docReadDocId = 0;
      openDocReadDrawer(105);
      const drawerBlocked = !document.querySelector('.modal');
      a.end = prevEnd; view.words = ''; view.mgPg = 1;
      render(true);
      return { hasBtn, txt, drawerBlocked };
    });
    assert(o4.hasBtn === false && o4.txt.includes('—') && o4.drawerBlocked, `O4 非生效文档覆盖率单元格应纯文本且抽屉不可打开（${JSON.stringify(o4)}）`);

    // O6: 脏 docId 浏览记录兜底，严禁渲染 KB-NaN
    const o6 = await page.evaluate(() => {
      switchActor('hq');
      const dirty = { id: 'VL-DIRTY', person: db.person, docId: 'bad-id', docVersion: '1.0', at: today() + ' 00:00', source: '知识中心', views: 1 };
      db.viewLogs.unshift(dirty);
      let html = '', lhtml = '';
      try {
        html = personReadHistoryHtml(db.person);
        lhtml = learnRecentReadsHtml(db.person);
      } finally {
        db.viewLogs = db.viewLogs.filter(l => l !== dirty);
      }
      return { hasNaN: /KB-NaN/.test(html + lhtml), hasFallback: html.includes('KB-未编号') };
    });
    assert(!o6.hasNaN && o6.hasFallback, `O6 脏 docId 兜底失败（${JSON.stringify(o6)}）`);

    // D6: 390×844 内容管理「更多新建」下拉浮层完整可见、不裁切、无水平溢出
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => { closeModal(); switchActor('hq'); nav('manage'); window.scrollTo(0, 0); });
    await page.waitForSelector('[data-a="toggleCreateDd"]');
    await page.locator('[data-a="toggleCreateDd"]').click();
    await page.waitForTimeout(100);
    const d6 = await page.evaluate(() => {
      const pop = document.querySelector('.create-dd-pop');
      if (!pop) return { noPop: true };
      const r = pop.getBoundingClientRect();
      const items = [...pop.querySelectorAll('button')].map(b => {
        const br = b.getBoundingClientRect();
        const el = document.elementFromPoint(br.left + br.width / 2, br.top + br.height / 2);
        return { txt: b.innerText.trim(), left: br.left, right: br.right, hitSelf: el === b || (el && b.contains(el)) };
      });
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, vw: window.innerWidth, vh: window.innerHeight, ov: document.documentElement.scrollWidth - window.innerWidth, items };
    });
    assert(d6 && !d6.noPop && d6.left >= 0 && d6.right <= d6.vw && d6.top >= 0 && d6.bottom <= d6.vh && d6.ov <= 0 && d6.items.length === 3 && d6.items.every(i => i.left >= 0 && i.right <= d6.vw && i.hitSelf && /导入文件|批量导入|快速录 QA/.test(i.txt)), `D6 390×844 更多新建下拉裁切 / 遮挡（${JSON.stringify(d6)}）`);
    await page.evaluate(() => { view.createDdOpen = false; closeModal(); switchActor('hq'); nav('home'); window.scrollTo(0, 0); });
    await page.setViewportSize({ width: 1440, height: 900 });

    // 还原快照
    await page.evaluate(() => {
      const b = window.__statsViewBackup;
      if (b) {
        db.viewLogs = b.viewLogs; db.signoffs = b.signoffs; db.signLogs = b.signLogs; db.notices = b.notices; db.docs = b.docs;
        db.recent = b.recent; db.stats = b.stats; db.enrollments = b.enrollments; db.projects = b.projects;
        delete window.__statsViewBackup;
      }
      splitPhone = false; document.body.classList.remove('split-open'); closeModal(); switchActor('hq'); nav('home');
    });
    pass('STATS-VIEW', '学情与文章浏览统计体系（省/店/人三级下钻 + 阅读明细抽屉 + 5 角色隔离 + 三视口零溢出）', `logs=${pv.seedLogs}, zero=${pv.zeroDocs.join('/')}, low=${pv.lowDocs.join('/')}, vp=${vpChecks.length}`);
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => {
      const b = window.__statsViewBackup;
      if (b) {
        db.viewLogs = b.viewLogs; db.signoffs = b.signoffs; db.signLogs = b.signLogs; db.notices = b.notices; db.docs = b.docs;
        db.recent = b.recent; db.stats = b.stats; db.enrollments = b.enrollments; db.projects = b.projects;
        delete window.__statsViewBackup;
      }
      splitPhone = false; document.body.classList.remove('split-open'); closeModal(); switchActor('hq'); nav('home');
    }).catch(() => {});
    fail('STATS-VIEW', '学情与文章浏览统计体系（省/店/人三级下钻 + 文章阅读明细 + 阅读覆盖闭环）', e.message);
  }

  // CLASS-ASSIGN: 学习项目 · 报名任务：先报名后分班全流程完善（0班次建项 / 管理班次 / 预分班 / 批量分班 / 视图验收）
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    const caErrBase = errors.length;
    await page.evaluate(() => {
      dirty = false; pfDraft = null; projExamState = null; closeModal(); switchActor('hq');
      window.__classAssignBackup = structuredClone({
        projects: db.projects, enrollments: db.enrollments, notices: db.notices,
        projectTemplates: db.projectTemplates, tasks: db.tasks || [], revision: db.revision
      });
      view.enBatchSel = []; view.enBatchProj = '';
    });

    // 1. 0 班次建项（先收报名，后按人数建班）+ 文案修正 + 编辑回填不静默补默认班
    await page.evaluate(() => { switchActor('hq'); openProjectForm(); });
    await page.waitForSelector('.pf-tile');
    const signupPos = await page.evaluate(() => {
      const nodes = pfDraft.modules[0].nodes;
      const ni = nodes.findIndex(n => n.k === 'signup');
      pfDraft.openTile = [0, ni]; render(true);
      return { mi: 0, ni };
    });
    await page.waitForSelector('[data-pf-node$="classPlanMode"]');
    const defaultCopy = await page.locator('.pf-node-drawer').innerText();
    assert(defaultCopy.includes('发布时同步开放班次与签到（不勾选则先收报名与审批，管理端可先建班与预分班，待一键开班后统一通知并开放签到）'), 'classPub 误导文案未修正');
    await page.selectOption('[data-pf-node$="classPlanMode"]', 'after_signup');
    await page.waitForTimeout(100);
    const afterMode = await page.evaluate(() => {
      const n = pfOfflineNode();
      const cb = document.querySelector('.pf-node-drawer input[data-pf-node$="classPub"]');
      return {
        mode: n.classPlanMode, text: n.classesText, pub: n.classPub,
        textareaCount: document.querySelectorAll('.pf-node-drawer textarea[data-pf-node$="classesText"]').length,
        cb: cb ? { checked: cb.checked, disabled: cb.disabled } : null,
        drawerTxt: document.querySelector('.pf-node-drawer')?.innerText || ''
      };
    });
    assert(afterMode.mode === 'after_signup' && afterMode.text === '' && afterMode.pub === false && afterMode.textareaCount === 0 && afterMode.cb && afterMode.cb.checked === false && afterMode.cb.disabled === true,
      `选择 after_signup 应隐藏/清空班次并自动取消勾选 classPub（${JSON.stringify(afterMode)}）`);
    assert(afterMode.drawerTxt.includes('发布后学员即可报名、管理端先审批，收齐名单后在「报名审批与候补」台按实际人数新建班次并批量分班，最后一键开班通知学员。'), 'after_signup 引导说明文案缺失');
    await page.fill('[name=pf_name]', 'CLASS-ASSIGN先报名后建班验证营');
    await page.selectOption(`[data-pf-node="0:${signupPos.ni}:signup"]`, '报名制');
    await page.waitForTimeout(80);
    await page.evaluate(() => submitProjectForm());
    await page.waitForTimeout(160);
    const created = await page.evaluate(() => {
      const p = db.projects.find(x => x.name === 'CLASS-ASSIGN先报名后建班验证营');
      return p ? { id: p.id, classes: [...p.classes], classPub: p.classPub, hasOffline: p.hasOffline, classPlanMode: p.classPlanMode, classCaps: p.classCaps, nodeMode: p.nodeConfig?.classPlanMode, nodeCaps: p.nodeConfig?.classCaps, signup: p.signup, approver: p.approver } : null;
    });
    assert(created && Array.isArray(created.classes) && created.classes.length === 0 && created.classPub === false && created.hasOffline === true && created.classPlanMode === 'after_signup' && created.nodeMode === 'after_signup' && created.signup === '报名制' && JSON.stringify(created.classCaps) === '{}' && JSON.stringify(created.nodeCaps) === '{}',
      `0 班次建项落盘应为 classes:[] / classPub:false / after_signup（${JSON.stringify(created)}）`);
    const caPid = created.id;
    await page.evaluate(id => openProjectForm({ editId: id }), caPid);
    await page.waitForTimeout(100);
    const editInit = await page.evaluate(() => { const n = pfOfflineNode(); return { mode: n.classPlanMode, text: n.classesText, pub: n.classPub }; });
    assert(editInit.mode === 'after_signup' && editInit.text === '' && editInit.pub === false, `编辑回填应保持 after_signup 且 classesText===''（${JSON.stringify(editInit)}）`);
    await page.evaluate(() => submitProjectForm());
    await page.waitForTimeout(140);
    const reSaved = await page.evaluate(id => { const p = db.projects.find(x => x.id === id); return { classes: [...p.classes], classPub: p.classPub }; }, caPid);
    assert(Array.isArray(reSaved.classes) && reSaved.classes.length === 0 && reSaved.classPub === false, `编辑保存不得静默补回默认班次（${JSON.stringify(reSaved)}）`);

    // 2. classPub:false && classes:[] 学员正常报名 + 管理员审批 + 双端文案
    const enroll0 = await page.evaluate(id => {
      switchActor('sales'); db.person = 0; save();
      enrollProject(id);
      const e = db.enrollments.find(x => x.projId === id && x.person === 0 && x.status !== '已取消');
      return e ? { id: e.id, status: e.status } : null;
    }, caPid);
    assert(enroll0 && enroll0.status === '待审批', `0 班次且 classPub:false 时学员应可正常报名（${JSON.stringify(enroll0)}）`);
    const caE0 = enroll0.id;
    const approve0 = await page.evaluate(({ pid, eid }) => {
      switchActor('hq');
      const p = db.projects.find(x => x.id === pid), e = db.enrollments.find(x => x.id === eid);
      enrollmentChange(eid, 'ok');
      const status = e.status;
      switchActor('sales'); db.person = 0; save();
      const learnerTxt = learnerEnrollment(e, p);
      switchActor('hq');
      nav('projects', { sub: 'approve', prjFilter: pid });
      const row = document.querySelector(`.approve-table tr[data-proj-id="${pid}"]`);
      return { status, learnerTxt, rowTxt: row?.innerText || '', ov: document.querySelector('.cls-overview')?.innerText || '' };
    }, { pid: caPid, eid: caE0 });
    assert(approve0.status === '已通过', `管理员应可审批通过 0 班次项目报名（${approve0.status}）`);
    assert(approve0.rowTxt.includes('已通过 · 待建班/分班'), `管理端未分班文案应为 已通过 · 待建班/分班（${approve0.rowTxt}）`);
    assert(approve0.ov.includes('0 班次待建班') && approve0.ov.includes('管理班次'), `审批台概览条缺少 0 班次引导/管理班次入口（${approve0.ov}）`);
    assert(approve0.learnerTxt.includes('已通过 · 待分班') && !approve0.learnerTxt.includes('signInProj'), `学员端 classPub:false 未分班文案/签到露出异常（${approve0.learnerTxt}）`);

    // 3. 管理班次：新建 2+ 班次（含容量）、重命名迁移、容量拦截、删空班/拦截删非空班
    await page.evaluate(pid => manageClassesModal(pid), caPid);
    await page.waitForSelector('.modal .cls-manage');
    const manage0Txt = await page.locator('.modal').innerText();
    assert(manage0Txt.includes('0 班次待建班') && manage0Txt.includes('当前 0 班次'), '管理班次弹窗缺少 0 班次引导态');
    for (const [name, cap] of [['华东 1 班', '2'], ['华北 1 班', '1'], ['备用班', '2'], ['空班待删', '']]) {
      await page.fill('.modal form[data-f="classAdd"] input[name="name"]', name);
      await page.fill('.modal form[data-f="classAdd"] input[name="cap"]', cap);
      await page.click('.modal form[data-f="classAdd"] button.primary');
      await page.waitForTimeout(120);
    }
    const classesAdded = await page.evaluate(pid => {
      const p = db.projects.find(x => x.id === pid);
      return { classes: [...p.classes], caps: { ...p.classCaps }, nodeCaps: { ...(p.nodeConfig?.classCaps || {}) } };
    }, caPid);
    assert(JSON.stringify(classesAdded.classes) === JSON.stringify(['华东 1 班', '华北 1 班', '备用班', '空班待删']) && classesAdded.caps['华东 1 班'] === 2 && classesAdded.caps['华北 1 班'] === 1 && classesAdded.caps['备用班'] === 2 && !('空班待删' in classesAdded.caps) && classesAdded.nodeCaps['华东 1 班'] === 2,
      `管理班次新建/容量落盘异常（${JSON.stringify(classesAdded)}）`);
    // 新增 2 名已通过学员，后续测试预分班 / 改名迁移 / 批量分班
    await page.evaluate(pid => {
      const mk = (id, person, name, pos, city) => ({ id, projId: pid, person, name, pos, city, status: '已通过', cls: '', signed: false, score: null, grad: false, at: today(), actions: [] });
      db.enrollments.unshift(mk('EN-CA-LY', 1, '林悦', '零售顾问', '杭州'), mk('EN-CA-GN', 3, '顾宁', '零售顾问', '北京'), mk('EN-CA-ZZ', 8, '周舟', '零售顾问', '成都'));
      save();
    }, caPid);
    const preAssign = await page.evaluate(({ pid, e0 }) => {
      closeModal(); switchActor('hq');
      const p = db.projects.find(x => x.id === pid), e = db.enrollments.find(x => x.id === e0);
      const logB = (p.log || []).length, actB = (e.actions || []).length;
      enrollmentChange(e0, 'assign', '华东 1 班');
      const logD1 = (p.log || []).length - logB, actD1 = (e.actions || []).length - actB;
      enrollmentChange('EN-CA-LY', 'assign', '华东 1 班');
      const eLy = db.enrollments.find(x => x.id === 'EN-CA-LY'), eGu = db.enrollments.find(x => x.id === 'EN-CA-GN');
      const logBeforeFull = (p.log || []).length;
      enrollmentChange('EN-CA-GN', 'assign', '华东 1 班'); // cap2 已满
      const fullAssign = { cls: eGu.cls, logKept: (p.log || []).length === logBeforeFull, toast: document.getElementById('toast')?.textContent || '' };
      const e0n = db.enrollments.find(x => x.id === e0);
      const allowAdminSign = enrollmentAllowed(e0n, p, 'adminSign');
      const allowGrade = enrollmentAllowed(e0n, p, 'grade');
      const signedB = e0n.signed, logAS = (p.log || []).length;
      enrollmentChange(e0, 'adminSign');
      const adminSignBlocked = !e0n.signed && (p.log || []).length === logAS;
      e0n.signed = true;
      const actG = (e0n.actions || []).length;
      const allowGradeSigned = enrollmentAllowed(e0n, p, 'grade');
      enrollmentChange(e0, 'grade', '90');
      const gradeBlocked = e0n.score == null && (e0n.actions || []).length === actG;
      e0n.signed = signedB; save();
      switchActor('sales'); db.person = 0; save();
      const allowSign = enrollmentAllowed(e0n, p, 'sign');
      enrollmentChange(e0, 'sign');
      const learnerSignBlocked = !e0n.signed;
      switchActor('hq');
      return { cls0: e0n.cls, clsLy: eLy.cls, logD1, actD1, fullAssign, allowAdminSign, allowGrade, adminSignBlocked, allowGradeSigned, gradeBlocked, allowSign, learnerSignBlocked };
    }, { pid: caPid, e0: caE0 });
    assert(preAssign.cls0 === '华东 1 班' && preAssign.clsLy === '华东 1 班' && preAssign.logD1 === 1 && preAssign.actD1 === 1, `classPub:false 下应允许预分班并仅记 1 条日志/动作（${JSON.stringify(preAssign)}）`);
    assert(preAssign.fullAssign.cls === '' && preAssign.fullAssign.logKept && preAssign.fullAssign.toast.includes('已满'), `单班容量已满应拦截分班并提示已满（${JSON.stringify(preAssign.fullAssign)}）`);
    assert(!preAssign.allowAdminSign && !preAssign.allowGrade && !preAssign.allowGradeSigned && !preAssign.allowSign && preAssign.adminSignBlocked && preAssign.gradeBlocked && preAssign.learnerSignBlocked, `未开班时 sign/adminSign/grade 必须全部拦截（${JSON.stringify(preAssign)}）`);
    // 3b. 改名迁移班次 + classCaps + 报名记录
    await page.evaluate(pid => manageClassesModal(pid), caPid);
    await page.waitForSelector('.modal .cls-manage');
    const rowOld = page.locator('.modal .cls-row').filter({ hasText: '华东 1 班' }).first();
    await rowOld.locator('form[data-f="classRename"] input[name="name"]').fill('华东 A 班');
    await rowOld.locator('form[data-f="classRename"] button').click();
    await page.waitForTimeout(160);
    const renamed = await page.evaluate(({ pid, e0 }) => {
      const p = db.projects.find(x => x.id === pid);
      const node = (p.nodeConfig?.modules || []).flatMap(m => m.nodes || []).find(n => n.k === 'signup');
      return { classes: [...p.classes], caps: { ...p.classCaps }, cls0: db.enrollments.find(x => x.id === e0).cls, clsLy: db.enrollments.find(x => x.id === 'EN-CA-LY').cls, nodeTxt: node?.classesText || '', oldInCaps: Object.prototype.hasOwnProperty.call(p.classCaps, '华东 1 班') };
    }, { pid: caPid, e0: caE0 });
    assert(renamed.classes.includes('华东 A 班') && !renamed.classes.includes('华东 1 班') && renamed.caps['华东 A 班'] === 2 && !renamed.oldInCaps && renamed.cls0 === '华东 A 班' && renamed.clsLy === '华东 A 班' && renamed.nodeTxt.includes('华东 A 班'),
      `班次改名应同步迁移报名记录与 classCaps（${JSON.stringify(renamed)}）`);
    // 3c. 缩容低于已分人数拦截；合法改容量成功
    const rowA = page.locator('.modal .cls-row').filter({ hasText: '华东 A 班' }).first();
    await rowA.locator('form[data-f="classCapSave"] input[name="cap"]').fill('1');
    await rowA.locator('form[data-f="classCapSave"] button').click();
    await page.waitForTimeout(120);
    const capBlock = await page.evaluate(pid => ({ cap: db.projects.find(x => x.id === pid).classCaps['华东 A 班'], toast: document.getElementById('toast')?.textContent || '' }), caPid);
    assert(capBlock.cap === 2 && capBlock.toast.includes('当前已分 2 人，上限不可小于已分人数'), `缩容低于已分人数应拦截（${JSON.stringify(capBlock)}）`);
    await page.locator('.modal .cls-row').filter({ hasText: '华东 A 班' }).first().locator('form[data-f="classCapSave"] input[name="cap"]').fill('3');
    await page.locator('.modal .cls-row').filter({ hasText: '华东 A 班' }).first().locator('form[data-f="classCapSave"] button').click();
    await page.waitForTimeout(140);
    const capOk = await page.evaluate(pid => db.projects.find(x => x.id === pid).classCaps['华东 A 班'], caPid);
    assert(capOk === 3, `合法修改单班容量失败（cap=${capOk}）`);
    // 3d. 删除非空班拦截 + 删除空班成功 + 重名拦截
    await page.locator(`.modal [data-a="classDel"][data-v="${caPid}|华东 A 班"]`).click();
    await page.waitForTimeout(120);
    const delBlock = await page.evaluate(pid => { const p = db.projects.find(x => x.id === pid); return { has: p.classes.includes('华东 A 班'), toast: document.getElementById('toast')?.textContent || '' }; }, caPid);
    assert(delBlock.has && delBlock.toast.includes('该班已有 2 名学员，请先改派后再删除'), `删除非空班应拦截并提示（${JSON.stringify(delBlock)}）`);
    await page.locator(`.modal [data-a="classDel"][data-v="${caPid}|空班待删"]`).click();
    await page.waitForTimeout(140);
    const delOk = await page.evaluate(pid => { const p = db.projects.find(x => x.id === pid); return { classes: [...p.classes], capHas: Object.prototype.hasOwnProperty.call(p.classCaps, '空班待删') }; }, caPid);
    assert(!delOk.classes.includes('空班待删') && !delOk.capHas, `删除空班失败（${JSON.stringify(delOk)}）`);
    await page.fill('.modal form[data-f="classAdd"] input[name="name"]', '备用班');
    await page.click('.modal form[data-f="classAdd"] button.primary');
    await page.waitForTimeout(100);
    const dupToast = await page.evaluate(() => document.getElementById('toast')?.textContent || '');
    assert(dupToast.includes('已存在'), `新建重名班次应拦截（${dupToast}）`);

    // 4. 单人改派去重日志 + 满班改派拦截 + 已预分班双端文案（含非 HQ 提示）
    const reassignTests = await page.evaluate(({ pid, e0 }) => {
      closeModal(); switchActor('hq');
      const p = db.projects.find(x => x.id === pid);
      enrollmentChange('EN-CA-GN', 'assign', '华北 1 班'); // cap1 满
      const e0n = db.enrollments.find(x => x.id === e0);
      const logBefore = (p.log || []).length;
      enrollmentChange(e0, 'reassign', '华北 1 班'); // 目标已满
      const fullBlocked = e0n.cls === '华东 A 班' && (p.log || []).length === logBefore;
      const logB = (p.log || []).length, actB = (e0n.actions || []).length;
      enrollmentChange(e0, 'reassign', '备用班');
      const logDelta = (p.log || []).length - logB, actDelta = (e0n.actions || []).length - actB;
      const logCount = (p.log || []).filter(l => l.includes('将 陈晓 改派至班次「备用班」')).length;
      return { cls: e0n.cls, fullBlocked, logDelta, actDelta, logCount, clsGn: db.enrollments.find(x => x.id === 'EN-CA-GN').cls };
    }, { pid: caPid, e0: caE0 });
    assert(reassignTests.clsGn === '华北 1 班' && reassignTests.fullBlocked && reassignTests.cls === '备用班' && reassignTests.logDelta === 1 && reassignTests.actDelta === 1 && reassignTests.logCount === 1,
      `改派应仅写 1 条 p.log / 1 条 e.actions 且满班拦截（${JSON.stringify(reassignTests)}）`);
    const wording = await page.evaluate(({ pid, e0 }) => {
      switchActor('hq'); nav('projects', { sub: 'approve', prjFilter: pid });
      const row0 = document.querySelector(`.approve-table tr[data-proj-id="${pid}"]`);
      const rowAssigned = [...document.querySelectorAll('.approve-table tbody tr')].find(tr => tr.innerText.includes('陈晓'));
      const rowUnassigned = [...document.querySelectorAll('.approve-table tbody tr')].find(tr => tr.innerText.includes('周舟'));
      const p = db.projects.find(x => x.id === pid), e0n = db.enrollments.find(x => x.id === e0);
      switchActor('sales'); db.person = 0; save();
      const learnerAssigned = learnerEnrollment(e0n, p);
      const learnerUnassigned = learnerEnrollment(db.enrollments.find(x => x.id === 'EN-CA-ZZ'), p);
      switchActor('regional');
      nav('projects', { sub: 'approve', prjFilter: pid });
      const regTxt = document.querySelector('main')?.innerText || '';
      const regOverview = document.querySelector('.cls-overview')?.innerText || '';
      const regRow = [...document.querySelectorAll('.approve-table tbody tr')].find(tr => tr.innerText.includes('陈晓'))?.innerText || '';
      switchActor('manager');
      nav('projects', { sub: 'approve', prjFilter: pid });
      const mgrRow = [...document.querySelectorAll('.approve-table tbody tr')].find(tr => tr.innerText.includes('陈晓'))?.innerText || '';
      const mgrOv = document.querySelector('.cls-overview')?.innerText || '';
      const mgrHasManage = !!document.querySelector('.cls-overview [data-a="manageClassesModal"]');
      switchActor('hq');
      return {
        row0Txt: row0?.innerText || '',
        assignedTxt: rowAssigned?.innerText || '',
        unassignedTxt: rowUnassigned?.innerText || '',
        learnerAssigned, learnerUnassigned,
        regRow, regOverview, mgrRow, mgrOv, mgrHasManage
      };
    }, { pid: caPid, e0: caE0 });
    assert(wording.assignedTxt.includes('已预分班（备用班）· 待开班'), `管理端已预分班文案缺失（${wording.assignedTxt}）`);
    assert(wording.unassignedTxt.includes('已通过 · 待分班'), `管理端未分班文案（有班）应为 已通过 · 待分班（${wording.unassignedTxt}）`);
    assert(wording.learnerAssigned.includes('已分班（备用班）· 待开班通知') && !wording.learnerAssigned.includes('signInProj'), `学员端已预分班文案/提前露签到异常（${wording.learnerAssigned}）`);
    assert(wording.learnerUnassigned.includes('已通过 · 待分班'), `学员端未分班应显示 已通过 · 待分班（${wording.learnerUnassigned}）`);
    assert(wording.regRow.includes('待总部开放班次与签到') && wording.regOverview.includes('待总部开放班次与签到'), `非 HQ 角色应提示 待总部开放班次与签到（${JSON.stringify({ regRow: wording.regRow, regOverview: wording.regOverview })}）`);
    assert(wording.mgrRow.includes('待总部开放班次与签到') && wording.mgrOv.includes('班次与容量概览') && wording.mgrHasManage === false, `manager 应仅可看班次概览、不可出现管理入口（${JSON.stringify({ mgrRow: wording.mgrRow, mgrHasManage: wording.mgrHasManage })}）`);

    // 5. 批量分班：模式 A 统一分班 + 超容拦截；模式 B 智能匹配 + 改派腾出名额 + 越区/无权限拦截
    await page.evaluate(pid => {
      const mk = (id, person, name, pos, city) => ({ id, projId: pid, person, name, pos, city, status: '已通过', cls: '', signed: false, score: null, grad: false, at: today(), actions: [] });
      db.enrollments.unshift(mk('EN-CA-SH1', 0, '沈一', '零售顾问', '上海'), mk('EN-CA-SH2', 0, '沈二', '零售顾问', '上海'), mk('EN-CA-BJ1', 3, '北一', '零售顾问', '北京'), mk('EN-CA-HZ1', 1, '杭一', '零售顾问', '杭州'));
      save(); switchActor('hq'); nav('projects', { sub: 'approve', prjFilter: pid });
    }, caPid);
    await page.waitForTimeout(100);
    await page.locator('[data-ba-pick="EN-CA-SH1"]').check();
    await page.locator('[data-ba-pick="EN-CA-SH2"]').check();
    await page.waitForTimeout(100);
    const batchBtnTxt = await page.locator('[data-a="batchAssignModal"]').innerText();
    assert(batchBtnTxt.includes('批量分班 (已选 2 人)'), `批量分班按钮未显示已选人数（${batchBtnTxt}）`);
    await page.click('[data-a="batchAssignModal"]');
    await page.waitForSelector('.modal .ba-tabs');
    await page.selectOption('[data-ba-target]', '华东 A 班');
    await page.waitForTimeout(100);
    const modeATxt = await page.locator('.modal').innerText();
    assert(modeATxt.includes('当前已分 1 / 上限 3 · 本次将分入 2 人 · 剩余 0'), `模式 A 容量预估文案异常（${modeATxt.slice(0, 300)}）`);
    assert(!(await page.locator('form[data-f="batchAssignSubmit"] button[type="submit"]').isDisabled()), '模式 A 容量足够时提交按钮应可用');
    await page.click('form[data-f="batchAssignSubmit"] button[type="submit"]');
    await page.waitForTimeout(180);
    const modeAResult = await page.evaluate(({ pid }) => {
      const p = db.projects.find(x => x.id === pid);
      const sh1 = db.enrollments.find(x => x.id === 'EN-CA-SH1'), sh2 = db.enrollments.find(x => x.id === 'EN-CA-SH2');
      const logs = (p.log || []).filter(l => l.includes('沈一') || l.includes('沈二'));
      return { c1: sh1.cls, c2: sh2.cls, a1: (sh1.actions || []).map(a => a.action), a2: (sh2.actions || []).map(a => a.action), logs: logs.length, logOneEach: logs.filter(l => l.includes('沈一')).length === 1 && logs.filter(l => l.includes('沈二')).length === 1, count: classAssignedCount(p, '华东 A 班') };
    }, { pid: caPid });
    assert(modeAResult.c1 === '华东 A 班' && modeAResult.c2 === '华东 A 班' && modeAResult.a1.includes('assign') && modeAResult.a2.includes('assign') && modeAResult.logs === 2 && modeAResult.logOneEach && modeAResult.count === 3,
      `模式 A 批量分班结果异常（${JSON.stringify(modeAResult)}）`);
    // 模式 A 超容量拦截（华东 A 班现 3/3 已满）
    await page.locator('[data-ba-pick="EN-CA-BJ1"]').check();
    await page.locator('[data-ba-pick="EN-CA-HZ1"]').check();
    await page.waitForTimeout(100);
    await page.click('[data-a="batchAssignModal"]');
    await page.waitForSelector('.modal .ba-tabs');
    await page.selectOption('[data-ba-target]', '华东 A 班');
    await page.waitForTimeout(120);
    const overATxt = await page.locator('.modal').innerText();
    const overADisabled = await page.locator('form[data-f="batchAssignSubmit"] button[type="submit"]').isDisabled();
    const overABlock = await page.evaluate(pid => {
      const p = db.projects.find(x => x.id === pid), bj = db.enrollments.find(x => x.id === 'EN-CA-BJ1');
      const logB = (p.log || []).length;
      submitBatchAssign();
      return { cls: bj.cls, logKept: (p.log || []).length === logB, toast: document.getElementById('toast')?.textContent || '' };
    }, caPid);
    assert(overADisabled && overATxt.includes('当前已分 3 / 上限 3 · 本次将分入 2 人 · 剩余 -2') && overATxt.includes('容量不足') && overABlock.cls === '' && overABlock.logKept,
      `模式 A 超容量应实时拦截并禁用提交（${JSON.stringify({ overADisabled, overABlock, txt: overATxt.slice(0, 220) })}）`);
    await page.evaluate(() => closeModal());
    // 模式 B 智能匹配：先验证未处理时超容拦截，再手动改派/跳过解决（含腾出名额）
    await page.evaluate(pid => { view.enBatchSel = []; view.enBatchProj = pid; render(true); }, caPid);
    await page.waitForTimeout(80);
    for (const id of ['EN-CA-LY', 'EN-CA-HZ1', 'EN-CA-BJ1', 'EN-CA-ZZ']) {
      await page.locator(`[data-ba-pick="${id}"]`).check();
      await page.waitForTimeout(60);
    }
    await page.click('[data-a="batchAssignModal"]');
    await page.waitForSelector('.modal .ba-tabs');
    await page.click('[data-a="baMode"][data-v="smart"]');
    await page.waitForTimeout(120);
    const smartOverTxt = await page.locator('.modal').innerText();
    const smartOverDisabled = await page.locator('form[data-f="batchAssignSubmit"] button[type="submit"]').isDisabled();
    assert(smartOverDisabled && smartOverTxt.includes('智能匹配') && smartOverTxt.includes('未匹配') && smartOverTxt.includes('容量不足'), `模式 B 智能匹配预览/超容拦截异常（${smartOverTxt.slice(0, 360)}）`);
    await page.selectOption('[data-ba-manual="EN-CA-LY"]', '备用班');
    await page.waitForTimeout(110);
    await page.selectOption('[data-ba-manual="EN-CA-BJ1"]', '');
    await page.waitForTimeout(110);
    const smartOkTxt = await page.locator('.modal').innerText();
    const smartOkDisabled = await page.locator('form[data-f="batchAssignSubmit"] button[type="submit"]').isDisabled();
    assert(!smartOkDisabled && smartOkTxt.includes('确认批量分班（2 人）') && smartOkTxt.includes('当前已分 3 → 本次分配后 3 人 · 上限 3 人'), `模式 B 改派腾出名额后应可提交（${JSON.stringify({ smartOkDisabled, txt: smartOkTxt.slice(0, 360) })}）`);
    await page.click('form[data-f="batchAssignSubmit"] button[type="submit"]');
    await page.waitForTimeout(180);
    const smartResult = await page.evaluate(pid => {
      const p = db.projects.find(x => x.id === pid);
      const ly = db.enrollments.find(x => x.id === 'EN-CA-LY'), hz = db.enrollments.find(x => x.id === 'EN-CA-HZ1');
      const bj = db.enrollments.find(x => x.id === 'EN-CA-BJ1'), zz = db.enrollments.find(x => x.id === 'EN-CA-ZZ');
      const logsLy = (p.log || []).filter(l => l.includes('林悦') && l.includes('批量'));
      const logsHz = (p.log || []).filter(l => l.includes('杭一') && l.includes('批量'));
      return {
        ly: ly.cls, hz: hz.cls, bj: bj.cls, zz: zz.cls,
        lyAct: (ly.actions || []).slice(-1)[0]?.action, hzAct: (hz.actions || []).slice(-1)[0]?.action,
        lyLogs: logsLy.length, hzLogs: logsHz.length,
        cHd: classAssignedCount(p, '华东 A 班'), cBy: classAssignedCount(p, '备用班'), cHb: classAssignedCount(p, '华北 1 班')
      };
    }, caPid);
    assert(smartResult.ly === '备用班' && smartResult.hz === '华东 A 班' && smartResult.bj === '' && smartResult.zz === '' && smartResult.lyAct === 'reassign' && smartResult.hzAct === 'assign' && smartResult.lyLogs === 1 && smartResult.hzLogs === 1 && smartResult.cHd === 3 && smartResult.cBy === 2 && smartResult.cHb === 1,
      `模式 B 智能匹配落盘/审计异常（${JSON.stringify(smartResult)}）`);
    // 区域越区拦截 + 无权限角色拦截
    const regionBlock = await page.evaluate(({ pid }) => {
      switchActor('regional');
      const p = db.projects.find(x => x.id === pid), bj = db.enrollments.find(x => x.id === 'EN-CA-BJ1');
      const logB = (p.log || []).length;
      batchAssignModal(pid, ['EN-CA-BJ1']);
      const modalBlocked = !document.querySelector('.modal .ba-tabs') && !batchAssignState;
      const toast1 = document.getElementById('toast')?.textContent || '';
      batchAssignState = { projId: pid, ids: ['EN-CA-BJ1'], mode: 'uniform', target: '华东 A 班', manual: {} };
      submitBatchAssign({ pid, mode: 'uniform' });
      const submitBlocked = bj.cls === '' && (p.log || []).length === logB;
      const toast2 = document.getElementById('toast')?.textContent || '';
      batchAssignState = null; closeModal();
      nav('projects', { sub: 'approve', prjFilter: pid });
      const regHasBj = (document.querySelector('main')?.innerText || '').includes('北一');
      const pickCount = document.querySelectorAll('[data-ba-pick]').length;
      switchActor('hq');
      return { modalBlocked, toast1, submitBlocked, toast2, regHasBj, pickCount };
    }, { pid: caPid });
    assert(regionBlock.modalBlocked && regionBlock.submitBlocked && regionBlock.toast1.includes('权限范围') && regionBlock.toast2.includes('拦截') && !regionBlock.regHasBj, `regional 越区分班应被拦截（${JSON.stringify(regionBlock)}）`);
    const roleBlocks = await page.evaluate(pid => {
      const out = {};
      for (const role of ['sales', 'tech', 'support', 'manager']) {
        switchActor(role);
        const p = db.projects.find(x => x.id === pid);
        const before = JSON.stringify({ c: p.classes, caps: p.classCaps });
        addProjectClass({ pid, name: '无权班', cap: '1' });
        renameProjectClass({ pid, oldName: '备用班', name: '无权改名班' });
        saveProjectClassCap({ pid, cls: '备用班', cap: '9' });
        deleteProjectClass(`${pid}|备用班`);
        const after = JSON.stringify({ c: p.classes, caps: p.classCaps });
        const guardManage = guardAction('manageClassesModal', pid);
        const guardDel = guardAction('classDel', `${pid}|备用班`);
        let batchBlocked = true, guardBatch = null;
        if (['sales', 'tech', 'support'].includes(role)) {
          guardBatch = guardAction('batchAssignModal', pid);
          batchAssignModal(pid, ['EN-CA-BJ1']);
          batchBlocked = !batchAssignState && !document.querySelector('.modal .ba-tabs');
          batchAssignState = null; closeModal();
        }
        let handleBlocked = true;
        if (role === 'sales') {
          handle('classDel', `${pid}|备用班`);
          handleBlocked = p.classes.includes('备用班');
        }
        out[role] = { same: before === after, guardManage, guardDel, guardBatch, batchBlocked, handleBlocked };
      }
      switchActor('hq');
      return out;
    }, caPid);
    for (const role of ['sales', 'tech', 'support', 'manager']) {
      const r = roleBlocks[role];
      assert(r.same && r.guardManage === false && r.guardDel === false && r.handleBlocked, `无权角色 ${role} 建班/改名/容量/删班必须被拦截（${JSON.stringify(r)}）`);
    }
    for (const role of ['sales', 'tech', 'support']) {
      const r = roleBlocks[role];
      assert(r.guardBatch === false && r.batchBlocked, `无权角色 ${role} 批量分班必须被拦截（${JSON.stringify(r)}）`);
    }

    // 6. 死态 classPub:true && classes:[] 提示 + 分班/批量/开班均引导先建班
    const dead = await page.evaluate(() => {
      switchActor('hq');
      const id = 'PRJ-CA-DEAD';
      db.projects.unshift({ id, name: 'CLASS-ASSIGN零班次死态验证营', kps: ['KP-P01'], positions: ['零售顾问'], areas: ['全国'], hasOffline: true, classPub: true, classes: [], classCaps: {}, approver: '总部运营', status: '进行中', start: '2026-12-01', due: addDays(today(), 10), signup: '报名制', quota: 10, modules: ['线下'], log: [] });
      db.enrollments.unshift({ id: 'EN-CA-DEAD', projId: id, person: 0, name: '陈晓', pos: '零售顾问', city: '上海', status: '已通过', cls: '', signed: false, score: null, grad: false, at: today(), actions: [] });
      save(); nav('projects', { sub: 'approve', prjFilter: id });
      const ov = document.querySelector('.cls-overview')?.innerText || '';
      enrollmentForm('EN-CA-DEAD', 'assign');
      const assignTitle = document.querySelector('.modal-hd h3')?.innerText || '';
      const hasEmptySelect = document.querySelectorAll('.modal select[name="value"]').length;
      closeModal();
      handle('batchAssignModal', id);
      const batchTitle = document.querySelector('.modal-hd h3')?.innerText || '';
      closeModal();
      openProjectClasses(id);
      const openTitle = document.querySelector('.modal-hd h3')?.innerText || '';
      const deadP = db.projects.find(x => x.id === id);
      closeModal();
      return { ov, assignTitle, hasEmptySelect, batchTitle, openTitle, cls: deadP.classes.length, pub: deadP.classPub };
    });
    assert(dead.ov.includes('当前 0 班次，请先新建班次') && dead.assignTitle.includes('管理班次') && dead.hasEmptySelect === 0 && dead.batchTitle.includes('管理班次') && dead.openTitle.includes('管理班次'),
      `classPub:true && classes:[] 死态引导异常（${JSON.stringify(dead)}）`);

    // 7. 一键开班通知升级 + 开放签到
    const opened = await page.evaluate(({ pid, e0 }) => {
      switchActor('hq');
      const p = db.projects.find(x => x.id === pid);
      const logB = (p.log || []).length;
      openProjectClasses(pid);
      const e0n = db.enrollments.find(x => x.id === e0);
      const noticeAssigned = db.notices.find(n => n.recipient === e0n.person && n.text.includes('【备用班】') && n.text.includes('请按时参与签到'));
      const noticeUnassigned = db.notices.find(n => n.recipient === 8 && n.text.includes('线下班次已开放，请关注后续分班安排'));
      const logOk = (p.log || []).length === logB + 1;
      switchActor('sales'); db.person = 0; save();
      const signAllowed = enrollmentAllowed(e0n, p, 'sign');
      const learnerTxt = learnerEnrollment(e0n, p);
      switchActor('hq');
      const adminSignAllowed = enrollmentAllowed(e0n, p, 'adminSign');
      return { pub: p.classPub, noticeAssigned: noticeAssigned?.text || '', noticeUnassigned: noticeUnassigned?.text || '', logOk, signAllowed, learnerHasSign: learnerTxt.includes('本人签到') && learnerTxt.includes('signInProj'), adminSignAllowed };
    }, { pid: caPid, e0: caE0 });
    assert(opened.pub === true && opened.noticeAssigned && opened.noticeUnassigned && opened.logOk && opened.signAllowed && opened.learnerHasSign && opened.adminSignAllowed,
      `一键开班通知与开放签到异常（${JSON.stringify(opened)}）`);

    // 8. 三视口零水平溢出 + 按钮视口内可点击（projectForm / approve / manageClassesModal / batchAssignModal / learn）
    await page.evaluate(id => { const p = db.projects.find(x => x.id === id); p.classCaps = { ...(p.classCaps || {}), '华东 A 班': 9, '华北 1 班': 5, '备用班': 5 }; save(); }, caPid);
    const caViewportChecks = [];
    const measureClassView = async (vw, vh, split) => {
      const tagPrefix = `${vw}x${vh}${split ? '+split' : ''}`;
      await page.setViewportSize({ width: vw, height: vh });
      await page.evaluate(s => { dirty = false; pfDraft = null; closeModal(); splitPhone = !!s; switchActor('hq'); render(); }, split);
      await page.waitForTimeout(100);
      const rectInfo = async (sel, label) => {
        await page.locator(sel).first().evaluate(el => el.scrollIntoView({ block: 'center', inline: 'nearest' })).catch(() => {});
        await page.waitForTimeout(80);
        const r = await page.evaluate(s => {
          const el = document.querySelector(s);
          if (!el) return null;
          const b = el.getBoundingClientRect();
          const pt = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
          return { left: Math.round(b.left), right: Math.round(b.right), top: Math.round(b.top), bottom: Math.round(b.bottom), vw: innerWidth, vh: innerHeight, hit: !!(pt && (pt === el || el.contains(pt) || pt.closest('button') === el)), disabled: !!el.disabled };
        }, sel);
        return { label, ...(r || { missing: true }) };
      };
      // projectForm（展开报名任务节点显示新班次规划 UI）
      await page.evaluate(id => {
        closeModal(); switchActor('hq'); openProjectForm({ editId: id });
        const ni = pfDraft.modules[0].nodes.findIndex(n => n.k === 'signup');
        if (ni >= 0) { pfDraft.openTile = [0, ni]; render(true); }
      }, caPid);
      await page.waitForTimeout(100);
      const formOv = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      const formSubmit = await rectInfo('[data-a="submitProjectForm"]', 'projectForm 提交按钮');
      const formMode = await rectInfo('[data-pf-node$="classPlanMode"]', 'projectForm 班次规划方式');
      caViewportChecks.push({ name: `${tagPrefix} projectForm`, ov: formOv, btn: formSubmit, ctrl: formMode });
      // approve（班次概览条 + 批量选择）
      await page.evaluate(id => { dirty = false; pfDraft = null; closeModal(); switchActor('hq'); nav('projects', { sub: 'approve', prjFilter: id }); }, caPid);
      await page.waitForTimeout(120);
      const apprOv = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      const hasOverview = await page.locator('.cls-overview').count();
      const hasPick = await page.locator('[data-ba-pick]').count();
      const apprManage = await rectInfo('.cls-overview [data-a="manageClassesModal"]', 'approve 管理班次按钮');
      const apprBatch = await rectInfo('[data-a="batchAssignModal"]', 'approve 批量分班按钮');
      caViewportChecks.push({ name: `${tagPrefix} approve`, ov: apprOv, overview: hasOverview, picks: hasPick, manageBtn: apprManage, batchBtn: apprBatch });
      // manageClassesModal
      await page.evaluate(id => manageClassesModal(id), caPid);
      await page.waitForSelector('.modal .cls-manage');
      await page.waitForTimeout(80);
      const manageOv = await page.evaluate(() => {
        const m = document.querySelector('.modal'), b = document.querySelector('.modal-body');
        const r = m?.getBoundingClientRect();
        return { doc: document.documentElement.scrollWidth - window.innerWidth, modalRight: r ? Math.max(0, Math.round(r.right - window.innerWidth)) : 0, modalLeft: r ? Math.max(0, Math.round(-r.left)) : 0, bodyOv: b ? Math.max(0, b.scrollWidth - b.clientWidth) : 0 };
      });
      const manageBtn = await rectInfo('.modal form[data-f="classAdd"] button.primary', 'manageClassesModal 新建按钮');
      caViewportChecks.push({ name: `${tagPrefix} manageClassesModal`, ov: manageOv.doc + manageOv.modalRight + manageOv.modalLeft, detail: manageOv, btn: manageBtn });
      await page.evaluate(() => closeModal());
      // batchAssignModal（需已选学员；直接传 ids 打开，采用默认模式 A）
      await page.evaluate(({ id }) => { switchActor('hq'); nav('projects', { sub: 'approve', prjFilter: id }); batchAssignModal(id, ['EN-CA-BJ1', 'EN-CA-ZZ']); }, { id: caPid });
      await page.waitForSelector('.modal .ba-tabs');
      await page.selectOption('[data-ba-target]', '华东 A 班');
      await page.waitForTimeout(100);
      const batchOv = await page.evaluate(() => {
        const m = document.querySelector('.modal'), b = document.querySelector('.modal-body');
        const r = m?.getBoundingClientRect();
        return { doc: document.documentElement.scrollWidth - window.innerWidth, modalRight: r ? Math.max(0, Math.round(r.right - window.innerWidth)) : 0, modalLeft: r ? Math.max(0, Math.round(-r.left)) : 0, bodyOv: b ? Math.max(0, b.scrollWidth - b.clientWidth) : 0 };
      });
      const batchSubmit = await rectInfo('.modal form[data-f="batchAssignSubmit"] button[type="submit"]', 'batchAssignModal 提交按钮');
      const batchCancel = await rectInfo('.modal form[data-f="batchAssignSubmit"] [data-a="close"]', 'batchAssignModal 取消按钮');
      caViewportChecks.push({ name: `${tagPrefix} batchAssignModal`, ov: batchOv.doc + batchOv.modalRight + batchOv.modalLeft, detail: batchOv, submit: batchSubmit, cancel: batchCancel });
      await page.evaluate(() => { closeModal(); switchActor('sales'); db.person = 0; save(); nav('learn'); window.scrollTo(0, 0); });
      await page.waitForTimeout(120);
      const learnOv = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      const learnBtn = await rectInfo('main [data-a]', 'learn 首个操作按钮');
      caViewportChecks.push({ name: `${tagPrefix} learn`, ov: learnOv, btn: learnBtn });
      await page.evaluate(() => { splitPhone = false; document.body.classList.remove('split-open'); closeModal(); switchActor('hq'); nav('home'); });
    };
    await measureClassView(1440, 900, false);
    await measureClassView(1280, 800, true);
    await measureClassView(390, 844, false);
    const caBadOv = caViewportChecks.filter(x => x.ov > 0 || (x.detail && (x.detail.bodyOv > 1 || x.detail.modalRight > 1 || x.detail.modalLeft > 1)));
    assert(caBadOv.length === 0, `CLASS-ASSIGN 三视口存在水平溢出（${JSON.stringify(caBadOv)}）`);
    const caBtnChecks = [];
    for (const x of caViewportChecks) {
      for (const k of ['btn', 'ctrl', 'manageBtn', 'batchBtn', 'submit', 'cancel']) {
        if (!x[k]) continue;
        const b = x[k];
        caBtnChecks.push({ name: x.name + ' / ' + b.label, ok: !b.missing && !b.disabled && b.left >= 0 && b.right <= b.vw && b.top >= -2 && b.bottom <= b.vh + 2 && b.hit, b });
      }
    }
    const caBadBtn = caBtnChecks.filter(x => !x.ok);
    assert(caBadBtn.length === 0, `CLASS-ASSIGN 三视口按钮不可点击或越界（${JSON.stringify(caBadBtn)}）`);
    assert(caViewportChecks.filter(x => x.name.includes('approve')).every(x => x.overview >= 1 && x.picks >= 1), 'CLASS-ASSIGN 三视口审批台班次概览条或批量勾选框缺失');
    assert(errors.length === caErrBase, `CLASS-ASSIGN 执行期间出现控制台/页面报错：${errors.slice(caErrBase).join(' | ')}`);

    // 还原快照
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => {
      const b = window.__classAssignBackup;
      if (b) {
        db.projects = b.projects; db.enrollments = b.enrollments; db.notices = b.notices;
        db.projectTemplates = b.projectTemplates; db.tasks = b.tasks; db.revision = b.revision;
        delete window.__classAssignBackup;
      }
      batchAssignState = null; view.enBatchSel = []; view.enBatchProj = '';
      dirty = false; pfDraft = null; projExamState = null; splitPhone = false; document.body.classList.remove('split-open');
      closeModal(); switchActor('hq'); nav('home'); save();
    });
    pass('CLASS-ASSIGN', '学习项目报名任务先报名后分班全流程（0班次建项/管理班次/预分班/批量分班/权限与三视口验收）', `vp=${caViewportChecks.length} ov=${caViewportChecks.map(x => x.ov).join('/')}`);
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => {
      const b = window.__classAssignBackup;
      if (b) {
        db.projects = b.projects; db.enrollments = b.enrollments; db.notices = b.notices;
        db.projectTemplates = b.projectTemplates; db.tasks = b.tasks; db.revision = b.revision;
        delete window.__classAssignBackup;
      }
      try { batchAssignState = null; } catch (_) {}
      view.enBatchSel = []; view.enBatchProj = '';
      dirty = false; pfDraft = null; projExamState = null; splitPhone = false; document.body.classList.remove('split-open');
      closeModal(); switchActor('hq'); nav('home');
    }).catch(() => {});
    fail('CLASS-ASSIGN', '学习项目报名任务先报名后分班全流程（0班次建项/管理班次/预分班/批量分班/权限与三视口验收）', e.message);
  }

  // ===== 盲审遗留 5 处细节瑕疵修复回归 =====
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    const fixErrBase = errors.length;
    const fx = await page.evaluate(() => {
      dirty = false; closeModal(); switchActor('hq');
      view.enBatchSel = []; view.enBatchProj = ''; view.prjFilter = ''; view.prjStatus = '全部'; view.radarBase = ''; view.regScope = '全国';
      const out = {};
      const mkPrj = (id, name, approver, extra = {}) => ({
        id, name, kps: ['KP-P01'], positions: ['零售顾问'], areas: ['全国'],
        goal: { name: '达标率', unit: '%', base: 70, target: 90, current: 80, dir: '高' },
        modules: ['线下班次实操'], hasOffline: true, classPub: true, classes: ['A班'], classCaps: { A班: 1 },
        approver, status: '进行中', start: '2026-12-01', due: addDays(today(), 10), signup: '报名制', roster: '按覆盖角色', quota: 10, log: [], ...extra
      });
      const mkEn = (id, pid, person, name, city, extra = {}) => ({ id, projId: pid, person, name, pos: '零售顾问', city, status: '已通过', cls: '', signed: false, score: null, grad: false, at: today(), actions: [], ...extra });

      // 1) 已结项项目拦截一键开班 + 列表卡片 / 审批台 / 详情弹窗隐藏入口
      const closedId = 'PRJ-FIX-CLOSED';
      db.projects.unshift(mkPrj(closedId, 'FIX 已结项项目验证营', '总部运营', { status: '已结项', classPub: false, classes: ['结项遗留班'], classCaps: { '结项遗留班': 2 }, log: ['2026-12-01 已结项'] }));
      db.enrollments.unshift(mkEn('EN-FIX-CLOSED', closedId, 0, '陈晓', '上海', { cls: '结项遗留班' }));
      const closedP = db.projects.find(p => p.id === closedId);
      const logB = closedP.log.length, noticeB = db.notices.length;
      handle('openProjClasses', closedId);
      const closedBlocked = closedP.classPub === false && closedP.log.length === logB && db.notices.length === noticeB;
      const closedToast = document.getElementById('toast')?.textContent || '';
      nav('projects', { sub: 'list' }); view.prjStatus = '已结项'; render(true);
      const card = [...document.querySelectorAll('main section.panel')].find(s => s.innerText.includes('FIX 已结项项目验证营'));
      const closedListHide = !!card && card.querySelectorAll('[data-a="openProjClasses"]').length === 0;
      view.prjStatus = '全部'; render(true);
      nav('projects', { sub: 'approve', prjFilter: closedId });
      const closedApprHide = document.querySelectorAll('main [data-a="openProjClasses"]').length === 0;
      viewProjectDetail(closedId);
      const closedDetailHide = document.querySelectorAll('.modal [data-a="openProjClasses"]').length === 0;
      closeModal();
      out.closed = { closedBlocked, closedToast, closedListHide, closedApprHide, closedDetailHide };

      // 2) 非授权 manager 隐藏批量分班按钮 + 满班下拉禁用（保留后端拦截）
      const offId = 'PRJ-FIX-OFF', ownId = 'PRJ-FIX-OWN', fullId = 'PRJ-FIX-FULL';
      db.projects.unshift(
        mkPrj(offId, 'FIX 非授权店长项目', '总部运营'),
        mkPrj(ownId, 'FIX 店长可批项目', '门店店长'),
        mkPrj(fullId, 'FIX 满班下拉项目', '总部运营', { classes: ['满班A', '满班B', '空闲班'], classCaps: { 满班A: 1, 满班B: 1, 空闲班: 5 } })
      );
      db.enrollments.unshift(
        mkEn('EN-FIX-OFF1', offId, 0, '陈晓', '上海'),
        mkEn('EN-FIX-OWN1', ownId, 0, '陈晓', '上海'),
        mkEn('EN-FIX-E1', fullId, 1, '林悦', '杭州', { cls: '满班A' }),
        mkEn('EN-FIX-E2', fullId, 3, '顾宁', '北京', { cls: '满班B' }),
        mkEn('EN-FIX-E3', fullId, 8, '周舟', '成都')
      );
      save();
      switchActor('manager');
      nav('projects', { sub: 'approve', prjFilter: offId });
      const mgrOff = { btn: document.querySelectorAll('[data-a="batchAssignModal"]').length, guard: guardAction('batchAssignModal', offId), toolbar: document.querySelector('.approve-toolbar')?.innerText || '' };
      nav('projects', { sub: 'approve', prjFilter: ownId });
      const mgrOwn = { btn: document.querySelectorAll('[data-a="batchAssignModal"]').length, guard: guardAction('batchAssignModal', ownId) };
      switchActor('hq');
      enrollmentForm('EN-FIX-E3', 'assign');
      const assignOpts = [...document.querySelectorAll('.modal select[name="value"] option')].map(o => ({ v: o.value, t: o.textContent, d: o.disabled }));
      const assignWarn = document.querySelector('.modal .warn')?.innerText || '';
      closeModal();
      enrollmentForm('EN-FIX-E1', 'reassign');
      const reassignOpts = [...document.querySelectorAll('.modal select[name="value"] option')].map(o => ({ v: o.value, t: o.textContent, d: o.disabled }));
      closeModal();
      const e3 = db.enrollments.find(x => x.id === 'EN-FIX-E3');
      enrollmentChange('EN-FIX-E3', 'assign', '满班A');
      const fullBackend = { cls: e3.cls, toast: document.getElementById('toast')?.textContent || '' };
      out.perm = { mgrOff, mgrOwn, assignOpts, assignWarn, reassignOpts, fullBackend };

      // 3) 学情口径 ? title + 抽屉副标 + manager 雷达去重与对比口径修正
      nav('stats', { statSub: 'people' });
      const tipTitle = document.querySelector('.stat-range-bar .stat-help')?.getAttribute('title') || '';
      openDocReadDrawer(105);
      const drawerHead = document.querySelector('.doc-read-head')?.innerText || '';
      closeModal();
      switchActor('manager'); nav('stats', { statSub: 'people' });
      const mgrBtns = [...document.querySelectorAll('[data-a="radarBase"]')];
      const mgrRadarBefore = { btns: mgrBtns.map(b => b.textContent.trim()), legend: document.querySelector('.radar-legend')?.innerText || '', head: document.querySelector('.radar-tbl thead')?.innerText || '', polygons: document.querySelectorAll('.radar-box svg polygon').length };
      mgrBtns[1]?.click();
      const mgrBtnsAfter = [...document.querySelectorAll('[data-a="radarBase"]')];
      const mgrRadarAfter = { btns: mgrBtnsAfter.map(b => b.textContent.trim()), sel: mgrBtnsAfter.map(b => b.classList.contains('selected')), legend: document.querySelector('.radar-legend')?.innerText || '', head: document.querySelector('.radar-tbl thead')?.innerText || '', targets: [...document.querySelectorAll('.radar-tbl tbody tr')].map(r => r.children[4]?.innerText || '') };
      const storeRadar = groupRadarItems(statsStaffIndices().filter(i => people[i][2] === managerStore()));
      view.radarBase = ''; switchActor('hq'); nav('stats', { statSub: 'people' });
      const hqBtns = [...document.querySelectorAll('[data-a="radarBase"]')].map(b => b.textContent.trim());
      out.stats = { tipTitle, drawerHead, mgrRadarBefore, mgrRadarAfter, storeTargets: storeRadar.map(x => String(x.innerVal)), hqBtns };

      // 清理临时数据
      db.projects = db.projects.filter(p => !String(p.id).startsWith('PRJ-FIX-'));
      db.enrollments = db.enrollments.filter(e => !String(e.id).startsWith('EN-FIX-'));
      closeModal(); view.enBatchSel = []; view.enBatchProj = ''; view.prjFilter = ''; view.radarBase = ''; switchActor('hq'); nav('home'); save();
      return out;
    });
    assert(fx.closed.closedBlocked && fx.closed.closedToast.includes('项目已结项，无法再开放班次') && fx.closed.closedListHide && fx.closed.closedApprHide && fx.closed.closedDetailHide, `已结项项目一键开班拦截或入口隐藏失败（${JSON.stringify(fx.closed)}）`);
    assert(fx.perm.mgrOff.btn === 0 && fx.perm.mgrOff.guard === false && !fx.perm.mgrOff.toolbar.includes('批量分班') && fx.perm.mgrOwn.btn === 1 && fx.perm.mgrOwn.guard === true, `非授权 manager 批量分班按钮权限不一致（${JSON.stringify({ off: fx.perm.mgrOff, own: fx.perm.mgrOwn })}）`);
    const aOpt = Object.fromEntries(fx.perm.assignOpts.map(o => [o.v, o]));
    const rOpt = Object.fromEntries(fx.perm.reassignOpts.map(o => [o.v, o]));
    assert(aOpt['满班A']?.d === true && aOpt['满班B']?.d === true && aOpt['空闲班']?.d === false && aOpt['满班A']?.t.includes('已满') && fx.perm.assignWarn.includes('已满班次') && rOpt['满班B']?.d === true && rOpt['空闲班']?.d === false && !('满班A' in rOpt) && fx.perm.fullBackend.cls === '' && fx.perm.fullBackend.toast.includes('已满'), `满班下拉禁用或后端拦截异常（${JSON.stringify(fx.perm)}）`);
    const tipTxt = '知识库管理覆盖率按目标岗位在岗受众统计，学情看板阅读数含全部浏览留痕';
    assert(fx.stats.tipTitle.includes(tipTxt) && fx.stats.drawerHead.includes(tipTxt), `学情口径提示或抽屉副标缺失（${JSON.stringify({ tip: fx.stats.tipTitle, head: fx.stats.drawerHead })}）`);
    assert(JSON.stringify(fx.stats.mgrRadarBefore.btns) === JSON.stringify(['对比全国均值', '对比本店均值']) && fx.stats.mgrRadarBefore.legend.includes('全国均值') && fx.stats.mgrRadarBefore.polygons >= 5 && JSON.stringify(fx.stats.mgrRadarAfter.btns) === JSON.stringify(['对比全国均值', '对比本店均值']) && fx.stats.mgrRadarAfter.sel[1] === true && fx.stats.mgrRadarAfter.legend.includes('本店均值') && fx.stats.mgrRadarAfter.head.includes('本店均值') && JSON.stringify(fx.stats.mgrRadarAfter.targets) === JSON.stringify(fx.stats.storeTargets) && JSON.stringify(fx.stats.hqBtns) === JSON.stringify(['对比全国均值']), `店长雷达按钮重名或对比口径不一致（${JSON.stringify(fx.stats)}）`);

    // 4) manage 版本/生失效列：三视口 nowrap 对齐、无碎行断字、零水平溢出
    const fixMgVp = [];
    for (const [vw, vh, split] of [[1440, 900, false], [1280, 800, true], [390, 844, false]]) {
      await page.setViewportSize({ width: vw, height: vh });
      await page.waitForTimeout(80);
      const r = await page.evaluate(s => {
        closeModal(); dirty = false; splitPhone = !!s; switchActor('hq');
        if (view.p !== 'manage') nav('manage');
        render(true); window.scrollTo(0, 0);
        const rows = [...document.querySelectorAll('.cms-table.manage-table tbody tr')];
        const cells = rows.slice(0, 3).map(tr => {
          const c = tr.querySelector('.c-ver');
          return { main: c?.querySelector('.c-ver-main')?.innerText || '', lines: [...(c?.querySelectorAll('.c-exp-line') || [])].map(l => ({ t: l.innerText, ws: getComputedStyle(l).whiteSpace, ov: l.scrollWidth - l.clientWidth })) };
        });
        return { ov: document.documentElement.scrollWidth - innerWidth, wrapOk: !!document.querySelector('.table-wrap .manage-table'), cells };
      }, split);
      fixMgVp.push({ name: `${vw}x${vh}${split ? '+split' : ''}`, ...r });
    }
    const badMgVp = fixMgVp.filter(x => x.ov > 0 || !x.wrapOk || !x.cells.length || x.cells.some(c => !/^v/.test(c.main) || !c.lines.length || c.lines.some(l => l.ws !== 'nowrap' || l.ov > 0 || l.t.endsWith('·'))));
    assert(badMgVp.length === 0 && fixMgVp.some(x => x.cells.some(c => c.lines.some(l => /^长期$/.test(l.t)) && c.lines.some(l => /^复核 \d{2}-\d{2}$/.test(l.t)))), `manage 版本/生失效列换行或三视口布局异常（${JSON.stringify(badMgVp.length ? badMgVp : fixMgVp)}）`);

    // 5) 390×844 批量「全选本页 / 取消全选」真实可点、复用当前页可操作范围
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => {
      dirty = false; closeModal(); switchActor('hq'); splitPhone = false; document.body.classList.remove('split-open');
      const id = 'PRJ-FIX-MOB';
      db.projects.unshift({ id, name: 'FIX 手机全选验证营', kps: ['KP-P01'], positions: ['零售顾问'], areas: ['全国'], goal: { name: '达标率', unit: '%', base: 70, target: 90, current: 80, dir: '高' }, modules: ['线下'], hasOffline: true, classPub: true, classes: ['A班'], classCaps: { A班: 5 }, approver: '总部运营', status: '进行中', start: '2026-12-01', due: addDays(today(), 10), signup: '报名制', roster: '按覆盖角色', quota: 10, log: [] });
      const mk = (id, person, name, city, extra = {}) => ({ id, projId: 'PRJ-FIX-MOB', person, name, pos: '零售顾问', city, status: '已通过', cls: '', signed: false, score: null, grad: false, at: today(), actions: [], ...extra });
      db.enrollments.unshift(mk('EN-FIX-M1', 0, '沈一', '上海'), mk('EN-FIX-M2', 0, '沈二', '上海'), mk('EN-FIX-M3', 3, '北一', '北京', { status: '待审批' }));
      view.enBatchSel = []; view.enBatchProj = '';
      save(); nav('projects', { sub: 'approve', prjFilter: 'PRJ-FIX-MOB' });
    });
    await page.waitForSelector('[data-a="batchSelPage"]');
    await page.waitForTimeout(100);
    const mob0 = await page.evaluate(() => {
      const b = document.querySelector('[data-a="batchSelPage"]');
      const r = b?.getBoundingClientRect();
      const pt = r ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
      return { txt: b?.textContent.trim() || '', rect: r ? { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), vw: innerWidth, vh: innerHeight } : null, hit: !!(pt && (pt === b || b.contains(pt))), ov: document.documentElement.scrollWidth - innerWidth, picks: document.querySelectorAll('[data-ba-pick]').length, checked: document.querySelectorAll('[data-ba-pick]:checked').length };
    });
    assert(mob0.txt === '全选本页' && mob0.rect && mob0.rect.left >= 0 && mob0.rect.right <= mob0.rect.vw && mob0.rect.top >= 0 && mob0.rect.bottom <= mob0.rect.vh && mob0.hit && mob0.ov <= 0 && mob0.picks === 2 && mob0.checked === 0, `390×844 全选本页按钮不可点或布局溢出（${JSON.stringify(mob0)}）`);
    await page.locator('[data-a="batchSelPage"]').click();
    await page.waitForTimeout(100);
    const mob1 = await page.evaluate(() => ({ txt: document.querySelector('[data-a="batchSelPage"]')?.textContent.trim() || '', checked: document.querySelectorAll('[data-ba-pick]:checked').length, sel: (view.enBatchSel || []).slice().sort(), batchTxt: document.querySelector('[data-a="batchAssignModal"]')?.textContent.trim() || '', ov: document.documentElement.scrollWidth - innerWidth }));
    assert(mob1.txt === '取消全选' && mob1.checked === 2 && JSON.stringify(mob1.sel) === JSON.stringify(['EN-FIX-M1', 'EN-FIX-M2']) && mob1.batchTxt.includes('已选 2 人') && mob1.ov <= 0, `390×844 全选本页未真实勾选本页可分班学员（${JSON.stringify(mob1)}）`);
    await page.locator('[data-a="batchSelPage"]').click();
    await page.waitForTimeout(100);
    const mob2 = await page.evaluate(() => ({ txt: document.querySelector('[data-a="batchSelPage"]')?.textContent.trim() || '', checked: document.querySelectorAll('[data-ba-pick]:checked').length, sel: (view.enBatchSel || []).slice(), ov: document.documentElement.scrollWidth - innerWidth }));
    assert(mob2.txt === '全选本页' && mob2.checked === 0 && mob2.sel.length === 0 && mob2.ov <= 0, `390×844 取消全选未清空本页选择（${JSON.stringify(mob2)}）`);
    await page.evaluate(() => {
      db.projects = db.projects.filter(p => p.id !== 'PRJ-FIX-MOB');
      db.enrollments = db.enrollments.filter(e => !String(e.id).startsWith('EN-FIX-M'));
      view.enBatchSel = []; view.enBatchProj = ''; view.prjFilter = ''; dirty = false; closeModal(); switchActor('hq'); nav('home'); save();
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    assert(errors.length === fixErrBase, `5 处细节修复回归期间出现控制台/页面报错：${errors.slice(fixErrBase).join(' | ')}`);
    pass('FIX-5', '盲审遗留 5 处细节修复（已结项开班拦截 / 批量分班权限与满班禁用 / 390 全选本页 / 学情口径与店长雷达去重 / 版本生失效排版）');
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => {
      db.projects = (db.projects || []).filter(p => !String(p.id).startsWith('PRJ-FIX-'));
      db.enrollments = (db.enrollments || []).filter(e => !String(e.id).startsWith('EN-FIX-'));
      try { closeModal(); } catch (_) {}
      view.enBatchSel = []; view.enBatchProj = ''; view.prjFilter = ''; view.radarBase = ''; splitPhone = false; document.body.classList.remove('split-open');
      dirty = false; try { switchActor('hq'); } catch (_) {} nav('home');
    }).catch(() => {});
    fail('FIX-5', '盲审遗留 5 处细节修复回归', e.message);
  }

  // XM-B1: Batch 1 主数据（7 大区/省分/db.stores）+ 7 大域×32 个标准 KP 初始化与三视口验收
  try {
    const xmErrBase = errors.length;
    const xmCheck = await page.evaluate(() => {
      const origIds = ['KP-P01','KP-P02','KP-S01','KP-T01','KP-D01','KP-D02','KP-A01','KP-B01','KP-O01'];
      const validTypes = ['experience','integrated','delivery','service','bodyshop'];
      const validCh = ['direct','authorized'];
      const validSt = ['operating','preparing','closed'];
      const storesOk = Array.isArray(db.stores) && db.stores.length === 7 && db.stores.every(s =>
        s.code && s.name && s.region && s.province && s.city &&
        validTypes.includes(s.storeType) && validCh.includes(s.channel) && validSt.includes(s.status)
      );
      const regionsOk = Array.isArray(REGION_LIST) && REGION_LIST.length === 7 && ['华东','华北','华南','西南','西北','华中','东北'].every(r => REGION_LIST.includes(r));
      const provOk = cityToProvince('南京') === '江苏省' && cityToProvince('武汉') === '湖北省' && cityToProvince('沈阳') === '辽宁省' && cityToProvince('兰州') === '甘肃省' && cityToProvince('上海') === '上海市';
      const empOk = typeof empIdFor === 'function' && empIdFor(0) === 'MI-10001' && empIdFor(10) === 'MI-10011';
      const vm = statsViewModel({ actor: 'hq', range: 'all' });
      const statsOk = vm.allProvinces.length === 4 && vm.allStores.length === 7 && vm.allPeople.length === 10;

      const domains = [...new Set(db.kps.map(k => k.domain))];
      const hasAllOrig = origIds.every(id => db.kps.some(k => k.id === id));
      const noP03 = !db.kps.some(k => k.id === 'KP-P03');
      const splitCnt = db.kps.filter(k => k.channelScope === 'split').length;
      const lvCounts = {
        redline: db.kps.filter(k => k.level === 'redline').length,
        core: db.kps.filter(k => k.level === 'core').length,
        elective: db.kps.filter(k => k.level === 'elective').length
      };
      const kpsOk = db.kps.length === 32 && domains.length === 7 && hasAllOrig && noP03 && splitCnt === 6 && lvCounts.redline === 7 && lvCounts.core === 23 && lvCounts.elective === 2;

      // 旧工作区无损升级幂等测试
      const legacy = {
        kps: [
          { id: 'KP-P01', name: '用户自定义标题', domain: '产品与人车家生态', cars: ['新一代 SU7'], positions: ['零售顾问'], owner: '产品营销部', passScore: 88, subPoints: ['自定义细项'] }
        ]
      };
      syncDictDefaults(legacy);
      const upgradedOnce = { kpsLen: legacy.kps.length, storesLen: legacy.stores.length, keptName: legacy.kps.find(k => k.id === 'KP-P01')?.name, keptPass: legacy.kps.find(k => k.id === 'KP-P01')?.passScore, noP03: !legacy.kps.some(k => k.id === 'KP-P03') };
      syncDictDefaults(legacy);
      const upgradeOk = upgradedOnce.kpsLen === 32 && legacy.kps.length === 32 && upgradedOnce.storesLen === 7 && upgradedOnce.keptName === '用户自定义标题' && upgradedOnce.keptPass === 88 && upgradedOnce.noP03;

      // O1：旧工作区 9 个既有 KP（旧 5 域默认名）升级后平滑映射至新 7 大域，不得裂变成 12 域；自定义域名保持不动
      const legacy9 = { kps: [
        { id: 'KP-P01', name: 'SU7 代际识别与续航选装口径', domain: '产品与车型', positions: ['零售顾问'], passScore: 80 },
        { id: 'KP-P02', name: 'YU7 空间配置与 SU7 Ultra 选装口径', domain: '产品与车型', positions: ['零售顾问'], passScore: 80 },
        { id: 'KP-S01', name: '锁单权益、金融贴息与地补合规边界', domain: '销售与商政', positions: ['零售顾问'], passScore: 85 },
        { id: 'KP-T01', name: '试驾安全核验与辅助驾驶答复红线', domain: '销售与商政', positions: ['试驾专员'], passScore: 90 },
        { id: 'KP-D01', name: '新车交付六步验车与异常处理阻断', domain: '交付与上牌', positions: ['交付专员'], passScore: 85 },
        { id: 'KP-D02', name: 'App 数字钥匙开通与家充报装指引', domain: '交付与上牌', positions: ['交付专员'], passScore: 80 },
        { id: 'KP-A01', name: 'OTA 推送、座舱互联与远程控车排查', domain: '售后与备件', positions: ['服务顾问'], passScore: 80 },
        { id: 'KP-B01', name: '备件加急调拨与三包索赔协同', domain: '售后与备件', positions: ['备件专员'], passScore: 80 },
        { id: 'KP-O01', name: '门店晨会带教与知识纠错治理', domain: '运营与合规', positions: ['门店店长'], passScore: 80 }
      ] };
      syncDictDefaults(legacy9);
      const legacy9Domains = [...new Set(legacy9.kps.map(k => k.domain))];
      const legacy9MapOk =
        ['KP-P01', 'KP-P02'].every(id => legacy9.kps.find(k => k.id === id)?.domain === '产品与人车家生态') &&
        legacy9.kps.find(k => k.id === 'KP-S01')?.domain === '商政、金融与渠道政策' &&
        legacy9.kps.find(k => k.id === 'KP-T01')?.domain === '试驾安全与辅助驾驶合规' &&
        ['KP-D01', 'KP-D02'].every(id => legacy9.kps.find(k => k.id === id)?.domain === '交付、上牌与家充') &&
        ['KP-A01', 'KP-B01'].every(id => legacy9.kps.find(k => k.id === id)?.domain === '售后、技术与备件') &&
        legacy9.kps.find(k => k.id === 'KP-O01')?.domain === '门店运营、带教与合规';
      const legacyCustom = { kps: [{ id: 'KP-P01', name: '自定义域KP', domain: '我的自定义能力域', positions: ['零售顾问'] }] };
      syncDictDefaults(legacyCustom);
      const legacyCustomKept = legacyCustom.kps.find(k => k.id === 'KP-P01')?.domain === '我的自定义能力域' && legacyCustom.kps.length === 32;

      // R1：旧 v7 工作区（无 schemaVersion、仅 9 个旧 KP 旧 5 域、无 db.stores）执行 migrateWorkspace 不得回滚，幂等补齐为 32 KP / 7 大域 / 7 店
      const oldDomainById = { 'KP-P01': '产品与车型', 'KP-P02': '产品与车型', 'KP-S01': '销售与商政', 'KP-T01': '销售与商政', 'KP-D01': '交付与上牌', 'KP-D02': '交付与上牌', 'KP-A01': '售后与备件', 'KP-B01': '售后与备件', 'KP-O01': '运营与合规' };
      const r1OldKps = legacy9.kps.filter(k => origIds.includes(k.id)).map(k => ({
        id: k.id, name: k.id === 'KP-P01' ? '自定义KP-P01名称' : k.name, domain: oldDomainById[k.id],
        positions: [...(k.positions || ['零售顾问'])], passScore: k.passScore || 80, subPoints: ['自定义细项']
      }));
      const r1BakKey = primaryKey + '.bak.v7', r1PrevBak = localStorage.getItem(r1BakKey);
      let r1Mig = null, r1Err = '';
      try { r1Mig = migrateWorkspace({ docs: [{ id: 9001, title: '旧 v7 自定义文档' }], kps: r1OldKps, classes: [], tasks: { services: ['旧v7服务记录'] } }); }
      catch (err) { r1Err = String(err?.message || err); }
      finally { if (r1PrevBak !== null) localStorage.setItem(r1BakKey, r1PrevBak); else localStorage.removeItem(r1BakKey); }
      const r1Domains = [...new Set((r1Mig?.kps || []).map(k => k.domain))];
      const r1 = {
        err: r1Err, sv: r1Mig?.schemaVersion, kps: r1Mig?.kps?.length || 0, domains: r1Domains.length,
        stores: r1Mig?.stores?.length || 0, keptName: r1Mig?.kps?.find(k => k.id === 'KP-P01')?.name || '',
        docs: r1Mig?.docs?.length || 0
      };
      const r1Ok = !r1.err && r1.sv === 8 && r1.kps === 32 && r1.domains === 7 && r1.stores === 7 && r1.keptName === '自定义KP-P01名称' && r1.docs === 1;

      return { storesOk, regionsOk, provOk, empOk, statsOk, kpsOk, upgradeOk, legacy9Len: legacy9.kps.length, legacy9DomainsLen: legacy9Domains.length, legacy9MapOk, legacyCustomKept, r1Ok, r1, domainsLen: domains.length, kpsLen: db.kps.length, splitCnt, lvCounts, upgradedOnce };
    });
    assert(xmCheck.storesOk, `db.stores 校验失败：${JSON.stringify(xmCheck)}`);
    assert(xmCheck.regionsOk && xmCheck.provOk && xmCheck.empOk, `大区/省份/工号字典校验失败：${JSON.stringify(xmCheck)}`);
    assert(xmCheck.statsOk, `stats 口径必须保持 4省/7店/10人：${JSON.stringify(xmCheck)}`);
    assert(xmCheck.kpsOk, `db.kps 必须为 7大域×32KP（避让KP-P03，6区分/7红线/23核心/2进阶）：${JSON.stringify(xmCheck)}`);
    assert(xmCheck.upgradeOk, `旧工作区幂等升级失败：${JSON.stringify(xmCheck.upgradedOnce)}`);
    assert(xmCheck.legacy9Len === 32 && xmCheck.legacy9DomainsLen === 7 && xmCheck.legacy9MapOk && xmCheck.legacyCustomKept, `O1 旧工作区 9 个旧 KP 域名应平滑映射为 7 大域且保留自定义域名（${JSON.stringify({ len: xmCheck.legacy9Len, domains: xmCheck.legacy9DomainsLen, mapOk: xmCheck.legacy9MapOk, customKept: xmCheck.legacyCustomKept })}）`);
    assert(xmCheck.r1Ok, `R1 旧 v7 工作区迁移被误判回滚或未补齐为 32KP/7大域/7店：${JSON.stringify(xmCheck.r1)}`);

    // 三视口验收：1440×900 / 1280×800+手机分屏 / 390×844
    await page.evaluate(() => {
      switchActor('hq');
      splitPhone = false;
      document.body.classList.remove('split-open');
      nav('kp', { kpId: 'KP-A03', kpTab: 'docs' });
    });
    const kpText = await page.evaluate(() => document.querySelector('.kp-hero-panel')?.innerText || '');
    assert(!/NaN|undefined/.test(kpText), `KP-A03 详情区出现 NaN/undefined：${kpText}`);
    assert(kpText.includes('红线强控') && kpText.includes('4 维备料建议'), `KP-A03 缺少等级或备料建议徽标：${kpText}`);

    const viewports = [
      { w: 1440, h: 900, split: false, label: '1440x900' },
      { w: 1280, h: 800, split: true, label: '1280x800+split' },
      { w: 390, h: 844, split: false, label: '390x844' }
    ];
    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await page.evaluate((s) => {
        splitPhone = s;
        document.body.classList.toggle('split-open', s);
        nav('kp', { kpId: 'KP-A03', kpTab: 'docs' });
      }, vp.split);
      await page.waitForTimeout(80);
      const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert(ov <= 1, `XM-B1 kp 页在 ${vp.label} 出现水平溢出：${ov}px`);
    }
    await page.evaluate(() => { splitPhone = false; document.body.classList.remove('split-open'); });
    await page.setViewportSize({ width: 1440, height: 900 });
    assert(errors.length === xmErrBase, `XM-B1 期间出现控制台/页面报错：${errors.slice(xmErrBase).join(' | ')}`);
    pass('XM-B1', 'Batch 1 主数据（7 大区/31 省分/7 家 db.stores）+ 7 大域×32 个标准 KP（避让 KP-P03）与三视口零溢出');
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => { splitPhone = false; document.body.classList.remove('split-open'); try { switchActor('hq'); } catch (_) {} nav('home'); }).catch(() => {});
    fail('XM-B1', 'Batch 1 主数据与 7 大域×32 KP 初始化验收', e.message);
  }

  // XM-B2: Batch 2 高频大规模交互改造（分页/规则圈人/多班次折叠/分业态体检项/渠道与门店类型筛选）与三视口验收
  try {
    const b2ErrBase = errors.length;
    const b2Core = await page.evaluate(() => {
      switchActor('hq');
      // 1) stats 筛选与分页
      nav('stats', { statSub: 'store' });
      const stHasPager = !!document.querySelector('.pager');
      const stHasFilters = !!document.querySelector('[data-k="statChannel"]') && !!document.querySelector('[data-k="statStoreType"]');
      const stHasSticky = !!document.querySelector('.stat-table .col-sticky');

      // 2) docReadDrawer 筛选/排序/分页/汇总
      openDocReadDrawer(101);
      view.docReadView = 'unread'; refreshDocReadDrawer();
      const drHasControls = !!document.querySelector('.modal [data-k="docReadChannel"]') && !!document.querySelector('.modal [data-k="docReadStoreType"]') && !!document.querySelector('.modal [data-k="docReadSort"]');
      const drHasSummary = (document.querySelector('.modal .doc-read-actions')?.innerText || '').includes('汇总命中');
      closeModal();

      // 3) projects:calendar 分页与筛选
      nav('projects', { sub: 'calendar' });
      const calOk = !!document.querySelector('[data-k="calRegion"]') && !!document.querySelector('[data-k="calChannel"]') && !!document.querySelector('[data-k="calOverOnly"]') && !!document.querySelector('.pager');

      // 4) signoffPage 筛选/分页/未签排行
      nav('signoff');
      const sigOk = !!document.querySelector('[data-a="sigStatus"]') && !!document.querySelector('[data-k="sigUrgent"]') && !!document.querySelector('.pager') && !!document.querySelector('.sig-drill');

      // 5) openPushScopeModal 规则圈人 + 实时命中 + 批量粘贴
      const pubCls = db.classes.find(c => canPublishAsset(c));
      if (!pubCls) throw new Error('未找到可配置推送范围的场景课');
      openPushScopeModal('c', pubCls.id);
      const psOk = !!document.querySelector('.modal #psReachBar') && !!document.querySelector('.modal [name="psChannel"]') && !!document.querySelector('.modal [name="psPaste"]') && !!document.querySelector('.modal [data-k="psFilter"]');
      const form = document.querySelector('.modal form[data-f="savePushScope"]');
      if (!form) throw new Error('openPushScopeModal 未打开表单');
      form.querySelector('input[name="mode"][value="custom"]').checked = true;
      form.querySelector('[name="psPaste"]').value = 'MI-10001, HZ-BJ-002';
      const psReach = pushScopeReachPreview(form);
      closeModal();

      // 6) openSignCreateModal 规则圈人
      const signDoc = live().find(signSource);
      openSignCreateModal(signDoc?.id || '');
      const sgOk = !!document.querySelector('#sgReachPreview') && !!document.querySelector('form[data-f="createSignoff"] [name="sgChannel"]') && !!document.querySelector('form[data-f="createSignoff"] [name="sgStoreType"]');
      closeModal();

      // 7) learnerControl & newRemModal 搜索过滤
      nav('learn');
      const lcOk = !!document.querySelector('[data-k="learnerFilter"]') && !!document.querySelector('select[data-k="person"]');
      newRemModal();
      const remOk = !!document.querySelector('.modal [data-k="remPersonQ"]') && !!document.querySelector('.modal [data-rem-person-sel]');
      closeModal();

      // 8) coachChecksForStore 分业态体检项
      const expChecks = coachChecksForStore('experience');
      const delChecks = coachChecksForStore('delivery');
      const bdyChecks = coachChecksForStore('bodyshop');
      const checksOk = expChecks.length === 6 && expChecks[0].k === 'tel2h' &&
        delChecks.some(x => x.k === 'pdi' && x.defKp === 'KP-D01') &&
        bdyChecks.some(x => x.k === 'ehs' && x.defKp === 'KP-A03');

      // 9) CLASS_AREA_KEYWORDS 覆盖华中 / 东北 / 省市
      const kwOk = classRegionGroupOf('武汉') === '华中' && classRegionGroupOf('沈阳') === '东北' && classRegionGroupOf('苏州') === '华东' && classRegionGroupOf('江苏') === '华东';

      // 10) 多班次 >4 默认折叠
      const tmpId = 'PRJ-XM-B2-CLS';
      db.projects.unshift({ id: tmpId, name: '多班次折叠测试', kps: ['KP-P01'], positions: ['零售顾问'], areas: ['全国'], hasOffline: true, classPub: true, classes: ['华东1班','华北1班','华南1班','西南1班','华中1班','东北1班'], classCaps: {}, approver: '总部运营', status: '进行中', due: addDays(today(), 10), log: [] });
      const tmpP = db.projects.find(x => x.id === tmpId);
      view.clsOvExpanded = false;
      const barCollapsed = classOverviewBarHtml(tmpP, {});
      const collapseOk = barCollapsed.includes('展开全部 6 个班次') && !barCollapsed.includes('cls-overview-list');
      db.projects = db.projects.filter(x => x.id !== tmpId);

      // 11) coachHistory 范围隔离 + 分页
      const chHtml = coachHistory(true);
      const chOk = typeof chHtml === 'string';

      return { stHasPager, stHasFilters, stHasSticky, drHasControls, drHasSummary, calOk, sigOk, psOk, psReach, sgOk, lcOk, remOk, checksOk, kwOk, collapseOk, chOk };
    });
    assert(b2Core.stHasPager && b2Core.stHasFilters && b2Core.stHasSticky, `stats 分页/筛选/冻结列校验失败：${JSON.stringify(b2Core)}`);
    assert(b2Core.drHasControls && b2Core.drHasSummary, `docReadDrawer 筛选/排序/汇总校验失败：${JSON.stringify(b2Core)}`);
    assert(b2Core.calOk && b2Core.sigOk, `calendar 或 signoffPage 筛选/分页/未签排行失败：${JSON.stringify(b2Core)}`);
    assert(b2Core.psOk && b2Core.psReach.count >= 2 && b2Core.sgOk, `推送范围/必签规则圈人与批量粘贴失败：${JSON.stringify(b2Core)}`);
    assert(b2Core.lcOk && b2Core.remOk, `learnerControl/newRemModal 搜索器缺失：${JSON.stringify(b2Core)}`);
    assert(b2Core.checksOk && b2Core.kwOk && b2Core.collapseOk && b2Core.chOk, `分业态体检项/7大区匹配/多班次折叠失败：${JSON.stringify(b2Core)}`);

    // 三视口零溢出校验
    const vps = [
      { w: 1440, h: 900, split: false, label: '1440x900' },
      { w: 1280, h: 800, split: true, label: '1280x800+split' },
      { w: 390, h: 844, split: false, label: '390x844' }
    ];
    for (const vp of vps) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      for (const route of [
        { p: 'stats', statSub: 'store' },
        { p: 'projects', sub: 'calendar' },
        { p: 'signoff' },
        { p: 'storeCoach' }
      ]) {
        await page.evaluate(({ r, s }) => {
          splitPhone = s;
          document.body.classList.toggle('split-open', s);
          nav(r.p, r);
        }, { r: route, s: vp.split });
        await page.waitForTimeout(40);
        const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert(ov <= 1, `XM-B2 ${route.p} 在 ${vp.label} 水平溢出：${ov}px`);
      }
    }
    await page.evaluate(() => { splitPhone = false; document.body.classList.remove('split-open'); closeModal(); nav('home'); });
    await page.setViewportSize({ width: 1440, height: 900 });
    assert(errors.length === b2ErrBase, `XM-B2 期间出现控制台/页面报错：${errors.slice(b2ErrBase).join(' | ')}`);
    pass('XM-B2', 'Batch 2 大规模交互改造（分页/规则圈人/多班次折叠/7大区匹配/分业态体检项/渠道与门店类型筛选）与三视口零溢出');
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => { db.projects = (db.projects || []).filter(x => x.id !== 'PRJ-XM-B2-CLS'); splitPhone = false; document.body.classList.remove('split-open'); closeModal(); try { switchActor('hq'); } catch (_) {} nav('home'); }).catch(() => {});
    fail('XM-B2', 'Batch 2 大规模交互改造验收', e.message);
  }

  // XM-B3: Batch 3 统一组织范围选择器 / 树搜索 150ms 防抖 / 按店长聚合催办 / 多店店长与组织口径
  try {
    const b3ErrBase = errors.length;
    const b3Core = await page.evaluate(() => {
      switchActor('hq');
      nav('stats', { statSub: 'store' });
      const regSel = document.querySelector('[data-k="scopeRegion"]');
      const chSel = document.querySelector('[data-k="scopeChannel"]');
      const stSel = document.querySelector('[data-k="scopeStoreType"]');
      const regOpts = regSel ? [...regSel.options].map(o => o.value) : [];
      const barOk = regOpts.length === 8 && ['全国','华东','华北','华南','西南','西北','华中','东北'].every(r => regOpts.includes(r)) && !!chSel && !!stSel;

      // R1 联动校验：切换华东再切换华中，清空越界 statRegion
      view.statRegion = '华北'; view.statProvince = '北京市'; view.statStore = '北京朝阳合生汇店';
      handle('setRegionScope', '华东');
      const r1East = { regScope: view.regScope, statRegion: view.statRegion, statProvince: view.statProvince, statStore: view.statStore, len: statsViewModel({ actor: 'hq' }).storeRows.length };
      handle('setRegionScope', '华中');
      const r1Central = { regScope: view.regScope, statRegion: view.statRegion };
      handle('setRegionScope', '全国');

      // 按店长聚合催办 + 同日去重（不影响逐人 remindDocUnread）
      db.notices = (db.notices || []).filter(n => n.kind !== 'doc_mgr_remind' && n.kind !== 'sign_mgr_remind');
      const dm1 = remindDocUnreadByManager(101);
      const dm2 = remindDocUnreadByManager(101);
      const mgrNotices = (db.notices || []).filter(n => n.kind === 'doc_mgr_remind' && +n.docId === 101);
      const dmOk = dm1.created >= 0 && dm1.stores === dm1.created && dm2.created === 0 && dm2.skipped === dm1.stores && mgrNotices.length === dm1.created;

      // actorScopeDescriptor 覆盖全部 11 个角色
      const allRoles = Object.keys(roles);
      const descs = allRoles.map(r => actorScopeDescriptor(r));
      const descOk = allRoles.length === 11 && descs.every(d => d && d.level && d.label);

      // 配置中心角色权限概览展示「组织覆盖口径」
      nav('config', { cfgSub: 'data' });
      const cfgOk = (document.querySelector('main')?.innerText || '').includes('组织覆盖口径');

      // 店长驾驶舱无写死门店回退验证（仅使用 managerStore / managerStores）
      const mgrSrcOk = typeof managerStores === 'function' && managerStores().length >= 1 && !managerCockpitHtml.toString().includes('上海静安体验店');

      return { barOk, r1East, r1Central, dm1, dm2, dmOk, descOk, cfgOk, mgrSrcOk };
    });
    assert(b3Core.barOk, `统一组织范围选择器缺少 7 大区或渠道/门店类型筛选：${JSON.stringify(b3Core)}`);
    assert(b3Core.r1East.regScope === '华东' && b3Core.r1East.statRegion === '' && b3Core.r1East.len > 0 && b3Core.r1Central.regScope === '华中' && b3Core.r1Central.statRegion === '', `setRegionScope 联动清空失败：${JSON.stringify(b3Core)}`);
    assert(b3Core.dmOk, `按店长聚合催办或同日去重失败：${JSON.stringify(b3Core)}`);
    assert(b3Core.descOk && b3Core.cfgOk && b3Core.mgrSrcOk, `actorScopeDescriptor 或店长驾驶舱校验失败：${JSON.stringify(b3Core)}`);

    // 树搜索 150ms 防抖与保持焦点验收
    await page.evaluate(() => { switchActor('hq'); nav('kp', { kpId: 'KP-P01' }); });
    const kpInp = page.locator('[data-k="kpTreeQ"]');
    await kpInp.fill('A03');
    await page.waitForTimeout(260);
    const debounceRes = await page.evaluate(() => ({
      val: document.querySelector('[data-k="kpTreeQ"]')?.value || '',
      focused: document.activeElement?.dataset?.k === 'kpTreeQ',
      nodes: [...document.querySelectorAll('.kp-node')].map(n => n.dataset.v)
    }));
    assert(debounceRes.val === 'A03' && debounceRes.focused && debounceRes.nodes.includes('KP-A03'), `kpTreeQ 防抖后过滤或焦点恢复失败：${JSON.stringify(debounceRes)}`);
    await page.evaluate(() => { view.kpTreeQ = ''; });

    // F1–F5：权限白名单 / 范围收敛 / 统一范围条 / 必签页范围 / 跨页保持
    const f1f5 = await page.evaluate(() => {
      const toastTxt = () => document.getElementById('toast')?.textContent || '';
      const cleanSignNotices = () => { db.notices = (db.notices || []).filter(n => n.kind !== 'sign_mgr_remind'); };
      const cleanDocNotices = id => { db.notices = (db.notices || []).filter(n => !((n.kind === 'doc_remind' || n.kind === 'doc_mgr_remind') && +n.docId === +id)); };
      const out = {};

      // ===== F1：remindSignoffByManager 白名单 + 范围 =====
      out.f1Roles = ['sales', 'tech', 'support'].map(role => {
        switchActor(role);
        cleanSignNotices();
        const guard = guardAction('remindSignoffByManager', 'SG-01|上海静安体验店');
        const html = signoffPage();
        const btnCnt = (html.match(/data-a="remindSignoffByManager"/g) || []).length;
        const r = remindSignoffByManager('SG-01', '上海静安体验店');
        const directToast = toastTxt();
        const directNotices = db.notices.filter(n => n.kind === 'sign_mgr_remind').length;
        handle('remindSignoffByManager', 'SG-01|上海静安体验店');
        const handleToast = toastTxt();
        const handleNotices = db.notices.filter(n => n.kind === 'sign_mgr_remind').length;
        return { role, guard, btnCnt, r, directToast, directNotices, handleToast, handleNotices };
      });

      switchActor('regional');
      cleanSignNotices();
      const regOutStore = remindSignoffByManager('SG-01', '北京朝阳合生汇店');
      const regOutNotices = db.notices.filter(n => n.kind === 'sign_mgr_remind').length;
      cleanSignNotices();
      const regAll = remindSignoffByManager('SG-01');
      const regNotices = db.notices.filter(n => n.kind === 'sign_mgr_remind').map(n => n.store);
      const regPgF1 = signProgress(db.signoffs.find(s => s.id === 'SG-01'));
      out.f1Regional = {
        outCreated: regOutStore.created, outNotices: regOutNotices,
        allCreated: regAll.created, stores: regNotices,
        targetStores: [...new Set(regPgF1.targets.map(t => people[t.i]?.[2]))],
        targetRegions: [...new Set(regPgF1.targets.map(t => cityToRegion(people[t.i]?.[3] || '')))],
      };
      cleanSignNotices();

      switchActor('manager');
      cleanSignNotices();
      const mgrOutStore = remindSignoffByManager('SG-01', '北京朝阳合生汇店');
      const mgrOutNotices = db.notices.filter(n => n.kind === 'sign_mgr_remind').length;
      cleanSignNotices();
      const mgrAll = remindSignoffByManager('SG-01');
      const mgrNotices = db.notices.filter(n => n.kind === 'sign_mgr_remind').map(n => n.store);
      out.f1Manager = { outCreated: mgrOutStore.created, outNotices: mgrOutNotices, allCreated: mgrAll.created, stores: mgrNotices };
      cleanSignNotices();

      // ===== F5：signoffPage 按区域/门店收敛 =====
      switchActor('hq');
      const hqPg = signProgress(db.signoffs.find(s => s.id === 'SG-01'));
      const hqNames = hqPg.targets.map(t => t.name);
      switchActor('regional');
      const regPg5 = signProgress(db.signoffs.find(s => s.id === 'SG-01'));
      nav('signoff');
      const regMain = document.querySelector('main')?.innerText || '';
      out.f5Regional = {
        hqHasOutside: hqNames.includes('顾宁') || hqNames.includes('唐宁') || hqNames.includes('林清'),
        targets: regPg5.targets.length, hqTargets: hqPg.targets.length,
        allInRegion: regPg5.targets.every(t => cityToRegion(people[t.i]?.[3] || '') === '华东'),
        rate: regPg5.rate, rateShown: regMain.includes(regPg5.rate + '% 完成'),
        leaks: ['顾宁', '唐宁', '林清', '北京朝阳合生汇店', '成都太古里体验店'].filter(n => regMain.includes(n)),
        btnCnt: document.querySelectorAll('main [data-a="remindSignoffByManager"]').length,
      };
      switchActor('manager');
      const mgrPg5 = signProgress(db.signoffs.find(s => s.id === 'SG-01'));
      nav('signoff');
      const mgrMain = document.querySelector('main')?.innerText || '';
      out.f5Manager = {
        targets: mgrPg5.targets.length,
        allOwnStore: mgrPg5.targets.every(t => people[t.i]?.[2] === managerStore()),
        rate: mgrPg5.rate, rateShown: mgrMain.includes(mgrPg5.rate + '% 完成'),
        leaks: ['顾宁', '唐宁', '林清', '周航', '林悦', '北京朝阳合生汇店', '成都太古里体验店'].filter(n => mgrMain.includes(n)),
        btnCnt: document.querySelectorAll('main [data-a="remindSignoffByManager"]').length,
      };

      // ===== F2：催读提醒白名单 + 失效文档拦截 =====
      out.f2Roles = ['tech', 'support'].map(role => {
        switchActor(role);
        cleanDocNotices(125); cleanDocNotices(129);
        const g1 = guardAction('remindDocUnreadByManager', 125);
        const g2 = guardAction('remindDocUnread', 125);
        remindDocUnreadByManager(125);
        const t1 = toastTxt();
        const n1 = db.notices.filter(n => (n.kind === 'doc_mgr_remind' || n.kind === 'doc_remind') && +n.docId === 125).length;
        handle('remindDocUnreadByManager', 125);
        const th = toastTxt();
        remindDocUnread(125);
        const t2 = toastTxt();
        const n2 = db.notices.filter(n => (n.kind === 'doc_mgr_remind' || n.kind === 'doc_remind') && +n.docId === 125).length;
        return { role, g1, g2, t1, n1, th, t2, n2 };
      });
      switchActor('hq');
      cleanDocNotices(129);
      remindDocUnread(129);
      const expT1 = toastTxt();
      remindDocUnreadByManager(129);
      const expT2 = toastTxt();
      const expNotices = db.notices.filter(n => (n.kind === 'doc_remind' || n.kind === 'doc_mgr_remind') && +n.docId === 129).length;
      out.f2Expired = { scope125: doc(125)?.scope, expired129: !valid(doc(129)), expT1, expT2, expNotices };

      // ===== F3：manager / regional 范围越界（补训、入店辅导、演练回复） =====
      switchActor('manager');
      const mgrStore = managerStore();
      const mgrOutPersons = people.map((p, i) => ({ i, name: p[0], store: p[2] })).filter(x => !personInScope(x.i)).map(x => x.name);
      newRemModal();
      const remOptsMgr = [...document.querySelectorAll('.modal [data-rem-person-sel] option')].map(o => o.textContent);
      closeModal();
      const remCount0 = db.remedials.length;
      const addOutToasts = ['3', '8', '1'].map(pid => { addRem({ person: pid, kp: 'KP-P01', src: '错题专项', reason: '越界补训', due: today() }); return toastTxt(); });
      const remCount1 = db.remedials.length;
      newCoachCaseModal();
      const caseOptsMgr = [...document.querySelectorAll('.modal select[name="storePick"] option')].map(o => o.value).filter(v => v !== '__custom__');
      closeModal();
      const caseCount0 = db.storeCases.length;
      saveNewCoachCase({ storePick: '武汉光谷体验中心', city: '武汉' });
      const caseOutToast1 = toastTxt();
      saveNewCoachCase({ storePick: '__custom__', customStore: '北京朝阳合生汇店', city: '北京' });
      const caseOutToast2 = toastTxt();
      const caseCount1 = db.storeCases.length;
      addCoachLogModal();
      const logStoresMgr = [...document.querySelectorAll('#coachStoreList option')].map(o => o.value);
      closeModal();
      const logCount0 = db.storeCoaching.length;
      saveCoachLog({ store: '北京朝阳合生汇店', target: '顾宁（零售顾问）', cat: '能力与话术', kp: '', obs: '越界观察', action: '无', date: today(), status: '已跟进' });
      const logOutToast1 = toastTxt();
      saveCoachLog({ store: '武汉光谷体验中心', target: '某员工', cat: '能力与话术', kp: '', obs: '越界观察', action: '无', date: today(), status: '已跟进' });
      const logOutToast2 = toastTxt();
      const logCount1 = db.storeCoaching.length;
      closeModal();
      addCoachLogModal('edit:SC-02');
      const editOutToast = toastTxt();
      const editOutModal = !!document.querySelector('.modal');
      closeModal();
      viewCoachLog('SC-02');
      const viewOutToast = toastTxt();
      const viewOutModal = !!document.querySelector('.modal');
      closeModal();
      const prevCoaching = db.coaching;
      const drillV = drillById('DR-01')?.v || '';
      db.coaching = [
        { id: 99001, drillId: 'DR-01', i: 0, person: 0, v: drillV, date: today(), answers: ['', ''], score: 88, shared: true, reply: '' },
        { id: 99002, drillId: 'DR-01', i: 0, person: 3, v: drillV, date: today(), answers: ['', ''], score: 80, shared: true, reply: '' },
        { id: 99003, drillId: 'DR-01', i: 0, person: 8, v: drillV, date: today(), answers: ['', ''], score: 80, shared: true, reply: '' },
      ];
      view.chStatus = '全部'; view.chStore = '全部';
      const mgrCoachHtml = coachHistory(true);
      coachReply({ id: 99002, reply: '越界点评' });
      const mgrReplyOutToast = toastTxt();
      const mgrOutReply = db.coaching.find(x => x.id === 99002)?.reply || '';
      recordCoach(99002, true);
      const mgrRecordOutToast = toastTxt();
      const mgrRecordOutModal = !!document.querySelector('.modal');
      closeModal();
      coachReply({ id: 99001, reply: '本店带教点评' });
      const mgrOwnReplyOk = db.coaching.find(x => x.id === 99001)?.reply === '本店带教点评';
      db.notices = (db.notices || []).filter(n => !String(n.text || '').includes('陈晓 的演练已收到店长点评'));
      out.f3Manager = {
        mgrStore, mgrOutPersons,
        remOptsOk: remOptsMgr.length > 0 && remOptsMgr.every(t => t.includes(mgrStore)) && !remOptsMgr.some(t => /顾宁|唐宁|林悦|周航|许工|林清/.test(t)),
        remBlocked: remCount1 === remCount0 && addOutToasts.every(t => t.includes('管理范围')),
        caseOptsMgr, caseBlocked: caseCount1 === caseCount0 && caseOutToast1.includes('仅可') && caseOutToast2.includes('仅可'),
        logStoresMgr, logBlocked: logCount1 === logCount0 && logOutToast1.includes('仅可') && logOutToast2.includes('仅可'),
        editOutBlocked: !editOutModal && editOutToast.includes('无权编辑'),
        viewOutBlocked: !viewOutModal && viewOutToast.includes('仅可查看'),
        coachHistoryOk: mgrCoachHtml.includes('陈晓') && !mgrCoachHtml.includes('顾宁') && !mgrCoachHtml.includes('唐宁'),
        replyOutBlocked: mgrOutReply === '' && mgrReplyOutToast.includes('仅可点评'),
        recordOutBlocked: !mgrRecordOutModal && mgrRecordOutToast.includes('仅可查看'),
        ownReplyOk: mgrOwnReplyOk,
      };
      delete db.coaching;

      switchActor('regional');
      newRemModal();
      const remOptsReg = [...document.querySelectorAll('.modal [data-rem-person-sel] option')].map(o => o.textContent);
      closeModal();
      const remReg0 = db.remedials.length;
      const addRegOutToasts = ['3', '5', '8'].map(pid => { addRem({ person: pid, kp: 'KP-P01', src: '错题专项', reason: '越区补训', due: today() }); return toastTxt(); });
      const remReg1 = db.remedials.length;
      newCoachCaseModal();
      const caseOptsReg = [...document.querySelectorAll('.modal select[name="storePick"] option')].map(o => o.value).filter(v => v !== '__custom__');
      closeModal();
      const caseReg0 = db.storeCases.length;
      saveNewCoachCase({ storePick: '武汉光谷体验中心', city: '武汉' });
      const caseRegToast = toastTxt();
      const caseReg1 = db.storeCases.length;
      addCoachLogModal();
      const logStoresReg = [...document.querySelectorAll('#coachStoreList option')].map(o => o.value);
      closeModal();
      const logReg0 = db.storeCoaching.length;
      saveCoachLog({ store: '北京朝阳合生汇店', target: '顾宁（零售顾问）', cat: '能力与话术', kp: '', obs: '越区观察', action: '无', date: today(), status: '已跟进' });
      const logRegToast = toastTxt();
      const logReg1 = db.storeCoaching.length;
      db.coaching = [
        { id: 99001, drillId: 'DR-01', i: 0, person: 0, v: drillV, date: today(), answers: ['', ''], score: 88, shared: true, reply: '' },
        { id: 99002, drillId: 'DR-01', i: 0, person: 3, v: drillV, date: today(), answers: ['', ''], score: 80, shared: true, reply: '' },
        { id: 99003, drillId: 'DR-01', i: 0, person: 8, v: drillV, date: today(), answers: ['', ''], score: 80, shared: true, reply: '' },
      ];
      view.chStatus = '全部'; view.chStore = '全部';
      const regCoachHtml = coachHistory(true);
      coachReply({ id: 99002, reply: '越区点评' });
      const regReplyToast1 = toastTxt();
      coachReply({ id: 99003, reply: '越区点评' });
      const regReplyToast2 = toastTxt();
      recordCoach(99002, true);
      const regRecordToast = toastTxt();
      const regRecordModal = !!document.querySelector('.modal');
      closeModal();
      delete db.coaching;
      const regStoresAllowed = ['上海静安体验店', '杭州滨江交付中心', '上海浦东服务中心', '华东技术支持中心', '苏州园区中心店', '南京新街口体验店'];
      out.f3Regional = {
        remOptsOk: remOptsReg.length > 0 && remOptsReg.every(t => regStoresAllowed.some(st => t.includes(st))) && !remOptsReg.some(t => /顾宁|唐宁|林清/.test(t)) && remOptsReg.some(t => t.includes('林悦')),
        remBlocked: remReg1 === remReg0 && addRegOutToasts.every(t => t.includes('管理范围')),
        caseOptsReg,
        caseOptsOk: caseOptsReg.every(v => regStoresAllowed.includes(v)) && regStoresAllowed.every(v => caseOptsReg.includes(v)),
        caseBlocked: caseReg1 === caseReg0 && caseRegToast.includes('仅可'),
        logStoresReg,
        logStoresOk: logStoresReg.every(v => regStoresAllowed.includes(v)) && regStoresAllowed.every(v => logStoresReg.includes(v)),
        logBlocked: logReg1 === logReg0 && logRegToast.includes('仅可'),
        coachHistoryOk: regCoachHtml.includes('陈晓') && !regCoachHtml.includes('顾宁') && !regCoachHtml.includes('唐宁'),
        replyOutBlocked: regReplyToast1.includes('仅可点评') && regReplyToast2.includes('仅可点评') && db.coaching === undefined,
        recordOutBlocked: !regRecordModal && regRecordToast.includes('仅可查看'),
      };
      if (prevCoaching === undefined) delete db.coaching; else db.coaching = prevCoaching;

      // ===== F4：统一范围条渠道/门店类型真实过滤 + 跨页保持 =====
      switchActor('hq');
      handle('setRegionScope', '全国');
      nav('stats', { statSub: 'store' });
      handle('setRegionScope', '华东');
      const stSel = document.querySelector('[data-k="scopeStoreType"]');
      stSel.value = 'service';
      stSel.dispatchEvent(new Event('change', { bubbles: true }));
      const vm4 = statsViewModel({ actor: 'hq' });
      const rows4 = [...document.querySelectorAll('.stat-table tbody tr.stat-row')].map(r => r.dataset.v);
      const state4a = { regScope: view.regScope, channel: view.scopeChannel, storeType: view.scopeStoreType };
      nav('storeCoach', { scTab: 'cases', caseStage: 'all' });
      const state4b = { p: view.p, regScope: view.regScope, channel: view.scopeChannel, storeType: view.scopeStoreType };
      const scTxt4 = document.querySelector('main')?.innerText || '';
      const scCases4 = (db.storeCases || []).filter(coachingInScope).map(c => c.store);
      const scLogs4 = (db.storeCoaching || []).filter(coachingInScope).length;
      nav('projects', { sub: 'calendar' });
      const state4c = { p: view.p, regScope: view.regScope, channel: view.scopeChannel, storeType: view.scopeStoreType };
      const prjTxt4 = document.querySelector('main')?.innerText || '';
      nav('stats', { statSub: 'store' });
      const rows4b = [...document.querySelectorAll('.stat-table tbody tr.stat-row')].map(r => r.dataset.v);
      handle('setRegionScope', '全国');
      nav('stats', { statSub: 'store' });
      const vmReset = statsViewModel({ actor: 'hq' });
      out.f4 = {
        state4a, rows4, vmStores: vm4.allStores.map(s => s.store), vmPeople: vm4.allPeople.length,
        state4b, scTxtOk: scTxt4.includes('上海浦东服务中心') && !scTxt4.includes('上海静安体验店') && !scTxt4.includes('杭州滨江交付中心'),
        scCases4, scLogs4,
        state4c, prjTxtOk: prjTxt4.includes('上海浦东服务中心') && prjTxt4.includes('华东技术支持中心') && !prjTxt4.includes('上海静安体验店'),
        rows4b, resetStores: vmReset.allStores.length, resetStoreType: view.scopeStoreType,
      };

      switchActor('hq');
      nav('home');
      return out;
    });

    for (const r of f1f5.f1Roles) {
      assert(r.guard === false && r.btnCnt === 0 && r.directNotices === 0 && r.handleNotices === 0 && r.directToast.includes('无权限') && r.handleToast.includes('暂无该项操作权限'), `F1 ${r.role} 调 remindSignoffByManager 未被拦截或按钮泄露（${JSON.stringify(r)}）`);
    }
    assert(f1f5.f1Regional.outCreated === 0 && f1f5.f1Regional.outNotices === 0 && f1f5.f1Regional.allCreated >= 1 && f1f5.f1Regional.stores.every(st => ['上海静安体验店', '上海浦东服务中心'].includes(st)) && f1f5.f1Regional.targetStores.every(st => ['上海静安体验店', '杭州滨江交付中心', '上海浦东服务中心', '华东技术支持中心'].includes(st)) && f1f5.f1Regional.targetRegions.every(rg => rg === '华东'), `F1 regional 催办范围未严格限本大区（${JSON.stringify(f1f5.f1Regional)}）`);
    assert(f1f5.f1Manager.outCreated === 0 && f1f5.f1Manager.outNotices === 0 && f1f5.f1Manager.allCreated >= 1 && f1f5.f1Manager.stores.every(st => st === '上海静安体验店'), `F1 manager 催办范围未严格限本店（${JSON.stringify(f1f5.f1Manager)}）`);
    assert(f1f5.f5Regional.hqHasOutside && f1f5.f5Regional.targets < f1f5.f5Regional.hqTargets && f1f5.f5Regional.allInRegion && f1f5.f5Regional.rateShown && f1f5.f5Regional.leaks.length === 0 && f1f5.f5Regional.btnCnt > 0, `F5 regional 必签页未按大区收敛或完成率异常（${JSON.stringify(f1f5.f5Regional)}）`);
    assert(f1f5.f5Manager.targets < f1f5.f5Regional.targets && f1f5.f5Manager.allOwnStore && f1f5.f5Manager.rateShown && f1f5.f5Manager.leaks.length === 0 && f1f5.f5Manager.btnCnt > 0, `F5 manager 必签页未按本店收敛或完成率异常（${JSON.stringify(f1f5.f5Manager)}）`);
    for (const r of f1f5.f2Roles) {
      assert(r.g1 === false && r.g2 === false && r.n1 === 0 && r.n2 === 0 && r.t1.includes('无权限') && r.t2.includes('无权限') && r.th.includes('暂无该项操作权限'), `F2 ${r.role} 催读提醒穿透联合文档或按钮未被拦截（${JSON.stringify(r)}）`);
    }
    assert(f1f5.f2Expired.scope125 === 'joint' && f1f5.f2Expired.expired129 && f1f5.f2Expired.expT1.includes('仅已生效文档可发起催办') && f1f5.f2Expired.expT2.includes('仅已生效文档可发起催办') && f1f5.f2Expired.expNotices === 0, `F2 失效文档催办未拦截（${JSON.stringify(f1f5.f2Expired)}）`);
    const f3m = f1f5.f3Manager, f3r = f1f5.f3Regional;
    assert(f3m.remOptsOk && f3m.remBlocked && JSON.stringify(f3m.caseOptsMgr) === JSON.stringify(['上海静安体验店']) && f3m.caseBlocked && JSON.stringify(f3m.logStoresMgr) === JSON.stringify(['上海静安体验店']) && f3m.logBlocked && f3m.editOutBlocked && f3m.viewOutBlocked && f3m.coachHistoryOk && f3m.replyOutBlocked && f3m.recordOutBlocked && f3m.ownReplyOk, `F3 manager 范围越界拦截失败（${JSON.stringify(f3m)}）`);
    assert(f3r.remOptsOk && f3r.remBlocked && f3r.caseOptsOk && f3r.caseBlocked && f3r.logStoresOk && f3r.logBlocked && f3r.coachHistoryOk && f3r.replyOutBlocked && f3r.recordOutBlocked, `F3 regional 范围越界拦截失败（${JSON.stringify(f3r)}）`);
    const f4 = f1f5.f4;
    assert(f4.state4a.regScope === '华东' && f4.state4a.storeType === 'service' && f4.rows4.length === 2 && JSON.stringify(f4.rows4) === JSON.stringify(f4.vmStores) && f4.vmPeople === 3 && f4.vmStores.every(st => ['上海浦东服务中心', '华东技术支持中心'].includes(st)) && !f4.rows4.includes('上海静安体验店'), `F4 统一范围条未真实过滤 stats 数据（${JSON.stringify(f4)}）`);
    assert(f4.state4b.p === 'storeCoach' && f4.state4b.regScope === '华东' && f4.state4b.storeType === 'service' && f4.state4b.channel === '全部' && f4.scTxtOk && JSON.stringify(f4.scCases4) === JSON.stringify(['上海浦东服务中心']) && f4.scLogs4 === 0, `F4 范围态跨页到 storeCoach 丢失或台账未收敛（${JSON.stringify(f4)}）`);
    assert(f4.state4c.p === 'projects' && f4.state4c.regScope === '华东' && f4.state4c.storeType === 'service' && f4.prjTxtOk && JSON.stringify(f4.rows4b) === JSON.stringify(f4.rows4) && f4.resetStores === 7 && f4.resetStoreType === '全部', `F4 范围态跨页到 projects 丢失或重置异常（${JSON.stringify(f4)}）`);

    // F6 / F7：弹窗死筛选清理 + 搜索/筛选重置页码
    const f6f7 = await page.evaluate(() => {
      const toastTxt = () => document.getElementById('toast')?.textContent || '';
      const out = {};
      switchActor('hq');
      // ===== F6：manageClassesModal / viewProjectDetail 无死 clsOvQ，clsMgrQ 过滤正常 =====
      const f6Id = 'PRJ-F6-CLS';
      db.projects = (db.projects || []).filter(p => p.id !== f6Id);
      db.projects.unshift({ id: f6Id, name: 'F6 多班次死筛选回归', kps: ['KP-P01'], positions: ['零售顾问'], areas: ['全国'], hasOffline: true, classPub: true, classes: ['华东1班', '华东2班', '华东3班', '华北1班', '华南1班', '成都1班'], classCaps: {}, approver: '总部运营', status: '进行中', due: addDays(today(), 10), log: [], modules: ['线下'] });
      save();
      view.clsOvQ = ''; view.clsMgrQ = '';
      manageClassesModal(f6Id);
      const mHasOvQ = !!document.querySelector('.modal [data-k="clsOvQ"]');
      const mHasMgrQ = !!document.querySelector('.modal [data-k="clsMgrQ"]');
      const mRows0 = document.querySelectorAll('.modal .cls-row').length;
      const mgrInp = document.querySelector('.modal [data-k="clsMgrQ"]');
      mgrInp.value = '华东';
      mgrInp.dispatchEvent(new Event('input', { bubbles: true }));
      const mRows1 = document.querySelectorAll('.modal .cls-row').length;
      const mRowsTxt = [...document.querySelectorAll('.modal .cls-row')].map(r => r.dataset.clsRow);
      const mFilterTxt = document.querySelector('.modal')?.innerText || '';
      closeModal();
      viewProjectDetail(f6Id);
      const dHasOvQ = !!document.querySelector('.modal [data-k="clsOvQ"]');
      const dTxt = document.querySelector('.modal')?.innerText || '';
      closeModal();
      const ovHtmlHidden = classOverviewBarHtml(db.projects.find(p => p.id === f6Id), { hideOpen: true });
      db.projects = db.projects.filter(p => p.id !== f6Id);
      view.clsOvQ = ''; view.clsMgrQ = '';
      save();
      out.f6 = { mHasOvQ, mHasMgrQ, mRows0, mRows1, mRowsTxt, mFilterTxtOk: mFilterTxt.includes('3/6 班'), dHasOvQ, dTxtOk: dTxt.includes('班次与容量概览'), ovHtmlHidden: !ovHtmlHidden.includes('clsOvQ') };

      // ===== F7：manage 搜索/筛选与学情搜索重置页码 =====
      nav('manage');
      handle('setPage', 'mgPg:2');
      const onPg2 = view.mgPg === 2;
      let form = document.querySelector('main form[data-f="words"]');
      form.elements.q.value = 'SU7';
      form.requestSubmit();
      const afterSearchPg = view.mgPg;
      const afterSearchRows = document.querySelectorAll('.cms-table tbody tr').length;
      form = document.querySelector('main form[data-f="words"]');
      form.elements.q.value = '';
      form.requestSubmit();
      const afterClearPg = view.mgPg;
      handle('setPage', 'mgPg:2');
      const tplSel = document.querySelector('main [data-k="tplFilter"]');
      tplSel.value = 'qa';
      tplSel.dispatchEvent(new Event('change', { bubbles: true }));
      const afterTplPg = view.mgPg;
      const tplSel2 = document.querySelector('main [data-k="tplFilter"]');
      tplSel2.value = '全部类型';
      tplSel2.dispatchEvent(new Event('change', { bubbles: true }));
      handle('setPage', 'mgPg:2');
      handle('tab', '已发布');
      const afterTabPg = view.mgPg;
      handle('tab', '全部');
      view.words = '';

      nav('stats', { statSub: 'store' });
      view.statStoreQ = ''; view.stStorePg = 2; render(true);
      form = document.querySelector('main form[data-f="statStoreSearch"]');
      form.elements.q.value = '上海';
      form.requestSubmit();
      const statStorePg = view.stStorePg;
      form = document.querySelector('main form[data-f="statStoreSearch"]');
      form.elements.q.value = '';
      form.requestSubmit();
      const statStorePgClear = view.stStorePg;
      nav('stats', { statSub: 'people' });
      view.statPplQ = ''; view.stPplPg = 2; render(true);
      form = document.querySelector('main form[data-f="statPplSearch"]');
      form.elements.q.value = '陈';
      form.requestSubmit();
      const statPplPg = view.stPplPg;
      form = document.querySelector('main form[data-f="statPplSearch"]');
      form.elements.q.value = '';
      form.requestSubmit();

      openDocReadDrawer(105);
      view.docReadView = 'unread'; view.drUnreadPg = 2; refreshDocReadDrawer();
      form = document.querySelector('.modal form[data-f="docReadSearch"]');
      form.elements.q.value = '陈';
      form.requestSubmit();
      const drUnreadPg = view.drUnreadPg;
      closeModal();
      out.f7 = { onPg2, afterSearchPg, afterSearchRows, afterClearPg, afterTplPg, afterTabPg, statStorePg, statStorePgClear, statPplPg, drUnreadPg };

      view.words = ''; view.tplFilter = '全部类型'; view.gran = '全部粒度'; view.statStoreQ = ''; view.statPplQ = ''; view.docReadQ = '';
      closeModal(); dirty = false; switchActor('hq'); nav('home');
      return out;
    });
    const f6 = f6f7.f6, f7 = f6f7.f7;
    assert(!f6.mHasOvQ && f6.mHasMgrQ && f6.mRows0 === 6 && f6.mRows1 === 3 && JSON.stringify(f6.mRowsTxt) === JSON.stringify(['华东1班', '华东2班', '华东3班']) && f6.mFilterTxtOk && !f6.dHasOvQ && f6.dTxtOk && f6.ovHtmlHidden, `F6 弹窗内仍渲染死 clsOvQ 或 clsMgrQ 过滤异常（${JSON.stringify(f6)}）`);
    assert(f7.onPg2 && f7.afterSearchPg === 1 && f7.afterSearchRows > 0 && f7.afterClearPg === 1 && f7.afterTplPg === 1 && f7.afterTabPg === 1 && f7.statStorePg === 1 && f7.statStorePgClear === 1 && f7.statPplPg === 1 && f7.drUnreadPg === 1, `F7 搜索/筛选未重置页码（${JSON.stringify(f7)}）`);

    // R2 / R3：动作级越界写拦截 + 门店归属忽略脏 city + 新建档案城市推断
    const r2r3 = await page.evaluate(() => {
      const toastTxt = () => document.getElementById('toast')?.textContent || '';
      const out = {};

      // ===== R2：manager 外店 coachLogStatus / 他人 shareCoach 均拦截零变化 =====
      switchActor('manager');
      const sc02 = db.storeCoaching.find(x => x.id === 'SC-02');
      const sc02Before = sc02?.status || '';
      handle('coachLogStatus', 'SC-02:待复查');
      const statusOutToast = toastTxt();
      const statusOutBlocked = (sc02?.status || '') === sc02Before && statusOutToast.includes('暂无该项操作权限');
      const sc01 = db.storeCoaching.find(x => x.id === 'SC-01');
      const sc01Before = sc01?.status || '';
      if (sc01) sc01.status = '已跟进';
      handle('coachLogStatus', 'SC-01:待复查');
      const statusOwnOk = (sc01?.status || '') === '待复查';
      if (sc01) sc01.status = sc01Before;
      save();
      const prevCoaching = db.coaching;
      const drillV = drillById('DR-01')?.v || '';
      const noticesBefore = (db.notices || []).length;
      db.coaching = [
        { id: 99101, drillId: 'DR-01', i: 0, person: 0, v: drillV, date: today(), answers: ['', ''], score: 88, shared: false, reply: '' },
        { id: 99102, drillId: 'DR-01', i: 0, person: 6, v: drillV, date: today(), answers: ['', ''], score: 85, shared: false, reply: '' }
      ];
      handle('shareCoach', 99101);
      const shareOutToast = toastTxt();
      const shareOutBlocked = db.coaching.find(x => x.id === 99101)?.shared === false && shareOutToast.includes('暂无该项操作权限');
      handle('shareCoach', 99102);
      const shareOwnOk = db.coaching.find(x => x.id === 99102)?.shared === true;
      if ((db.notices || []).length > noticesBefore) db.notices.splice(0, (db.notices || []).length - noticesBefore);
      if (prevCoaching === undefined) delete db.coaching; else db.coaching = prevCoaching;
      out.r2 = { sc02Before, sc02After: sc02?.status, statusOutToast, statusOutBlocked, statusOwnOk, shareOutToast, shareOutBlocked, shareOwnOk };

      // ===== R3：选武汉自动归武汉；强造 city=杭州 切 regional（华东）仍不可见不可打开 =====
      switchActor('hq');
      newCoachCaseModal();
      const cityOpts = [...document.querySelectorAll('.modal select[name="city"] option')].map(o => o.value);
      const storeSel = document.querySelector('.modal select[name="storePick"]');
      storeSel.value = '武汉光谷体验中心';
      storeSel.dispatchEvent(new Event('change', { bubbles: true }));
      const cityAfterPick = document.querySelector('.modal select[name="city"]')?.value || '';
      closeModal();
      saveNewCoachCase({ storePick: '武汉光谷体验中心', city: '杭州' });
      const created = db.storeCases.find(c => c.store === '武汉光谷体验中心');
      const createdId = created?.id || '';
      const savedCity = created?.city || '';
      const savedProvince = created?.province || '';
      if (created) created.city = '杭州';
      save();
      switchActor('regional');
      const regCases = (db.storeCases || []).filter(coachingInScope);
      const regVisible = regCases.some(c => c.id === createdId);
      const regStoreScope = typeof coachStoreInScope === 'function' ? coachStoreInScope('武汉光谷体验中心') : null;
      const regGuard = guardAction('setCaseCheck', createdId + '|tel2h|ok');
      nav('storeCoach', { scMain: 'coach', caseId: createdId });
      const txt1 = document.querySelector('main')?.innerText || '';
      handle('openCoachCase', createdId);
      const txt2 = document.querySelector('main')?.innerText || '';
      const notOpened = !txt1.includes('4 步完成单店辅导') && !txt1.includes('武汉光谷体验中心') && !txt2.includes('4 步完成单店辅导') && !txt2.includes('武汉光谷体验中心');
      out.r3 = {
        createdId, cityOptsOk: ['武汉', '重庆', '天津', '广州', '深圳'].every(c => cityOpts.includes(c)),
        cityAfterPick, savedCity, savedProvince, regVisible, regStoreScope, regGuard, notOpened
      };
      db.storeCases = (db.storeCases || []).filter(c => c.id !== createdId);
      view.caseId = ''; view.caseViewStage = ''; save();
      closeModal(); dirty = false; switchActor('hq'); nav('home');
      return out;
    });
    const r2 = r2r3.r2, r3 = r2r3.r3;
    assert(r2.statusOutBlocked && r2.statusOwnOk && r2.shareOutBlocked && r2.shareOwnOk, `R2 coachLogStatus / shareCoach 越界写拦截或本店本人放行异常（${JSON.stringify(r2)}）`);
    assert(!!r3.createdId && r3.cityOptsOk && r3.cityAfterPick === '武汉' && r3.savedCity === '武汉' && r3.savedProvince === '湖北省' && r3.regVisible === false && r3.regStoreScope === false && r3.regGuard === false && r3.notOpened, `R3 新建档案城市推断或跨区脏 city 隔离失败（${JSON.stringify(r3)}）`);

    // 三视口零溢出校验
    const vps = [
      { w: 1440, h: 900, split: false, label: '1440x900' },
      { w: 1280, h: 800, split: true, label: '1280x800+split' },
      { w: 390, h: 844, split: false, label: '390x844' }
    ];
    for (const vp of vps) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      for (const route of [
        { p: 'stats', statSub: 'store' },
        { p: 'signoff' },
        { p: 'config', cfgSub: 'data' }
      ]) {
        await page.evaluate(({ r, s }) => {
          splitPhone = s;
          document.body.classList.toggle('split-open', s);
          nav(r.p, r);
        }, { r: route, s: vp.split });
        await page.waitForTimeout(40);
        const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert(ov <= 1, `XM-B3 ${route.p} 在 ${vp.label} 水平溢出：${ov}px`);
      }
      // manager 驾驶舱三视口检查
      await page.evaluate((s) => {
        splitPhone = s;
        document.body.classList.toggle('split-open', s);
        switchActor('manager'); nav('home');
      }, vp.split);
      await page.waitForTimeout(40);
      const ovMgr = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert(ovMgr <= 1, `XM-B3 manager 驾驶舱在 ${vp.label} 水平溢出：${ovMgr}px`);
    }
    await page.evaluate(() => { splitPhone = false; document.body.classList.remove('split-open'); switchActor('hq'); nav('home'); });
    await page.setViewportSize({ width: 1440, height: 900 });
    assert(errors.length === b3ErrBase, `XM-B3 期间出现控制台/页面报错：${errors.slice(b3ErrBase).join(' | ')}`);
    pass('XM-B3', 'Batch 3 统一组织范围选择器/树搜索 150ms 防抖/按店长聚合催办/多店店长与组织口径及三视口零溢出');
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => { view.kpTreeQ = ''; splitPhone = false; document.body.classList.remove('split-open'); try { switchActor('hq'); } catch (_) {} nav('home'); }).catch(() => {});
    fail('XM-B3', 'Batch 3 统一组织范围选择器与收尾改造验收', e.message);
  }

  // KP-LINK: 知识点（KP）链路 5 项克制精修专项验收
  try {
    const klErrBase = errors.length;
    const klCheck = await page.evaluate(() => {
      switchActor('hq');
      // 1. 4 个红线 KP（T04/C03/A03/O04）均已具备知识 + confirmed 考题，0 个空红线 KP
      const targetRed = ['KP-T04', 'KP-C03', 'KP-A03', 'KP-O04'];
      const redAssets = targetRed.map(id => {
        const a = kpAssets(id);
        const confQs = (a.qs || []).filter(q => q.reviewStatus !== 'pending');
        return { id, docs: a.docs.length, confQs: confQs.length };
      });
      const allRedlineKps = db.kps.filter(k => k.level === 'redline');
      const emptyRedlineKps = allRedlineKps.filter(k => {
        const a = kpAssets(k.id);
        return !a.docs.length || !(a.qs || []).some(q => q.reviewStatus !== 'pending');
      }).map(k => k.id);

      // 2. 规划中 KP status:'planned'，备料完整率分母排除 planned 并展示规划中数量
      const plannedKps = db.kps.filter(k => k.status === 'planned');
      const activeKps = db.kps.filter(k => k.status !== 'planned');
      nav('trainHome', { thMain: 'home', thSub: 'overview' });
      const ovTxt = document.querySelector('main')?.innerText || '';
      const hasPlannedNote = ovTxt.includes(`另有 ${plannedKps.length} 个规划中`);
      const activeComplete = activeKps.filter(k => kpAssets(k.id).missing.length === 0).length;
      const expectedRate = Math.round(100 * activeComplete / Math.max(1, activeKps.length));
      const hasRateText = ovTxt.includes(`${expectedRate}%`) && ovTxt.includes(`${activeComplete} / ${activeKps.length}`);
      // 校验健康度表格「课程/项目」口径与 kpAssets 一致
      const s01Assets = kpAssets('KP-S01');
      const s01ExpectedTotal = s01Assets.cls.length + s01Assets.prjs.length;
      const s01Row = [...document.querySelectorAll('table.cms-table tbody tr')].find(tr => tr.innerText.includes('KP-S01'));
      const s01CourseCell = s01Row ? s01Row.querySelectorAll('td')[2]?.innerText.trim() || '' : '';
      const courseHeaderOk = [...document.querySelectorAll('table.cms-table thead th')].some(th => th.innerText.includes('课程/项目'));

      // 3. ticketToTopic 对 doc:0 盲区工单生成 kp === ''，不兜底 'KP-P01'
      const prevTopicsLen = db.topicsPool.length;
      const blindTicket = { id: 9901, doc: 0, v: '', kind: '搜问盲区', msg: '盲区测试：某新功能充电口盖板操作', by: '测试门店', pos: '零售顾问', region: '上海', hits: 1, state: '待受理', date: today() };
      db.tickets.push(blindTicket);
      ticketToTopic(9901);
      const createdTopic = db.topicsPool[0];
      const blindKpOk = db.topicsPool.length === prevTopicsLen + 1 && createdTopic.kp === '';
      nav('topics');
      const topicsTxt = document.querySelector('main')?.innerText || '';
      const hasPendingAttrBadge = topicsTxt.includes('待归因 KP');
      // 清理临时盲区工单和课题
      db.topicsPool = db.topicsPool.filter(t => t.id !== createdTopic.id);
      db.tickets = db.tickets.filter(t => t.id !== 9901);

      // 4. enrollmentChange('grade') 达标线统一 & 回写全部 p.kps
      const pTest = db.projects.find(p => p.id === 'PRJ-01');
      const prevProjSnap = structuredClone(pTest);
      const prevLogLen = db.attemptLog.length;
      const prevRdySnap = structuredClone(db.readiness);
      const prevEnrollSnap = structuredClone(db.enrollments);
      pTest.status = '进行中';
      pTest.start = '2026-12-01';
      pTest.due = '2026-12-31';
      pTest.hasOffline = true;
      pTest.classPub = true;
      pTest.classes = ['华东 1 班（上海静安）'];
      pTest.nodeConfig = { ...(pTest.nodeConfig || {}), passScore: 86 };
      const tempEnId = 'EN-KPLINK';
      db.enrollments.push({ id: tempEnId, projId: 'PRJ-01', person: 9, name: '方舟', pos: '备件专员', city: '上海', status: '已通过', cls: '华东 1 班（上海静安）', signed: true, score: null, grad: false, at: today() });
      const gradeRes = enrollmentChange(tempEnId, 'grade', '85');
      const tempEn = db.enrollments.find(e => e.id === tempEnId);
      const newGradeLogs = db.attemptLog.slice(prevLogLen);
      const gradeOk = tempEn.score === 85 && tempEn.grad === false &&
        newGradeLogs.length === pTest.kps.length &&
        pTest.kps.every(kid => newGradeLogs.some(l => l.kp === kid && l.threshold === 86 && l.passed === false)) &&
        pTest.kps.every(kid => db.readiness[9]?.scores?.[kid] === 85);
      const gradeDbg = { score: tempEn.score, grad: tempEn.grad, logs: newGradeLogs.map(l => ({ kp: l.kp, th: l.threshold, passed: l.passed })), rdy9: db.readiness[9]?.scores, allowed: enrollmentAllowed(tempEn, pTest, 'grade'), gradeRes: !!gradeRes, kps: pTest.kps };
      // 恢复
      db.attemptLog.length = prevLogLen;
      db.readiness = prevRdySnap;
      db.enrollments = prevEnrollSnap;
      Object.assign(pTest, prevProjSnap);

      // 5. submitCoach 多 KP 剧本全量写 attemptLog(practice:true) 且不污染 readiness
      const prevCoachLen = db.coaching.length;
      const prevLogLen2 = db.attemptLog.length;
      const prevRdySnap2 = structuredClone(db.readiness);
      const prevFieldSnap = structuredClone(db.fieldScores);
      const prevSessions = structuredClone(db.sessions || {});
      const tempDrillId = 'DR-KPLINK';
      const curP = db.person;
      const doc101v = doc(101).v;
      db.drills.push({
        id: tempDrillId, k: 101, v: doc101v, kps: ['KP-P01', 'KP-T04'], icon: 'shield-check', label: '测试', title: '多KP演练测试', role: '测试', published: true,
        turns: [['客户提问', [['关键点', '测试,安全']], '示范答复']]
      });
      const sessId = curP + '-' + tempDrillId;
      db.sessions = { ...(db.sessions || {}), [sessId]: { drillId: tempDrillId, person: curP, v: doc101v, answers: [] } };
      view.drillId = tempDrillId; view.session = sessId;
      const beforeRdyCur = JSON.stringify(db.readiness[curP]);
      submitCoach({ message: '我先确认测试安全并按流程处理' });
      const newCoachLogs = db.attemptLog.slice(prevLogLen2);
      const coachOk = newCoachLogs.length === 2 &&
        ['KP-P01', 'KP-T04'].every(kid => newCoachLogs.some(l => l.practice === true && l.kp === kid && l.threshold === (db.kps.find(k => k.id === kid)?.passScore))) &&
        JSON.stringify(db.readiness[curP]) === beforeRdyCur;
      const coachDbg = { curP, len: newCoachLogs.length, logs: newCoachLogs, rdySame: JSON.stringify(db.readiness[curP]) === beforeRdyCur, avail: availableCase(drillById(tempDrillId)) };
      // 恢复
      closeModal();
      db.drills = db.drills.filter(d => d.id !== tempDrillId);
      db.coaching.length = prevCoachLen;
      db.attemptLog.length = prevLogLen2;
      db.readiness = prevRdySnap2;
      db.fieldScores = prevFieldSnap;
      db.sessions = prevSessions;

      // 6. 新建项目选空 KP 出现非阻塞黄色提示
      nav('projects');
      initProjectForm({ name: '空KP提示测试' });
      pfDraft.kps = ['KP-P04'];
      view.p = 'projectForm'; render(true);
      const emptyKpWarnTxt = document.querySelector('.pf-empty-kp-warn')?.innerText || '';
      const hasEmptyKpWarn = emptyKpWarnTxt.includes('KP-P04') && emptyKpWarnTxt.includes('暂无已入库考题');
      pfDraft = null;

      // 7. stats(按知识点) 3 个快捷筛选、无假兜底分（空值显示 —）、角色隔离、去备料跳转
      nav('stats', { statSub: 'kp', statKpFilter: 'active', stKpPg: 1 });
      const kpFilterChips = [...document.querySelectorAll('.stat-kp-filters [data-a="statKpFilter"]')].map(b => b.textContent.trim());
      const kpDashCount = [...document.querySelectorAll('.stat-kp-table tbody tr td')].filter(td => td.innerText.trim() === '—').length;
      const kpTableRows = document.querySelectorAll('.stat-kp-table tbody tr').length;
      const hasGoPrepBtn = !!document.querySelector('.stat-kp-table [data-a="openKp"]');
      // 测试「有需求缺备料」与「最薄弱 Top」切换
      view.statKpFilter = 'weak'; render(true);
      const weakRows = document.querySelectorAll('.stat-kp-table tbody tr').length;
      view.statKpFilter = 'need_gap'; render(true);
      const needGapRows = document.querySelectorAll('.stat-kp-table tbody tr').length;
      // 权限隔离：tech / support 不泄个人姓名；sales 不可进 stats
      const staffNames = people.filter(p => !['总部运营', '区域培训老师'].includes(p[1])).map(p => p[0]);
      switchActor('tech'); nav('stats', { statSub: 'kp', statKpFilter: 'active' });
      const techMain = document.querySelector('main')?.innerText || '';
      const techLeaked = staffNames.filter(n => techMain.includes(n));
      const techHasKp = document.querySelectorAll('.stat-kp-table tbody tr').length > 0;
      switchActor('support'); nav('stats', { statSub: 'kp', statKpFilter: 'active' });
      const supMain = document.querySelector('main')?.innerText || '';
      const supLeaked = staffNames.filter(n => supMain.includes(n));
      switchActor('sales'); nav('stats', { statSub: 'kp' });
      const salesBlocked = view.p === 'home';
      switchActor('hq');

      // 点击「去备料 ↗」直达对应 KP
      nav('stats', { statSub: 'kp', statKpFilter: 'active', stKpPg: 1 });
      const firstGoBtn = document.querySelector('.stat-kp-table [data-a="openKp"]');
      const targetKpId = firstGoBtn?.dataset?.v || '';
      firstGoBtn?.click();
      const jumpedOk = view.p === 'kp' && view.kpId === targetKpId;

      // 8. 阻断项 1 回归：待归因课题(kp==='')立项/补QA引导补选KP，initProjectForm/submitProjectForm 过滤/拦截空 KP
      const unattrTp = { id: 'TP-KPLINK-EMPTY', title: '待归因测试课题', src: '盲区', kp: '', positions: ['零售顾问'], metric: '达标率>=90%', priority: '中', flow: '待评估', projectId: '', note: '测试', date: today() };
      db.topicsPool.unshift(unattrTp);
      const adoptBtnEl = document.createElement('button');
      adoptBtnEl.dataset.a = 'topicAdopt'; adoptBtnEl.dataset.v = unattrTp.id;
      handle('topicAdopt', unattrTp.id, adoptBtnEl, unattrTp.id);
      const adoptOpenedAssign = !!document.querySelector('form[data-f="saveTopicKp"]') && view.p !== 'projectForm';
      closeModal();
      const qaBtnEl = document.createElement('button');
      qaBtnEl.dataset.a = 'topicToQa'; qaBtnEl.dataset.v = unattrTp.id;
      handle('topicToQa', unattrTp.id, qaBtnEl, unattrTp.id);
      const qaOpenedAssign = !!document.querySelector('form[data-f="saveTopicKp"]') && view.p !== 'edit';
      closeModal();
      db.topicsPool = db.topicsPool.filter(t => t.id !== unattrTp.id);
      // 强行传入 kps:['']
      initProjectForm({ name: '空KP过滤测试', kps: [''] });
      const initFilteredOk = !pfDraft.kps.includes('') && pfDraft.kps.length > 0 && db.kps.some(x => x.id === pfDraft.kps[0]);
      pfDraft.kps = [''];
      const prevProjLen = db.projects.length;
      submitProjectForm();
      const submitBlockedEmptyKp = db.projects.length === prevProjLen;
      pfDraft = null;
      const blocker1Ok = adoptOpenedAssign && qaOpenedAssign && initFilteredOk && submitBlockedEmptyKp;

      // 9. 阻断项 2 回归：manager/regional/sales 全拦且零写入，tech/support 仍可维护 KP
      const kpOrigName = db.kps.find(k => k.id === 'KP-P01')?.name;
      const kpOrigLen = db.kps.length;
      const tpOrigLen = db.topicsPool.length;
      const roleGuardRes = {};
      for (const r of ['manager', 'regional', 'sales']) {
        switchActor(r);
        const gEdit = guardAction('editKpModal', 'KP-P01') || guardAction('editKpSubModal', 'KP-P01') || guardAction('saveEditKp', 'KP-P01');
        const gNew = guardAction('newKpModal') || guardAction('addKp') || guardAction('ticketToTopic', 3);
        saveEditKp({ id: 'KP-P01', name: '越权篡改-' + r, domain: '产品与人车家生态', owner: '产品营销部', passScore: 10, subPoints: '' });
        addKp({ name: '越权新增-' + r, domain: '产品与人车家生态', owner: '产品营销部', passScore: 10, subPoints: '' });
        ticketToTopic(3);
        roleGuardRes[r] = { blockedGuard: !gEdit && !gNew, noWrite: db.kps.find(k => k.id === 'KP-P01')?.name === kpOrigName && db.kps.length === kpOrigLen && db.topicsPool.length === tpOrigLen };
      }
      // tech / support 仍满足 isOwner() 可维护 KP，但不能 newKpModal/addKp/ticketToTopic
      const ownerOk = {};
      for (const r of ['tech', 'support']) {
        switchActor(r);
        ownerOk[r] = { canEditKp: guardAction('editKpModal', 'KP-P01') && guardAction('saveEditKp', 'KP-P01'), blockedHq: !guardAction('newKpModal') && !guardAction('addKp') && !guardAction('ticketToTopic', 3) };
      }
      switchActor('hq');
      const blocker2Ok = ['manager', 'regional', 'sales'].every(r => roleGuardRes[r].blockedGuard && roleGuardRes[r].noWrite) &&
        ['tech', 'support'].every(r => ownerOk[r].canEditKp && ownerOk[r].blockedHq);

      return {
        redAssets, emptyRedlineKps, plannedCount: plannedKps.length, activeCount: activeKps.length,
        hasPlannedNote, hasRateText, expectedRate, s01ExpectedTotal, s01CourseCell, courseHeaderOk,
        blindKpOk, hasPendingAttrBadge, gradeOk, gradeDbg, coachOk, coachDbg, hasEmptyKpWarn,
        kpFilterChips, kpDashCount, kpTableRows, hasGoPrepBtn, weakRows, needGapRows,
        techLeaked, techHasKp, supLeaked, salesBlocked, jumpedOk, targetKpId,
        blocker1Ok, adoptOpenedAssign, qaOpenedAssign, initFilteredOk, submitBlockedEmptyKp,
        blocker2Ok, roleGuardRes, ownerOk
      };
    });

    assert(klCheck.redAssets.every(x => x.docs >= 1 && x.confQs >= 1) && klCheck.emptyRedlineKps.length === 0, `4 个红线 KP 必须均具备知识+已入库考题：${JSON.stringify({ redAssets: klCheck.redAssets, empty: klCheck.emptyRedlineKps })}`);
    assert(klCheck.plannedCount === 18 && klCheck.activeCount === 14 && klCheck.hasPlannedNote && klCheck.hasRateText, `规划中 KP 与备料完整率口径异常：${JSON.stringify({ planned: klCheck.plannedCount, active: klCheck.activeCount, note: klCheck.hasPlannedNote, rate: klCheck.hasRateText, expected: klCheck.expectedRate })}`);
    assert(klCheck.courseHeaderOk && klCheck.s01CourseCell.startsWith(String(klCheck.s01ExpectedTotal)), `健康度表课程/项目口径与 kpAssets 不一致：${JSON.stringify({ header: klCheck.courseHeaderOk, cell: klCheck.s01CourseCell, expected: klCheck.s01ExpectedTotal })}`);
    assert(klCheck.blindKpOk && klCheck.hasPendingAttrBadge, `ticketToTopic 盲区工单 KP 归因异常：${JSON.stringify({ blindKpOk: klCheck.blindKpOk, badge: klCheck.hasPendingAttrBadge })}`);
    assert(klCheck.gradeOk, `enrollmentChange(grade) 达标线未统一或未回写全部 p.kps: ${JSON.stringify(klCheck.gradeDbg)}`);
    assert(klCheck.coachOk, `submitCoach 多 KP 剧本未全量写 attemptLog(practice:true) 或污染了 readiness: ${JSON.stringify(klCheck.coachDbg)}`);
    assert(klCheck.hasEmptyKpWarn, '新建项目选空 KP 未出现非阻塞黄色提示');
    assert(JSON.stringify(klCheck.kpFilterChips) === JSON.stringify(['全部活跃知识点', '最薄弱 Top', '有需求缺备料']) && klCheck.kpDashCount > 0 && klCheck.kpTableRows > 0 && klCheck.hasGoPrepBtn && klCheck.weakRows > 0, `stats(按知识点) 筛选/空值显示/按钮异常：${JSON.stringify({ chips: klCheck.kpFilterChips, dash: klCheck.kpDashCount, rows: klCheck.kpTableRows, weak: klCheck.weakRows })}`);
    assert(klCheck.techHasKp && klCheck.techLeaked.length === 0 && klCheck.supLeaked.length === 0 && klCheck.salesBlocked, `stats(按知识点) 权限隔离异常：${JSON.stringify({ techHasKp: klCheck.techHasKp, techLeaked: klCheck.techLeaked, supLeaked: klCheck.supLeaked, salesBlocked: klCheck.salesBlocked })}`);
    assert(klCheck.jumpedOk, `去备料 ↗ 跳转 KP 失败：${klCheck.targetKpId}`);
    assert(klCheck.blocker1Ok, `阻断项 1 待归因课题空 KP 回归未修复：${JSON.stringify({ adopt: klCheck.adoptOpenedAssign, qa: klCheck.qaOpenedAssign, init: klCheck.initFilteredOk, submit: klCheck.submitBlockedEmptyKp })}`);
    assert(klCheck.blocker2Ok, `阻断项 2 action/函数级权限防线异常：${JSON.stringify({ roleGuardRes: klCheck.roleGuardRes, ownerOk: klCheck.ownerOk })}`);

    // 三视口验收：kp / stats(按知识点) / editKpModal
    const vps = [
      { w: 1440, h: 900, split: false, label: '1440x900' },
      { w: 1280, h: 800, split: true, label: '1280x800+split' },
      { w: 390, h: 844, split: false, label: '390x844' }
    ];
    for (const vp of vps) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      for (const mode of ['kp', 'stats_kp', 'edit_kp']) {
        await page.evaluate(({ s, m }) => {
          closeModal();
          splitPhone = s;
          document.body.classList.toggle('split-open', s);
          switchActor('hq');
          if (m === 'kp') nav('kp', { kpId: 'KP-T04', kpTab: 'docs' });
          else if (m === 'stats_kp') nav('stats', { statSub: 'kp', statKpFilter: 'active', stKpPg: 1 });
          else { nav('kp', { kpId: 'KP-T04', kpTab: 'docs' }); editKpModal('KP-T04'); }
        }, { s: vp.split, m: mode });
        await page.waitForTimeout(80);
        const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert(ov <= 1, `KP-LINK ${mode} 在 ${vp.label} 出现水平溢出：${ov}px`);
      }
    }
    await page.evaluate(() => { closeModal(); splitPhone = false; document.body.classList.remove('split-open'); switchActor('hq'); nav('home'); });
    await page.setViewportSize({ width: 1440, height: 900 });
    assert(errors.length === klErrBase, `KP-LINK 期间出现控制台/页面报错：${errors.slice(klErrBase).join(' | ')}`);
    pass('KP-LINK', '知识点链路 5 项克制精修（4 红线 KP 闭环/planned 口径/盲区归因/多 KP 达标线统一/stats 按知识点 + 三视口零溢出）', `active=${klCheck.activeCount}, planned=${klCheck.plannedCount}, rate=${klCheck.expectedRate}%`);
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => { closeModal(); pfDraft = null; splitPhone = false; document.body.classList.remove('split-open'); try { switchActor('hq'); } catch (_) {} nav('home'); }).catch(() => {});
    fail('KP-LINK', '知识点链路 5 项克制精修专项验收', e.message);
  }

  // CMP-BENCH: 车型库轻量「竞品对标」（AI 一键导入 + 运营二次确认 + 应对话术与保鲜期）
  try {
    const cmpErrBase = errors.length;
    const initCheck = await page.evaluate(() => {
      switchActor('hq');
      syncDictDefaults(db);
      const vehNames = (db.vehicles || []).map(v => v.name);
      const catNames = (DEFAULT_COMMODITY_CATALOG || []).map(v => v.name);
      const comps = allCompetitors();
      const cmp03 = comps.find(c => c.id === 'CMP-03');
      const cmp04 = comps.find(c => c.id === 'CMP-04');
      const mixed = comps.some(c => vehNames.includes(c.name) || catNames.includes(c.name));
      return {
        count: comps.length,
        mixed,
        ids: comps.map(c => c.id),
        cmp03State: cmp03 ? competitorFreshness(cmp03).state : '',
        cmp04Draft: cmp04 ? (cmp04.status === 'draft' && cmp04.reviewStatus === 'pending_review') : false,
        vehCount: vehNames.length
      };
    });
    assert(!initCheck.mixed, '竞品严禁混入 db.vehicles 或 DEFAULT_COMMODITY_CATALOG');
    assert(initCheck.count >= 4 && ['CMP-01','CMP-02','CMP-03','CMP-04'].every(id => initCheck.ids.includes(id)), `预置 4 款演示竞品缺失: ${JSON.stringify(initCheck)}`);
    assert(initCheck.cmp03State === 'stale', `CMP-03 必须处于 stale 超期状态: ${initCheck.cmp03State}`);
    assert(initCheck.cmp04Draft, 'CMP-04 必须为 draft + pending_review 草稿');

    // vehAdmin 双 Tab 切换 + AI 一键导入端到端闭环（含红线违规拦截 → 修正 → 上线）
    const aiFlow = await page.evaluate(() => {
      switchActor('hq');
      nav('vehAdmin', { vehAdminTab: 'own' });
      const ownHasTabs = document.querySelectorAll('.cmp-admin-tabs .veh-tab-btn').length === 2;
      view.vehAdminTab = 'comp';
      render(true);
      const hasTable = !!document.querySelector('.cmp-admin-table');
      openCompAiImportModal();
      loadCompAiSample('l6');
      runCompAiExtract();
      const alertBefore = document.querySelector('#compRedlineAlert')?.hidden;
      // 注入红线违规词，验证实时拦截 + 阻止上线
      const objA = document.querySelector('[data-comp-obj-a="0"]');
      const origA = objA.value;
      objA.value = '这车完全是垃圾，绝对秒杀竞品';
      objA.dispatchEvent(new Event('input', { bubbles: true }));
      const alertAfterBad = document.querySelector('#compRedlineAlert')?.hidden === false;
      const beforeCount = allCompetitors().length;
      saveCompetitorFromModal('online');
      const blockedCount = allCompetitors().length === beforeCount;
      // 修正违规词后确认上线
      objA.value = origA;
      objA.dispatchEvent(new Event('input', { bubbles: true }));
      const alertCleared = document.querySelector('#compRedlineAlert')?.hidden === true;
      saveCompetitorFromModal('online');
      const afterList = allCompetitors();
      const added = afterList.find(c => c.name === '理想 L6');
      return {
        ownHasTabs,
        hasTable,
        alertBefore,
        alertAfterBad,
        blockedCount,
        alertCleared,
        addedOk: !!added && added.status === 'online' && added.reviewStatus === 'confirmed' && added.fieldSources?.name === 'ai_import',
        vehUnchanged: (db.vehicles || []).every(v => v.name !== '理想 L6')
      };
    });
    assert(aiFlow.ownHasTabs && aiFlow.hasTable, `vehAdmin 双 Tab 或竞品表异常: ${JSON.stringify(aiFlow)}`);
    assert(aiFlow.alertAfterBad && aiFlow.blockedCount && aiFlow.alertCleared && aiFlow.addedOk && aiFlow.vehUnchanged, `AI 导入红线拦截/上线闭环异常: ${JSON.stringify(aiFlow)}`);

    // 权限隔离：sales / manager / regional 无法执行竞品写操作，前台仅见 online 竞品
    const permCheck = await page.evaluate(() => {
      const writeActs = ['compNew','compEdit','compAiImport','compToggleStatus','compDelete','compSaveOnline'];
      const results = {};
      for (const role of ['sales','manager','regional']) {
        switchActor(role);
        const anyAllowed = writeActs.some(a => guardAction(a, '', null, 'CMP-01'));
        const frontYu7 = onlineCompetitorsFor('YU7').map(c => c.id);
        results[role] = { blocked: !anyAllowed, seesDraft04: frontYu7.includes('CMP-04') };
      }
      switchActor('hq');
      return results;
    });
    for (const [role, r] of Object.entries(permCheck)) {
      assert(r.blocked && !r.seesDraft04, `角色 ${role} 竞品权限隔离失败: ${JSON.stringify(r)}`);
    }

    // 前台车型详情「竞品对标」Tab（含超期黄标）+ compare 页 PK 竞品参考
    const frontCheck = await page.evaluate(() => {
      switchActor('sales');
      nav('models', { modelId: 'YU7', vehTab: 'comp' });
      const html = document.body.innerText || '';
      const hasCmp03 = html.includes('Model Y');
      const hasStaleWarn = html.includes('待更新');
      const hasRefBadge = html.includes('竞品参考');
      const hasDraft04 = html.includes('问界 M7');
      const hasCopyBtn = !!document.querySelector('[data-a="compCopyScript"]');
      const yu7Idx = variants.findIndex(v => v[0] === 'YU7');
      nav('compare', { cmpCols: [yu7Idx >= 0 ? yu7Idx : 0, 'cmp:CMP-03'], diff: true });
      const cmpHtml = document.body.innerText || '';
      const cmpHasRef = cmpHtml.includes('竞品参考') && cmpHtml.includes('Model Y');
      const cmpHasOptGroup = document.querySelectorAll('select[data-k="cmpCol"] optgroup').length >= 2;
      return { hasCmp03, hasStaleWarn, hasRefBadge, hasDraft04, hasCopyBtn, cmpHasRef, cmpHasOptGroup };
    });
    assert(frontCheck.hasCmp03 && frontCheck.hasStaleWarn && frontCheck.hasRefBadge && !frontCheck.hasDraft04 && frontCheck.hasCopyBtn, `前台车型详情竞品 Tab 异常: ${JSON.stringify(frontCheck)}`);
    assert(frontCheck.cmpHasRef && frontCheck.cmpHasOptGroup, `compare 竞品 PK 异常: ${JSON.stringify(frontCheck)}`);

    // 三视口验收：vehAdmin(竞品对标) / AI 导入确认弹窗 / 车型详情竞品 Tab / compare PK
    const cmpVps = [
      { w: 1440, h: 900, split: false, label: '1440x900' },
      { w: 1280, h: 800, split: true, label: '1280x800+split' },
      { w: 390, h: 844, split: false, label: '390x844' }
    ];
    for (const vp of cmpVps) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      for (const mode of ['admin_comp', 'ai_modal', 'detail_comp', 'compare_pk']) {
        await page.evaluate(({ s, m }) => {
          closeModal();
          splitPhone = s;
          document.body.classList.toggle('split-open', s);
          if (m === 'admin_comp') { switchActor('hq'); nav('vehAdmin', { vehAdminTab: 'comp' }); }
          else if (m === 'ai_modal') { switchActor('hq'); nav('vehAdmin', { vehAdminTab: 'comp' }); openCompAiImportModal(); loadCompAiSample('p7p'); runCompAiExtract(); }
          else if (m === 'detail_comp') { switchActor('sales'); nav('models', { modelId: 'YU7', vehTab: 'comp' }); }
          else { switchActor('sales'); const yi = variants.findIndex(v => v[0] === 'YU7'); nav('compare', { cmpCols: [yi >= 0 ? yi : 0, 'cmp:CMP-03'], diff: true }); }
        }, { s: vp.split, m: mode });
        await page.waitForTimeout(80);
        const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert(ov <= 1, `CMP-BENCH ${mode} 在 ${vp.label} 出现水平溢出：${ov}px`);
        if (mode === 'ai_modal') {
          const chkGeom = await page.evaluate(() => {
            const modal = document.querySelector('.cmp-page-card');
            if (!modal) return { ok: false, bad: ['missing cmp-page-card'] };
            const bad = [];
            const labels = [...modal.querySelectorAll('label.cmp-fchk, label.cmp-target-chk, label')];
            for (const lbl of labels) {
              const txt = (lbl.textContent || '').replace(/\s+/g, ' ').trim();
              if (!txt || txt.length > 16) continue;
              const inp = lbl.querySelector('input[type="checkbox"]');
              if (!inp) continue;
              const span = lbl.querySelector('span');
              const rect = (span || lbl).getBoundingClientRect();
              const inpRect = inp.getBoundingClientRect();
              if (rect.width > 0 && rect.height > 0) {
                if (rect.height > 36 || rect.width < 18 || (txt.length >= 4 && rect.width < 34) || inpRect.width > 20) {
                  bad.push({ txt, w: Math.round(rect.width), h: Math.round(rect.height), inpW: Math.round(inpRect.width) });
                }
              }
            }
            return { ok: bad.length === 0, bad };
          });
          assert(chkGeom.ok, `CMP-BENCH ${mode} 在 ${vp.label} 存在 checkbox label 竖排塌缩：${JSON.stringify(chkGeom.bad)}`);
        }
      }
    }

    // 清理测试新增竞品，恢复现场
    await page.evaluate(() => {
      closeModal();
      const idx = (db.competitors || []).findIndex(c => c.name === '理想 L6');
      if (idx >= 0) db.competitors.splice(idx, 1);
      save();
      splitPhone = false;
      document.body.classList.remove('split-open');
      switchActor('hq');
      nav('home');
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    assert(errors.length === cmpErrBase, `CMP-BENCH 期间出现控制台/页面报错：${errors.slice(cmpErrBase).join(' | ')}`);
    pass('CMP-BENCH', '竞品对标（数据隔离/AI 导入二次确认/红线拦截/权限隔离/前台对比 PK + 三视口零溢出）', `init=${initCheck.count}, veh=${initCheck.vehCount}`);
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => { closeModal(); splitPhone = false; document.body.classList.remove('split-open'); try { switchActor('hq'); } catch (_) {} nav('home'); }).catch(() => {});
    fail('CMP-BENCH', '竞品对标专项验收', e.message);
  }

  // PDF-SRC-POLISH: PDF 原件纯净预览 / OCR 默认折叠 / 编辑态三视口零裁切 / 依据来源按权威度分级 / 竞品名称去重与清空持久化
  try {
    const pspErrBase = errors.length;
    const onePxPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const uniqToken = 'ZXQPDFOCR9876';
    const testDocId = 999881;

    await page.evaluate(({ onePxPng, uniqToken, testDocId }) => {
      switchActor('hq');
      const d = {
        id: testDocId,
        d: 0,
        title: 'PDF 预览纯净度专项测试',
        tpl: 'sop',
        folder: 'sales-fin',
        cars: ['全车系'],
        authority: 'official',
        contentMode: 'import',
        importInfo: { kind: 'pdf', name: '专项手册31页.pdf', pagesCount: 1 },
        ref: '',
        answer: '测试摘要说明',
        status: '已发布',
        v: '1.0',
        date: today(),
        scenes: ['ai', 'study'],
        blocks: [
          {
            uid: 'psp-b1',
            label: '第 1 页',
            kind: 'rich',
            proof: onePxPng,
            html: `<p><img src="${onePxPng}" alt="dup">破碎断行文本 ${uniqToken} 仅供检索</p>`,
            access: 'inherit',
            needsReview: false
          }
        ]
      };
      db.docs = [d, ...db.docs.filter(x => x.id !== testDocId)];
      save();
      readDoc(testDocId);
    }, { onePxPng, uniqToken, testDocId });

    // 1. 前台阅读页：仅原件图，不外露破碎纯文本；scored() 仍命中 block.html 独有关键词
    const readCheck = await page.evaluate(({ uniqToken, testDocId }) => {
      const a = doc(testDocId);
      const rHtml = richRead(a, 'article');
      const hits = scored(uniqToken, { pool: [a] });
      const pvHtml = previewArticle(a, false);
      const wrap = document.createElement('div');
      wrap.innerHTML = pvHtml;
      const pvFold = wrap.querySelector('details.imp-ocr-fold');
      const pvImgs = wrap.querySelectorAll('.imp-pv-img img').length;
      const pvDupImgs = wrap.querySelectorAll('img').length;
      const rWrap = document.createElement('div');
      rWrap.innerHTML = rHtml;
      return {
        readHasProofImg: rWrap.querySelectorAll('.imp-pv-img img').length,
        readHasDupImg: rWrap.querySelectorAll('img').length,
        readExposesToken: (rWrap.textContent || '').includes(uniqToken),
        scoredHitCount: hits.length,
        scoredHitId: hits[0]?.a?.id || null,
        pvHasFold: !!pvFold,
        pvFoldClosed: pvFold ? !pvFold.open : false,
        pvImgCount: pvImgs,
        pvTotalImgCount: pvDupImgs
      };
    }, { uniqToken, testDocId });

    assert(readCheck.readHasProofImg === 1, `前台阅读页应渲染 1 张原件图，实际 ${readCheck.readHasProofImg}`);
    assert(readCheck.readHasDupImg === 1, `前台阅读页不应重复渲染扫描图，实际 ${readCheck.readHasDupImg}`);
    assert(!readCheck.readExposesToken, '前台阅读页不应把 block.html 破碎纯文本直接外露');
    assert(readCheck.scoredHitCount === 1 && readCheck.scoredHitId === testDocId, 'scored() 仍必须能命中 block.html 中的独有关键词');
    assert(readCheck.pvHasFold && readCheck.pvFoldClosed, '审核预览应将 OCR 文本包裹在默认闭合的 details.imp-ocr-fold 内');
    assert(readCheck.pvImgCount === 1 && readCheck.pvTotalImgCount === 1, `审核预览不应重复渲染扫描图，实际 ${readCheck.pvTotalImgCount}`);

    // 2. 后台编辑器 + 统一预览阅读 Tab + 三视口零裁切与零溢出
    await page.evaluate(({ testDocId }) => {
      edit(testDocId);
    }, { testDocId });
    await page.waitForSelector('.ed3-props');

    const edCheck = await page.evaluate(({ uniqToken }) => {
      const folds = [...document.querySelectorAll('.imp-ocr-fold')];
      const imgs = document.querySelectorAll('.imp-pv-img img').length;
      const allImgs = document.querySelectorAll('.imp-pv-sec img').length;
      const refLbl = document.querySelector('#refLabel')?.textContent?.trim() || '';
      const refVal = document.querySelector('#editor [name="ref"]')?.value || '';
      const refTip = document.querySelector('#refTip')?.textContent?.trim() || '';
      const c08 = getReadinessChecks(getDraft()).some(c => c.id === 'C08');
      const refInputRect = document.querySelector('#editor [name="ref"]')?.getBoundingClientRect();
      const rcLblRect = document.querySelector('#editor [name="reviewCycle"]')?.closest('.field')?.querySelector('span')?.getBoundingClientRect();
      const gap = (refInputRect && rcLblRect) ? (rcLblRect.top - refInputRect.bottom) : -1;
      return {
        foldCount: folds.length,
        foldClosed: folds.every(f => !f.open),
        foldSummary: folds[0]?.querySelector('summary')?.textContent?.trim() || '',
        foldHasToken: (folds[0]?.textContent || '').includes(uniqToken),
        imgCount: imgs,
        totalSecImgCount: allImgs,
        refLbl,
        refVal,
        refTip,
        c08,
        gap
      };
    }, { uniqToken });

    assert(edCheck.foldCount === 1 && edCheck.foldClosed, '后台编辑器 details.imp-ocr-fold 应默认闭合');
    assert(edCheck.foldSummary.includes('查看 / 校对 AI 检索文本（不对一线展示）'), `OCR 折叠标题文案不符：${edCheck.foldSummary}`);
    assert(edCheck.foldHasToken, 'OCR 折叠块内应保留文本供校对');
    assert(edCheck.imgCount === 1 && edCheck.totalSecImgCount === 1, `后台编辑器不应重复渲染扫描图，实际 ${edCheck.totalSecImgCount}`);
    assert(!edCheck.refLbl.includes('*'), `导入文档依据来源不应带 * 星号，实际：${edCheck.refLbl}`);
    assert(edCheck.refVal.includes('专项手册31页.pdf'), `导入文档依据来源应复用原件名，实际：${edCheck.refVal}`);
    assert(!edCheck.c08, '导入文档依据来源留空不应触发 C08 阻断');
    assert(edCheck.gap >= 8, `依据来源输入框与复核周期标签垂直间距应 >=8px，实际 ${edCheck.gap}px`);

    // 统一预览阅读 Tab
    await page.evaluate(() => { openUnifiedPreview(); });
    const modalCheck = await page.evaluate(({ uniqToken }) => {
      const m = document.querySelector('.modal');
      return {
        imgCnt: m ? m.querySelectorAll('.imp-pv-img img').length : 0,
        exposesToken: m ? (m.querySelector('.sample')?.textContent || '').includes(uniqToken) : true
      };
    }, { uniqToken });
    await page.evaluate(() => closeModal());
    assert(modalCheck.imgCnt === 1 && !modalCheck.exposesToken, `统一预览阅读 Tab 应纯净显示原件图且不外露 OCR 文本：${JSON.stringify(modalCheck)}`);

    // 三视口导入 PDF 编辑态：.ed3-props 右侧在视口内且 0px 水平溢出
    const vpList = [
      { width: 1440, height: 900, split: false, label: '1440x900' },
      { width: 1280, height: 800, split: true, label: '1280x800+split' },
      { width: 390, height: 844, split: false, label: '390x844' }
    ];
    for (const vp of vpList) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.evaluate((split) => {
        splitPhone = !!split;
        document.body.classList.toggle('split-open', !!split);
        render(true);
      }, vp.split);
      const metrics = await page.evaluate(() => {
        const props = document.querySelector('.ed3-props');
        const cs = props ? getComputedStyle(props) : null;
        const rect = props ? props.getBoundingClientRect() : null;
        return {
          ov: Math.ceil(document.documentElement.scrollWidth - window.innerWidth),
          innerWidth: window.innerWidth,
          display: cs ? cs.display : 'none',
          right: rect ? Math.ceil(rect.right) : 0
        };
      });
      assert(metrics.ov <= 1, `PDF 编辑态在 ${vp.label} 出现水平溢出：${metrics.ov}px`);
      if (metrics.display !== 'none') {
        assert(metrics.right <= metrics.innerWidth + 1, `PDF 编辑态在 ${vp.label} 右侧属性栏超出视口：right=${metrics.right}, innerWidth=${metrics.innerWidth}`);
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => { splitPhone = false; document.body.classList.remove('split-open'); });

    // 3. 原创文档「依据来源」按权威度区分
    const authRefCheck = await page.evaluate(() => {
      const expDoc = { id: null, d: 0, title: '销冠实战经验', tpl: 'qa', folder: 'sales-fin', authority: 'experience', contentMode: 'manual', ref: '', blocks: [freshPage('<p>经验内容</p>', '核心经验')] };
      const stdDoc = { ...expDoc, authority: 'standard' };
      const offDoc = { ...expDoc, tpl: 'policy', authority: 'official', end: '2028-12-31' };
      return {
        expReq: isRefRequired(expDoc),
        expC08: getReadinessChecks(expDoc).some(c => c.id === 'C08'),
        stdReq: isRefRequired(stdDoc),
        stdC08: getReadinessChecks(stdDoc).some(c => c.id === 'C08'),
        offReq: isRefRequired(offDoc),
        offC08: getReadinessChecks(offDoc).some(c => c.id === 'C08')
      };
    });
    assert(!authRefCheck.expReq && !authRefCheck.expC08, '原创一线实战经验不应强制依据来源');
    assert(!authRefCheck.stdReq && !authRefCheck.stdC08, '原创标准业务资料不应强制依据来源');
    assert(authRefCheck.offReq && authRefCheck.offC08, '原创官方强制口径仍必须要求依据来源');

    // UI 切换权威度联动校验（政策模板下切换 experience -> official）
    await page.evaluate(() => {
      dirty = false;
      edit(null, { tpl: 'policy', folder: 'sales-fin', authority: 'experience', title: '原创政策测试', end: '2028-12-31', blocks: [freshPage('<p>内容</p>', '政策口径与门槛')] });
    });
    const uiAuth = await page.evaluate(() => {
      const before = document.querySelector('#refLabel')?.textContent?.trim() || '';
      const sel = document.querySelector('#editor [name="authority"]');
      sel.value = 'official';
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      const after = document.querySelector('#refLabel')?.textContent?.trim() || '';
      return { before, after };
    });
    assert(!uiAuth.before.includes('*') && uiAuth.after.includes('*'), `切换权威度时依据来源星号未联动：${JSON.stringify(uiAuth)}`);

    // 4. 竞品名称去重 + 清空不复活
    const compCheck = await page.evaluate(() => {
      const n1 = competitorDisplayName({ brand: '极氪', name: '极氪 007' });
      const n2 = competitorDisplayName({ brand: '问界', name: '问界 M7' });
      const n3 = competitorDisplayName({ brand: 'Tesla', name: 'Model Y' });
      const backup = structuredClone(db.competitors);
      db.competitors = [];
      syncDictDefaults(db);
      const afterSyncLen = db.competitors.length;
      db.competitors = backup;
      save();
      return { n1, n2, n3, afterSyncLen };
    });
    assert(compCheck.n1 === '极氪 007', `competitorDisplayName 重复品牌：${compCheck.n1}`);
    assert(compCheck.n2 === '问界 M7', `competitorDisplayName 重复品牌：${compCheck.n2}`);
    assert(compCheck.n3 === 'Tesla Model Y', `competitorDisplayName 拼接异常：${compCheck.n3}`);
    assert(compCheck.afterSyncLen === 0, `清空竞品后 syncDictDefaults 不应复活默认种子，实际 ${compCheck.afterSyncLen}`);

    // 清理测试文档
    await page.evaluate(({ testDocId }) => {
      dirty = false;
      db.docs = db.docs.filter(x => x.id !== testDocId);
      save();
      nav('home');
    }, { testDocId });
    assert(errors.length === pspErrBase, `PDF-SRC-POLISH 期间出现控制台/页面报错：${errors.slice(pspErrBase).join(' | ')}`);
    pass('PDF-SRC-POLISH', 'PDF 纯净预览/OCR 默认折叠/三视口零裁切/依据来源按权威度分级/竞品去重与清空持久化', `gap=${Math.round(edCheck.gap)}px`);
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => {
      closeModal();
      dirty = false;
      splitPhone = false;
      document.body.classList.remove('split-open');
      db.docs = db.docs.filter(x => x.id !== 999881);
      save();
      nav('home');
    }).catch(() => {});
    fail('PDF-SRC-POLISH', 'PDF 纯净预览与依据来源专项验收', e.message);
  }

  // VEH-SCHEMA: Item 23 车型三层字段体系 + 模板驱动竞品 AI 采集 + 对比页降噪 + 权限与三视口防塌缩
  try {
    const vsErrBase = errors.length;
    await page.setViewportSize({ width: 1440, height: 900 });
    const backupState = await page.evaluate(() => {
      switchActor('hq');
      return JSON.stringify({ vehicles: db.vehicles, vehicleFieldTemplates: db.vehicleFieldTemplates, competitors: db.competitors, _item23Seeded: db._item23Seeded });
    });

    // 1. L1 默认锁死、覆写、模拟中台同步不静默覆盖覆写/L3字段、恢复中台值
    const l1Check = await page.evaluate(() => {
      nav('vehAdmin', { modelId: '新一代 SU7' });
      const htmlInit = document.querySelector('main')?.innerHTML || '';
      const hasMasterBadge = htmlInit.includes('中台') && htmlInit.includes('覆写');
      const v = vehRecordByName('新一代 SU7');
      const origPrice = v.priceRange;
      saveL1Override({ carName: '新一代 SU7', fieldKey: 'priceRange', value: '21.99万 - 29.99万（测试覆写）', caliber: '限时权益价', ttlDays: '30' });
      const customBefore = (v.customFields || []).length;
      simulateL1MasterSync('新一代 SU7');
      const afterSyncVal = v.fieldOverrides?.priceRange?.value || '';
      const hasPending = !!v.fieldOverrides?.priceRange?.pendingMasterVal;
      const customAfter = (v.customFields || []).length;
      const htmlAfterSync = document.querySelector('main')?.innerHTML || '';
      restoreL1Master('新一代 SU7|priceRange');
      const restored = !v.fieldOverrides?.priceRange && v.priceRange === origPrice;
      return { hasMasterBadge, afterSyncVal, hasPending, customKept: customAfter === customBefore && customAfter > 0, hasPendingUi: htmlAfterSync.includes('中台有更新'), restored };
    });
    assert(l1Check.hasMasterBadge, `L1 中台默认只读锁/覆写徽标缺失: ${JSON.stringify(l1Check)}`);
    assert(l1Check.afterSyncVal.includes('测试覆写') && l1Check.hasPending && l1Check.hasPendingUi, `模拟中台同步未保护已覆写 L1 字段或未标黄提示: ${JSON.stringify(l1Check)}`);
    assert(l1Check.customKept && l1Check.restored, `L3 自定义字段丢失或恢复中台值失败: ${JSON.stringify(l1Check)}`);

    // 2. L2 条件模板按动力/品类严格隔离（BEV 不出现油箱/亏电油耗；EREV 出现）
    const l2Check = await page.evaluate(() => {
      const su7 = vehRecordByName('新一代 SU7');
      const ultra = vehRecordByName('SU7 Ultra');
      const erev = vehRecordByName('大型增程 SUV（示范）');
      const su7Grps = matchingFieldTemplateGroups(su7).map(g => g.id);
      const ultraGrps = matchingFieldTemplateGroups(ultra).map(g => g.id);
      const erevGrps = matchingFieldTemplateGroups(erev).map(g => g.id);
      nav('vehAdmin', { modelId: '新一代 SU7' });
      const su7Text = document.querySelector('.vf-layers-card')?.textContent || '';
      nav('vehAdmin', { modelId: '大型增程 SUV（示范）' });
      const erevText = document.querySelector('.vf-layers-card')?.textContent || '';
      return {
        su7Grps, ultraGrps, erevGrps,
        su7HasErevLeak: su7Text.includes('油箱容积') || su7Text.includes('亏电油耗'),
        su7HasPerfLeak: su7Text.includes('碳陶') || su7Text.includes('零百加速'),
        erevHasFields: erevText.includes('油箱容积') && erevText.includes('亏电油耗')
      };
    });
    assert(!l2Check.su7Grps.includes('grp-erev') && !l2Check.su7HasErevLeak && !l2Check.su7HasPerfLeak, `BEV 普通轿车出现不应出现的条件模板字段: ${JSON.stringify(l2Check)}`);
    assert(l2Check.ultraGrps.includes('grp-perf') && l2Check.erevGrps.includes('grp-erev') && l2Check.erevHasFields, `性能版/增程版条件模板未正确挂载: ${JSON.stringify(l2Check)}`);

    // 3. L3 单车自定义字段 + ≥2 台同类车同名触发「一键沉淀为分类模板」并无缝迁移值
    const l3Check = await page.evaluate(() => {
      nav('vehAdmin', { modelId: '' });
      const beforeCands = detectPromotableCustomFields().map(c => c.label);
      const bannerBefore = document.querySelector('.vf-promote-banner')?.textContent || '';
      // 新增一个单车字段测试零配置即填即用
      saveL3CustomField({ carName: '新一代 SU7', label: '测试专属字段X', value: '标配测试', unit: '', caliber: '标配/选装', visibility: 'public', scope: 'car' });
      const su7HasNew = vehRecordByName('新一代 SU7').customFields.some(f => f.label === '测试专属字段X');
      // 触发预置「座椅通风按摩」沉淀为 grp-bev 分类模板
      promoteCustomFieldToTemplate('grp-bev|座椅通风按摩');
      const bevGrp = ensureVehicleFieldTemplates(db).find(g => g.id === 'grp-bev');
      const promotedField = bevGrp.fields.find(f => f.label === '座椅通风按摩');
      const su7Moved = !!promotedField && !!vehRecordByName('新一代 SU7').tplFieldValues?.[promotedField.key]?.value && !vehRecordByName('新一代 SU7').customFields.some(f => f.label === '座椅通风按摩');
      const ultraMoved = !!promotedField && !!vehRecordByName('SU7 Ultra').tplFieldValues?.[promotedField.key]?.value && !vehRecordByName('SU7 Ultra').customFields.some(f => f.label === '座椅通风按摩');
      return { beforeCands, bannerBefore, su7HasNew, su7Moved, ultraMoved };
    });
    assert(l3Check.beforeCands.includes('座椅通风按摩') && l3Check.bannerBefore.includes('一键沉淀为分类模板'), `未自动发现同类车同名自定义字段提示: ${JSON.stringify(l3Check)}`);
    assert(l3Check.su7HasNew && l3Check.su7Moved && l3Check.ultraMoved, `L3 新增或一键沉淀迁移失败: ${JSON.stringify(l3Check)}`);

    // 4. 竞品 N:M 对标话术隔离 + 模板驱动 AI 提取（缺值待核实、口径差异黄标、额外亮点补入我方模板）
    const cmpAiCheck = await page.evaluate(() => {
      const c1 = db.competitors.find(c => c.id === 'CMP-01');
      const pairDiff = c1?.pairLinks?.['新一代 SU7']?.focusTip !== c1?.pairLinks?.['第一代 SU7']?.focusTip;
      openCompAiImportModal();
      loadCompAiSample('l6');
      const s1Text = document.querySelector('#compStep1UnionPreview')?.textContent || '';
      runCompAiExtract();
      const s2Html = document.querySelector('.cmp-page-card')?.innerHTML || '';
      const hasUnverified = s2Html.includes('待核实');
      const hasCalMismatch = s2Html.includes('口径差异');
      const hasChargeCalFix = s2Html.includes('官方标称/高压架构');
      const hasExtra = s2Html.includes('发现竞品额外亮点');
      // 勾选一项额外亮点并设为补入我方分类模板，然后保存上线
      const exChk = document.querySelector('[data-comp-extra-pick="0"]');
      const exAct = document.querySelector('[data-comp-extra-act="0"]');
      if (exChk) exChk.checked = true;
      if (exAct) exAct.value = 'promote';
      const tplBefore = ensureVehicleFieldTemplates(db).reduce((s, g) => s + g.fields.length, 0);
      saveCompetitorFromModal('draft');
      const tplAfter = ensureVehicleFieldTemplates(db).reduce((s, g) => s + g.fields.length, 0);
      return { pairDiff, s1HasUnion: s1Text.includes('项并集'), hasUnverified, hasCalMismatch, hasChargeCalFix, hasExtra, promotedToTpl: tplAfter > tplBefore };
    });
    assert(cmpAiCheck.pairDiff, `CMP-01 未实现 N:M 对标话术隔离: ${JSON.stringify(cmpAiCheck)}`);
    assert(cmpAiCheck.s1HasUnion && cmpAiCheck.hasUnverified && cmpAiCheck.hasCalMismatch && cmpAiCheck.hasChargeCalFix && cmpAiCheck.hasExtra && cmpAiCheck.promotedToTpl, `模板驱动竞品 AI 导入关键能力缺失: ${JSON.stringify(cmpAiCheck)}`);

    // 5. compare 页降噪（仅看差异 / 隐藏空项 / 可对客视角隐藏仅内部字段 / 更多参数折叠 / 口径不同）
    const cmpPageCheck = await page.evaluate(() => {
      switchActor('sales');
      const su7Idx = variants.findIndex(v => v[0] === '新一代 SU7');
      nav('compare', { cmpCols: [su7Idx >= 0 ? su7Idx : 0, 'cmp:CMP-01'], diff: false, hideEmpty: false, cmpViewMode: 'internal', cmpShowMore: false });
      const internalText = document.querySelector('main')?.textContent || '';
      view.cmpViewMode = 'public';
      view.hideEmpty = true;
      render(true);
      const publicText = document.querySelector('main')?.textContent || '';
      view.cmpShowMore = true;
      render(true);
      const moreText = document.querySelector('main')?.textContent || '';
      return {
        internalHasRedline: internalText.includes('合规红线提醒'),
        publicHidesRedline: !publicText.includes('合规红线提醒') && publicText.includes('已隐藏内部字段'),
        hasMoreToggle: internalText.includes('展开更多参数'),
        moreExpanded: moreText.includes('收起更多参数')
      };
    });
    assert(cmpPageCheck.internalHasRedline && cmpPageCheck.publicHidesRedline && cmpPageCheck.hasMoreToggle && cmpPageCheck.moreExpanded, `compare 降噪或可对客视角切换失败: ${JSON.stringify(cmpPageCheck)}`);

    // 6. 旧工作区无新字段幂等升级不丢数据
    const migCheck = await page.evaluate(() => {
      const oldWs = { schemaVersion: 8, vehicles: [{ spuCode: 'SPU-LEGACY', name: '旧车测试', powertrain: 'bev', bodyType: '纯电轿车', trims: [] }], competitors: [{ id: 'CMP-OLD', brand: 'Old', name: 'Car', status: 'online' }], docs: [], kps: [], classes: [], dicts: {} };
      syncDictDefaults(oldWs);
      return {
        hasTpls: Array.isArray(oldWs.vehicleFieldTemplates) && oldWs.vehicleFieldTemplates.length >= 4,
        hasVehLayers: Array.isArray(oldWs.vehicles[0].customFields) && typeof oldWs.vehicles[0].fieldOverrides === 'object',
        hasCompSchema: typeof oldWs.competitors[0].stdFields === 'object' && typeof oldWs.competitors[0].pairLinks === 'object'
      };
    });
    assert(migCheck.hasTpls && migCheck.hasVehLayers && migCheck.hasCompSchema, `旧工作区无损升级失败: ${JSON.stringify(migCheck)}`);

    // 7. isOwner() 权限防线（非运营角色无法调用任何新增写操作或直跳新子页）+ 子页导航高亮校验 + 模板字段编辑闭环
    const permCheck = await page.evaluate(() => {
      const writeActs = ['vehL1OverrideModal', 'vehL1Restore', 'vehAdoptPending', 'vehSimMasterSync', 'vehL2EditModal', 'vehAddL3FieldModal', 'vehL3Del', 'vehPromoteCustomField', 'vehFieldTplMgr', 'vehFieldTplTab', 'vehFieldTplDelField', 'vehFieldTplEditField', 'vehAnchorModal', 'compSwitchPair'];
      const badRoles = [];
      ['sales', 'manager', 'regional', 'delivery', 'service'].forEach(r => {
        switchActor(r);
        if (writeActs.some(a => guardAction(a, '', null, '新一代 SU7|priceRange'))) badRoles.push(r);
        if (['cmpEdit', 'cmpAiImport', 'vehTplMgr'].some(p => maySeePage(p))) badRoles.push(r + ':page');
        nav('cmpEdit');
        if (view.p !== 'home') badRoles.push(r + ':nav-cmpEdit');
      });
      switchActor('hq');
      // 校验 3 个新子页在侧栏均保持「车型与竞品」高亮
      const activeChecks = {};
      ['cmpEdit', 'cmpAiImport', 'vehTplMgr'].forEach(p => {
        nav(p);
        activeChecks[p] = !!document.querySelector('aside [data-a="go"][data-v="vehAdmin"].active');
      });
      // 校验 vehTplMgr 内既有字段编辑闭环（无弹窗）
      nav('vehTplMgr', { tplGrpId: 'grp-bev', tplEditKey: 'hv_platform' });
      const hasInlineEdit = !!document.querySelector('form[data-f="editFieldTplRow"]') && !document.querySelector('.modal');
      editFieldTplRow({ groupId: 'grp-bev', fieldKey: 'hv_platform', label: '高压平台架构', unit: 'V', caliber: '标称电压', visibility: 'public', ttlDays: '180' });
      const editedUnit = ensureVehicleFieldTemplates(db).find(g => g.id === 'grp-bev').fields.find(f => f.key === 'hv_platform')?.unit;
      return { badRoles, activeChecks, hasInlineEdit, editedUnit };
    });
    assert(permCheck.badRoles.length === 0, `非运营角色穿透了三层字段/竞品/新子页权限: ${JSON.stringify(permCheck)}`);
    assert(permCheck.activeChecks.cmpEdit && permCheck.activeChecks.cmpAiImport && permCheck.activeChecks.vehTplMgr, `新子页侧栏未保持「车型与竞品」高亮: ${JSON.stringify(permCheck.activeChecks)}`);
    assert(permCheck.hasInlineEdit && permCheck.editedUnit === 'V', `分类模板管理页内编辑闭环失败: ${JSON.stringify(permCheck)}`);

    // 8. 三视口防塌缩与 0px 水平溢出检查（独立子页模式）
    for (const vp of [
      { label: '1440x900', width: 1440, height: 900, split: false },
      { label: '1280x800+split', width: 1280, height: 800, split: true },
      { label: '390x844', width: 390, height: 844, split: false }
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.evaluate(({ split }) => {
        splitPhone = !!split;
        document.body.classList.toggle('split-open', !!split);
        openCompAiImportModal();
        loadCompAiSample('l6');
        runCompAiExtract();
      }, vp);
      const geom = await page.evaluate(() => {
        const ov = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
        const badChk = [];
        document.querySelectorAll('.cmp-page-card input[type="checkbox"], .cmp-page-card input[type="radio"]').forEach(el => {
          const r = el.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) return;
          if (r.width > 24) badChk.push({ cls: el.className, w: Math.round(r.width) });
        });
        return { ov, badChk };
      });
      assert(geom.ov <= 1, `VEH-SCHEMA AI 导入子页在 ${vp.label} 水平溢出 ${geom.ov}px`);
      assert(geom.badChk.length === 0, `VEH-SCHEMA AI 导入子页在 ${vp.label} checkbox 宽度异常: ${JSON.stringify(geom.badChk)}`);
    }

    // 恢复备份状态
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate((bk) => {
      closeModal();
      splitPhone = false;
      document.body.classList.remove('split-open');
      const parsed = JSON.parse(bk);
      db.vehicles = parsed.vehicles;
      db.vehicleFieldTemplates = parsed.vehicleFieldTemplates;
      db.competitors = parsed.competitors;
      db._item23Seeded = parsed._item23Seeded;
      syncVehicleRegistries();
      save();
      switchActor('hq');
      nav('home');
    }, backupState);

    assert(errors.length === vsErrBase, `VEH-SCHEMA 期间出现控制台/页面报错：${errors.slice(vsErrBase).join(' | ')}`);
    pass('VEH-SCHEMA', 'Item 23 车型三层字段体系 / 模板驱动竞品 AI 采集 / 对比页降噪 / 权限与三视口零塌缩');
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => { closeModal(); splitPhone = false; document.body.classList.remove('split-open'); switchActor('hq'); nav('home'); }).catch(() => {});
    fail('VEH-SCHEMA', 'Item 23 车型三层字段体系专项验收', e.message);
  }

  // CMP-SYNC: Item 24 竞品参数全链路真闭环（手动联动/双向同步/AI勾选落库/手补自动勾选/promote双写/详情Tab+compare同行对齐/权限与三视口）
  try {
    const syncErrBase = errors.length;
    await page.setViewportSize({ width: 1440, height: 900 });
    const backupSync = await page.evaluate(() => JSON.stringify({
      vehicles: db.vehicles,
      vehicleFieldTemplates: db.vehicleFieldTemplates,
      competitors: db.competitors,
      _item23Seeded: db._item23Seeded
    }));

    // 路径 1: 新建 L3 字段「后排屏幕尺寸」+ L2 字段「电芯品牌」→ cmpEdit 实时联动（BEV 不混入 EREV）→ 切换 EREV 保护已填值
    const p1 = await page.evaluate(() => {
      switchActor('hq');
      // 1a. 给新一代 SU7 新增 L3 字段「后排屏幕尺寸」
      saveL3CustomField({ carName: '新一代 SU7', label: '后排屏幕尺寸', value: '8 英寸', unit: '英寸', caliber: '标配/选装', visibility: 'public', scope: 'car' });
      // 1b. 给纯电 BEV 模板新增 L2 字段「电芯品牌」
      addFieldTplRow({ groupId: 'grp-bev', label: '电芯品牌', unit: '', caliber: '官方标称', visibility: 'public', ttlDays: 180 });
      // 1c. 进入手动 cmpEdit 新建竞品
      openCompEditModal('');
      // 仅勾选 新一代 SU7
      document.querySelectorAll('[data-comp-target]').forEach(el => {
        el.checked = el.dataset.compTarget === '新一代 SU7';
      });
      document.querySelector('[data-comp-target="新一代 SU7"]').dispatchEvent(new Event('change', { bubbles: true }));
      const wrapTextBev = document.querySelector('#compDynamicFieldsWrap')?.textContent || '';
      const hasScreen = wrapTextBev.includes('后排屏幕尺寸');
      const hasCell = wrapTextBev.includes('电芯品牌');
      const hasPromo = wrapTextBev.includes('公开权益');
      const noErev = !wrapTextBev.includes('油箱容积') && !wrapTextBev.includes('亏电油耗');

      // 填基础信息和动态参数（含 L3 + L2 + L1）
      document.querySelector('[data-comp-f="brand"]').value = '测试品牌';
      document.querySelector('[data-comp-f="name"]').value = 'SyncManualEV';
      document.querySelector('[data-comp-f="sourceLabel"]').value = '官网公开参数（测试）';
      const setDynByLabel = (lbl, val) => {
        const el = [...document.querySelectorAll('[data-comp-std-val]')].find(x => x.dataset.compStdLabel === lbl);
        if (el) el.value = val;
        return !!el;
      };
      const filledPrice = setDynByLabel('公开参考价', '22.99万');
      const filledScreen = setDynByLabel('后排屏幕尺寸', '15.6 英寸');
      const filledCell = setDynByLabel('电芯品牌', '宁德时代');
      const filledCltc = setDynByLabel('标称续航', '720 km');

      // 在右侧话术草稿填入测试文本，验证切换关联自家车时不丢失右侧草稿
      const objQ0 = document.querySelector('[data-comp-obj-q="0"]');
      if (objQ0) objQ0.value = '切换保留的话术草稿';

      // 切换关联为增程 SUV（全角括号精确匹配）→ 断言出现 EREV 且已填 L3/L2 收入折叠保护区不丢、右侧草稿未丢
      const erevChk = document.querySelector('[data-comp-target="大型增程 SUV（示范）"]');
      const su7Chk = document.querySelector('[data-comp-target="新一代 SU7"]');
      const erevExists = !!erevChk;
      if (erevChk) {
        su7Chk.checked = false;
        erevChk.checked = true;
        erevChk.dispatchEvent(new Event('change', { bubbles: true }));
      }
      const wrapTextErev = document.querySelector('#compDynamicFieldsWrap')?.textContent || '';
      const hasErevNow = erevExists && wrapTextErev.includes('油箱容积') && wrapTextErev.includes('亏电油耗');
      const orphanProtected = erevExists && !!document.querySelector('.cmp-orphan-box') && wrapTextErev.includes('后排屏幕尺寸') && wrapTextErev.includes('电芯品牌');
      const draftKept = document.querySelector('[data-comp-obj-q="0"]')?.value === '切换保留的话术草稿';

      // 切回 新一代 SU7 并断言已填值回到原位
      if (erevChk) {
        erevChk.checked = false;
        su7Chk.checked = true;
        su7Chk.dispatchEvent(new Event('change', { bubbles: true }));
      }
      const restoredScreen = [...document.querySelectorAll('[data-comp-std-val]')].find(x => x.dataset.compStdLabel === '后排屏幕尺寸')?.value || '';
      const restoredCell = [...document.querySelectorAll('[data-comp-std-val]')].find(x => x.dataset.compStdLabel === '电芯品牌')?.value || '';
      const restoredOk = restoredScreen === '15.6 英寸' && restoredCell === '宁德时代';
      saveCompetitorFromModal('online');
      const saved = allCompetitors().find(c => c.name === 'SyncManualEV');
      const screenVal = saved && Object.values(saved.stdFields || {}).find(x => x.label === '后排屏幕尺寸')?.value;
      const cellVal = saved && Object.values(saved.stdFields || {}).find(x => x.label === '电芯品牌')?.value;
      // 重开 cmpEdit 断言全部值回填保留
      openCompEditModal(saved?.id || '');
      const reopenScreen = [...document.querySelectorAll('[data-comp-std-val]')].find(x => x.dataset.compStdLabel === '后排屏幕尺寸')?.value || '';
      const reopenCell = [...document.querySelectorAll('[data-comp-std-val]')].find(x => x.dataset.compStdLabel === '电芯品牌')?.value || '';
      return { hasScreen, hasCell, hasPromo, noErev, filledPrice, filledScreen, filledCell, filledCltc, erevExists, hasErevNow, orphanProtected, draftKept, restoredOk, savedOk: !!saved && screenVal === '15.6 英寸' && cellVal === '宁德时代' && saved.priceRange === '22.99万' && saved.specs?.cltc === '720 km', reopenOk: reopenScreen === '15.6 英寸' && reopenCell === '宁德时代' };
    });
    assert(p1.hasScreen && p1.hasCell && p1.hasPromo && p1.noErev, `CMP-SYNC 路径1 动态联动失败: ${JSON.stringify(p1)}`);
    assert(p1.erevExists && p1.hasErevNow && p1.orphanProtected && p1.draftKept && p1.restoredOk && p1.savedOk && p1.reopenOk, `CMP-SYNC 路径1 切换保护或保存重开失败: ${JSON.stringify(p1)}`);

    // 路径 2: 旧竞品 CMP-01 打开回填 + 修改后 stdFields 与顶层字段双向同步
    const p2 = await page.evaluate(() => {
      switchActor('hq');
      openCompEditModal('CMP-01');
      const getVal = lbl => [...document.querySelectorAll('[data-comp-std-val]')].find(x => x.dataset.compStdLabel === lbl);
      const priceEl = getVal('公开参考价');
      const cltcEl = getVal('标称续航');
      const cockpitEl = getVal('智能座舱');
      const hydratedOk = !!(priceEl?.value && cltcEl?.value && cockpitEl?.value);
      priceEl.value = '24.59万 - 34.99万';
      cltcEl.value = '645km / 720km';
      saveCompetitorFromModal('online');
      const c1 = allCompetitors().find(c => c.id === 'CMP-01');
      return {
        hydratedOk,
        syncPrice: c1.priceRange === '24.59万 - 34.99万' && c1.stdFields?.priceRange?.value === '24.59万 - 34.99万',
        syncCltc: c1.specs?.cltc === '645km / 720km' && c1.stdFields?.cltc?.value === '645km / 720km'
      };
    });
    assert(p2.hydratedOk && p2.syncPrice && p2.syncCltc, `CMP-SYNC 路径2 旧竞品回填与双向同步失败: ${JSON.stringify(p2)}`);

    // 路径 3: AI 导入 L3 + 取消勾选不落库 + 手补自动勾选「已手补」+ promote 双写
    const p3 = await page.evaluate(() => {
      switchActor('hq');
      openCompAiImportModal();
      loadCompAiSample('p7p');
      const s1Text = document.querySelector('#compStep1UnionPreview')?.textContent || '';
      const s1HasAll = s1Text.includes('后排屏幕尺寸') && s1Text.includes('电芯品牌') && s1Text.includes('公开权益') && s1Text.includes('本车专属');
      runCompAiExtract();
      // 断言第 2 步不存在重复的 priceRange / publicPromo 双写输入框
      const noDupPrice = !document.querySelector('[data-comp-f="priceRange"]');
      const noDupPromo = !document.querySelector('[data-comp-f="publicPromo"]');
      // 断言取消勾选「公开参考价」时保存会被拦截，绝不静默覆写落库
      const priceIdx = compModalState.unionRows.findIndex(r => r.key === 'priceRange');
      let blockedNoPrice = false;
      if (priceIdx >= 0) {
        const pChk = document.querySelector(`[data-comp-union-pick="${priceIdx}"]`);
        pChk.checked = false;
        pChk.dispatchEvent(new Event('change', { bubbles: true }));
        const cntBefore = allCompetitors().length;
        saveCompetitorFromModal('online');
        blockedNoPrice = allCompetitors().length === cntBefore;
        pChk.checked = true;
        pChk.dispatchEvent(new Event('change', { bubbles: true }));
      }
      // 取消勾选「补能架构」（key='charge'），断言保存后 stdFields 中没有 charge
      const chargeIdx = compModalState.unionRows.findIndex(r => r.key === 'charge');
      if (chargeIdx >= 0) {
        const chk = document.querySelector(`[data-comp-union-pick="${chargeIdx}"]`);
        chk.checked = false;
        chk.dispatchEvent(new Event('change', { bubbles: true }));
      }
      // 手补「后排屏幕尺寸」（待核实 -> 输入真实值 -> 自动勾选采纳 & 已手补）
      const screenIdx = compModalState.unionRows.findIndex(r => r.label === '后排屏幕尺寸');
      let autoChecked = false, autoBadge = false;
      if (screenIdx >= 0) {
        const inp = document.querySelector(`[data-comp-union-val="${screenIdx}"]`);
        inp.value = '8 英寸后排屏';
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        autoChecked = document.querySelector(`[data-comp-union-pick="${screenIdx}"]`)?.checked === true;
        autoBadge = (document.querySelector(`[data-cmp-union-st="${screenIdx}"]`)?.textContent || '').includes('已手补');
      }
      // AI 第 2 步页内「添加额外参数」（零弹窗、无重复 + +、保存前不污染模板、保存后原子落库并可见于详情Tab/compare）
      const tplCountBeforeExtra = ensureVehicleFieldTemplates(db).reduce((s, g) => s + g.fields.length, 0);
      const addExtraBtn = document.querySelector('[data-a="compAiToggleAddExtra"]');
      const addBtnClean = !!addExtraBtn && !addExtraBtn.textContent.includes('+ +') && !addExtraBtn.textContent.trim().startsWith('+ ');
      if (addExtraBtn) addExtraBtn.click();
      const noModal = !document.querySelector('.modal');
      // 新增 1 项「仅本竞品」
      document.querySelector('#cmpAiExLabel').value = '车载压缩机冰箱';
      document.querySelector('#cmpAiExVal').value = '10 L';
      document.querySelector('#cmpAiExUnit').value = 'L';
      document.querySelector('#cmpAiExScope').value = 'self';
      document.querySelector('[data-a="compAiAddExtraRow"]').click();
      const fridgeRow = compModalState.unionRows.find(r => r.label === '车载压缩机冰箱');
      const fridgeInTable = !!fridgeRow && fridgeRow.picked === true && (document.querySelector('.cmp-union-tbl')?.textContent || '').includes('车载压缩机冰箱');
      // 再新增 1 项「同时补入我方纯电 BEV 模板」
      document.querySelector('[data-a="compAiToggleAddExtra"]').click();
      document.querySelector('#cmpAiExLabel').value = '热泵空调标配';
      document.querySelector('#cmpAiExVal').value = '全系标配';
      document.querySelector('#cmpAiExScope').value = 'tpl:grp-bev';
      document.querySelector('[data-a="compAiAddExtraRow"]').click();
      // 保存前模板绝不被提前污染！
      const tplCountBeforeSave = ensureVehicleFieldTemplates(db).reduce((s, g) => s + g.fields.length, 0);
      const noPrematureTpl = tplCountBeforeSave === tplCountBeforeExtra;
      // 额外亮点选 promote（补入我方对应分类模板），断言既进模板又进当前竞品 stdFields
      const exChk = document.querySelector('[data-comp-extra-pick="0"]');
      const exAct = document.querySelector('[data-comp-extra-act="0"]');
      const exLabel = compModalState.extraHighlights?.[0]?.label || '';
      if (exChk) exChk.checked = true;
      if (exAct) exAct.value = 'promote';
      saveCompetitorFromModal('online');
      const added = allCompetitors().find(c => c.name === '小鹏 P7+');
      const chargeAbsent = !added?.stdFields?.charge;
      const screenSaved = added && Object.values(added.stdFields || {}).find(x => x.label === '后排屏幕尺寸')?.value === '8 英寸后排屏';
      const fridgeSaved = added && Object.values(added.stdFields || {}).some(x => x.label === '车载压缩机冰箱' && x.value === '10 L');
      const heatpumpSaved = added && Object.values(added.stdFields || {}).some(x => x.label === '热泵空调标配' && x.value === '全系标配');
      const heatpumpInTpl = ensureVehicleFieldTemplates(db).find(g => g.id === 'grp-bev')?.fields.some(f => f.label === '热泵空调标配');
      const inTpl = ensureVehicleFieldTemplates(db).some(g => g.fields.some(f => f.label === exLabel));
      const inCompStd = added && Object.values(added.stdFields || {}).some(x => x.label === exLabel && !!x.value);
      return { s1HasAll, noDupPrice, noDupPromo, blockedNoPrice, autoChecked, autoBadge, addBtnClean, noModal, fridgeInTable, noPrematureTpl, chargeAbsent, screenSaved, fridgeSaved, heatpumpSaved, heatpumpInTpl, inTpl, inCompStd, exLabel };
    });
    assert(p3.s1HasAll && p3.noDupPrice && p3.noDupPromo && p3.blockedNoPrice && p3.autoChecked && p3.autoBadge && p3.addBtnClean && p3.noModal && p3.fridgeInTable && p3.noPrematureTpl && p3.chargeAbsent && p3.screenSaved && p3.fridgeSaved && p3.heatpumpSaved && p3.heatpumpInTpl && p3.inTpl && p3.inCompStd, `CMP-SYNC 路径3 AI 导入闭环失败: ${JSON.stringify(p3)}`);

    // 路径 4: 前台车型详情「竞品对标」Tab + compare 页精准同行对齐（零拆行）+ 可对客视角隐藏仅内部
    const p4 = await page.evaluate(() => {
      switchActor('hq');
      // 额外给新一代 SU7 新增一个「仅内部」字段，用于验证可对客视角过滤
      saveL3CustomField({ carName: '新一代 SU7', label: '内部底价参考', value: '仅内部测试值', unit: '', caliber: '内部口径', visibility: 'internal', scope: 'car' });
      switchActor('sales');
      nav('models', { modelId: '新一代 SU7', vehTab: 'comp' });
      const detailText = document.querySelector('main')?.textContent || '';
      const detailHasScreen = detailText.includes('后排屏幕尺寸');
      const detailHasCell = detailText.includes('电芯品牌');
      const detailHasManual = detailText.includes('15.6 英寸');
      const detailNoDupUnit = !detailText.includes('8 英寸 英寸') && !detailText.includes('10 L L');
      const detailHasAiExtras = detailText.includes('车载压缩机冰箱') && detailText.includes('10 L') && detailText.includes('热泵空调标配');
      const detailHidesInternal = !detailText.includes('内部底价参考');

      const su7Idx = variants.findIndex(v => v[0] === '新一代 SU7');
      const manualComp = allCompetitors().find(c => c.name === 'SyncManualEV');
      nav('compare', { cmpCols: [su7Idx >= 0 ? su7Idx : 0, 'cmp:' + manualComp.id], diff: false, hideEmpty: false, cmpViewMode: 'internal', cmpShowMore: true });
      const rows = [...document.querySelectorAll('.cmp-row')];
      const screenRows = rows.filter(r => (r.querySelector('.cmp-lbl')?.textContent || '').includes('后排屏幕尺寸'));
      const cellRows = rows.filter(r => (r.querySelector('.cmp-lbl')?.textContent || '').includes('电芯品牌'));
      const screenAligned = screenRows.length === 1 && screenRows[0].textContent.includes('8 英寸') && screenRows[0].textContent.includes('15.6 英寸') && !screenRows[0].textContent.includes('8 英寸 英寸');
      const cellAligned = cellRows.length === 1 && cellRows[0].textContent.includes('宁德时代');
      // 验证 AI 新增的额外参数在 compare 页也正常渲染且无重复单位
      const aiComp = allCompetitors().find(c => c.name === '小鹏 P7+');
      nav('compare', { cmpCols: [su7Idx >= 0 ? su7Idx : 0, 'cmp:' + aiComp.id], diff: false, hideEmpty: false, cmpViewMode: 'internal', cmpShowMore: true });
      const aiCmpText = document.querySelector('main')?.textContent || '';
      const aiCmpHasExtras = aiCmpText.includes('车载压缩机冰箱') && aiCmpText.includes('10 L') && !aiCmpText.includes('10 L L') && aiCmpText.includes('热泵空调标配');
      // 切到可对客视角验证隐藏仅内部字段
      view.cmpViewMode = 'public';
      render(true);
      const pubText = document.querySelector('main')?.textContent || '';
      const pubHidesInternal = !pubText.includes('内部底价参考') && !pubText.includes('合规红线提醒');
      return { detailHasScreen, detailHasCell, detailHasManual, detailNoDupUnit, detailHasAiExtras, detailHidesInternal, screenAligned, cellAligned, aiCmpHasExtras, pubHidesInternal, screenRowCnt: screenRows.length, cellRowCnt: cellRows.length };
    });
    assert(p4.detailHasScreen && p4.detailHasCell && p4.detailHasManual && p4.detailNoDupUnit && p4.detailHasAiExtras && p4.detailHidesInternal && p4.screenAligned && p4.cellAligned && p4.aiCmpHasExtras && p4.pubHidesInternal, `CMP-SYNC 路径4 详情Tab/compare对齐失败: ${JSON.stringify(p4)}`);

    // 路径 5: 权限防线 + 三视口几何（0px 溢出、checkbox/radio <=24px）
    const permRes = await page.evaluate(() => {
      const bad = [];
      ['sales', 'manager', 'regional'].forEach(r => {
        switchActor(r);
        if (['compToggleAddExtra', 'compAddExtraField', 'compAiToggleAddExtra', 'compAiAddExtraRow', 'compClearOrphan'].some(a => guardAction(a, '', null, 'x'))) bad.push(r);
      });
      switchActor('hq');
      return bad;
    });
    assert(permRes.length === 0, `CMP-SYNC 路径5 权限拦截失败: ${permRes.join(',')}`);

    const syncVps = [
      { w: 1440, h: 900, split: false, label: '1440x900' },
      { w: 1280, h: 800, split: true, label: '1280x800+split' },
      { w: 390, h: 844, split: false, label: '390x844' }
    ];
    for (const vp of syncVps) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await page.evaluate(({ s }) => {
        splitPhone = s;
        document.body.classList.toggle('split-open', s);
        switchActor('hq');
        const c = allCompetitors().find(x => x.name === 'SyncManualEV');
        openCompEditModal(c?.id || '');
      }, { s: vp.split });
      await page.waitForTimeout(80);
      const geom = await page.evaluate(() => {
        const ov = Math.round(document.documentElement.scrollWidth - window.innerWidth);
        const badChk = [...document.querySelectorAll('input[type="checkbox"],input[type="radio"]')].filter(el => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.width > 24 || r.height > 24 || r.width < 10);
        }).map(el => ({ w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height) }));
        return { ov, badChk };
      });
      assert(geom.ov <= 1, `CMP-SYNC cmpEdit 在 ${vp.label} 水平溢出 ${geom.ov}px`);
      assert(geom.badChk.length === 0, `CMP-SYNC cmpEdit 在 ${vp.label} checkbox/radio 尺寸异常: ${JSON.stringify(geom.badChk)}`);
    }

    // 恢复现场
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate((raw) => {
      splitPhone = false;
      document.body.classList.remove('split-open');
      const parsed = JSON.parse(raw);
      db.vehicles = parsed.vehicles;
      db.vehicleFieldTemplates = parsed.vehicleFieldTemplates;
      db.competitors = parsed.competitors;
      db._item23Seeded = parsed._item23Seeded;
      compModalState = null;
      syncVehicleRegistries();
      save();
      switchActor('hq');
      nav('home');
    }, backupSync);

    assert(errors.length === syncErrBase, `CMP-SYNC 期间出现控制台/页面报错：${errors.slice(syncErrBase).join(' | ')}`);
    pass('CMP-SYNC', 'Item 24 竞品参数全链路真闭环（动态联动/双向同步/AI勾选落库/手补自动勾选/promote双写/同行对齐）');
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => { closeModal(); splitPhone = false; document.body.classList.remove('split-open'); compModalState = null; switchActor('hq'); nav('home'); }).catch(() => {});
    fail('CMP-SYNC', 'Item 24 竞品参数全链路真闭环验收', e.message);
  }

  // ROI-PLAN: Item 25 训战结果与业务指标对照（ROI）+ 讲师库 / 排期资源 / 年度培训计划 + Item 24 手机微瑕回归
  try {
    const roiErrBase = errors.length;
    const backupRoi = await page.evaluate(() => JSON.stringify({
      roiSlots: db.roiSlots,
      lecturers: db.lecturers,
      resources: db.resources,
      trainingSchedules: db.trainingSchedules,
      trainingBudgetPlan: db.trainingBudgetPlan,
      _item25Seeded: db._item25Seeded
    }));

    // 1. 保护性契约：train 6 项、.stat-tab-bar 4 Tab、schemaVersion === 8
    const contracts = await page.evaluate(() => {
      switchActor('hq');
      nav('stats', { statSub: 'roi', roiTab: 'topic' });
      const trainItems = (TOP_MODULES.find(m => m.id === 'train')?.items || []).map(x => Array.isArray(x) ? x[0] : x);
      const tabTexts = [...document.querySelectorAll('.stat-tab-bar button')].map(b => b.textContent.trim());
      return {
        trainItems,
        tabTexts,
        schemaVersion: db.schemaVersion,
        storesLen: (db.stores || []).length,
        kpsLen: (db.kps || []).length,
        peopleLen: people.length,
        hasRealBadge: document.body.innerText.includes('真实计算'),
        hasDemoBadge: document.body.innerText.includes('外部业务参考（示例）'),
        hasCorrelationTip: document.body.innerText.includes('非唯一因果归因'),
        modalCount: document.querySelectorAll('.modal').length
      };
    });
    assert(JSON.stringify(contracts.trainItems) === JSON.stringify(['trainHome', 'kp', 'projects', 'storeCoach', 'stats', 'trainConfig']), `train 菜单契约被破坏: ${JSON.stringify(contracts.trainItems)}`);
    assert(JSON.stringify(contracts.tabTexts) === JSON.stringify(['按省份', '按门店', '按人员', '项目效果走势']), `stat-tab-bar 4 Tab 契约被破坏: ${JSON.stringify(contracts.tabTexts)}`);
    assert(contracts.schemaVersion === 8, `schemaVersion 必须为 8，当前 ${contracts.schemaVersion}`);
    assert(contracts.storesLen === 7 && contracts.kpsLen === 32 && contracts.peopleLen === 12, '受保护种子数量被改变');
    assert(contracts.hasRealBadge && contracts.hasDemoBadge && contracts.hasCorrelationTip, 'ROI 页缺少真实计算/外部业务参考（示例）诚信标注');
    assert(contracts.modalCount === 0, 'ROI 页不应出现弹窗 .modal');
    assert(!await page.evaluate(() => document.body.innerText.includes('NaN') || document.body.innerText.includes('%%')), 'ROI 页不应出现 NaN 或 %%');

    // 2. ROI 角色隔离与权限拦截
    const roiRoles = await page.evaluate(() => {
      const checkRole = (actor) => {
        switchActor(actor);
        nav('stats', { statSub: 'roi', roiTab: 'topic' });
        const resolved = statsResolveSub('roi', actor);
        const slots = canAccessRoi(actor) ? getScopedRoiSlots(actor) : [];
        return { actor, resolved, slotCount: slots.length, regions: [...new Set(slots.map(s => s.region))], stores: [...new Set(slots.map(s => s.store))] };
      };
      return {
        hq: checkRole('hq'),
        regional: checkRole('regional'),
        manager: checkRole('manager'),
        tech: checkRole('tech'),
        support: checkRole('support'),
        sales: checkRole('sales')
      };
    });
    assert(roiRoles.hq.resolved === 'roi' && roiRoles.hq.slotCount >= 10, 'hq 应可见全量 ROI 槽位');
    assert(roiRoles.regional.resolved === 'roi' && roiRoles.regional.regions.every(r => r === '华东'), `regional 应钳制华东大区: ${JSON.stringify(roiRoles.regional)}`);
    assert(roiRoles.manager.resolved === 'roi' && roiRoles.manager.stores.every(s => s === '上海静安体验店'), `manager 应钳制上海静安体验店: ${JSON.stringify(roiRoles.manager)}`);
    assert(roiRoles.tech.resolved !== 'roi' && roiRoles.support.resolved !== 'roi' && roiRoles.sales.resolved !== 'roi', 'tech/support/sales 不可进入 ROI 子视图');

    // 3. ROI HQ 页内新增槽位 + 刷新 KPI + 非 HQ 写拦截 + CSV 口径标记列
    const roiCrud = await page.evaluate(() => {
      switchActor('hq');
      nav('stats', { statSub: 'roi', roiTab: 'slots' });
      const beforeLen = db.roiSlots.length;
      const saved = saveRoiSlot({ projId: 'PRJ-01', topic: '自动化验收专题', store: '上海静安体验店', metric: '验收客诉单量', unit: '单', dir: 'down', beforeVal: 20, afterVal: 10, period: '训前 vs 训后', sourceNote: '外部业务参考（示例）·单测' });
      const afterLen = db.roiSlots.length;
      const added = db.roiSlots.find(x => x.metric === '验收客诉单量');
      const d = roiDeltaInfo(added);
      switchActor('regional');
      const regBlockedGuard = !guardAction('roiNewSlot', '', null, '');
      const regBlockedDirect = saveRoiSlot({ topic: '越权测试', store: '上海静安体验店', metric: '越权指标', beforeVal: 10, afterVal: 5 }) !== true;
      switchActor('hq');
      let capturedCsv = '';
      const origDownload = downloadItem25Csv;
      downloadItem25Csv = (fn, headers, rows) => { capturedCsv = [headers, ...rows].map(r => r.join(',')).join('\n'); };
      exportRoiCsv();
      downloadItem25Csv = origDownload;
      if (added) deleteRoiSlot(added.id);
      return { saved, beforeLen, afterLen, deltaLabel: d.label, regBlockedGuard, regBlockedDirect, csvOk: capturedCsv.includes('口径类型') && capturedCsv.includes('外部业务参考（示例）') && capturedCsv.includes('真实计算') };
    });
    assert(roiCrud.saved && roiCrud.afterLen === roiCrud.beforeLen + 1, 'HQ 新增 ROI 槽位失败');
    assert(roiCrud.deltaLabel.includes('-50%'), `ROI 变化率计算错误: ${roiCrud.deltaLabel}`);
    assert(roiCrud.regBlockedGuard && roiCrud.regBlockedDirect, 'regional 写 ROI 槽位必须双拦截');
    assert(roiCrud.csvOk, '导出 ROI CSV 必须包含口径类型=外部业务参考（示例）/真实计算');

    // 4. 讲师与资源与冲突检测 + 预算汇总 + 状态告警 + 取消归零
    const planRes = await page.evaluate(() => {
      switchActor('hq');
      nav('projects', { sub: 'resources', resTab: 'plan', planQuarter: 'ALL', planConflictOnly: false });
      const initConf = detectScheduleConflicts(db.trainingSchedules, db.lecturers, db.resources);
      const bsAll = budgetSummary(db.trainingSchedules, db.trainingBudgetPlan, 'ALL', '全部');
      const bsQ4 = budgetSummary(db.trainingSchedules, db.trainingBudgetPlan, 'Q4', '全部');
      // 实时冲突预检
      const probe = previewScheduleConflicts({ id: '', title: '测试重叠', startDate: '2026-12-15', endDate: '2026-12-17', lecturerId: 'LEC-01', resourceIds: ['RES-07'], status: '计划中' }, db.trainingSchedules, db.lecturers, db.resources);
      // 取消 SCH-10 后冲突数应下降
      const sch10 = db.trainingSchedules.find(s => s.id === 'SCH-10');
      const prevStatus = sch10.status;
      cancelSchedule('SCH-10');
      const afterCancelConf = detectScheduleConflicts(db.trainingSchedules, db.lecturers, db.resources);
      sch10.status = prevStatus;
      // 暂停讲师/维护中资源状态告警
      const statusTest = detectScheduleConflicts([{ id: 'T1', title: '状态测试', startDate: '2026-10-01', endDate: '2026-10-02', lecturerId: 'LEC-08', resourceIds: ['RES-05'], status: '计划中' }], db.lecturers, db.resources);
      return {
        lecConf: initConf.lecturerCount,
        resConf: initConf.resourceCount,
        bsAllCap: bsAll.capTotal,
        bsQ4Over: bsQ4.overBudget,
        probeTotal: probe.total,
        afterCancelLecConf: afterCancelConf.lecturerCount,
        afterCancelResConf: afterCancelConf.resourceCount,
        statusAlerts: statusTest.statusCount
      };
    });
    assert(planRes.lecConf >= 1 && planRes.resConf >= 1, `预设冲突未检出: ${JSON.stringify(planRes)}`);
    assert(planRes.bsAllCap === 1680000 && planRes.bsQ4Over === true, `年度/Q4 预算汇总异常: ${JSON.stringify(planRes)}`);
    assert(planRes.probeTotal >= 2, `实时冲突预检应检出讲师+资源撞期: ${planRes.probeTotal}`);
    assert(planRes.afterCancelLecConf === 0 && planRes.afterCancelResConf === 0, `取消 SCH-10 后讲师与资源撞期应归零: ${JSON.stringify(planRes)}`);
    assert(planRes.statusAlerts === 2, `停用讲师+维修中资源应触发 2 条状态告警: ${planRes.statusAlerts}`);

    // 5. 权限防线：regional 跨大区写讲师/资源/排期双拦截；manager 只读；sales 无权
    const permCheck = await page.evaluate(() => {
      switchActor('regional');
      const crossGuardSch = !guardAction('planEditSchedule', '', null, 'SCH-01');
      const crossDirectSch = saveSchedule({ id: 'SCH-01', title: '越权', startDate: '2026-01-12', endDate: '2026-01-15', region: '华北', lecturerId: 'LEC-03' }) !== true;
      const crossDirectLec = toggleLecturerStatus('LEC-03') !== true;
      const crossDirectRes = cycleResourceStatus('RES-03') !== true;
      const crossBudget = !guardAction('saveBudgetPlan', '', null, '') && saveBudgetPlan({ Q1: 1, Q2: 1, Q3: 1, Q4: 1 }) !== true;
      switchActor('manager');
      const mgrNoWrite = !guardAction('planNewSchedule', '', null, '') && saveSchedule({ title: '店长越权', startDate: '2026-12-20', endDate: '2026-12-21', region: '华东', lecturerId: 'LEC-01' }) !== true;
      switchActor('sales');
      const salesNoRes = !canViewResourcesTab('sales') && !canAccessRoi('sales');
      switchActor('hq');
      return { crossGuardSch, crossDirectSch, crossDirectLec, crossDirectRes, crossBudget, mgrNoWrite, salesNoRes };
    });
    assert(Object.values(permCheck).every(Boolean), `权限防线存在缺口: ${JSON.stringify(permCheck)}`);

    // 6. 旧工作区幂等迁移 + _item25Seeded 防复活
    const compatCheck = await page.evaluate(() => {
      const oldSnap = {};
      syncDictDefaults(oldSnap);
      const seededOk = oldSnap._item25Seeded === true && oldSnap.lecturers.length === 8 && oldSnap.resources.length === 10 && oldSnap.trainingSchedules.length === 12 && oldSnap.roiSlots.length === 12;
      oldSnap.trainingSchedules = [];
      oldSnap.roiSlots = [];
      syncDictDefaults(oldSnap);
      const noResurrect = oldSnap.trainingSchedules.length === 0 && oldSnap.roiSlots.length === 0;
      return { seededOk, noResurrect };
    });
    assert(compatCheck.seededOk && compatCheck.noResurrect, `旧工作区兼容/防复活异常: ${JSON.stringify(compatCheck)}`);

    // 7. 三视口几何与零弹窗 + checkbox/radio <=24px 检查
    const viewports = [
      { name: '1440', w: 1440, h: 900, split: false },
      { name: '1280split', w: 1280, h: 800, split: true },
      { name: '390', w: 390, h: 844, split: false }
    ];
    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      for (const route of [
        { name: 'roi-topic', p: 'stats', opts: { statSub: 'roi', roiTab: 'topic' } },
        { name: 'roi-store', p: 'stats', opts: { statSub: 'roi', roiTab: 'store' } },
        { name: 'plan', p: 'projects', opts: { sub: 'resources', resTab: 'plan', planEditId: '__NEW__' } },
        { name: 'lecturers', p: 'projects', opts: { sub: 'resources', resTab: 'lecturers', lecEditId: '__NEW__' } },
        { name: 'resources', p: 'projects', opts: { sub: 'resources', resTab: 'resources' } }
      ]) {
        const g = await page.evaluate(({ vp, route }) => {
          switchActor('hq');
          splitPhone = vp.split;
          document.body.classList.toggle('split-open', vp.split);
          nav(route.p, route.opts);
          const overflow = document.documentElement.scrollWidth - window.innerWidth;
          const modals = document.querySelectorAll('.modal').length;
          const bigChecks = [...document.querySelectorAll('input[type="checkbox"],input[type="radio"]')].filter(el => {
            const r = el.getBoundingClientRect();
            return r.width > 24 || r.height > 24;
          }).length;
          return { overflow, modals, bigChecks };
        }, { vp, route });
        assert(g.overflow <= 1, `${vp.name}/${route.name} 页面水平溢出 ${g.overflow}px`);
        assert(g.modals === 0, `${vp.name}/${route.name} 存在 .modal 弹窗`);
        assert(g.bigChecks === 0, `${vp.name}/${route.name} 存在超过 24px 的 checkbox/radio`);
      }
    }

    // 8. Item 24 手机微瑕回归：390×844 下 cmpAiImport 第 2 步对齐清单表 min-width >= 600 且外层 overflow-x:auto
    await page.setViewportSize({ width: 390, height: 844 });
    const cmpFix = await page.evaluate(() => {
      switchActor('hq');
      splitPhone = false;
      document.body.classList.remove('split-open');
      openCompAiImportModal();
      loadCompAiSample('l6');
      runCompAiExtract();
      const tbl = document.querySelector('.cmp-union-tbl');
      const wrap = tbl?.closest('.table-wrap');
      const minW = tbl ? parseFloat(getComputedStyle(tbl).minWidth || '0') : 0;
      const wrapOv = wrap ? getComputedStyle(wrap).overflowX : '';
      const pageOv = document.documentElement.scrollWidth - window.innerWidth;
      return { hasTbl: !!tbl, minW, wrapOv, pageOv };
    });
    assert(cmpFix.hasTbl && cmpFix.minW >= 600 && (cmpFix.wrapOv === 'auto' || cmpFix.wrapOv === 'scroll') && cmpFix.pageOv <= 1, `Item 24 手机对齐表修复校验失败: ${JSON.stringify(cmpFix)}`);

    // 还原现场
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate((raw) => {
      closeModal();
      splitPhone = false;
      document.body.classList.remove('split-open');
      const parsed = JSON.parse(raw);
      db.roiSlots = parsed.roiSlots;
      db.lecturers = parsed.lecturers;
      db.resources = parsed.resources;
      db.trainingSchedules = parsed.trainingSchedules;
      db.trainingBudgetPlan = parsed.trainingBudgetPlan;
      db._item25Seeded = parsed._item25Seeded;
      compModalState = null;
      save();
      switchActor('hq');
      nav('home');
    }, backupRoi);

    assert(errors.length === roiErrBase, `ROI-PLAN 期间出现控制台/页面报错：${errors.slice(roiErrBase).join(' | ')}`);
    pass('ROI-PLAN', 'Item 25 训战 ROI 对照 + 讲师库/排期资源/年度预算 + Item 24 手机表格修复全链路验收');
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => { closeModal(); splitPhone = false; document.body.classList.remove('split-open'); switchActor('hq'); nav('home'); }).catch(() => {});
    fail('ROI-PLAN', 'Item 25 训战 ROI 对照与年度排期验收', e.message);
  }

  // VEH-DEL-FILTER: Item 26 安全删除自家车型 + 学习项目搜索与筛选完善 + 全站搜索/筛选排查补齐
  try {
    const vdfErrBase = errors.length;
    await page.setViewportSize({ width: 1440, height: 900 });
    const backupVdf = await page.evaluate(() => {
      switchActor('hq');
      return JSON.stringify({
        vehicles: db.vehicles,
        competitors: db.competitors,
        commodityCatalog: db.commodityCatalog,
        focus: db.focus,
        cmpBar: view.cmpBar || []
      });
    });

    // 1. 非运营角色双路径拦截
    const nonOwnerCheck = await page.evaluate(() => {
      switchActor('sales');
      const g1 = guardAction('vehDelModal', '', null, db.vehicles[0]?.name || '');
      const g2 = guardAction('confirmVehDelete', '', null, (db.vehicles[0]?.name || '') + '|1');
      const lenBefore = db.vehicles.length;
      deleteVehicle(db.vehicles[0]?.name || '', { force: true });
      const lenAfter = db.vehicles.length;
      switchActor('manager');
      const g3 = guardAction('vehDelModal', '', null, db.vehicles[0]?.name || '');
      switchActor('hq');
      return { g1, g2, g3, lenBefore, lenAfter };
    });
    assert(!nonOwnerCheck.g1 && !nonOwnerCheck.g2 && !nonOwnerCheck.g3 && nonOwnerCheck.lenBefore === nonOwnerCheck.lenAfter, `非运营角色拦截失败: ${JSON.stringify(nonOwnerCheck)}`);

    // 2. 从商品中台引入测试车 -> 无引用一次确认删除 -> 回到待引入列表且刷新不复活
    const catResult = await page.evaluate(() => {
      const cat = ensureCommodityCatalog();
      const unimp = cat.filter(x => !db.vehicles.some(v => v.spuCode === x.spuCode || v.name === x.name));
      if (!unimp.length) {
        cat.push({ spuCode: 'SPU-ITEM26-TEST', name: 'Item26 测试车', powertrain: 'bev', bodyType: '纯电轿车', status: '筹备', trims: [] });
      }
      const target = cat.filter(x => !db.vehicles.some(v => v.spuCode === x.spuCode || v.name === x.name))[0];
      const beforeUnimpCnt = cat.filter(x => !db.vehicles.some(v => v.spuCode === x.spuCode || v.name === x.name)).length;
      db.vehicles.push({
        name: target.name, spuCode: target.spuCode, status: '预热草稿', powertrain: target.powertrain || 'bev',
        bodyType: target.bodyType || '纯电轿车', trims: [], gen: '测试款', v: '1.0'
      });
      syncVehicleRegistries();
      save();
      nav('vehAdmin', { vehAdminTab: 'own', vehAdminStatus: 'all', modelId: '' });
      const hasDelBtn = !!document.querySelector(`[data-a="vehDelModal"][data-v="${target.name}"]`);
      const afterAddCnt = cat.filter(x => !db.vehicles.some(v => v.spuCode === x.spuCode || v.name === x.name)).length;
      // 模拟打开无引用删除弹窗并确认
      openVehDelModal(target.name);
      const modalText = document.querySelector('.modal')?.textContent || '';
      const hasSingleConfirm = modalText.includes('确认删除') && !modalText.includes('仍要强制解绑并删除');
      deleteVehicle(target.name, { force: false });
      const afterDelCnt = cat.filter(x => !db.vehicles.some(v => v.spuCode === x.spuCode || v.name === x.name)).length;
      const stillInVehicles = db.vehicles.some(v => v.name === target.name);
      return { targetName: target.name, hasDelBtn, beforeUnimpCnt, afterAddCnt, afterDelCnt, hasSingleConfirm, stillInVehicles };
    });
    assert(catResult.hasDelBtn && catResult.afterAddCnt === catResult.beforeUnimpCnt - 1 && catResult.afterDelCnt === catResult.beforeUnimpCnt && catResult.hasSingleConfirm && !catResult.stillInVehicles, `商品中台测试车删除闭环失败: ${JSON.stringify(catResult)}`);

    // 3. 刷新验证不复活
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(300);
    const resurrected = await page.evaluate((tName) => db.vehicles.some(v => v.name === tName), catResult.targetName);
    assert(!resurrected, `已删除的商品中台测试车 ${catResult.targetName} 刷新后复活！`);

    // 4. 有引用车：真实引用计数 + 主推下线 + 二次强制删除清理竞品/replaceOld/cmpBar
    const refResult = await page.evaluate(() => {
      switchActor('hq');
      const vName = 'Item26 引用车';
      db.vehicles.push({ name: vName, spuCode: 'SPU-REF-26', status: '预热草稿', powertrain: 'bev', bodyType: '纯电轿车', trims: [{ trim: '标准版', cltc: '600km' }], v: '1.0' });
      db.vehicles[0].replaceOld = vName;
      const comp = allCompetitors()[0];
      if (comp) {
        comp.targetVehicles = Array.isArray(comp.targetVehicles) ? [...comp.targetVehicles, vName] : [vName];
        comp.pairLinks = comp.pairLinks || {};
        comp.pairLinks[vName] = { note: 'test' };
      }
      view.cmpBar = [...(view.cmpBar || []), { model: vName, trim: '标准版' }];
      view.modelId = vName;
      syncVehicleRegistries();
      const refs = computeVehicleDeleteRefs(vName);
      openVehDelModal(vName);
      const modalText = document.querySelector('.modal')?.textContent || '';
      const warnsRef = modalText.includes('存在业务引用') && modalText.includes('下线隐藏') && modalText.includes('仍要强制解绑并删除');
      const blockedNoForce = !deleteVehicle(vName, { force: false });
      const forcedOk = deleteVehicle(vName, { force: true });
      const compCleaned = !comp || (!(comp.targetVehicles || []).includes(vName) && !Object.prototype.hasOwnProperty.call(comp.pairLinks || {}, vName));
      const replaceCleaned = !db.vehicles.some(v => v.replaceOld === vName);
      const cmpBarCleaned = !(view.cmpBar || []).some(it => it.model === vName);
      const modelIdReset = view.modelId !== vName;
      return { refs, warnsRef, blockedNoForce, forcedOk, compCleaned, replaceCleaned, cmpBarCleaned, modelIdReset };
    });
    assert(refResult.refs.comps >= 1 && refResult.warnsRef && refResult.blockedNoForce && refResult.forcedOk && refResult.compCleaned && refResult.replaceCleaned && refResult.cmpBarCleaned && refResult.modelIdReset, `有引用车强制删除清理失败: ${JSON.stringify(refResult)}`);

    // 5. 拦截删空最后 1 台车
    const lastGuard = await page.evaluate(() => {
      const savedVehs = structuredClone(db.vehicles);
      db.vehicles = [structuredClone(savedVehs[0])];
      syncVehicleRegistries();
      const blocked = !deleteVehicle(db.vehicles[0].name, { force: true });
      const lenLeft = db.vehicles.length;
      db.vehicles = savedVehs;
      syncVehicleRegistries();
      return { blocked, lenLeft };
    });
    assert(lastGuard.blocked && lastGuard.lenLeft === 1, `最后 1 台车拦截失败: ${JSON.stringify(lastGuard)}`);

    // 还原车型数据以便后续测试
    await page.evaluate((raw) => {
      const p = JSON.parse(raw);
      db.vehicles = p.vehicles;
      db.competitors = p.competitors;
      db.commodityCatalog = p.commodityCatalog;
      db.focus = p.focus;
      view.cmpBar = p.cmpBar;
      syncVehicleRegistries();
      save();
      switchActor('hq');
    }, backupVdf);

    // 6. 搜索框实测宽度 + 输入修复 + 新筛选维度校验 (1440×900)
    await page.setViewportSize({ width: 1440, height: 900 });
    const searchChecks = await page.evaluate(() => {
      const measure = sel => {
        const el = document.querySelector(sel);
        return el ? Math.round(el.getBoundingClientRect().width) : 0;
      };
      nav('projects', { sub: 'list', prjQ: '', prjStatus: '全部', prjType: '全部', prjMode: '全部', prjAlertOnly: false });
      const wPrjList = measure('form[data-f="prjSearch"] input[name="q"]');
      const hasPrjMode = !!document.querySelector('[data-k="prjMode"]');
      const hasPrjAlert = !!document.querySelector('[data-k="prjAlertOnly"]');
      const sampleApprover = (db.projects.find(p => p.approver) || {}).approver || '';
      if (sampleApprover) { view.prjQ = sampleApprover; render(true); }
      const prjResetVisible = !!document.querySelector('[data-a="resetPrjFilters"]');
      const prjApproverMatch = !sampleApprover || document.querySelectorAll('main section.panel').length >= 1;
      view.prjQ = '';

      nav('projects', { sub: 'approve', enQ: '', enSt: '全部', prjFilter: '' });
      const wPrjApprove = measure('form[data-f="enSearch"] input[name="q"]');

      nav('projects', { sub: 'remedial', remQ: '', remSrc: '全部', remSt: 'all' });
      const wPrjRem = measure('form[data-f="remSearch"] input[name="q"]');

      nav('projects', { sub: 'calendar', calQ: '' });
      const wCal = measure('form[data-f="calSearch"] input[name="q"]');

      nav('projects', { sub: 'resources', resTab: 'plan', planQ: '', planStatus: '全部' });
      const wPlan = measure('form[data-f="planSearch"] input[name="q"]');
      const hasPlanStatus = !!document.querySelector('[data-k="planStatus"]');

      nav('projects', { sub: 'resources', resTab: 'lecturers', lecQ: '' });
      const wLec = measure('[data-k="lecQ"]');

      nav('projects', { sub: 'resources', resTab: 'resources', resQ: '' });
      const wRes = measure('[data-k="resQ"]');

      nav('manage', { words: '' });
      const wManage = measure('form[data-f="words"] input[name="q"]');

      nav('review', { words: '' });
      const wReview = measure('form[data-f="words"] input[name="q"]');
      const hasReviewFolder = !!document.querySelector('select[data-k="folder"]');

      nav('signoff', { sigQ: '', sigStatus: '全部', sigUrgent: '全部' });
      const wSignoff = measure('form[data-f="sigSearch"] input[name="q"]');

      nav('ticket', { sub: 'blind', tkQ: '', tkSev: '全部', tkOverOnly: false });
      const hasTkSev = !!document.querySelector('[data-k="tkSev"]');
      const hasTkOver = !!document.querySelector('[data-a="toggleTkOverOnly"]');

      nav('stats', { statSub: 'kp', statKpQ: '', statKpDomain: '全部', statKpFilter: 'active' });
      const wStatKp = measure('form[data-f="statKpSearch"] input[name="q"]');
      const hasStatKpDom = !!document.querySelector('[data-k="statKpDomain"]');

      nav('tasks', { taskQ: '' });
      const wTask = measure('form[data-f="taskSearch"] input[name="q"]');

      return { wPrjList, wPrjApprove, wPrjRem, wCal, wPlan, wLec, wRes, wManage, wReview, wSignoff, wStatKp, wTask, hasPrjMode, hasPrjAlert, prjResetVisible, prjApproverMatch, hasPlanStatus, hasReviewFolder, hasTkSev, hasTkOver, hasStatKpDom };
    });
    assert(searchChecks.wPrjList >= 250 && searchChecks.wPrjApprove >= 200 && searchChecks.wPrjRem >= 200 && searchChecks.wManage >= 200 && searchChecks.wReview >= 200 && searchChecks.wLec >= 200 && searchChecks.wRes >= 200 && searchChecks.wTask >= 200, `搜索框宽度不达标: ${JSON.stringify(searchChecks)}`);
    assert(searchChecks.hasPrjMode && searchChecks.hasPrjAlert && searchChecks.prjResetVisible && searchChecks.prjApproverMatch && searchChecks.hasPlanStatus && searchChecks.hasReviewFolder && searchChecks.hasTkSev && searchChecks.hasTkOver && searchChecks.hasStatKpDom, `新增筛选控件缺失: ${JSON.stringify(searchChecks)}`);

    // 7. 三视口零溢出 + checkbox/radio <= 24px
    const viewports = [
      { w: 1440, h: 900, split: false, label: '1440x900' },
      { w: 1280, h: 800, split: true, label: '1280x800+split' },
      { w: 390, h: 844, split: false, label: '390x844' }
    ];
    const pagesToCheck = [
      ['projects', { sub: 'list' }],
      ['projects', { sub: 'approve' }],
      ['projects', { sub: 'remedial' }],
      ['projects', { sub: 'calendar' }],
      ['projects', { sub: 'resources', resTab: 'plan' }],
      ['vehAdmin', { vehAdminTab: 'own', modelId: '' }],
      ['manage', {}],
      ['review', {}],
      ['signoff', {}],
      ['ticket', { sub: 'blind' }],
      ['stats', { statSub: 'kp' }],
      ['tasks', {}]
    ];
    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      for (const [pName, opts] of pagesToCheck) {
        const res = await page.evaluate(({ pName, opts, split }) => {
          splitPhone = split;
          document.body.classList.toggle('split-open', split);
          nav(pName, opts);
          const ov = document.documentElement.scrollWidth - window.innerWidth;
          const badChecks = [...document.querySelectorAll('input[type="checkbox"],input[type="radio"]')].filter(el => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && (r.width > 24 || r.height > 24);
          }).length;
          return { ov, badChecks };
        }, { pName, opts, split: vp.split });
        assert(res.ov <= 1 && res.badChecks === 0, `${vp.label} ${pName} (${opts.sub || ''}) 溢出/控件异常: ${JSON.stringify(res)}`);
      }
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => { closeModal(); splitPhone = false; document.body.classList.remove('split-open'); switchActor('hq'); nav('home'); });
    assert(errors.length === vdfErrBase, `VEH-DEL-FILTER 期间出现控制台/页面报错：${errors.slice(vdfErrBase).join(' | ')}`);
    pass('VEH-DEL-FILTER', `Item 26 安全删除自家车型 + 全站搜索框加宽与筛选完善（prjList=${searchChecks.wPrjList}px）`);
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => { closeModal(); splitPhone = false; document.body.classList.remove('split-open'); switchActor('hq'); nav('home'); }).catch(() => {});
    fail('VEH-DEL-FILTER', 'Item 26 安全删除自家车型 + 全站搜索/筛选完善', e.message);
  }

  // LEARN-OPT: Item 29 全面优化「我的学习（learn）」两批打包落地
  try {
    const loErrBase = errors.length;
    const snap = await page.evaluate(() => ({
      person: db.person,
      projects: structuredClone(db.projects),
      enrollments: structuredClone(db.enrollments),
      readiness: structuredClone(db.readiness),
      fieldScores: structuredClone(db.fieldScores),
      mistakes: structuredClone(db.mistakes),
      remedials: structuredClone(db.remedials),
      viewLogs: structuredClone(db.viewLogs || [])
    }));

    // 1. 统一三处待办口径 + 必签同步提示 + 实操回炉跳转一致
    const todoCheck = await page.evaluate(() => {
      switchActor('sales'); db.person = 0; view.learnTab = 'all'; save();
      const sum = myLearningTodoSummary(0);
      const badge = badgeFor('learn');
      nav('learn');
      const learnText = document.querySelector('main')?.innerText || '';
      const todayCardText = document.querySelector('.learn-today-card')?.innerText || '';
      const hasSyncHint = sum.signoffs.length === 0 || todayCardText.includes('与左侧「我的必签」实时同步');
      const widgetHtml = learningWidget();
      const widgetMatches = sum.strongTotal === 0 || widgetHtml.includes(`强待办 ${sum.strongTotal} 项`);
      const badgeMatches = badge === sum.strongTotal;
      const pageMatches = sum.strongTotal === 0 ? todayCardText.includes('今日学习任务已清零') : todayCardText.includes(`${sum.strongTotal} 项待完成`);
      const remSame = (db.remedials || []).filter(r => r.src === '实操回炉').every(r => typeof practicalClassForRem(r) !== 'undefined');
      return { strong: sum.strongTotal, courses: sum.courses.length, badge, badgeMatches, pageMatches, widgetMatches, hasSyncHint, remSame, hasSegBar: !!document.querySelector('.learn-seg-bar') };
    });
    assert(todoCheck.badgeMatches && todoCheck.pageMatches && todoCheck.widgetMatches && todoCheck.hasSyncHint && todoCheck.remSame && todoCheck.hasSegBar, `三处待办口径/同步提示/分段导航校验失败: ${JSON.stringify(todoCheck)}`);

    // 2. 全状态「我的项目」可见（待审批/候补 #N/取消待审/待开班/已结业）+ 班次排期透出且 classes 仍为纯字符串数组 + 资料同行对应
    const projCheck = await page.evaluate(() => {
      switchActor('sales'); db.person = 0; view.learnTab = 'all'; view.learnProjFilter = 'all';
      const baseP = db.projects.find(p => p.id === 'PRJ-01') || db.projects[0];
      const classesAllStr = db.projects.every(p => !Array.isArray(p.classes) || p.classes.every(c => typeof c === 'string'));
      const mkProj = (id, name, extra={}) => ({
        id, name, type: '专项训', sub: '销售技能', status: '进行中', signup: '报名制',
        start: '2026-01-01', due: '2027-06-30', positions: ['零售顾问'], areas: ['全国'],
        kps: ['KP-P01'], quota: 10, classes: ['华东 1 班（上海静安）'], hasOffline: true, classPub: true,
        learnDocIds: [101, 102], log: [], goal: { name: '转化率', base: 20, target: 30, current: 24 },
        ...extra
      });
      const tmpIds = ['PRJ-LO-WAIT', 'PRJ-LO-APPR', 'PRJ-LO-CANC', 'PRJ-LO-GRAD', 'PRJ-LO-ACT'];
      db.projects = db.projects.filter(p => !tmpIds.includes(p.id));
      db.enrollments = db.enrollments.filter(e => !e.id.startsWith('EN-LO-'));
      db.projects.push(
        mkProj('PRJ-LO-ACT', 'LO 进行中多资料项目', { hasOffline: true, classPub: true }),
        mkProj('PRJ-LO-WAIT', 'LO 候补项目', { quota: 1 }),
        mkProj('PRJ-LO-APPR', 'LO 待审批项目'),
        mkProj('PRJ-LO-CANC', 'LO 取消待审项目'),
        mkProj('PRJ-LO-GRAD', 'LO 已结业项目', { status: '进行中' })
      );
      db.enrollments.push(
        { id: 'EN-LO-ACT', projId: 'PRJ-LO-ACT', person: 0, name: people[0][0], pos: people[0][1], status: '已通过', cls: '华东 1 班（上海静安）', at: '2026-12-01', progress: { readDocs: [], drills: [], extDone: [] } },
        { id: 'EN-LO-WAIT', projId: 'PRJ-LO-WAIT', person: 0, name: people[0][0], pos: people[0][1], status: '候补', waitAt: '2026-12-02', at: '2026-12-02' },
        { id: 'EN-LO-APPR', projId: 'PRJ-LO-APPR', person: 0, name: people[0][0], pos: people[0][1], status: '待审批', at: '2026-12-03' },
        { id: 'EN-LO-CANC', projId: 'PRJ-LO-CANC', person: 0, name: people[0][0], pos: people[0][1], status: '取消待审', cancelReason: '值班冲突', at: '2026-12-04' },
        { id: 'EN-LO-GRAD', projId: 'PRJ-LO-GRAD', person: 0, name: people[0][0], pos: people[0][1], status: '已通过', grad: true, score: 92, gradAt: '2026-12-10', at: '2026-11-20' }
      );
      const schedInfo = resolveClassScheduleInfo(baseP, '华东 1 班（上海静安）');
      nav('learn');
      const txt = document.querySelector('main')?.innerText || '';
      const rawTxt = document.querySelector('main')?.textContent || '';
      const docRows = document.querySelectorAll('.learn-doc-row');
      const unreadRowHasBoth = [...docRows].some(r => r.innerText.includes('查看') && r.innerText.includes('标记已读'));
      const activeWaitVisible = ['LO 进行中多资料项目', 'LO 候补项目', '候补 #1', 'LO 待审批项目', 'LO 取消待审项目'].every(s => txt.includes(s));
      const gradInFold = rawTxt.includes('LO 已结业项目');
      handle('learnTab', 'projects');
      const projTabTxt = document.querySelector('main')?.innerText || '';
      const gradVisibleInProjTab = projTabTxt.includes('LO 已结业项目');
      handle('learnTab', 'all');
      const allVisible = activeWaitVisible && gradInFold && gradVisibleInProjTab;
      // cleanup
      db.projects = db.projects.filter(p => !tmpIds.includes(p.id));
      db.enrollments = db.enrollments.filter(e => !e.id.startsWith('EN-LO-'));
      return { classesAllStr, schedOk: !!(schedInfo && schedInfo.dateRange && schedInfo.lecturer), docRowCount: docRows.length, unreadRowHasBoth, activeWaitVisible, gradInFold, gradVisibleInProjTab, allVisible };
    });
    assert(projCheck.classesAllStr && projCheck.schedOk && projCheck.docRowCount >= 2 && projCheck.unreadRowHasBoth && projCheck.allVisible, `全状态项目/排期透出/资料同行对应失败: ${JSON.stringify(projCheck)}`);

    // 3. 雷达图零假分（无测评人员显示「未测评」，无 80/74 假分，无 NaN）
    const radarCheck = await page.evaluate(() => {
      const targetIdx = 9;
      const oldRdy = db.readiness[targetIdx], oldFld = db.fieldScores[targetIdx];
      delete db.readiness[targetIdx];
      delete db.fieldScores[targetIdx];
      const items = personRadarItems(targetIdx);
      const assessAvg = statsPersonAssessAvg(targetIdx);
      const drillSt = statsPersonDrillState(targetIdx);
      switchActor('hq'); db.person = targetIdx; view.learnTab = 'all';
      nav('learn');
      const txt = document.querySelector('main')?.innerText || '';
      const svgHtml = document.querySelector('.radar-box svg')?.outerHTML || '';
      const allNull = items.every(x => x.val === null && x.innerVal === null && x.untested === true);
      const noNaN = !svgHtml.includes('NaN') && !txt.includes('NaN');
      if (oldRdy !== undefined) db.readiness[targetIdx] = oldRdy;
      if (oldFld !== undefined) db.fieldScores[targetIdx] = oldFld;
      return { allNull, assessAvg, drillScore: drillSt.score, hasUntestedText: txt.includes('未测评'), noNaN };
    });
    assert(radarCheck.allNull && radarCheck.assessAvg === null && radarCheck.drillScore === null && radarCheck.hasUntestedText && radarCheck.noNaN, `雷达图未测评零假分校验失败: ${JSON.stringify(radarCheck)}`);

    // 4. 错题本单题自测（默认遮答案 + 错答不核销 + 答对核销）
    const mistakeCheck = await page.evaluate(() => {
      switchActor('sales'); db.person = 0;
      const q = db.diagQuestions.find(x => x.reviewStatus !== 'pending' && assetCurrent(x) && personAllows(doc(x.kb), 0) && linkedKps(x).some(kp => questionFor(x, kp, 0)));
      if (!q) return { skipped: true };
      const kp = linkedKps(q).find(k => questionFor(q, k, 0));
      const key = `${q.id}|${kp}`;
      db.mistakes[0] = [{ qid: q.id, kp, kb: q.kb, v: q.v, wrong: (q.ans + 1) % q.opts.length, at: today(), fixed: false }];
      openMistakesModal(key);
      const mTxt0 = document.querySelector('.modal')?.innerText || '';
      const hiddenByDefault = !mTxt0.includes('正确做法：') && mTxt0.includes('已默认隐藏答案与解析');
      // 仅展开参考答案（未提交作答）不得出现「答错未核销」错误提示
      handle('revealMistakeOne', key);
      const mTxtReveal = document.querySelector('.modal')?.innerText || '';
      const revealClean = mTxtReveal.includes('正确做法：') && mTxtReveal.includes('已展开参考答案') && !mTxtReveal.includes('答错未核销') && !mTxtReveal.includes('回答有误') && !db.mistakes[0][0].fixed;
      // 错答不能核销
      const wrongIdx = (q.ans + 1) % q.opts.length;
      handle('pickMistakeOpt', `${key}|${wrongIdx}`);
      handle('submitMistakeRetry', key);
      const stillUnfixed = !db.mistakes[0][0].fixed;
      const mTxtWrong = document.querySelector('.modal')?.innerText || '';
      const showsWrongWarn = mTxtWrong.includes('答错未核销') && mTxtWrong.includes('正确做法：');
      // 答对成功核销
      handle('pickMistakeOpt', `${key}|${q.ans}`);
      handle('submitMistakeRetry', key);
      const fixedNow = !!db.mistakes[0][0].fixed;
      closeModal();
      return { hiddenByDefault, revealClean, stillUnfixed, showsWrongWarn, fixedNow };
    });
    assert(mistakeCheck.skipped || (mistakeCheck.hiddenByDefault && mistakeCheck.revealClean && mistakeCheck.stillUnfixed && mistakeCheck.showsWrongWarn && mistakeCheck.fixedNow), `错题本单题自测校验失败: ${JSON.stringify(mistakeCheck)}`);

    // 5. HQ 默认引导条 + 一键切一线学员 + manager/regional/sales 越权拦截
    const hqCheck = await page.evaluate(() => {
      switchActor('hq'); db.person = 10; view.learnTab = 'all';
      nav('learn');
      const txt0 = document.querySelector('main')?.innerText || '';
      const hasGuide = txt0.includes('默认无一线参训项目与补训') && !!document.querySelector('[data-a="switchLearnDemo"]');
      handle('switchLearnDemo', '3');
      const hqSwitched = db.person;
      // manager（上海静安）不得切换到北京顾宁(3)
      switchActor('manager'); db.person = 0;
      const mgrGuardOut = guardAction('switchLearnDemo', 3, null, '3');
      handle('switchLearnDemo', '3');
      const mgrAfterOut = db.person;
      // regional（华东）不得切换到北京顾宁(3)
      switchActor('regional'); db.person = 0;
      const regGuardOut = guardAction('switchLearnDemo', 3, null, '3');
      handle('switchLearnDemo', '3');
      const regAfterOut = db.person;
      // sales 一线恒拦截
      switchActor('sales'); db.person = 0;
      const salesGuard = guardAction('switchLearnDemo', 1, null, '1');
      handle('switchLearnDemo', '1');
      const salesAfter = db.person;
      return { hasGuide, switchedPerson: hqSwitched, mgrGuardOut, mgrAfterOut, regGuardOut, regAfterOut, salesGuard, salesAfter };
    });
    assert(hqCheck.hasGuide && hqCheck.switchedPerson === 3 && !hqCheck.mgrGuardOut && hqCheck.mgrAfterOut === 0 && !hqCheck.regGuardOut && hqCheck.regAfterOut === 0 && !hqCheck.salesGuard && hqCheck.salesAfter === 0, `HQ 引导或 switchLearnDemo 越权拦截失败: ${JSON.stringify(hqCheck)}`);

    // 6. 分段导航切换 + 阅读记录超过 5 条可展开全部 + 角色隔离不破
    const navReadsCheck = await page.evaluate(() => {
      switchActor('sales'); db.person = 0; view.learnReadsAll = false;
      const docs = db.docs.filter(d => valid(d) && canRead(d)).slice(0, 7);
      db.viewLogs = docs.map((d, i) => ({ docId: d.id, person: 0, docVersion: d.v, source: '知识中心', at: `2026-12-${String(10 + i).padStart(2, '0')} 10:00`, views: 1 }));
      nav('learn');
      const cntCollapsed = document.querySelectorAll('.learn-recent-item').length;
      const hasExpandBtn = !!document.querySelector('[data-a="toggleLearnReadsAll"]');
      handle('toggleLearnReadsAll');
      const cntExpanded = document.querySelectorAll('.learn-recent-item').length;
      handle('learnTab', 'projects');
      const projTabOk = !!document.querySelector('.learn-myprojs-card') && !document.querySelector('.learn-today-card');
      handle('learnTab', 'courses');
      const courseTabOk = (document.querySelector('main')?.innerText || '').includes('推荐场景必修课');
      handle('learnTab', 'profile');
      const profileTabOk = !!document.querySelector('.radar-box');
      handle('learnTab', 'all');
      const blockedCross = learnRecentReadsHtml(3) === '';
      return { cntCollapsed, hasExpandBtn, cntExpanded, projTabOk, courseTabOk, profileTabOk, blockedCross };
    });
    assert(navReadsCheck.cntCollapsed === 5 && navReadsCheck.hasExpandBtn && navReadsCheck.cntExpanded >= 6 && navReadsCheck.projTabOk && navReadsCheck.courseTabOk && navReadsCheck.profileTabOk && navReadsCheck.blockedCross, `分段导航或阅读记录展开校验失败: ${JSON.stringify(navReadsCheck)}`);

    // 7. 三视口零溢出 + checkbox/radio <= 24px
    const loVps = [
      { w: 1440, h: 900, split: false, label: '1440x900' },
      { w: 1280, h: 800, split: true, label: '1280x800+split' },
      { w: 390, h: 844, split: false, label: '390x844' }
    ];
    for (const vp of loVps) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      for (const tab of ['all', 'projects', 'profile']) {
        const res = await page.evaluate(({ tab, split }) => {
          splitPhone = split;
          document.body.classList.toggle('split-open', split);
          switchActor('sales'); db.person = 0; view.learnTab = tab;
          nav('learn');
          const ov = document.documentElement.scrollWidth - window.innerWidth;
          const badChecks = [...document.querySelectorAll('input[type="checkbox"],input[type="radio"]')].filter(el => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && (r.width > 24 || r.height > 24);
          }).length;
          return { ov, badChecks };
        }, { tab, split: vp.split });
        assert(res.ov <= 1 && res.badChecks === 0, `LEARN-OPT ${vp.label} tab=${tab} 溢出/控件异常: ${JSON.stringify(res)}`);
      }
    }

    // restore state
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(s => {
      db.person = s.person; db.projects = s.projects; db.enrollments = s.enrollments;
      db.readiness = s.readiness; db.fieldScores = s.fieldScores; db.mistakes = s.mistakes;
      db.remedials = s.remedials; db.viewLogs = s.viewLogs;
      view.learnTab = 'all'; view.learnReadsAll = false; view.learnProjFilter = 'all';
      splitPhone = false; document.body.classList.remove('split-open');
      closeModal(); save(); switchActor('hq'); nav('home');
    }, snap);
    assert(errors.length === loErrBase, `LEARN-OPT 期间出现控制台/页面报错：${errors.slice(loErrBase).join(' | ')}`);
    pass('LEARN-OPT', 'Item 29 我的学习全面优化（全状态项目/排期透出/统一口径/雷达零假分/错题单题自测/资料同行/分段导航/HQ引导/三视口零溢出）');
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => { view.learnTab = 'all'; splitPhone = false; document.body.classList.remove('split-open'); closeModal(); switchActor('hq'); nav('home'); }).catch(() => {});
    fail('LEARN-OPT', 'Item 29 我的学习全面优化', e.message);
  }

  // DEMO-POLISH: Item 30 全站 Demo 一致性、真机阻断项与业务闭环查缺补漏
  try {
    const dpErrBase = errors.length;
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => { closeModal(); switchActor('sales'); nav('home'); });

    // 1. AI 搜问虚构词「量子隐形涂层」不得误返回 KB-104，且提供上报盲区按钮
    const qRes = await page.evaluate(() => {
      ask('量子隐形涂层');
      const last = conversation.at(-1);
      const html = document.querySelector('main')?.innerHTML || '';
      return { id: last?.id, reason: last?.reason || '', hasGapBtn: /上报搜问盲区|提报搜问盲区/.test(html), hasKb104: /KB-104|下订、锁单与购车权益/.test(html) };
    });
    assert(!qRes.id && !qRes.hasKb104, '量子隐形涂层不应命中 KB-104，实际: ' + JSON.stringify(qRes));
    assert(qRes.hasGapBtn, '量子隐形涂层应展示提报搜问盲区按钮');

    // 1b. 「火星飞车价格」需提供「提报搜问盲区」按钮
    const mRes = await page.evaluate(() => {
      ask('火星飞车价格');
      const html = document.querySelector('main')?.innerHTML || '';
      return { hasGapBtn: /提报搜问盲区|上报搜问盲区/.test(html) };
    });
    assert(mRes.hasGapBtn, '火星飞车价格应展示提报搜问盲区按钮');

    // 2. 车型对比点「可对客视角」原地切换且不弹 #preview FAQ 弹窗
    await page.evaluate(() => nav('compare'));
    await page.click('button[data-a="cmpViewMode"][data-v="public"]');
    const cmpOut = await page.evaluate(() => ({
      mode: view.cmpViewMode,
      banner: !!document.querySelector('.cmp-public-banner'),
      previewLen: (document.querySelector('#preview')?.innerHTML || '').trim().length
    }));
    assert(cmpOut.mode === 'public' && cmpOut.banner && cmpOut.previewLen === 0, '可对客视角应原地切换且不弹 #preview: ' + JSON.stringify(cmpOut));

    // 3. 「我的学习」SG-01/SG-02 文案与实际签收弹窗题目数一致
    await page.evaluate(() => { nav('learn'); });
    const learnQuizCheck = await page.evaluate(() => {
      const pend = myPendingSignoffs();
      const bodyTxt = document.querySelector('main')?.innerText || '';
      const mismatches = pend.filter(s => {
        const kp = signoffQuizKp(s);
        const cnt = diagnosticItems(kp, { miniCount: 3, kbId: s?.kbId || 0 }).length;
        return cnt === 0 && /完成\s*\d+\s*题随堂小测/.test(bodyTxt);
      });
      return { pendCount: pend.length, mismatches: mismatches.length };
    });
    assert(learnQuizCheck.mismatches === 0, '我的学习必签文案承诺小测但实际无题: ' + JSON.stringify(learnQuizCheck));

    // 4. HQ 权限/配置/恢复/KP 全量/PushScope/CSV 安全守卫
    await page.evaluate(() => switchActor('hq'));
    const hqChecks = await page.evaluate(() => {
      // 讲师表单全量 32 个 KP
      nav('projects', { prjSub: 'resources' });
      const lecHtml = lecturerInlineFormHtml('hq', null);
      const kpInputs = (lecHtml.match(/name="kps"/g) || []).length;
      // openPushScopeModal 初始真实命中人数
      const c = db.classes.find(x => canPublishAsset(x));
      const oldPs = c?.pushScope;
      let initMatchOk = false;
      if (c) {
        c.pushScope = { mode: 'custom', regions: ['华东'], provinces: [], channel: '全部', storeType: '全部', stores: [], people: [], paste: '' };
        openPushScopeModal('c', c.id);
        const barTxt = document.querySelector('#psReachBar')?.textContent || '';
        const expected = pushScopeReachCount(c.pushScope).count;
        initMatchOk = !!barTxt && barTxt.includes(String(expected));
        closeModal();
        c.pushScope = oldPs;
      }
      // csvCell 公式注入防护
      const csvSafe = csvCell('=SUM(A1:A2)');
      // signProgress 0 目标返回 null
      const zeroPg = signProgress({ id: 'SG-ZERO', kbId: 101, v: '1.0', positions: [], personIds: [] });
      // kp 与 trainHome 待补口径一致
      const gapTrain = db.kps.filter(k => k.status !== 'planned' && kpAssets(k.id).missing.length > 0).length;
      nav('kp');
      const kpTxt = document.querySelector('main')?.innerText || '';
      const gapKpMatch = kpTxt.includes(`仅看待补 (${gapTrain})`);
      // restoreV7Backup 返回 boolean
      const hasFn = typeof restoreV7Backup === 'function';
      const retFalse = restoreV7Backup() === false;
      // storeCoach 无裸「全部」下拉
      nav('storeCoach');
      const bareAll = [...document.querySelectorAll('main select')].filter(sel => {
        const opt = sel.options[sel.selectedIndex];
        return opt && opt.text.trim() === '全部';
      }).length;
      // 发起定向必签弹窗底部按钮可见
      nav('signoff');
      openSignCreateModal();
      const sb = document.querySelector('.sg-create-aside-acts button[type="submit"]');
      const sbRect = sb ? sb.getBoundingClientRect() : null;
      const footerVisible = !!sbRect && sbRect.bottom <= window.innerHeight + 2 && sbRect.top >= 0;
      closeModal();
      return { kpInputs, totalKps: db.kps.length, initMatchOk, csvSafe, zeroRate: zeroPg.rate, gapKpMatch, hasFn, retFalse, bareAll, footerVisible };
    });
    assert(hqChecks.kpInputs === hqChecks.totalKps, `讲师表单应全量渲染 ${hqChecks.totalKps} 个 KP，实际 ${hqChecks.kpInputs}`);
    assert(hqChecks.initMatchOk, 'openPushScopeModal 初始命中人数应与规则真实命中一致');
    assert(hqChecks.csvSafe.startsWith("'=") || hqChecks.csvSafe.startsWith("\"'="), 'csvCell 应防公式注入: ' + hqChecks.csvSafe);
    assert(hqChecks.zeroRate === null, '0 目标必签 rate 应为 null，实际: ' + hqChecks.zeroRate);
    assert(hqChecks.gapKpMatch, 'kp 仅看待补口径应与 trainHome 一致');
    assert(hqChecks.hasFn && hqChecks.retFalse, '无备份时 restoreV7Backup 应返回 false');
    assert(hqChecks.bareAll === 0, '门店辅导筛选栏不应存在裸「全部」下拉: ' + hqChecks.bareAll);
    assert(hqChecks.footerVisible, '发起定向必签弹窗底部提交按钮应在 1440×900 视口内完整可见');

    // 5. 三视口零溢出校验（home / lib / compare）
    for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 720 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(vp);
      for (const pg of ['home', 'lib', 'compare']) {
        await page.evaluate(p => { nav(p); }, pg);
        const ov = await page.evaluate(() => ({
          docW: document.documentElement.scrollWidth,
          winW: window.innerWidth,
          collapsed: [...document.querySelectorAll('input[type="checkbox"],input[type="radio"]')].filter(el => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && (r.width > 24 || r.height > 24 || r.width < 8 || r.height < 8);
          }).length
        }));
        assert(ov.docW <= ov.winW + 1, `${pg} @ ${vp.width}px 横向溢出: ${ov.docW} > ${ov.winW}`);
        assert(ov.collapsed === 0, `${pg} @ ${vp.width}px checkbox/radio 异常尺寸: ${ov.collapsed}`);
      }
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => { closeModal(); switchActor('hq'); nav('home'); });
    assert(errors.length === dpErrBase, `DEMO-POLISH 期间出现报错: ${errors.slice(dpErrBase).join(' | ')}`);
    pass('DEMO-POLISH', 'Item 30 全站一致性/AI盲区/可对客原地切换/签收弹窗/权限守卫/CSV防注入/三视口零溢出');
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => { closeModal(); switchActor('hq'); nav('home'); }).catch(() => {});
    fail('DEMO-POLISH', 'Item 30 全站一致性与真机阻断项修复', e.message);
  }

  // AI-TRAIN: Item 31 培训 AI 提效四大核心能力全链路回归
  try {
    const aiErrBase = errors.length;
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => { closeModal(); switchActor('hq'); nav('kp', { kpId: 'KP-P01', kpTab: 'q' }); });

    // 1. 智能出题工作台 (kpAiGen) 独立子页 + 4题型 + 原文高亮溯源 + 无假送分项 + 编辑/换一题/丢弃 + requireConfirm 门禁
    const wbRes = await page.evaluate(() => {
      handle('openKpAiGen', 'KP-P01');
      const modalCount = document.querySelectorAll('.modal').length;
      const onPage = view.p === 'kpAiGen';
      const navActive = document.querySelector('.navgroup button.active')?.textContent || '';
      const hasDemoBanner = (document.querySelector('main')?.innerText || '').includes('演示版智能生成');
      const st = ensureKpAiGenState();
      st.types = ['single', 'bool', 'multi', 'scenario'];
      st.count = 4;
      handle('kpAiGenRun', '');
      const draftCount = st.drafts.length;
      const qTypes = [...new Set(st.drafts.map(d => d.qType))];
      const hasExcerpt = st.drafts.every(d => d.excerpt && d.excerpt.length >= 6);
      const hasFakeDistractor = st.drafts.some(d => (d.opts || []).some(o => o.includes('凭个人经验直接口头承诺即可')));
      // 行内编辑第1题
      const d0 = st.drafts[0];
      d0.q = '【已核改】' + d0.q;
      const d1Before = st.drafts[1]._uid;
      const d1QBefore = st.drafts[1].q;
      // 单题「换一题」（不改其他题）
      handle('kpAiGenRegenOne', st.drafts[2]._uid);
      const d1AfterSame = st.drafts[1]._uid === d1Before && st.drafts[1].q === d1QBefore;
      // 丢弃第4题
      const dropUid = st.drafts[3]._uid;
      handle('kpAiGenDropOne', dropUid);
      const afterDropLen = st.drafts.length;
      // 提交草稿到待确认队列（严格遵循 requireConfirm）
      const qBefore = db.diagQuestions.length;
      handle('kpAiGenCommitPending', '');
      const added = db.diagQuestions.slice(qBefore);
      const allPending = added.length === 3 && added.every(q => q.reviewStatus === 'pending' && q.genSource === 'auto');
      return { modalCount, onPage, navActive, hasDemoBanner, draftCount, qTypes, hasExcerpt, hasFakeDistractor, d1AfterSame, afterDropLen, allPending, addedLen: added.length };
    });
    assert(wbRes.onPage && wbRes.modalCount === 0, 'kpAiGen 应为无弹窗独立子页');
    assert(wbRes.navActive.includes('知识点与备料'), 'kpAiGen 侧栏应保持高亮知识点与备料: ' + wbRes.navActive);
    assert(wbRes.hasDemoBanner, 'kpAiGen 应展示诚实演示边界提示条');
    assert(wbRes.draftCount === 4 && ['single', 'bool', 'multi', 'scenario'].every(t => wbRes.qTypes.includes(t)), '应生成全部 4 种题型: ' + JSON.stringify(wbRes.qTypes));
    assert(wbRes.hasExcerpt && !wbRes.hasFakeDistractor, '草稿须含原文高亮溯源且不得包含假送分干扰项');
    assert(wbRes.d1AfterSame && wbRes.afterDropLen === 3, '局部换一题不得改动其他题且支持丢弃单题');
    assert(wbRes.allPending, '提交草稿应严格进入待确认队列: ' + JSON.stringify(wbRes));

    // 2. 多题型判分兼容（multi / bool / scenario / 旧 single）+ R17 错答不核销
    const gradeRes = await page.evaluate(() => {
      const mQ = { id: 'DQ-AI-MULTI', kp: 'KP-P01', kps: ['KP-P01'], kb: 101, v: doc(101).v, q: '【多选专测】以下哪些正确？', opts: ['正确A', '错误B', '正确C', '错误D'], ans: [0, 2], qType: 'multi', why: 'multi test', reviewStatus: 'confirmed' };
      const bQ = { id: 'DQ-AI-BOOL', kp: 'KP-P01', kps: ['KP-P01'], kb: 101, v: doc(101).v, q: '【判断专测】辅助驾驶可说自动驾驶？', opts: ['正确', '错误'], ans: 1, qType: 'bool', why: 'bool test', reviewStatus: 'confirmed' };
      const oldSingle = { id: 'DQ-AI-OLD', kp: 'KP-P01', kps: ['KP-P01'], kb: 101, v: doc(101).v, q: '【旧题专测】选哪项？', opts: ['正确项', '错1', '错2'], ans: 0, why: 'old single' };
      db.diagQuestions.push(mQ, bQ, oldSingle);
      const okMultiPartial = isQAnswerCorrect(mQ, [0]);
      const okMultiExact = isQAnswerCorrect(mQ, [2, 0]);
      const okBool = isQAnswerCorrect(bQ, 1) && !isQAnswerCorrect(bQ, 0);
      const okOld = qTypeOf(oldSingle) === 'single' && isQAnswerCorrect(oldSingle, 0) && !isQAnswerCorrect(oldSingle, 1);
      // 错题本 R17 兼容：多选错答不核销，全对核销
      db.person = 0;
      db.mistakes[0] = (db.mistakes[0] || []).filter(m => m.qid !== mQ.id);
      db.mistakes[0].unshift({ qid: mQ.id, kp: 'KP-P01', kb: 101, v: doc(101).v, wrong: [0], at: today(), fixed: false });
      openMistakesModal(mQ.id + '|KP-P01');
      handle('pickMistakeOpt', mQ.id + '|KP-P01|0');
      handle('submitMistakeRetry', mQ.id + '|KP-P01');
      const stillUnfixed = !db.mistakes[0].find(m => m.qid === mQ.id).fixed;
      handle('pickMistakeOpt', mQ.id + '|KP-P01|2');
      handle('submitMistakeRetry', mQ.id + '|KP-P01');
      const nowFixed = !!db.mistakes[0].find(m => m.qid === mQ.id).fixed;
      closeModal();
      // 诊断测渲染 checkbox
      openDiagModal('KP-P01');
      const chkCnt = document.querySelectorAll('.modal input[type="checkbox"][name="dq_' + mQ.id + '"]').length;
      closeModal();
      return { okMultiPartial, okMultiExact, okBool, okOld, stillUnfixed, nowFixed, chkCnt };
    });
    assert(!gradeRes.okMultiPartial && gradeRes.okMultiExact && gradeRes.okBool && gradeRes.okOld, '多题型判分逻辑异常: ' + JSON.stringify(gradeRes));
    assert(gradeRes.stillUnfixed && gradeRes.nowFixed && gradeRes.chkCnt === 4, '错题本 R17 / 诊断测 checkbox 渲染异常: ' + JSON.stringify(gradeRes));

    // 3. 自由文本 / 表格粘贴 / 竖线 三格式智能解析 + 异常行红标 + 去重
    const parseRes = await page.evaluate(() => {
      const pipe = parseFlexibleQuestionsText('竖线题干 | 选项A | 选项B | 选项C | A | 解析文字', [doc(101)], 'KP-P01');
      const free = parseFlexibleQuestionsText(AI_PARSE_SAMPLE_FREE, [doc(101)], 'KP-P01');
      const tab = parseFlexibleQuestionsText(AI_PARSE_SAMPLE_TABLE, [doc(101)], 'KP-P01');
      const errRow = free.find(x => x.hasError);
      const multiRow = free.find(x => x.qType === 'multi');
      const boolRow = free.find(x => x.qType === 'bool');
      const dupPipe = parseFlexibleQuestionsText('【旧题专测】选哪项？ | 正确项 | 错1 | 错2 | A | 重复检测', [doc(101)], 'KP-P01');
      return {
        pipeOk: pipe.length === 1 && !pipe[0].hasError && pipe[0].ans === 0,
        freeLen: free.length,
        hasMulti: !!multiRow && Array.isArray(multiRow.ans) && multiRow.ans.length === 3,
        hasBool: !!boolRow && boolRow.ans === 1,
        errBlocked: !!errRow && errRow.checked === false,
        tabOk: tab.length === 2 && !tab[0].hasError,
        dupBlocked: dupPipe.length === 1 && dupPipe[0].isDup && dupPipe[0].checked === false
      };
    });
    assert(parseRes.pipeOk && parseRes.freeLen === 4 && parseRes.hasMulti && parseRes.hasBool && parseRes.errBlocked && parseRes.tabOk && parseRes.dupBlocked, '智能解析校验失败: ' + JSON.stringify(parseRes));

    // 4. 知识换版 AI 差量查题 + 一键采纳修订更新 q.v
    const diffRes = await page.evaluate(() => {
      const d = doc(101);
      d.trainReviewPending = true;
      const oldQ = { id: 'DQ-AI-DIFF', kp: 'KP-P01', kps: ['KP-P01'], kb: 101, v: '0.9', q: '旧版续航口径测试题？', opts: ['按 800km 说', '按官方最新口径'], ans: 1, why: '旧版解析', reviewStatus: 'confirmed' };
      db.diagQuestions.push(oldQ);
      const res = analyzeVersionDiffQuestions(d);
      const hit = res.affected.find(x => x.qid === oldQ.id);
      handle('kpDiffAdopt', oldQ.id);
      const after = db.diagQuestions.find(x => x.id === oldQ.id);
      return { affectedCnt: res.affected.length, sugCnt: res.suggestions.length, hadHit: !!hit, syncedV: after?.v === d.v, hasReviewed: !!after?.reviewedBy };
    });
    assert(diffRes.hadHit && diffRes.affectedCnt >= 1 && diffRes.syncedV && diffRes.hasReviewed, '换版差量查题与采纳修订失败: ' + JSON.stringify(diffRes));

    // 5. 情景演练一键生成脚本 + 默认待上架
    const drillRes = await page.evaluate(() => {
      const dft = generateDrillDraftFromDocs([doc(101)], 'KP-P01');
      const ok = dft && dft.t1q && dft.t2q && dft.t1p && dft.t1s && Array.isArray(dft.forbidden) && dft.forbidden.length >= 1;
      saveDrill({ kp: 'KP-P01', kb: 101, title: dft.title, label: dft.label, role: dft.role, t1q: dft.t1q, t1p: dft.t1p, t1s: dft.t1s, t2q: dft.t2q, t2p: dft.t2p, t2s: dft.t2s, forbidden: dft.forbidden.join('、') });
      const created = db.drills[0];
      return { ok, isDraft: created && created.published === false && created.turns.length === 2 };
    });
    assert(drillRes.ok && drillRes.isDraft, '演练脚本一键生成或默认待上架校验失败: ' + JSON.stringify(drillRes));

    // 6. 权限隔离与三视口几何校验
    const secRes = await page.evaluate(() => {
      const out = {};
      for (const r of ['sales', 'manager', 'regional']) {
        switchActor(r);
        out[r] = !maySeePage('kpAiGen') && !guardAction('openKpAiGen', '', null, 'KP-P01') && !guardAction('kpAiGenCommitPending', '', null, '');
      }
      switchActor('hq');
      return out;
    });
    assert(secRes.sales && secRes.manager && secRes.regional, '非运营角色应被拦截 kpAiGen 与相关动作: ' + JSON.stringify(secRes));

    for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(vp);
      await page.evaluate(() => {
        handle('openKpAiGen', 'KP-P01');
        const st = ensureKpAiGenState();
        st.types = ['single', 'bool', 'multi', 'scenario'];
        handle('kpAiGenRun', '');
      });
      const geo = await page.evaluate(() => ({
        docW: document.documentElement.scrollWidth,
        winW: window.innerWidth,
        badChk: [...document.querySelectorAll('input[type="checkbox"],input[type="radio"]')].filter(el => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && (r.width > 24 || r.height > 24 || r.width < 8 || r.height < 8);
        }).length
      }));
      assert(geo.docW <= geo.winW + 1, `kpAiGen @ ${vp.width}px 横向溢出: ${geo.docW} > ${geo.winW}`);
      assert(geo.badChk === 0, `kpAiGen @ ${vp.width}px checkbox/radio 异常尺寸: ${geo.badChk}`);
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => { closeModal(); switchActor('hq'); nav('home'); });
    assert(errors.length === aiErrBase, `AI-TRAIN 期间出现报错: ${errors.slice(aiErrBase).join(' | ')}`);
    pass('AI-TRAIN', 'Item 31 智能出题工作台/多题型判分/自由文本解析/换版差量查题/演练脚本生成/权限与三视口零溢出');
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => { closeModal(); switchActor('hq'); nav('home'); }).catch(() => {});
    fail('AI-TRAIN', 'Item 31 培训 AI 提效四大核心能力回归', e.message);
  }

  // CORPUS-QUAD: Item 32 三层信号归因（AI 语料测评接入槽位 + 四象限短板诊断 + 精准派单闭环）
  try {
    const cqErrBase = errors.length;
    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. 种子覆盖 4 个象限，且方舟(9) 无任何语料记录保持未测评（零假分）
    const seedCheck = await page.evaluate(() => {
      const snap = structuredClone(db.corpusSignals);
      const qSet = new Set(snap.map(s => kpSignalDiagnosis(s.personIdx, s.kp).quad));
      const allFour = ['gap_practice', 'gap_basic', 'non_ability', 'benchmark'].every(q => qSet.has(q));
      const hasFangzhou = snap.some(s => +s.personIdx === 9);
      const oldRdy = db.readiness[9], oldFld = db.fieldScores[9];
      delete db.readiness[9]; delete db.fieldScores[9];
      const fzRadar = personRadarItems(9);
      const fzUntested = fzRadar.every(x => x.val === null && x.innerVal === null && x.untested === true);
      if (oldRdy !== undefined) db.readiness[9] = oldRdy;
      if (oldFld !== undefined) db.fieldScores[9] = oldFld;
      // _corpusSignalsSeeded 清空不复活
      const saved = structuredClone(db.corpusSignals);
      db.corpusSignals = [];
      syncDictDefaults(db);
      const noResurrect = Array.isArray(db.corpusSignals) && db.corpusSignals.length === 0;
      db.corpusSignals = saved;
      return { count: snap.length, quads: [...qSet], allFour, hasFangzhou, fzUntested, noResurrect };
    });
    assert(seedCheck.allFour && !seedCheck.hasFangzhou && seedCheck.fzUntested && seedCheck.noResurrect, `CORPUS-QUAD 种子覆盖/未测评/防复活失败: ${JSON.stringify(seedCheck)}`);

    // 2. 一线「我的学习 → 能力档案」：看依据脱敏原话 + 标记误判切为「申诉复核中」
    const frontlineCheck = await page.evaluate(() => {
      const origSignals = structuredClone(db.corpusSignals);
      const origRdy0 = structuredClone(db.readiness[0]);
      // 隔离前置测试对陈晓 KP-P01 / KP-P02 认知分的改动
      db.readiness[0] = { scores: { 'KP-P01': 65, 'KP-S01': 75, 'KP-T01': 90, 'KP-P02': 85 }, takenAt: '2026-12-12' };
      switchActor('sales'); db.person = 0; view.learnTab = 'profile';
      view.corpusEvKey = ''; view.corpusDisputeKey = '';
      nav('learn');
      const txt0 = document.querySelector('main')?.innerText || '';
      const hasLegend = txt0.includes('外部语料分析（示例）');
      const hasQuadTags = txt0.includes('知行断层') && txt0.includes('基础薄弱');
      handle('toggleCorpusEv', '0|KP-P02');
      const evTxt = document.querySelector('.corpus-ev-box')?.innerText || '';
      const hasExcerpt = evTxt.includes('脱敏原话摘录') && evTxt.includes('YU7');
      handle('toggleCorpusDispute', '0|KP-P02');
      submitCorpusDispute({ personIdx: 0, kp: 'KP-P02', note: '实际已说明前备箱与雨雪四驱区别' });
      const diagAfter = kpSignalDiagnosis(0, 'KP-P02');
      const hasModal = !!document.querySelector('.modal');
      db.corpusSignals = origSignals;
      if (origRdy0 !== undefined) db.readiness[0] = origRdy0;
      view.corpusEvKey = ''; view.corpusDisputeKey = '';
      return { hasLegend, hasQuadTags, hasExcerpt, quadAfter: diagAfter.quad, behAfter: diagAfter.beh, hasModal };
    });
    assert(frontlineCheck.hasLegend && frontlineCheck.hasQuadTags && frontlineCheck.hasExcerpt && frontlineCheck.quadAfter === 'reviewing' && frontlineCheck.behAfter === null && !frontlineCheck.hasModal, `CORPUS-QUAD 一线档案交互失败: ${JSON.stringify(frontlineCheck)}`);

    // 3. 管理者「学情与效果 → 按人员」：4 主 Tab 不变 + 四象限筛选 + 派陪练 + 非能力因素转总部排查(不加补训) + 采纳误判闭环
    const mgrCheck = await page.evaluate(() => {
      const origSignals = structuredClone(db.corpusSignals);
      const origRems = structuredClone(db.remedials);
      const origTickets = structuredClone(db.tickets);
      const origNotices = structuredClone(db.notices);

      switchActor('hq');
      view.statProvince = ''; view.statStore = ''; view.statChannel = '全部'; view.statStoreType = '全部';
      view.statPos = '全部岗位'; view.statPplQ = ''; view.statPplCare = false; view.statQuick = '';
      if (typeof setRegionScope === 'function') setRegionScope('全国');
      const origRdy0 = structuredClone(db.readiness[0]);
      const origRdy3 = structuredClone(db.readiness[3]);
      db.readiness[0] = { scores: { 'KP-P01': 65, 'KP-S01': 75, 'KP-T01': 90, 'KP-P02': 85 }, takenAt: '2026-12-12' };
      db.readiness[3] = { scores: { 'KP-P01': 80, 'KP-P02': 78, 'KP-S01': 86 }, takenAt: '2026-12-18' };
      nav('stats', { statSub: 'people', statCorpusQuad: 'all', statCorpusDetailIdx: '' });
      const mainTabs = document.querySelectorAll('.stat-tab-bar [data-a="statSub"]').length;

      // 筛选知行断层
      handle('statCorpusQuad', 'gap_practice');
      const gpRows = [...document.querySelectorAll('.stat-person-row')].map(tr => tr.innerText);
      const gpOk = gpRows.length >= 1 && gpRows.every(t => t.includes('陈晓') || t.includes('陆远'));

      // 一键派陪练（陈晓 KP-P02）
      const remBeforeDrill = db.remedials.length;
      handle('corpusDispatchDrill', '0|KP-P02');
      const remAfterDrill = db.remedials.length;
      const drillRec = db.remedials[0];
      const drillOk = remAfterDrill === remBeforeDrill + 1 && drillRec.src === '情景陪练' && drillRec.person === 0 && drillRec.kp === 'KP-P02';

      // 非能力因素（顾宁 KP-S01）一键转总部排查：新增 ticket 且不新增 remedial！
      const remBeforeEsc = db.remedials.length;
      const tktBeforeEsc = db.tickets.length;
      handle('corpusEscalateHq', '3|KP-S01');
      const escOk = db.tickets.length === tktBeforeEsc + 1 && db.remedials.length === remBeforeEsc && db.tickets[0].msg.includes('非能力因素排查') && db.tickets[0].kp === 'KP-S01';

      // 误判申诉 -> 采纳误判闭环
      submitCorpusDispute({ personIdx: 0, kp: 'KP-P02', note: '录音尾段截断' });
      const sig0 = db.corpusSignals.find(s => +s.personIdx === 0 && s.kp === 'KP-P02');
      handle('resolveCorpusDispute', `${sig0.id}|accepted`);
      const diagResolved = kpSignalDiagnosis(0, 'KP-P02');
      const acceptOk = sig0.disputeStatus === 'accepted' && diagResolved.behSource !== 'corpus' && diagResolved.quad === 'pending_corpus';

      db.corpusSignals = origSignals;
      db.remedials = origRems;
      db.tickets = origTickets;
      db.notices = origNotices;
      if (origRdy0 !== undefined) db.readiness[0] = origRdy0;
      if (origRdy3 !== undefined) db.readiness[3] = origRdy3;
      view.statCorpusQuad = 'all'; view.statCorpusDetailIdx = '';
      return { mainTabs, gpOk, gpCount: gpRows.length, drillOk, escOk, acceptOk };
    });
    assert(mgrCheck.mainTabs === 4 && mgrCheck.gpOk && mgrCheck.drillOk && mgrCheck.escOk && mgrCheck.acceptOk, `CORPUS-QUAD 管理者筛选/派单/排查/复核失败: ${JSON.stringify(mgrCheck)}`);

    // 4. HQ 导入语料结果模拟 + XSS 转义 + 权限硬隔离（sales/manager/regional 禁写入，跨范围禁复核，tech/support 零个人明细）
    const secCheck = await page.evaluate(() => {
      const origSignals = structuredClone(db.corpusSignals);

      // 非 HQ 禁止导入语料结果
      const blockIngest = {};
      for (const r of ['sales', 'manager', 'regional']) {
        switchActor(r);
        blockIngest[r] = !guardAction('toggleCorpusIngest', '', null, '') && !guardAction('saveCorpusSignalIngest', '', null, '');
      }
      // 跨范围复核被拦截（manager 上海静安不得复核北京顾宁 CS-03；regional 华东不得复核北京顾宁 CS-03）
      switchActor('manager');
      const mgrCrossBlocked = !guardAction('resolveCorpusDispute', '', null, 'CS-03|accepted');
      const mgrOwnAllowed = guardAction('resolveCorpusDispute', '', null, 'CS-01|accepted');
      switchActor('regional');
      const regCrossBlocked = !guardAction('resolveCorpusDispute', '', null, 'CS-03|accepted');

      // tech/support 不可见个人明细
      let techNoPeople = true;
      for (const r of ['tech', 'support']) {
        switchActor(r);
        view.statSub = 'people';
        nav('stats');
        const txt = document.querySelector('main')?.innerText || '';
        if (txt.includes('陈晓') || txt.includes('四象限诊断') || txt.includes('导入语料结果')) techNoPeople = false;
      }

      // HQ 写入新语料含 XSS 负载，验证实时刷新且安全转义
      switchActor('hq');
      saveCorpusSignalIngest({
        personIdx: 3, kp: 'KP-P02', sampleCount: 10, mustHitRate: 45, redlineHits: 2, outcomeHint: 'down',
        excerpt: '<img src=x onerror=window.__xssCorpus=1>测试转义'
      });
      nav('stats', { statSub: 'people', statCorpusDetailIdx: '3' });
      const xssClean = !window.__xssCorpus && !document.querySelector('.corpus-row-panel img') && (document.querySelector('.corpus-row-panel')?.innerText || '').includes('<img src=x onerror=window.__xssCorpus=1>');
      const refreshedQuad = kpSignalDiagnosis(3, 'KP-P02').quad === 'gap_practice';

      db.corpusSignals = origSignals;
      view.statCorpusDetailIdx = ''; view.corpusIngestOpen = false;
      return { blockIngest, mgrCrossBlocked, mgrOwnAllowed, regCrossBlocked, techNoPeople, xssClean, refreshedQuad };
    });
    assert(secCheck.blockIngest.sales && secCheck.blockIngest.manager && secCheck.blockIngest.regional && secCheck.mgrCrossBlocked && secCheck.mgrOwnAllowed && secCheck.regCrossBlocked && secCheck.techNoPeople && secCheck.xssClean && secCheck.refreshedQuad, `CORPUS-QUAD 权限/XSS/实时刷新失败: ${JSON.stringify(secCheck)}`);

    // 5. 三视口几何零溢出、零 .modal、checkbox/radio 零塌缩
    for (const vp of [{ width: 1440, height: 900, label: '1440' }, { width: 1280, height: 800, label: '1280' }, { width: 390, height: 844, label: '390' }]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.evaluate(() => {
        switchActor('sales'); db.person = 0; view.learnTab = 'profile'; view.corpusEvKey = '0|KP-P02';
        nav('learn');
      });
      const gLearn = await page.evaluate(() => ({
        ov: document.documentElement.scrollWidth - window.innerWidth,
        modal: !!document.querySelector('.modal'),
        badChk: [...document.querySelectorAll('input[type="checkbox"],input[type="radio"]')].filter(el => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && (r.width > 24 || r.height > 24 || r.width < 8 || r.height < 8);
        }).length
      }));
      assert(gLearn.ov <= 1 && !gLearn.modal && gLearn.badChk === 0, `CORPUS-QUAD learn @ ${vp.label} 溢出/modal/控件异常: ${JSON.stringify(gLearn)}`);

      await page.evaluate(() => {
        switchActor('hq');
        nav('stats', { statSub: 'people', corpusIngestOpen: true, statCorpusDetailIdx: '0' });
      });
      const gStats = await page.evaluate(() => ({
        ov: document.documentElement.scrollWidth - window.innerWidth,
        modal: !!document.querySelector('.modal'),
        badChk: [...document.querySelectorAll('input[type="checkbox"],input[type="radio"]')].filter(el => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && (r.width > 24 || r.height > 24 || r.width < 8 || r.height < 8);
        }).length
      }));
      assert(gStats.ov <= 1 && !gStats.modal && gStats.badChk === 0, `CORPUS-QUAD stats @ ${vp.label} 溢出/modal/控件异常: ${JSON.stringify(gStats)}`);
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => { view.corpusEvKey = ''; view.corpusDisputeKey = ''; view.corpusIngestOpen = false; view.statCorpusDetailIdx = ''; view.statCorpusQuad = 'all'; switchActor('hq'); nav('home'); });
    assert(errors.length === cqErrBase, `CORPUS-QUAD 期间出现报错: ${errors.slice(cqErrBase).join(' | ')}`);
    pass('CORPUS-QUAD', 'Item 32 三层信号归因/四象限诊断/误判申诉复核/精准派单与排查/HQ导入语料结果模拟/权限与XSS/三视口零溢出');
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => { view.corpusEvKey = ''; view.corpusDisputeKey = ''; view.corpusIngestOpen = false; view.statCorpusDetailIdx = ''; view.statCorpusQuad = 'all'; switchActor('hq'); nav('home'); }).catch(() => {});
    fail('CORPUS-QUAD', 'Item 32 三层信号归因闭环回归', e.message);
  }

  // V8-FUSION: Item 34 V8 双轨能力评估融合 + 无门店岗位兼容 + 折行修复
  try {
    const v8ErrBase = errors.length;
    await page.evaluate(() => {
      closeModal();
      switchActor('hq');
      view.regScope = '全国';
      view.statProvince = ''; view.statStore = ''; view.statPos = '全部岗位'; view.statPplQ = '';
      view.statCorpusQuad = 'all'; view.statCorpusDetailIdx = ''; view.corpusIngestOpen = false;
      view.statPplRank = 'mastery'; view.statSort = null; view.personRadarBase = 'national';
      nav('stats', { statSub: 'people' });
    });

    // 1. 独立合规灯号四态（绿/黄/红/样本不足）与申诉防误伤 + 无门店客服仅靠 slObjN >= 5 正常出灯
    const lightCheck = await page.evaluate(() => {
      const red = complianceLightOf({ tdObjN: 4, tdFailN: 1, slObjN: 6, slSevN: 0 });
      const redSl = complianceLightOf({ tdObjN: 0, tdFailN: 0, slObjN: 5, slSevN: 1 });
      const yellow = complianceLightOf({ tdObjN: 8, tdFailN: 1, slObjN: 0, slSevN: 0 });
      const green = complianceLightOf({ tdObjN: 5, tdFailN: 0, slObjN: 8, slSevN: 0 });
      const insuff = complianceLightOf({ tdObjN: 2, tdFailN: 1, slObjN: 4, slSevN: 1 });
      const singleKpInsuff = complianceLightOf({ riskDenom: 2, redlineHits: 2 });
      const singleKpRed = complianceLightOf({ riskDenom: 4, redlineHits: 1 });
      const pendingProtect = complianceLightOf({ tdObjN: 4, tdFailN: 2, disputeStatus: 'pending' });
      const csNoStoreGreen = complianceLightOf({ tdObjN: 0, tdFailN: 0, slObjN: 6, slSevN: 0 });
      const csNoStoreRed = complianceLightOf({ slObjN: 5, slSevN: 1 });
      const seedRed = personComplianceOf(0);
      const seedGreen = personComplianceOf(1);
      const seedInsuff = personComplianceOf(2);
      const seedYellow = personComplianceOf(7);
      const seedNoStore = personComplianceOf(5);
      const fz = personComplianceOf(9);
      return {
        red: red.level, redSl: redSl.level, yellow: yellow.level, green: green.level,
        insuff: insuff.level, singleKpInsuff: singleKpInsuff.level, singleKpRed: singleKpRed.level,
        pendingProtect: pendingProtect.level, csNoStoreGreen: csNoStoreGreen.level, csNoStoreRed: csNoStoreRed.level,
        seedRed: seedRed.level, seedGreen: seedGreen.level, seedInsuff: seedInsuff.level,
        seedYellow: seedYellow.level, seedNoStore: seedNoStore.level, fz: fz.level
      };
    });
    assert(
      lightCheck.red === 'red' && lightCheck.redSl === 'red' &&
      lightCheck.yellow === 'yellow' && lightCheck.green === 'green' &&
      lightCheck.insuff === 'insufficient' && lightCheck.singleKpInsuff === 'insufficient' &&
      lightCheck.singleKpRed === 'red' && lightCheck.pendingProtect === 'reviewing' &&
      lightCheck.csNoStoreGreen === 'green' && lightCheck.csNoStoreRed === 'red' &&
      lightCheck.seedRed === 'red' && lightCheck.seedGreen === 'green' &&
      lightCheck.seedInsuff === 'insufficient' && lightCheck.seedYellow === 'yellow' &&
      lightCheck.seedNoStore === 'green' && lightCheck.fz === 'none',
      `V8-FUSION 合规灯号判定失败: ${JSON.stringify(lightCheck)}`
    );

    // 2. 无门店岗位（客服）诚实展示、基准自动退化、筛选可见
    const noStoreCheck = await page.evaluate(() => {
      const disp = personStoreDisplay(5);
      const base = personBaselineInfo(5, 'store');
      const allOpts = [...document.querySelectorAll('select[data-k="statStore"] option')].map(o => ({ v: o.value, t: o.textContent.trim() }));
      const hasAllOpt = allOpts.some(o => o.v === '__NO_STORE__');
      const rowTextAll = document.querySelector('.stat-people-table')?.innerText || '';
      view.statStore = '__NO_STORE__';
      render(true);
      const filteredNames = [...document.querySelectorAll('.stat-people-table .person-chip')].map(b => b.textContent.trim());
      view.statStore = '';
      render(true);
      return {
        disp,
        baseLabel: base.label,
        baseHasNaN: Object.values(base.map || {}).some(v => !Number.isFinite(v)),
        baseNote: base.note,
        hasAllOpt,
        showsNoStoreLabel: rowTextAll.includes('无门店 · 客服'),
        filteredNames
      };
    });
    assert(
      noStoreCheck.disp === '无门店 · 客服' &&
      noStoreCheck.showsNoStoreLabel &&
      !noStoreCheck.baseHasNaN &&
      (noStoreCheck.baseLabel === '同岗位均值（无固定门店）' || noStoreCheck.baseLabel === '目标标尺') &&
      noStoreCheck.hasAllOpt &&
      noStoreCheck.filteredNames.includes('林清'),
      `V8-FUSION 无门店岗位兼容失败: ${JSON.stringify(noStoreCheck)}`
    );

    // 3. 双时间窗 + 全城标尺 ↔ 本店均值切换 + best/worst 双对照 + clips mm:ss + competitors/concerns + XSS 转义
    const detailCheck = await page.evaluate(() => {
      const origSignals = structuredClone(db.corpusSignals);
      const sig0 = db.corpusSignals.find(s => s.id === 'CS-01');
      if (sig0) {
        sig0.competitors = [['<img src=x onerror=alert(1)>竞品X', 2]];
        sig0.cases = {
          best: { date: '2026-12-24', carModel: 'YU7 Pro', score: 88, summary: '标杆摘要', topGap: '无', nextAction: '沉淀', clips: [{ role: '顾问', start: '125000', end: 138000, text: '<script>window.__xss=1</script>你好' }] },
          worst: { date: '2026-12-22', carModel: 'YU7', score: 52, summary: '待改摘要', topGap: '边界不清', nextAction: '陪练', clips: [{ role: '客户', start: 5000, end: 12000, text: '测试' }] }
        };
      }
      view.personRadarBase = 'national';
      openPersonModal(0);
      const modalNat = document.querySelector('.modal')?.innerText || '';
      const toggleBtn = document.querySelector('[data-a="personRadarBase"][data-v="0|store"]');
      toggleBtn?.click();
      const modalStore = document.querySelector('.modal')?.innerText || '';
      const xssFlag = !!window.__xss;
      const hasRawScript = (document.querySelector('.modal')?.innerHTML || '').includes('<img src=x onerror=');
      const clipOk = modalStore.includes('02:05') && modalStore.includes('02:18') && modalStore.includes('00:05');
      const winOk = modalStore.includes('近 9 天语料窗（示例）') && modalStore.includes('近 90 天业绩窗（示例）');
      const bwOk = modalStore.includes('高分标杆') && modalStore.includes('低分待改');
      const compOk = modalStore.includes('竞品X') && modalStore.includes('后排空间');
      closeModal();
      db.corpusSignals = origSignals;
      view.personRadarBase = 'national';
      return {
        natHasBase: modalNat.includes('全城标尺'),
        storeHasBase: modalStore.includes('本店均值') || modalStore.includes('目标标尺'),
        clipOk, winOk, bwOk, compOk, xssFlag, hasRawScript
      };
    });
    assert(
      detailCheck.natHasBase && detailCheck.storeHasBase &&
      detailCheck.clipOk && detailCheck.winOk && detailCheck.bwOk && detailCheck.compOk &&
      !detailCheck.xssFlag && !detailCheck.hasRawScript,
      `V8-FUSION 双基准/双时间窗/best-worst/XSS 校验失败: ${JSON.stringify(detailCheck)}`
    );

    // 4. V8 同构 JSON 导入 + orgId:null 无门店匹配 + excluded/非一线跳过 + 三层权限拦截
    const importCheck = await page.evaluate(() => {
      const origSignals = structuredClone(db.corpusSignals);
      // 非总部三层拦截
      switchActor('sales');
      const sGuard = !guardAction('fillSampleCorpusJson') && !guardAction('runCorpusJsonImport');
      const sBtn = document.querySelectorAll('[data-a="toggleCorpusIngest"]').length === 0;
      const sFn = importExternalCorpusJson(SAMPLE_EXTERNAL_V8_JSON).ok === false;
      switchActor('manager');
      const mGuard = !guardAction('runCorpusJsonImport');
      switchActor('hq');
      nav('stats', { statSub: 'people' });
      // 总部执行同构样例 JSON 导入
      fillSampleCorpusJson();
      const res = importExternalCorpusJson(view.corpusJsonDraft);
      const resultText = document.querySelector('.corpus-import-result')?.innerText || '';
      const hasNoStoreImported = db.corpusSignals.some(s => +s.personIdx === 5 && s.kp === 'KP-A01');
      db.corpusSignals = origSignals;
      view.corpusIngestOpen = false;
      view.corpusJsonDraft = '';
      view.corpusImportResult = null;
      return { sGuard, sBtn, sFn, mGuard, res, resultText, hasNoStoreImported };
    });
    assert(
      importCheck.sGuard && importCheck.sBtn && importCheck.sFn && importCheck.mGuard &&
      importCheck.res.ok && importCheck.res.imported === 2 && importCheck.res.skipped === 2 && importCheck.res.unmatched === 1 &&
      importCheck.resultText.includes('成功导入/更新 2 条') &&
      importCheck.resultText.includes('跳过非一线/离职 2 人') &&
      importCheck.resultText.includes('未匹配 1 人') &&
      importCheck.hasNoStoreImported,
      `V8-FUSION JSON 导入/权限/无门店匹配失败: ${JSON.stringify(importCheck)}`
    );

    // 5. 双榜排序切换 + 热力底色 + 四行白话卡 + 「暂无实战结果」单行不折行（1440px）
    await page.setViewportSize({ width: 1440, height: 900 });
    const uiCheck = await page.evaluate(() => {
      switchActor('hq');
      view.regScope = '全国'; view.scopeChannel = '全部'; view.scopeStoreType = '全部';
      view.statProvince = ''; view.statStore = ''; view.statChannel = '全部'; view.statStoreType = '全部';
      view.statPos = '全部岗位'; view.statPplQ = ''; view.statCorpusQuad = 'all';
      view.statPplRank = 'mastery'; view.statSort = null;
      nav('stats', { statSub: 'people', statCorpusDetailIdx: '0' });
      const firstMastery = document.querySelector('.stat-people-table .person-chip')?.textContent?.trim() || '';
      const fourLinesOk = (document.querySelector('.corpus-four-lines')?.innerText || '').includes('① 原始分子分母')
        && (document.querySelector('.corpus-four-lines')?.innerText || '').includes('② 较基准对比')
        && (document.querySelector('.corpus-four-lines')?.innerText || '').includes('③ 带教建议')
        && (document.querySelector('.corpus-four-lines')?.innerText || '').includes('④ 口径与样本');
      // 按当前真实数据计算是否存在 |Δ基准| >= 6；如前序测试改写过分数，仍校验热力 class 渲染逻辑与真实一致
      let expectedHeat = 0;
      const allP = statsPeopleRows({ actor: 'hq', range: 'all' });
      const sMap = new Map();
      allP.forEach(r => { if (r.assessAvg != null && !r.isNoStore && r.store) { const c = sMap.get(r.store) || { s: 0, n: 0 }; c.s += r.assessAvg; c.n++; sMap.set(r.store, c); } });
      allP.forEach(r => { const ref = sMap.get(r.store); if (!r.isNoStore && ref && ref.n >= 2 && r.assessAvg != null && Math.abs(r.assessAvg - Math.round(ref.s / ref.n)) >= 6) expectedHeat++; });
      const heatCnt = document.querySelectorAll('.stat-people-table .cell-heat-weak, .stat-people-table .cell-heat-strong').length;
      const heatExact = heatCnt === expectedHeat;
      const pendingBadges = [...document.querySelectorAll('.stat-people-table .tag, .stat-people-table .compliance-badge')]
        .filter(el => el.textContent.trim().includes('暂无实战结果'));
      const badgeWrapIssues = pendingBadges.map(el => ({
        text: el.textContent.trim(),
        h: el.getBoundingClientRect().height,
        ws: getComputedStyle(el).whiteSpace
      })).filter(b => b.h > 30 || b.ws !== 'nowrap');
      document.querySelector('[data-a="statPplRank"][data-v="practice"]')?.click();
      const firstPractice = document.querySelector('.stat-people-table .person-chip')?.textContent?.trim() || '';
      const rankHintOk = (document.querySelector('.stat-rank-hint')?.textContent || '').includes('掌#');
      view.statPplRank = 'mastery'; view.statCorpusDetailIdx = '';
      render(true);
      return { firstMastery, firstPractice, fourLinesOk, heatCnt, expectedHeat, heatExact, pendingCount: pendingBadges.length, badgeWrapIssues, rankHintOk };
    });
    assert(
      uiCheck.fourLinesOk && uiCheck.rankHintOk && uiCheck.heatExact &&
      uiCheck.pendingCount >= 1 && uiCheck.badgeWrapIssues.length === 0 &&
      uiCheck.firstMastery && uiCheck.firstPractice,
      `V8-FUSION 双榜/热力/四行卡/单行徽标失败: ${JSON.stringify(uiCheck)}`
    );

    // 6. 契约保护检查（schemaVersion/stores/kps/people/方舟零假分/零工程术语）
    const contractCheck = await page.evaluate(() => {
      const htmlTxt = document.body.innerText || '';
      return {
        schema: db.schemaVersion,
        stores: DEFAULT_STORES.length,
        kps: db.kps.length,
        hasP03: db.kps.some(k => k.id === 'KP-P03'),
        peopleLen: people.length,
        projClassesArr: db.projects.every(p => Array.isArray(p.classes) && p.classes.every(c => typeof c === 'string')),
        fzZero: !db.readiness?.[9]?.scores && !db.corpusSignals.some(s => +s.personIdx === 9),
        noEngTerms: !/待接入语料|语料槽位|回调接入|回调模拟/.test(htmlTxt)
      };
    });
    assert(
      contractCheck.schema === 8 && contractCheck.stores === 7 && contractCheck.kps === 32 &&
      !contractCheck.hasP03 && contractCheck.peopleLen === 12 && contractCheck.projClassesArr &&
      contractCheck.fzZero && contractCheck.noEngTerms,
      `V8-FUSION 契约保护检查失败: ${JSON.stringify(contractCheck)}`
    );

    // 7. 盲审回归 B1-B5
    // B2: isNoStorePerson("无固定门店") === true
    const b2Check = await page.evaluate(() => ({
      flag: isNoStorePerson(['测试', '客服专员', '无固定门店', '全国', 100]),
      disp: personStoreDisplay(['测试', '客服专员', '无固定门店', '全国', 100]),
      matchNoStore: matchCorpusPersonByStoreAndId({ shortName: '无固定门店', orgId: null }, { mid: 'MI-10006', name: '林清' })
    }));
    assert(b2Check.flag === true && b2Check.disp === '无门店 · 客服' && b2Check.matchNoStore === 5, `B2 无固定门店识别失败: ${JSON.stringify(b2Check)}`);

    // B3: 混合场景记录（场景样本不足 + 无场景红线 2/5=40%）不得吞没红线风险
    const b3Check = await page.evaluate(() => {
      const orig = structuredClone(db.corpusSignals);
      db.corpusSignals = [
        { id: 'CS-T1', personIdx: 9, kp: 'KP-B01', tdObjN: 2, tdFailN: 0, slObjN: 0, slSevN: 0, riskDenom: 2, redlineHits: 0, disputeStatus: '' },
        { id: 'CS-T2', personIdx: 9, kp: 'KP-P01', tdObjN: 0, tdFailN: 0, slObjN: 0, slSevN: 0, riskDenom: 5, redlineHits: 2, disputeStatus: '' }
      ];
      const mixed = personComplianceOf(9);
      const directMixed = complianceLightOf({ tdObjN: 2, tdFailN: 0, nonSceneRiskDenom: 5, nonSceneFailN: 2 });
      db.corpusSignals = orig;
      return { mixedLevel: mixed.level, mixedFailRate: mixed.failRate, directLevel: directMixed.level };
    });
    assert(b3Check.mixedLevel === 'red' && b3Check.directLevel === 'red', `B3 混合场景吞没红线风险: ${JSON.stringify(b3Check)}`);

    // B5: 空门店/orgId 禁止仅凭姓名误绑固定门店员工；空对象与超大批次防护
    const b5Check = await page.evaluate(() => {
      const bareFixed = matchCorpusPersonByStoreAndId({ shortName: '', orgId: null }, { name: '陈晓' });
      const bareNoStore = matchCorpusPersonByStoreAndId({ shortName: '', orgId: null }, { name: '林清' });
      const bareByMid = matchCorpusPersonByStoreAndId({ shortName: '', orgId: null }, { mid: 'MI-10001' });
      const emptyObj = importExternalCorpusJson({});
      const tooMany = importExternalCorpusJson({ stores: [{ shortName: '无门店', orgId: null, advisors: Array.from({ length: 101 }, (_, i) => ({ name: '测试' + i, mid: 'MI-9' + String(i).padStart(4, '0'), kp: 'KP-P01', spRate: 70 })) }] });
      view.corpusImportResult = null;
      return { bareFixed, bareNoStore, bareByMid, emptyOk: emptyObj.ok, tooManyOk: tooMany.ok };
    });
    assert(
      b5Check.bareFixed === -1 && b5Check.bareNoStore === 5 && b5Check.bareByMid === 0 &&
      b5Check.emptyOk === false && b5Check.tooManyOk === false,
      `B5 空门店误绑/空对象/超大数组防护失败: ${JSON.stringify(b5Check)}`
    );

    // B1 & B4: 三视口展开面板左右零裁切 + 1440px 表格一屏无横滑
    for (const vp of [{ width: 1440, height: 900, label: '1440' }, { width: 1280, height: 800, label: '1280' }, { width: 390, height: 844, label: '390' }]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const geom = await page.evaluate(() => {
        switchActor('hq');
        view.regScope = '全国'; view.statProvince = ''; view.statStore = ''; view.statPos = '全部岗位';
        view.statPplQ = ''; view.statCorpusQuad = 'all'; view.statPplRank = 'mastery'; view.statSort = null;
        nav('stats', { statSub: 'people', statCorpusDetailIdx: '0' });
        const panel = document.querySelector('.corpus-row-panel');
        const wrap = document.querySelector('.stat-people-table')?.closest('.table-wrap');
        const tbl = document.querySelector('.stat-people-table');
        const pr = panel?.getBoundingClientRect();
        const wr = wrap?.getBoundingClientRect();
        const insideTable = !!(panel && wrap && wrap.contains(panel));
        return {
          insideTable,
          panelExists: !!panel,
          leftClip: pr && wr ? pr.left < wr.left - 1 : true,
          rightClip: pr && wr ? pr.right > wr.right + 1 : true,
          tblOv: tbl && wrap ? tbl.scrollWidth - wrap.clientWidth : 999,
          docOv: document.documentElement.scrollWidth - window.innerWidth
        };
      });
      assert(
        !geom.insideTable && geom.panelExists && !geom.leftClip && !geom.rightClip && geom.docOv <= 1,
        `B1 展开面板 @ ${vp.label} 裁切/溢出: ${JSON.stringify(geom)}`
      );
      if (vp.label === '1440') {
        assert(geom.tblOv <= 0, `B4 1440px 表格仍横滑溢出: ${JSON.stringify(geom)}`);
      }
      if (vp.label === '390') {
        const mobCases = await page.evaluate(() => {
          const grid = document.querySelector('.corpus-cases-grid');
          const cols = grid ? getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).filter(Boolean).length : 0;
          const clipOv = [...document.querySelectorAll('.corpus-clip-row, .corpus-case-card')].some(el => el.scrollWidth > el.clientWidth + 1);
          return { hasGrid: !!grid, cols, clipOv };
        });
        assert(mobCases.hasGrid && mobCases.cols === 1 && !mobCases.clipOv, `390px best/worst 未单列堆叠或 clip 溢出: ${JSON.stringify(mobCases)}`);
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => { view.statCorpusDetailIdx = ''; render(true); });

    assert(errors.length === v8ErrBase, `V8-FUSION 期间出现报错: ${errors.slice(v8ErrBase).join(' | ')}`);
    pass('V8-FUSION', 'Item 34 合规副轨独立灯号/无门店客服兼容/双基准双时间窗/best-worst+clips/V8 JSON导入/双榜热力四行卡/暂无实战结果不折行');
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => { closeModal(); view.statStore = ''; view.statPplRank = 'mastery'; view.statCorpusDetailIdx = ''; view.corpusIngestOpen = false; view.personRadarBase = 'national'; switchActor('hq'); nav('home'); }).catch(() => {});
    fail('V8-FUSION', 'Item 34 V8 双轨融合回归', e.message);
  }

  // ===== PERSON-PAGE: Item 35 人员能力档案独立整页双栏工作台（statSub=person） =====
  try {
    const ppErrBase = errors.length;
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => {
      switchActor('hq');
      nav('stats', {
        statSub: 'people',
        statProvince: '上海市',
        statStore: '上海静安体验店',
        statPersonIdx: '',
        personPkIdx: '',
        personListSort: 'practice',
        personRadarBase: 'national'
      });
    });
    await page.waitForSelector('[data-a="openPersonPage"][data-v="0"]');
    await page.locator('[data-a="openPersonPage"][data-v="0"]').first().click();
    await page.waitForSelector('.pp-layout');

    // 1. 整页无弹窗、保留 4 个主 Tab、7 大区块完整
    const ppInit = await page.evaluate(() => ({
      sub: view.statSub,
      hasModal: !!document.querySelector('.modal'),
      tabCount: document.querySelectorAll('.stat-tab-bar [data-a="statSub"]').length,
      kpiCount: document.querySelectorAll('.pp-kpi').length,
      radarPolys: document.querySelectorAll('.radar-box svg polygon').length,
      hasDeltaCol: (document.querySelector('.person-dim-tbl thead')?.innerText || '').includes('较基准'),
      subdimCount: document.querySelectorAll('.pp-subdim-card').length,
      hasScatter: !!document.querySelector('.person-scatter-svg'),
      hasReadHist: !!document.querySelector('.person-read-history'),
      sideCards: document.querySelectorAll('.pp-side-card').length,
      text: document.querySelector('.pp-main')?.innerText || ''
    }));
    assert(
      ppInit.sub === 'person' && !ppInit.hasModal && ppInit.tabCount === 4 &&
      ppInit.kpiCount === 3 && ppInit.radarPolys >= 5 && ppInit.hasDeltaCol &&
      ppInit.subdimCount >= 8 && ppInit.hasScatter && ppInit.hasReadHist && ppInit.sideCards >= 5 &&
      !ppInit.text.includes('NaN'),
      `PERSON-PAGE 初始渲染异常: ${JSON.stringify({ ...ppInit, text: ppInit.text.slice(0, 120) })}`
    );

    // 2. 左侧快切栏双榜切换与点击秒切
    await page.locator('[data-a="personListSort"][data-v="mastery"]').click();
    await page.waitForTimeout(50);
    const sortMastery = await page.evaluate(() => view.personListSort);
    assert(sortMastery === 'mastery', 'PERSON-PAGE 左侧快切栏应支持切换按掌握度排');
    await page.locator('[data-a="personListSort"][data-v="practice"]').click();
    await page.waitForTimeout(50);

    // 3. 找同事 PK 下拉叠加第 3 条雷达线与表格列
    const pkTarget = await page.evaluate(() => {
      const sel = document.querySelector('select[data-k="personPkIdx"]');
      return sel && sel.options.length > 1 ? sel.options[1].value : '';
    });
    assert(!!pkTarget, 'PERSON-PAGE 应提供可用 PK 同事选项');
    await page.selectOption('select[data-k="personPkIdx"]', pkTarget);
    await page.waitForTimeout(80);
    const pkCheck = await page.evaluate(() => ({
      hasPkPoly: !!document.querySelector('.radar-pk-poly'),
      hasPkLegend: (document.querySelector('.radar-legend')?.innerText || '').includes('PK'),
      hasPkCol: (document.querySelector('.person-dim-tbl thead')?.innerText || '').includes('PK')
    }));
    assert(pkCheck.hasPkPoly && pkCheck.hasPkLegend && pkCheck.hasPkCol, `PERSON-PAGE PK 叠加失败: ${JSON.stringify(pkCheck)}`);

    // 4. 散点图点击同事切换
    const scatterTarget = await page.evaluate(() => {
      const g = [...document.querySelectorAll('.person-scatter-svg .scatter-dot')].find(el => el.dataset.v !== '0');
      return g ? g.dataset.v : '';
    });
    if (scatterTarget) {
      await page.evaluate(v => {
        const g = document.querySelector(`.person-scatter-svg .scatter-dot[data-v="${v}"]`);
        g?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      }, scatterTarget);
      await page.waitForTimeout(80);
      const afterScatter = await page.evaluate(() => ({ idx: String(view.statPersonIdx), pk: String(view.personPkIdx || '') }));
      assert(afterScatter.idx === scatterTarget && afterScatter.pk === '', `散点切换同事或重置 PK 异常: ${JSON.stringify(afterScatter)}`);
    }

    // 5. 返回学情明细保留筛选上下文
    await page.locator('[data-a="backFromPersonPage"]').click();
    await page.waitForTimeout(80);
    const backState = await page.evaluate(() => ({ sub: view.statSub, prov: view.statProvince, store: view.statStore }));
    assert(backState.sub === 'people' && backState.prov === '上海市' && backState.store === '上海静安体验店', `返回学情明细应保留筛选上下文: ${JSON.stringify(backState)}`);

    // 6. 无门店客服（林清 idx 5）口径兼容
    await page.evaluate(() => { nav('stats', { statSub: 'person', statPersonIdx: 5, personPkIdx: '', personRadarBase: 'store' }); });
    await page.waitForTimeout(80);
    const noStoreCheck = await page.evaluate(() => {
      const txt = document.querySelector('.pp-main')?.innerText || '';
      const subTxt = [...document.querySelectorAll('.pp-subdim-card')].map(el => el.innerText).join(' ');
      return {
        hasNoStore: txt.includes('无门店 · 客服'),
        hasOnlineCaliber: txt.includes('在线会话') && txt.includes('一次解决率'),
        noTdInSub: !subTxt.includes('试驾接待'),
        noNaN: !txt.includes('NaN'),
        baseFallback: txt.includes('同岗位均值') || txt.includes('目标标尺')
      };
    });
    assert(
      noStoreCheck.hasNoStore && noStoreCheck.hasOnlineCaliber && noStoreCheck.noTdInSub &&
      noStoreCheck.noNaN && noStoreCheck.baseFallback,
      `PERSON-PAGE 无门店客服兼容异常: ${JSON.stringify(noStoreCheck)}`
    );

    // 7. 方舟（idx 9）零假分契约
    await page.evaluate(() => { nav('stats', { statSub: 'person', statPersonIdx: 9, personPkIdx: '', personRadarBase: 'national' }); });
    await page.waitForTimeout(80);
    const fzCheck = await page.evaluate(() => {
      const txt = document.querySelector('.pp-main')?.innerText || '';
      return {
        hasPending: txt.includes('待评定'),
        hasNoBiz: txt.includes('暂无外部业务结果'),
        hasNoPractice: txt.includes('暂无实战结果'),
        noFakeScore: !db.readiness?.[9]?.scores && !db.corpusSignals.some(s => +s.personIdx === 9)
      };
    });
    assert(fzCheck.hasPending && fzCheck.hasNoBiz && fzCheck.hasNoPractice && fzCheck.noFakeScore, `PERSON-PAGE 方舟零假分失败: ${JSON.stringify(fzCheck)}`);

    // 8. RBAC 安全：tech / L4 越权拦截
    const rbacCheck = await page.evaluate(() => {
      switchActor('tech');
      nav('stats', { statSub: 'person', statPersonIdx: 0 });
      const techBlocked = statsResolveSub(view.statSub, 'tech') !== 'person' && !document.querySelector('.pp-layout');
      const techHasBtns = !!document.querySelector('[data-a="coachForPerson"], [data-a="newRemForPerson"]');
      switchActor('sales');
      const l4Other = canViewPersonProfile(3) === false;
      switchActor('hq');
      return { techBlocked, techHasBtns, l4Other };
    });
    assert(rbacCheck.techBlocked && !rbacCheck.techHasBtns && rbacCheck.l4Other, `PERSON-PAGE RBAC 拦截失败: ${JSON.stringify(rbacCheck)}`);

    // 9. XSS 转义探针
    const xssCheck = await page.evaluate(() => {
      const orig = structuredClone(db.corpusRichProfiles);
      if (db.corpusRichProfiles?.[0]?.dims?.d1?.[0]) {
        db.corpusRichProfiles[0].dims.d1[0].name = '<img src=x onerror=window.__ppXss=1>探针子项';
      }
      nav('stats', { statSub: 'person', statPersonIdx: 0 });
      const html = document.querySelector('.pp-main')?.innerHTML || '';
      const flag = !!window.__ppXss;
      db.corpusRichProfiles = orig;
      return { flag, rawTag: html.includes('<img src=x onerror=window.__ppXss=1>'), escaped: html.includes('探针子项') };
    });
    assert(!xssCheck.flag && !xssCheck.rawTag && xssCheck.escaped, `PERSON-PAGE XSS 转义失败: ${JSON.stringify(xssCheck)}`);

    // 10. 390px 移动端零横向溢出
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => { nav('stats', { statSub: 'person', statPersonIdx: 0 }); });
    await page.waitForTimeout(80);
    const mobOv = await page.evaluate(() => ({
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth
    }));
    assert(mobOv.scrollW <= mobOv.clientW + 1, `PERSON-PAGE 390px 存在横向溢出: ${JSON.stringify(mobOv)}`);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => { view.statStore = ''; view.statProvince = ''; view.personPkIdx = ''; switchActor('hq'); nav('home'); });
    assert(errors.length === ppErrBase, `PERSON-PAGE 期间出现报错: ${errors.slice(ppErrBase).join(' | ')}`);
    pass('PERSON-PAGE', 'Item 35 人员能力档案独立整页双栏工作台（快切双榜/PK雷达/较基准/子项进度条/散点切换/客服兼容/方舟零假分/RBAC/XSS/390px零溢出）');
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => { closeModal(); view.statStore = ''; view.statProvince = ''; view.personPkIdx = ''; switchActor('hq'); nav('home'); }).catch(() => {});
    fail('PERSON-PAGE', 'Item 35 人员能力档案独立整页双栏工作台', e.message);
  }

  // CONSISTENCY-SELF: Item 36 员工端 selfMode 独立能力明细页 + 全站一致性收口
  try {
    const csErrBase = errors.length;
    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. 22 个补齐图标均已注册且渲染为非空 SVG
    const fixedIcons = ['ban','bar-chart-3','calendar-check','check-circle-2','check-square','clock','eye-off','flag','heart-handshake','library','move-horizontal','play','rocket','scale','share-2','shield-alert','sliders-horizontal','table','upload-cloud','user-plus','users-round','zap'];
    const iconCheck = await page.evaluate((list) => {
      const missing = [];
      const emptySvg = [];
      for (const n of list) {
        if (!icons[n]) { missing.push(n); continue; }
        const wrap = document.createElement('div');
        wrap.innerHTML = ic(n, 16);
        const svg = wrap.querySelector('svg');
        if (!svg || svg.children.length === 0) emptySvg.push(n);
      }
      return { missing, emptySvg };
    }, fixedIcons);
    assert(iconCheck.missing.length === 0 && iconCheck.emptySvg.length === 0, `22 个修复图标存在缺失或空白 SVG: ${JSON.stringify(iconCheck)}`);

    // 2. 陈晓（sales idx=0）从「我的学习」进入 selfMode 本人能力明细独立页
    const cxSelf = await page.evaluate(() => {
      switchActor('sales');
      db.person = 0;
      nav('learn', { learnTab: 'profile' });
      const learnTxt = document.body.innerText;
      const hasSelfEntry = !!document.querySelector('[data-a="openSelfAbility"]');
      const hasNoDemoSlotWord = !document.querySelector('.corpus-kp-row')?.innerText?.includes('演示槽位');
      const hasLearnSummary = !!document.querySelector('.learn-self-summary');
      return { hasSelfEntry, hasNoDemoSlotWord, hasLearnSummary, learnTxtHasTitle: learnTxt.includes('我的能力档案') };
    });
    assert(cxSelf.hasSelfEntry && cxSelf.hasNoDemoSlotWord && cxSelf.hasLearnSummary && cxSelf.learnTxtHasTitle, `我的学习顶部摘要条或文案异常: ${JSON.stringify(cxSelf)}`);

    await page.locator('[data-a="openSelfAbility"]').click();
    await page.waitForTimeout(100);
    const self0 = await page.evaluate(() => {
      const mainTxt = document.querySelector('main')?.innerText || '';
      const hasSidebar = !!document.querySelector('.pp-sidebar');
      const hasPkSelect = !!document.querySelector('[data-k="personPkIdx"]');
      const hasScatter = !!document.querySelector('.person-scatter-svg');
      const hasStatTabBar = !!document.querySelector('.stat-tab-bar');
      const hasMgmtHeader = mainTxt.includes('导入语料结果') || mainTxt.includes('课题池');
      const hasMgmtTier = mainTxt.includes('双低重点帮扶') || mainTxt.includes('高认知·转化待突破');
      const hasColleagueRank = /实#\d+|掌#\d+/.test(mainTxt);
      const hasBackBtn = !!document.querySelector('[data-a="backFromSelfAbility"]');
      const kpiCount = document.querySelectorAll('.pp-kpi').length;
      const hasDeltaCol = mainTxt.includes('较基准');
      const hasSubDims = document.querySelectorAll('.pp-subdim-card').length > 0;
      const hasPracticeBtn = [...document.querySelectorAll('.pp-subdim-card button, .pp-subdim-card a')].some(b => b.textContent.includes('去练这一项'));
      const hasCompare = mainTxt.includes('我的高分瞬间 vs 待改进瞬间');
      const hasDisputeBtn = !!document.querySelector('[data-a="toggleCorpusDispute"]');
      return { hasSidebar, hasPkSelect, hasScatter, hasStatTabBar, hasMgmtHeader, hasMgmtTier, hasColleagueRank, hasBackBtn, kpiCount, hasDeltaCol, hasSubDims, hasPracticeBtn, hasCompare, hasDisputeBtn };
    });
    assert(
      !self0.hasSidebar && !self0.hasPkSelect && !self0.hasScatter && !self0.hasStatTabBar &&
      !self0.hasMgmtHeader && !self0.hasMgmtTier && !self0.hasColleagueRank &&
      self0.hasBackBtn && self0.kpiCount === 3 && self0.hasDeltaCol && self0.hasSubDims &&
      self0.hasPracticeBtn && self0.hasCompare && self0.hasDisputeBtn,
      `陈晓 selfMode 独立页契约异常: ${JSON.stringify(self0)}`
    );

    // 返回我的学习
    await page.locator('[data-a="backFromSelfAbility"]').click();
    await page.waitForTimeout(80);
    const backLearn = await page.evaluate(() => ({ p: view.p, tab: view.learnTab, sub: view.learnSub }));
    assert(backLearn.p === 'learn' && backLearn.tab === 'profile' && !backLearn.sub, `返回我的学习失败: ${JSON.stringify(backLearn)}`);

    // 一线尝试看他人硬拦截
    const rbacSelf = await page.evaluate(() => {
      switchActor('sales');
      db.person = 0;
      const otherBlocked = canViewPersonProfile(3) === false;
      const beforeP = view.p;
      const statsBlocked = !maySeePage('stats');
      return { otherBlocked, statsBlocked, beforeP };
    });
    assert(rbacSelf.otherBlocked && rbacSelf.statsBlocked, `一线越权拦截失败: ${JSON.stringify(rbacSelf)}`);

    // 3. 无门店客服林清（idx=5）selfMode
    await page.evaluate(() => {
      switchActor('service');
      db.person = 5;
      nav('learn', { learnSub: 'ability' });
    });
    await page.waitForTimeout(80);
    const self5 = await page.evaluate(() => {
      const txt = document.querySelector('main')?.innerText || '';
      return {
        hasNoStore: txt.includes('无门店 · 客服'),
        hasOnlineRef: txt.includes('在线会话') && txt.includes('一次解决率'),
        noSidebar: !document.querySelector('.pp-sidebar'),
        noRank: !/实#\d+|掌#\d+/.test(txt)
      };
    });
    assert(self5.hasNoStore && self5.hasOnlineRef && self5.noSidebar && self5.noRank, `林清 selfMode 异常: ${JSON.stringify(self5)}`);

    // 4. 方舟（idx=9）零假分 selfMode
    await page.evaluate(() => {
      switchActor('sales');
      db.person = 9;
      nav('learn', { learnSub: 'ability' });
    });
    await page.waitForTimeout(80);
    const self9 = await page.evaluate(() => {
      const txt = document.querySelector('main')?.innerText || '';
      return {
        hasNoPractice: txt.includes('暂无实战结果'),
        noFakeScore: !db.readiness?.[9]?.scores && !db.corpusSignals.some(s => +s.personIdx === 9),
        noSidebar: !document.querySelector('.pp-sidebar')
      };
    });
    assert(self9.hasNoPractice && self9.noFakeScore && self9.noSidebar, `方舟 selfMode 零假分异常: ${JSON.stringify(self9)}`);

    // 5. P0-3 无门店虚拟中心兼容（stats:province / stats:store / storeOptions / stats:people）
    await page.evaluate(() => { switchActor('hq'); nav('stats', { statSub: 'store' }); });
    await page.waitForTimeout(80);
    const nsStats = await page.evaluate(() => {
      const vm = statsViewModel({ actor: 'hq', range: 'all' });
      const bj = vm.allProvinces.find(p => p.province === '北京市');
      const bjPhysCount = vm.allStores.filter(s => s.province === '北京市' && !s.isVirtualCenter).length;
      const vc = vm.allStores.find(s => s.isVirtualCenter);
      const dupOpt = vm.storeOptions.includes('全国线上客服中心');
      const storeTxt = document.querySelector('main')?.innerText || '';
      nav('stats', { statSub: 'people' });
      const pplTxt = document.querySelector('main')?.innerText || '';
      return {
        bjPhysicalStores: bj?.physicalStores,
        bjVirtualStores: bj?.virtualStores,
        bjPhysCount,
        vcFlag: !!vc,
        dupOpt,
        hasVcBadge: storeTxt.includes('线上直管中心（非实体店）'),
        noBadPplLine: !pplTxt.includes('北京市 · 无固定门店')
      };
    });
    assert(
      nsStats.bjPhysicalStores === nsStats.bjPhysCount && nsStats.bjVirtualStores === 1 && nsStats.vcFlag && !nsStats.dupOpt &&
      nsStats.hasVcBadge && nsStats.noBadPplLine,
      `无门店虚拟中心兼容异常: ${JSON.stringify(nsStats)}`
    );

    // 6. P1-1 竞品详情 Tab fmtValWithUnit 与 extraHighlights.unit
    const compUnitCheck = await page.evaluate(() => {
      const orig = structuredClone(db.competitors);
      const c = db.competitors?.[0];
      if (!c) return { skip: true };
      const m = c.targetModel || (db.vehicles?.[0]?.model) || '新一代 SU7';
      const veh = (db.vehicles || []).find(v => v.model === m) || db.vehicles?.[0] || null;
      const v0 = typeof models !== 'undefined' ? models.find(x => x[0] === m) : null;
      c.stdFields = c.stdFields || {};
      c.stdFields.cltc = { value: '830', unit: 'km', label: '续航参考' };
      c.extraHighlights = [{ label: '测试扩展续航', value: '910', unit: 'km', visibility: 'public' }];
      const html = renderVehicleCompTab(m, veh, v0, [c]);
      db.competitors = orig;
      return { has830Km: html.includes('830 km'), has910Km: html.includes('910 km'), noDup: !html.includes('km km') };
    });
    assert(compUnitCheck.skip || (compUnitCheck.has830Km && compUnitCheck.has910Km && compUnitCheck.noDup), `竞品详情 Tab 单位拼接异常: ${JSON.stringify(compUnitCheck)}`);

    // 7. P1-2 projectsPage「报名审批与候补」计数含候补
    const waitCheck = await page.evaluate(() => {
      const scopedEns = db.enrollments.filter(enrollmentInScope);
      const expected = scopedEns.filter(e => e.status == '待审批' || e.status == '取消待审' || e.status == '候补').length;
      nav('projects', { sub: 'list' });
      const txt = document.body.innerText;
      return { expected, ok: txt.includes(`报名审批与候补 (${expected})`) };
    });
    assert(waitCheck.ok, `报名审批与候补 Tab 计数未包含候补: ${JSON.stringify(waitCheck)}`);

    // 8. P1-3 通用零样本防假分（非 idx=9）
    const genZeroCheck = await page.evaluate(() => {
      const origLen = people.length;
      const origReadiness = db.readiness;
      people.push(['零样本测试员', '销售顾问', '上海静安体验店', '华东', 10, '上海市']);
      const testIdx = origLen;
      if (db.readiness) delete db.readiness[testIdx];
      const html = statsPersonPageHtml('hq', null, { targetIdx: testIdx });
      people.pop();
      db.readiness = origReadiness;
      return { hasNoPractice: html.includes('暂无实战结果') && !html.includes('radial') };
    });
    assert(genZeroCheck.hasNoPractice, `通用零样本防假分失败: ${JSON.stringify(genZeroCheck)}`);

    // 9. P1-4 storeCoach 合规红/黄灯人数提示与 stats:people 口径一致
    const scCompCheck = await page.evaluate(() => {
      nav('storeCoach', { scMain: 'coach', scTab: 'cases' });
      const txt = document.querySelector('main')?.innerText || '';
      const hasHint = txt.includes('合规：红') || txt.includes('合规正常');
      return { hasHint };
    });
    assert(scCompCheck.hasHint, `storeCoach 缺少合规灯号汇总提示: ${JSON.stringify(scCompCheck)}`);

    // 10. 1440px / 1280px / 390px 零横向溢出
    for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 720 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(vp);
      await page.evaluate(() => { switchActor('sales'); db.person = 0; nav('learn', { learnSub: 'ability' }); });
      await page.waitForTimeout(80);
      const ov = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      assert(ov.sw <= ov.cw + 1, `selfMode ${vp.width}px 存在横向溢出: ${JSON.stringify(ov)}`);
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => { switchActor('hq'); nav('home'); });
    assert(errors.length === csErrBase, `CONSISTENCY-SELF 期间出现报错: ${errors.slice(csErrBase).join(' | ')}`);
    pass('CONSISTENCY-SELF', 'Item 36 员工端 selfMode 独立能力明细页 + 22 个空白图标修复 + 无门店兼容/竞品单位/候补计数/通用零样本防假分/门店辅导合规汇总');
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => { closeModal(); switchActor('hq'); nav('home'); }).catch(() => {});
    fail('CONSISTENCY-SELF', 'Item 36 员工端 selfMode 独立能力明细页与全站一致性收口', e.message);
  }

  // WAVE-A: compare 多级选车 + 版型价格真值源 + 改名级联 + 补训 KP 岗位联动 + 删除版型确认 + 非门店/大区诚实兜底 + 排期影响提示与 beforeunload
  try {
    const waErrBase = errors.length;
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => { switchActor('hq'); nav('home'); });

    // 1. compare 多级选车面板（搜索/阵营/动力/车系→版型/替换列/加车/4列上限/防重复/IME守卫/390px零溢出）
    const cmpRes = await page.evaluate(() => {
      const allowed = activeCompareVariantIndices();
      nav('compare', { cmpCols: [allowed[0], allowed[1]], diff: true });
      const origCols = [...comparisonCols()];
      // 打开替换第 1 列
      document.querySelector('[data-a="cmpPickerOpen"][data-v="replace:0"]')?.click();
      const openReplace = !!document.querySelector('#cmpPickerPanel') && document.querySelector('#cmpPickerPanel').innerText.includes('替换第 1 列');
      const hasSeriesLeft = document.querySelectorAll('.cmp-picker-series').length >= 2;
      const hasItemsRight = document.querySelectorAll('.cmp-picker-item').length >= 1;
      // 切到包含第 2 列的车系，确认防重复 disabled 生效
      const col1Model = variants[origCols[1]]?.[0];
      if (col1Model) {
        document.querySelector(`.cmp-picker-series[data-v="own:${col1Model}"]`)?.click();
      }
      const inColDisabled = document.querySelectorAll('.cmp-picker-item.is-disabled').length >= 1;
      // 阵营筛选：竞品参考
      document.querySelector('[data-a="cmpPickerCamp"][data-v="comp"]')?.click();
      const compCount = document.querySelectorAll('.cmp-picker-item').length;
      // 切回全部并搜索
      document.querySelector('[data-a="cmpPickerCamp"][data-v="all"]')?.click();
      const inp = document.getElementById('cmpPickerSearch');
      // IME composing 守卫：isComposing=true 不应触发 view.cmpPicker.q 变更
      const beforeIme = view.cmpPicker.q;
      inp.value = 'YU7_IME';
      inp.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
      const evComp = new Event('input', { bubbles: true });
      Object.defineProperty(evComp, 'isComposing', { value: true });
      inp.dispatchEvent(evComp);
      const imeBlocked = view.cmpPicker.q === beforeIme;
      // 正常搜索
      inp.value = 'YU7';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      const searchHit = [...document.querySelectorAll('.cmp-picker-item')].some(el => el.innerText.includes('YU7'));
      // 关闭并测试加车到 4 列上限
      document.querySelector('[data-a="cmpPickerClose"]')?.click();
      const closedOk = !document.querySelector('#cmpPickerPanel');
      const pickFirstAvail = () => {
        const direct = document.querySelector('.cmp-picker-item:not(:disabled)');
        if (direct) { direct.click(); return true; }
        const nSeries = document.querySelectorAll('.cmp-picker-series').length;
        for (let i = 0; i < nSeries; i++) {
          const sb = document.querySelectorAll('.cmp-picker-series')[i];
          if (sb) sb.click();
          const btnItem = document.querySelector('.cmp-picker-item:not(:disabled)');
          if (btnItem) { btnItem.click(); return true; }
        }
        return false;
      };
      document.querySelector('[data-a="cmpAdd"]')?.click();
      const addOpen = !!document.querySelector('#cmpPickerPanel') && document.querySelector('#cmpPickerPanel').innerText.includes('追加对比车型');
      pickFirstAvail();
      const cols3 = comparisonCols().length;
      if (cols3 < 4) {
        document.querySelector('[data-a="cmpAdd"]')?.click();
        pickFirstAvail();
      }
      const cols4 = comparisonCols().length;
      const capNoAddBtn = !document.querySelector('[data-a="cmpAdd"]') && document.body.innerText.includes('已满 4 列上限');
      // 恢复原始对比列
      view.cmpCols = origCols;
      view.cmpPicker = null;
      return { openReplace, hasSeriesLeft, hasItemsRight, inColDisabled, compCount, imeBlocked, searchHit, closedOk, addOpen, cols3, cols4, capNoAddBtn };
    });
    assert(cmpRes.openReplace && cmpRes.hasSeriesLeft && cmpRes.hasItemsRight && cmpRes.inColDisabled && cmpRes.imeBlocked && cmpRes.searchHit && cmpRes.closedOk && cmpRes.addOpen && cmpRes.cols3 === 3 && cmpRes.cols4 === 4 && cmpRes.capNoAddBtn, `compare 多级选车面板异常: ${JSON.stringify(cmpRes)}`);

    // 390px 展开选车面板零横向溢出
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => { nav('compare'); document.querySelector('[data-a="cmpPickerOpen"][data-v="replace:0"]')?.click(); });
    await page.waitForTimeout(80);
    const cmpOv390 = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    assert(cmpOv390.sw <= cmpOv390.cw + 1, `compare 多级选车 390px 横向溢出: ${JSON.stringify(cmpOv390)}`);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => { view.cmpPicker = null; });

    // 2. 版型 price 真值源 → 车系 priceRange 自动派生
    const priceRes = await page.evaluate(() => {
      const dummy = {
        name: '__WAVE_A_PRICE__', status: '在售主力', priceManual: false, priceEstimate: '约 25 万级', priceRange: '',
        trims: [
          { trim: 'A', price: '21.59万' },
          { trim: 'B', price: '299900' },
          { trim: 'C', price: '39.99万', status: '已下线' }
        ]
      };
      const multi = computeVehiclePriceRange(dummy);
      dummy.trims = [{ trim: 'A', price: '21.59' }];
      const single = computeVehiclePriceRange(dummy);
      dummy.trims = [{ trim: 'A', price: '待公布' }];
      const fallback = computeVehiclePriceRange(dummy);
      dummy.priceManual = true;
      dummy.priceRange = '23.00万 - 28.00万';
      const manual = computeVehiclePriceRange(dummy);
      const nanSafe = parseTrimPriceWan('待公布（参考 35 万级）') === null && parseTrimPriceWan('abc') === null;
      // 检查新建向导与编辑主档入口
      openVehicleWizardModal();
      const wizHasEst = !!document.querySelector('.modal input[name="priceEstimate"]');
      closeModal();
      openVehBaseModal(db.vehicles[0].name);
      const baseHasToggle = !!document.querySelector('.modal input[name="priceManual"]');
      const baseHasEst = !!document.querySelector('.modal input[name="priceEstimate"]');
      closeModal();
      return { multi, single, fallback, manual, nanSafe, wizHasEst, baseHasToggle, baseHasEst };
    });
    assert(priceRes.multi === '21.59万 - 29.99万' && priceRes.single === '21.59万' && priceRes.fallback === '约 25 万级' && priceRes.manual === '23.00万 - 28.00万' && priceRes.nanSafe && priceRes.wizHasEst && priceRes.baseHasToggle && priceRes.baseHasEst, `版型价格自动派生异常: ${JSON.stringify(priceRes)}`);

    // 3. P0 cascadeVehicleName 同步 6 处引用且无孤儿旧名
    const renRes = await page.evaluate(() => {
      const oldN = '__WA_OLD__', newN = '__WA_NEW__';
      const docSnap = { id: 999801, title: '测试改名文档', m: oldN, cars: [oldN, 'YU7'], v: '1.0', status: '有效', answer: 'x', positions: ['零售顾问'] };
      const kpSnap = { id: 'KP-WA1', name: '测试改名KP', cars: [oldN], positions: ['零售顾问'] };
      const compSnap = { id: 'CMP-WA1', brand: '测试', name: '竞品W', targetVehicles: [oldN], pairLinks: { [oldN]: { prosUs: ['a'] } }, status: 'draft' };
      const vehSnap = { name: '__WA_CHILD__', status: '预热草稿', replaceOld: oldN, trims: [{ trim: '标配' }] };
      db.docs.push(docSnap);
      db.kps.push(kpSnap);
      db.competitors = db.competitors || [];
      db.competitors.push(compSnap);
      db.vehicles.push(vehSnap);
      const prevCmpBar = view.cmpBar;
      const prevCtxM = ctx.m;
      const prevModelId = view.modelId;
      view.cmpBar = [{ model: oldN, trim: '标配' }];
      ctx.m = oldN;
      view.modelId = oldN;
      cascadeVehicleName(oldN, newN);
      const ok = docSnap.m === newN && docSnap.cars.includes(newN) && !docSnap.cars.includes(oldN)
        && kpSnap.cars.includes(newN) && !kpSnap.cars.includes(oldN)
        && compSnap.targetVehicles.includes(newN) && !compSnap.targetVehicles.includes(oldN)
        && !!compSnap.pairLinks[newN] && !Object.prototype.hasOwnProperty.call(compSnap.pairLinks, oldN)
        && vehSnap.replaceOld === newN
        && view.cmpBar[0].model === newN
        && ctx.m === newN && view.modelId === newN;
      // 清理
      db.docs = db.docs.filter(d => d.id !== 999801);
      db.kps = db.kps.filter(k => k.id !== 'KP-WA1');
      db.competitors = db.competitors.filter(c => c.id !== 'CMP-WA1');
      db.vehicles = db.vehicles.filter(v => v.name !== '__WA_CHILD__');
      view.cmpBar = prevCmpBar;
      ctx.m = prevCtxM;
      view.modelId = prevModelId;
      return { ok };
    });
    assert(renRes.ok, 'cascadeVehicleName 未完整同步 6 处引用');

    // 4. P0 指派补训 KP 下拉按学员岗位联动过滤
    const remRes = await page.evaluate(() => {
      newRemModal();
      const pSel = document.querySelector('.modal [data-rem-person-sel]');
      const kpSel = document.querySelector('.modal [data-rem-kp-sel]');
      const hint = document.querySelector('.modal #remKpHint');
      const opts = [...pSel.options].map(o => ({ val: o.value, pos: people[+o.value]?.[1] || '' }));
      const salesOpt = opts.find(o => o.pos === '零售顾问');
      const csOpt = opts.find(o => o.pos === '客服专员');
      let salesCnt = 0, csCnt = 0, salesTxt = '', csTxt = '';
      if (salesOpt) {
        pSel.value = salesOpt.val;
        pSel.dispatchEvent(new Event('change', { bubbles: true }));
        salesCnt = kpSel.options.length;
        salesTxt = hint?.textContent || '';
      }
      if (csOpt) {
        pSel.value = csOpt.val;
        pSel.dispatchEvent(new Event('change', { bubbles: true }));
        csCnt = kpSel.options.length;
        csTxt = hint?.textContent || '';
      }
      closeModal();
      return { hasBoth: !!(salesOpt && csOpt), salesCnt, csCnt, salesTxt, csTxt };
    });
    assert(remRes.salesCnt >= 1 && remRes.salesTxt.includes('零售顾问') && (!remRes.hasBoth || remRes.csTxt.includes('客服专员')), `指派补训 KP 岗位联动异常: ${JSON.stringify(remRes)}`);

    // 5. P0 删除版型页内二次确认 + 清理 cmpBar + 重新汇总价格
    const delTrimRes = await page.evaluate(() => {
      const vName = '__WA_TRIM_VEH__';
      const origBar = view.cmpBar;
      const veh = { name: vName, status: '预热草稿', priceManual: false, trims: [{ trim: '基础版', price: '20万' }, { trim: '高配版', price: '30万' }] };
      db.vehicles.push(veh);
      syncVehiclePriceRange(veh);
      const beforePrice = veh.priceRange;
      view.cmpBar = [...(view.cmpBar || []), { model: vName, trim: '高配版' }];
      delVehTrim(vName, '高配版', false);
      const modalOpened = !!document.querySelector('.modal [data-a="confirmDelVehTrim"]') && document.querySelector('.modal').innerText.includes('对比栏');
      const stillThere = veh.trims.length === 2;
      document.querySelector('.modal [data-a="confirmDelVehTrim"]')?.click();
      const deleted = veh.trims.length === 1 && veh.trims[0].trim === '基础版';
      const cmpBarCleaned = !(view.cmpBar || []).some(it => it.model === vName && it.trim === '高配版');
      const afterPrice = veh.priceRange;
      // 清理
      db.vehicles = db.vehicles.filter(v => v.name !== vName);
      view.cmpBar = origBar;
      syncVehicleRegistries();
      return { beforePrice, modalOpened, stillThere, deleted, cmpBarCleaned, afterPrice };
    });
    assert(delTrimRes.beforePrice === '20万 - 30万' && delTrimRes.modalOpened && delTrimRes.stillThere && delTrimRes.deleted && delTrimRes.cmpBarCleaned && delTrimRes.afterPrice === '20万', `删除版型二次确认/清理异常: ${JSON.stringify(delTrimRes)}`);

    // 6. P1 regionOfStore 诚实返回「未分配大区」+ 必签命中含非门店岗位人数
    const p1Res = await page.evaluate(() => {
      const rUnknown = regionOfStore('不存在的测试店XYZ');
      const rNoStore = regionOfStore('无固定门店');
      const rVirtual = regionOfStore('全国客服虚拟中心');
      openSignCreateModal();
      const form = document.querySelector('form[data-f="createSignoff"]');
      // 全选岗位以触发包含无固定门店人员
      form.querySelectorAll('input[name^="sp_"]').forEach(chk => { chk.checked = true; });
      const prev = signoffReachPreview(form);
      const firstChk = form.querySelector('input[name^="sp_"]');
      firstChk?.dispatchEvent(new Event('change', { bubbles: true }));
      const previewTxt = document.querySelector('#sgReachPreview')?.innerText || '';
      closeModal();
      return { rUnknown, rNoStore, rVirtual, noStoreCount: prev.noStoreCount, previewTxt };
    });
    assert(p1Res.rUnknown === '未分配大区' && p1Res.rNoStore === '未分配大区' && p1Res.rVirtual === '未分配大区' && p1Res.previewTxt.includes('实时预计命中') && (p1Res.noStoreCount === 0 || p1Res.previewTxt.includes('非门店岗位')), `regionOfStore 或必签非门店提示异常: ${JSON.stringify(p1Res)}`);

    // 7. P2 讲师暂停/资源停用 toast 提示受影响排期数 + beforeunload 条件
    const p2Res = await page.evaluate(() => {
      const origLecs = structuredClone(db.lecturers || []);
      const origRes = structuredClone(db.resources || []);
      const origSch = structuredClone(db.trainingSchedules || []);
      db.lecturers.push({ id: 'LEC-WA1', name: '测试讲师W', region: '华东', status: '可排期' });
      db.resources.push({ id: 'RES-WA1', name: '测试教室W', kind: 'classroom', region: '华东', store: '上海静安体验店', status: '可用' });
      db.trainingSchedules.push({ id: 'SCH-WA1', title: '在途排期W', region: '华东', startDate: '2026-12-28', endDate: '2026-12-29', lecturerId: 'LEC-WA1', resourceIds: ['RES-WA1'], status: '计划中' });
      toggleLecturerStatus('LEC-WA1');
      const lecToast = document.querySelector('#toast, .toast')?.textContent || '';
      saveResource({ id: 'RES-WA1', name: '测试教室W', kind: 'classroom', region: '华东', store: '上海静安体验店', status: '停用' });
      const resToast = document.querySelector('#toast, .toast')?.textContent || '';
      // 还原
      db.lecturers = origLecs;
      db.resources = origRes;
      db.trainingSchedules = origSch;
      // beforeunload 脏态判断
      const origDirty = dirty;
      dirty = true;
      const evDirty = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(evDirty);
      dirty = origDirty;
      return { lecToast, resToast, dirtyPrevented: evDirty.defaultPrevented };
    });
    assert(p2Res.lecToast.includes('影响 1 场在途排期') && p2Res.resToast.includes('影响 1 场在途排期') && p2Res.dirtyPrevented, `讲师/资源排期提示或 beforeunload 异常: ${JSON.stringify(p2Res)}`);

    await page.evaluate(() => { closeModal(); switchActor('hq'); nav('home'); });
    assert(errors.length === waErrBase, `WAVE-A 期间出现报错: ${errors.slice(waErrBase).join(' | ')}`);
    pass('WAVE-A', 'Item 37 Wave A 全 7 项端到端验证通过（多级选车/价格派生/改名级联/KP岗位联动/版型删前确认/大区与非门店诚实口径/排期影响与beforeunload）');
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => { closeModal(); switchActor('hq'); nav('home'); }).catch(() => {});
    fail('WAVE-A', 'Item 37 Wave A 全 7 项端到端验证', e.message);
  }

  // WAVE-BC: Item 38 独立整页编辑（情景演练/定向必签）+ 长下拉与勾选墙过滤 + 全站去工程黑话
  try {
    const wbcErrBase = errors.length;
    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. 情景演练独立整页（原 newDrillModal 入口跳转、AI 生成草稿、KB 筛选、← 返回、390px 零溢出）
    const drillPageRes = await page.evaluate(() => {
      switchActor('hq');
      nav('kp', { kpId: 'KP-P01', kpTab: 'drill', kpView: '' });
      newDrillModal('KP-P01');
      const isPage = view.p === 'kp' && view.kpView === 'drillEdit' && !document.querySelector('.modal');
      const hasGrid = !!document.querySelector('.drill-editor-grid');
      const hasKbFilter = !!document.querySelector('[data-k="kbSelectFilter"]');
      const hasBackBtn = !!document.querySelector('[data-a="drillEditorBack"]');
      handle('aiGenDrillScript', 'KP-P01');
      const filledTitle = document.querySelector('#drillEditorForm input[name="title"]')?.value || '';
      const kbSel = document.querySelector('#drillEditorForm select[name="kb"]');
      const totalKbOpts = kbSel ? kbSel.options.length : 0;
      const kbInp = document.querySelector('#drillEditorForm [data-k="kbSelectFilter"]');
      if (kbInp) { kbInp.value = 'KB-101'; kbInp.dispatchEvent(new Event('input', { bubbles: true })); }
      const visKbOpts = kbSel ? [...kbSel.options].filter(o => !o.hidden).length : 0;
      if (kbInp) { kbInp.value = ''; kbInp.dispatchEvent(new Event('input', { bubbles: true })); }
      return { isPage, hasGrid, hasKbFilter, hasBackBtn, filledTitle, totalKbOpts, visKbOpts };
    });
    assert(drillPageRes.isPage && drillPageRes.hasGrid && drillPageRes.hasKbFilter && drillPageRes.hasBackBtn, `情景演练独立整页结构异常: ${JSON.stringify(drillPageRes)}`);
    assert(!!drillPageRes.filledTitle && drillPageRes.visKbOpts > 0 && drillPageRes.visKbOpts <= drillPageRes.totalKbOpts, `情景演练 AI 草稿或 KB 过滤异常: ${JSON.stringify(drillPageRes)}`);
    await page.setViewportSize({ width: 390, height: 844 });
    const drill390 = await page.evaluate(() => ({ docW: document.documentElement.scrollWidth, winW: window.innerWidth }));
    assert(drill390.docW <= drill390.winW + 1, `情景演练独立整页 390px 横向溢出: ${drill390.docW} > ${drill390.winW}`);
    await page.click('[data-a="drillEditorBack"]');
    const drillBackOk = await page.evaluate(() => view.p === 'kp' && view.kpView !== 'drillEdit');
    assert(drillBackOk, '情景演练独立整页点击返回未回到原知识点视图');
    await page.setViewportSize({ width: 1440, height: 900 });

    // 2. 定向必签创建独立整页（零嵌套滚动 sg-create-scroll、实时命中预览、← 返回必签管理、390px 零溢出）
    const signPageRes = await page.evaluate(() => {
      switchActor('hq');
      nav('signoff');
      openSignCreateModal();
      const isPage = view.p === 'signoff' && view.signView === 'create' && !document.querySelector('.modal');
      const hasNestedScroll = !!document.querySelector('.sg-create-scroll');
      const hasAside = !!document.querySelector('.sg-create-aside #sgReachPreview');
      const hasBackBtn = !!document.querySelector('[data-a="signCreateBack"]');
      const reachTxt = document.querySelector('#sgReachPreview')?.innerText || '';
      return { isPage, hasNestedScroll, hasAside, hasBackBtn, reachTxt };
    });
    assert(signPageRes.isPage && !signPageRes.hasNestedScroll && signPageRes.hasAside && signPageRes.hasBackBtn && signPageRes.reachTxt.includes('实时预计命中'), `定向必签独立整页异常: ${JSON.stringify(signPageRes)}`);
    await page.setViewportSize({ width: 390, height: 844 });
    const sign390 = await page.evaluate(() => ({ docW: document.documentElement.scrollWidth, winW: window.innerWidth }));
    assert(sign390.docW <= sign390.winW + 1, `定向必签独立整页 390px 横向溢出: ${sign390.docW} > ${sign390.winW}`);
    await page.click('[data-a="signCreateBack"]');
    const signBackOk = await page.evaluate(() => view.p === 'signoff' && view.signView !== 'create');
    assert(signBackOk, '定向必签独立整页点击返回未回到必签管理');
    await page.setViewportSize({ width: 1440, height: 900 });

    // 3. audit-quickfix 复用级联车型选择器 + roi_plan 资源/KP 过滤 + corpus_diag 员工/KP 过滤
    const pickerRes = await page.evaluate(() => {
      switchActor('hq');
      // roi_plan 排期表单资源搜索过滤
      nav('projects', { sub: 'resources', resTab: 'plan' });
      handle('planNewSchedule', '');
      const schResFilter = !!document.querySelector('#planScheduleForm [data-k="roiCheckFilter"]');
      const schStoreFilter = !!document.querySelector('#planScheduleForm [data-k="roiOptFilter"][data-target="store"]');
      // roi_plan 讲师表单 KP 搜索过滤
      nav('projects', { sub: 'resources', resTab: 'lecturers' });
      handle('lecNew', '');
      const lecKpFilter = !!document.querySelector('form[data-f="saveLecturer"] [data-k="roiCheckFilter"]');
      const kpFilterInp = document.querySelector('form[data-f="saveLecturer"] [data-k="roiCheckFilter"]');
      if (kpFilterInp) { kpFilterInp.value = 'KP-P01'; kpFilterInp.dispatchEvent(new Event('input', { bubbles: true })); }
      const visKpChk = [...document.querySelectorAll('form[data-f="saveLecturer"] .roi-check-item')].filter(el => !el.hidden).length;
      if (kpFilterInp) { kpFilterInp.value = ''; kpFilterInp.dispatchEvent(new Event('input', { bubbles: true })); }
      // corpus_diag 员工/KP 搜索过滤
      nav('stats', { statSub: 'person', corpusIngestOpen: true });
      const corpusFilters = document.querySelectorAll('.corpus-ingest-form [data-k="corpusOptFilter"]').length;
      // audit-quickfix 级联车型选择器
      const pendDoc = db.review.find(d => d.status === '待审核');
      let hasAqCas = true;
      if (pendDoc) {
        audit(pendDoc.id);
        hasAqCas = !!document.querySelector('.modal .audit-quickfix [data-cas-id="aqCars"]');
        closeModal();
      }
      return { schResFilter, schStoreFilter, lecKpFilter, visKpChk, corpusFilters, hasAqCas };
    });
    assert(pickerRes.schResFilter && pickerRes.schStoreFilter && pickerRes.lecKpFilter && pickerRes.visKpChk > 0 && pickerRes.corpusFilters >= 2 && pickerRes.hasAqCas, `Wave B 搜索/级联组件异常: ${JSON.stringify(pickerRes)}`);
    assert(await page.evaluate(() => { const p = db.review.find(d => d.status === '待审核'); if (!p) return true; audit(p.id); const h = document.querySelector('#cas_aqCars')?.innerHTML || ''; closeModal(); return h.includes('车系分类') && h.includes('适用车型') && !h.includes('岗位分组') && !h.includes('具体岗位'); }), 'aqCars 级联选择器不应显示岗位表头');

    // 4. Wave C 全站业务可见 UI 扫描：零 '演示槽位'、零 'excluded'、零 '解析并导入 JSON' / '查看结构化 JSON'
    const jargonRes = await page.evaluate(() => {
      const checks = [];
      const scan = (label) => {
        const txt = document.body.innerText || '';
        const bad = ['演示槽位', '解析并导入 JSON', '查看结构化 JSON', '复制 JSON', '同构外部 JSON'].filter(w => txt.includes(w));
        if (bad.length) checks.push({ label, bad });
      };
      nav('stats', { statSub: 'roi', roiTab: 'topic' }); scan('roi-topic');
      nav('stats', { statSub: 'roi', roiTab: 'slots' }); scan('roi-slots');
      nav('stats', { statSub: 'person', corpusIngestOpen: true }); scan('stats-corpus');
      const corpusTxt = document.querySelector('.corpus-ingest-panel')?.innerText || '';
      if (corpusTxt.includes('excluded')) checks.push({ label: 'corpus-ingest', bad: ['excluded'] });
      nav('detail', { id: 101 }); scan('doc-detail');
      return checks;
    });
    assert(jargonRes.length === 0, `Wave C 仍残留工程黑话: ${JSON.stringify(jargonRes)}`);

    await page.evaluate(() => { closeModal(); switchActor('hq'); nav('home'); });
    assert(errors.length === wbcErrBase, `WAVE-BC 期间出现报错: ${errors.slice(wbcErrBase).join(' | ')}`);
    pass('WAVE-BC', 'Item 38 Wave B+C 全量验证通过（情景演练/定向必签独立整页+390px零溢出+搜索/级联收口+全站去工程黑话）');
  } catch (e) {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate(() => { closeModal(); switchActor('hq'); nav('home'); }).catch(() => {});
    fail('WAVE-BC', 'Item 38 Wave B+C 全量验证', e.message);
  }

  // PIM-PHASE1: Item 40 Phase 1 · 自家车型单一真值源 + series|trim 双层版型化 + 竞品/抽取止血
  let pimBackup = null;
  try {
    const pimErrBase = errors.length;
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => { closeModal(); switchActor('hq'); nav('home'); });
    pimBackup = await page.evaluate(() => JSON.stringify({
      vehicles: db.vehicles,
      competitors: db.competitors,
      _item23Seeded: db._item23Seeded
    }));

    // 1. 种子单一真值 + scope 模型 + 锚点/迁移 + 竞品映射/抽取止血
    const pimData = await page.evaluate(() => {
      ensureVehicles();
      const cat = DEFAULT_COMMODITY_CATALOG || [];
      const norm = v => String(v ?? '').trim();
      const conflicts = [];
      const compareVeh = (v, label) => {
        const c = cat.find(x => x.name === v.name);
        if (!c) { conflicts.push(`${label}/${v.name}: 无中台真值`); return; }
        (c.trims || []).forEach(ct => {
          const vt = (v.trims || []).find(t => (t.trim || t.name) === (ct.trim || ct.name));
          if (!vt) { conflicts.push(`${label}/${v.name}/${ct.trim}: 缺版型`); return; }
          ['price', 'cltc', 'fuelCons'].forEach(k => {
            const a = norm(vt[k]);
            const b = norm(ct[k]);
            if (a !== b) conflicts.push(`${label}/${v.name}/${ct.trim}/${k}: ${a || '（空）'} vs ${b || '（空）'}`);
          });
        });
      };
      ['新一代 SU7', 'YU7', 'SU7 Ultra', '第一代 SU7'].forEach(n => {
        const dv = (DEFAULT_VEHICLES || []).find(x => x.name === n);
        const dbv = (db.vehicles || []).find(x => x.name === n);
        if (dv) compareVeh(dv, 'DEFAULT_VEHICLES');
        if (dbv) compareVeh(dbv, 'db');
      });
      const erev = (db.vehicles || []).find(x => x.name === '大型增程 SUV（示范）');
      if (erev) compareVeh(erev, 'db');
      const su7 = (db.vehicles || []).find(x => x.name === '新一代 SU7');
      const ultra = (db.vehicles || []).find(x => x.name === 'SU7 Ultra');
      const yu7 = (db.vehicles || []).find(x => x.name === 'YU7');
      const gen1 = (db.vehicles || []).find(x => x.name === '第一代 SU7');

      const anchorChecks = ['新一代 SU7', 'YU7', 'SU7 Ultra', '大型增程 SUV（示范）'].map(n => {
        const v = (db.vehicles || []).find(x => x.name === n);
        const names = (v?.trims || []).map(t => t.trim);
        return { n, anchor: v?.anchorTrim || '', valid: !!v && isAnchorTrimValid(v), inNames: names.includes(v?.anchorTrim) };
      });
      const gen1Check = {
        trimsNoPrice: !!gen1 && gen1.trims.every(t => !String(t.price || '').trim()),
        rangeNoStatus: !!gen1 && !String(gen1.priceRange || '').includes('已停售'),
        trimStatusStopped: !!gen1 && gen1.trims.every(t => t.trimStatus === '停售'),
        catalogNoStatus: !String((cat.find(x => x.name === '第一代 SU7')?.priceRange) || '').includes('已停售')
      };
      const erevEvSummary = erev ? summarizeTrimFieldSeries(erev, 'ev_range_cltc', { key: 'ev_range_cltc', unit: 'km' }) : '';
      const erevCheck = {
        fuelAll59: !!erev && erev.trims.every(t => t.fuelCons === '5.9 L/100km（WLTC 亏电）') && String(erev.tplFieldValues?.deficit_fuel?.value || '').startsWith('5.9'),
        no58: !!erev && !JSON.stringify(erev).includes('5.8'),
        cltcPerTrim: !!erev && erev.trims.some(t => t.cltc === '320 km（纯电）') && erev.trims.some(t => t.cltc === '360 km（纯电）'),
        evSummary: erevEvSummary.includes('320') && erevEvSummary.includes('360')
      };
      const blob = JSON.stringify({ v: db.vehicles, c: cat });
      const dirtyPatterns = ['800V（Max）', '400V / 准高压平台', '前排标配 / 后排选配', '碳陶瓷制动盘 / 固定式大尾翼', '678 / 1758', '520 / 1890', '5.8 L/100km', '待公布（参考', '已停售（保有维护）'];
      const dirtyFound = dirtyPatterns.filter(s => blob.includes(s));
      const doubleKeys = [];
      cat.forEach(spu => (spu.trims || []).forEach(t => ['pureElecCltc', 'fuelConsumption', 'cltcRange'].forEach(k => {
        if (Object.prototype.hasOwnProperty.call(t, k)) doubleKeys.push(`${spu.name}/${t.trim}/${k}`);
      })));
      const su7Tpl = su7?.tplFieldValues || {};
      const yu7Tpl = yu7?.tplFieldValues || {};
      const ultraTpl = ultra?.tplFieldValues || {};
      const splitClean = {
        trunkSplit: yu7Tpl.trunk_vol_std?.value === '678' && yu7Tpl.trunk_vol_folded?.value === '1758' && !yu7Tpl.trunk_vol,
        comfortSplit: yu7Tpl.comfort_zero_gravity?.value === '选配' && yu7Tpl.comfort_fridge?.value === '选配' && !yu7Tpl.comfort_opts,
        aeroSplit: ultraTpl.aero_brake?.value === '标配' && ultraTpl.aero_wing?.value === '选装' && !String(ultraTpl.aero_brake?.value || '').includes('/'),
        seatClean: !String(su7?.customFields?.find(cf => cf.label === '座椅通风按摩')?.value || '').includes('/')
          && !String(ultra?.customFields?.find(cf => cf.label === '座椅通风按摩')?.value || '').includes('Alcantara')
      };
      const bevCols = (DEFAULT_VEHICLE_TEMPLATES[0].trimColumns || []);
      const missingCols = ['price', 'trimStatus', 'voltage', 'fast_charge_10_80', 'cold_range_retention', 'adas', 'chassis', 'seatVent'].filter(k => !bevCols.some(c => c.key === k));
      const allColsTrim = bevCols.every(c => c.scope === 'trim');
      const l2Fields = ensureVehicleFieldTemplates().flatMap(g => (g.fields || []).map(f => ({ gid: g.id, ...f })));
      const l2MissingScope = l2Fields.filter(f => f.scope !== 'series' && f.scope !== 'trim').map(f => `${f.gid}:${f.key}`);
      const l2TrimKeys = l2Fields.filter(f => f.scope === 'trim').map(f => f.key);
      const scopeCompat = fieldScopeOf({ key: 'hv_platform' }) === 'trim' && fieldScopeOf({ key: 'gen' }) === 'series' && fieldScopeOf({ key: 'legacy_custom_field' }) === 'series';
      const tplModulesScopeOk = (DEFAULT_VEHICLE_TEMPLATES || []).every(t => (t.modules || []).every(m => (m.fields || []).every(f => f.scope === 'series' || f.scope === 'trim')));
      const c1 = compareSpecOf('cmp:CMP-01');
      const cmp4 = allCompetitors().find(c => c.id === 'CMP-04');
      const oldSt = cmp4.status;
      cmp4.status = 'online';
      const c4 = compareSpecOf('cmp:CMP-04');
      cmp4.status = oldSt;
      const manualProbe = { id: 'CMP-MANUAL-PROBE', brand: '测试', name: '手工竞品', trim: '', powerType: 'bev', priceRange: '20 万', specs: { cltc: '500 km', charge: '800V 快充', cockpit: '基础座舱', adas: '基础辅助驾驶', space: '4700×1800×1450mm' }, stdFields: {}, targetVehicles: ['新一代 SU7'], prosUs: [], prosThem: [], objections: [], redline: '', collectedAt: '2026-12-20', freshDays: 30, status: 'online', reviewStatus: 'confirmed' };
      db.competitors.push(manualProbe);
      const manualSpec = compareSpecOf('cmp:CMP-MANUAL-PROBE');
      db.competitors.pop();
      const compFix = {
        c1AnchorFallback: c1.trimName === '长续航全轮驱动版' && c1.drive === '双电机四驱' && c1.battery === '78.4 kWh 电池包' && c1.charge === '400V 快充（峰值约 250 kW）',
        c1DriveNotCharge: c1.drive !== '400V 快充' && c1.charge === '400V 快充（峰值约 250 kW）',
        c1BatteryNotCharge: c1.battery !== '400V 快充' && c1.battery === '78.4 kWh 电池包',
        c4AnchorFallback: c4.trimName === 'Ultra 智驾版' && c4.drive === '双电机四驱增程' && c4.battery === '42 kWh 电池包' && c4.cltc === '240 km' && c4.charge === '增程可油可电 · 直流快充（30%-80% 约 20 分钟）',
        c4DriveNotCharge: c4.drive !== '增程可油可电 · 直流快充（30%-80% 约 20 分钟）' && c4.charge === '增程可油可电 · 直流快充（30%-80% 约 20 分钟）',
        c4CombHonest: c4.combCltc === '1350 km' && c4.fuelCons === '6.8 L/100km（WLTC 亏电）',
        manualNoTrimHonest: manualSpec.drive === '待补充' && manualSpec.battery === '待补充' && manualSpec.charge === '800V 快充' && manualSpec.drive !== manualSpec.charge
      };
      const aiP7 = buildAiUnionExtraction({ brand: '小鹏', name: 'P7+', specs: {} }, ['新一代 SU7']);
      const fastRow = aiP7.unionRows.find(r => r.key === 'fast_charge_10_80');
      const aiFastOk = !!fastRow && fastRow.aiCaliber === '10%-80%' && fastRow.value === '待核实' && !JSON.stringify(aiP7.unionRows).includes('30%-80%');
      const tmpVeh = { fieldOverrides: { priceRange: { value: '22.00万', masterVal: '21.59万 - 29.99万' } } };
      ensureVehicleLayerFields(tmpVeh);
      const ovLegacy = tmpVeh.fieldOverrides.priceRange.originalMasterVal === '21.59万 - 29.99万' && !('masterVal' in tmpVeh.fieldOverrides.priceRange);

      const oldWs = {
        schemaVersion: 8,
        vehicles: [{
          name: '新一代 SU7', catalogStatus: '在售',
          customFields: [{ id: 'cf-old', label: '座椅通风按摩', value: '前排标配 / 后排选配' }],
          tplFieldValues: {
            hv_platform: { value: '800V 碳化硅高压平台（Max）/ 400V（标准/Pro）' },
            trunk_vol: { value: '678 / 1758', unit: 'L' },
            comfort_opts: { value: '零重力座椅 / 车载冷暖箱（选装）' }
          },
          trims: [
            { trim: '标准版', voltage: '400V / 准高压平台', price: '待公布（参考 35 万级）' },
            { trim: 'Pro', price: '24.59 万', voltage: '400V / 准高压平台' }
          ]
        }],
        competitors: [], docs: [], kps: [], classes: [], dicts: {}
      };
      syncDictDefaults(oldWs);
      const ow = oldWs.vehicles[0];
      const oldMig = {
        flag: oldWs._modelPhase1Migrated === true,
        trimsKept: ow.trims.length === 2,
        placeholderFilled: ow.trims[0].price === '21.59 万',
        manualPriceKept: ow.trims[1].price === '24.59 万',
        voltageClean: ow.trims.every(t => t.voltage === '400V 准高压平台'),
        anchorValid: isAnchorTrimValid(ow),
        hvClean: !String(ow.tplFieldValues.hv_platform.value).includes('（Max）'),
        trunkSplit: ow.tplFieldValues.trunk_vol_std?.value === '678' && ow.tplFieldValues.trunk_vol_folded?.value === '1758' && !ow.tplFieldValues.trunk_vol,
        comfortSplit: !!ow.tplFieldValues.comfort_zero_gravity && !!ow.tplFieldValues.comfort_fridge && !ow.tplFieldValues.comfort_opts,
        seatClean: ow.customFields.find(cf => cf.label === '座椅通风按摩')?.value === '前排标配'
      };
      ow.trims[1].price = '99.99 万';
      syncDictDefaults(oldWs);
      const oldMigIdempotent = ow.trims[1].price === '99.99 万' && oldWs.vehicles.length === 1 && ow.trims.length === 2;
      return {
        conflicts, anchorChecks, gen1Check, erevCheck, dirtyFound, doubleKeys, splitClean,
        missingCols, allColsTrim, l2MissingScope,
        l2TrimHas: ['hv_platform', 'fast_charge_10_80', 'cold_range_retention', 'ev_range_cltc', 'deficit_fuel'].every(k => l2TrimKeys.includes(k)),
        scopeCompat, tplModulesScopeOk, compFix, aiFastOk, ovLegacy, oldMig, oldMigIdempotent
      };
    });
    assert(pimData.conflicts.length === 0, `自家车型与中台目录存在字段冲突: ${JSON.stringify(pimData.conflicts)}`);
    assert(pimData.anchorChecks.every(a => a.valid && a.inNames), `4 个自家主力锚点必须命中真实版型名: ${JSON.stringify(pimData.anchorChecks)}`);
    assert(pimData.gen1Check.trimsNoPrice && pimData.gen1Check.rangeNoStatus && pimData.gen1Check.trimStatusStopped && pimData.gen1Check.catalogNoStatus, `停售老款第一代 SU7 仍存在假价格或状态文本: ${JSON.stringify(pimData.gen1Check)}`);
    assert(pimData.erevCheck.fuelAll59 && pimData.erevCheck.no58 && pimData.erevCheck.cltcPerTrim && pimData.erevCheck.evSummary, `增程示范车亏电油耗/纯电续航未统一或未分版型: ${JSON.stringify(pimData.erevCheck)}`);
    assert(pimData.dirtyFound.length === 0, `仍存在脏拼接/旧错值: ${JSON.stringify(pimData.dirtyFound)}`);
    assert(pimData.doubleKeys.length === 0, `商品中台仍有冗余双键: ${JSON.stringify(pimData.doubleKeys)}`);
    assert(pimData.splitClean.trunkSplit && pimData.splitClean.comfortSplit && pimData.splitClean.aeroSplit && pimData.splitClean.seatClean, `L2/L3 斜杠括号字段未拆清: ${JSON.stringify(pimData.splitClean)}`);
    assert(pimData.missingCols.length === 0 && pimData.allColsTrim && pimData.l2MissingScope.length === 0 && pimData.l2TrimHas && pimData.scopeCompat && pimData.tplModulesScopeOk, `scope 模型未在模板/字段模板生效: ${JSON.stringify({ missingCols: pimData.missingCols, allColsTrim: pimData.allColsTrim, l2MissingScope: pimData.l2MissingScope, l2TrimHas: pimData.l2TrimHas, scopeCompat: pimData.scopeCompat, tplModulesScopeOk: pimData.tplModulesScopeOk })}`);
    assert(Object.values(pimData.compFix).every(Boolean), `compareSpecOf 竞品字段错映未修复: ${JSON.stringify(pimData.compFix)}`);
    assert(pimData.aiFastOk, 'buildAiUnionExtraction 的 fast_charge_10_80 口径仍错位');
    assert(pimData.ovLegacy, 'L1 fieldOverrides 旧 masterVal 未迁移为 originalMasterVal');
    assert(Object.values(pimData.oldMig).every(Boolean), `旧工作区 Phase1 迁移异常: ${JSON.stringify(pimData.oldMig)}`);
    assert(pimData.oldMigIdempotent, '旧工作区 Phase1 迁移不具备幂等性（二次迁移覆盖了人工编辑价格）');

    // 2. 详情页车系共性条 + 置顶单版型价/状态 + 差异列 + 无脏拼接
    const pimDetail = await page.evaluate(() => {
      closeModal();
      view.vehDiffOnly = false;
      view.vehSpecOpen = {};
      switchActor('sales');
      nav('models', { modelId: '新一代 SU7', vehTab: 'spec' });
      const mainEl = document.querySelector('main');
      const seriesBand = document.querySelector('.veh-series-band');
      const seriesTxt = seriesBand?.innerText || '';
      const rows = [...document.querySelectorAll('.vtm-table tbody tr:not(.vtm-group-row)')];
      const labels = rows.map(tr => (tr.querySelector('th')?.innerText || '').replace(/\s+/g, ' ').trim());
      const rowCells = lbl => {
        const tr = rows.find(r => (r.querySelector('th')?.innerText || '').includes(lbl));
        return tr ? [...tr.querySelectorAll('td')].map(td => td.innerText.replace(/\s+/g, ' ').trim()) : [];
      };
      const headTxts = [...document.querySelectorAll('.vtm-head-col')].map(el => el.innerText.replace(/\s+/g, ' ').trim());
      const mainTxt = mainEl?.innerText || '';
      return {
        hasSeriesBand: !!seriesBand && seriesTxt.includes('车系共性') && seriesTxt.includes('指导价区间')
          && seriesTxt.includes('21.59万 - 29.99万') && seriesTxt.includes('2026 款（第二代）')
          && seriesTxt.includes('纯电轿车') && seriesTxt.includes('2026 年 3 月'),
        hasTrimBand: seriesTxt.includes('按版型配置'),
        headTxts,
        firstTwo: labels.slice(0, 2),
        rowLabels: labels,
        price: rowCells('官方指导价'),
        voltage: rowCells('高压平台架构'),
        fast: rowCells('10%-80% 快充时长'),
        cold: rowCells('低温续航保持率'),
        seat: rowCells('座椅通风按摩'),
        adas: rowCells('智驾硬件平台'),
        chassis: rowCells('底盘与悬架配置'),
        dirty: ['800V（Max）', '400V / 准高压平台', '前排标配 / 后排选配', '800V（Max）/ 400V'].some(s => mainTxt.includes(s))
      };
    });
    assert(pimDetail.hasSeriesBand && pimDetail.hasTrimBand, `详情页缺少车系共性/按版型配置分层展示: ${JSON.stringify({ hasSeriesBand: pimDetail.hasSeriesBand, hasTrimBand: pimDetail.hasTrimBand })}`);
    assert(pimDetail.headTxts.length === 3
      && pimDetail.headTxts[0].includes('21.59 万') && pimDetail.headTxts[0].includes('在售')
      && pimDetail.headTxts[1].includes('24.59 万') && pimDetail.headTxts[1].includes('在售')
      && pimDetail.headTxts[2].includes('29.99 万') && pimDetail.headTxts[2].includes('在售'), `版型矩阵表头未显示单版型价与状态微标: ${JSON.stringify(pimDetail.headTxts)}`);
    assert(pimDetail.firstTwo[0].includes('官方指导价') && pimDetail.firstTwo[1].includes('销售状态'), `版型矩阵未置顶官方指导价与销售状态: ${JSON.stringify(pimDetail.firstTwo)}`);
    assert(['高压平台架构', '10%-80% 快充时长', '低温续航保持率', '智驾硬件平台', '底盘与悬架配置', '座椅通风按摩'].every(l => pimDetail.rowLabels.some(x => x.includes(l))), `版型矩阵缺少关键差异列: ${JSON.stringify(pimDetail.rowLabels)}`);
    assert(JSON.stringify(pimDetail.price) === JSON.stringify(['21.59 万', '24.59 万', '29.99 万']), `矩阵单版型价格异常: ${JSON.stringify(pimDetail.price)}`);
    assert(JSON.stringify(pimDetail.voltage) === JSON.stringify(['400V 准高压平台', '400V 准高压平台', '800V 碳化硅高压平台']), `矩阵单版型电压异常: ${JSON.stringify(pimDetail.voltage)}`);
    assert(pimDetail.fast[0].includes('25 分钟') && pimDetail.fast[1].includes('25 分钟') && pimDetail.fast[2].includes('15 分钟'), `矩阵单版型快充异常: ${JSON.stringify(pimDetail.fast)}`);
    assert(pimDetail.cold.length === 3 && pimDetail.cold[0].includes('71%') && pimDetail.cold[2].includes('70%'), `矩阵低温续航保持率异常: ${JSON.stringify(pimDetail.cold)}`);
    assert(pimDetail.seat.length === 3 && pimDetail.seat.every(v => v.includes('前排标配')), `矩阵座椅通风按摩口径异常: ${JSON.stringify(pimDetail.seat)}`);
    assert(pimDetail.adas[0].includes('基础智驾硬件平台') && pimDetail.adas[1].includes('高阶智驾硬件') && pimDetail.adas[2].includes('高阶智驾硬件'), `矩阵智驾值异常: ${JSON.stringify(pimDetail.adas)}`);
    assert(pimDetail.chassis[0].includes('均衡运动底盘调校') && pimDetail.chassis[2].includes('空气弹簧 + CDC 阻尼'), `矩阵底盘值异常: ${JSON.stringify(pimDetail.chassis)}`);
    assert(!pimDetail.dirty, '详情页仍存在斜杠/括号脏拼接文本');

    // 3. 全系默认值 + 单版型差异覆写（Pro 清空独立值回退全系默认；L2 保存可一键应用全系）
    const pimDefault = await page.evaluate(() => {
      closeModal();
      switchActor('hq');
      const su7 = vehRecordByName('新一代 SU7');
      ensureVehicleLayerFields(su7);
      const pro = su7.trims.find(t => t.trim === 'Pro');
      const oldVolt = pro.voltage;
      const oldDef = JSON.stringify(su7.tplFieldValues.hv_platform);
      const oldTpl = JSON.stringify(su7.tplFieldValues);
      const oldTrims = JSON.stringify(su7.trims);
      su7.tplFieldValues.hv_platform = { ...(su7.tplFieldValues.hv_platform || {}), value: '420V 测试默认平台', unit: '', caliber: '标称电压', visibility: 'public', ttlDays: 180, source: 'manual', updatedAt: today(), scope: 'trim' };
      delete pro.voltage;
      syncVehicleRegistries();
      switchActor('sales');
      view.vehDiffOnly = false;
      nav('models', { modelId: '新一代 SU7', vehTab: 'spec' });
      const rows = [...document.querySelectorAll('.vtm-table tbody tr:not(.vtm-group-row)')];
      const tr = rows.find(r => (r.querySelector('th')?.innerText || '').includes('高压平台架构'));
      const cells = [...(tr?.querySelectorAll('td') || [])].map(td => td.innerText.replace(/\s+/g, ' ').trim());
      const defaultWorked = cells[0] === '400V 准高压平台' && cells[1] === '420V 测试默认平台' && cells[2] === '800V 碳化硅高压平台';
      switchActor('hq');
      nav('vehAdmin', { modelId: '新一代 SU7', vehEditMode: false, vehTab: 'spec' });
      const layerTxt = document.querySelector('.vf-layers-card')?.innerText || '';
      const summaryWorked = layerTxt.includes('按版型配置') && layerTxt.includes('420V 测试默认平台') && layerTxt.includes('800V 碳化硅高压平台');
      // 恢复单版型覆写后，验证 L2「同时应用到全部版型」写回所有 trims 与全系默认
      su7.tplFieldValues = JSON.parse(oldTpl);
      su7.trims = JSON.parse(oldTrims);
      saveL2FieldVal({ carName: '新一代 SU7', fieldKey: 'hv_platform', value: '450V 测试全系平台', unit: '', caliber: '标称电压', visibility: 'public', applyAll: '1' });
      const l2ApplyAll = su7.trims.every(t => t.voltage === '450V 测试全系平台') && su7.tplFieldValues.hv_platform.value === '450V 测试全系平台';
      // 恢复现场
      su7.tplFieldValues = JSON.parse(oldTpl);
      su7.trims = JSON.parse(oldTrims);
      syncVehicleRegistries();
      save();
      return { defaultWorked, summaryWorked, l2ApplyAll, cells };
    });
    assert(pimDefault.defaultWorked, `全系默认值 + 单版型覆写解析异常: ${JSON.stringify(pimDefault.cells)}`);
    assert(pimDefault.summaryWorked, 'L2 面板未展示按版型聚合后的差异值');
    assert(pimDefault.l2ApplyAll, 'L2 版型字段保存「同时应用到全部版型」未写回所有版型');

    // 4. 维护模式：行内改价刷新车系区间 + 应用到全系版型 + 新增版型弹窗补齐字段
    await page.evaluate(() => {
      closeModal();
      switchActor('hq');
      view.vehMasterUnlocked = true;
      nav('vehAdmin', { modelId: '新一代 SU7', vehEditMode: true, vehTab: 'spec' });
    });
    const editInfo = await page.evaluate(() => ({
      priceInput: !!document.querySelector('input[data-veh-cell="新一代 SU7|标准版|price"]'),
      applyBtns: document.querySelectorAll('[data-a="vehApplyTrimFieldAll"]').length,
      hasApplyText: (document.querySelector('.vtm-table')?.innerText || '').includes('应用到全系版型'),
      headPrices: [...document.querySelectorAll('.vtm-head-price')].map(x => x.innerText.trim()),
      headTags: [...document.querySelectorAll('.vtm-head-col')].map(el => [...el.querySelectorAll('.tag')].map(t => t.innerText.trim()))
    }));
    assert(editInfo.priceInput && editInfo.applyBtns > 0 && editInfo.hasApplyText, `维护模式缺少行内改价或「应用到全系版型」快捷动作: ${JSON.stringify(editInfo)}`);
    assert(editInfo.headPrices.includes('21.59 万') && editInfo.headPrices.includes('24.59 万') && editInfo.headPrices.includes('29.99 万') && editInfo.headTags.every(ts => ts.includes('在售')), `维护模式表头价格/状态微标异常: ${JSON.stringify(editInfo)}`);

    await page.evaluate(() => { document.querySelector('[data-a="vehApplyTrimFieldAll"][data-v="新一代 SU7|Max|fast_charge_10_80"]')?.click(); });
    const applyAllRes = await page.evaluate(() => {
      const { target } = vehWorkObj('新一代 SU7');
      return { vals: (target?.trims || []).map(t => t.fast_charge_10_80), def: target?.tplFieldValues?.fast_charge_10_80?.value };
    });
    assert(applyAllRes.vals.length === 3 && applyAllRes.vals.every(v => v === '15 分钟') && applyAllRes.def === '15 分钟', `应用到全系版型未同步写回所有版型与全系默认: ${JSON.stringify(applyAllRes)}`);

    await page.evaluate(() => {
      const inp = document.querySelector('input[data-veh-cell="新一代 SU7|标准版|price"]');
      inp.value = '20.99 万';
      inp.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const inlinePriceRes = await page.evaluate(() => {
      const { target } = vehWorkObj('新一代 SU7');
      return {
        price: target?.trims?.find(t => t.trim === '标准版')?.price,
        range: target?.priceRange,
        seriesTxt: document.querySelector('.veh-series-price')?.innerText || '',
        head: document.querySelector('.vtm-head-price')?.innerText || ''
      };
    });
    assert(inlinePriceRes.price === '20.99 万' && String(inlinePriceRes.range).includes('20.99万 - 29.99万')
      && inlinePriceRes.seriesTxt.includes('20.99万 - 29.99万') && inlinePriceRes.head.includes('20.99 万'), `行内改价后车系汇总价未实时刷新: ${JSON.stringify(inlinePriceRes)}`);

    await page.evaluate(() => openAddTrimModal('新一代 SU7'));
    const modalFields = await page.evaluate(() => [...document.querySelectorAll('form[data-f="addVehTrim"] input, form[data-f="addVehTrim"] select')].map(i => i.name));
    for (const n of ['col_price', 'col_trimStatus', 'col_voltage', 'col_fast_charge_10_80', 'col_chassis', 'col_adas', 'col_optImpact', 'col_seatVent']) {
      assert(modalFields.includes(n), `新增版型弹窗缺少字段: ${n}（实际 ${JSON.stringify(modalFields)}）`);
    }
    await page.fill('form[data-f="addVehTrim"] input[name="trim"]', 'PIM 测试版');
    await page.fill('form[data-f="addVehTrim"] input[name="col_price"]', '35.99 万');
    await page.selectOption('form[data-f="addVehTrim"] select[name="col_trimStatus"]', '在售');
    await page.fill('form[data-f="addVehTrim"] input[name="col_voltage"]', '800V 碳化硅高压平台');
    await page.fill('form[data-f="addVehTrim"] input[name="col_fast_charge_10_80"]', '14 分钟');
    await page.fill('form[data-f="addVehTrim"] input[name="col_chassis"]', '双腔空气悬架');
    await page.fill('form[data-f="addVehTrim"] input[name="col_adas"]', '高阶智驾硬件');
    await page.fill('form[data-f="addVehTrim"] input[name="col_optImpact"]', '选装影响测试');
    await page.fill('form[data-f="addVehTrim"] input[name="col_seatVent"]', '前排标配');
    await page.click('form[data-f="addVehTrim"] button.primary');
    await page.waitForTimeout(100);
    const addTrimRes = await page.evaluate(() => {
      const { target } = vehWorkObj('新一代 SU7');
      const nt = (target?.trims || []).find(t => t.trim === 'PIM 测试版');
      return {
        found: !!nt, price: nt?.price, trimStatus: nt?.trimStatus, voltage: nt?.voltage,
        fast: nt?.fast_charge_10_80, chassis: nt?.chassis, adas: nt?.adas, seat: nt?.seatVent, opt: nt?.optImpact,
        range: target?.priceRange,
        seriesTxt: document.querySelector('.veh-series-price')?.innerText || ''
      };
    });
    assert(addTrimRes.found && addTrimRes.price === '35.99 万' && addTrimRes.trimStatus === '在售'
      && addTrimRes.voltage === '800V 碳化硅高压平台' && addTrimRes.fast === '14 分钟'
      && addTrimRes.chassis === '双腔空气悬架' && addTrimRes.adas === '高阶智驾硬件'
      && addTrimRes.seat === '前排标配' && addTrimRes.opt === '选装影响测试',
      `新增版型字段未完整落库: ${JSON.stringify(addTrimRes)}`);
    assert(String(addTrimRes.range).includes('20.99万 - 35.99万') && addTrimRes.seriesTxt.includes('20.99万 - 35.99万'), `新增版型后车系指导价区间未自动刷新: ${JSON.stringify(addTrimRes)}`);

    // 5. 模板配置中心 vehTplMgr 暴露归属层级 scope
    const pimScopeUi = await page.evaluate(() => {
      closeModal();
      switchActor('hq');
      nav('vehTplMgr', { tplGrpId: 'grp-bev', tplEditKey: 'hv_platform' });
      const mgrTxt = document.querySelector('main')?.innerText || '';
      const sel = document.querySelector('form[data-f="editFieldTplRow"] select[name="scope"]');
      nav('kbConfig', { kbCfgSub: 'vehTpl' });
      const tplCfgTxt = document.querySelector('main')?.innerText || '';
      nav('vehTplMgr', { tplGrpId: 'grp-bev' });
      view.tplAddingField = 'grp-bev';
      render(true);
      const addSel = !!document.querySelector('form[data-f="addFieldTplRow"] select[name="scope"]');
      return {
        mgrHasScopeCol: mgrTxt.includes('归属层级') && mgrTxt.includes('按版型配置'),
        editScopeVal: sel?.value || '',
        editFormHasScope: !!sel,
        tplCfgHasScope: tplCfgTxt.includes('按版型') || tplCfgTxt.includes('scope=trim'),
        addFormHasScope: addSel
      };
    });
    assert(pimScopeUi.mgrHasScopeCol && pimScopeUi.editFormHasScope && pimScopeUi.editScopeVal === 'trim' && pimScopeUi.tplCfgHasScope && pimScopeUi.addFormHasScope, `vehTplMgr/模板配置未暴露 scope 归属层级: ${JSON.stringify(pimScopeUi)}`);

    // 6. fieldOverrides 统一键名（originalMasterVal / pendingMasterVal 互通）
    const pimOverride = await page.evaluate(() => {
      switchActor('hq');
      const su7 = vehRecordByName('新一代 SU7');
      const snap = JSON.stringify(su7.fieldOverrides || {});
      su7.fieldOverrides = { priceRange: { value: '21.99万 - 29.99万', masterVal: '21.59万 - 29.99万', updatedAt: '2026-01-01' } };
      ensureVehicleLayerFields(su7);
      const normalized = su7.fieldOverrides.priceRange.originalMasterVal === '21.59万 - 29.99万' && !('masterVal' in su7.fieldOverrides.priceRange);
      const l1Before = getL1FieldsForVehicle(su7).find(x => x.key === 'priceRange');
      syncVehiclePriceRange(su7);
      const afterSync = su7.fieldOverrides.priceRange.originalMasterVal === '21.59万 - 29.99万' && !('masterVal' in su7.fieldOverrides.priceRange);
      simulateL1MasterSync('新一代 SU7');
      const ov = su7.fieldOverrides.priceRange;
      const pendingOk = !!ov.pendingMasterVal && !String(ov.pendingMasterVal).includes('（') && !String(ov.pendingMasterVal).includes('中台更新');
      su7.fieldOverrides = JSON.parse(snap);
      save();
      return { normalized, l1Original: l1Before?.originalMasterVal, afterSync, pendingOk, pendingVal: ov.pendingMasterVal };
    });
    assert(pimOverride.normalized && pimOverride.l1Original === '21.59万 - 29.99万' && pimOverride.afterSync && pimOverride.pendingOk, `fieldOverrides 键名未统一或兼容迁移失败: ${JSON.stringify(pimOverride)}`);

    // 7. compare_picker + compare 对比表：SU7 标准版/Pro/Max 各自独立单版型值 + 竞品 drive/battery 不再错映充电
    const pimCompare = await page.evaluate(() => {
      closeModal();
      switchActor('sales');
      view.cmpPicker = null;
      const idxs = ['标准版', 'Pro', 'Max'].map(tn => variants.findIndex(v => v[0] === '新一代 SU7' && v[1] === tn));
      nav('compare', { cmpCols: idxs, diff: false, hideEmpty: false });
      const rowVals = label => {
        const row = [...document.querySelectorAll('.cmp-row')].find(r => (r.querySelector('.cmp-lbl')?.innerText || '').includes(label));
        return row ? [...row.querySelectorAll('.cmp-cell')].map(c => c.innerText.replace(/\s+/g, ' ').trim()) : [];
      };
      const heads = [...document.querySelectorAll('.cmp-head .cmp-col-hd')].map(el => el.innerText.replace(/\s+/g, ' ').trim());
      const ownTable = {
        price: rowVals('代际 / 参考价'),
        voltage: rowVals('高压平台架构'),
        fast: rowVals('10%-80% 快充时长'),
        seat: rowVals('座椅通风按摩'),
        adas: rowVals('智驾硬件平台'),
        dirty: (document.querySelector('.cmp-table')?.innerText || '').includes('800V（Max）')
      };
      document.querySelector('[data-a="cmpPickerOpen"][data-v="replace:0"]')?.click();
      const pickerItems = [...document.querySelectorAll('.cmp-picker-item')].map(el => el.innerText.replace(/\s+/g, ' ').trim());
      view.cmpPicker = null;
      const compIdx = variants.findIndex(v => v[0] === '新一代 SU7' && v[1] === 'Pro');
      nav('compare', { cmpCols: [compIdx, 'cmp:CMP-01'], diff: false, hideEmpty: false });
      const compRow = label => {
        const row = [...document.querySelectorAll('.cmp-row')].find(r => (r.querySelector('.cmp-lbl')?.innerText || '').includes(label));
        return row ? [...row.querySelectorAll('.cmp-cell')].map(c => c.innerText.replace(/\s+/g, ' ').trim()) : [];
      };
      return {
        heads,
        ...ownTable,
        pickerItems,
        compDrive: compRow('驱动形式'),
        compCharge: compRow('补能架构'),
        compBattery: compRow('电池包')
      };
    });
    assert(pimCompare.heads.length === 3
      && pimCompare.heads[0].includes('21.59 万') && pimCompare.heads[1].includes('24.59 万') && pimCompare.heads[2].includes('29.99 万'), `compare 表头未展示单版型价: ${JSON.stringify(pimCompare.heads)}`);
    assert(pimCompare.price.some(v => v.includes('21.59 万')) && pimCompare.price.some(v => v.includes('24.59 万')) && pimCompare.price.some(v => v.includes('29.99 万')), `compare 核心速览单版型价异常: ${JSON.stringify(pimCompare.price)}`);
    assert(pimCompare.voltage.includes('400V 准高压平台') && pimCompare.voltage.includes('800V 碳化硅高压平台'), `compare 单版型电压异常: ${JSON.stringify(pimCompare.voltage)}`);
    assert(pimCompare.fast[0].includes('25 分钟') && pimCompare.fast[1].includes('25 分钟') && pimCompare.fast[2].includes('15 分钟'), `compare 单版型快充异常: ${JSON.stringify(pimCompare.fast)}`);
    assert(pimCompare.seat.length === 3 && pimCompare.seat.every(v => v.includes('前排标配')), `compare 座椅配置异常: ${JSON.stringify(pimCompare.seat)}`);
    assert(pimCompare.adas[0].includes('基础智驾硬件平台') && pimCompare.adas[1].includes('高阶智驾硬件') && pimCompare.adas[2].includes('高阶智驾硬件'), `compare 单版型智驾异常: ${JSON.stringify(pimCompare.adas)}`);
    assert(pimCompare.pickerItems.some(t => t.includes('标准版') && t.includes('21.59 万')) && pimCompare.pickerItems.some(t => t.includes('Pro') && t.includes('24.59 万')) && pimCompare.pickerItems.some(t => t.includes('Max') && t.includes('29.99 万')), `compare_picker 未独立展示单版型价: ${JSON.stringify(pimCompare.pickerItems)}`);
    assert(JSON.stringify(pimCompare.compDrive) === JSON.stringify(['单电机后驱', '双电机四驱']) && JSON.stringify(pimCompare.compBattery) === JSON.stringify(['长续航电池包（主力里程）', '78.4 kWh 电池包']) && JSON.stringify(pimCompare.compCharge) === JSON.stringify(['400V 准高压平台 · 25 分钟', '400V 快充（峰值约 250 kW）']), `竞品 drive/battery/charge 对比行仍错位: ${JSON.stringify({ drive: pimCompare.compDrive, charge: pimCompare.compCharge, battery: pimCompare.compBattery })}`);
    assert(!pimCompare.dirty, 'compare 表仍存在脏拼接值');

    // 8. 三视口零水平溢出 + 零控制台报错
    const viewports = [{ w: 1440, h: 900 }, { w: 1280, h: 800 }, { w: 390, h: 844 }];
    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      const geom = await page.evaluate(() => {
        closeModal();
        const check = () => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth });
        switchActor('sales');
        view.vehDiffOnly = false;
        nav('models', { modelId: '新一代 SU7', vehTab: 'spec' });
        const detail = check();
        nav('compare', { diff: false, hideEmpty: false });
        const compare = check();
        document.querySelector('[data-a="cmpPickerOpen"]')?.click();
        const picker = check();
        view.cmpPicker = null;
        switchActor('hq');
        view.vehMasterUnlocked = true;
        nav('vehAdmin', { modelId: '新一代 SU7', vehEditMode: true, vehTab: 'spec' });
        const edit = check();
        openAddTrimModal('新一代 SU7');
        const modal = check();
        closeModal();
        view.vehEditMode = false;
        return { detail, compare, picker, edit, modal };
      });
      for (const [k, v] of Object.entries(geom)) {
        assert(v.sw <= v.iw + 1, `PIM-PHASE1 ${vp.w}px ${k} 横向溢出: ${v.sw} > ${v.iw}`);
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });

    // 9. 盲审 R2 修复回归：RBAC 守卫 / 销售状态枚举 / 在售区间过滤 / 角标下拉收敛 / UX 文案与兜底
    const pimR2Rbac = await page.evaluate(() => {
      closeModal();
      const prevActor = db.actor;
      const roleGate = {};
      ['hq', 'tech', 'support', 'sales', 'manager'].forEach(r => { switchActor(r); roleGate[r] = isOwner(); });
      switchActor('sales');
      const su7 = vehRecordByName('新一代 SU7');
      const before = JSON.stringify(su7.trims || []);
      closeModal();
      const r1 = updateVehSpecCell('新一代 SU7', '标准版', 'price', '0.01 万', false);
      const r2 = openAddTrimModal('新一代 SU7');
      const modalOpen = !!document.querySelector('.modal');
      const r3 = addVehTrim({ carName: '新一代 SU7', trim: 'Evil_sales', col_price: '1 万' });
      const r4 = dupVehTrim('新一代 SU7', 'Pro');
      const r5 = delVehTrim('新一代 SU7', 'Pro', true);
      const after = JSON.stringify(vehRecordByName('新一代 SU7').trims || []);
      const unchanged = before === after && !(vehRecordByName('新一代 SU7').trims || []).some(t => t.trim === 'Evil_sales');
      const salesBlocked = r1 === false && r2 === false && !modalOpen && r3 === false && r4 === false && r5 === false && unchanged;
      switchActor('hq');
      const ownerCan = isOwner() === true;
      db.actor = prevActor;
      return { salesBlocked, ownerCan, roleGate, results: [r1, r2, r3, r4, r5], modalOpen, unchanged };
    });
    assert(pimR2Rbac.salesBlocked && pimR2Rbac.ownerCan && pimR2Rbac.roleGate.hq && pimR2Rbac.roleGate.tech && pimR2Rbac.roleGate.support && !pimR2Rbac.roleGate.sales && !pimR2Rbac.roleGate.manager,
      `R2 RBAC 守卫未阻止非运营角色写入版型矩阵/新增/复制/删除: ${JSON.stringify(pimR2Rbac)}`);

    const pimR2 = await page.evaluate(() => {
      closeModal();
      switchActor('hq');
      const liveSu7ForR2 = vehRecordByName('新一代 SU7');
      if (liveSu7ForR2) liveSu7ForR2.draft = null;
      view.vehMasterUnlocked = true;
      nav('vehAdmin', { modelId: '新一代 SU7', vehEditMode: true, vehTab: 'spec' });
      openAddTrimModal('新一代 SU7');
      const sel = document.querySelector('form[data-f="addVehTrim"] select[name="col_trimStatus"]');
      const statusSelect = { isSelect: !!sel && sel.tagName === 'SELECT', opts: sel ? [...sel.options].map(o => o.value) : [], def: sel?.value || '' };
      closeModal();
      const beforeTrims = (vehWorkObj('新一代 SU7').target?.trims || []).length;
      const badRes = addVehTrim({ carName: '新一代 SU7', trim: '非法状态版', col_price: '15.99 万', col_trimStatus: '停售了' });
      const afterBad = (vehWorkObj('新一代 SU7').target?.trims || []).length;
      addVehTrim({ carName: '新一代 SU7', trim: '预售测试版', col_price: '39.99 万', col_trimStatus: '预售', col_cltc: '950 km' });
      const target = vehWorkObj('新一代 SU7').target;
      const presaleTrim = (target?.trims || []).find(t => t.trim === '预售测试版');
      const presaleRange = target?.priceRange;
      if (target) {
        target.trims = (target.trims || []).filter(t => t.trim !== '预售测试版');
        syncVehiclePriceRange(target);
      }
      const dummyPresale = { trims: [{ trim: 'A', price: '35.99 万', trimStatus: '预售' }, { trim: 'B', price: '42.99 万', trimStatus: '预售' }] };
      const dummyMixed = { trims: [{ trim: 'A', price: '21.59 万', trimStatus: '在售' }, { trim: 'B', price: '29.99 万', trimStatus: '在售' }, { trim: 'C', price: '39.99 万', trimStatus: '预售' }, { trim: 'D', price: '18.99 万', trimStatus: '停售' }] };
      const priceChecks = {
        presaleFallback: computeVehiclePriceRange(dummyPresale) === '35.99万 - 42.99万',
        mixedOnSaleOnly: computeVehiclePriceRange(dummyMixed) === '21.59万 - 29.99万',
        presaleRange
      };
      closeModal();
      view.vehEditMode = false;
      nav('vehAdmin', { modelId: '新一代 SU7', vehEditMode: true, vehTab: 'spec' });
      const rows = [...document.querySelectorAll('.vtm-table tbody tr:not(.vtm-group-row)')];
      const rowBy = lbl => rows.find(tr => (tr.querySelector('th')?.innerText || '').includes(lbl));
      const stCount = lbl => rowBy(lbl) ? rowBy(lbl).querySelectorAll('.vtm-inline-st').length : -1;
      const applyCount = lbl => rowBy(lbl) ? rowBy(lbl).querySelectorAll('[data-a="vehApplyTrimFieldAll"]').length : -1;
      const adasSt = rowBy('智驾硬件平台')?.querySelector('.vtm-inline-st');
      const uxChecks = {
        priceSt: stCount('官方指导价'),
        cltcSt: stCount('CLTC 续航'),
        statusSt: stCount('销售状态'),
        adasSt: stCount('智驾硬件平台'),
        voltageSt: stCount('高压平台架构'),
        stDefaultText: adasSt?.options?.[0]?.textContent || '',
        priceApply: applyCount('官方指导价'),
        adasApply: applyCount('智驾硬件平台'),
        applyPriceBlocked: (() => {
          const t = vehWorkObj('新一代 SU7').target;
          const b = JSON.stringify(t?.trims || []);
          const r = applyTrimFieldToAll('新一代 SU7|Max|price');
          const a = JSON.stringify(t?.trims || []);
          return r === false && a === b;
        })()
      };
      view.vehEditMode = false;
      nav('vehAdmin', { modelId: '新一代 SU7', vehEditMode: false, vehTab: 'spec' });
      openL1OverrideModal('新一代 SU7|gen');
      const l1Txt = document.querySelector('form[data-f="saveL1Override"]')?.innerText || '';
      const ux5 = { noEnglishKey: !l1Txt.includes('originalMasterVal') && l1Txt.includes('中台原值：') };
      view.vehInlineEdit = null;
      view.vehMasterUnlocked = true;
      nav('vehAdmin', { modelId: '新一代 SU7', vehEditMode: true, vehTab: 'spec' });
      const masterBar = document.querySelector('.veh-layer-bar')?.innerText || '';
      const liveSu7Meta = vehRecordByName('新一代 SU7');
      const ux6 = { hasSpu: !!liveSu7Meta?.spuCode && masterBar.includes(liveSu7Meta.spuCode) && !masterBar.includes('SPU —'), hasSync: !!liveSu7Meta?.syncedAt && masterBar.includes(liveSu7Meta.syncedAt) && !masterBar.includes('上次同步 —') };
      view.vehEditMode = false;
      nav('vehAdmin', { modelId: '第一代 SU7', vehEditMode: false, vehTab: 'spec' });
      const heroTags = [...document.querySelectorAll('.veh-compact-hero .tag')].map(el => el.innerText.trim());
      const ux7 = { stopCount: heroTags.filter(t => t.includes('停售')).length, tags: heroTags };
      return { statusSelect, badBlocked: badRes === false && afterBad === beforeTrims, presaleAdded: !!presaleTrim && presaleTrim.trimStatus === '预售', priceChecks, uxChecks, ux5, ux6, ux7 };
    });
    assert(pimR2.statusSelect.isSelect && JSON.stringify(pimR2.statusSelect.opts) === JSON.stringify(['在售', '预售', '停售']) && pimR2.statusSelect.def === '在售', `openAddTrimModal 销售状态仍不是合法枚举 select: ${JSON.stringify(pimR2.statusSelect)}`);
    assert(pimR2.badBlocked, 'addVehTrim 未拦截非法销售状态');
    assert(pimR2.presaleAdded && pimR2.priceChecks.presaleFallback && pimR2.priceChecks.mixedOnSaleOnly && pimR2.priceChecks.presaleRange === '21.59万 - 29.99万', `在售 priceRange 过滤/整车预售回退异常: ${JSON.stringify(pimR2.priceChecks)}`);
    assert(pimR2.uxChecks.priceSt === 0 && pimR2.uxChecks.cltcSt === 0 && pimR2.uxChecks.statusSt === 0 && pimR2.uxChecks.adasSt > 0 && pimR2.uxChecks.voltageSt > 0 && pimR2.uxChecks.stDefaultText === '配置角标', `vtm-inline-st 角标下拉未收敛到配置类字段或默认文案仍歧义: ${JSON.stringify(pimR2.uxChecks)}`);
    assert(pimR2.uxChecks.priceApply === 0 && pimR2.uxChecks.adasApply > 0 && pimR2.uxChecks.applyPriceBlocked, `官方指导价/版型名仍展示或允许应用到全系版型: ${JSON.stringify(pimR2.uxChecks)}`);
    assert(pimR2.ux5.noEnglishKey, 'L1 覆写面板仍暴露内部英文字段名 originalMasterVal');
    assert(pimR2.ux6.hasSpu && pimR2.ux6.hasSync, '维护态草稿蓝条未显示真实 SPU 与同步时间');
    assert(pimR2.ux7.stopCount === 1, `adminMode 下第一代 SU7 停售徽标重复: ${JSON.stringify(pimR2.ux7)}`);

    assert(errors.length === pimErrBase, `PIM-PHASE1 期间出现控制台/页面报错: ${errors.slice(pimErrBase).join(' | ')}`);

    // 恢复测试前车型/竞品状态
    await page.evaluate((backup) => {
      const s = JSON.parse(backup);
      db.vehicles = s.vehicles;
      db.competitors = s.competitors;
      db._item23Seeded = s._item23Seeded;
      view.vehEditMode = false;
      view.modelId = '';
      view.cmpCols = null;
      view.cmpPicker = null;
      delete view.vehInlineEdit;
      delete view.vehMasterUnlocked;
      delete view.vehDiffOnly;
      closeModal();
      switchActor('hq');
      syncVehicleRegistries();
      save();
      nav('home');
    }, pimBackup);
    pass('PIM-PHASE1', 'Item 40 Phase 1 单一真值源 + series|trim 双层版型化 + 竞品/抽取止血验证通过', 'anchors=4, trims=3, compare=3cols, vp=1440/1280/390');
  } catch (e) {
    if (pimBackup) {
      await page.evaluate((backup) => {
        try {
          const s = JSON.parse(backup);
          db.vehicles = s.vehicles;
          db.competitors = s.competitors;
          db._item23Seeded = s._item23Seeded;
        } catch {}
        view.vehEditMode = false; view.cmpPicker = null; view.cmpCols = null;
        delete view.vehInlineEdit; delete view.vehMasterUnlocked; delete view.vehDiffOnly;
        closeModal(); switchActor('hq');
        try { syncVehicleRegistries(); save(); nav('home'); } catch {}
      }, pimBackup).catch(() => {});
    }
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    fail('PIM-PHASE1', 'Item 40 Phase 1 单一真值源与双层版型化验证', e.message);
  }

  // PIM-PHASE2: Item 41 Phase 2 · 竞品版型化 trims[] 子表 + 门店/KP/项目主数据单源收敛
  let pim2Backup = null;
  try {
    const pim2ErrBase = errors.length;
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => { closeModal(); switchActor('hq'); nav('home'); });
    pim2Backup = await page.evaluate(() => JSON.stringify({
      competitors: db.competitors,
      tickets: db.tickets,
      lecturers: db.lecturers,
      trainingSchedules: db.trainingSchedules,
      projects: db.projects,
      kps: db.kps
    }));

    // 1. 竞品 trims[] 原子字段 / 锚点 / 汇总 / compareSpecOf 单版型 / 门店与 KP 主数据 / Phase2 迁移幂等
    const pim2Data = await page.evaluate(() => {
      ensureVehicles();
      const norm = v => String(v ?? '').trim();
      const trimKeys = ['trim', 'price', 'trimStatus', 'drive', 'cltc', 'battery', 'hv_platform', 'charge', 'adas', 'cockpit'];
      const comps = DEFAULT_COMPETITORS || [];
      const compChecks = comps.map(c => {
        const trims = Array.isArray(c.trims) ? c.trims : [];
        const missing = trims.flatMap(t => trimKeys.filter(k => !norm(t[k])).map(k => `${t.trim}:${k}`));
        const erevMissing = c.powerType === 'erev' ? trims.filter(t => !norm(t.combCltc) || !norm(t.fuelCons)).map(t => t.trim) : [];
        const bevDirty = c.powerType === 'bev' ? trims.filter(t => norm(t.combCltc) || norm(t.fuelCons)).map(t => t.trim) : [];
        const adsDirty = trims.some(t => /分版型|可选装\/标配按版型/.test(String(t.adas || '')));
        const rangeOk = trims.length >= 2 && trims.every(t => norm(t.price).includes('万'));
        return {
          id: c.id, count: trims.length, missing, erevMissing, bevDirty, adsDirty, rangeOk,
          anchorOk: !!c.anchorTrim && trims.some(t => t.trim === c.anchorTrim),
          trimEq: c.trim === trims.map(t => t.trim).join(' / '),
          priceRangeEq: c.priceRange === compTrimPriceRange(trims),
          specsOk: !!(c.specs && c.specs.cltc && c.specs.space && c.specs.adas && c.specs.cockpit && c.specs.charge),
          keysOk: trims.every(t => trimKeys.every(k => Object.prototype.hasOwnProperty.call(t, k)))
        };
      });
      const compBlob = JSON.stringify(comps);
      const dirtyComp = ['高阶智驾（分版型）', '可选装/标配按版型', '纯电 200-240km / 综合 1200km+', '增程可油可电 / 快充', '基础 AP（可选装）', '高阶智驾可选装/标配按版型'].filter(s => compBlob.includes(s));

      const s01Lr = compareSpecOf('cmp:CMP-01:长续航全轮驱动版');
      const s01Legacy = compareSpecOf('cmp:CMP-01');
      const s01Rwd = compareSpecOf('cmp:CMP-01:后轮驱动版');
      const s02 = compareSpecOf('cmp:CMP-02:四驱智驾版');
      const s03 = compareSpecOf('cmp:CMP-03:后轮驱动版');
      const cmp4 = allCompetitors().find(c => c.id === 'CMP-04');
      const oldC4St = cmp4.status;
      cmp4.status = 'online';
      const s04Pro = compareSpecOf('cmp:CMP-04:Pro 五座版');
      const s04Ultra = compareSpecOf('cmp:CMP-04:Ultra 智驾版');
      const s04Legacy = compareSpecOf('cmp:CMP-04');
      cmp4.status = oldC4St;
      const specChecks = {
        s01LrOk: s01Lr.trimName === '长续航全轮驱动版' && s01Lr.price === '27.19 万' && s01Lr.drive === '双电机四驱' && s01Lr.battery === '78.4 kWh 电池包' && s01Lr.cltc === '713 km' && s01Lr.voltage === '400V 平台' && s01Lr.hv_platform === '400V 平台' && s01Lr.charge === '400V 快充（峰值约 250 kW）' && s01Lr.adas.includes('HW 辅助驾驶硬件') && s01Lr.cabin.includes('15.4 英寸中控屏') && s01Lr.cockpit.includes('15.4 英寸中控屏') && s01Lr.gen === '27.19 万',
        s01LegacyOk: s01Legacy.trimName === '长续航全轮驱动版' && s01Legacy.price === '27.19 万' && s01Legacy.drive === '双电机四驱' && s01Legacy.battery === '78.4 kWh 电池包' && s01Legacy.cltc === '713 km',
        s01RwdOk: s01Rwd.trimName === '后轮驱动版' && s01Rwd.price === '23.19 万' && s01Rwd.drive === '单电机后驱' && s01Rwd.cltc === '606 km' && s01Rwd.charge === '400V 快充（峰值约 170 kW）',
        s02Ok: s02.price === '29.99 万' && s02.drive === '双电机四驱' && s02.cltc === '870 km' && s02.voltage === '800V 高压平台' && s02.adas.includes('激光雷达') && s02.combCltc === '—' && s02.fuelCons === '—',
        s03Ok: s03.price === '24.99 万' && s03.drive === '单电机后驱' && s03.battery === '60 kWh 磷酸铁锂电池包' && s03.cltc === '554 km',
        s04ProOk: s04Pro.trimName === 'Pro 五座版' && s04Pro.price === '24.98 万' && s04Pro.drive === '后驱单电机增程' && s04Pro.cltc === '200 km' && s04Pro.combCltc === '1300 km' && s04Pro.fuelCons === '6.5 L/100km（WLTC 亏电）' && s04Pro.charge === '增程可油可电 · 直流快充（30%-80% 约 20 分钟）' && s04Pro.adas === 'ADS 基础版（视觉感知方案）',
        s04UltraOk: s04Ultra.trimName === 'Ultra 智驾版' && s04Ultra.price === '32.98 万' && s04Ultra.drive === '双电机四驱增程' && s04Ultra.battery === '42 kWh 电池包' && s04Ultra.cltc === '240 km' && s04Ultra.combCltc === '1350 km' && s04Ultra.fuelCons === '6.8 L/100km（WLTC 亏电）' && s04Ultra.adas.includes('激光雷达'),
        s04LegacyOk: s04Legacy.trimName === 'Ultra 智驾版' && s04Legacy.price === '32.98 万' && s04Legacy.combCltc === '1350 km' && s04Legacy.fuelCons === '6.8 L/100km（WLTC 亏电）'
      };

      const storeNames = DEFAULT_STORES.map(s => s.name);
      const treeGroups = STORE_TREE || [];
      const treeItems = treeGroups.flatMap(g => g.items || []);
      const treeNames = treeItems.map(it => it.v);
      const storeChecks = {
        count7: DEFAULT_STORES.length === 7 && storeNames.length === 7,
        treeSameSource: treeNames.length === storeNames.length && storeNames.every(n => treeNames.includes(n)),
        treeRegions: ['华东', '华北', '西南'].every(r => treeGroups.some(g => g.id === r && (g.items || []).length > 0)),
        hasOnline: treeNames.includes('全国线上客服中心'),
        hasTech: treeNames.includes('华东技术支持中心'),
        virtualOk: treeItems.filter(it => it.isVirtualCenter).every(it => ['全国线上客服中心', '华东技术支持中心'].includes(it.v)) && treeItems.filter(it => it.isVirtualCenter).length === 2,
        physicalOk: treeItems.find(it => it.v === '北京朝阳合生汇店')?.isVirtualCenter === false,
        peopleLen: people.length === 12,
        peopleFieldsOk: people.every(p => Array.isArray(p) && p.length >= 6 && p[2] && p[5]),
        org10: people[10][2].includes('直管') && isNoStorePerson(10) && personStoreDisplay(10).startsWith('无门店 · '),
        org11: people[11][2].includes('直管') && isNoStorePerson(11) && personStoreDisplay(11).startsWith('无门店 · '),
        orgMetaOk: (() => {
          const m = storeMetaOf(people[10][2]);
          const m2 = storeMetaOf(people[11][2]);
          return m.isOrgUnit === true && m2.isOrgUnit === true && m.region !== undefined && m.province !== undefined && m.city !== undefined && m2.region === '华东';
        })(),
        lecturersOk: (DEFAULT_LECTURERS || []).every(l => storeNames.includes(l.store)),
        dirtyLecturerStore: (DEFAULT_LECTURERS || []).filter(l => !storeNames.includes(l.store)).map(l => l.store),
        ticketsOk: (db.tickets || []).every(t => !['上海静安店 ·', '成都太古里店 ·', '杭州滨江店 ·'].some(p => String(t.by || '').startsWith(p))),
        dirtyCombos: ['深圳南山万象店', '武汉江汉路体验店', '西安经开体验店'].filter(s => JSON.stringify(DEFAULT_LECTURERS || []).includes(s))
      };

      const p12 = (db.projects || []).find(p => p.id === 'PRJ-12');
      const prjCheck = {
        name: p12?.name || '', areas: p12?.areas || [],
        aligned: !!p12 && /华东/.test(p12.name || '') && /华北/.test(p12.name || '') && Array.isArray(p12.areas) && p12.areas.length === 2 && p12.areas.includes('华东') && p12.areas.includes('华北')
      };

      const kps = db.kps || [];
      const multi = kps.filter(k => kpBizLinesOf(k).length > 1);
      const fuIds = kps.filter(k => kpBizLinesOf(k).includes('服')).map(k => k.id);
      const kpCheck = {
        len: kps.length,
        allHaveBizLines: kps.every(k => Array.isArray(k.bizLines) && k.bizLines.length > 0),
        allHaveLegacyBizLine: kps.every(k => typeof k.bizLine === 'string' && k.bizLine.length > 0),
        multiCount: multi.length,
        p01: kpBizLinesOf(kps.find(k => k.id === 'KP-P01')).join(','),
        d02: kpBizLinesOf(kps.find(k => k.id === 'KP-D02')).join(','),
        fuHas: ['KP-P04', 'KP-T01', 'KP-D02'].every(id => fuIds.includes(id)),
        fuExcludesP01: !fuIds.includes('KP-P01'),
        noSlash: kps.every(k => kpBizLinesOf(k).every(x => !/[\/／]/.test(x))),
        legacyParse: JSON.stringify(kpBizLinesOf({ bizLine: '销/服' })) === JSON.stringify(['销', '服']) && JSON.stringify(kpBizLinesOf({ bizLines: ['交', '服'], bizLine: '销' })) === JSON.stringify(['交', '服']),
        storeTypesLabeled: kps.every(k => (k.storeTypes || []).every(t => STORE_TYPES[t] && STORE_TYPES[t].label && STORE_TYPES[t].short && STORE_TYPES[t].label !== t))
      };

      const oldWs = {
        schemaVersion: 8,
        competitors: [
          { id: 'CMP-01', brand: 'Tesla', name: 'Model 3 焕新版', trim: '后轮驱动版 / 长续航全轮驱动版', powerType: 'bev', priceRange: '23.19万 - 27.19万', specs: { cltc: '606km / 713km', charge: '400V 快充', cockpit: 'AMD 车机', adas: '基础 AP（可选装）', space: '4720×1848×1442mm' }, stdFields: { adas: { label: '辅助驾驶', value: '基础 AP（可选装）' }, cltc: { label: '续航参考', value: '606km / 713km' } }, anchorTrim: 'Model 3 长续航全轮驱动版', targetVehicles: ['新一代 SU7'], status: 'online', collectedAt: '2026-12-18' },
          { id: 'CMP-02', brand: '极氪', name: '极氪 007', trims: [{ trim: '用户自定义版', price: '22 万', trimStatus: '在售', drive: '单电机后驱' }], anchorTrim: '用户自定义版', status: 'online' }
        ],
        tickets: [{ id: 1, by: '上海静安店 · 服务顾问' }, { id: 2, by: '成都太古里店 · 零售顾问' }, { id: 3, by: '杭州滨江店 · 交付专员' }],
        lecturers: [{ id: 'LEC-06', store: '深圳南山万象店', region: '华南' }, { id: 'LEC-07', store: '武汉江汉路体验店', region: '华中' }, { id: 'LEC-08', store: '西安经开体验店', region: '西北' }],
        trainingSchedules: [{ id: 'SCH-05', store: '深圳南山万象店', region: '华南', title: 'Q2 国地补政策与合规宣讲（华南）' }],
        projects: [{ id: 'PRJ-12', name: '华东/华北新车试驾安全复训营', areas: ['全国'], classes: [] }],
        kps: [{ id: 'KP-P01', name: '旧 KP', bizLine: '销/通' }, { id: 'KP-D02', name: '旧 KP2', bizLine: '交/服' }]
      };
      syncDictDefaults(oldWs);
      const mig1 = {
        flag: oldWs._modelPhase2Migrated === true,
        c1Trims: oldWs.competitors[0].trims?.length === 2,
        c1Anchor: oldWs.competitors[0].anchorTrim === '长续航全轮驱动版',
        c1AdasClean: oldWs.competitors[0].stdFields.adas.value === 'HW 辅助驾驶硬件（基础辅助驾驶标配）' && oldWs.competitors[0].specs.adas === 'HW 辅助驾驶硬件（基础辅助驾驶标配）',
        c2Kept: oldWs.competitors[1].trims.length === 1 && oldWs.competitors[1].trims[0].trim === '用户自定义版',
        noResurrectComp: oldWs.competitors.length === 2 && !oldWs.competitors.some(c => ['CMP-03', 'CMP-04'].includes(c.id)),
        ticketOk: oldWs.tickets[0].by.startsWith('上海静安体验店') && oldWs.tickets[1].by.startsWith('成都太古里体验店') && oldWs.tickets[2].by.startsWith('杭州滨江交付中心'),
        lecOk: oldWs.lecturers.every(l => storeNames.includes(l.store)) && oldWs.lecturers[0].region === '华东',
        schOk: oldWs.trainingSchedules[0].store === '上海静安体验店' && oldWs.trainingSchedules[0].region === '华东',
        prjOk: JSON.stringify(oldWs.projects[0].areas) === JSON.stringify(['华东', '华北']),
        kpOk: JSON.stringify(oldWs.kps.find(k => k.id === 'KP-P01').bizLines) === JSON.stringify(['销', '通']) && JSON.stringify(oldWs.kps.find(k => k.id === 'KP-D02').bizLines) === JSON.stringify(['交', '服'])
      };
      oldWs.competitors[0].trims.pop();
      oldWs.competitors[0].trims[0].price = '99.99 万';
      syncDictDefaults(oldWs);
      const mig2 = {
        c1Trims: oldWs.competitors[0].trims.length === 1,
        priceKept: oldWs.competitors[0].trims[0].price === '99.99 万',
        noResurrect: oldWs.competitors.length === 2 && oldWs._modelPhase2Migrated === true
      };
      return { compChecks, dirtyComp, specChecks, storeChecks, prjCheck, kpCheck, mig1, mig2 };
    });
    assert(pim2Data.compChecks.length === 4 && pim2Data.compChecks.every(c => c.count >= 2 && c.missing.length === 0 && c.erevMissing.length === 0 && c.bevDirty.length === 0 && !c.adsDirty && c.rangeOk && c.anchorOk && c.trimEq && c.priceRangeEq && c.specsOk && c.keysOk), `4 款默认竞品 trims[] 子表/锚点/汇总不完整: ${JSON.stringify(pim2Data.compChecks)}`);
    assert(pim2Data.dirtyComp.length === 0, `竞品默认数据仍存在脏值/模糊口径: ${JSON.stringify(pim2Data.dirtyComp)}`);
    assert(Object.values(pim2Data.specChecks).every(Boolean), `compareSpecOf 单版型/旧列回退精确值异常: ${JSON.stringify(pim2Data.specChecks)}`);
    assert(pim2Data.storeChecks.count7 && pim2Data.storeChecks.treeSameSource && pim2Data.storeChecks.treeRegions && pim2Data.storeChecks.hasOnline && pim2Data.storeChecks.hasTech && pim2Data.storeChecks.virtualOk && pim2Data.storeChecks.physicalOk, `STORE_TREE 未与 DEFAULT_STORES 同源: ${JSON.stringify(pim2Data.storeChecks)}`);
    assert(pim2Data.storeChecks.peopleLen && pim2Data.storeChecks.peopleFieldsOk && pim2Data.storeChecks.org10 && pim2Data.storeChecks.org11 && pim2Data.storeChecks.orgMetaOk, `people 组织单元归类/下标稳定异常: ${JSON.stringify(pim2Data.storeChecks)}`);
    assert(pim2Data.storeChecks.lecturersOk && pim2Data.storeChecks.dirtyLecturerStore.length === 0 && pim2Data.storeChecks.ticketsOk && pim2Data.storeChecks.dirtyCombos.length === 0, `讲师/工单门店脏引用未收敛: ${JSON.stringify(pim2Data.storeChecks)}`);
    assert(pim2Data.prjCheck.aligned, `PRJ-12 标题与 areas 不一致: ${JSON.stringify(pim2Data.prjCheck)}`);
    assert(pim2Data.kpCheck.len === 32 && pim2Data.kpCheck.allHaveBizLines && pim2Data.kpCheck.allHaveLegacyBizLine && pim2Data.kpCheck.multiCount === 12 && pim2Data.kpCheck.p01 === '销,通' && pim2Data.kpCheck.d02 === '交,服' && pim2Data.kpCheck.fuHas && pim2Data.kpCheck.fuExcludesP01 && pim2Data.kpCheck.noSlash && pim2Data.kpCheck.legacyParse && pim2Data.kpCheck.storeTypesLabeled, `KP bizLines 结构化/筛选/门店业态标签异常: ${JSON.stringify(pim2Data.kpCheck)}`);
    assert(Object.values(pim2Data.mig1).every(Boolean) && Object.values(pim2Data.mig2).every(Boolean), `Phase2 迁移或幂等/防复活异常: ${JSON.stringify({ mig1: pim2Data.mig1, mig2: pim2Data.mig2 })}`);

    // 2. compare 选车面板单版型卡片 + 单版型 PK 表 + KP 业务线筛选/徽标 + cmpEdit 版型子表维护与权限
    const pim2Ui = await page.evaluate(() => {
      closeModal();
      switchActor('sales');
      view.cmpPicker = null;
      const su7max = variants.findIndex(v => v[0] === '新一代 SU7' && v[1] === 'Max');
      nav('compare', { cmpCols: [su7max, 'cmp:CMP-01:长续航全轮驱动版'], diff: false, hideEmpty: false });
      const rowVals = label => {
        const row = [...document.querySelectorAll('.cmp-row')].find(r => (r.querySelector('.cmp-lbl')?.innerText || '').includes(label));
        return row ? [...row.querySelectorAll('.cmp-cell')].map(c => c.innerText.replace(/\s+/g, ' ').trim()) : [];
      };
      const heads = [...document.querySelectorAll('.cmp-head .cmp-col-hd .cmp-col-trigger-txt')].map(e => e.innerText.trim());
      const pk = {
        heads,
        price: rowVals('代际 / 参考价'),
        body: rowVals('车身 / 版型'),
        cltc: rowVals('核心续航 / 油耗'),
        drive: rowVals('驱动形式'),
        battery: rowVals('电池包'),
        voltage: rowVals('高压平台架构'),
        adas: rowVals('智驾硬件平台'),
        charge: rowVals('补能架构'),
        cabin: rowVals('智能座舱体验')
      };
      // 旧列值 cmp:CMP-01 自动回退 anchorTrim
      nav('compare', { cmpCols: [su7max, 'cmp:CMP-01'], diff: false, hideEmpty: false });
      const legacy = {
        heads: [...document.querySelectorAll('.cmp-head .cmp-col-hd .cmp-col-trigger-txt')].map(e => e.innerText.trim()),
        price: rowVals('代际 / 参考价'),
        drive: rowVals('驱动形式')
      };
      // 选车面板展开竞品单版型卡片
      view.cmpPicker = { open: true, mode: 'add', colPos: -1, q: '', camp: 'comp', pt: 'all', series: 'comp:Tesla' };
      render(true);
      const seriesTexts = [...document.querySelectorAll('.cmp-picker-series')].map(e => e.innerText.replace(/\s+/g, ' ').trim());
      const itemEls = [...document.querySelectorAll('.cmp-picker-item')];
      const itemTexts = itemEls.map(e => e.innerText.replace(/\s+/g, ' ').trim());
      const itemVals = itemEls.map(e => e.dataset.v);
      const rwdBtn = itemEls.find(e => (e.innerText || '').includes('Model 3 后轮驱动版'));
      if (rwdBtn) rwdBtn.click();
      const pickedCol = Array.isArray(view.cmpCols) && view.cmpCols.includes('cmp:CMP-01:后轮驱动版');
      view.cmpCols = null;
      view.cmpPicker = null;
      // 自家详情页竞品对标 Tab 展示 anchorTrim 单版型参考
      switchActor('sales');
      nav('models', { modelId: 'YU7', vehTab: 'comp' });
      const frontTxt = document.querySelector('main')?.innerText || '';
      const front = {
        modelY: frontTxt.includes('Model Y'),
        anchor: frontTxt.includes('长续航全轮驱动版'),
        price: frontTxt.includes('29.09 万'),
        drive: frontTxt.includes('双电机四驱'),
        battery: frontTxt.includes('78.4 kWh 电池包'),
        hv: frontTxt.includes('400V 平台')
      };
      // KP 业务线结构化筛选 + 多徽标 + 新增/编辑多选
      switchActor('hq');
      view.kpBizFilter = 'all';
      nav('kp', { kpId: 'KP-P01', kpTab: 'docs' });
      const kpChips = [...document.querySelectorAll('.kp-biz-chip')].map(e => e.innerText.replace(/\s+/g, ' ').trim());
      const heroBizTags = [...document.querySelectorAll('.kp-hero-title-row .kp-biz-tag')].map(e => e.innerText.trim());
      view.kpBizFilter = '服';
      render(true);
      const fuNodes = [...document.querySelectorAll('.kp-node')].map(e => e.innerText.replace(/\s+/g, ' ').trim());
      const fuFilterOk = ['KP-P04', 'KP-T01', 'KP-D02'].every(id => fuNodes.some(t => t.includes(id))) && !fuNodes.some(t => t.includes('KP-P01')) && fuNodes.length === 8;
      view.kpBizFilter = 'all';
      render(true);
      editKpModal('KP-T01');
      const editForm = document.querySelector('form[data-f="saveEditKp"]');
      const editBizChecks = editForm ? [...editForm.querySelectorAll('input[type="checkbox"][name^="bizLine_"]')].map(el => ({ name: el.name, checked: el.checked })) : [];
      closeModal();
      const kpT01 = db.kps.find(k => k.id === 'KP-T01');
      const origT01 = JSON.stringify({ bizLine: kpT01.bizLine, bizLines: kpT01.bizLines });
      saveEditKp({ id: 'KP-T01', name: kpT01.name, domain: kpT01.domain, owner: kpT01.owner, passScore: kpT01.passScore, subPoints: (kpT01.subPoints || []).join('\n'), status: kpT01.status, level: kpT01.level, scope: kpT01.scope, bizLine_销: '销', bizLine_服: '服', bizLine_交: '交' });
      const kpSaved = { bizLine: kpT01.bizLine, bizLines: kpT01.bizLines.join(',') };
      Object.assign(kpT01, JSON.parse(origT01));
      newKpModal();
      const newBizCheckCount = document.querySelectorAll('form[data-f="addKp"] input[type="checkbox"][name^="bizLine_"]').length;
      closeModal();
      // cmpEdit 竞品版型子表维护
      switchActor('sales');
      const salesGuardAdd = guardAction('compTrimAdd', '', null, '');
      const salesGuardDel = guardAction('compTrimDel', '', null, '0');
      compModalState = null;
      openCompEditModal('CMP-01');
      const salesBlocked = !compModalState;
      switchActor('hq');
      compModalState = null;
      openCompEditModal('CMP-01');
      const addBtnEl = document.querySelector('[data-a="compTrimAdd"]');
      const addBtnText = (addBtnEl?.textContent || '').trim();
      const trimInputEls = [...document.querySelectorAll('#compTrimsBox [data-comp-trim-f]')];
      const trimInputMinW = trimInputEls.length ? Math.round(Math.min(...trimInputEls.map(e => e.getBoundingClientRect().width))) : 0;
      const trimCards = [...document.querySelectorAll('#compTrimsBox .cmp-trim-card')];
      const delBtnEls = [...document.querySelectorAll('#compTrimsBox [data-a="compTrimDel"]')];
      const delNotClipped = delBtnEls.length === 2 && delBtnEls.every((b, i) => {
        const r = b.getBoundingClientRect(), c = trimCards[i]?.getBoundingClientRect();
        return !!c && r.width > 0 && r.height > 0 && r.left >= c.left - 1 && r.right <= c.right + 1 && r.top >= c.top - 1 && r.bottom <= c.bottom + 1 && r.right <= window.innerWidth;
      });
      const editor = {
        hasBox: !!document.querySelector('#compTrimsBox'),
        cards: trimCards.length,
        hasAdd: !!addBtnEl,
        addBtnText,
        noPlusDup: !!addBtnEl && !addBtnText.includes('+') && addBtnText.includes('添加版型'),
        inputs: trimInputEls.length,
        minInputW: trimInputMinW,
        delNotClipped,
        bevNoErev: document.querySelectorAll('#compTrimsBox [data-comp-trim-f="combCltc"],#compTrimsBox [data-comp-trim-f="fuelCons"]').length === 0 && !(document.querySelector('#compTrimsBox')?.innerText || '').includes('综合续航（增程）') && !(document.querySelector('#compTrimsBox')?.innerText || '').includes('亏电油耗（增程）'),
        footStatic: (() => { const f = document.querySelector('.cmp-page-foot'); return !!f && getComputedStyle(f).position === 'static'; })()
      };
      document.querySelector('[data-a="compTrimAdd"]').click();
      const newIdx = compModalState.trims.length - 1;
      const setTrim = (idx, f, val) => {
        const el = document.querySelector(`[data-comp-trim-idx="${idx}"][data-comp-trim-f="${f}"]`);
        if (!el) return;
        el.value = val;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      };
      setTrim(newIdx, 'trim', '高性能测试版');
      setTrim(newIdx, 'price', '29.99 万');
      setTrim(newIdx, 'drive', '双电机四驱');
      const rangeAfterAdd = compModalState.priceRange;
      document.querySelector(`[data-a="compTrimDel"][data-v="${newIdx}"]`)?.click();
      const delModalTxt = document.querySelector('.modal')?.innerText || '';
      const delModalOk = delModalTxt.includes('确认删除竞品版型') && delModalTxt.includes('高性能测试版');
      document.querySelector('[data-a="compTrimDelConfirm"]')?.click();
      const rangeAfterDel = compModalState.priceRange;
      const rowsAfterDel = compModalState.trims.length;
      document.querySelector('[data-a="compTrimAdd"]').click();
      const idx2 = compModalState.trims.length - 1;
      setTrim(idx2, 'trim', '长续航测试版');
      setTrim(idx2, 'price', '31.99 万');
      setTrim(idx2, 'trimStatus', '预售');
      saveCompetitorFromModal('draft');
      const savedC1 = allCompetitors().find(c => c.id === 'CMP-01');
      const saveOk = !!savedC1 && Array.isArray(savedC1.trims) && savedC1.trims.length === 3 && savedC1.trims.some(t => t.trim === '长续航测试版' && t.price === '31.99 万' && t.trimStatus === '预售') && savedC1.priceRange === '23.19万 - 27.19万' && savedC1.anchorTrim === '长续航全轮驱动版';
      compModalState = null;
      closeModal();
      openCompEditModal('CMP-04');
      const erevInputEls = [...document.querySelectorAll('#compTrimsBox [data-comp-trim-f]')];
      const erevCards = [...document.querySelectorAll('#compTrimsBox .cmp-trim-card')];
      const erevDelEls = [...document.querySelectorAll('#compTrimsBox [data-a="compTrimDel"]')];
      const erevBox = {
        cards: erevCards.length,
        inputs: erevInputEls.length,
        hasComb: !!document.querySelector('#compTrimsBox [data-comp-trim-f="combCltc"]'),
        hasFuel: !!document.querySelector('#compTrimsBox [data-comp-trim-f="fuelCons"]'),
        hasErevLabels: /综合续航（增程）/.test(document.querySelector('#compTrimsBox')?.innerText || '') && /亏电油耗（增程）/.test(document.querySelector('#compTrimsBox')?.innerText || ''),
        minInputW: erevInputEls.length ? Math.round(Math.min(...erevInputEls.map(e => e.getBoundingClientRect().width))) : 0,
        delNotClipped: erevDelEls.length === 2 && erevDelEls.every((b, i) => {
          const r = b.getBoundingClientRect(), c = erevCards[i]?.getBoundingClientRect();
          return !!c && r.width > 0 && r.height > 0 && r.left >= c.left - 1 && r.right <= c.right + 1 && r.right <= window.innerWidth;
        })
      };
      compModalState = null;
      closeModal();
      return { pk, legacy, seriesTexts, itemTexts, itemVals, pickedCol, front, kpChips, heroBizTags, fuFilterOk, fuNodes: fuNodes.length, editBizChecks, kpSaved, newBizCheckCount, salesGuardAdd, salesGuardDel, salesBlocked, editor, erevBox, rangeAfterAdd, delModalOk, rangeAfterDel, rowsAfterDel, saveOk };
    });
    assert(pim2Ui.pk.heads.length === 2 && pim2Ui.pk.heads[1] === 'Model 3 长续航全轮驱动版'
      && pim2Ui.pk.price[1] === '27.19 万'
      && pim2Ui.pk.drive[1] === '双电机四驱'
      && pim2Ui.pk.battery[1] === '78.4 kWh 电池包'
      && pim2Ui.pk.cltc[1] === 'CLTC 713 km'
      && pim2Ui.pk.voltage[1] === '400V 平台'
      && pim2Ui.pk.adas[1].includes('HW 辅助驾驶硬件')
      && pim2Ui.pk.charge[1] === '400V 快充（峰值约 250 kW）'
      && pim2Ui.pk.cabin[1].includes('15.4 英寸中控屏')
      && pim2Ui.pk.body[1] === '长续航全轮驱动版', `compare 单版型 PK 对比表输出异常: ${JSON.stringify(pim2Ui.pk)}`);
    assert(pim2Ui.legacy.heads[1] === 'Model 3 长续航全轮驱动版' && pim2Ui.legacy.price[1] === '27.19 万' && pim2Ui.legacy.drive[1] === '双电机四驱', `旧列值 cmp:CMP-01 未回退 anchorTrim: ${JSON.stringify(pim2Ui.legacy)}`);
    assert(pim2Ui.seriesTexts.some(t => t.includes('竞品 · Tesla')) && pim2Ui.itemTexts.some(t => t.includes('Model 3 后轮驱动版') && t.includes('23.19 万')) && pim2Ui.itemTexts.some(t => t.includes('Model 3 长续航全轮驱动版') && t.includes('27.19 万')) && pim2Ui.itemVals.includes('cmp:CMP-01:后轮驱动版') && pim2Ui.itemVals.includes('cmp:CMP-01:长续航全轮驱动版') && pim2Ui.pickedCol, `compare 选车面板未展示/入列竞品单版型卡片: ${JSON.stringify({ series: pim2Ui.seriesTexts, items: pim2Ui.itemTexts, vals: pim2Ui.itemVals, picked: pim2Ui.pickedCol })}`);
    assert(pim2Ui.front.modelY && pim2Ui.front.anchor && pim2Ui.front.price && pim2Ui.front.drive && pim2Ui.front.battery && pim2Ui.front.hv, `详情页竞品对标 Tab 未展示 anchorTrim 单版型参考: ${JSON.stringify(pim2Ui.front)}`);
    assert(pim2Ui.kpChips.some(t => t.startsWith('全部业务线')) && ['销', '交', '服', '通', '管'].every(b => pim2Ui.kpChips.some(t => t.startsWith(b + ' '))) && pim2Ui.heroBizTags.includes('销') && pim2Ui.heroBizTags.includes('通') && pim2Ui.fuFilterOk && pim2Ui.fuNodes === 8, `KP 业务线结构化筛选/徽标异常: ${JSON.stringify({ chips: pim2Ui.kpChips, tags: pim2Ui.heroBizTags, fuOk: pim2Ui.fuFilterOk, fuNodes: pim2Ui.fuNodes })}`);
    assert(pim2Ui.editBizChecks.length === 5 && pim2Ui.editBizChecks.filter(x => x.checked).map(x => x.name).sort().join(',') === ['bizLine_服', 'bizLine_销'].sort().join(',') && pim2Ui.kpSaved.bizLine === '销/交/服' && pim2Ui.kpSaved.bizLines === '销,交,服' && pim2Ui.newBizCheckCount === 5, `KP 编辑/新增多选业务线异常: ${JSON.stringify({ checks: pim2Ui.editBizChecks, saved: pim2Ui.kpSaved, newCnt: pim2Ui.newBizCheckCount })}`);
    assert(!pim2Ui.salesGuardAdd && !pim2Ui.salesGuardDel && pim2Ui.salesBlocked, `非 isOwner 未硬拦截竞品版型维护: ${JSON.stringify({ add: pim2Ui.salesGuardAdd, del: pim2Ui.salesGuardDel, blocked: pim2Ui.salesBlocked })}`);
    assert(pim2Ui.editor.hasBox && pim2Ui.editor.cards === 2 && pim2Ui.editor.hasAdd && pim2Ui.editor.inputs === 20 && pim2Ui.rangeAfterAdd === '23.19万 - 29.99万' && pim2Ui.delModalOk && pim2Ui.rangeAfterDel === '23.19万 - 27.19万' && pim2Ui.rowsAfterDel === 2 && pim2Ui.saveOk, `cmpEdit 竞品 trims[] 维护/二次确认/汇总刷新/保存异常: ${JSON.stringify({ editor: pim2Ui.editor, add: pim2Ui.rangeAfterAdd, delModal: pim2Ui.delModalOk, del: pim2Ui.rangeAfterDel, rows: pim2Ui.rowsAfterDel, save: pim2Ui.saveOk })}`);
    assert(pim2Ui.editor.noPlusDup && pim2Ui.editor.addBtnText === '添加版型', `cmpEdit 添加版型按钮存在重复加号: ${JSON.stringify({ text: pim2Ui.editor.addBtnText, noPlusDup: pim2Ui.editor.noPlusDup })}`);
    assert(pim2Ui.editor.bevNoErev && pim2Ui.editor.minInputW >= 140 && pim2Ui.editor.delNotClipped && pim2Ui.editor.footStatic, `cmpEdit BEV 版型卡片布局/字段/输入框宽度/删除按钮/底栏异常: ${JSON.stringify({ bevNoErev: pim2Ui.editor.bevNoErev, minInputW: pim2Ui.editor.minInputW, delNotClipped: pim2Ui.editor.delNotClipped, footStatic: pim2Ui.editor.footStatic })}`);
    assert(pim2Ui.erevBox.cards === 2 && pim2Ui.erevBox.inputs === 24 && pim2Ui.erevBox.hasComb && pim2Ui.erevBox.hasFuel && pim2Ui.erevBox.hasErevLabels && pim2Ui.erevBox.minInputW >= 140 && pim2Ui.erevBox.delNotClipped, `cmpEdit EREV 版型卡片增程字段/宽度/删除按钮异常: ${JSON.stringify(pim2Ui.erevBox)}`);

    // 3. 恢复现场后做三视口零水平溢出校验
    await page.evaluate((raw) => {
      const s = JSON.parse(raw);
      db.competitors = s.competitors;
      db.tickets = s.tickets;
      db.lecturers = s.lecturers;
      db.trainingSchedules = s.trainingSchedules;
      db.projects = s.projects;
      db.kps = s.kps;
      compModalState = null;
      closeModal();
      view.cmpPicker = null;
      view.cmpCols = null;
      view.kpBizFilter = 'all';
      switchActor('hq');
      save();
      nav('home');
    }, pim2Backup);
    for (const vp of [{ w: 1440, h: 900 }, { w: 1280, h: 800 }, { w: 390, h: 844 }]) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      const geom = await page.evaluate(() => {
        closeModal();
        const ov = () => Math.round(document.documentElement.scrollWidth - window.innerWidth);
        switchActor('sales');
        const su7max = variants.findIndex(v => v[0] === '新一代 SU7' && v[1] === 'Max');
        nav('compare', { cmpCols: [su7max, 'cmp:CMP-01:长续航全轮驱动版'], diff: false, hideEmpty: false });
        const compareOv = ov();
        view.cmpPicker = { open: true, mode: 'replace', colPos: 1, q: '', camp: 'comp', pt: 'all', series: 'comp:Tesla' };
        render(true);
        const pickerOv = ov();
        view.cmpPicker = null;
        switchActor('hq');
        view.kpBizFilter = '服';
        nav('kp', { kpId: 'KP-P01', kpTab: 'docs' });
        const kpOv = ov();
        openCompEditModal('CMP-01');
        const cmpEditOv = ov();
        const trimInputs = [...document.querySelectorAll('#compTrimsBox [data-comp-trim-f]')];
        const trimMinW = trimInputs.length ? Math.round(Math.min(...trimInputs.map(e => e.getBoundingClientRect().width))) : 0;
        const trimCards = [...document.querySelectorAll('#compTrimsBox .cmp-trim-card')];
        const delBtns = [...document.querySelectorAll('#compTrimsBox [data-a="compTrimDel"]')];
        const delNotClipped = delBtns.length === trimCards.length && delBtns.every((b, i) => {
          const r = b.getBoundingClientRect(), c = trimCards[i]?.getBoundingClientRect();
          return !!c && r.width > 0 && r.height > 0 && r.left >= c.left - 1 && r.right <= c.right + 1 && r.right <= window.innerWidth;
        });
        compModalState = null;
        view.kpBizFilter = 'all';
        view.cmpCols = null;
        closeModal();
        nav('home');
        return { compareOv, pickerOv, kpOv, cmpEditOv, trimMinW, delNotClipped };
      });
      assert(geom.compareOv <= 1 && geom.pickerOv <= 1 && geom.kpOv <= 1 && geom.cmpEditOv <= 1, `PIM-PHASE2 ${vp.w}×${vp.h} 出现水平溢出: ${JSON.stringify(geom)}`);
      assert(geom.trimMinW >= 140 && geom.delNotClipped, `PIM-PHASE2 ${vp.w}×${vp.h} 版型卡片输入框宽度不足或删除按钮被裁切: ${JSON.stringify(geom)}`);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    assert(errors.length === pim2ErrBase, `PIM-PHASE2 期间出现控制台/页面报错: ${errors.slice(pim2ErrBase).join(' | ')}`);
    pass('PIM-PHASE2', 'Item 41 Phase 2 竞品版型子表 + 门店/KP/项目主数据单源收敛验证通过', 'trims=4x2, compare=单版型PK, kpBizLines=32/12, vp=1440/1280/390');
  } catch (e) {
    if (pim2Backup) {
      await page.evaluate((raw) => {
        try {
          const s = JSON.parse(raw);
          db.competitors = s.competitors;
          db.tickets = s.tickets;
          db.lecturers = s.lecturers;
          db.trainingSchedules = s.trainingSchedules;
          db.projects = s.projects;
          db.kps = s.kps;
        } catch {}
        compModalState = null;
        closeModal();
        view.cmpPicker = null;
        view.cmpCols = null;
        view.kpBizFilter = 'all';
        switchActor('hq');
        try { save(); nav('home'); } catch {}
      }, pim2Backup).catch(() => {});
    }
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    fail('PIM-PHASE2', 'Item 41 Phase 2 竞品版型子表与主数据单源收敛验证', e.message);
  }

  // MATRIX-UNIFIED: Item 42 车型详情「版型与参数」合二为一为 L1/L2/L3 分栏版型矩阵 + 中台新增版本补录闭环 + seatVent 穿帮清零
  let muLsBackup = null, muKeyBackup = null;
  try {
    const muErrBase = errors.length;
    await page.setViewportSize({ width: 1440, height: 900 });
    muKeyBackup = await page.evaluate(() => key);
    muLsBackup = await page.evaluate((k) => localStorage.getItem(k), muKeyBackup);

    // 0. 确保 YU7 GT 存在且前台可见（幂等准备）
    await page.evaluate(() => {
      closeModal(); dirty = false; switchActor('hq');
      ensureVehicles();
      if (!vehRecordByName('YU7 GT')) {
        saveNewVehicle({ spuCode: 'SPU-YU7GT-2027', status: '在售主力', inheritFrom: 'YU7', name: 'YU7 GT' });
      }
      const gt = vehRecordByName('YU7 GT');
      if (gt) {
        gt.status = '在售主力'; gt.draft = null; gt.catalogStatus = '预售';
        (gt.trims || []).forEach(t => { if (!t.trimStatus) t.trimStatus = '预售'; });
      }
      syncVehicleRegistries(); save();
    });

    // 1. 阅读态：上部只展示 1 次「车系共性 · L1 中台主档」+ 下部唯一 L1/L2/L3 分栏矩阵，无纵向重复块、无 seatVent、scope 徽标不拉伸
    for (const carName of ['YU7 GT', '新一代 SU7']) {
      for (const pageKind of ['models', 'vehAdmin']) {
        const readCheck = await page.evaluate(({ carName, pageKind }) => {
          closeModal(); switchActor(pageKind === 'vehAdmin' ? 'hq' : 'sales');
          view.vehDiffOnly = false; view.vehSpecOpen = {}; view.vehEditMode = false;
          nav(pageKind, { modelId: carName, vehTab: 'spec', vehEditMode: false });
          const main = document.querySelector('main');
          const mainTxt = main?.innerText || '';
          const seriesBands = [...document.querySelectorAll('.veh-series-band')];
          const seriesBand = seriesBands[0];
          const seriesTxt = seriesBand?.innerText || '';
          const tables = [...document.querySelectorAll('main .vtm-table')];
          const tbl = tables[0];
          const groupBtns = [...document.querySelectorAll('.vtm-table .vtm-group-btn')].map(b => b.innerText.replace(/\s+/g, ' ').trim());
          const rows = [...document.querySelectorAll('.vtm-table tbody tr:not(.vtm-group-row)')];
          const rowNames = rows.map(tr => (tr.querySelector('.vtm-row-name')?.textContent || '').trim());
          const dupNames = rowNames.filter((n, i) => rowNames.indexOf(n) !== i);
          const verticalLegacyCount = document.querySelectorAll('main .vf-layer-sec, main .vf-tpl-group-block, main .vf-layer-row').length;
          const enKeys = ['seatVent','seat_vent_massage','hv_platform','fast_charge_10_80','cold_range_retention','aero_brake','aero_wing','trunk_vol_std','trunk_vol_folded','comfort_zero_gravity','comfort_fridge','comfort_opts','zero_to_100','top_speed','brake_100_0','optImpact','trimStatus'];
          const thTexts = [...document.querySelectorAll('.vtm-table tbody th')].map(th => th.innerText || '');
          const leaked = enKeys.filter(k => mainTxt.includes(k) || thTexts.some(t => t.includes(k)) || rowNames.some(t => t.includes(k)));
          const scopeStyles = [...document.querySelectorAll('.veh-scope-tag, .vf-mbadge.is-scope')].slice(0, 30).map(el => {
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            return { d: cs.display, ws: cs.whiteSpace, w: Math.round(r.width), h: Math.round(r.height) };
          });
          const seriesGridLabels = [...(seriesBand?.querySelectorAll('.veh-series-grid > span > small') || [])].map(s => s.textContent.trim());
          const tip = document.querySelector('.vtm-tip')?.innerText || '';
          return {
            seriesBandCount: seriesBands.length, tableCount: tables.length, verticalLegacyCount,
            seriesTxt, seriesGridLabels, groupBtns, rowNames, dupNames, leaked, scopeStyles, tip,
            hasEditOnlyBtns: ['vehAddTrim','vehSimNewTrim','vehApplyTrimFieldAll'].some(a => !!document.querySelector(`main [data-a="${a}"]`)) || !!document.querySelector('main input[data-veh-cell]')
          };
        }, { carName, pageKind });
        assert(readCheck.seriesBandCount === 1 && readCheck.tableCount === 1, `${carName}/${pageKind} 共性条或矩阵不是唯一一张: ${JSON.stringify({ b: readCheck.seriesBandCount, t: readCheck.tableCount })}`);
        assert(readCheck.verticalLegacyCount === 0, `${carName}/${pageKind} 仍存在重复的纵向 L1/L2/L3 参数块: ${readCheck.verticalLegacyCount}`);
        assert(readCheck.seriesTxt.includes('车系共性 · 中台同步') && readCheck.seriesTxt.includes('指导价区间'), `${carName}/${pageKind} 缺少车系共性 L1 中台主档或指导价区间`);
        assert(['代际与年款','动力形式','车身形态','资料批次','一句话定位','适用人群'].every(l => readCheck.seriesGridLabels.some(x => x.includes(l))), `${carName}/${pageKind} 车系共性字段不齐: ${JSON.stringify(readCheck.seriesGridLabels)}`);
        assert(readCheck.groupBtns.some(t => t.includes('中台同步')) && readCheck.groupBtns.some(t => t.includes('车型模板')) && readCheck.groupBtns.some(t => t.includes('本车专属')), `${carName}/${pageKind} 矩阵未按 L1/L2/L3 分栏: ${JSON.stringify(readCheck.groupBtns)}`);
        assert(readCheck.dupNames.length === 0, `${carName}/${pageKind} 矩阵内参数重复出现: ${JSON.stringify(readCheck.dupNames)}`);
        assert(readCheck.leaked.length === 0, `${carName}/${pageKind} 泄露英文键名: ${JSON.stringify(readCheck.leaked)}`);
        assert(readCheck.tip === '阅读模式只看不改；如需按版本维护价格或中台同步/车型模板/本车专属参数，请切到「维护模式」。', `${carName}/${pageKind} 阅读态操作提示不符: ${readCheck.tip}`);
        assert(!readCheck.hasEditOnlyBtns, `${carName}/${pageKind} 阅读态矩阵出现行内编辑或新增维护按钮`);
        assert(readCheck.scopeStyles.length > 0 && readCheck.scopeStyles.every(s => s.d === 'inline-flex' && s.ws === 'nowrap' && s.w < 200), `${carName}/${pageKind} scope 徽标样式异常或被拉伸: ${JSON.stringify(readCheck.scopeStyles.filter(s => !(s.d === 'inline-flex' && s.ws === 'nowrap' && s.w < 200)).slice(0, 5))}`);
      }
    }

    // 2. YU7 GT L2 性能差异参数直接出现在矩阵中，维护态逐版本改不同值 + 应用到全系 + 刷新不丢
    await page.evaluate(() => { switchActor('hq'); nav('vehAdmin', { modelId: 'YU7 GT', vehEditMode: false, vehTab: 'spec' }); });
    const yu7ReadRows = await page.evaluate(() => [...document.querySelectorAll('.vtm-table tbody tr:not(.vtm-group-row) .vtm-row-name')].map(el => el.textContent.trim()));
    for (const lbl of ['零百加速','最高车速','100-0 制动距离','空气动力学/刹车配置','固定式大尾翼','10%-80% 快充时长','低温续航保持率','座椅通风按摩']) {
      assert(yu7ReadRows.filter(x => x === lbl).length === 1, `YU7 GT 矩阵行「${lbl}」应恰好出现 1 次（实际 ${yu7ReadRows.filter(x => x === lbl).length}）`);
    }
    const yu7ReadPerfVals = await page.evaluate(() => {
      const vals = lbl => {
        const tr = [...document.querySelectorAll('.vtm-table tbody tr:not(.vtm-group-row)')].find(r => (r.querySelector('.vtm-row-name')?.textContent || '').trim() === lbl);
        return tr ? [...tr.querySelectorAll('td')].map(td => td.innerText.trim()) : [];
      };
      return { zero: vals('零百加速'), top: vals('最高车速'), wing: vals('固定式大尾翼') };
    });
    assert(yu7ReadPerfVals.zero[0].includes('3.2') && yu7ReadPerfVals.zero[1].includes('2.6') && yu7ReadPerfVals.top[0].includes('240') && yu7ReadPerfVals.top[1].includes('280'), `YU7 GT 阅读态未直接展示 L2 分版本参数值: ${JSON.stringify(yu7ReadPerfVals)}`);

    await page.evaluate(() => {
      switchActor('hq'); view.vehMasterUnlocked = true;
      nav('vehAdmin', { modelId: 'YU7 GT', vehEditMode: true, vehTab: 'spec' });
      const live = vehRecordByName('YU7 GT');
      if (live) live.draft = null;
      nav('vehAdmin', { modelId: 'YU7 GT', vehEditMode: true, vehTab: 'spec' });
    });
    const editUiCheck = await page.evaluate(() => ({
      tip: document.querySelector('.vtm-tip')?.innerText || '',
      hasAddTrim: !!document.querySelector('[data-a="vehAddTrim"]'),
      hasSimNew: !!document.querySelector('[data-a="vehSimNewTrim"]'),
      applyCount: document.querySelectorAll('[data-a="vehApplyTrimFieldAll"]').length
    }));
    assert(editUiCheck.tip === '直接按「版本列 × 参数行」填写；同值项可点「应用到全系版型」，新增版型可从老版型一键复制配置。', `维护态提示语不符: ${editUiCheck.tip}`);
    assert(editUiCheck.hasAddTrim && editUiCheck.hasSimNew && editUiCheck.applyCount > 0, `维护态缺少新增版型/模拟中台新增版型/应用到全系按钮: ${JSON.stringify(editUiCheck)}`);

    const perTrimEdits = [
      ['zero_to_100', '3.2 s', '2.6 s'],
      ['top_speed', '240 km/h', '280 km/h'],
      ['brake_100_0', '34.5 m', '32.1 m'],
      ['aero_brake', '六活塞卡钳 + 划线盘', '碳陶制动盘 + 十活塞卡钳'],
      ['aero_wing', '选装', '标配']
    ];
    for (const [key, proVal, gtVal] of perTrimEdits) {
      for (const [trimName, val] of [['Pro 性能版', proVal], ['GT 旗舰版', gtVal]]) {
        await page.evaluate(({ trimName, key, val }) => {
          const inp = document.querySelector(`input[data-veh-cell="YU7 GT|${trimName}|${key}"]`);
          if (!inp) throw new Error(`未找到行内输入框: ${trimName} ${key}`);
          inp.value = val;
          inp.dispatchEvent(new Event('change', { bubbles: true }));
        }, { trimName, key, val });
      }
    }
    // 应用到全系版型：对 fast_charge_10_80 填一个值并点应用到全系
    await page.evaluate(() => {
      const inp = document.querySelector('input[data-veh-cell="YU7 GT|Pro 性能版|top_speed"]');
      inp.value = '250 km/h';
      inp.dispatchEvent(new Event('change', { bubbles: true }));
      document.querySelector('[data-a="vehApplyTrimFieldAll"][data-v="YU7 GT|Pro 性能版|top_speed"]')?.click();
    });
    const applyAllGt = await page.evaluate(() => {
      const { target } = vehWorkObj('YU7 GT');
      return (target?.trims || []).map(t => t.top_speed);
    });
    assert(applyAllGt.length >= 2 && applyAllGt.every(v => v === '250 km/h'), `应用到全系版型未同步 top_speed: ${JSON.stringify(applyAllGt)}`);
    // 恢复 Pro / GT 各自差异值，并确保 cold_range_retention 全系默认、fast_charge_10_80 留空以便后续闭环验证
    for (const [trimName, val] of [['Pro 性能版', '240 km/h'], ['GT 旗舰版', '280 km/h']]) {
      await page.evaluate(({ trimName, val }) => {
        const inp = document.querySelector(`input[data-veh-cell="YU7 GT|${trimName}|top_speed"]`);
        inp.value = val;
        inp.dispatchEvent(new Event('change', { bubbles: true }));
      }, { trimName, val });
    }

    // 3. L3「+ 添加本车专属参数」新增后立即作为 L3 矩阵行出现
    await page.click('.vtm-group-row[data-layer="L3"] [data-a="vehAddCustomRow"]');
    await page.fill('form[data-f="addCustomSpecRow"] input[name="label"]', '后轮主动转向角度');
    await page.fill('form[data-f="addCustomSpecRow"] input[name="defaultVal"]', '±5°');
    await page.click('form[data-f="addCustomSpecRow"] button.primary');
    const l3AddRes = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('.vtm-table tbody tr:not(.vtm-group-row)')];
      const match = rows.filter(tr => (tr.querySelector('.vtm-row-name')?.textContent || '').trim() === '后轮主动转向角度');
      const inputs = match.length ? match[0].querySelectorAll('input[data-veh-cell*="custom:"]').length : 0;
      const csr = (vehWorkObj('YU7 GT').target?.customSpecRows || []).find(r => r.label === '后轮主动转向角度');
      return { count: match.length, inputs, inL3: match[0]?.dataset.layer === 'L3', vals: csr ? Object.values(csr.vals) : [] };
    });
    assert(l3AddRes.count === 1 && l3AddRes.inL3 && l3AddRes.inputs >= 2 && l3AddRes.vals.every(v => v === '±5°'), `L3 新增专属参数未立即出现在 L3 矩阵分栏: ${JSON.stringify(l3AddRes)}`);

    // 刷新页面验证持久化（localStorage 草稿不丢）
    await page.evaluate(() => { dirty = false; save(); });
    await page.reload();
    await page.waitForSelector('header');
    await page.evaluate(() => { switchActor('hq'); view.vehMasterUnlocked = true; nav('vehAdmin', { modelId: 'YU7 GT', vehEditMode: true, vehTab: 'spec' }); });
    const afterReload = await page.evaluate(() => {
      const val = (tn, k) => document.querySelector(`input[data-veh-cell="YU7 GT|${tn}|${k}"]`)?.value || '';
      return {
        pro0_100: val('Pro 性能版', 'zero_to_100'), gt0_100: val('GT 旗舰版', 'zero_to_100'),
        proBrake: val('Pro 性能版', 'brake_100_0'), gtBrake: val('GT 旗舰版', 'brake_100_0'),
        proWing: val('Pro 性能版', 'aero_wing'), gtWing: val('GT 旗舰版', 'aero_wing'),
        l3Kept: [...document.querySelectorAll('.vtm-row-name')].filter(e => e.textContent.trim() === '后轮主动转向角度').length === 1
      };
    });
    assert(afterReload.pro0_100 === '3.2 s' && afterReload.gt0_100 === '2.6 s'
      && afterReload.proBrake === '34.5 m' && afterReload.gtBrake === '32.1 m'
      && afterReload.proWing === '选装' && afterReload.gtWing === '标配'
      && afterReload.l3Kept, `刷新后逐版型差异值或 L3 参数丢失: ${JSON.stringify(afterReload)}`);

    // 4. 模拟中台新增版型 → 待补录微标 + 全系默认继承 → 复制配置不改价/名 → 补齐后微标消退 + 二次点击防重 + RBAC
    const demoFlow = await page.evaluate(() => {
      if (db.actor !== 'hq') switchActor('hq');
      nav('vehAdmin', { modelId: 'YU7 GT', vehEditMode: true, vehTab: 'spec' });
      const { target } = vehWorkObj('YU7 GT');
      ensureVehicleLayerFields(target);
      // 预设一个 L2 全系默认值，验证新合入版本自动继承默认且不重复计入待补录
      target.tplFieldValues.cold_range_retention = { value: '72%', unit: '%', caliber: '-7℃ CLTC', visibility: 'public', ttlDays: 90, source: 'manual', updatedAt: today(), scope: 'trim' };
      delete target.tplFieldValues.fast_charge_10_80;
      (target.trims || []).forEach(t => { delete t.fast_charge_10_80; });
      const live = vehRecordByName('YU7 GT');
      (live.trims || []).forEach(t => { delete t.fast_charge_10_80; });
      live.tplFieldValues.cold_range_retention = structuredClone(target.tplFieldValues.cold_range_retention);
      delete live.tplFieldValues.fast_charge_10_80;
      save(); nav('vehAdmin', { modelId: 'YU7 GT', vehEditMode: true, vehTab: 'spec' });
      return { beforeTrims: (live.trims || []).length };
    });
    await page.click('[data-a="vehSimNewTrim"]');
    const afterSim1 = await page.evaluate(() => {
      const live = vehRecordByName('YU7 GT');
      const { target } = vehWorkObj('YU7 GT');
      const t = (target?.trims || []).find(x => x.trim === '中台新增示例版');
      const lt = (live?.trims || []).find(x => x.trim === '中台新增示例版');
      const th = document.querySelector('.vtm-head-col[data-trim="中台新增示例版"]');
      const badge = th?.querySelector('.vtm-pending-badge');
      const pendItems = t ? trimPendingFillItems(target, t) : [];
      return {
        liveFound: !!lt, draftFound: !!t, catalogAddedAt: t?.catalogAddedAt || '', pendingFill: t?.pendingFill,
        coldInherited: t?.cold_range_retention || '', price: t?.price || '',
        badgeTxt: badge?.innerText || '', badgeN: +(badge?.dataset.pendingCount || 0),
        pendCount: pendItems.length, headTxt: th?.innerText || '',
        toast: document.getElementById('toast')?.textContent || ''
      };
    });
    assert(afterSim1.liveFound && afterSim1.draftFound && afterSim1.catalogAddedAt && afterSim1.pendingFill === true, `模拟中台新增版型未落库或未打标记: ${JSON.stringify(afterSim1)}`);
    assert(afterSim1.coldInherited.includes('72%'), `新同步版型未继承全系默认值: ${JSON.stringify(afterSim1.coldInherited)}`);
    assert(afterSim1.badgeN > 0 && afterSim1.badgeN === afterSim1.pendCount && afterSim1.badgeTxt === `新同步 · 待补录 ${afterSim1.badgeN} 项` && afterSim1.headTxt.includes('新同步 · 待补录'), `新同步版型表头待补录微标异常: ${JSON.stringify(afterSim1)}`);
    assert(afterSim1.toast.includes('已新增 1 个版型「中台新增示例版」') && afterSim1.toast.includes('请在下方矩阵补录车型模板与本车专属差异参数'), `模拟新增 toast 提示不符: ${afterSim1.toast}`);

    // 二次点击防重复
    await page.click('[data-a="vehSimNewTrim"]');
    const dupCnt = await page.evaluate(() => {
      const live = (vehRecordByName('YU7 GT')?.trims || []).filter(t => t.trim === '中台新增示例版').length;
      const draft = (vehWorkObj('YU7 GT').target?.trims || []).filter(t => t.trim === '中台新增示例版').length;
      return { live, draft };
    });
    assert(dupCnt.live === 1 && dupCnt.draft === 1, `二次点击模拟中台新增版型发生重复创建: ${JSON.stringify(dupCnt)}`);

    // UI 下拉「从其他版型复制配置」：不覆盖新价格/版型名/销售状态，拷入 L2/L3 差异
    await page.selectOption('select[data-k="vehCopyFromTrim"][data-trim="中台新增示例版"]', 'Pro 性能版');
    const afterCopy = await page.evaluate(() => {
      const { target } = vehWorkObj('YU7 GT');
      const t = (target.trims || []).find(x => x.trim === '中台新增示例版');
      const th = document.querySelector('.vtm-head-col[data-trim="中台新增示例版"]');
      const badge = th?.querySelector('.vtm-pending-badge');
      return {
        price: t?.price || '', trim: t?.trim || '', status: t?.trimStatus || '',
        zero: t?.zero_to_100 || '', brake: t?.brake_100_0 || '', brakeCfg: t?.aero_brake || '', wing: t?.aero_wing || '', top: t?.top_speed || '',
        l3Copied: t ? (target.customSpecRows || []).find(r => r.label === '后轮主动转向角度')?.vals?.[t.trim] : '',
        badgeN: badge ? +(badge.dataset.pendingCount || 0) : 0,
        badgeTxt: badge?.innerText || '',
        pendNow: t ? trimPendingFillItems(target, t).length : -1
      };
    });
    assert(afterCopy.price && afterCopy.price !== '35.99 万' && afterCopy.trim === '中台新增示例版' && afterCopy.status === '预售', `复制配置覆盖了新价格/版型名/销售状态: ${JSON.stringify(afterCopy)}`);
    assert(afterCopy.zero === '3.2 s' && afterCopy.brake === '34.5 m' && afterCopy.brakeCfg === '六活塞卡钳 + 划线盘' && afterCopy.wing === '选装' && afterCopy.top === '240 km/h' && afterCopy.l3Copied === '±5°', `复制配置未拷入 L2/L3 差异值: ${JSON.stringify(afterCopy)}`);
    assert(afterCopy.pendNow >= 1 && afterCopy.pendNow < afterSim1.pendCount && afterCopy.badgeN === afterCopy.pendNow, `复制后待补录计数未实时重算: ${JSON.stringify({ afterCopy, beforeN: afterSim1.pendCount })}`);

    // 通过矩阵行内 input 补齐剩余待补录项 → N=0 微标自动消退
    const remainingKeys = await page.evaluate(() => {
      const { target } = vehWorkObj('YU7 GT');
      const t = target.trims.find(x => x.trim === '中台新增示例版');
      return trimPendingFillItems(target, t).map(i => i.key);
    });
    assert(remainingKeys.length >= 1, '复制后预期仍有少量待补录项以验证手动补齐');
    for (const rk of remainingKeys) {
      await page.evaluate((rk) => {
        const inp = document.querySelector(`input[data-veh-cell="YU7 GT|中台新增示例版|${rk}"]`);
        if (inp) { inp.value = '已补录标准值'; inp.dispatchEvent(new Event('change', { bubbles: true })); }
      }, rk);
    }
    const afterFillAll = await page.evaluate(() => {
      const { target } = vehWorkObj('YU7 GT');
      const t = target.trims.find(x => x.trim === '中台新增示例版');
      const th = document.querySelector('.vtm-head-col[data-trim="中台新增示例版"]');
      return {
        pendNow: trimPendingFillItems(target, t).length,
        hasBadge: !!th?.querySelector('.vtm-pending-badge'),
        hasPendingText: (th?.innerText || '').includes('待补录')
      };
    });
    assert(afterFillAll.pendNow === 0 && !afterFillAll.hasBadge && !afterFillAll.hasPendingText, `全部补齐后「待补录」微标未自动消退: ${JSON.stringify(afterFillAll)}`);

    // 5. applyVehCommoditySync 增量合入中台新版本：老版型 L2/L3 不丢 + 新版本标记 + toast 文案
    const syncAdded = await page.evaluate(() => {
      const cat = ensureCommodityCatalog();
      const spu = cat.find(x => x.spuCode === 'SPU-YU7GT-2027' || x.name === 'YU7 GT');
      if (!spu) return { noSpu: true };
      spu.trims = (spu.trims || []).filter(t => t.trim !== 'GT 中台同步测试版');
      spu.trims.push({ trim: 'GT 中台同步测试版', price: '49.99 万', trimStatus: '预售', cltc: '605 km', drive: '三电机四驱', battery: '101 kWh 赛道电池', voltage: '800V 碳化硅高压平台' });
      const proBefore = structuredClone((vehRecordByName('YU7 GT').trims || []).find(t => t.trim === 'Pro 性能版'));
      const ok = applyVehCommoditySync({ carName: 'YU7 GT' });
      const live = vehRecordByName('YU7 GT');
      const nt = (live.trims || []).find(t => t.trim === 'GT 中台同步测试版');
      const proAfter = (live.trims || []).find(t => t.trim === 'Pro 性能版');
      return {
        ok, found: !!nt, catAt: nt?.catalogAddedAt || '', pf: nt?.pendingFill,
        priceKept: nt?.price === '49.99 万', oldL2Kept: proAfter?.zero_to_100 === proBefore?.zero_to_100 && proAfter?.brake_100_0 === proBefore?.brake_100_0,
        toast: document.getElementById('toast')?.textContent || '',
        inDraft: !!(live.draft && live.draft.trims.some(t => t.trim === 'GT 中台同步测试版'))
      };
    });
    assert(syncAdded.ok && syncAdded.found && syncAdded.catAt && syncAdded.pf === true && syncAdded.priceKept && syncAdded.oldL2Kept && syncAdded.inDraft, `applyVehCommoditySync 增量合入异常: ${JSON.stringify(syncAdded)}`);
    assert(syncAdded.toast === '已新增 1 个版型「GT 中台同步测试版」，请在下方矩阵补录车型模板与本车专属差异参数', `applyVehCommoditySync 新增版型 toast 文案不符: ${syncAdded.toast}`);

    // 6. 非 isOwner() 硬拦截（函数级 + guardAction + UI 按钮不可见）
    const rbacRes = await page.evaluate(() => {
      const beforeSu7 = JSON.stringify((vehRecordByName('新一代 SU7')?.trims || []));
      const r = {};
      ['sales', 'manager', 'regional', 'delivery', 'service'].forEach(role => {
        switchActor(role);
        r[role + '_sim'] = simulateCommodityNewTrim('新一代 SU7');
        r[role + '_copy'] = copyTrimConfigFrom('新一代 SU7', 'Pro', '标准版');
        r[role + '_addL3'] = addCustomSpecRow({ carName: '新一代 SU7', label: '越权专属参数', defaultVal: 'x' });
        r[role + '_cell'] = updateVehSpecCell('新一代 SU7', 'Pro', 'zero_to_100', '99.9 s');
        r[role + '_guard'] = guardAction('vehSimNewTrim', '', null, '新一代 SU7');
      });
      switchActor('sales');
      nav('vehAdmin', { modelId: '新一代 SU7', vehEditMode: true, vehTab: 'spec' });
      const uiBtnsAsSales = document.querySelectorAll('main [data-a="vehSimNewTrim"], main input[data-veh-cell]').length;
      const afterSu7 = JSON.stringify((vehRecordByName('新一代 SU7')?.trims || []));
      switchActor('hq');
      return { r, uiBtnsAsSales, unchanged: beforeSu7 === afterSu7 };
    });
    assert(rbacRes.unchanged && rbacRes.uiBtnsAsSales === 0 && Object.values(rbacRes.r).every(v => v === false || v === null), `非 isOwner() 写入未被硬拦截: ${JSON.stringify(rbacRes)}`);

    // 7. 全站所有车系矩阵行 / 对比页 / 编辑弹窗零英文键名泄露（含脏 label 防御测试）
    const leakScan = await page.evaluate(() => {
      const enKeys = ['seatVent','seat_vent_massage','hv_platform','fast_charge_10_80','cold_range_retention','aero_brake','aero_wing','trunk_vol_std','trunk_vol_folded','comfort_zero_gravity','comfort_fridge','zero_to_100','top_speed','brake_100_0'];
      const bad = [];
      closeModal(); switchActor('hq');
      const names = (db.vehicles || []).map(v => v.name);
      for (const name of names) {
        for (const editFlag of [false, true]) {
          nav('vehAdmin', { modelId: name, vehEditMode: editFlag, vehTab: 'spec' });
          const rowNames = [...document.querySelectorAll('.vtm-table tbody .vtm-row-name')].map(el => el.textContent || '');
          const rowThs = [...document.querySelectorAll('.vtm-table tbody tr:not(.vtm-group-row) th')].map(th => th.innerText || '');
          const leaked = enKeys.filter(k => rowNames.some(x => x.includes(k)) || rowThs.some(x => x.includes(k)));
          const snakeLeaked = rowNames.filter(x => /[a-z]+_[a-z]+/i.test(x));
          if (leaked.length || snakeLeaked.length) bad.push({ name, editFlag, leaked, snakeLeaked });
        }
      }
      // 故意塞入英文 key 作为 label 的脏数据，验证 label 映射兜底也不穿帮
      const probeVeh = {
        name: '键名防穿帮探针车', status: '在售主力', powertrain: 'bev', bodyType: '纯电轿车', gen: '2026 款', batch: '2026 年 12 月', templateId: 'tpl-bev',
        trims: [{ trim: '标准版', price: '20.00 万', trimStatus: '在售', seatVent: '前排标配' }],
        customFields: [{ id: 'cf-probe-en', key: 'seatVent', label: 'seatVent', value: '前排标配' }, { id: 'cf-probe-hv', key: 'hv_platform', label: 'hv_platform', value: '800V' }],
        customSpecRows: [], tplFieldValues: {}, fieldOverrides: {}, fieldMeta: {}
      };
      db.vehicles.push(probeVeh);
      syncVehicleRegistries();
      nav('vehAdmin', { modelId: '键名防穿帮探针车', vehEditMode: false, vehTab: 'spec' });
      const probeRows = [...document.querySelectorAll('.vtm-table tbody .vtm-row-name')].map(el => el.textContent.trim());
      const probeOk = probeRows.includes('座椅通风按摩') && probeRows.filter(x => x === '座椅通风按摩').length === 1 && probeRows.includes('高压平台架构') && !probeRows.some(x => enKeys.some(k => x.includes(k)));
      db.vehicles = db.vehicles.filter(v => v.name !== '键名防穿帮探针车');
      syncVehicleRegistries();

      // 编辑弹窗（新增版型）标签无英文键名
      openAddTrimModal('新一代 SU7');
      const modalTxt = document.querySelector('.modal')?.innerText || '';
      const modalLeak = enKeys.filter(k => modalTxt.includes(k));
      closeModal();

      // 对比页标签无英文键名
      const gtIdx = variants.findIndex(v => v[0] === 'YU7 GT');
      const su7Idx = variants.findIndex(v => v[0] === '新一代 SU7');
      nav('compare', { cmpCols: [gtIdx >= 0 ? gtIdx : 0, su7Idx >= 0 ? su7Idx : 0], diff: false, hideEmpty: false, cmpShowMore: true });
      const cmpLbls = [...document.querySelectorAll('.cmp-row .cmp-lbl')].map(el => el.innerText || '');
      const cmpLeak = enKeys.filter(k => cmpLbls.some(l => l.includes(k)));
      return { bad, probeOk, probeRows: probeRows.filter(x => x.includes('座椅') || x.includes('高压')), modalLeak, cmpLeak };
    });
    assert(leakScan.bad.length === 0, `车系矩阵行存在英文键名泄露: ${JSON.stringify(leakScan.bad)}`);
    assert(leakScan.probeOk, `英文键名 label 兜底中文映射失败: ${JSON.stringify(leakScan.probeRows)}`);
    assert(leakScan.modalLeak.length === 0 && leakScan.cmpLeak.length === 0, `编辑弹窗或对比页存在英文键名泄露: ${JSON.stringify({ modal: leakScan.modalLeak, cmp: leakScan.cmpLeak })}`);

    // 8. XSS 严格转义探针（L3 参数名 + 矩阵行内值）
    const xssRes = await page.evaluate(() => {
      switchActor('hq');
      nav('vehAdmin', { modelId: '新一代 SU7', vehEditMode: true, vehTab: 'spec' });
      view.vehMasterUnlocked = true;
      window.__item42Xss = 0;
      const l3Label = '<img src=x onerror="window.__item42Xss=1">';
      const okAdd = addCustomSpecRow({ carName: '新一代 SU7', label: l3Label, defaultVal: '<script>window.__item42Xss=2</script>' });
      const okCell = updateVehSpecCell('新一代 SU7', 'Pro', 'zero_to_100', '<img src=x onerror="window.__item42Xss=3">');
      const table = document.querySelector('.vtm-table');
      return {
        okAdd, okCell, xss: window.__item42Xss,
        imgsInTable: table?.querySelectorAll('img').length || 0,
        scriptsInTable: table?.querySelectorAll('script').length || 0,
        textKeptLiteral: (table?.innerText || '').includes('<img src=x')
      };
    });
    assert(xssRes.okAdd && xssRes.okCell && xssRes.xss === 0 && xssRes.imgsInTable === 0 && xssRes.scriptsInTable === 0 && xssRes.textKeptLiteral, `XSS 探针未被安全转义: ${JSON.stringify(xssRes)}`);

    // 9. 1440×900 / 1280×800 / 390×844 全零页面水平溢出 + 390px 首列吸底固定与输入框可读
    for (const vp of [{ w: 1440, h: 900 }, { w: 1280, h: 800 }, { w: 390, h: 844 }]) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      const ovRes = await page.evaluate(({ carList }) => {
        const out = [];
        for (const name of carList) {
          closeModal(); view.vehSpecOpen = {}; view.vehDiffOnly = false;
          switchActor('hq'); view.vehMasterUnlocked = true;
          nav('vehAdmin', { modelId: name, vehEditMode: false, vehTab: 'spec' });
          const r1 = { docW: document.documentElement.scrollWidth, winW: window.innerWidth };
          nav('vehAdmin', { modelId: name, vehEditMode: true, vehTab: 'spec' });
          const r2 = { docW: document.documentElement.scrollWidth, winW: window.innerWidth };
          switchActor('sales');
          nav('models', { modelId: name, vehEditMode: false, vehTab: 'spec' });
          const r3 = { docW: document.documentElement.scrollWidth, winW: window.innerWidth };
          const stickyPos = getComputedStyle(document.querySelector('.vtm-table .vtm-sticky-col') || document.body).position;
          const firstInp = document.querySelector('input.vtm-inline-inp');
          const inpFont = firstInp ? parseFloat(getComputedStyle(firstInp).fontSize) : 13;
          out.push({ name, r1, r2, r3, stickyPos, inpFont });
        }
        switchActor('hq');
        return out;
      }, { carList: ['YU7 GT', '新一代 SU7'] });
      for (const item of ovRes) {
        for (const [k, g] of [['vehAdmin_read', item.r1], ['vehAdmin_edit', item.r2], ['models_read', item.r3]]) {
          assert(g.docW <= g.winW, `MATRIX-UNIFIED ${item.name} ${vp.w}px ${k} 页面横向溢出: docW=${g.docW} > winW=${g.winW}`);
        }
        if (vp.w === 390) {
          assert(item.stickyPos === 'sticky' && item.inpFont >= 12, `390px 首列未固定或字号过小: ${JSON.stringify({ sticky: item.stickyPos, font: item.inpFont })}`);
        }
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });

    // 10. 受保护契约哨兵检查
    const contract = await page.evaluate(() => {
      switchActor('hq'); nav('stats', { statSub: 'kp' });
      return {
        trainItems: (TOP_MODULES.find(m => m.id === 'train')?.items || []).length,
        schemaV: db.schemaVersion,
        kps: db.kps.length, hasKpP03: db.kps.some(k => k.id === 'KP-P03'),
        people: people.length,
        stores: DEFAULT_STORES.length,
        statTabs: document.querySelectorAll('.stat-tab-bar [data-a], .stat-tab-bar button').length,
        statBarCount: document.querySelectorAll('.stat-tab-bar').length,
        projClassesOk: db.projects.every(p => Array.isArray(p.classes) && p.classes.every(c => typeof c === 'string'))
      };
    });
    assert(contract.trainItems === 6 && contract.schemaV === 8 && contract.kps === 32 && !contract.hasKpP03 && contract.people === 12 && contract.stores === 7 && contract.projClassesOk, `受保护契约被破坏: ${JSON.stringify(contract)}`);

    // 11. R2 盲审修复回归：P1 按钮重复加号消除、P2 seriesScope 合并单列输入+无冗余按钮+applyTrimFieldToAll 防空写、P3 L1 未覆写按钮中性色
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => {
      closeModal();
      if (db.actor !== 'hq') switchActor('hq');
      const gt = vehRecordByName('YU7 GT'); if (gt) gt.draft = null;
      view.vehColdDismissed = true; view.vehMasterUnlocked = true;
      nav('vehAdmin', { modelId: 'YU7 GT', vehEditMode: true, vehTab: 'spec' });
    });
    const p1p2Dom = await page.evaluate(() => {
      const l3Btn = document.querySelector('.vtm-group-row[data-layer="L3"] [data-a="vehAddCustomRow"]');
      const trimCnt = (vehWorkObj('YU7 GT').target?.trims || []).length;
      const rows = [...document.querySelectorAll('.vtm-table tbody tr:not(.vtm-group-row)')];
      const seatTr = rows.find(r => (r.querySelector('.vtm-row-name')?.textContent || '').trim() === '二/三排空间');
      const tds = seatTr ? [...seatTr.querySelectorAll('td')] : [];
      const inp = tds[0]?.querySelector('input[data-veh-cell]');
      return {
        l3Text: l3Btn?.innerText.trim() || '', l3Svgs: l3Btn?.querySelectorAll('svg').length || 0,
        doublePlusAnywhere: document.body.innerText.includes('+ + 添加本车专属参数'),
        trimCnt, seatTdCount: tds.length, seatColSpan: tds[0]?.colSpan || 0,
        seatInpCount: seatTr?.querySelectorAll('input[data-veh-cell]').length || 0,
        seatPlaceholder: inp?.placeholder || '', seatApplyAll: seatTr?.querySelectorAll('[data-a="vehApplyTrimFieldAll"]').length ?? -1
      };
    });
    assert(p1p2Dom.l3Text === '添加本车专属参数' && p1p2Dom.l3Svgs === 1 && !p1p2Dom.doublePlusAnywhere, `P1 按钮仍存在重复加号: ${JSON.stringify(p1p2Dom)}`);
    assert(p1p2Dom.seatTdCount === 1 && p1p2Dom.seatColSpan === p1p2Dom.trimCnt && p1p2Dom.seatInpCount === 1
      && p1p2Dom.seatPlaceholder === '全系共用，填一次同步全部版型' && p1p2Dom.seatApplyAll === 0, `P2 车系共性行未合并为单个输入框或仍有多余应用到全系按钮: ${JSON.stringify(p1p2Dom)}`);

    await page.evaluate(() => {
      const inp = document.querySelector('.vtm-series-shared-box input[data-veh-cell]');
      inp.value = '大五座旗舰布局';
      inp.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const p2Sync = await page.evaluate(() => {
      const { target } = vehWorkObj('YU7 GT');
      const editVal = document.querySelector('.vtm-series-shared-box input[data-veh-cell]')?.value || '';
      const vs = (target?.trims || []).map(t => [target.name, t.trim]);
      const grps = buildTransposedSpecGroups(target, vs, { adminMode: true });
      const row = grps.flatMap(g => g.rows).find(r => r.key === 'row23_space');
      const readCells = row ? row.vals.map(c => c.v) : [];
      return { savedVal: target?.tplFieldValues?.row23_space?.value || '', editVal, readCells };
    });
    assert(p2Sync.savedVal === '大五座旗舰布局' && p2Sync.editVal === '大五座旗舰布局' && p2Sync.readCells.length >= 2 && p2Sync.readCells.every(v => v === '大五座旗舰布局'), `合并输入后未同步到全部版型: ${JSON.stringify(p2Sync)}`);

    const p2ApplyAll = await page.evaluate(() => {
      const { target } = vehWorkObj('YU7 GT');
      delete target.tplFieldValues.row23_space;
      const rEmpty = applyTrimFieldToAll('YU7 GT|Pro 性能版|row23_space');
      const stillUninit = !target.tplFieldValues.row23_space;
      const toastEmpty = document.getElementById('toast')?.textContent || '';
      // 未初始化但有可取值（旧 trunk_vol 拆分行）→ 安全初始化对象并写入
      target.tplFieldValues.trunk_vol = { value: '640/1580', unit: 'L' };
      delete target.tplFieldValues.trunk_vol_std;
      const rInit = applyTrimFieldToAll('YU7 GT|Pro 性能版|trunk_vol_std');
      const initObj = target.tplFieldValues.trunk_vol_std;
      const initOk = !!initObj && typeof initObj === 'object' && initObj.value === '640' && initObj.scope === 'series';
      return { rEmpty, stillUninit, toastEmpty, rInit, initOk };
    });
    assert(p2ApplyAll.rEmpty === false && p2ApplyAll.stillUninit && p2ApplyAll.toastEmpty.includes('暂无可应用'), `P2 未初始化空态 applyTrimFieldToAll 仍静默空写: ${JSON.stringify(p2ApplyAll)}`);
    assert(p2ApplyAll.rInit === true && p2ApplyAll.initOk, `P2 未初始化对象安全初始化写入失败: ${JSON.stringify(p2ApplyAll)}`);

    const p3Before = await page.evaluate(() => {
      const { target } = vehWorkObj('YU7 GT');
      delete target.fieldOverrides.gen;
      const live = vehRecordByName('YU7 GT');
      if (live) delete live.fieldOverrides.gen;
      render(true);
      const btn = [...document.querySelectorAll('.veh-series-band [data-a="vehL1OverrideModal"]')].find(b => b.innerText.trim() === '覆写');
      return { found: !!btn, cls: btn?.className || '', color: btn ? getComputedStyle(btn).color : '' };
    });
    const p3BtnHandle = await page.evaluateHandle(() => [...document.querySelectorAll('.veh-series-band [data-a="vehL1OverrideModal"]')].find(b => b.innerText.trim() === '覆写'));
    assert(p3BtnHandle && (await p3BtnHandle.evaluate(el => !!el)), 'P3 未找到未覆写态「覆写」按钮进行悬停测试');
    await p3BtnHandle.asElement().hover();
    const p3HoverColor = await p3BtnHandle.evaluate(el => getComputedStyle(el).color);
    assert(p3Before.found && !p3Before.cls.includes('blueText') && p3Before.cls.includes('veh-l1-ov-link') && p3Before.color === 'rgb(100, 116, 139)' && p3HoverColor === 'rgb(100, 116, 139)', `P3 未覆写按钮仍为橙色或悬停变橙: ${JSON.stringify({ ...p3Before, p3HoverColor })}`);

    const p3After = await page.evaluate(() => {
      saveL1Override({ carName: 'YU7 GT', fieldKey: 'gen', value: '2027 款 GT 覆写测试', caliber: '测试口径', ttlDays: '30' });
      const btn = [...document.querySelectorAll('.veh-series-band [data-a="vehL1OverrideModal"]')].find(b => b.innerText.trim() === '编辑覆写');
      return { found: !!btn, cls: btn?.className || '', hasFlag: (document.querySelector('.veh-series-band')?.innerText || '').includes('已覆写') };
    });
    assert(p3After.found && p3After.cls.includes('outline') && p3After.hasFlag, `P3 已覆写状态高亮「编辑覆写」或「已覆写」标记异常: ${JSON.stringify(p3After)}`);

    assert(errors.length === muErrBase, `MATRIX-UNIFIED 期间出现控制台/页面报错: ${errors.slice(muErrBase).join(' | ')}`);
    pass('MATRIX-UNIFIED', 'Item 42 统一 L1/L2/L3 分栏版型矩阵 + 中台新增版本补录闭环 + seatVent 清零 + XSS/RBAC/三视口验证通过', 'yu7gt+su7, pending=0-auto-hide, vp=1440/1280/390');
  } catch (e) {
    fail('MATRIX-UNIFIED', 'Item 42 统一版型矩阵与中台新增版本补录闭环验证', e.message);
  } finally {
    try {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.evaluate(() => { dirty = false; }).catch(() => {});
      if (muKeyBackup && muLsBackup !== null) {
        await page.evaluate(({ k, v }) => { localStorage.setItem(k, v); }, { k: muKeyBackup, v: muLsBackup });
      }
      await page.reload();
      await page.waitForSelector('header');
      await page.evaluate(() => { closeModal(); dirty = false; switchActor('hq'); nav('home'); });
    } catch (restoreErr) {
      console.error('MATRIX-UNIFIED restore error:', restoreErr.message);
    }
  }

  // ITEM42-R3: Item 42 R3 深修 scope 判定默认值 + 僵尸行清理 + 行内层级切换 + 维护条吸顶 + 全车型地毯式扫雷
  let r3KeyBackup = null, r3LsBackup = null;
  try {
    const r3ErrBase = errors.length;
    await page.setViewportSize({ width: 1440, height: 900 });
    r3KeyBackup = await page.evaluate(() => key);
    r3LsBackup = await page.evaluate((k) => localStorage.getItem(k), r3KeyBackup);

    // 1. scope 默认值/别名/模板默认与旧 localStorage 幂等纠正（不覆盖用户显式 scopeManual）
    const scopeDataCheck = await page.evaluate(() => {
      switchActor('hq'); closeModal(); dirty = false; ensureVehicles();
      for (const code of ['SPU-YU7GT-2027', 'SPU-SU7L-2027', 'SPU-MPV-2027']) {
        const spu = ensureCommodityCatalog().find(s => s.spuCode === code);
        if (spu && !vehRecordByName(spu.name)) saveNewVehicle({ spuCode: code, status: '在售主力' });
      }
      closeModal();
      const grps = ensureVehicleFieldTemplates(db);
      const gf = (gid, key) => grps.find(g => g.id === gid)?.fields.find(f => f.key === key);
      const familyLayout = gf('grp-family', 'seat_layout')?.scope;
      const seriesKept = ['row23_space','trunk_vol_std','trunk_vol_folded'].every(k => gf('grp-family', k)?.scope === 'series');

      // 旧工作区错误标为 series 的字段幂等纠正
      const oldTplDb = {
        vehicleFieldTemplates: [{
          id: 'grp-test-old', name: '旧测试组', match: { keywords: ['__不命中__'] },
          fields: [
            { key: 'cf_seat_promoted', label: '座椅通风按摩', scope: 'series' },
            { key: 'seat_vent_massage', label: '座椅通风', scope: 'trim' },
            { key: 'cf_layout_dup', label: '座椅布局', scope: 'series' },
            { key: 'seat_layout', label: '座椅布局', scope: 'series' },
            { key: 'row23_space', label: '二/三排空间', scope: 'series' },
            { key: 'custom_keep_s', label: '手工指定共性字段', scope: 'series', scopeManual: true },
            { key: 'new_no_scope_cfg', label: '后排按摩模式', scope: '' }
          ]
        }]
      };
      const normTpls = ensureVehicleFieldTemplates(oldTplDb).find(g => g.id === 'grp-test-old').fields;
      const nf = k => normTpls.find(f => f.key === k);

      // 沉淀默认 trim + 新建 L2 默认 trim
      const su7 = vehRecordByName('新一代 SU7'), yu7 = vehRecordByName('YU7');
      su7.customFields.push({ id: 'cf-r3-t1', key: 'cf_r3_t1', label: 'R3沉淀测试遮阳帘', value: '电动遮阳帘' });
      yu7.customFields.push({ id: 'cf-r3-t2', key: 'cf_r3_t2', label: 'R3沉淀测试遮阳帘', value: '手动遮阳帘' });
      promoteCustomFieldToTemplate('grp-bev|R3沉淀测试遮阳帘');
      const promotedFd = ensureVehicleFieldTemplates(db).find(g => g.id === 'grp-bev').fields.find(f => f.label === 'R3沉淀测试遮阳帘');
      const promoteScope = promotedFd?.scope || '';
      const promoteValKept = (vehRecordByName('新一代 SU7').tplFieldValues[promotedFd?.key] || {}).value === '电动遮阳帘';
      addFieldTplRow({ groupId: 'grp-bev', label: 'R3新建默认字段' });
      const addedScope = ensureVehicleFieldTemplates(db).find(g => g.id === 'grp-bev').fields.find(f => f.label === 'R3新建默认字段')?.scope;
      saveL3CustomField({ carName: '新一代 SU7', label: 'R3L3转模板字段', value: '标配', scope: 'grp-bev' });
      const l3ToL2Scope = ensureVehicleFieldTemplates(db).find(g => g.id === 'grp-bev').fields.find(f => f.label === 'R3L3转模板字段')?.scope;

      return {
        seatAliasScope: fieldScopeOf({ key: 'seat_vent_massage' }), seatVentScope: fieldScopeOf({ key: 'seatVent' }),
        aliasMap: TRIM_FIELD_ALIASES.seat_vent_massage, familyLayout, seriesKept,
        legacyFix: {
          cfPromoted: nf('cf_seat_promoted')?.scope, layoutManual: nf('cf_layout_dup')?.scope,
          seatLayoutDupCount: normTpls.filter(f => String(f.label) === '座椅布局').length,
          row23: nf('row23_space')?.scope, manualKept: nf('custom_keep_s')?.scope, noScopeCfg: nf('new_no_scope_cfg')?.scope
        },
        promoteScope, promoteValKept, addedScope, l3ToL2Scope
      };
    });
    assert(scopeDataCheck.seatAliasScope === 'trim' && scopeDataCheck.seatVentScope === 'trim' && scopeDataCheck.aliasMap === 'seatVent', `seat_vent_massage 别名/scope 错误: ${JSON.stringify(scopeDataCheck)}`);
    assert(scopeDataCheck.familyLayout === 'trim' && scopeDataCheck.seriesKept, `座椅布局默认 scope 未改为 trim 或保留项误改: ${JSON.stringify(scopeDataCheck)}`);
    assert(scopeDataCheck.legacyFix.cfPromoted === 'trim' && scopeDataCheck.legacyFix.manualKept === 'series' && scopeDataCheck.legacyFix.noScopeCfg === 'trim' && scopeDataCheck.legacyFix.seatLayoutDupCount === 1, `旧错误 scope 幂等迁移异常: ${JSON.stringify(scopeDataCheck.legacyFix)}`);
    assert(scopeDataCheck.promoteScope === 'trim' && scopeDataCheck.promoteValKept && scopeDataCheck.addedScope === 'trim' && scopeDataCheck.l3ToL2Scope === 'trim', `沉淀/新建 L2 scope 默认未为 trim: ${JSON.stringify(scopeDataCheck)}`);

    // 2. 僵尸行 trunk_vol / comfort_opts / 别名双胞胎 迁移与数据零丢失
    const zombieMig = await page.evaluate(() => {
      const oldWs = {
        schemaVersion: 8,
        vehicleFieldTemplates: [{
          id: 'grp-family', name: '家庭测试组', match: { keywords: ['SUV'] },
          fields: [
            { key: 'trunk_vol', label: '后备厢容积', scope: 'series' },
            { key: 'trunk_vol_std', label: '后备厢常规容积', scope: 'series' },
            { key: 'trunk_vol_folded', label: '后备厢放倒容积', scope: 'series' },
            { key: 'comfort_opts', label: '舒适配置包', scope: 'trim' },
            { key: 'comfort_zero_gravity', label: '零重力座椅', scope: 'trim' },
            { key: 'comfort_fridge', label: '车载冷暖箱', scope: 'trim' }
          ]
        }],
        vehicles: [{
          name: '僵尸清理测试 SUV', powertrain: 'bev', bodyType: 'SUV', templateId: 'tpl-bev',
          trims: [{ trim: 'A', hv_platform: '800V 高压', seat_vent_massage: '前排标配' }, { trim: 'B', price: '20 万' }],
          tplFieldValues: {
            trunk_vol: { value: '480/1420', unit: 'L' },
            trunk_vol_std: { value: '490' },
            comfort_opts: { value: '零重力座椅 / 车载冷暖箱' }
          }
        }, {
          name: '非斜杠僵尸 SUV', powertrain: 'bev', bodyType: 'SUV', templateId: 'tpl-bev',
          trims: [{ trim: 'A', price: '21 万' }],
          tplFieldValues: { trunk_vol: { value: '约 680 L 备注容积', unit: '' } }
        }],
        docs: [], kps: [], classes: [], dicts: {}
      };
      migrateItem42R3Data(oldWs);
      const grps = ensureVehicleFieldTemplates(oldWs);
      const famKeys = grps.find(g => g.id === 'grp-family').fields.map(f => f.key);
      const v1 = oldWs.vehicles[0], v2 = oldWs.vehicles[1];
      const t0 = v1.trims[0];
      return {
        noTrunkZombieInTpl: !famKeys.includes('trunk_vol'), noComfortZombieInTpl: !famKeys.includes('comfort_opts'),
        trunkDeleted1: !('trunk_vol' in v1.tplFieldValues), stdKept: v1.tplFieldValues.trunk_vol_std.value === '490', foldSplit: v1.tplFieldValues.trunk_vol_folded?.value,
        v2StdPreserved: v2.tplFieldValues.trunk_vol_std?.value === '约 680 L 备注容积' && !('trunk_vol' in v2.tplFieldValues),
        t0Voltage: t0.voltage, noOldHv: !('hv_platform' in t0), t0Seat: t0.seatVent, noOldSeat: !('seat_vent_massage' in t0)
      };
    });
    assert(zombieMig.noTrunkZombieInTpl && zombieMig.noComfortZombieInTpl && zombieMig.trunkDeleted1 && zombieMig.stdKept && zombieMig.foldSplit === '1420', `trunk_vol/comfort_opts 僵尸迁移或去重失败: ${JSON.stringify(zombieMig)}`);
    assert(zombieMig.v2StdPreserved && zombieMig.t0Voltage === '800V 高压' && zombieMig.noOldHv && zombieMig.t0Seat === '前排标配' && zombieMig.noOldSeat, `非斜杠数据保留或 trim 别名清理失败: ${JSON.stringify(zombieMig)}`);

    // 3. 维护态行内切换 车系共性 ↔ 按版型配置（UI 点击 + 不同值确认弹窗 + 原值备份恢复 + RBAC）
    await page.evaluate(() => {
      closeModal(); switchActor('hq');
      const yu7 = vehRecordByName('YU7'); yu7.draft = null;
      view.vehColdDismissed = true; view.vehMasterUnlocked = true;
      nav('vehAdmin', { modelId: 'YU7', vehEditMode: true, vehTab: 'spec' });
    });
    const btnSetup = await page.evaluate(() => {
      const l2l3Btns = [...document.querySelectorAll('.vtm-scope-btn[data-a="vehToggleRowScope"]')];
      const l1Btns = [...document.querySelectorAll('tr[data-layer="L1"] .vtm-scope-btn')];
      return { l2l3Count: l2l3Btns.length, l1Count: l1Btns.length };
    });
    assert(btnSetup.l2l3Count > 0 && btnSetup.l1Count === 0, `维护态 scope 切换控件渲染异常: ${JSON.stringify(btnSetup)}`);

    // series -> trim：先给车系共性值，点击行内徽标切换后自动带入各版本起步
    await page.evaluate(() => {
      const row23Inp = document.querySelector('tr[data-param-key="row23_space"] input[data-veh-cell]');
      row23Inp.value = '二排一拳起步'; row23Inp.dispatchEvent(new Event('change', { bubbles: true }));
      document.querySelector('[data-a="vehToggleRowScope"][data-v="YU7|row23_space"]')?.click();
    });
    const s2tRes = await page.evaluate(() => {
      const { target } = vehWorkObj('YU7');
      const row = document.querySelector('tr[data-param-key="row23_space"]');
      const inps = [...row.querySelectorAll('input[data-veh-cell]')].map(i => i.value);
      return { scope: rowScopeOf(target, 'row23_space'), inps, tdCount: row.querySelectorAll('td').length };
    });
    assert(s2tRes.scope === 'trim' && s2tRes.tdCount >= 3 && s2tRes.inps.length >= 3 && s2tRes.inps.every(v => v === '二排一拳起步'), `车系共性→按版型未带入起步值并展开: ${JSON.stringify(s2tRes)}`);

    // 制造不同值 → 切换为车系共性必须弹页内选择框（非原生 confirm）→ 选择某版本合并 → 切回恢复原值
    await page.evaluate(() => {
      const rows = (vehWorkObj('YU7').target?.trims || []).map(t => t.trim);
      const first = rows[0], second = rows[1] || rows[0];
      updateVehSpecCell('YU7', first, 'row23_space', '五座专属值甲');
      updateVehSpecCell('YU7', second, 'row23_space', '行政四座值乙');
      // 第三个（若有）设为与乙相同值以减少变量，但仍与甲不同 → distinct >= 2
      document.querySelector('[data-a="vehToggleRowScope"][data-v="YU7|row23_space"]')?.click();
    });
    const modalCheck = await page.evaluate(() => {
      const m = document.querySelector('.modal');
      const form = document.querySelector('form[data-f="confirmRowScopeToSeries"]');
      const radios = [...document.querySelectorAll('form[data-f="confirmRowScopeToSeries"] input[name="sourceTrim"]')].map(r => ({ v: r.value, c: r.checked }));
      return { open: !!m, hasForm: !!form, txt: m?.innerText || '', radios, hasNativeHint: m ? !/confirm\(/.test(m.innerHTML) : false };
    });
    assert(modalCheck.open && modalCheck.hasForm && modalCheck.txt.includes('五座专属值甲') && modalCheck.txt.includes('行政四座值乙') && modalCheck.radios.length >= 2, `不同值合并未弹页内选择弹窗或展示不全: ${JSON.stringify(modalCheck)}`);

    const targetRadioVal = modalCheck.radios[modalCheck.radios.length - 1].v;
    await page.check(`form[data-f="confirmRowScopeToSeries"] input[name="sourceTrim"][value="${targetRadioVal}"]`);
    await page.click('form[data-f="confirmRowScopeToSeries"] button[type="submit"]');
    const afterMerge = await page.evaluate((targetRadioVal) => {
      const { target } = vehWorkObj('YU7');
      const row = document.querySelector('tr[data-param-key="row23_space"]');
      const mergedInp = row?.querySelector('.vtm-series-shared-box input[data-veh-cell]');
      return { scope: rowScopeOf(target, 'row23_space'), modalClosed: !document.querySelector('.modal'), mergedVal: mergedInp?.value || '', expectedFromTrim: target.trims.find(t => t.trim === targetRadioVal)?.row23_space, tdCount: row?.querySelectorAll('td').length || 0 };
    }, targetRadioVal);
    assert(afterMerge.scope === 'series' && afterMerge.modalClosed && afterMerge.tdCount === 1 && afterMerge.mergedVal, `选择后未合并为单个通栏值: ${JSON.stringify(afterMerge)}`);

    await page.evaluate(() => { document.querySelector('[data-a="vehToggleRowScope"][data-v="YU7|row23_space"]')?.click(); });
    const afterBack = await page.evaluate(() => {
      const { target } = vehWorkObj('YU7');
      const vals = (target.trims || []).map(t => t.row23_space || '');
      const inps = [...document.querySelectorAll('tr[data-param-key="row23_space"] input[data-veh-cell]')].map(i => i.value);
      return { scope: rowScopeOf(target, 'row23_space'), hasJia: vals.includes('五座专属值甲'), hasYi: vals.includes('行政四座值乙'), inps };
    });
    assert(afterBack.scope === 'trim' && afterBack.hasJia && afterBack.hasYi, `切回按版型配置后原各版本差异值未恢复（丢数据！）: ${JSON.stringify(afterBack)}`);

    // RBAC：非 isOwner() 拦截切换
    const scopeRbac = await page.evaluate(() => {
      switchActor('sales');
      const r1 = toggleVehicleRowScope('YU7|row23_space');
      const r2 = confirmRowScopeToSeries({ carName: 'YU7', rowKey: 'row23_space', sourceTrim: 'Pro' });
      const g = guardAction('vehToggleRowScope', '', null, 'YU7|row23_space');
      switchActor('hq');
      return { r1, r2, g };
    });
    assert(scopeRbac.r1 === false && scopeRbac.r2 === false && !scopeRbac.g, `非 isOwner() 未拦截归属层级切换: ${JSON.stringify(scopeRbac)}`);

    // 4. 维护条吸顶（1440 滚动 500px）+ 零遮挡零透字 + 390px 紧凑不挡半屏零溢出
    await page.evaluate(() => {
      closeModal(); switchActor('hq');
      const gt = vehRecordByName('YU7 GT'); gt.draft = null;
      view.vehColdDismissed = true; view.vehMasterUnlocked = true;
      nav('vehAdmin', { modelId: 'YU7 GT', vehEditMode: true, vehTab: 'spec' });
      updateVehSpecCell('YU7 GT', 'Pro 性能版', 'zero_to_100', '3.05 s');
      window.scrollTo(0, 0);
    });
    const sTop0 = await page.evaluate(() => document.querySelector('.veh-maint-banner').getBoundingClientRect().top);
    await page.evaluate(() => window.scrollTo(0, 500));
    await page.waitForTimeout(80);
    const sticky1440 = await page.evaluate(() => {
      const b = document.querySelector('.veh-maint-banner');
      const r = b.getBoundingClientRect(), h = document.querySelector('header').getBoundingClientRect();
      const cs = getComputedStyle(b);
      const hitEl = document.elementFromPoint(Math.round(r.left + r.width / 2), Math.round(r.top + 12));
      return {
        pos: cs.position, top: r.top, headerBottom: h.bottom, h: r.height, bg: cs.backgroundColor, z: +cs.zIndex || 0,
        hitInsideBanner: !!hitEl && !!hitEl.closest('.veh-maint-banner'),
        txt: b.innerText, docW: document.documentElement.scrollWidth, winW: window.innerWidth
      };
    });
    assert(sTop0 > 100 && sticky1440.pos === 'sticky' && Math.abs(sticky1440.top - sticky1440.headerBottom) <= 1 && sticky1440.bg === 'rgb(255, 247, 237)' && sticky1440.hitInsideBanner, `1440 维护条吸顶失效/重叠/透字: ${JSON.stringify({ sTop0, sticky1440 })}`);
    assert(sticky1440.txt.includes('查看 Diff') && sticky1440.txt.includes('处未发布改动') && sticky1440.txt.includes('提交审核') && sticky1440.docW === sticky1440.winW, `1440 吸顶维护条缺少核心操作: ${JSON.stringify(sticky1440)}`);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => { window.scrollTo(0, 0); window.scrollTo(0, 500); });
    await page.waitForTimeout(60);
    const sticky390 = await page.evaluate(() => {
      const b = document.querySelector('.veh-maint-banner');
      const r = b.getBoundingClientRect(), h = document.querySelector('header').getBoundingClientRect();
      return { pos: getComputedStyle(b).position, top: r.top, h: r.height, headerBottom: h.bottom, docW: document.documentElement.scrollWidth, winW: window.innerWidth };
    });
    assert(sticky390.docW === sticky390.winW && sticky390.top >= sticky390.headerBottom - 1 && sticky390.h <= 130, `390 维护条过高/挡半屏/溢出: ${JSON.stringify(sticky390)}`);
    await page.setViewportSize({ width: 1440, height: 900 });

    // 5. 「查看 Diff」准确性与计数实时同步（改 1 个 L2 按版型字段 + 1 个车系共性字段）
    await page.evaluate(() => {
      closeModal(); switchActor('hq');
      const su7 = vehRecordByName('新一代 SU7'); su7.draft = null;
      view.vehColdDismissed = true; view.vehMasterUnlocked = true;
      nav('vehAdmin', { modelId: '新一代 SU7', vehEditMode: true, vehTab: 'spec' });
    });
    const diffStep1 = await page.evaluate(() => {
      const inp = document.querySelector('input[data-veh-cell="新一代 SU7|Pro|fast_charge_10_80"]');
      const oldV = inp.value;
      inp.value = '18 分钟测试'; inp.dispatchEvent(new Event('change', { bubbles: true }));
      const txt = document.querySelector('.veh-maint-banner')?.innerText || '';
      const live = vehRecordByName('新一代 SU7');
      const d = computeVehDiffs(live, live.draft);
      return { oldV, txt, diffLen: d.diffs.length };
    });
    assert(diffStep1.diffLen >= 1 && diffStep1.txt.includes(`已有 ${diffStep1.diffLen} 处未发布改动`), `L2 修改后改动计数未实时同步: ${JSON.stringify(diffStep1)}`);
    await page.evaluate(() => {
      saveL1Override({ carName: '新一代 SU7', fieldKey: 'batch', value: '2026 年 4 月 Diff批次', caliber: '测试口径', ttlDays: '30' });
    });
    await page.click('[data-a="vehOpenDiff"]');
    const diffModalTxt = await page.evaluate(() => document.querySelector('.modal')?.innerText || '');
    assert(diffModalTxt.includes('10%-80% 快充时长') && diffModalTxt.includes('18 分钟测试') && diffModalTxt.includes(diffStep1.oldV)
      && diffModalTxt.includes('资料批次') && diffModalTxt.includes('2026 年 4 月 Diff批次'), `查看 Diff 未准确展示 L2 与车系共性改前→改后: ${diffModalTxt.slice(0, 600)}`);
    const diffCntSync = await page.evaluate(() => {
      closeModal();
      const txt = document.querySelector('.veh-maint-banner')?.innerText || '';
      const live = vehRecordByName('新一代 SU7');
      const n = computeVehDiffs(live, live.draft).diffs.length;
      return { txt, n, ok: n >= 2 && txt.includes(`已有 ${n} 处未发布改动`) };
    });
    assert(diffCntSync.ok, `修改车系共性后 Diff 计数未同步: ${JSON.stringify(diffCntSync)}`);

    // 6. 档案完备度：矩阵 L1/L2 与关联文档/全车系 KP 计入；横幅数字与真实计算一致
    const rdCheck = await page.evaluate(() => {
      const out = {};
      for (const n of ['YU7 GT', 'SU7 L 行政加长版', '大型增程 MPV']) {
        const v = vehRecordByName(n);
        const rd = vehicleReadiness(v);
        out[n] = { done: rd.done, total: rd.total, items: Object.fromEntries(rd.items.map(i => [i.k, i.ok])) };
      }
      nav('vehAdmin', { modelId: 'YU7 GT', vehEditMode: true, vehTab: 'spec' });
      const live = vehRecordByName('YU7 GT'); if (live) live.draft = null;
      nav('vehAdmin', { modelId: 'YU7 GT', vehEditMode: true, vehTab: 'spec' });
      const rdNow = vehicleReadiness(vehWorkObj('YU7 GT').target);
      const bannerTxt = document.querySelector('.veh-maint-banner')?.innerText || '';
      out.bannerOk = bannerTxt.includes(`档案完备度 ${rdNow.done}/${rdNow.total}`);
      return out;
    });
    for (const n of ['YU7 GT', 'SU7 L 行政加长版', '大型增程 MPV']) {
      const r = rdCheck[n];
      assert(r.total === 7 && r.done >= 4 && r.items.trims && r.items.power && r.items.smart && r.items.kb && r.done > 1, `${n} 档案完备度仍偏低或矩阵/关联未计入: ${JSON.stringify(r)}`);
    }
    assert(rdCheck.bannerOk, `维护条上档案完备度显示与真实计算不一致: ${JSON.stringify(rdCheck.bannerOk)}`);

    // 7. 全车型地毯式自查（全部 db.vehicles，阅读态 + 维护态 + 行内 Diff 一致性），结果落盘 all_vehicles_audit.json
    const carpet = await page.evaluate(() => {
      const enKeys = ['seatVent','seat_vent_massage','hv_platform','fast_charge_10_80','cold_range_retention','aero_brake','aero_wing','trunk_vol_std','trunk_vol_folded','trunk_vol','comfort_zero_gravity','comfort_fridge','comfort_opts','zero_to_100','top_speed','brake_100_0','optImpact','trimStatus','seat_layout'];
      const trimScopeLabelRe = /(座椅通风|按摩|座椅布局|零重力|加速|最高车速|制动|快充|低温|电压|高压平台|续航|亏电油耗|WLTC.*油耗|驱动形式|智驾|底盘|悬架|电池包|官方指导价|销售状态|尾翼)/;
      const dirtyPatterns = ['800V（Max）', '400V / 准高压平台', '前排标配 / 后排选配', '碳陶瓷制动盘 / 固定式大尾翼', '678 / 1758', '520 / 1890', '5.8 L/100km', '待公布（参考', '已停售（保有维护）'];
      closeModal(); switchActor('hq');
      const carNames = (db.vehicles || []).map(v => v.name);
      const reports = [];
      for (const name of carNames) {
        const vObj = vehRecordByName(name);
        vObj.draft = null;
        const rd = vehicleReadiness(vObj);
        const modes = [
          { label: 'vehAdmin_read', p: 'vehAdmin', edit: false },
          { label: 'vehAdmin_edit', p: 'vehAdmin', edit: true }
        ];
        if (typeof vehIsVisibleToFrontline === 'function' && vehIsVisibleToFrontline(vObj)) modes.push({ label: 'models_read', p: 'models', edit: false });
        const modeResults = [];
        for (const m of modes) {
          closeModal(); view.vehColdDismissed = true; view.vehMasterUnlocked = true; view.vehSpecOpen = {}; view.vehDiffOnly = false;
          nav(m.p, { modelId: name, vehEditMode: m.edit, vehTab: 'spec' });
          const main = document.querySelector('main');
          const rows = [...document.querySelectorAll('.vtm-table tbody tr:not(.vtm-group-row)')];
          const labels = rows.map(r => (r.querySelector('.vtm-row-name')?.textContent || '').trim());
          const dupLabels = [...new Set(labels.filter((l, i) => labels.indexOf(l) !== i))];
          const keys = rows.map(r => r.dataset.paramKey || '');
          const zombieRows = labels.filter(l => l === '后备厢容积' || l === '舒适选装包' || l === '舒适配置包') ;
          const wrongSeriesScope = rows.map(r => ({
            label: (r.querySelector('.vtm-row-name')?.textContent || '').trim(),
            scope: (r.querySelector('.vf-mbadge.is-scope')?.innerText || '').replace(/[⇄\s]/g, '')
          })).filter(x => x.scope === '车系共性' && trimScopeLabelRe.test(x.label)).map(x => x.label);
          const thTexts = [...document.querySelectorAll('.vtm-table tbody tr:not(.vtm-group-row) th')].map(th => th.innerText || '');
          const enKeyLeaks = [...new Set(enKeys.filter(k => labels.some(l => l.includes(k)) || thTexts.some(t => t.includes(k)) || (main?.innerText || '').includes(k)))];
          const dupSymbolBtns = [...main.querySelectorAll('button')].map(b => (b.innerText || '').trim()).filter(t => /(\+\s*\+|←\s*←|↗\s*↗|✎\s*✎|＋\s*＋)/.test(t));
          const dirtyText = dirtyPatterns.filter(p => (main?.innerText || '').includes(p) || JSON.stringify(vObj.tplFieldValues || {}).includes(p));
          const seatVentCount = labels.filter(l => l === '座椅通风按摩').length;
          const seatLayRow = rows.find(r => (r.querySelector('.vtm-row-name')?.textContent || '').trim() === '座椅布局');
          const seatLayoutScope = seatLayRow ? (seatLayRow.querySelector('.vf-mbadge.is-scope')?.innerText || '').replace(/[⇄\s]/g, '') : null;
          const hasTrunkNew = labels.includes('后备厢常规容积') || labels.includes('后备厢放倒容积');
          const trunkZombieWithNew = hasTrunkNew && labels.includes('后备厢容积');
          const docW = document.documentElement.scrollWidth, winW = window.innerWidth;
          // 维护态额外测：修改 1 个 trim 级参数后 Diff 计数与内容一致（随后清空草稿不影响线上）
          let diffLiveCheck = null;
          if (m.edit) {
            const { target } = vehWorkObj(name);
            const l2TrimRow = rows.find(r => r.dataset.layer === 'L2' && (r.querySelector('.vf-mbadge.is-scope')?.innerText || '').includes('按版型配置'));
            if (l2TrimRow && target.trims?.length) {
              const k = l2TrimRow.dataset.paramKey;
              const tn = target.trims[0].trim || target.trims[0].name;
              const beforeTxt = document.querySelector('.veh-maint-banner')?.innerText || '';
              updateVehSpecCell(name, tn, k, '自查临时值123');
              const live = vehRecordByName(name);
              const d = computeVehDiffs(live, live.draft || target);
              const bTxt = document.querySelector('.veh-maint-banner')?.innerText || '';
              const hitRow = d.diffs.some(x => String(x.newVal).includes('自查临时值123'));
              const cntOk = d.diffs.length > 0 && bTxt.includes(`已有 ${d.diffs.length} 处未发布改动`);
              diffLiveCheck = { rowKey: k, hasNewValInDiff: hitRow, cntOk, beforeCount0: beforeTxt.includes('暂未产生改动') };
              live.draft = null; render(true);
            }
          }
          modeResults.push({
            mode: m.label, rowCount: rows.length, dupLabels, keysCount: new Set(keys).size,
            zombieRows, trunkZombieWithNew, wrongSeriesScope, enKeyLeaks, dupSymbolBtns, dirtyText,
            seatVentCount, seatLayoutScope, overflowPx: Math.max(0, docW - winW), diffLiveCheck
          });
        }
        reports.push({
          vehicle: name, rd: { done: rd.done, total: rd.total }, modes: modeResults,
          defectCount: modeResults.reduce((acc, r) => acc + r.dupLabels.length + r.zombieRows.length + (r.trunkZombieWithNew ? 1 : 0)
            + r.wrongSeriesScope.length + r.enKeyLeaks.length + r.dupSymbolBtns.length + r.dirtyText.length
            + (r.rowCount > 0 && r.seatVentCount !== 1 ? 1 : 0) + (r.seatLayoutScope !== null && r.seatLayoutScope !== '按版型配置' ? 1 : 0)
            + (r.overflowPx > 0 ? 1 : 0)
            + (r.diffLiveCheck ? ((r.diffLiveCheck.hasNewValInDiff && r.diffLiveCheck.cntOk) ? 0 : 1) : 0), 0)
        });
      }
      closeModal(); switchActor('hq'); nav('home');
      return {
        generatedAt: new Date().toISOString(),
        totalVehicles: reports.length,
        checkedVehicles: ['新一代 SU7','YU7','SU7 Ultra','第一代 SU7','大型增程 SUV（示范）','YU7 GT','SU7 L 行政加长版','大型增程 MPV'].filter(n => carNames.includes(n)),
        totalDefects: reports.reduce((s, r) => s + r.defectCount, 0),
        vehicles: reports
      };
    });
    fs.mkdirSync('/tmp/fix_item42_r3', { recursive: true });
    fs.writeFileSync('/tmp/fix_item42_r3/all_vehicles_audit.json', JSON.stringify(carpet, null, 2));
    assert(carpet.totalVehicles >= 8 && carpet.checkedVehicles.length === 8, `地毯式自查覆盖车型数不足: ${JSON.stringify(carpet.checkedVehicles)}`);
    assert(carpet.vehicles.filter(v => carpet.checkedVehicles.includes(v.vehicle)).every(v => v.modes.every(m => m.rowCount >= 8 && m.seatVentCount === 1)), `8 款目标车型存在空矩阵或缺座椅行`);
    assert(carpet.totalDefects === 0, `全车型地毯式自查发现缺陷（共 ${carpet.totalDefects}）: ${JSON.stringify(carpet.vehicles.filter(v => v.defectCount > 0).slice(0, 3))}`);

    // 8. 受保护契约哨兵 + 全程零报错
    const contractR3 = await page.evaluate(() => ({
      trainItems: (TOP_MODULES.find(m => m.id === 'train')?.items || []).length,
      schemaV: db.schemaVersion, stores: DEFAULT_STORES.length,
      kps: db.kps.length, hasKpP03: db.kps.some(k => k.id === 'KP-P03'), people: people.length
    }));
    assert(contractR3.trainItems === 6 && contractR3.schemaV === 8 && contractR3.stores === 7 && contractR3.kps === 32 && !contractR3.hasKpP03 && contractR3.people === 12, `R3 受保护契约异常: ${JSON.stringify(contractR3)}`);
    // ITEM42-R4: Kimi 盲审 6 处确定 Bug 回归（只追加不删改旧断言）
    // R4-Bug 1：普通 cf_* 错标 series 在无 scopeManual 时纠正为 trim，scopeManual:true 保留 series
    const r4b1 = await page.evaluate(() => {
      const tdb = { vehicleFieldTemplates: [{ id: 'grp-cf-test', name: 'CF测试组', match: { keywords: ['__none__'] }, fields: [
        { key: 'cf_zhongdeng', label: '后排遮阳帘', scope: 'series' },
        { key: 'cf_manual_series', label: '手动指定共性参数', scope: 'series', scopeManual: true }
      ] }] };
      const fsArr = ensureVehicleFieldTemplates(tdb)[0].fields;
      return { wrong: fsArr.find(f => f.key === 'cf_zhongdeng')?.scope, manual: fsArr.find(f => f.key === 'cf_manual_series')?.scope };
    });
    assert(r4b1.wrong === 'trim' && r4b1.manual === 'series', `Bug1 cf_* 错标 series 迁移未纠正: ${JSON.stringify(r4b1)}`);

    // R4-Bug 2：含空串 '' 的版型行合并→切回完整恢复空串；l3cf trimVals 显式空串不回退 cf.value
    await page.evaluate(() => {
      closeModal(); if (db.actor !== 'hq') switchActor('hq');
      const su7 = vehRecordByName('新一代 SU7'); su7.draft = null;
      view.vehColdDismissed = true; view.vehMasterUnlocked = true;
      nav('vehAdmin', { modelId: '新一代 SU7', vehEditMode: true, vehTab: 'spec' });
      const { target } = vehWorkObj('新一代 SU7');
      const tns = (target.trims || []).map(t => t.trim || t.name);
      target.customSpecRows = target.customSpecRows || [];
      target.customSpecRows.push({ id: 'csr_bug2_r3', label: 'R3含空串专属行', vals: { [tns[0]]: '甲版值', [tns[1]]: '', [tns[2]]: '丙版值' }, states: {} });
      target.customFields.push({ id: 'cf_bug2_l3', key: 'cf_bug2_l3', label: 'R3L3空串行', value: 'L3默认共用值', trimVals: { [tns[1]]: '' }, unit: '', caliber: '' });
      render(true);
    });
    await page.evaluate(() => { document.querySelector('[data-a="vehToggleRowScope"][data-v="新一代 SU7|custom:csr_bug2_r3"]')?.click(); });
    await page.evaluate(() => {
      const firstTrim = (vehWorkObj('新一代 SU7').target?.trims || [])[0]?.trim;
      const r = document.querySelector(`form[data-f="confirmRowScopeToSeries"] input[name="sourceTrim"][value="${firstTrim}"]`);
      if (r) r.checked = true;
    });
    await page.click('form[data-f="confirmRowScopeToSeries"] button[type="submit"]');
    await page.evaluate(() => { document.querySelector('[data-a="vehToggleRowScope"][data-v="新一代 SU7|custom:csr_bug2_r3"]')?.click(); });
    const r4b2 = await page.evaluate(() => {
      const { target } = vehWorkObj('新一代 SU7');
      const tns = target.trims.map(t => t.trim);
      const cr = target.customSpecRows.find(r => r.id === 'csr_bug2_r3');
      const vals = tns.map(tn => cr.vals[tn]);
      const inps = [...document.querySelectorAll('tr[data-param-key="custom:csr_bug2_r3"] input[data-veh-cell]')].map(i => i.value);
      const l3def = findUnifiedRowDef(target, 'l3cf:cf_bug2_l3');
      const l3ProRaw = readUnifiedRowCell(target, l3def, target.trims.find(t => t.trim === tns[1])).raw;
      return { t0: vals[0], t1: vals[1], t2: vals[2], inps, l3ProRaw };
    });
    assert(r4b2.t0 === '甲版值' && r4b2.t1 === '' && r4b2.t2 === '丙版值' && r4b2.inps.length === 3 && r4b2.inps[1] === '' && r4b2.l3ProRaw === '', `Bug2 空串备份被共用值覆盖或 l3cf 空串回退: ${JSON.stringify(r4b2)}`);

    // R4-Bug 3：非 isOwner() 直调 applyExcelPaste / saveVehicleBase 及补充守卫写函数全部拦截且零写库
    const r4b3 = await page.evaluate(() => {
      closeModal();
      const su7Before = JSON.stringify(vehRecordByName('新一代 SU7')?.trims || []);
      const namesBefore = db.vehicles.map(v => v.name).join('|');
      const results = {};
      ['sales', 'manager'].forEach(role => {
        switchActor(role);
        results[role + '_excel'] = applyExcelPaste({ carName: '新一代 SU7', raw: 'HACK版型\t99万' });
        results[role + '_base'] = saveVehicleBase({ origName: '新一代 SU7', name: 'HACK车名_' + role });
      });
      switchActor('sales');
      results.submitPub = submitVehPublish({ carName: '新一代 SU7', note: 'x' });
      results.inherit = applyVehInherit({ carName: '新一代 SU7', srcName: 'YU7' });
      results.rollback = rollbackVehVersion('新一代 SU7', '1.0');
      results.sched = applyVehScheduledNow('新一代 SU7');
      results.anchor = saveVehAnchor({ carName: '新一代 SU7', anchorTrim: 'Pro' });
      switchActor('hq');
      const su7After = JSON.stringify(vehRecordByName('新一代 SU7')?.trims || []);
      const namesAfter = db.vehicles.map(v => v.name).join('|');
      return { results, unchanged: su7Before === su7After && namesBefore === namesAfter, noHack: !vehRecordByName('HACK车名_sales') && !vehRecordByName('HACK车名_manager') };
    });
    assert(Object.values(r4b3.results).every(v => v === false) && r4b3.unchanged && r4b3.noHack, `Bug3 isOwner 漏网或发生写库: ${JSON.stringify(r4b3)}`);

    // R4-Bug 4：saveVehAnchor 走草稿 + anchorTrim 纳入 Diff 与计数 + 放弃草稿完整回滚；saveL2FieldVal / saveL3CustomField 草稿隔离
    await page.evaluate(() => {
      closeModal(); switchActor('hq');
      const yu7 = vehRecordByName('YU7'); yu7.draft = null;
      view.vehColdDismissed = true; view.vehMasterUnlocked = true;
      nav('vehAdmin', { modelId: 'YU7', vehEditMode: true, vehTab: 'spec' });
    });
    await page.click('[data-a="vehAnchorModal"]');
    const yu7AnchorSetup = await page.evaluate(() => {
      const live = vehRecordByName('YU7');
      const alt = (live.trims || []).map(t => t.trim).find(n => n && n !== live.anchorTrim);
      return { orig: live.anchorTrim, alt, hasForm: !!document.querySelector('form[data-f="saveVehAnchor"]') };
    });
    assert(yu7AnchorSetup.hasForm && !!yu7AnchorSetup.alt, `Bug4 主力对标版型内联表单未出现: ${JSON.stringify(yu7AnchorSetup)}`);
    await page.fill('form[data-f="saveVehAnchor"] input[name="anchorTrim"]', yu7AnchorSetup.alt);
    await page.click('form[data-f="saveVehAnchor"] button[type="submit"]');
    const r4b4 = await page.evaluate(({ alt, orig }) => {
      const live = vehRecordByName('YU7');
      const liveKept = live.anchorTrim === orig;
      const draftHasNew = live.draft?.anchorTrim === alt;
      const d = computeVehDiffs(live, live.draft);
      const bannerTxt = document.querySelector('.veh-maint-banner')?.innerText || '';
      openVehDiffModal('YU7');
      const modalTxt = document.querySelector('.modal')?.innerText || '';
      closeModal();
      saveL2FieldVal({ carName: 'YU7', fieldKey: 'fast_charge_10_80', value: '草稿L2独占值XYZ', applyAll: '1' });
      const l2DraftOk = live.draft.trims.every(t => t.fast_charge_10_80 === '草稿L2独占值XYZ') && !live.trims.every(t => t.fast_charge_10_80 === '草稿L2独占值XYZ');
      saveL3CustomField({ carName: 'YU7', label: 'R3草稿隔离L3字段', value: '草稿专属值777', scope: 'car' });
      const l3DraftOk = live.draft.customFields.some(c => c.label === 'R3草稿隔离L3字段' && c.value === '草稿专属值777') && !live.customFields.some(c => c.label === 'R3草稿隔离L3字段');
      return {
        liveKept, draftHasNew, cntOk: d.diffs.length > 0 && bannerTxt.includes(`已有 ${d.diffs.length} 处未发布改动`),
        modalHasAnchor: modalTxt.includes('主力对标版型') && modalTxt.includes(alt) && modalTxt.includes(orig), l2DraftOk, l3DraftOk
      };
    }, yu7AnchorSetup);
    assert(r4b4.liveKept && r4b4.draftHasNew && r4b4.cntOk && r4b4.modalHasAnchor, `Bug4 锚点未走草稿或 Diff 漏报: ${JSON.stringify(r4b4)}`);
    assert(r4b4.l2DraftOk && r4b4.l3DraftOk, `Bug4 saveL2FieldVal/saveL3CustomField 未写草稿隔离: ${JSON.stringify(r4b4)}`);
    const r4b4Discard = await page.evaluate(() => {
      vehDiscardDraft('YU7');
      const live = vehRecordByName('YU7');
      return { draftCleared: !live.draft, anchorRestored: live.anchorTrim === (live.versions?.[0]?.snapshot?.anchorTrim || live.anchorTrim), noL3OnLive: !live.customFields.some(c => c.label === 'R3草稿隔离L3字段'), origAnchor: JSON.parse(JSON.stringify(live.anchorTrim)) };
    });
    assert(r4b4Discard.draftCleared && r4b4Discard.origAnchor === yu7AnchorSetup.orig && r4b4Discard.noL3OnLive, `Bug4 放弃草稿未完整回滚锚点或 L3 隔离: ${JSON.stringify({ r4b4Discard, orig: yu7AnchorSetup.orig })}`);

    // R4-Bug 5：维护态一键沉淀——当前车写草稿、线上 live 不动、联动车 draft/live 不分裂、逐字段 Diff、放弃草稿无脏改动
    await page.evaluate(() => {
      closeModal(); switchActor('hq');
      const yu7 = vehRecordByName('YU7'), gt = vehRecordByName('YU7 GT');
      yu7.customFields.push({ id: 'cf_r4_pr_a', key: 'cf_r4_pr_a', label: 'R4天幕遮阳帘联名测', value: '电动标配遮阳帘' });
      gt.customFields.push({ id: 'cf_r4_pr_b', key: 'cf_r4_pr_b', label: 'R4天幕遮阳帘联名测', value: '手动选装遮阳帘' });
      yu7.draft = null; gt.draft = null;
      save();
      view.vehColdDismissed = true; view.vehMasterUnlocked = true;
      nav('vehAdmin', { modelId: 'YU7', vehEditMode: true, vehTab: 'spec' });
    });
    const bannerPresent = await page.evaluate(() => {
      const b = [...document.querySelectorAll('.vf-promote-banner')].find(x => x.innerText.includes('R4天幕遮阳帘联名测'));
      if (b) b.querySelector('[data-a="vehPromoteCustomField"]')?.click();
      return !!b;
    });
    assert(bannerPresent, 'Bug5 未找到 R4 沉淀提示横幅按钮');
    const r4b5 = await page.evaluate(() => {
      const yu7Live = vehRecordByName('YU7'), gtLive = vehRecordByName('YU7 GT');
      const fd = ensureVehicleFieldTemplates(db).flatMap(g => g.fields || []).find(f => f.label === 'R4天幕遮阳帘联名测');
      const d = computeVehDiffs(yu7Live, yu7Live.draft);
      const concreteOkVal = d.diffs.some(x => String(x.field).includes('R4天幕遮阳帘联名测') && String(x.oldVal).includes('电动标配遮阳帘'));
      const genericDiff = d.diffs.some(x => x.field === 'L3 自定义参数更新');
      const liveHas = yu7Live.customFields.some(c => c.label === 'R4天幕遮阳帘联名测');
      const draftMoved = !yu7Live.draft?.customFields.some(c => c.label === 'R4天幕遮阳帘联名测') && yu7Live.draft?.tplFieldValues?.[fd?.key]?.value === '电动标配遮阳帘';
      const liveTfvClean = yu7Live.tplFieldValues?.[fd?.key] === undefined;
      const gtSynced = !gtLive.customFields.some(c => c.label === 'R4天幕遮阳帘联名测') && gtLive.tplFieldValues?.[fd?.key]?.value === '手动选装遮阳帘'
        && (!gtLive.draft || (!gtLive.draft.customFields.some(c => c.label === 'R4天幕遮阳帘联名测') && gtLive.draft.tplFieldValues?.[fd?.key]?.value === '手动选装遮阳帘'));
      const toast = document.getElementById('toast')?.textContent || '';
      // 放弃草稿后当前车线上完全恢复干净
      vehDiscardDraft('YU7');
      const afterDiscardClean = !yu7Live.draft && yu7Live.customFields.some(c => c.label === 'R4天幕遮阳帘联名测' && c.value === '电动标配遮阳帘') && yu7Live.tplFieldValues?.[fd?.key] === undefined;
      return { liveHas, draftMoved, liveTfvClean, gtSynced, toast, concreteOk: concreteOkVal, genericDiff, afterDiscardClean };
    });
    assert(r4b5.liveHas && r4b5.draftMoved && r4b5.liveTfvClean && r4b5.gtSynced, `Bug5 沉淀草稿隔离或联动车不同步异常: ${JSON.stringify(r4b5)}`);
    assert(r4b5.toast.includes('草稿') && r4b5.toast.includes('同步迁移') && r4b5.concreteOk && !r4b5.genericDiff && r4b5.afterDiscardClean, `Bug5 toast 提示或逐字段 Diff 或放弃草稿回滚异常: ${JSON.stringify(r4b5)}`);

    // R4-Bug 6：完备度弹窗内点「前往维护」关闭弹窗并切 Tab，弹窗与吸顶条统一用草稿口径
    await page.evaluate(() => {
      closeModal(); switchActor('hq');
      const gt = vehRecordByName('YU7 GT'); gt.draft = null;
      view.vehColdDismissed = true; view.vehMasterUnlocked = true;
      nav('vehAdmin', { modelId: 'YU7 GT', vehEditMode: true, vehTab: 'spec' });
      const { target } = vehWorkObj('YU7 GT');
      target.tagline = ''; // 仅改草稿定位为空，使草稿完备度与线上不同
      render(true);
    });
    const r4b6Before = await page.evaluate(() => {
      const live = vehRecordByName('YU7 GT');
      const draftRd = vehicleReadiness(ensureVehDraft(live));
      const liveRd = vehicleReadiness(live);
      document.querySelector('.veh-maint-banner [data-a="vehReadinessModal"]')?.click();
      const modalTitle = document.querySelector('.modal .modal-hd, .modal')?.innerText || '';
      const bannerTxt = document.querySelector('.veh-maint-banner')?.innerText || '';
      return {
        draftDone: draftRd.done, liveDone: liveRd.done, total: draftRd.total,
        modalShowsDraft: (document.querySelector('.modal')?.innerText || '').includes(`档案完备度 ${draftRd.done}/${draftRd.total}`),
        bannerMatchesDraft: bannerTxt.includes(`档案完备度 ${draftRd.done}/${draftRd.total}`),
        goBtnExists: !!document.querySelector('.modal [data-a="vehTab"]')
      };
    });
    await page.click('.modal [data-a="vehTab"]');
    const r4b6After = await page.evaluate(() => ({
      modalClosed: !document.querySelector('.modal') && !(document.querySelector('#overlay')?.innerHTML || '').trim(),
      tabChanged: view.vehTab && document.querySelector('.veh-tab-btn.active')?.dataset.v === view.vehTab
    }));
    assert(r4b6Before.goBtnExists && r4b6Before.modalShowsDraft && r4b6Before.bannerMatchesDraft && r4b6After.modalClosed && r4b6After.tabChanged, `Bug6 完备度弹窗未关或口径不一致: ${JSON.stringify({ r4b6Before, r4b6After })}`);

    assert(errors.length === r3ErrBase, `ITEM42-R3 期间出现控制台/页面报错: ${errors.slice(r3ErrBase).join(' | ')}`);
    pass('ITEM42-R3', 'Item 42 R3 scope 默认值与沉淀 trim + 僵尸行清理 + 行内层级切换不丢数据 + 维护条吸顶 + Diff/完备度准确 + 全车型零缺陷地毯式自查', `vehicles=${carpet.totalVehicles}, defects=${carpet.totalDefects}`);
  } catch (e) {
    fail('ITEM42-R3', 'Item 42 R3 深修与全车型地毯式自查回归', e.message);
  } finally {
    try {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.evaluate(() => { dirty = false; }).catch(() => {});
      if (r3KeyBackup && r3LsBackup !== null) {
        await page.evaluate(({ k, v }) => { localStorage.setItem(k, v); }, { k: r3KeyBackup, v: r3LsBackup });
      }
      await page.reload();
      await page.waitForSelector('header');
      await page.evaluate(() => { closeModal(); dirty = false; switchActor('hq'); nav('home'); });
    } catch (restoreErr) {
      console.error('ITEM42-R3 restore error:', restoreErr.message);
    }
  }

  // FIELD-DICT: Item 43 单一参数字段主表 + 适用车辆类型多选与筛选 + 三处同源 + 新增/编辑全同步 + 返回上下文保留 + 去黑话
  let fdBackup = null;
  try {
    const fdErrBase = errors.length;
    await page.setViewportSize({ width: 1440, height: 900 });
    fdBackup = await page.evaluate(() => ({
      vehicles: JSON.parse(JSON.stringify(db.vehicles || [])),
      templates: JSON.parse(JSON.stringify(db.vehicleFieldTemplates || [])),
      l1Fields: JSON.parse(JSON.stringify(db.vehicleL1Fields || [])),
      delKeys: JSON.parse(JSON.stringify(db._deletedVehicleFieldKeys || [])),
      commodity: JSON.parse(JSON.stringify(db.commodityCatalog || []))
    }));
    await page.evaluate(() => {
      window.__fdNativeDialogs = [];
      window.__fdOrigDialogs = { alert: window.alert, confirm: window.confirm, prompt: window.prompt };
      window.alert = (...a) => { window.__fdNativeDialogs.push(['alert', ...a]); return undefined; };
      window.confirm = (...a) => { window.__fdNativeDialogs.push(['confirm', ...a]); return false; };
      window.prompt = (...a) => { window.__fdNativeDialogs.push(['prompt', ...a]); return null; };
      switchActor('hq'); closeModal(); dirty = false;
    });

    // 1. 默认「全部」列出全站中台同步+车型模板字段，按车辆类型/来源/归属/搜索精确筛选，IME 守卫与重置
    await page.evaluate(() => { nav('vehTplMgr'); });
    const defaultDict = await page.evaluate(() => {
      const all = listUnifiedVehicleFields();
      const rows = [...document.querySelectorAll('.field-dict-row')];
      const chipAll = document.querySelector('.field-dict-vt-chip[data-v="all"]');
      return {
        allCount: all.length,
        l1Cnt: all.filter(f => f.layer === 'L1').length,
        l2Cnt: all.filter(f => f.layer === 'L2').length,
        domRows: rows.length,
        domL1: rows.filter(r => r.dataset.layer === 'L1').length,
        domL2: rows.filter(r => r.dataset.layer === 'L2').length,
        chipSelected: chipAll?.classList.contains('selected') || false,
        chipText: chipAll?.textContent.trim() || '',
        dictJargon: /\bL[123]\b/.test(document.querySelector('main')?.innerText || ''),
        legacyConstsGone: typeof SPEC_ROW_DEFS_BEV === 'undefined' && typeof SPEC_ROW_DEFS_EREV === 'undefined' && typeof SPEC_ROW_DEFS_ICE === 'undefined'
      };
    });
    assert(defaultDict.allCount > 20 && defaultDict.l1Cnt > 0 && defaultDict.l2Cnt > 0, `[FIELD-DICT] 主表字段来源覆盖不足: ${JSON.stringify(defaultDict)}`);
    assert(defaultDict.domRows === defaultDict.allCount && defaultDict.domL1 === defaultDict.l1Cnt && defaultDict.domL2 === defaultDict.l2Cnt, `[FIELD-DICT] 默认「全部」未完整列出全部中台同步+车型模板字段: ${JSON.stringify(defaultDict)}`);
    assert(defaultDict.chipSelected && defaultDict.chipText === `全部 (${defaultDict.allCount})`, `[FIELD-DICT] 默认车辆类型芯片未选中「全部」或计数不符: ${defaultDict.chipText}`);
    assert(!defaultDict.dictJargon && defaultDict.legacyConstsGone, `[FIELD-DICT] 主表仍残留 L1/L2/L3 来源黑话或写死 SPEC_ROW_DEFS 常量`);

    const vtChipIds = ['bev', 'erev', 'ice', 'perf', 'suv_mpv', 'universal'];
    for (const cid of vtChipIds) {
      await page.click(`.field-dict-vt-chip[data-v="${cid}"]`);
      const chk = await page.evaluate((cid) => {
        const all = listUnifiedVehicleFields();
        const exp = all.filter(f => cid === 'universal' ? f.vehicleTypes.includes('all') : f.vehicleTypes.includes(cid));
        const expKeys = new Set(exp.map(f => f.key));
        const domKeys = [...document.querySelectorAll('.field-dict-row')].map(r => r.dataset.fieldKey);
        const selChip = document.querySelector(`.field-dict-vt-chip[data-v="${cid}"]`)?.classList.contains('selected');
        return { expN: exp.length, domN: domKeys.length, exact: domKeys.length === expKeys.size && domKeys.every(k => expKeys.has(k)), selChip };
      }, cid);
      assert(chk.expN > 0 && chk.exact && chk.selChip && chk.domN === chk.expN, `[FIELD-DICT] 车辆类型筛选 ${cid} 不精确: ${JSON.stringify(chk)}`);
    }
    await page.click('.field-dict-vt-chip[data-v="all"]');
    for (const [srcV, expLayer] of [['L1', 'L1'], ['L2', 'L2']]) {
      await page.click(`.field-dict-src-chip[data-v="${srcV}"]`);
      const sChk = await page.evaluate((expLayer) => {
        const exp = listUnifiedVehicleFields().filter(f => f.layer === expLayer).map(f => f.key);
        const dom = [...document.querySelectorAll('.field-dict-row')].map(r => r.dataset.fieldKey);
        return { ok: exp.length > 0 && dom.length === exp.length && dom.every(k => exp.includes(k)) };
      }, expLayer);
      assert(sChk.ok, `[FIELD-DICT] 来源筛选 ${srcV} 不精确`);
    }
    await page.click('.field-dict-src-chip[data-v="all"]');
    for (const [scV, scTxt] of [['series', '车系共性'], ['trim', '按版型配置']]) {
      await page.click(`.field-dict-scope-chip[data-v="${scV}"]`);
      const scChk = await page.evaluate(({ scV, scTxt }) => {
        const exp = listUnifiedVehicleFields().filter(f => f.scope === scV).map(f => f.key);
        const rows = [...document.querySelectorAll('.field-dict-row')];
        const dom = rows.map(r => r.dataset.fieldKey);
        const badgesOk = rows.every(r => (r.querySelector('td[data-label="归属"]')?.innerText || '').includes(scTxt));
        return { expN: exp.length, ok: exp.length > 0 && dom.length === exp.length && dom.every(k => exp.includes(k)) && badgesOk };
      }, { scV, scTxt });
      assert(scChk.ok, `[FIELD-DICT] 归属筛选 ${scV} 不精确: ${JSON.stringify(scChk)}`);
    }
    await page.click('.field-dict-scope-chip[data-v="all"]');

    for (const q of ['快充', 'km/h', 'CLTC']) {
      await page.fill('[data-k="fieldDictQ"]', q);
      await page.dispatchEvent('[data-k="fieldDictQ"]', 'input');
      const qChk = await page.evaluate((q) => {
        const exp = listUnifiedVehicleFields().filter(f => `${f.label} ${f.unit || ''} ${f.caliber || ''}`.toLowerCase().includes(q.toLowerCase())).map(f => f.key);
        const dom = [...document.querySelectorAll('.field-dict-row')].map(r => r.dataset.fieldKey);
        return { expN: exp.length, ok: dom.length === exp.length && dom.every(k => exp.includes(k)) };
      }, q);
      assert(qChk.expN > 0 && qChk.ok, `[FIELD-DICT] 关键词「${q}」搜索不精确: ${JSON.stringify(qChk)}`);
    }
    await page.click('[data-a="fieldDictFilterReset"]');
    const imeChk = await page.evaluate(() => {
      const inp = document.querySelector('[data-k="fieldDictQ"]');
      inp.focus();
      inp.value = '';
      inp.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, data: '' }));
      inp.value = 'kuai';
      inp.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true, data: 'kuai' }));
      const duringComp = view.fieldDictQ;
      inp.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
      const stillEmpty = view.fieldDictQ;
      inp.value = '快充';
      inp.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '快充' }));
      return { duringComp, stillEmpty, afterEnd: view.fieldDictQ };
    });
    assert(imeChk.duringComp === '' && imeChk.stillEmpty === '' && imeChk.afterEnd === '快充', `[FIELD-DICT] 中文输入法 isComposing 守卫失效: ${JSON.stringify(imeChk)}`);
    await page.click('[data-a="fieldDictFilterReset"]');

    // 2. 通过真实「新增字段」表单多选 纯电 BEV + 增程 EREV → 主表、参数补录映射弹窗、详情矩阵、compare 三处同源去重
    await page.click('.field-dict-add-btn');
    await page.waitForSelector('#fieldDictAddForm');
    const addInit = await page.evaluate(() => ({
      scopeDef: document.querySelector('#fieldDictAddForm select[name="scope"]')?.value || '',
      allChecked: !!document.querySelector('#fieldDictAddForm input[name="vehicleTypes"][value="all"]')?.checked,
      hasModal: !!document.querySelector('.modal')
    }));
    assert(addInit.scopeDef === 'trim' && addInit.allChecked && !addInit.hasModal, `[FIELD-DICT] 新增表单默认值或嵌套弹窗异常: ${JSON.stringify(addInit)}`);
    await page.fill('#fieldDictAddForm input[name="label"]', '测试快充协议');
    await page.check('#fieldDictAddForm input[name="vehicleTypes"][value="bev"]');
    assert(!(await page.isChecked('#fieldDictAddForm input[name="vehicleTypes"][value="all"]')), '[FIELD-DICT] 勾选具体类型未自动互斥「全部通用」');
    await page.check('#fieldDictAddForm input[name="vehicleTypes"][value="erev"]');
    await page.fill('#fieldDictAddForm input[name="unit"]', 'kW');
    await page.fill('#fieldDictAddForm input[name="caliber"]', '官方标称');
    await page.fill('#fieldDictAddForm input[name="ph"]', '例：峰值 480 kW');
    await page.click('#fieldDictAddForm button[type="submit"]');

    const addedMeta = await page.evaluate(() => {
      const all = listUnifiedVehicleFields().filter(f => f.label === '测试快充协议');
      const rawFd = ensureVehicleFieldTemplates(db).flatMap(g => g.fields || []).find(f => f.label === '测试快充协议');
      return { count: all.length, key: all[0]?.key || '', vt: rawFd?.vehicleTypes || [], rawVt: all[0]?.vehicleTypes || [] };
    });
    assert(addedMeta.count === 1 && addedMeta.key && JSON.stringify(addedMeta.vt) === JSON.stringify(['bev', 'erev']), `[FIELD-DICT] 新增字段未按多选 vehicleTypes 落库: ${JSON.stringify(addedMeta)}`);
    const fdKey = addedMeta.key;

    const threeCheck1 = await page.evaluate(({ fdKey }) => {
      const res = {};
      const rowByLabel = (sel, lbl) => [...document.querySelectorAll(sel)].filter(el => (el.textContent || '').trim() === lbl);
      // 主表（当前默认全部）
      res.dictRows = document.querySelectorAll(`tr.field-dict-row[data-field-key="${fdKey}"]`).length;
      // 参数补录与中台映射弹窗：纯电、增程各 1 行，燃油 0 行
      const cntInModal = (pt) => {
        openVehTplSettingModal(pt);
        const title = document.querySelector('.modal .modal-hd h3')?.textContent || '';
        const n = [...document.querySelectorAll('.fd-tpl-field-row:not(.is-head)')].filter(r => (r.querySelector('.fd-tpl-cell b')?.textContent || '') === '测试快充协议').length;
        const txt = document.querySelector('.modal .modal-body')?.innerText || '';
        closeModal();
        return { n, title, noOldHard: !txt.includes('核心三电与续航') && !txt.includes('双续航与动力（核心决策）') };
      };
      const mb = cntInModal('bev'), me = cntInModal('erev'), mi = cntInModal('ice');
      res.modalBev = mb.n; res.modalErev = me.n; res.modalIce = mi.n;
      res.modalTitleBev = mb.title;
      res.modalClean = mb.noOldHard && me.noOldHard && mi.noOldHard;
      // 单车详情矩阵：SU7 / YU7 / 增程示范车（阅读态与维护态均去重 1 行）
      const erevName = (vehRecordByName('大型增程 SUV（示范）') || db.vehicles.find(v => v.powertrain === 'erev'))?.name;
      res.erevName = erevName;
      res.matrixCounts = [];
      for (const mn of ['新一代 SU7', 'YU7', erevName]) {
        for (const edit of [false, true]) {
          nav('vehAdmin', { modelId: mn, vehTab: 'spec', vehEditMode: edit });
          res.matrixCounts.push({ mn, edit, n: rowByLabel('.vtm-table .vtm-row-name', '测试快充协议').length });
        }
      }
      // compare 对比页同步
      const i1 = variants.findIndex(v => v[0] === '新一代 SU7'), i2 = variants.findIndex(v => v[0] === erevName);
      nav('compare', { cmpCols: [i1 >= 0 ? i1 : 0, i2 >= 0 ? i2 : 1], diff: false, hideEmpty: false, cmpShowMore: true, cmpViewMode: 'internal' });
      res.cmpRows = [...document.querySelectorAll('.cmp-row .cmp-lbl')].filter(el => (el.innerText || '').includes('测试快充协议')).length;
      return res;
    }, { fdKey });
    assert(threeCheck1.dictRows === 1 && threeCheck1.modalBev === 1 && threeCheck1.modalErev === 1 && threeCheck1.modalIce === 0, `[FIELD-DICT] 新增字段三处同步（主表/弹窗）异常: ${JSON.stringify(threeCheck1)}`);
    assert(threeCheck1.modalTitleBev === '参数补录与中台映射（纯电）' && threeCheck1.modalClean, `[FIELD-DICT] openVehTplSettingModal 标题或旧写死清单清理异常: ${threeCheck1.modalTitleBev}`);
    assert(threeCheck1.matrixCounts.length === 6 && threeCheck1.matrixCounts.every(x => x.n === 1) && threeCheck1.cmpRows === 1, `[FIELD-DICT] 新增字段在 SU7/YU7/增程详情矩阵或 compare 未唯一出现: ${JSON.stringify(threeCheck1)}`);

    // 「前往字段主表维护」直达并预置当前动力筛选
    {
      await page.evaluate(() => openVehTplSettingModal('erev'));
      await page.click('.modal [data-a="fieldDictGoFromTplSetting"]');
      const jumpChk = await page.evaluate(() => ({ p: view.p, vt: view.fieldDictVt, sel: document.querySelector('.field-dict-vt-chip[data-v="erev"]')?.classList.contains('selected'), modalOpen: !!document.querySelector('.modal') }));
      assert(jumpChk.p === 'vehTplMgr' && jumpChk.vt === 'erev' && jumpChk.sel && !jumpChk.modalOpen, `[FIELD-DICT] 参数补录弹窗「前往字段主表维护」跳转或预置筛选失败: ${JSON.stringify(jumpChk)}`);
    }
    await page.click('.field-dict-vt-chip[data-v="all"]');

    // 3. 通过页内「编辑字段」表单移除 纯电 BEV、改名、改 scope=series（车系共性）→ 三处实时同步
    await page.click(`tr.field-dict-row[data-field-key="${fdKey}"] [data-a="vehFieldTplEditField"]`);
    await page.waitForSelector('#fieldDictEditForm');
    const editInit = await page.evaluate(() => ({
      lbl: document.querySelector('#fieldDictEditForm input[name="label"]')?.value || '',
      bev: !!document.querySelector('#fieldDictEditForm input[name="vehicleTypes"][value="bev"]')?.checked,
      erev: !!document.querySelector('#fieldDictEditForm input[name="vehicleTypes"][value="erev"]')?.checked,
      noModal: !document.querySelector('.modal')
    }));
    assert(editInit.lbl === '测试快充协议' && editInit.bev && editInit.erev && editInit.noModal, `[FIELD-DICT] 编辑表单回填异常: ${JSON.stringify(editInit)}`);
    await page.uncheck('#fieldDictEditForm input[name="vehicleTypes"][value="bev"]');
    await page.fill('#fieldDictEditForm input[name="label"]', '超充协议EREV专属');
    await page.selectOption('#fieldDictEditForm select[name="scope"]', 'series');
    await page.fill('#fieldDictEditForm input[name="unit"]', 'L');
    await page.click('#fieldDictEditForm button[type="submit"]');

    const threeCheck2 = await page.evaluate(({ fdKey }) => {
      const res = {};
      const m = listUnifiedVehicleFields().find(f => f.key === fdKey);
      res.meta = m ? { label: m.label, vt: m.vehicleTypes, scope: m.scope, unit: m.unit } : null;
      res.oldLabelRows = [...document.querySelectorAll('.field-dict-row .fd-label-text')].filter(el => el.textContent === '测试快充协议').length;
      const dictRow = document.querySelector(`tr.field-dict-row[data-field-key="${fdKey}"]`);
      res.dictRowTxt = dictRow?.innerText || '';
      res.dictVtCell = dictRow?.querySelector('td[data-label="适用车辆类型"]')?.innerText || '';
      res.dictScopeCell = dictRow?.querySelector('td[data-label="归属"]')?.innerText || '';
      openVehTplSettingModal('bev');
      const mbTxt = document.querySelector('.modal .modal-body')?.innerText || '';
      res.modalBevHasOld = mbTxt.includes('测试快充协议') || mbTxt.includes('超充协议EREV专属');
      closeModal();
      openVehTplSettingModal('erev');
      const meRows = [...document.querySelectorAll('.fd-tpl-field-row:not(.is-head)')].filter(r => (r.querySelector('.fd-tpl-cell b')?.textContent || '') === '超充协议EREV专属');
      res.modalErevN = meRows.length;
      res.modalErevScope = meRows[0]?.innerText || '';
      closeModal();
      const erevName = (vehRecordByName('大型增程 SUV（示范）') || db.vehicles.find(v => v.powertrain === 'erev'))?.name;
      nav('vehAdmin', { modelId: '新一代 SU7', vehTab: 'spec', vehEditMode: true });
      res.su7HasAny = document.querySelector('.vf-layers-card')?.textContent.includes('快充协议') || false;
      nav('vehAdmin', { modelId: erevName, vehTab: 'spec', vehEditMode: false });
      const eRow = document.querySelector(`.vtm-table tbody tr[data-param-key="${fdKey}"]`);
      res.erevRowN = [...document.querySelectorAll('.vtm-table .vtm-row-name')].filter(el => el.textContent === '超充协议EREV专属').length;
      res.erevRowScope = eRow?.querySelector('.vf-mbadge.is-scope')?.innerText?.replace(/\s/g, '') || '';
      const i1 = variants.findIndex(v => v[0] === '新一代 SU7'), i2 = variants.findIndex(v => v[0] === erevName);
      nav('compare', { cmpCols: [i1 >= 0 ? i1 : 0, i2 >= 0 ? i2 : 1], diff: false, hideEmpty: false, cmpShowMore: true, cmpViewMode: 'internal' });
      res.cmpNewN = [...document.querySelectorAll('.cmp-row .cmp-lbl')].filter(el => (el.innerText || '').includes('超充协议EREV专属')).length;
      res.cmpOldN = [...document.querySelectorAll('.cmp-row .cmp-lbl')].filter(el => (el.innerText || '').includes('测试快充协议')).length;
      return res;
    }, { fdKey });
    assert(threeCheck2.meta && threeCheck2.meta.label === '超充协议EREV专属' && JSON.stringify(threeCheck2.meta.vt) === JSON.stringify(['erev']) && threeCheck2.meta.scope === 'series' && threeCheck2.meta.unit === 'L', `[FIELD-DICT] 编辑字段落库不符: ${JSON.stringify(threeCheck2.meta)}`);
    assert(threeCheck2.oldLabelRows === 0 && threeCheck2.dictVtCell.includes('增程 EREV') && !threeCheck2.dictVtCell.includes('纯电 BEV') && threeCheck2.dictScopeCell.includes('车系共性'), `[FIELD-DICT] 编辑后主表行未实时更新: ${threeCheck2.dictRowTxt}`);
    assert(!threeCheck2.modalBevHasOld && threeCheck2.modalErevN === 1 && threeCheck2.modalErevScope.includes('车系共性'), `[FIELD-DICT] 编辑后映射弹窗未同步: ${JSON.stringify(threeCheck2)}`);
    assert(!threeCheck2.su7HasAny && threeCheck2.erevRowN === 1 && threeCheck2.erevRowScope.includes('车系共性') && threeCheck2.cmpNewN === 1 && threeCheck2.cmpOldN === 0, `[FIELD-DICT] 编辑后详情矩阵或 compare 未同步: ${JSON.stringify(threeCheck2)}`);

    // 4. 新增/编辑主表字段对「新增版型」「新建车型向导」「编辑车型主档」入口实时生效与匹配统计
    const trimSyncFd = await page.evaluate(() => {
      saveUnifiedVehicleField({ label: '新增版型主表同步字段', vehicleTypes: ['bev'], scope: 'trim', unit: '°', caliber: '官方标称', visibility: 'public', ph: '例：5°' });
      const m = listUnifiedVehicleFields().find(f => f.label === '新增版型主表同步字段');
      view.vehEditMode = false;
      openAddTrimModal('新一代 SU7');
      return { key: m?.key || '', hasInput: !!document.querySelector(`form[data-f="addVehTrim"] input[name="col_${m?.key}"]`) };
    });
    assert(trimSyncFd.key && trimSyncFd.hasInput, `[FIELD-DICT] openAddTrimModal 未动态纳入字段主表 trim 字段: ${JSON.stringify(trimSyncFd)}`);
    await page.fill('form[data-f="addVehTrim"] input[name="trim"]', '字段主表测试版型FD');
    await page.fill(`form[data-f="addVehTrim"] input[name="col_${trimSyncFd.key}"]`, '12°');
    await page.click('form[data-f="addVehTrim"] button[type="submit"]');
    const addTrimFdCheck = await page.evaluate((fdKey) => {
      const v = vehRecordByName('新一代 SU7');
      const t = (v?.trims || []).find(x => x.trim === '字段主表测试版型FD');
      nav('vehAdmin', { modelId: '新一代 SU7', vehTab: 'spec', vehEditMode: false });
      const row = document.querySelector(`.vtm-table tbody tr[data-param-key="${fdKey}"]`);
      const cellTxt = row ? row.innerText : '';
      return { savedVal: t ? readTrimFieldValue(t, fdKey) : '', inMatrix: cellTxt.includes('12°') };
    }, trimSyncFd.key);
    assert(addTrimFdCheck.savedVal === '12°' && addTrimFdCheck.inMatrix, `[FIELD-DICT] openAddTrimModal 新增字段值未写入并显示到矩阵: ${JSON.stringify(addTrimFdCheck)}`);
    await page.evaluate(({ fdKey }) => { deleteUnifiedVehicleField(fdKey); }, trimSyncFd.key);

    // 新建车型向导：切换动力/SPU 实时显示匹配字段统计
    const spuPair = await page.evaluate(() => {
      const cat = ensureCommodityCatalog();
      const extra = [
        { spuCode: 'SPU-FD-VERIFY-BEV', name: '字段匹配验收纯电轿车FD', powertrain: 'bev', bodyType: '纯电轿车', gen: '2027 款（测试）', catalogStatus: '预售', priceRange: '20万-25万', syncedAt: '2026-12-28 09:00', trims: [{ trim: '标准版', price: '20万', cltc: '600 km' }] },
        { spuCode: 'SPU-FD-VERIFY-EREV', name: '字段匹配验收增程SUV FD', powertrain: 'erev', bodyType: '增程 SUV', gen: '2027 款（测试）', catalogStatus: '预售', priceRange: '28万-35万', syncedAt: '2026-12-28 09:00', trims: [{ trim: '标准版', price: '28万', cltc: '240 km' }] }
      ];
      extra.forEach(s => { if (!cat.some(x => x.spuCode === s.spuCode)) cat.push(s); });
      view._wizSpu = 'SPU-FD-VERIFY-BEV';
      openVehicleWizardModal();
      return extra.map(s => ({ spuCode: s.spuCode, ...fieldMatchSummaryFor(s) }));
    });
    const wizTxt1 = await page.textContent('.modal #commodityPreviewBox [data-field-match-summary] .veh-fms-title');
    const wizMeta1 = await page.evaluate(() => { const el = document.querySelector('.modal #commodityPreviewBox [data-field-match-summary]'); return { t: +el.dataset.matchTotal, l1: +el.dataset.matchL1, l2: +el.dataset.matchL2 }; });
    assert(wizTxt1.includes(spuPair[0].text) && wizMeta1.t === spuPair[0].total && wizMeta1.l1 === spuPair[0].l1 && wizMeta1.l2 === spuPair[0].l2 && !/\bL[123]\b/.test(wizTxt1), `[FIELD-DICT] 新建向导初始匹配统计不准确: ${wizTxt1}`);
    await page.selectOption('#commoditySpuSelect', 'SPU-FD-VERIFY-EREV');
    const wizTxt2 = await page.textContent('.modal #commodityPreviewBox [data-field-match-summary] .veh-fms-title');
    const wizMeta2 = await page.evaluate(() => { const el = document.querySelector('.modal #commodityPreviewBox [data-field-match-summary]'); return { t: +el.dataset.matchTotal, l1: +el.dataset.matchL1, l2: +el.dataset.matchL2 }; });
    assert(wizTxt2.includes(spuPair[1].text) && wizMeta2.t === spuPair[1].total && wizMeta2.l1 === spuPair[1].l1 && wizMeta2.l2 === spuPair[1].l2, `[FIELD-DICT] 新建向导切换 SPU 后匹配统计未更新: ${wizTxt2}`);
    await page.evaluate(() => { closeModal(); openVehBaseModal('新一代 SU7'); });
    const baseTxt0 = await page.textContent('#vehBaseFieldMatchWrap .veh-fms-title');
    await page.selectOption('.modal select[name="powertrain"]', 'erev');
    const baseTxtErev = await page.textContent('#vehBaseFieldMatchWrap .veh-fms-title');
    await page.fill('.modal input[name="bodyType"]', '增程 MPV');
    const baseMeta2 = await page.evaluate(() => {
      const el = document.querySelector('#vehBaseFieldMatchWrap [data-field-match-summary]');
      const exp = fieldMatchSummaryFor({ powertrain: 'erev', bodyType: '增程 MPV', name: document.querySelector('.modal input[name="name"]').value });
      return { txt: el.querySelector('.veh-fms-title').textContent, ok: +el.dataset.matchTotal === exp.total && +el.dataset.matchL1 === exp.l1 && +el.dataset.matchL2 === exp.l2, expTxt: exp.text, l1Old: +el.dataset.matchL1 };
    });
    assert(baseTxt0.includes('已匹配') && baseTxt0.includes('中台同步') && baseTxt0.includes('车型模板') && !/\bL[123]\b/.test(baseTxt0), `[FIELD-DICT] 编辑车型主档初始匹配统计缺失或含黑话: ${baseTxt0}`);
    assert(baseTxtErev !== baseTxt0 && baseTxtErev.includes('中台同步 8 项'), `[FIELD-DICT] 编辑车型主档切换动力后未实时更新中台同步统计: ${baseTxtErev}`);
    assert(baseMeta2.ok && baseMeta2.txt === baseMeta2.expTxt, `[FIELD-DICT] 编辑车型主档修改车身形式后匹配统计不准确: ${JSON.stringify(baseMeta2)}`);
    await page.evaluate(() => { closeModal(); });

    // 5. RBAC 非 isOwner() 全拦截零写库、至少选 1 项车辆类型双校验、XSS 安全转义、启停与删除二次确认
    const rbacFd = await page.evaluate(() => {
      switchActor('hq');
      const before = JSON.stringify({ t: db.vehicleFieldTemplates, l1: db.vehicleL1Fields });
      const writeActs = ['vehFieldTplMgr', 'vehFieldTplDelField', 'fieldDictConfirmDel', 'fieldDictToggleEnable', 'fieldDictAddToggle', 'fieldDictGoFromTplSetting', 'vehFieldTplToggleAdd'];
      const bad = [];
      const myFdKey = listUnifiedVehicleFields().find(f => f.label === '超充协议EREV专属')?.key || '';
      const fdBefore = JSON.stringify(listUnifiedVehicleFields().find(f => f.key === myFdKey));
      ['sales', 'manager', 'regional', 'delivery', 'service'].forEach(r => {
        switchActor(r);
        writeActs.forEach(a => { if (guardAction(a, '', null, myFdKey)) bad.push(`${r}:${a}:guard`); });
        if (saveUnifiedVehicleField({ label: '越权新增字段', vehicleTypes: ['bev'] }) !== false) bad.push(`${r}:saveU`);
        if (addFieldTplRow({ groupId: 'grp-bev', label: '越权新增2' }) !== false) bad.push(`${r}:addR`);
        if (editFieldTplRow({ groupId: 'grp-bev', fieldKey: myFdKey, label: '越权改名' }) !== false) bad.push(`${r}:editR`);
        if (deleteUnifiedVehicleField(myFdKey) !== false) bad.push(`${r}:delU`);
        if (delFieldTplRow(`grp-erev|${myFdKey}`) !== false) bad.push(`${r}:delLegacy`);
        if (toggleUnifiedVehicleFieldEnabled(myFdKey) !== false) bad.push(`${r}:toggle`);
        handle('fieldDictConfirmDel', myFdKey);
        handle('vehFieldTplDelField', myFdKey);
        handle('fieldDictToggleEnable', myFdKey);
        openVehTplSettingModal('bev');
        if (document.querySelector('.modal')) bad.push(`${r}:modal`);
        if (maySeePage('vehTplMgr')) bad.push(`${r}:page`);
        nav('vehTplMgr');
        if (view.p !== 'home') bad.push(`${r}:nav`);
        if (JSON.stringify(listUnifiedVehicleFields().find(f => f.key === myFdKey)) !== fdBefore) bad.push(`${r}:mutatedRow`);
      });
      switchActor('hq');
      const after = JSON.stringify({ t: db.vehicleFieldTemplates, l1: db.vehicleL1Fields });
      closeModal();
      return { bad, unchanged: before === after };
    });
    assert(rbacFd.bad.length === 0 && rbacFd.unchanged, `[FIELD-DICT] RBAC 非 isOwner() 硬拦截失败: ${JSON.stringify(rbacFd)}`);

    // 至少选 1 项车辆类型（函数层 + 真实表单层）与「全部通用」互斥切换
    const zeroVtFn = await page.evaluate(() => {
      const r1 = saveUnifiedVehicleField({ label: '零类型函数测试A', vehicleTypes: [] });
      const r2 = saveUnifiedVehicleField({ label: '非法类型函数测试B', vehicleTypes: ['unknown_xx'] });
      const exists = listUnifiedVehicleFields().some(f => f.label.startsWith('零类型函数测试') || f.label.startsWith('非法类型函数测试'));
      nav('vehTplMgr');
      return { r1, r2, exists };
    });
    assert(zeroVtFn.r1 === false && zeroVtFn.r2 === false && !zeroVtFn.exists, `[FIELD-DICT] 函数层至少选 1 项车辆类型校验失效: ${JSON.stringify(zeroVtFn)}`);
    await page.click('.field-dict-add-btn');
    await page.fill('#fieldDictAddForm input[name="label"]', 'UI零类型字段测试');
    await page.evaluate(() => { document.querySelectorAll('#fieldDictAddForm input[name="vehicleTypes"]:checked').forEach(el => el.click()); });
    const allUnchecked = await page.evaluate(() => document.querySelectorAll('#fieldDictAddForm input[name="vehicleTypes"]:checked').length === 0);
    assert(allUnchecked, '[FIELD-DICT] 无法取消全部车辆类型选项以测试空选校验');
    await page.click('#fieldDictAddForm button[type="submit"]');
    const uiZeroVt = await page.evaluate(() => ({
      exists: listUnifiedVehicleFields().some(f => f.label === 'UI零类型字段测试'),
      formStillOpen: !!document.querySelector('#fieldDictAddForm'),
      toast: document.getElementById('toast')?.textContent || ''
    }));
    assert(!uiZeroVt.exists && uiZeroVt.formStillOpen && uiZeroVt.toast.includes('至少选择 1 项'), `[FIELD-DICT] 表单层至少选 1 项校验未拦截或未提示: ${JSON.stringify(uiZeroVt)}`);
    // 互斥正向验证：勾选 性能版 后勾「全部通用」覆盖，再勾「性能版」取消全部通用
    await page.check('#fieldDictAddForm input[name="vehicleTypes"][value="perf"]');
    await page.check('#fieldDictAddForm input[name="vehicleTypes"][value="all"]');
    assert(!(await page.isChecked('#fieldDictAddForm input[name="vehicleTypes"][value="perf"]')) && (await page.isChecked('#fieldDictAddForm input[name="vehicleTypes"][value="all"]')), '[FIELD-DICT] 勾选全部通用未覆盖其他类型');
    await page.check('#fieldDictAddForm input[name="vehicleTypes"][value="perf"]');
    assert(!(await page.isChecked('#fieldDictAddForm input[name="vehicleTypes"][value="all"]')), '[FIELD-DICT] 勾选具体类型未取消全部通用');
    await page.click('#fieldDictAddForm [data-a="vehFieldTplCancelEdit"]');

    // XSS 转义（主表、映射弹窗、详情矩阵三处均不解析 HTML、不触发脚本）
    const xssLabel = '<img src=x onerror="window.__fdXss=1">XSS测试字段';
    const xssKey = await page.evaluate((xssLabel) => {
      const ok = saveUnifiedVehicleField({ label: xssLabel, vehicleTypes: ['bev'], unit: '"><script>window.__fdXss=2</script>', caliber: '<svg onload=window.__fdXss=3>', ph: '<b>bold</b>' });
      if (!ok) return '';
      nav('vehTplMgr');
      return listUnifiedVehicleFields().find(f => f.label === xssLabel)?.key || '';
    }, xssLabel);
    assert(!!xssKey, '[FIELD-DICT] XSS 测试字段创建失败');
    const xssCheck = await page.evaluate(({ xssKey, xssLabel }) => {
      const r = document.querySelector(`tr.field-dict-row[data-field-key="${xssKey}"]`);
      const dictClean = !!r && !r.querySelector('img, svg, script') && (r.querySelector('.fd-label-text')?.textContent || '') === xssLabel;
      openVehTplSettingModal('bev');
      const modalClean = !document.querySelector('.modal img[src="x"]') && !document.querySelector('.modal svg[onload]') && (document.querySelector('.modal .modal-body')?.textContent || '').includes('<img src=x');
      closeModal();
      nav('vehAdmin', { modelId: '新一代 SU7', vehTab: 'spec', vehEditMode: false });
      const mRow = document.querySelector(`.vtm-table tbody tr[data-param-key="${xssKey}"]`);
      const matClean = !!mRow && !mRow.querySelector('img') && (mRow.querySelector('.vtm-row-name')?.textContent || '') === xssLabel;
      return { dictClean, modalClean, matClean, xssVal: window.__fdXss || 0 };
    }, { xssKey, xssLabel });
    assert(xssCheck.dictClean && xssCheck.modalClean && xssCheck.matClean && !xssCheck.xssVal, `[FIELD-DICT] XSS 安全转义失败: ${JSON.stringify(xssCheck)}`);
    await page.evaluate(({ xssKey }) => deleteUnifiedVehicleField(xssKey), { xssKey });

    // 启停开关与 L1 锁定保护
    const toggleChk = await page.evaluate(({ fdKey }) => {
      nav('vehTplMgr');
      const erevName = (vehRecordByName('大型增程 SUV（示范）') || db.vehicles.find(v => v.powertrain === 'erev'))?.name;
      const statusOf = () => document.querySelector(`tr.field-dict-row[data-field-key="${fdKey}"] td[data-label="状态"]`)?.innerText.trim() || '';
      const beforeStatus = statusOf();
      toggleUnifiedVehicleFieldEnabled(fdKey);
      const afterStopStatus = statusOf();
      const stillInMaster = !!document.querySelector(`tr.field-dict-row[data-field-key="${fdKey}"]`);
      openVehTplSettingModal('erev');
      const modalHiddenWhenOff = !(document.querySelector('.modal .modal-body')?.innerText || '').includes('超充协议EREV专属');
      closeModal();
      nav('vehAdmin', { modelId: erevName, vehTab: 'spec', vehEditMode: false });
      const matrixHiddenWhenOff = [...document.querySelectorAll('.vtm-table .vtm-row-name')].filter(e => e.textContent === '超充协议EREV专属').length === 0;
      toggleUnifiedVehicleFieldEnabled(fdKey);
      nav('vehAdmin', { modelId: erevName, vehTab: 'spec', vehEditMode: false });
      const matrixBackWhenOn = [...document.querySelectorAll('.vtm-table .vtm-row-name')].filter(e => e.textContent === '超充协议EREV专属').length === 1;
      const priceNoDel = !document.querySelector('tr.field-dict-row[data-field-key="price"] [data-a="vehFieldTplDelField"]');
      const l1DelFalse = deleteUnifiedVehicleField('price') === false;
      const coreToggleFalse = toggleUnifiedVehicleFieldEnabled('price') === false;
      return { beforeStatus, afterStopStatus, stillInMaster, modalHiddenWhenOff, matrixHiddenWhenOff, matrixBackWhenOn, priceNoDel, l1DelFalse, coreToggleFalse };
    }, { fdKey });
    assert(toggleChk.beforeStatus === '启用' && toggleChk.afterStopStatus === '停用' && toggleChk.stillInMaster && toggleChk.modalHiddenWhenOff && toggleChk.matrixHiddenWhenOff && toggleChk.matrixBackWhenOn, `[FIELD-DICT] 字段启停闭环异常: ${JSON.stringify(toggleChk)}`);
    assert(toggleChk.priceNoDel && toggleChk.l1DelFalse && toggleChk.coreToggleFalse, `[FIELD-DICT] 中台同步锁定字段保护失效: ${JSON.stringify(toggleChk)}`);

    // 删除页内二次确认（第一次点「删除」不真删、可取消、确认后才删且三处同步消失；内置默认字段删除不被幂等迁移复活）
    await page.evaluate(({ fdKey }) => { nav('vehTplMgr'); }, { fdKey });
    await page.click(`tr.field-dict-row[data-field-key="${fdKey}"] [data-a="vehFieldTplDelField"]`);
    const confirmState1 = await page.evaluate(({ fdKey }) => ({
      stillExists: listUnifiedVehicleFields().some(f => f.key === fdKey),
      bannerShown: !!document.querySelector(`.field-dict-del-confirm-row[data-del-key="${fdKey}"]`),
      noModal: !document.querySelector('.modal'),
      nativeCalls: window.__fdNativeDialogs.length
    }), { fdKey });
    assert(confirmState1.stillExists && confirmState1.bannerShown && confirmState1.noModal && confirmState1.nativeCalls === 0, `[FIELD-DICT] 删除二次确认第一步异常（未确认即删或用了原生弹窗）: ${JSON.stringify(confirmState1)}`);
    await page.click('[data-a="fieldDictDelCancel"]');
    assert(await page.evaluate(({ fdKey }) => listUnifiedVehicleFields().some(f => f.key === fdKey), { fdKey }), '[FIELD-DICT] 取消删除后字段丢失');
    await page.click(`tr.field-dict-row[data-field-key="${fdKey}"] [data-a="vehFieldTplDelField"]`);
    await page.click(`[data-a="fieldDictConfirmDel"][data-v="${fdKey}"]`);
    const afterDelChk = await page.evaluate(({ fdKey }) => {
      const inMaster = listUnifiedVehicleFields().some(f => f.key === fdKey) || !!document.querySelector(`tr.field-dict-row[data-field-key="${fdKey}"]`);
      const erevName = (vehRecordByName('大型增程 SUV（示范）') || db.vehicles.find(v => v.powertrain === 'erev'))?.name;
      openVehTplSettingModal('erev');
      const inModal = (document.querySelector('.modal .modal-body')?.innerText || '').includes('超充协议EREV专属');
      closeModal();
      nav('vehAdmin', { modelId: erevName, vehTab: 'spec', vehEditMode: false });
      const inMatrix = [...document.querySelectorAll('.vtm-table .vtm-row-name')].some(e => e.textContent.includes('超充协议EREV专属'));
      // 内置默认字段删除不被 ensureVehicleFieldTemplates 复活
      const defDelOk = deleteUnifiedVehicleField('cold_range_retention');
      ensureVehicleFieldTemplates(db); ensureVehicleFieldTemplates(db);
      const revived = ensureVehicleFieldTemplates(db).some(g => (g.fields || []).some(f => f.key === 'cold_range_retention')) || listUnifiedVehicleFields().some(f => f.key === 'cold_range_retention');
      return { inMaster, inModal, inMatrix, defDelOk, revived, nativeCalls: window.__fdNativeDialogs.length };
    }, { fdKey });
    assert(!afterDelChk.inMaster && !afterDelChk.inModal && !afterDelChk.inMatrix, `[FIELD-DICT] 确认删除后三处未同步消失: ${JSON.stringify(afterDelChk)}`);
    assert(afterDelChk.defDelOk && !afterDelChk.revived && afterDelChk.nativeCalls === 0, `[FIELD-DICT] 内置默认字段删除后被迁移逻辑复活或出现原生弹窗: ${JSON.stringify(afterDelChk)}`);

    // 6. 从单车维护态点入「全局参数字段」→ 标注全局影响与「返回 <车型名>」→ 精准回到原车型与原维护态且草稿零丢失
    await page.evaluate(() => {
      closeModal(); switchActor('hq');
      const v = vehRecordByName('新一代 SU7'); v.draft = null;
      view.vehColdDismissed = true; view.vehMasterUnlocked = true;
      nav('vehAdmin', { modelId: '新一代 SU7', vehTab: 'spec', vehEditMode: true });
    });
    const draftCellSel = 'tr[data-layer="L2"] input[data-veh-cell]:not([type="hidden"])';
    await page.locator(draftCellSel).first().fill('草稿保留专属值QX99');
    await page.locator(draftCellSel).first().dispatchEvent('change');
    const draftBeforeCtx = await page.evaluate(() => {
      const v = vehRecordByName('新一代 SU7');
      const btn = document.querySelector('main [data-a="vehFieldTplMgr"]');
      return { draftJson: JSON.stringify(v?.draft || null), btnTxt: btn?.innerText.trim() || '', btnTitle: btn?.getAttribute('title') || '' };
    });
    assert(draftBeforeCtx.btnTxt === '全局参数字段' && draftBeforeCtx.btnTitle === '修改会影响同类全部车型；返回时回到本车' && draftBeforeCtx.draftJson.includes('草稿保留专属值QX99'), `[FIELD-DICT] 单车「全局参数字段」按钮文案/tooltip 或草稿写入不符: ${JSON.stringify(draftBeforeCtx)}`);
    await page.click('main [data-a="vehFieldTplMgr"]');
    await page.click('.field-dict-vt-chip[data-v="bev"]');
    const inMgrCtx = await page.evaluate(() => ({
      p: view.p,
      bannerTxt: document.querySelector('.field-dict-global-banner')?.textContent || '',
      backTxt: document.querySelector('.field-dict-back-btn')?.innerText.trim() || ''
    }));
    assert(inMgrCtx.p === 'vehTplMgr' && inMgrCtx.bannerTxt.includes('全局参数字段主表 · 修改会影响全部同类车型（当前来自：新一代 SU7）') && inMgrCtx.backTxt === '返回 新一代 SU7', `[FIELD-DICT] 单车进入主表的全局提示或返回按钮文案不符: ${JSON.stringify(inMgrCtx)}`);
    await page.click('.field-dict-back-btn');
    const backRes = await page.evaluate(() => {
      const v = vehRecordByName('新一代 SU7');
      const banner = document.querySelector('.veh-maint-banner');
      const stickyPos = banner ? getComputedStyle(banner).position : '';
      const hasDraftInDom = [...document.querySelectorAll('input[data-veh-cell]')].some(el => el.value === '草稿保留专属值QX99');
      return {
        p: view.p, modelId: view.modelId, editMode: view.vehEditMode, tab: view.vehTab,
        draftKept: !!v?.draft && JSON.stringify(v.draft).includes('草稿保留专属值QX99'),
        hasDraftInDom, stickyPos,
        bannerIncludesDraftCount: (banner?.innerText || '').includes('未发布改动')
      };
    });
    assert(backRes.p === 'vehAdmin' && backRes.modelId === '新一代 SU7' && backRes.editMode === true && backRes.tab === 'spec' && backRes.draftKept && backRes.hasDraftInDom, `[FIELD-DICT] 返回未精准回到原车型维护态或草稿丢失: ${JSON.stringify(backRes)}`);
    assert(backRes.stickyPos === 'sticky' && backRes.bannerIncludesDraftCount, `[FIELD-DICT] Item 42 维护条吸顶或改动计数回退: ${JSON.stringify(backRes)}`);
    await page.evaluate(() => { vehDiscardDraft('新一代 SU7'); const v = vehRecordByName('新一代 SU7'); if (v) v.draft = null; });

    // 从列表页顶部进入：返回按钮为「返回车型与竞品」，返回车型列表
    await page.evaluate(() => { view.vehEditMode = false; nav('vehAdmin', { modelId: '', vehAdminTab: 'own' }); });
    await page.click('main .pagehead [data-a="vehFieldTplMgr"]');
    const listMgrChk = await page.evaluate(() => ({ p: view.p, hasBanner: !!document.querySelector('.field-dict-global-banner'), backTxt: document.querySelector('.field-dict-back-btn')?.innerText.trim() || '' }));
    assert(listMgrChk.p === 'vehTplMgr' && !listMgrChk.hasBanner && listMgrChk.backTxt.includes('返回车型与竞品') && !listMgrChk.backTxt.includes('←'), `[FIELD-DICT] 列表进入主表的返回按钮不符: ${JSON.stringify(listMgrChk)}`);
    await page.click('.field-dict-back-btn');
    assert(await page.evaluate(() => view.p === 'vehAdmin' && view.vehAdminTab === 'own'), '[FIELD-DICT] 列表来源点击返回未回到车型与竞品列表');

    // 7. 详情矩阵与 cmpEdit 页去 L1/L2/L3 来源黑话检查
    const deJargonCheck = await page.evaluate(() => {
      nav('vehAdmin', { modelId: '新一代 SU7', vehTab: 'spec', vehEditMode: false });
      const matTxt = (document.querySelector('.vf-layers-card')?.innerText || '') + ' ' + (document.querySelector('.veh-series-band')?.innerText || '');
      const jRe = /\bL[123]\b/;
      openCompEditModal('CMP-01');
      const cmpTxt = document.querySelector('#compDynamicFieldsWrap')?.innerText || '';
      closeModal();
      return { matHas: jRe.test(matTxt), cmpHas: jRe.test(cmpTxt) };
    });
    assert(!deJargonCheck.matHas && !deJargonCheck.cmpHas, `[FIELD-DICT] 详情矩阵或竞品编辑页仍含 L1/L2/L3 来源黑话: ${JSON.stringify(deJargonCheck)}`);

    // 8. 三视口（1440×900、1280×800、390×844）主表/新增表单/编辑表单/参数补录弹窗全部 0px 水平溢出
    for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }, { width: 390, height: 844 }]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.evaluate(() => {
        closeModal(); splitPhone = false; document.body.classList.remove('split-open');
        switchActor('hq');
        view.vehEditMode = false;
        nav('vehTplMgr');
      });
      const ov1 = await page.evaluate(() => {
        const docOv = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
        const wrap = document.querySelector('.fd-table-wrap');
        const wrapOv = wrap ? Math.max(0, wrap.scrollWidth - wrap.clientWidth) : 0;
        return { docOv, wrapOv };
      });
      assert(ov1.docOv === 0 && ov1.wrapOv <= 1, `[FIELD-DICT] ${vp.width}px 主表水平溢出: ${JSON.stringify(ov1)}`);
      await page.click('.field-dict-add-btn');
      const ov2 = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth));
      assert(ov2 === 0, `[FIELD-DICT] ${vp.width}px 新增字段表单水平溢出 ${ov2}px`);
      await page.click('#fieldDictAddForm [data-a="vehFieldTplCancelEdit"]');
      const firstEditKey = await page.evaluate(() => document.querySelector('.field-dict-row')?.dataset.fieldKey || '');
      await page.click(`tr.field-dict-row[data-field-key="${firstEditKey}"] [data-a="vehFieldTplEditField"]`);
      const ov3 = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth));
      assert(ov3 === 0, `[FIELD-DICT] ${vp.width}px 编辑字段表单水平溢出 ${ov3}px`);
      await page.evaluate(() => { view.tplEditKey = ''; render(true); openVehTplSettingModal('bev'); });
      const ov4 = await page.evaluate(() => {
        const docOv = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
        const m = document.querySelector('.modal');
        const mb = document.querySelector('.modal-body');
        const mOv = m ? Math.max(0, m.scrollWidth - m.clientWidth) : 0;
        const mbOv = mb ? Math.max(0, mb.scrollWidth - mb.clientWidth) : 0;
        return { docOv, mOv, mbOv };
      });
      assert(ov4.docOv === 0 && ov4.mOv <= 1 && ov4.mbOv <= 1, `[FIELD-DICT] ${vp.width}px 参数补录映射弹窗水平溢出: ${JSON.stringify(ov4)}`);
      await page.evaluate(() => closeModal());
    }
    await page.setViewportSize({ width: 1440, height: 900 });

    // 受保护契约哨兵（train 6 项、stat-tab-bar 4 tab、schemaVersion 8、stores 7、kps 32、people 12、classes 字符串数组、方舟零假分）
    await page.evaluate(() => { switchActor('hq'); nav('stats', { statSub: 'province' }); });
    const contractFd = await page.evaluate(() => ({
      trainItems: (TOP_MODULES.find(m => m.id === 'train')?.items || []).length,
      statTabs: document.querySelectorAll('.stat-tab-bar button').length,
      schemaV: db.schemaVersion,
      stores: DEFAULT_STORES.length,
      kps: db.kps.length,
      noP03: !db.kps.some(k => k.id === 'KP-P03'),
      people: people.length,
      projClasses: db.projects.every(p => Array.isArray(p.classes) && p.classes.every(c => typeof c === 'string')),
      fzZero: !db.readiness?.[9]?.scores && !db.corpusSignals.some(s => +s.personIdx === 9)
    }));
    assert(contractFd.trainItems === 6 && contractFd.statTabs === 4 && contractFd.schemaV === 8 && contractFd.stores === 7 && contractFd.kps === 32 && contractFd.noP03 && contractFd.people === 12 && contractFd.projClasses && contractFd.fzZero, `[FIELD-DICT] 受保护契约异常: ${JSON.stringify(contractFd)}`);

    // 9. Kimi 盲审回归（纯追加）：内置 L2 字段删除后墓碑不被 tplCols 复活（含 reload），停用/改类型/改归属后新增版型弹窗同步收敛
    const rehookFdDialogs = async () => {
      await page.evaluate(() => {
        window.__fdNativeDialogs = [];
        window.__fdOrigDialogs = { alert: window.alert, confirm: window.confirm, prompt: window.prompt };
        window.alert = (...a) => { window.__fdNativeDialogs.push(['alert', ...a]); return undefined; };
        window.confirm = (...a) => { window.__fdNativeDialogs.push(['confirm', ...a]); return false; };
        window.prompt = (...a) => { window.__fdNativeDialogs.push(['prompt', ...a]); return null; };
        switchActor('hq'); closeModal(); dirty = false; view.vehEditMode = false;
      });
    };
    await page.evaluate((bk) => {
      db.vehicles = JSON.parse(JSON.stringify(bk.vehicles));
      db.vehicleFieldTemplates = JSON.parse(JSON.stringify(bk.templates));
      db.vehicleL1Fields = JSON.parse(JSON.stringify(bk.l1Fields));
      db._deletedVehicleFieldKeys = [...bk.delKeys];
      syncVehicleRegistries(); save();
      switchActor('hq'); view.vehEditMode = false; closeModal();
    }, fdBackup);

    await page.evaluate(() => { deleteUnifiedVehicleField('fast_charge_10_80'); save(); });
    await page.reload();
    await page.waitForSelector('header');
    await rehookFdDialogs();
    const fastDelReload = await page.evaluate(() => {
      nav('vehTplMgr');
      const mgrKeyRows = document.querySelectorAll('tr.field-dict-row[data-field-key="fast_charge_10_80"]').length;
      const mgrLblRows = [...document.querySelectorAll('.field-dict-row .fd-label-text')].filter(e => e.textContent === '10%-80% 快充时长').length;
      openVehTplSettingModal('bev');
      const modalKeyRows = document.querySelectorAll('.fd-tpl-field-row[data-field-key="fast_charge_10_80"]').length;
      const modalLblRows = [...document.querySelectorAll('.fd-tpl-field-row:not(.is-head)')].filter(r => (r.querySelector('.fd-tpl-cell b')?.textContent || '') === '10%-80% 快充时长').length;
      closeModal();
      nav('vehAdmin', { modelId: '新一代 SU7', vehTab: 'spec', vehEditMode: false });
      const su7ReadKey = document.querySelectorAll('.vtm-table tr[data-param-key="fast_charge_10_80"]').length;
      const su7ReadLbl = [...document.querySelectorAll('.vtm-table .vtm-row-name')].filter(e => e.textContent.trim() === '10%-80% 快充时长').length;
      nav('vehAdmin', { modelId: '新一代 SU7', vehTab: 'spec', vehEditMode: true });
      const su7EditKey = document.querySelectorAll('.vtm-table tr[data-param-key="fast_charge_10_80"]').length;
      const erevName = (vehRecordByName('大型增程 SUV（示范）') || db.vehicles.find(v => v.powertrain === 'erev'))?.name;
      nav('vehAdmin', { modelId: erevName, vehTab: 'spec', vehEditMode: false });
      const erevLeakKey = document.querySelectorAll('.vtm-table tr[data-param-key="fast_charge_10_80"]').length;
      const erevLeakLbl = [...document.querySelectorAll('.vtm-table .vtm-row-name')].filter(e => e.textContent.trim() === '10%-80% 快充时长').length;
      openAddTrimModal('新一代 SU7');
      const trimColCnt = document.querySelectorAll('form[data-f="addVehTrim"] input[name="col_fast_charge_10_80"]').length;
      closeModal();
      return { mgrKeyRows, mgrLblRows, modalKeyRows, modalLblRows, su7ReadKey, su7ReadLbl, su7EditKey, erevLeakKey, erevLeakLbl, trimColCnt, inUni: listUnifiedVehicleFields().some(f => f.key === 'fast_charge_10_80') };
    });
    assert(!fastDelReload.inUni && fastDelReload.mgrKeyRows === 0 && fastDelReload.mgrLblRows === 0 && fastDelReload.modalKeyRows === 0 && fastDelReload.modalLblRows === 0
      && fastDelReload.su7ReadKey === 0 && fastDelReload.su7ReadLbl === 0 && fastDelReload.su7EditKey === 0
      && fastDelReload.erevLeakKey === 0 && fastDelReload.erevLeakLbl === 0 && fastDelReload.trimColCnt === 0,
      `[FIELD-DICT] 删除 fast_charge_10_80 并 reload 后仍残留或跨动力漏出: ${JSON.stringify(fastDelReload)}`);

    await page.evaluate(() => { deleteUnifiedVehicleField('cold_range_retention'); save(); });
    await page.reload();
    await page.waitForSelector('header');
    await rehookFdDialogs();
    const coldDelReload = await page.evaluate(() => {
      const erevName = (vehRecordByName('大型增程 SUV（示范）') || db.vehicles.find(v => v.powertrain === 'erev'))?.name;
      nav('vehAdmin', { modelId: erevName, vehTab: 'spec', vehEditMode: false });
      const erevKeyRows = document.querySelectorAll('.vtm-table tr[data-param-key="cold_range_retention"]').length;
      const erevLblRows = [...document.querySelectorAll('.vtm-table .vtm-row-name')].filter(e => e.textContent.trim() === '低温续航保持率').length;
      nav('vehAdmin', { modelId: '新一代 SU7', vehTab: 'spec', vehEditMode: false });
      const su7KeyRows = document.querySelectorAll('.vtm-table tr[data-param-key="cold_range_retention"]').length;
      openAddTrimModal('新一代 SU7');
      const su7TrimCol = document.querySelectorAll('form[data-f="addVehTrim"] input[name="col_cold_range_retention"]').length;
      closeModal();
      openAddTrimModal(erevName);
      const erevTrimCol = document.querySelectorAll('form[data-f="addVehTrim"] input[name="col_cold_range_retention"]').length;
      closeModal();
      return { erevKeyRows, erevLblRows, su7KeyRows, su7TrimCol, erevTrimCol };
    });
    assert(coldDelReload.erevKeyRows === 0 && coldDelReload.erevLblRows === 0 && coldDelReload.su7KeyRows === 0 && coldDelReload.su7TrimCol === 0 && coldDelReload.erevTrimCol === 0,
      `[FIELD-DICT] 删除 cold_range_retention 后矩阵或新增版型仍残留: ${JSON.stringify(coldDelReload)}`);

    // 停用 / 改适用车辆类型 / 改归属层级 后 openAddTrimModal 列数同步收敛（先恢复干净基线，与上文删除用例隔离）
    await page.evaluate((bk) => {
      closeModal(); view.vehEditMode = false;
      db.vehicles = JSON.parse(JSON.stringify(bk.vehicles));
      db.vehicleFieldTemplates = JSON.parse(JSON.stringify(bk.templates));
      db.vehicleL1Fields = JSON.parse(JSON.stringify(bk.l1Fields));
      db._deletedVehicleFieldKeys = [...bk.delKeys];
      syncVehicleRegistries(); save();
      switchActor('hq');
    }, fdBackup);
    const trimToggleCheck = await page.evaluate(() => {
      toggleUnifiedVehicleFieldEnabled('cold_range_retention');
      openAddTrimModal('新一代 SU7');
      const offCnt = document.querySelectorAll('form[data-f="addVehTrim"] input[name="col_cold_range_retention"]').length;
      closeModal();
      toggleUnifiedVehicleFieldEnabled('cold_range_retention');
      openAddTrimModal('新一代 SU7');
      const onCnt = document.querySelectorAll('form[data-f="addVehTrim"] input[name="col_cold_range_retention"]').length;
      closeModal();
      return { offCnt, onCnt };
    });
    assert(trimToggleCheck.offCnt === 0 && trimToggleCheck.onCnt === 1, `[FIELD-DICT] 停用/启用内置字段后新增版型弹窗未同步: ${JSON.stringify(trimToggleCheck)}`);

    const trimVtEditCheck = await page.evaluate(() => {
      saveUnifiedVehicleField({ key: 'cold_range_retention', label: '低温续航保持率', vehicleTypes: ['erev'], scope: 'trim' });
      const erevName = (vehRecordByName('大型增程 SUV（示范）') || db.vehicles.find(v => v.powertrain === 'erev'))?.name;
      openAddTrimModal('新一代 SU7');
      const su7Col = document.querySelectorAll('form[data-f="addVehTrim"] input[name="col_cold_range_retention"]').length;
      closeModal();
      openAddTrimModal(erevName);
      const erevCol = document.querySelectorAll('form[data-f="addVehTrim"] input[name="col_cold_range_retention"]').length;
      closeModal();
      saveUnifiedVehicleField({ key: 'cold_range_retention', scope: 'series', vehicleTypes: ['erev'] });
      openAddTrimModal(erevName);
      const erevSeriesScopeCol = document.querySelectorAll('form[data-f="addVehTrim"] input[name="col_cold_range_retention"]').length;
      closeModal();
      return { su7Col, erevCol, erevSeriesScopeCol };
    });
    assert(trimVtEditCheck.su7Col === 0 && trimVtEditCheck.erevCol === 1 && trimVtEditCheck.erevSeriesScopeCol === 0,
      `[FIELD-DICT] 改适用车辆类型/改车系共性后新增版型弹窗未同步: ${JSON.stringify(trimVtEditCheck)}`);

    // P3 小灰字去英文 trim/series 且旧 scope 选项兼容
    await page.evaluate(() => { nav('vehTplMgr'); });
    await page.click('.field-dict-add-btn');
    const hintChk = await page.evaluate(() => {
      const hint = document.querySelector('#fieldDictAddForm .fd-scope-hint')?.textContent.trim() || '';
      const sel = document.querySelector('#fieldDictAddForm select[name="scope"]');
      return { hint, hasTrimEn: /trim|series/i.test(hint), scopeVal: sel?.value || '' };
    });
    assert(hintChk.hint === '按版型配置（逐版本填写）/ 车系共性（全系共用）' && !hintChk.hasTrimEn && hintChk.scopeVal === 'trim', `[FIELD-DICT] P3 表单小灰字未去英文: ${JSON.stringify(hintChk)}`);
    await page.click('#fieldDictAddForm [data-a="vehFieldTplCancelEdit"]');

    const nativeDlgTotal = await page.evaluate(() => window.__fdNativeDialogs.length);
    assert(nativeDlgTotal === 0, `[FIELD-DICT] 全流程出现了原生 alert/confirm/prompt 调用（${nativeDlgTotal} 次）`);
    assert(errors.length === fdErrBase, `[FIELD-DICT] 期间出现控制台/页面报错: ${errors.slice(fdErrBase).join(' | ')}`);
    pass('FIELD-DICT', 'Item 43 参数字段主表 + 车辆类型多选筛选 + 三处同源 + 新增/编辑同步 + RBAC/XSS/二次确认 + 返回上下文保留 + 去黑话与三视口零溢出');
  } catch (e) {
    fail('FIELD-DICT', 'Item 43 参数字段主表与全链路同源验收', e.message);
  } finally {
    await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
    await page.evaluate((bk) => {
      try {
        if (window.__fdOrigDialogs) {
          window.alert = window.__fdOrigDialogs.alert;
          window.confirm = window.__fdOrigDialogs.confirm;
          window.prompt = window.__fdOrigDialogs.prompt;
        }
        closeModal(); dirty = false; splitPhone = false; document.body.classList.remove('split-open');
        if (bk) {
          db.vehicles = bk.vehicles;
          db.vehicleFieldTemplates = bk.templates;
          db.vehicleL1Fields = bk.l1Fields;
          db._deletedVehicleFieldKeys = bk.delKeys;
          db.commodityCatalog = bk.commodity;
          syncVehicleRegistries(); save();
        }
        switchActor('hq'); view.vehEditMode = false; nav('home');
      } catch (e) {}
    }, fdBackup);
  }

  // L3-EDIT-DEL: 统一矩阵「本车专属补充」l3cf:/custom: 两类行编辑/删除按钮、草稿隔离、完整 Diff、放弃草稿恢复、RBAC/XSS/三视口
  let l3BackupVehicles = null;
  try {
    const l3ErrBase = errors.length;
    await page.setViewportSize({ width: 1440, height: 900 });
    l3BackupVehicles = await page.evaluate(() => JSON.parse(JSON.stringify(db.vehicles || [])));
    await page.evaluate(() => {
      window.__l3NativeDialogs = [];
      window.__l3OrigDialogs = { alert: window.alert, confirm: window.confirm, prompt: window.prompt };
      window.alert = (...a) => { window.__l3NativeDialogs.push(['alert', ...a]); return undefined; };
      window.confirm = (...a) => { window.__l3NativeDialogs.push(['confirm', ...a]); return false; };
      window.prompt = (...a) => { window.__l3NativeDialogs.push(['prompt', ...a]); return null; };
      closeModal(); dirty = false; splitPhone = false; document.body.classList.remove('split-open');
      switchActor('hq');
    });

    // 1. 准备线上基线 l3cf / custom 行并验证维护态按钮渲染覆盖两类行、阅读态隐藏
    const seedIds = await page.evaluate(() => {
      const yu7 = vehRecordByName('YU7');
      yu7.draft = null;
      view.vehColdDismissed = true; view.vehMasterUnlocked = true; view.vehEditMode = false;
      saveL3CustomField({ carName: 'YU7', label: '测试专属备注甲', value: '公开参考值100', unit: '', caliber: '内部口径', visibility: 'public', scope: 'car' });
      addCustomSpecRow({ carName: 'YU7', label: '测试专属桌板乙', defaultVal: '标配' });
      const cfSeed = yu7.customFields.find(f => f.label === '测试专属备注甲');
      const csrSeed = (yu7.customSpecRows || []).find(r => r.label === '测试专属桌板乙');
      return { cfId: cfSeed?.id || '', csrId: csrSeed?.id || '', liveSnap: JSON.stringify({ cf: yu7.customFields, csr: yu7.customSpecRows || [] }) };
    });
    assert(seedIds.cfId && seedIds.csrId, `[L3-EDIT-DEL] 测试基线字段创建失败: ${JSON.stringify(seedIds)}`);

    await page.evaluate(() => { nav('vehAdmin', { modelId: 'YU7', vehTab: 'spec', vehEditMode: true }); });
    const btnDomCheck = await page.evaluate(({ cfId, csrId }) => {
      const actsOf = (key) => {
        const tr = document.querySelector(`tr[data-param-key="${key}"]`);
        return tr ? [...tr.querySelectorAll('.vtm-l3-acts button')].map(b => b.innerText.trim()) : null;
      };
      view.vehEditMode = false; render(true);
      const readActsCnt = document.querySelectorAll('.vtm-l3-acts').length;
      view.vehEditMode = true; render(true);
      const allBtns = [...document.querySelectorAll('.vtm-l3-acts button')].map(b => b.innerText.trim());
      const stickyW = Math.round(document.querySelector('tr[data-param-key="l3cf:cf-yu7-int"] .vtm-sticky-col')?.getBoundingClientRect().width || 0);
      return {
        seedCfBtns: actsOf('l3cf:cf-yu7-int'),
        cfBtns: actsOf('l3cf:' + cfId),
        csrBtns: actsOf('custom:' + csrId),
        l2Acts: document.querySelectorAll('tr[data-layer="L2"] .vtm-l3-acts').length,
        seatActs: document.querySelector('tr[data-param-key="seatVent"] .vtm-l3-acts')?.querySelectorAll('button').length || 0,
        readActsCnt, allBtns,
        anyDouble: document.querySelector('main')?.innerText.includes('+ +') || document.querySelector('main')?.innerText.includes('← ←'),
        docOv: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
        stickyW
      };
    }, seedIds);
    assert(JSON.stringify(btnDomCheck.seedCfBtns) === JSON.stringify(['编辑', '删除']) && JSON.stringify(btnDomCheck.cfBtns) === JSON.stringify(['编辑', '删除']) && JSON.stringify(btnDomCheck.csrBtns) === JSON.stringify(['编辑', '删除']), `[L3-EDIT-DEL] l3cf:/custom: 两类行未完整渲染编辑/删除按钮: ${JSON.stringify(btnDomCheck)}`);
    assert(btnDomCheck.l2Acts === 0 && btnDomCheck.seatActs === 0 && btnDomCheck.readActsCnt === 0 && !btnDomCheck.anyDouble && btnDomCheck.docOv === 0 && btnDomCheck.stickyW <= 200, `[L3-EDIT-DEL] 非维护态/非L3行误显按钮或左列被撑破: ${JSON.stringify(btnDomCheck)}`);

    // 2. UI 编辑 l3cf: 行（改名 + 仅内部→可对客 + 单位/口径）草稿隔离与矩阵徽标同步
    await page.click('tr[data-param-key="l3cf:cf-yu7-int"] [data-a="vehL3RowEdit"]');
    await page.waitForSelector('form[data-f="saveL3RowEdit"]');
    await page.fill('form[data-f="saveL3RowEdit"] input[name="label"]', '公开权益说明改名后');
    await page.selectOption('form[data-f="saveL3RowEdit"] select[name="visibility"]', 'public');
    await page.fill('form[data-f="saveL3RowEdit"] input[name="unit"]', '万元');
    await page.fill('form[data-f="saveL3RowEdit"] input[name="caliber"]', '公开权益口径');
    await page.click('form[data-f="saveL3RowEdit"] button[type="submit"]');
    const afterCfEdit = await page.evaluate(() => {
      const yu7 = vehRecordByName('YU7');
      const draftCf = yu7.draft?.customFields?.find(f => f.id === 'cf-yu7-int');
      const liveCf = yu7.customFields?.find(f => f.id === 'cf-yu7-int');
      const tr = document.querySelector('tr[data-param-key="l3cf:cf-yu7-int"]');
      const d = computeVehDiffs(yu7, yu7.draft);
      return {
        draft: draftCf ? { label: draftCf.label, vis: draftCf.visibility, unit: draftCf.unit, cal: draftCf.caliber } : null,
        liveVis: liveCf?.visibility, liveLabel: liveCf?.label,
        rowTxt: tr?.innerText || '',
        renameDiff: d.diffs.some(x => x.oldVal === '内部暗降预警备注' && x.newVal === '公开权益说明改名后'),
        visDiff: d.diffs.some(x => x.field.includes('公开权益说明改名后') && x.oldVal === '仅内部' && x.newVal === '可对客')
      };
    });
    assert(afterCfEdit.draft?.label === '公开权益说明改名后' && afterCfEdit.draft?.vis === 'public' && afterCfEdit.draft?.unit === '万元' && afterCfEdit.draft?.cal === '公开权益口径', `[L3-EDIT-DEL] l3cf 编辑未写入草稿: ${JSON.stringify(afterCfEdit)}`);
    assert(afterCfEdit.liveVis === 'internal' && afterCfEdit.liveLabel === '内部暗降预警备注', `[L3-EDIT-DEL] l3cf 编辑泄漏到线上 live: ${JSON.stringify(afterCfEdit)}`);
    assert(afterCfEdit.rowTxt.includes('公开权益说明改名后') && !afterCfEdit.rowTxt.includes('仅内部') && afterCfEdit.renameDiff && afterCfEdit.visDiff, `[L3-EDIT-DEL] l3cf 编辑后行徽标或 Diff 未同步: ${JSON.stringify(afterCfEdit)}`);

    // 反向验证 可对客 → 仅内部（徽标出现）与 XSS 转义
    const cfToggleAndXss = await page.evaluate(({ cfId }) => {
      saveL3RowEdit({ carName: 'YU7', rowKey: 'l3cf:' + cfId, label: '测试专属备注甲', visibility: 'internal', unit: '', caliber: '内部口径' });
      const tr1 = document.querySelector(`tr[data-param-key="l3cf:${cfId}"]`);
      const internalBadgeOn = (tr1?.innerText || '').includes('仅内部');
      const d1 = computeVehDiffs(vehRecordByName('YU7'), vehRecordByName('YU7').draft);
      const visDiffInternal = d1.diffs.some(x => x.field.includes('测试专属备注甲') && x.oldVal === '可对客' && x.newVal === '仅内部');
      // 分版型改值（l3cf trimVals）也要进入 Diff
      updateVehSpecCell('YU7', 'Pro', 'l3cf:' + cfId, '仅Pro草稿价888');
      const dVal = computeVehDiffs(vehRecordByName('YU7'), vehRecordByName('YU7').draft);
      const trimValDiff = dVal.diffs.some(x => x.field.includes('测试专属备注甲') && x.field.includes('Pro') && String(x.newVal).includes('888'));
      // XSS 探针
      saveL3RowEdit({ carName: 'YU7', rowKey: 'l3cf:' + cfId, label: '<img src=x onerror="window.__l3Xss=1">XSS行', visibility: 'public' });
      const tr2 = document.querySelector(`tr[data-param-key="l3cf:${cfId}"]`);
      const xssSafe = !!tr2 && !tr2.querySelector('img') && (tr2.querySelector('.vtm-row-name')?.textContent || '') === '<img src=x onerror="window.__l3Xss=1">XSS行' && !window.__l3Xss;
      return { internalBadgeOn, visDiffInternal, trimValDiff, xssSafe };
    }, seedIds);
    assert(cfToggleAndXss.internalBadgeOn && cfToggleAndXss.visDiffInternal && cfToggleAndXss.trimValDiff && cfToggleAndXss.xssSafe, `[L3-EDIT-DEL] 改仅内部徽标/Diff/分版型值 Diff/XSS 转义失败: ${JSON.stringify(cfToggleAndXss)}`);

    // 3. UI 编辑 custom: 行（改名 + 可对客→仅内部）+ 改值，再测试两类行删除二次确认与草稿隔离
    await page.click(`tr[data-param-key="custom:${seedIds.csrId}"] [data-a="vehL3RowEdit"]`);
    await page.fill('form[data-f="saveL3RowEdit"] input[name="label"]', '后排电动桌板改名后');
    await page.selectOption('form[data-f="saveL3RowEdit"] select[name="visibility"]', 'internal');
    await page.click('form[data-f="saveL3RowEdit"] button[type="submit"]');
    const afterCsrEdit = await page.evaluate(({ csrId }) => {
      const yu7 = vehRecordByName('YU7');
      const draftCr = yu7.draft?.customSpecRows?.find(r => r.id === csrId);
      const liveCr = (yu7.customSpecRows || []).find(r => r.id === csrId);
      updateVehSpecCell('YU7', '标准版', 'custom:' + csrId, '草稿专属桌板值888');
      const tr = document.querySelector(`tr[data-param-key="custom:${csrId}"]`);
      const d = computeVehDiffs(yu7, yu7.draft);
      return {
        draftLbl: draftCr?.label, draftVis: draftCr?.visibility,
        liveLbl: liveCr?.label,
        rowHasBadgeAndName: (tr?.innerText || '').includes('后排电动桌板改名后') && (tr?.innerText || '').includes('仅内部'),
        hasRenameDiff: d.diffs.some(x => x.oldVal === '测试专属桌板乙' && x.newVal === '后排电动桌板改名后'),
        hasVisDiff: d.diffs.some(x => x.field.includes('后排电动桌板改名后') && x.oldVal === '可对客' && x.newVal === '仅内部'),
        hasValDiff: d.diffs.some(x => String(x.field).includes('后排电动桌板改名后') && String(x.newVal).includes('草稿专属桌板值888'))
      };
    }, seedIds);
    assert(afterCsrEdit.draftLbl === '后排电动桌板改名后' && afterCsrEdit.draftVis === 'internal' && afterCsrEdit.liveLbl === '测试专属桌板乙' && afterCsrEdit.rowHasBadgeAndName, `[L3-EDIT-DEL] custom: 行编辑草稿隔离或徽标失败: ${JSON.stringify(afterCsrEdit)}`);
    assert(afterCsrEdit.hasRenameDiff && afterCsrEdit.hasVisDiff && afterCsrEdit.hasValDiff, `[L3-EDIT-DEL] custom: 改名/可见性/改值 Diff 未检出: ${JSON.stringify(afterCsrEdit)}`);

    // 删除 l3cf: 第一次点删除不真删（二次确认弹窗），取消后仍在；再确认后仅从草稿移除、live 不动
    await page.click(`tr[data-param-key="l3cf:${seedIds.cfId}"] [data-a="vehL3RowDel"]`);
    const delStep1 = await page.evaluate(({ cfId }) => ({
      modalShown: !!document.querySelector('.l3-del-confirm-box'),
      stillInDraft: (vehRecordByName('YU7').draft?.customFields || []).some(f => f.id === cfId),
      stillRowInDom: !!document.querySelector(`tr[data-param-key="l3cf:${cfId}"]`)
    }), seedIds);
    assert(delStep1.modalShown && delStep1.stillInDraft && delStep1.stillRowInDom, `[L3-EDIT-DEL] 点删除未先二次确认即删除: ${JSON.stringify(delStep1)}`);
    await page.click('.l3-del-confirm-box [data-a="close"]');
    assert(await page.evaluate(({ cfId }) => (vehRecordByName('YU7').draft?.customFields || []).some(f => f.id === cfId), seedIds), '[L3-EDIT-DEL] 取消删除后草稿字段丢失');
    await page.click(`tr[data-param-key="l3cf:${seedIds.cfId}"] [data-a="vehL3RowDel"]`);
    await page.click('[data-a="vehL3DelConfirm"]');
    const afterDelCf = await page.evaluate(({ cfId }) => ({
      inDraft: (vehRecordByName('YU7').draft?.customFields || []).some(f => f.id === cfId),
      inLive: (vehRecordByName('YU7').customFields || []).some(f => f.id === cfId),
      inDom: !!document.querySelector(`tr[data-param-key="l3cf:${cfId}"]`),
      modalClosed: !document.querySelector('.modal')
    }), seedIds);
    assert(!afterDelCf.inDraft && afterDelCf.inLive && !afterDelCf.inDom && afterDelCf.modalClosed, `[L3-EDIT-DEL] l3cf 确认删除未仅作用于草稿: ${JSON.stringify(afterDelCf)}`);

    // 删除 custom: 行 + 新增草稿专属行 + 删除种子 l3cf，验证 delCustomSpecRow 对称函数与完整 Diff
    const diffFullCheck = await page.evaluate(({ csrId }) => {
      const delRet = delCustomSpecRow('YU7|' + csrId);
      const delSeedRet = delL3CustomField('YU7|cf-yu7-int');
      addCustomSpecRow({ carName: 'YU7', label: '草稿新增专属行丙', defaultVal: '草稿新增值丙' });
      const yu7 = vehRecordByName('YU7');
      const { diffs } = computeVehDiffs(yu7, yu7.draft);
      const bannerCnt = +(document.querySelector('.veh-mb-diff-cnt')?.textContent || -1);
      const bannerTxt = document.querySelector('.veh-maint-banner')?.innerText || '';
      return {
        delRet, delSeedRet,
        csrGoneDraft: !(yu7.draft.customSpecRows || []).some(r => r.id === csrId),
        csrKeptLive: (yu7.customSpecRows || []).some(r => r.id === csrId),
        diffLen: diffs.length, bannerCnt,
        bannerCntTxtOk: bannerTxt.includes(`已有 ${diffs.length} 处未发布改动`),
        hasCsrDelDiff: diffs.some(x => x.field.includes('测试专属桌板乙') && x.newVal === '已删除' && String(x.oldVal).includes('标配')),
        hasL3DelDiff: diffs.some(x => x.field.includes('测试专属备注甲') && x.newVal === '已删除') && diffs.some(x => x.field.includes('内部暗降预警备注') && x.newVal === '已删除'),
        hasAddDiff: diffs.some(x => x.field.includes('草稿新增专属行丙') && x.oldVal === '（新增）')
      };
    }, seedIds);
    assert(diffFullCheck.delRet === true && diffFullCheck.delSeedRet === true && diffFullCheck.csrGoneDraft && diffFullCheck.csrKeptLive, `[L3-EDIT-DEL] delCustomSpecRow 草稿隔离失败: ${JSON.stringify(diffFullCheck)}`);
    assert(diffFullCheck.hasCsrDelDiff && diffFullCheck.hasL3DelDiff && diffFullCheck.hasAddDiff, `[L3-EDIT-DEL] computeVehDiffs 未完整检测新增/改名/改值/改可见性/删除: ${JSON.stringify(diffFullCheck)}`);
    assert(diffFullCheck.bannerCnt === diffFullCheck.diffLen && diffFullCheck.bannerCntTxtOk, `[L3-EDIT-DEL] 吸顶维护条计数与 computeVehDiffs 不一致: ${JSON.stringify(diffFullCheck)}`);

    await page.click('.veh-maint-banner [data-a="vehOpenDiff"]');
    const modalDiffCheck = await page.evaluate(() => {
      const rows = document.querySelectorAll('.veh-diff-tbl tbody tr').length;
      const txt = document.querySelector('.modal')?.innerText || '';
      const { diffs } = computeVehDiffs(vehRecordByName('YU7'), vehRecordByName('YU7').draft);
      return { rows, diffLen: diffs.length, cntTxtOk: txt.includes(`共 ${diffs.length} 处改动`), hasFields: txt.includes('测试专属备注甲') && txt.includes('测试专属桌板乙'), hasDel: txt.includes('已删除'), hasVal: txt.includes('草稿新增值丙') };
    });
    assert(modalDiffCheck.rows === modalDiffCheck.diffLen && modalDiffCheck.cntTxtOk && modalDiffCheck.hasFields && modalDiffCheck.hasDel && modalDiffCheck.hasVal, `[L3-EDIT-DEL] 查看 Diff 弹窗与 computeVehDiffs 不一致: ${JSON.stringify(modalDiffCheck)}`);
    await page.click('.modal [data-a="close"]');

    // 点击「放弃草稿」后完整恢复线上 L3 行与标签/可见性
    await page.click('.veh-maint-banner [data-a="vehDiscardDraft"]');
    const afterDiscard = await page.evaluate(({ cfId, csrId, liveSnap }) => {
      const yu7 = vehRecordByName('YU7');
      const mainTxt = document.querySelector('main')?.innerText || '';
      const afterSnap = JSON.stringify({ cf: yu7.customFields, csr: yu7.customSpecRows || [] });
      const draftWasNullRightAfterClick = !yu7.draft;
      // 再进维护态确认 L3 行与按钮仍在且为线上原值
      nav('vehAdmin', { modelId: 'YU7', vehTab: 'spec', vehEditMode: true });
      const editDomTxt = document.querySelector('.vtm-table')?.innerText || '';
      return {
        draftNull: draftWasNullRightAfterClick && computeVehDiffs(yu7, yu7.draft).diffs.length === 0,
        liveRestored: afterSnap === liveSnap,
        readHasLabels: mainTxt.includes('内部暗降预警备注') && mainTxt.includes('测试专属备注甲') && mainTxt.includes('测试专属桌板乙') && !mainTxt.includes('后排电动桌板改名后') && !mainTxt.includes('草稿新增专属行丙'),
        editHasRows: editDomTxt.includes('内部暗降预警备注') && !!document.querySelector(`tr[data-param-key="custom:${csrId}"]`) && !!document.querySelector(`tr[data-param-key="l3cf:${cfId}"]`),
        editBtnsBack: document.querySelectorAll('tr[data-layer="L3"] .vtm-l3-acts').length >= 3
      };
    }, { ...seedIds, liveSnap: seedIds.liveSnap });
    assert(afterDiscard.draftNull && afterDiscard.liveRestored && afterDiscard.readHasLabels && afterDiscard.editHasRows && afterDiscard.editBtnsBack, `[L3-EDIT-DEL] 放弃草稿未完整恢复 L3 行: ${JSON.stringify(afterDiscard)}`);

    // 4. 非 isOwner() RBAC 硬拦截（函数直调 + guardAction + handle 全拦截零写库）
    const l3Rbac = await page.evaluate(({ csrId }) => {
      const yu7 = vehRecordByName('YU7'); yu7.draft = null; save();
      view.vehEditMode = true; nav('vehAdmin', { modelId: 'YU7', vehTab: 'spec', vehEditMode: true });
      const before = JSON.stringify({ cf: yu7.customFields, csr: yu7.customSpecRows || [], draft: yu7.draft });
      const bad = [];
      ['sales', 'manager', 'regional', 'delivery', 'service'].forEach(r => {
        switchActor(r);
        ['vehL3RowEdit', 'vehL3RowDel', 'vehL3DelConfirm', 'vehL3Del'].forEach(a => { if (guardAction(a, '', null, `YU7|custom:${csrId}`)) bad.push(`${r}:${a}`); });
        if (saveL3RowEdit({ carName: 'YU7', rowKey: 'custom:' + csrId, label: '越权改名' }) !== false) bad.push(`${r}:save`);
        if (delCustomSpecRow(`YU7|${csrId}`) !== false) bad.push(`${r}:delCsr`);
        if (delL3CustomField('YU7|cf-yu7-int') !== false) bad.push(`${r}:delCf`);
        if (openL3RowEditModal('YU7|l3cf:cf-yu7-int') !== false) bad.push(`${r}:openEdit`);
        if (openL3RowDeleteModal(`YU7|custom:${csrId}`) !== false) bad.push(`${r}:openDel`);
        if (confirmDelL3Row('YU7|l3cf:cf-yu7-int') !== false) bad.push(`${r}:confirmDel`);
        handle('vehL3DelConfirm', `YU7|custom:${csrId}`);
        if (document.querySelector('.modal')) bad.push(`${r}:modal`);
        if (JSON.stringify({ cf: yu7.customFields, csr: yu7.customSpecRows || [], draft: yu7.draft }) !== before) bad.push(`${r}:mutated`);
      });
      switchActor('hq');
      return { bad };
    }, seedIds);
    assert(l3Rbac.bad.length === 0, `[L3-EDIT-DEL] 非 isOwner() 越权操作未硬拦截: ${JSON.stringify(l3Rbac.bad)}`);

    // 5. 三视口（1440/1280/390）维护态 L3 行按钮与编辑/确认弹窗全部 0px 水平溢出
    for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }, { width: 390, height: 844 }]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.evaluate(() => {
        closeModal(); dirty = false; switchActor('hq');
        view.vehColdDismissed = true; view.vehMasterUnlocked = true;
        nav('vehAdmin', { modelId: 'YU7', vehTab: 'spec', vehEditMode: true });
      });
      const ovMain = await page.evaluate(({ cfId, csrId }) => {
        const r1 = document.querySelector(`tr[data-param-key="l3cf:${cfId}"] .vtm-l3-acts`);
        const r2 = document.querySelector(`tr[data-param-key="custom:${csrId}"] .vtm-l3-acts`);
        const btnsOk = r1?.querySelectorAll('button').length === 2 && r2?.querySelectorAll('button').length === 2;
        return { docOv: Math.max(0, document.documentElement.scrollWidth - window.innerWidth), btnsOk };
      }, seedIds);
      assert(ovMain.docOv === 0 && ovMain.btnsOk, `[L3-EDIT-DEL] ${vp.width}px 维护态矩阵溢出或按钮缺失: ${JSON.stringify(ovMain)}`);
      await page.click(`tr[data-param-key="l3cf:${seedIds.cfId}"] [data-a="vehL3RowEdit"]`);
      const ovEdit = await page.evaluate(() => {
        const m = document.querySelector('.modal');
        return { docOv: Math.max(0, document.documentElement.scrollWidth - window.innerWidth), mOv: m ? Math.max(0, m.scrollWidth - m.clientWidth) : 99 };
      });
      assert(ovEdit.docOv === 0 && ovEdit.mOv <= 1, `[L3-EDIT-DEL] ${vp.width}px 编辑弹窗溢出: ${JSON.stringify(ovEdit)}`);
      await page.evaluate(() => closeModal());
      await page.click(`tr[data-param-key="custom:${seedIds.csrId}"] [data-a="vehL3RowDel"]`);
      const ovDel = await page.evaluate(() => {
        const m = document.querySelector('.modal');
        return { docOv: Math.max(0, document.documentElement.scrollWidth - window.innerWidth), mOv: m ? Math.max(0, m.scrollWidth - m.clientWidth) : 99 };
      });
      assert(ovDel.docOv === 0 && ovDel.mOv <= 1, `[L3-EDIT-DEL] ${vp.width}px 删除确认弹窗溢出: ${JSON.stringify(ovDel)}`);
      await page.evaluate(() => closeModal());
    }
    await page.setViewportSize({ width: 1440, height: 900 });

    const nativeL3Cnt = await page.evaluate(() => window.__l3NativeDialogs.length);
    assert(nativeL3Cnt === 0, `[L3-EDIT-DEL] 出现原生 alert/confirm/prompt 调用（${nativeL3Cnt} 次）`);
    const l3Contract = await page.evaluate(() => ({ sv: db.schemaVersion, kps: db.kps.length, stores: DEFAULT_STORES.length, people: people.length, train: (TOP_MODULES.find(m => m.id === 'train')?.items || []).length }));
    assert(l3Contract.sv === 8 && l3Contract.kps === 32 && l3Contract.stores === 7 && l3Contract.people === 12 && l3Contract.train === 6, `[L3-EDIT-DEL] 受保护契约异常: ${JSON.stringify(l3Contract)}`);
    assert(errors.length === l3ErrBase, `[L3-EDIT-DEL] 期间出现控制台/页面报错: ${errors.slice(l3ErrBase).join(' | ')}`);
    pass('L3-EDIT-DEL', '统一矩阵本车专属补充 l3cf:/custom: 编辑/删除按钮、草稿隔离、完整 Diff 与放弃草稿恢复、RBAC/XSS/三视口零溢出');
  } catch (e) {
    fail('L3-EDIT-DEL', '统一矩阵 L3 行编辑/删除闭环验收', e.message);
  } finally {
    try { await page.setViewportSize({ width: 1440, height: 900 }); } catch {}
    await page.evaluate((bk) => {
      try {
        if (window.__l3OrigDialogs) {
          window.alert = window.__l3OrigDialogs.alert;
          window.confirm = window.__l3OrigDialogs.confirm;
          window.prompt = window.__l3OrigDialogs.prompt;
        }
        closeModal(); dirty = false; splitPhone = false; document.body.classList.remove('split-open');
        if (bk) { db.vehicles = bk; syncVehicleRegistries(); save(); }
        switchActor('hq'); view.vehEditMode = false; nav('home');
      } catch (e) {}
    }, l3BackupVehicles);
  }

  // [ITEM44-CRUD] Item 44 车型详情与后台高频配置全链路 CRUD 验收（纯追加，不改旧断言）
  let item44LsSnapshot = '';
  let item44WsKey = '';
  let item44NativeCnt = 0;
  const item44OnDialog = async d => { item44NativeCnt++; try { await d.dismiss(); } catch {} };
  try {
    fs.mkdirSync('/tmp/fix_item44', { recursive: true });
    await page.evaluate(() => { save(); });
    const bak = await page.evaluate(() => {
      const wsKey = typeof primaryKey !== 'undefined' ? primaryKey : 'mi.auto.fusion.202612.v8';
      return { wsKey, ls: localStorage.getItem(wsKey) };
    });
    item44WsKey = bak.wsKey; item44LsSnapshot = bak.ls || '';
    page.on('dialog', item44OnDialog);
    await page.evaluate(() => {
      window.__xss = undefined;
      window.__item44OrigDialogs = { alert: window.alert, confirm: window.confirm, prompt: window.prompt };
      window.alert = (...a) => { window.__item44NativeCalls = (window.__item44NativeCalls || 0) + 1; };
      window.confirm = (...a) => { window.__item44NativeCalls = (window.__item44NativeCalls || 0) + 1; return false; };
      window.prompt = (...a) => { window.__item44NativeCalls = (window.__item44NativeCalls || 0) + 1; return null; };
    });
    const installDialogs = async () => page.evaluate(() => {
      window.alert = () => { window.__item44NativeCalls = (window.__item44NativeCalls || 0) + 1; };
      window.confirm = () => { window.__item44NativeCalls = (window.__item44NativeCalls || 0) + 1; return false; };
      window.prompt = () => { window.__item44NativeCalls = (window.__item44NativeCalls || 0) + 1; return null; };
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    const item44ErrBase = errors.length;
    const shot = async name => { await page.evaluate(() => document.getElementById('toast')?.classList.remove('on')); await page.waitForTimeout(120); await page.screenshot({ path: '/tmp/fix_item44/' + name }); };
    const noJargon = s => !/演示槽位|语料槽位|待接入语料|excluded|JSON|\bL[12]\b|\bL3\b|\btrim\b|\bseries\b/i.test(String(s || ''));

    // 1. P0-1 选装规则 or- 前缀 / 历史 item-* reload 后可改删 / 内置 opt-base/opt-erev / 空态
    try {
      await page.evaluate(() => {
        closeModal(); switchActor('hq');
        const yu7 = vehRecordByName('YU7'); yu7.draft = null;
        yu7.optionRules = (yu7.optionRules || []).filter(x => x.id !== 'item-legacy44a');
        yu7.optionRules.push({ id: 'item-legacy44a', option: '历史手动选装项44', impact: '历史选装续航影响口径', mutex: '与基础轮毂互斥' });
        const erev = db.vehicles.find(v => isErevVeh(v));
        if (erev) erev.draft = null;
        save();
        view.vehColdDismissed = true; view.vehMasterUnlocked = true;
        nav('vehAdmin', { modelId: 'YU7', vehTab: 'delivery', vehEditMode: false });
      });
      await page.click('[data-a="vehToggleEditMode"]');
      await page.waitForSelector('.veh-maint-banner');
      const baseBtns = await page.evaluate(() => {
        const row = document.querySelector('.vf-kv-opt[data-item-id="opt-base"]');
        return { row: !!row, edit: !!row?.querySelector('[data-a="vehFixedDrawer"]'), del: !!row?.querySelector('[data-a="vehItemDelPrompt"]') };
      });
      assert(baseBtns.row && baseBtns.edit && baseBtns.del, `[ITEM44-CRUD] opt-base 缺少编辑/删除按钮: ${JSON.stringify(baseBtns)}`);

      await page.click('[data-a="vehFixedDrawer"][data-v="YU7|option_rule|"]');
      await page.waitForSelector('#vehFixedForm');
      await page.fill('#vehFixedForm input[name="option"]', '21 英寸锻造轮毂选装');
      await page.fill('#vehFixedForm textarea[name="impact"]', 'CLTC 标称续航减少约 38 km');
      await page.fill('#vehFixedForm input[name="mutex"]', '与 19 英寸长续航胎不可同装');
      await page.click('button[form="vehFixedForm"][type="submit"]');
      await page.evaluate(() => document.querySelector('.vf-kv-opt')?.scrollIntoView({ block: 'start' }));
      await shot('opt_rules_edit_del_1440.png');
      const afterAdd = await page.evaluate(() => {
        const yu7 = vehRecordByName('YU7');
        const rec = (yu7.draft.optionRules || []).find(x => x.option === '21 英寸锻造轮毂选装');
        return { id: rec?.id, inDraft: !!rec, inLive: (yu7.optionRules || []).some(x => x.option === '21 英寸锻造轮毂选装') };
      });
      assert(afterAdd.inDraft && !afterAdd.inLive && afterAdd.id.startsWith('or-'), `[ITEM44-CRUD] 新增选装规则未生成 or- 前缀或未隔离草稿: ${JSON.stringify(afterAdd)}`);
      await page.click(`.vf-kv-opt[data-item-id="${afterAdd.id}"] .veh-edit-btn`);
      await page.waitForSelector('#vehFixedForm');
      await shot('opt_rule_drawer_del_1440.png');
      await page.click('.veh-drawer-foot [data-a="vehCloseDrawer"]');

      // localStorage 持久化 + reload 后 item-* 仍有编辑/删除按钮
      await page.evaluate(() => { save(); });
      await page.reload();
      await page.waitForSelector('header');
      await installDialogs();
      const legacyUi = await page.evaluate(() => {
        nav('vehAdmin', { modelId: 'YU7', vehTab: 'delivery', vehEditMode: true });
        const row = document.querySelector('.vf-kv-opt[data-item-id="item-legacy44a"]');
        return { row: !!row, edit: !!row?.querySelector('.veh-edit-btn'), del: !!row?.querySelector('.veh-del-btn') };
      });
      assert(legacyUi.row && legacyUi.edit && legacyUi.del, `[ITEM44-CRUD] 历史 item-* 选装规则 reload 后缺少操作按钮: ${JSON.stringify(legacyUi)}`);
      await page.click('.vf-kv-opt[data-item-id="item-legacy44a"] .veh-edit-btn');
      await page.waitForSelector('#vehFixedForm');
      await page.fill('#vehFixedForm input[name="option"]', '历史手动选装项44-已改');
      await page.click('button[form="vehFixedForm"][type="submit"]');
      const legacyEdited = await page.evaluate(() => {
        const yu7 = vehRecordByName('YU7');
        return yu7.draft.optionRules.some(x => x.id === 'item-legacy44a' && x.option === '历史手动选装项44-已改') && yu7.optionRules.some(x => x.id === 'item-legacy44a' && x.option === '历史手动选装项44');
      });
      assert(legacyEdited, '[ITEM44-CRUD] 历史 item-* 编辑未写入草稿或污染线上');

      // 内置 opt-base 编辑 + 删除，含二次确认取消与确认
      await page.click('.vf-kv-opt[data-item-id="opt-base"] .veh-edit-btn');
      await page.waitForSelector('#vehFixedForm');
      await page.fill('#vehFixedForm textarea[name="impact"]', '内置选装影响已覆写44');
      await page.click('button[form="vehFixedForm"][type="submit"]');
      const baseEdited = await page.evaluate(() => {
        const yu7 = vehRecordByName('YU7');
        return buildOptionRules(yu7.draft).find(x => x.id === 'opt-base')?.impact === '内置选装影响已覆写44' && buildOptionRules(yu7).find(x => x.id === 'opt-base')?.impact !== '内置选装影响已覆写44';
      });
      assert(baseEdited, '[ITEM44-CRUD] 内置 opt-base 编辑未走草稿覆写');
      await page.click('.vf-kv-opt[data-item-id="opt-base"] .veh-del-btn');
      await page.waitForSelector('.veh-item-del-confirm');
      await page.click('.veh-item-del-confirm [data-a="close"]');
      const afterCancelDel = await page.evaluate(() => buildOptionRules(vehRecordByName('YU7').draft).some(x => x.id === 'opt-base'));
      assert(afterCancelDel, '[ITEM44-CRUD] 取消删除弹窗后 opt-base 不应被删除');
      await page.click('.vf-kv-opt[data-item-id="opt-base"] .veh-del-btn');
      await page.click('.veh-item-del-confirm [data-a="vehItemDelConfirm"]');
      const baseDelDiff = await page.evaluate(() => {
        const yu7 = vehRecordByName('YU7');
        const d = computeVehDiffs(yu7, yu7.draft);
        return { goneDraft: !buildOptionRules(yu7.draft).some(x => x.id === 'opt-base'), keptLive: buildOptionRules(yu7).some(x => x.id === 'opt-base'), delDiff: d.diffs.some(x => x.field.includes('删除选装规则') && x.field.includes('大尺寸轮毂') && x.newVal === '已删除'), diffLen: d.diffs.length };
      });
      assert(baseDelDiff.goneDraft && baseDelDiff.keptLive && baseDelDiff.delDiff, `[ITEM44-CRUD] opt-base 草稿删除/逆向 Diff 异常: ${JSON.stringify(baseDelDiff)}`);

      // EREV 车型 opt-erev 内置可编辑/删除
      const erevCheck = await page.evaluate(() => {
        const erev = db.vehicles.find(v => isErevVeh(v));
        if (!erev) return { skip: true };
        view.vehEditMode = true;
        nav('vehAdmin', { modelId: erev.name, vehTab: 'delivery', vehEditMode: true });
        const row = document.querySelector('.vf-kv-opt[data-item-id="opt-erev"]');
        const hasBtns = !!row?.querySelector('.veh-edit-btn') && !!row?.querySelector('.veh-del-btn');
        openVehFixedDrawer(erev.name, 'option_rule', 'opt-erev');
        const sv = saveVehFixedDrawer({ option: '增程车顶平台改', impact: '风阻影响微调44', mutex: '同步告知', locked: '0' });
        const editedOk = buildOptionRules(erev.draft).some(x => x.id === 'opt-erev' && x.option === '增程车顶平台改') && buildOptionRules(erev).some(x => x.id === 'opt-erev' && x.option !== '增程车顶平台改');
        const delOk = promptDeleteVehItem(erev.name + '|option_rule|opt-erev') && confirmDelVehItem(erev.name + '|option_rule|opt-erev') && !buildOptionRules(erev.draft).some(x => x.id === 'opt-erev');
        vehDiscardDraft(erev.name);
        return { skip: false, hasBtns, sv, editedOk, delOk };
      });
      assert(erevCheck.skip || (erevCheck.hasBtns && erevCheck.sv && erevCheck.editedOk && erevCheck.delOk), `[ITEM44-CRUD] 内置 opt-erev 改/删异常: ${JSON.stringify(erevCheck)}`);

      // 清空选装规则 -> 空态文案且不存在空 .vf-kv
      await page.evaluate(() => {
        nav('vehAdmin', { modelId: 'YU7', vehTab: 'delivery', vehEditMode: true });
        const yu7 = vehRecordByName('YU7');
        buildOptionRules(yu7.draft).slice().forEach(r => deleteVehListItem('YU7', 'option_rule', r.id));
        render(true);
      });
      const emptyState = await page.evaluate(() => {
        const yu7 = vehRecordByName('YU7');
        const emptyBox = document.querySelector('.veh-opt-empty');
        const emptyKv = [...document.querySelectorAll('.vf-kv')].some(el => !(el.innerText || '').trim());
        return { count: buildOptionRules(yu7.draft).length, txt: emptyBox?.innerText || '', emptyKv, liveKept: buildOptionRules(yu7).length > 0 };
      });
      assert(emptyState.count === 0 && emptyState.txt.includes('暂无选装影响规则') && emptyState.txt.includes('新增选装规则') && !emptyState.emptyKv && emptyState.liveKept, `[ITEM44-CRUD] 选装规则空态异常: ${JSON.stringify(emptyState)}`);
      await shot('opt_rules_empty_1440.png');
      pass('ITEM44-CRUD-OPT', '选装规则 or- 前缀、历史 item-* reload 改删、opt-base/opt-erev 内置覆写删除与空态提示');
    } catch (e) {
      fail('ITEM44-CRUD-OPT', '选装规则 CRUD 与空态', e.message);
    } finally {
      try { await page.evaluate(() => { closeModal(); const yu7 = vehRecordByName('YU7'); yu7.draft = null; yu7.optionRules = (yu7.optionRules || []).filter(x => x.id !== 'item-legacy44a'); save(); switchActor('hq'); }); } catch {}
    }

    // 2. P0-2 / P0-3 四类列表增改删、抽屉删除、Diff 精确与放弃恢复
    try {
      const kinds = [
        { kind: 'talk_track', tab: 'sell', builtId: 'obj-bi-0', arr: 'extraTalkTracks', newF: { cat: '核心卖点', q: '新增话术问题44', a: '新增话术口径44', trim: '全系' }, editF: { cat: '核心卖点', q: '新增话术问题44改', a: '新增话术口径44改', trim: '全系' }, biF: { cat: '竞品与选型', q: '内置话术改44', a: '内置话术回答改44', trim: '全系' }, biLbl: 'obj-bi-0' },
        { kind: 'option_rule', tab: 'delivery', builtId: 'opt-base', arr: 'optionRules', newF: { option: '选装测试件44', impact: '影响 15km', mutex: '无' }, editF: { option: '选装测试件44改', impact: '影响 18km', mutex: '互斥X' }, biF: { option: '内置轮毂规则改44', impact: '内置影响改44', mutex: '' } },
        { kind: 'service_guide', tab: 'service', builtId: 'svc-maint', arr: 'extraServiceGuides', newF: { k: '新增维保条目44', v: '维保内容44', st: '标配' }, editF: { k: '新增维保条目44改', v: '维保内容44改', st: '交付即用' }, biF: { k: '首保周期改44', v: '首保说明改44', st: '标配' } },
        { kind: 'redline', tab: 'delivery', builtId: 'rl-core', arr: 'extraRedlines', newF: { scene: '自定义红线44', text: '红线内容44', locked: '1' }, editF: { scene: '自定义红线44改', text: '红线内容44改', locked: '1' }, biF: { scene: '核心总红线改44', text: '总红线内容改44', locked: '1' } }
      ];
      for (const k of kinds) {
        const res = await page.evaluate((k) => {
          closeModal(); switchActor('hq');
          const yu7 = vehRecordByName('YU7'); yu7.draft = null;
          view.vehColdDismissed = true; view.vehMasterUnlocked = true;
          nav('vehAdmin', { modelId: 'YU7', vehTab: k.tab, vehEditMode: true });
          const liveBefore = JSON.stringify(cloneVehPayload(yu7));
          const metaArr = () => Array.isArray(yu7.draft[k.arr]) ? yu7.draft[k.arr] : [];
          // 新增自定义项（走抽屉打开+保存）
          openVehFixedDrawer('YU7', k.kind, '');
          const addOk = saveVehFixedDrawer(k.newF);
          const added = metaArr().find(x => x.q === k.newF.q || x.option === k.newF.option || x.k === k.newF.k || x.scene === k.newF.scene);
          const newVisible = findVehListItem(yu7.draft, k.kind, added.id);
          // 改自定义项
          openVehFixedDrawer('YU7', k.kind, added.id);
          const custEditOk = saveVehFixedDrawer(k.editF);
          const custEditedVisible = findVehListItem(yu7.draft, k.kind, added.id);
          // 改内置/默认项
          openVehFixedDrawer('YU7', k.kind, k.builtId);
          const biOpenOk = view.vehDrawer?.itemId === k.builtId;
          const biEditOk = saveVehFixedDrawer(k.biF);
          const biEditedVisible = findVehListItem(yu7.draft, k.kind, k.builtId);
          return { addOk, addedId: added.id, newInDraft: !!newVisible, newInLiveArr: (yu7[k.arr] || []).some(x => x.id === added.id), custEditOk, custEditedVisible: vehListItemTitle(k.kind, custEditedVisible), biOpenOk, biEditOk, biEditedVisible: vehListItemTitle(k.kind, biEditedVisible), liveKept: JSON.stringify(cloneVehPayload(yu7)) === liveBefore };
        }, k);
        assert(res.addOk && res.newInDraft && !res.newInLiveArr && res.custEditOk && res.biOpenOk && res.biEditOk && res.biEditedVisible && res.liveKept, `[ITEM44-CRUD] ${k.kind} 增改草稿隔离失败: ${JSON.stringify(res)}`);

        // 页面渲染中自定义项有编辑+删除按钮（非仅 id 前缀项）
        if (k.kind !== 'redline') {
          await page.click(`.veh-tab-btn[data-v="${k.tab}"]`);
          const uiBtns = await page.evaluate((id) => {
            const el = document.querySelector(`[data-item-id="${String(id)}"] .veh-del-btn`);
            return !!el;
          }, res.addedId);
          assert(uiBtns, `[ITEM44-CRUD] ${k.kind} 自定义项 DOM 缺少删除按钮`);
        }

        // 删除自定义项（用抽屉内「删除」按钮 -> 同一二次确认弹窗）
        await page.evaluate((arg) => { openVehFixedDrawer(arg.car, arg.kind, arg.id); }, { car: 'YU7', kind: k.kind, id: res.addedId });
        await page.waitForSelector('.veh-drawer-foot [data-a="vehFixedDrawerDel"]');
        await page.click('.veh-drawer-foot [data-a="vehFixedDrawerDel"]');
        await page.waitForSelector('.veh-item-del-confirm');
        const drawerClosedBehindModal = await page.evaluate(() => !document.querySelector('.veh-drawer'));
        await page.click('.veh-item-del-confirm [data-a="vehItemDelConfirm"]');
        const custGone = await page.evaluate((arg) => {
          const yu7 = vehRecordByName('YU7');
          return !findVehListItem(yu7.draft, arg.kind, arg.id) && yu7.draft[arg.arr].every(x => x.id !== arg.id);
        }, { kind: k.kind, arr: k.arr, id: res.addedId });
        assert(drawerClosedBehindModal && custGone, `[ITEM44-CRUD] ${k.kind} 抽屉删除按钮/二次确认失败`);

        // 删除内置项（页内确认），检查逆向 Diff
        const delRes = await page.evaluate((arg) => {
          promptDeleteVehItem(arg.car + '|' + arg.kind + '|' + arg.builtId);
          const modalOk = !!document.querySelector('.veh-item-del-confirm');
          const cOk = confirmDelVehItem(arg.car + '|' + arg.kind + '|' + arg.builtId);
          const yu7 = vehRecordByName('YU7');
          const diff = computeVehDiffs(yu7, yu7.draft).diffs;
          return { modalOk, cOk, draftMissing: !findVehListItem(yu7.draft, arg.kind, arg.builtId), liveStillThere: !!findVehListItem(yu7, arg.kind, arg.builtId), delDiff: diff.filter(x => x.newVal === '已删除'), diffTotal: diff.length, bannerTxt: document.querySelector('.veh-maint-banner')?.innerText || '' };
        }, { car: 'YU7', kind: k.kind, builtId: k.builtId });
        assert(delRes.modalOk && delRes.cOk && delRes.draftMissing && delRes.liveStillThere && delRes.delDiff.length >= 1 && delRes.delDiff.every(x => x.newVal === '已删除' && String(x.oldVal).length > 0), `[ITEM44-CRUD] ${k.kind} 内置删除或逆向 Diff 失败: ${JSON.stringify(delRes)}`);
        assert(delRes.bannerTxt.includes(`已有 ${delRes.diffTotal} 处未发布改动`), `[ITEM44-CRUD] ${k.kind} 吸顶 Diff 计数不一致: ${delRes.bannerTxt} vs ${delRes.diffTotal}`);

        if (k.kind === 'redline') {
          await page.evaluate(() => window.scrollTo(0, 0));
          await shot('redline_edit_del_1440.png');
        }

        // 查看 Diff 弹窗明细与行数一致
        await page.click('.veh-maint-banner [data-a="vehOpenDiff"]');
        const modalDiff = await page.evaluate((n) => ({ rows: document.querySelectorAll('.modal .veh-diff-tbl tbody tr').length, hasDel: (document.querySelector('.modal')?.innerText || '').includes('已删除') }), delRes.diffTotal);
        assert(modalDiff.rows === delRes.diffTotal && modalDiff.hasDel, `[ITEM44-CRUD] ${k.kind} Diff 弹窗行数/删除标记不符: ${JSON.stringify(modalDiff)} vs ${delRes.diffTotal}`);
        await page.click('.modal [data-a="close"]');

        // 放弃草稿 -> 重新进维护态 Diff===0 且全部默认恢复
        await page.click('.veh-maint-banner [data-a="vehDiscardDraft"]');
        const afterDiscard = await page.evaluate((arg) => {
          const yu7 = vehRecordByName('YU7');
          const draftNull = yu7.draft === null;
          const restored = !!findVehListItem(yu7, arg.kind, arg.builtId);
          nav('vehAdmin', { modelId: 'YU7', vehTab: arg.tab, vehEditMode: true });
          return { draftNull, restored, reDiff: computeVehDiffs(yu7, yu7.draft).diffs.length };
        }, { kind: k.kind, builtId: k.builtId, tab: k.tab });
        assert(afterDiscard.draftNull && afterDiscard.restored && afterDiscard.reDiff === 0, `[ITEM44-CRUD] ${k.kind} 放弃草稿恢复失败: ${JSON.stringify(afterDiscard)}`);
        await page.evaluate(() => { const yu7 = vehRecordByName('YU7'); yu7.draft = null; view.vehEditMode = false; save(); });
      }

      // 补充话术/维保维护态按钮截图（含右栏只读态无按钮校验）
      await page.evaluate(() => {
        nav('vehAdmin', { modelId: 'YU7', vehTab: 'sell', vehEditMode: true });
      });
      await page.locator('.vf-qa-acc').first().scrollIntoViewIfNeeded();
      await shot('talk_service_edit_del_1440.png');
      await page.click('.veh-tab-btn[data-v="service"]');
      await page.locator('.veh-svc-list').first().scrollIntoViewIfNeeded();
      await shot('service_edit_del_1440.png');

      // 阅读态与非运营角色不渲染操作按钮；+新增按钮在维护态原有显示规则不被破坏
      const readNoOps = await page.evaluate(() => {
        view.vehEditMode = false;
        nav('vehAdmin', { modelId: 'YU7', vehTab: 'sell', vehEditMode: false });
        const readSell = document.querySelectorAll('.veh-edit-btn,.veh-del-btn,.veh-text-edit-btn').length;
        switchActor('sales');
        view.vehEditMode = true;
        nav('vehAdmin', { modelId: 'YU7', vehTab: 'delivery', vehEditMode: true });
        const nonOwnerDelivery = document.querySelectorAll('.veh-edit-btn,.veh-del-btn,.veh-text-edit-btn').length;
        switchActor('hq');
        return { readSell, nonOwnerDelivery };
      });
      assert(readNoOps.readSell === 0 && readNoOps.nonOwnerDelivery === 0, `[ITEM44-CRUD] 阅读态/非运营渲染了编辑删除按钮: ${JSON.stringify(readNoOps)}`);
      pass('ITEM44-CRUD-LISTS', '话术/选装/维保/红线 4 类列表（含内置项）增改删、抽屉删除、正逆向 Diff 与放弃恢复');
    } catch (e) {
      fail('ITEM44-CRUD-LISTS', '四类列表 CRUD 与 Diff', e.message);
    } finally {
      try { await page.evaluate(() => { closeModal(); switchActor('hq'); const yu7 = vehRecordByName('YU7'); yu7.draft = null; view.vehEditMode = false; save(); }); } catch {}
    }

    // 3. P0-4 3 个只读块编辑/清空/Diff/放弃恢复
    try {
      await page.evaluate(() => {
        closeModal(); switchActor('hq');
        const yu7 = vehRecordByName('YU7'); yu7.draft = null; save();
        nav('vehAdmin', { modelId: 'YU7', vehTab: 'delivery', vehEditMode: true });
      });
      await page.click('.veh-td-list [data-field="redline"] [data-a="vehTextEdit"]');
      await page.waitForSelector('form[data-f="saveVehTextField"]');
      await page.fill('form[data-f="saveVehTextField"] textarea[name="text"]', '试驾红线维护态新口径44');
      await page.click('form[data-f="saveVehTextField"] button[type="submit"]');
      await page.click('.veh-td-list [data-field="routeTips"] [data-a="vehTextEdit"]');
      await page.fill('form[data-f="saveVehTextField"] textarea[name="text"]', '');
      await page.click('form[data-f="saveVehTextField"] button[type="submit"]');
      await page.click('.veh-policy-strip [data-a="vehTextEdit"]');
      await page.fill('form[data-f="saveVehTextField"] textarea[name="text"]', '当期商政权益提示44版');
      await page.click('form[data-f="saveVehTextField"] button[type="submit"]');
      const tdRes = await page.evaluate(() => {
        const yu7 = vehRecordByName('YU7');
        const d = computeVehDiffs(yu7, yu7.draft).diffs;
        return {
          redlineOk: yu7.draft.testdrive.redline === '试驾红线维护态新口径44' && yu7.testdrive.redline !== '试驾红线维护态新口径44',
          routeEmptyDraft: yu7.draft.testdrive.routeTips === '',
          routeEmptyUi: document.querySelector('.veh-td-list [data-field="routeTips"] .vf-kv-v')?.innerText === '待补充',
          policyUi: document.querySelector('.veh-policy-strip')?.innerText.includes('当期商政权益提示44版'),
          policyLive: yu7.sales.policyHint !== '当期商政权益提示44版',
          diffsOk: d.some(x => x.field === '试驾安全合规红线' && x.newVal === '试驾红线维护态新口径44') && d.some(x => x.field === '推荐试驾路线提示') && d.some(x => x.field === '当期商政提示' && x.newVal === '当期商政权益提示44版')
        };
      });
      assert(tdRes.redlineOk && tdRes.routeEmptyDraft && tdRes.routeEmptyUi && tdRes.policyUi && tdRes.policyLive && tdRes.diffsOk, `[ITEM44-CRUD] 试驾/商政编辑清空 Diff 异常: ${JSON.stringify(tdRes)}`);
      await page.evaluate(() => { document.querySelector('.veh-td-list')?.scrollIntoView({ block: 'center' }); window.scrollBy(0, -180); });
      await shot('testdrive_policy_edit_1440.png');

      // policyHint 清空为 暂无当期商政提示 + highlights 编辑/清空
      await page.click('.veh-policy-strip [data-a="vehTextEdit"]');
      await page.fill('form[data-f="saveVehTextField"] textarea[name="text"]', '');
      await page.click('form[data-f="saveVehTextField"] button[type="submit"]');
      await page.click('.veh-tab-btn[data-v="sell"]');
      await page.click('.veh-highlights-box [data-a="vehTextEdit"]');
      await page.fill('form[data-f="saveVehTextField"] textarea[name="text"]', '主口径新文案44');
      await page.click('form[data-f="saveVehTextField"] button[type="submit"]');
      const hlOk1 = await page.evaluate(() => document.querySelector('.veh-highlights-box')?.innerText.includes('主口径新文案44') && vehRecordByName('YU7').sales.highlights !== '主口径新文案44');
      await page.click('.veh-highlights-box [data-a="vehTextEdit"]');
      await page.fill('form[data-f="saveVehTextField"] textarea[name="text"]', '');
      await page.click('form[data-f="saveVehTextField"] button[type="submit"]');
      const clearRes = await page.evaluate(() => {
        const yu7 = vehRecordByName('YU7');
        const policyTxt = document.querySelector('.veh-policy-strip')?.innerText || '';
        const hlTxt = document.querySelector('.veh-highlights-box')?.innerText || '';
        const diffs = computeVehDiffs(yu7, yu7.draft).diffs;
        return { policyEmptyTxt: policyTxt.includes('暂无当期商政提示'), hlEmptyTxt: hlTxt.includes('待补充'), hasPolicyDiff: diffs.some(x => x.field === '当期商政提示' && x.newVal === '（空）'), hasHlDiff: diffs.some(x => x.field === '核心卖点主口径' && x.newVal === '（空）') };
      });
      assert(hlOk1 && clearRes.policyEmptyTxt && clearRes.hlEmptyTxt && clearRes.hasPolicyDiff && clearRes.hasHlDiff, `[ITEM44-CRUD] 商政/主口径清空与 Diff 异常: ${JSON.stringify(clearRes)}`);
      await page.evaluate(() => { view.vehTab = 'sell'; render(true); });
      await page.click('.veh-maint-banner [data-a="vehDiscardDraft"]');
      const textRestored = await page.evaluate(() => {
        const yu7 = vehRecordByName('YU7');
        view.vehEditMode = true;
        nav('vehAdmin', { modelId: 'YU7', vehTab: 'delivery', vehEditMode: true });
        return yu7.draft.testdrive.redline !== '试驾红线维护态新口径44' && computeVehDiffs(yu7, yu7.draft).diffs.length === 0;
      });
      assert(textRestored, '[ITEM44-CRUD] 3 个文本块放弃草稿未恢复');
      await page.evaluate(() => { view.vehEditMode = false; save(); });
      pass('ITEM44-CRUD-TEXT', '试驾合规 3 字段、当期商政、核心卖点主口径维护编辑/清空/空态/Diff/放弃恢复');
    } catch (e) {
      fail('ITEM44-CRUD-TEXT', '只读块维护编辑', e.message);
    } finally {
      try { await page.evaluate(() => { closeModal(); switchActor('hq'); const yu7 = vehRecordByName('YU7'); yu7.draft = null; view.vehEditMode = false; save(); }); } catch {}
    }

    // 4. P1-2 版型重命名 + P1-3 Tab 6 管理入口与返回
    try {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.evaluate(() => {
        closeModal(); switchActor('hq');
        const yu7 = vehRecordByName('YU7'); yu7.draft = null; save();
        nav('vehAdmin', { modelId: 'YU7', vehTab: 'spec', vehEditMode: true });
      });
      const pre = await page.evaluate(() => {
        const yu7 = vehRecordByName('YU7'), d = yu7.draft;
        const t0 = d.trims[0].trim, t1 = d.trims[1].trim;
        d.anchorTrim = t0;
        d.customSpecRows.push({ id: 'csr_item44_ren', label: '改名迁移测试行', vals: { [t0]: '专属值甲' }, states: { [t0]: '标配' } });
        d.customFields.push({ id: 'cf_item44_ren', key: 'cf_item44_ren', label: '改名迁移测试字段', value: '默', trimVals: { [t0]: '版型值乙' }, trimValsSt: { [t0]: '选装' } });
        d.fieldScopeSavedVals = { ...(d.fieldScopeSavedVals || {}), rowTest: { [t0]: '备份丙' } };
        d.reviewFlags['trim:' + t0] = 'ai';
        const rejEmpty = vehRenameTrim('YU7', t0, '   ') === false;
        const rejDup = vehRenameTrim('YU7', t0, t1) === false;
        const unchanged = d.trims[0].trim === t0;
        return { t0, t1, rejEmpty, rejDup, unchanged };
      });
      assert(pre.rejEmpty && pre.rejDup && pre.unchanged, `[ITEM44-CRUD] 版型改名非空/重名校验失败: ${JSON.stringify(pre)}`);
      const newTrimName = pre.t0 + '·焕新44';
      await page.click(`th.vtm-head-col[data-trim="${String(pre.t0)}"] [data-a="vehRenameTrimModal"]`);
      await page.waitForSelector('form[data-f="saveVehTrimRename"]');
      await page.fill('form[data-f="saveVehTrimRename"] input[name="newName"]', newTrimName);
      await shot('trim_rename_modal_1440.png');
      await page.click('form[data-f="saveVehTrimRename"] button[type="submit"]');
      const renCheck = await page.evaluate((arg) => {
        const yu7 = vehRecordByName('YU7'), d = yu7.draft;
        const csr = d.customSpecRows.find(r => r.id === 'csr_item44_ren'), cf = d.customFields.find(c => c.id === 'cf_item44_ren');
        const migrated = d.trims.some(t => t.trim === arg.newName) && !d.trims.some(t => t.trim === arg.t0)
          && d.anchorTrim === arg.newName && csr.vals[arg.newName] === '专属值甲' && csr.vals[arg.t0] === undefined && csr.states[arg.newName] === '标配'
          && cf.trimVals[arg.newName] === '版型值乙' && cf.trimVals[arg.t0] === undefined && cf.trimValsSt[arg.newName] === '选装'
          && d.fieldScopeSavedVals.rowTest[arg.newName] === '备份丙' && d.reviewFlags['trim:' + arg.newName] === 'ai' && !d.reviewFlags['trim:' + arg.t0];
        // 连续二次改名，确认 _trimRenamePairs 归并
        vehRenameTrim('YU7', arg.newName, arg.newName + 'B');
        const finalName = arg.newName + 'B';
        const diff = computeVehDiffs(yu7, d).diffs;
        const renDiffs = diff.filter(x => String(x.field).includes('版型重命名'));
        const noSpuriousDel = !diff.some(x => String(x.field).startsWith('删除版型 · ') || String(x.field).startsWith('新增版型 · '));
        view.cmpBar = [{ model: 'YU7', trim: arg.t0 }];
        commitVehRelease(yu7, { targetV: '8.44', level: 'minor', note: '改名测试发布', diffs: diff });
        const cmpSynced = view.cmpBar.some(it => it.model === 'YU7' && it.trim === finalName);
        return { migrated, finalTrimInLive: yu7.trims.some(t => t.trim === finalName), renDiffCount: renDiffs.length, renOldNew: renDiffs.map(x => [x.oldVal, x.newVal]), noSpuriousDel, cmpSynced };
      }, { t0: pre.t0, newName: newTrimName });
      assert(renCheck.migrated && renCheck.renDiffCount === 1 && renCheck.renOldNew[0][0] === pre.t0 && renCheck.noSpuriousDel && renCheck.cmpSynced && renCheck.finalTrimInLive, `[ITEM44-CRUD] 版型改名迁移/Diff/发布 cmpBar 同步异常: ${JSON.stringify(renCheck)}`);
      // 恢复 YU7 live 原名（从 localStorage 备份中还原该车型）后继续测放弃草稿恢复
      const trimDiscard = await page.evaluate(() => {
        const yu7 = vehRecordByName('YU7');
        yu7.draft = null;
        nav('vehAdmin', { modelId: 'YU7', vehTab: 'spec', vehEditMode: true });
        const d = yu7.draft, orig = d.trims[0].trim;
        d.customSpecRows.push({ id: 'csr_item44_disc', label: '放弃恢复行', vals: { [orig]: '原值保留44' }, states: {} });
        vehRenameTrim('YU7', orig, '临时改名应回滚44');
        view.vehEditMode = true; render(true);
        vehDiscardDraft('YU7');
        nav('vehAdmin', { modelId: 'YU7', vehTab: 'spec', vehEditMode: true });
        return { nameBack: yu7.draft.trims[0].trim === orig, origLive: yu7.trims[0].trim === orig, rowClean: !yu7.draft.customSpecRows.some(r => r.id === 'csr_item44_disc'), diffZero: computeVehDiffs(yu7, yu7.draft).diffs.length === 0 };
      });
      assert(trimDiscard.nameBack && trimDiscard.origLive && trimDiscard.rowClean && trimDiscard.diffZero, `[ITEM44-CRUD] 改名放弃草稿未恢复: ${JSON.stringify(trimDiscard)}`);
      await page.evaluate(() => { const yu7 = vehRecordByName('YU7'); yu7.draft = null; view.vehEditMode = false; view.cmpBar = []; save(); });

      // Tab 6 管理入口（有竞品仍显示）+ 返回原车 Tab 6
      await page.evaluate(() => { nav('vehAdmin', { modelId: 'YU7', vehTab: 'comp', vehEditMode: false }); });
      const tab6Entry = await page.evaluate(() => {
        const bar = document.querySelector('.veh-tab6-mgr-bar');
        return { bar: !!bar, manage: !!bar?.querySelector('[data-a="vehCompManage"]'), add: !!bar?.querySelector('[data-a="vehCompAddFor"]') };
      });
      assert(tab6Entry.bar && tab6Entry.manage && tab6Entry.add, `[ITEM44-CRUD] Tab 6 已有竞品时缺少管理入口: ${JSON.stringify(tab6Entry)}`);
      await shot('tab6_entry_1440.png');
      await page.click('.veh-tab6-mgr-bar [data-a="vehCompManage"]');
      const inCmpAdmin = await page.evaluate(() => ({ p: view.p, tab: view.vehAdminTab, mid: view.modelId, backBtn: !!document.querySelector('[data-a="vehCompBackTab6"]') }));
      assert(inCmpAdmin.p === 'vehAdmin' && inCmpAdmin.tab === 'comp' && !inCmpAdmin.mid && inCmpAdmin.backBtn, `[ITEM44-CRUD] Tab 6 跳转竞品后台未保留上下文: ${JSON.stringify(inCmpAdmin)}`);
      await shot('tab6_cmp_manage_1440.png');
      await page.click('[data-a="vehCompBackTab6"]');
      const backTab6 = await page.evaluate(() => ({ p: view.p, mid: view.modelId, tab: view.vehTab, active: document.querySelector('.veh-tab-btn.active')?.dataset.v }));
      assert(backTab6.p === 'vehAdmin' && backTab6.mid === 'YU7' && backTab6.tab === 'comp' && backTab6.active === 'comp', `[ITEM44-CRUD] 竞品后台返回未回到原车 Tab 6: ${JSON.stringify(backTab6)}`);
      await page.click('.veh-tab6-mgr-bar [data-a="vehCompAddFor"]');
      const inCmpEdit = await page.evaluate(() => ({ p: view.p, targets: compModalState?.targetVehicles }));
      assert(inCmpEdit.p === 'cmpEdit' && inCmpEdit.targets?.includes('YU7'), `[ITEM44-CRUD] 从 Tab 6 新增竞品未预填来源车型: ${JSON.stringify(inCmpEdit)}`);
      await page.click('.cmp-page-back [data-a="cmpBackToAdmin"]');
      const backFromEdit = await page.evaluate(() => ({ p: view.p, mid: view.modelId, tab: view.vehTab }));
      assert(backFromEdit.p === 'vehAdmin' && backFromEdit.mid === 'YU7' && backFromEdit.tab === 'comp', `[ITEM44-CRUD] 竞品编辑页返回未回到原车 Tab 6: ${JSON.stringify(backFromEdit)}`);
      pass('ITEM44-CRUD-TRIM-TAB6', '版型改名全量 trim 键迁移/Diff/cmpBar/放弃恢复 + Tab 6 常驻管理入口与上下文往返');
    } catch (e) {
      fail('ITEM44-CRUD-TRIM-TAB6', '版型改名与 Tab 6 入口', e.message);
    } finally {
      try { await page.evaluate(() => { closeModal(); compModalState = null; switchActor('hq'); view.vehEditMode = false; }); } catch {}
    }

    // 5. P1-1 竞品/ROI UI 二次确认 + P1-4 讲师/资源/已取消排期/KP 删除 + P1-5 L3 防撞名
    try {
      await page.setViewportSize({ width: 1440, height: 900 });
      // 竞品 cmpAdmin 删除按钮弹窗
      await page.evaluate(() => { closeModal(); switchActor('hq'); nav('vehAdmin', { vehAdminTab: 'comp', modelId: '' }); });
      const compTargetId = await page.evaluate(() => allCompetitors()[0]?.id);
      await page.click(`[data-a="compDelete"][data-v="${String(compTargetId)}"]`);
      await page.waitForSelector('.modal .comp-del-confirm');
      const compPrev = await page.evaluate(() => document.querySelector('.comp-del-confirm')?.innerText || '');
      assert(compPrev.includes('引用') && compPrev.includes('影响'), '[ITEM44-CRUD] 竞品删除确认缺少影响说明');
      await shot('comp_del_confirm_1440.png');
      await page.click('.comp-del-confirm [data-a="close"]');
      const compKeptAfterCancel = await page.evaluate((id) => allCompetitors().some(c => c.id === id), compTargetId);
      assert(compKeptAfterCancel, '[ITEM44-CRUD] 竞品取消删除后仍被删除');
      await page.click(`[data-a="compDelete"][data-v="${String(compTargetId)}"]`);
      await page.click('.comp-del-confirm [data-a="compDeleteConfirm"]');
      const compGoneAfterOk = await page.evaluate((id) => !allCompetitors().some(c => c.id === id), compTargetId);
      assert(compGoneAfterOk, '[ITEM44-CRUD] 竞品确认删除未生效');

      // ROI 示例指标删除按钮弹窗
      await page.evaluate(() => { closeModal(); switchActor('hq'); nav('stats', { statSub: 'roi', roiTab: 'slots' }); });
      const slotId = await page.evaluate(() => db.roiSlots[0]?.id);
      await page.click(`[data-a="roiDelSlot"][data-v="${String(slotId)}"]`);
      await page.waitForSelector('.modal .roi-slot-del-confirm');
      await page.click('.roi-slot-del-confirm [data-a="close"]');
      const slotKept = await page.evaluate((id) => db.roiSlots.some(s => s.id === id), slotId);
      assert(slotKept, '[ITEM44-CRUD] ROI 取消删除后仍被删除');
      await page.click(`[data-a="roiDelSlot"][data-v="${String(slotId)}"]`);
      await page.click('.roi-slot-del-confirm [data-a="roiDelSlotConfirm"]');
      const slotGone = await page.evaluate((id) => !db.roiSlots.some(s => s.id === id), slotId);
      assert(slotGone, '[ITEM44-CRUD] ROI 确认删除未生效');

      // 讲师 / 资源 / 已取消排期（含误建）安全删除
      await page.evaluate(() => {
        closeModal(); switchActor('hq');
        nav('projects', { sub: 'resources', resTab: 'lecturers', lecRegion: '全部', lecStatus: '全部', lecQ: '' });
      });
      const ids44 = await page.evaluate(() => {
        saveLecturer({ id: '', name: 'Item44测试讲师', level: '大区认证内训师', region: '华东', store: '上海静安体验店', courses: '测试课', kps: [] }, null);
        const lec = db.lecturers.find(l => l.name === 'Item44测试讲师');
        saveResource({ id: '', name: 'Item44测试教室', kind: 'classroom', plateOrCode: 'T44', capacity: '20人', region: '华东', store: '上海静安体验店', status: '可用' });
        const res = db.resources.find(r => r.name === 'Item44测试教室');
        saveSchedule({ id: '', title: 'Item44关联测试排期', startDate: '2026-12-20', endDate: '2026-12-21', lecturerId: lec.id, resourceIds: [res.id], store: '上海静安体验店', region: '华东', status: '计划中' }, null);
        const sch = db.trainingSchedules.find(s => s.title === 'Item44关联测试排期');
        // 再建一个误建排期用于软取消后物理删除
        saveSchedule({ id: '', title: 'Item44误建排期', startDate: '2026-12-22', endDate: '2026-12-23', lecturerId: lec.id, resourceIds: [res.id], store: '上海静安体验店', region: '华东', status: '计划中' }, null);
        const sch2 = db.trainingSchedules.find(s => s.title === 'Item44误建排期');
        cancelSchedule(sch2.id);
        return { lecId: lec.id, resId: res.id, schId: sch.id, sch2Id: sch2.id };
      });
      await page.evaluate((id) => {
        nav('projects', { sub: 'resources', resTab: 'lecturers', lecRegion: '全部', lecStatus: '全部', lecQ: '' });
      }, ids44.lecId);
      await page.click(`[data-a="lecDelete"][data-v="${String(ids44.lecId)}"]`);
      await page.waitForSelector('.modal .lec-del-confirm');
      const lecPrevTxt = await page.evaluate(() => document.querySelector('.lec-del-confirm')?.innerText || '');
      assert(lecPrevTxt.includes('Item44关联测试排期') && lecPrevTxt.includes('未取消'), '[ITEM44-CRUD] 讲师删除确认未展示关联排期影响');
      await shot('admin_del_confirm_1440.png');
      await page.click('.lec-del-confirm [data-a="close"]');
      const lecKeptCancel = await page.evaluate((id) => db.lecturers.some(l => l.id === id), ids44.lecId);
      assert(lecKeptCancel, '[ITEM44-CRUD] 讲师取消删除未保留');
      await page.click(`[data-a="lecDelete"][data-v="${String(ids44.lecId)}"]`);
      await page.click('.lec-del-confirm [data-a="lecDelConfirm"]');
      const lecAfter = await page.evaluate((arg) => {
        const sch = db.trainingSchedules.find(s => s.id === arg.schId);
        return { lecGone: !db.lecturers.some(l => l.id === arg.lecId), schAutoCancelled: sch?.status === '已取消' && sch?.lecturerId === '' };
      }, ids44);
      assert(lecAfter.lecGone && lecAfter.schAutoCancelled, `[ITEM44-CRUD] 讲师删除后引用未安全处理: ${JSON.stringify(lecAfter)}`);

      await page.click('[data-a="resTab"][data-v="resources"]');
      await page.click(`[data-a="resDelete"][data-v="${String(ids44.resId)}"]`);
      await page.waitForSelector('.modal .res-del-confirm');
      await page.click('.res-del-confirm [data-a="resDelConfirm"]');
      const resAfter = await page.evaluate((arg) => {
        const sch = db.trainingSchedules.find(s => s.id === arg.schId);
        return { resGone: !db.resources.some(r => r.id === arg.resId), refsClean: !(sch.resourceIds || []).includes(arg.resId) };
      }, ids44);
      assert(resAfter.resGone && resAfter.refsClean, `[ITEM44-CRUD] 资源删除后引用未清理: ${JSON.stringify(resAfter)}`);

      await page.click('[data-a="resTab"][data-v="plan"]');
      await page.evaluate(() => { view.planRegion = '全部'; view.planStatus = '全部'; view.planQ = ''; render(true); });
      await page.click(`[data-a="planDelSchedule"][data-v="${String(ids44.sch2Id)}"]`);
      await page.waitForSelector('.modal .sch-del-confirm');
      await page.click('.sch-del-confirm [data-a="planDelScheduleConfirm"]');
      const sch2Gone = await page.evaluate((id) => !db.trainingSchedules.some(s => s.id === id), ids44.sch2Id);
      assert(sch2Gone, '[ITEM44-CRUD] 已取消排期物理删除失败');
      // 剩余关联排期 schId 也已自动取消 -> 也有物理删除按钮；软取消按钮仍在非取消排期上
      const softCancelKept = await page.evaluate(() => db.trainingSchedules.some(s => s.status !== '已取消'));
      assert(softCancelKept, '[ITEM44-CRUD] 非取消排期仍存在，软取消流转应保留');

      // KP 删除：新建临时 KP 并挂载多类引用，弹窗预览明细，确认后清理零悬挂
      await page.evaluate(() => {
        closeModal(); switchActor('hq');
        addKp({ name: 'Item44临时测试KP', domain: '产品与人车家生态', owner: '产品营销部', passScore: 80, subPoints: '' });
        const k = db.kps.find(x => x.name === 'Item44临时测试KP');
        window.__item44TempKpId = k.id;
        db.docs[0].kps = [...new Set([...(db.docs[0].kps || []), k.id])];
        const q = db.diagQuestions[0]; if (q) { q.kps = [...new Set([...(q.kps || []), k.id])]; }
        const prj = db.projects[0]; if (prj) prj.kps = [...new Set([...(prj.kps || []), k.id])];
        const lec = db.lecturers[0]; if (lec) lec.kps = [...new Set([...(lec.kps || []), k.id])];
        save();
        nav('kp', { kpId: k.id });
      });
      await page.click(`[data-a="delKpModal"][data-v="${String(await page.evaluate(() => window.__item44TempKpId))}"]`);
      await page.waitForSelector('.modal .kp-del-confirm');
      const kpPrevTxt = await page.evaluate(() => document.querySelector('.kp-del-confirm')?.innerText || '');
      assert(kpPrevTxt.includes('知识文档') && kpPrevTxt.includes('学习项目'), `[ITEM44-CRUD] KP 删除确认缺少引用明细: ${kpPrevTxt.slice(0, 200)}`);
      await shot('kp_del_confirm_1440.png');
      await page.click('.kp-del-confirm [data-a="close"]');
      const kpKeptCancel = await page.evaluate(() => db.kps.some(k => k.id === window.__item44TempKpId));
      assert(kpKeptCancel, '[ITEM44-CRUD] KP 取消删除后仍存在');
      await page.click(`[data-a="delKpModal"][data-v="${String(await page.evaluate(() => window.__item44TempKpId))}"]`);
      await page.click('.kp-del-confirm [data-a="kpDelConfirm"]');
      const kpAfter = await page.evaluate(() => {
        const kid = window.__item44TempKpId;
        const qRef = db.diagQuestions.some(q => q.kp === kid || (q.kps || []).includes(kid));
        return {
          gone: !db.kps.some(k => k.id === kid),
          noDocRef: !db.docs.some(a => (a.kps || []).includes(kid) || a.kp === kid),
          noQRef: !qRef,
          noProjRef: !db.projects.some(p => (p.kps || []).includes(kid)),
          noLecRef: !db.lecturers.some(l => (l.kps || []).includes(kid))
        };
      });
      assert(kpAfter.gone && kpAfter.noDocRef && kpAfter.noQRef && kpAfter.noProjRef && kpAfter.noLecRef, `[ITEM44-CRUD] KP 删除或引用清理失败: ${JSON.stringify(kpAfter)}`);

      // L3 改名与可见「中台同步 / 车型模板」同名拦截（含 saveL3RowMeta 别名）
      const l3Col = await page.evaluate(() => {
        switchActor('hq');
        const yu7 = vehRecordByName('YU7'); yu7.draft = null;
        view.vehEditMode = true; view.vehColdDismissed = true;
        nav('vehAdmin', { modelId: 'YU7', vehTab: 'spec', vehEditMode: true });
        const d = yu7.draft;
        const l3 = (d.customFields || [])[0] || (d.customSpecRows || [])[0];
        const rowKey = d.customFields?.length ? 'l3cf:' + d.customFields[0].id : 'custom:' + d.customSpecRows[0].id;
        const defs = collectUnifiedVehicleRowDefs(d);
        const l1Name = defs.l1[0].label || defs.l1[0].k;
        const l2Name = defs.l2[0].label || defs.l2[0].k;
        const before = JSON.stringify(d.customFields) + JSON.stringify(d.customSpecRows);
        const r1 = saveL3RowEdit({ carName: 'YU7', rowKey, label: l1Name });
        const toast1 = document.getElementById('toast')?.textContent || '';
        const r2 = saveL3RowMeta({ carName: 'YU7', rowKey, label: l2Name });
        const toast2 = document.getElementById('toast')?.textContent || '';
        const after = JSON.stringify(d.customFields) + JSON.stringify(d.customSpecRows);
        const uniqueOk = saveL3RowEdit({ carName: 'YU7', rowKey, label: '本车专属防撞测试名44' });
        vehDiscardDraft('YU7');
        return { r1, r2, toast1, toast2, noMutate: before === after, uniqueOk };
      });
      assert(l3Col.r1 === false && l3Col.r2 === false && l3Col.toast1.includes('已存在同名参数') && l3Col.toast2.includes('已存在同名参数') && l3Col.noMutate && l3Col.uniqueOk, `[ITEM44-CRUD] L3 防撞名校验失败: ${JSON.stringify(l3Col)}`);

      // 全新加载初始种子契约校验（独立无缓存 context，不动主页面状态）
      const fresh = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const fp = await fresh.newPage();
      await fp.goto('file://' + path.resolve(__dirname, '../../知擎汽车知识库.html'));
      await fp.waitForSelector('header');
      const freshSeed = await fp.evaluate(() => ({ kps: db.kps.length, p03: db.kps.some(k => k.id === 'KP-P03'), sv: db.schemaVersion, stores: DEFAULT_STORES.length, people: people.length, train: TOP_MODULES.find(m => m.id === 'train')?.items.length, classesStr: db.projects.every(p => Array.isArray(p.classes) && p.classes.every(c => typeof c === 'string')) }));
      await fresh.close();
      assert(freshSeed.kps === 32 && !freshSeed.p03 && freshSeed.sv === 8 && freshSeed.stores === 7 && freshSeed.people === 12 && freshSeed.train === 6 && freshSeed.classesStr, `[ITEM44-CRUD] 全新加载初始种子/受保护契约异常: ${JSON.stringify(freshSeed)}`);
      pass('ITEM44-CRUD-ADMINDEL', '竞品/ROI 二次确认 + 讲师/资源/排期/KP 影响预览安全删除 + L3 防撞名 + 种子契约');
    } catch (e) {
      fail('ITEM44-CRUD-ADMINDEL', '后台删除与防撞名', e.message);
    } finally {
      try { await page.evaluate(() => { closeModal(); switchActor('hq'); }); } catch {}
    }

    // 6. RBAC 直调 + XSS + 去黑话 + Item 42 吸顶回归 + 三视口零溢出零报错
    try {
      await page.setViewportSize({ width: 1440, height: 900 });
      // RBAC 直调全部新增/修改写函数 false 且零写库
      const rbac = await page.evaluate(() => {
        closeModal(); switchActor('hq');
        const yu7 = vehRecordByName('YU7'); yu7.draft = null; save();
        const compId = allCompetitors()[0].id, roiId = db.roiSlots[0].id;
        const lec = db.lecturers.find(l => l.region !== '华东') || db.lecturers[0];
        const res = db.resources.find(r => r.region !== '华东') || db.resources[0];
        const sch = db.trainingSchedules.find(s => s.region !== '华东') || db.trainingSchedules[0];
        const rolesToTest = ['sales', 'manager', 'regional', 'delivery', 'parts'];
        const bad = [];
        for (const r of rolesToTest) {
          switchActor(r);
          view.vehEditMode = true;
          const snap = JSON.stringify(db.vehicles);
          const snapKps = db.kps.length;
          view.vehDrawer = { mode: 'fixed', carName: 'YU7', kind: 'option_rule', itemId: '' };
          const calls = [
            ['saveVehFixedDrawer', () => saveVehFixedDrawer({ option: 'hack', impact: 'x' })],
            ['openVehFixedDrawer', () => openVehFixedDrawer('YU7', 'option_rule', '')],
            ['deleteVehListItem', () => deleteVehListItem('YU7', 'option_rule', 'opt-base')],
            ['promptDeleteVehItem', () => promptDeleteVehItem('YU7|option_rule|opt-base')],
            ['confirmDelVehItem', () => confirmDelVehItem('YU7|option_rule|opt-base')],
            ['openVehTextEditModal', () => openVehTextEditModal('YU7|sales|highlights')],
            ['saveVehTextField', () => saveVehTextField({ carName: 'YU7', group: 'sales', field: 'highlights', text: 'hack' })],
            ['vehRenameTrim', () => vehRenameTrim('YU7', yu7.trims[0].trim, 'hackTrim44')],
            ['saveVehTrimRename', () => saveVehTrimRename({ carName: 'YU7', oldName: yu7.trims[0].trim, newName: 'hackTrim44' })],
            ['saveL3RowEdit', () => saveL3RowEdit({ carName: 'YU7', rowKey: 'custom:nonexistent', label: 'hack' })],
            ['saveL3RowMeta', () => saveL3RowMeta({ carName: 'YU7', rowKey: 'custom:nonexistent', label: 'hack' })],
            ['deleteCompetitor', () => deleteCompetitor(compId)],
            ['promptDeleteCompetitor', () => promptDeleteCompetitor(compId)],
            ['confirmDeleteCompetitor', () => confirmDeleteCompetitor(compId)],
            ['deleteRoiSlot', () => deleteRoiSlot(roiId)],
            ['promptDeleteRoiSlot', () => promptDeleteRoiSlot(roiId)],
            ['confirmDeleteRoiSlot', () => confirmDeleteRoiSlot(roiId)],
            ['deleteKp', () => deleteKp('KP-P01')],
            ['delKpModal', () => delKpModal('KP-P01')],
            ['confirmDeleteKp', () => confirmDeleteKp('KP-P01')]
          ];
          if (r !== 'regional') {
            calls.push(['deleteLecturer', () => deleteLecturer(db.lecturers[0].id)], ['deleteResource', () => deleteResource(db.resources[0].id)], ['deleteSchedule', () => deleteSchedule(db.trainingSchedules[0].id)], ['promptDeleteLecturer', () => promptDeleteLecturer(db.lecturers[0].id)]);
          } else {
            if (lec && lec.region !== '华东') calls.push(['regCrossLec', () => deleteLecturer(lec.id)], ['regCrossLecPrompt', () => promptDeleteLecturer(lec.id)]);
            if (res && res.region !== '华东') calls.push(['regCrossRes', () => deleteResource(res.id)]);
            if (sch && sch.region !== '华东') calls.push(['regCrossSch', () => deleteSchedule(sch.id)]);
          }
          for (const [name, fn] of calls) { try { if (fn() !== false) bad.push(`${r}:${name}`); } catch (err) { bad.push(`${r}:${name}:throw:${err.message}`); } }
          if (JSON.stringify(db.vehicles) !== snap || db.kps.length !== snapKps || document.querySelector('.modal')) bad.push(`${r}:mutatedOrModal`);
          view.vehDrawer = null; closeModal();
          // UI 按钮隐藏检查
          for (const tb of ['sell', 'delivery', 'service', 'comp']) {
            view.vehEditMode = true;
            nav('vehAdmin', { modelId: 'YU7', vehTab: tb, vehEditMode: true });
            if (document.querySelectorAll('.veh-edit-btn,.veh-del-btn,.veh-text-edit-btn,.veh-tab6-mgr-bar').length) bad.push(`${r}:uiBtnVisible:${tb}`);
          }
        }
        // 未知内部角色字符串 trainer 同样直调 false
        switchActor('hq'); db.actor = 'trainer';
        if (saveVehTextField({ carName: 'YU7', group: 'sales', field: 'highlights', text: 'x' }) !== false || deleteKp('KP-P01') !== false || deleteLecturer(db.lecturers[0].id) !== false || deleteRoiSlot(roiId) !== false) bad.push('trainer:notBlocked');
        db.actor = 'hq'; switchActor('hq');
        return { bad };
      });
      assert(rbac.bad.length === 0, `[ITEM44-CRUD] RBAC 直调/UI 拦截失败: ${JSON.stringify(rbac.bad)}`);

      // XSS：注入各编辑字段、确认弹窗、Diff、改名、抽屉、KP/竞品预览
      const xssPayload = '<img src=x onerror=window.__xss=1>';
      const xssCheck = await page.evaluate((xss) => {
        switchActor('hq'); closeModal();
        const yu7 = vehRecordByName('YU7'); yu7.draft = null;
        view.vehEditMode = true;
        nav('vehAdmin', { modelId: 'YU7', vehTab: 'delivery', vehEditMode: true });
        openVehFixedDrawer('YU7', 'option_rule', '');
        saveVehFixedDrawer({ option: xss, impact: xss, mutex: xss, locked: '0' });
        openVehFixedDrawer('YU7', 'talk_track', '');
        saveVehFixedDrawer({ q: xss, a: xss, cat: '核心卖点', trim: '全系' });
        openVehFixedDrawer('YU7', 'redline', '');
        saveVehFixedDrawer({ scene: xss, text: xss, locked: '1' });
        openVehFixedDrawer('YU7', 'service_guide', '');
        saveVehFixedDrawer({ k: xss, v: xss, st: '标配' });
        saveVehTextField({ carName: 'YU7', group: 'testdrive', field: 'redline', text: xss });
        saveVehTextField({ carName: 'YU7', group: 'sales', field: 'policyHint', text: xss });
        saveVehTextField({ carName: 'YU7', group: 'sales', field: 'highlights', text: xss });
        const xId = yu7.draft.optionRules.find(r => r.option === xss).id;
        // 编辑抽屉回填
        openVehFixedDrawer('YU7', 'option_rule', xId);
        const drawerImgs = document.querySelectorAll('.veh-drawer img[src="x"]').length;
        // 抽屉内删除确认预览
        promptDeleteVehItem('YU7', 'option_rule', xId);
        const confirmImgs = document.querySelectorAll('.modal img[src="x"]').length;
        const confirmTxtHasRaw = (document.querySelector('.modal')?.innerText || '').includes('<img src=x');
        closeModal();
        // 文本编辑弹窗回填
        openVehTextEditModal('YU7|sales|highlights');
        const textModalImgs = document.querySelectorAll('.modal img[src="x"]').length;
        closeModal();
        // Diff 弹窗与 Diff 表
        openVehDiffModal('YU7');
        const diffImgs = document.querySelectorAll('.modal img[src="x"]').length;
        const diffHasRaw = (document.querySelector('.modal')?.innerText || '').includes('<img src=x');
        closeModal();
        // 选装列表/试驾/右栏/卖点渲染后 DOM 无注入 img
        const bodyImgs = document.querySelectorAll('main img[src="x"], main img[onerror]').length;
        // 版型改名为 XSS 字符串 -> 表头与 Diff 转义
        const t0 = yu7.draft.trims[0].trim;
        vehRenameTrim('YU7', t0, xss);
        nav('vehAdmin', { modelId: 'YU7', vehTab: 'spec', vehEditMode: true });
        const thImgs = document.querySelectorAll('.vtm-table thead img[src="x"]').length;
        openVehDiffModal('YU7');
        const renDiffImgs = document.querySelectorAll('.modal img[src="x"]').length;
        closeModal();
        // KP 名 XSS 确认弹窗
        addKp({ name: xss, domain: '产品与人车家生态', owner: '产品营销部', passScore: 80, subPoints: '' });
        const kpX = db.kps.find(k => k.name === xss);
        delKpModal(kpX.id);
        const kpModalImgs = document.querySelectorAll('.kp-del-confirm img[src="x"]').length;
        const kpTxtRaw = (document.querySelector('.kp-del-confirm')?.innerText || '').includes('<img');
        confirmDeleteKp(kpX.id);
        return { drawerImgs, confirmImgs, confirmTxtHasRaw, textModalImgs, diffImgs, diffHasRaw, bodyImgs, thImgs, renDiffImgs, kpModalImgs, kpTxtRaw, xssFlag: window.__xss, liveClean: !JSON.stringify(yu7.sales).includes(xss) && !yu7.optionRules.some(r => r.option === xss) };
      }, xssPayload);
      assert(Object.entries(xssCheck).every(([k, v]) => (k === 'confirmTxtHasRaw' || k === 'diffHasRaw' || k === 'kpTxtRaw' || k === 'liveClean') ? v === true : v === (k === 'xssFlag' ? undefined : 0)), `[ITEM44-CRUD] XSS 转义失败: ${JSON.stringify(xssCheck)}`);
      await page.evaluate(() => { vehDiscardDraft('YU7'); view.vehEditMode = false; save(); });

      // 去工程黑话（仅检查本次新增/修改的维护控件、抽屉和弹窗文案）
      const jargonOk = await page.evaluate(() => {
        switchActor('hq');
        nav('vehAdmin', { modelId: 'YU7', vehTab: 'delivery', vehEditMode: true });
        const sels = ['.veh-td-list', '.veh-highlights-box', '.veh-policy-strip', '.veh-rl-ops', '.veh-opt-empty'];
        let txt = sels.map(s => document.querySelector(s)?.innerText || '').join(' ');
        openVehFixedDrawer('YU7', 'option_rule', '');
        txt += ' ' + (document.querySelector('.veh-drawer')?.innerText || '');
        closeModal();
        promptDeleteVehItem('YU7', 'option_rule', 'opt-base');
        txt += ' ' + (document.querySelector('.modal')?.innerText || '');
        closeModal();
        openVehTextEditModal('YU7|sales|policyHint');
        txt += ' ' + (document.querySelector('.modal')?.innerText || '');
        closeModal();
        return txt;
      });
      assert(noJargon(jargonOk), `[ITEM44-CRUD] 维护界面文案含工程黑话: ${jargonOk.slice(0, 300)}`);

      // Item 42 吸顶条回归（1440/1280/390 gap=0、不透明）+ 3 视口维护页零横向溢出 + 390 截图
      const vpOverflow = [];
      for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }, { width: 390, height: 844 }]) {
        await page.setViewportSize(vp);
        await page.evaluate(() => {
          closeModal(); switchActor('hq');
          const yu7 = vehRecordByName('YU7'); yu7.draft = null;
          view.vehColdDismissed = true; view.vehMasterUnlocked = true; view.vehEditMode = true;
          nav('vehAdmin', { modelId: 'YU7', vehTab: 'spec', vehEditMode: true });
          saveVehTextField({ carName: 'YU7', group: 'testdrive', field: 'demoFocus', text: '吸顶 Diff 演示值44' });
          window.scrollTo(0, 0); window.scrollTo(0, 500);
        });
        await page.waitForTimeout(80);
        const st = await page.evaluate(() => {
          const b = document.querySelector('.veh-maint-banner'), h = document.querySelector('header');
          if (!b || !h) return { missing: true };
          const r = b.getBoundingClientRect(), hr = h.getBoundingClientRect(), cs = getComputedStyle(b);
          const hit = document.elementFromPoint(Math.round(r.left + Math.min(r.width - 10, r.width / 2)), Math.round(r.top + Math.min(r.height - 2, 12)));
          return { pos: cs.position, gap: Math.abs(r.top - hr.bottom), bg: cs.backgroundColor, hitInside: !!hit && !!hit.closest('.veh-maint-banner'), docW: document.documentElement.scrollWidth, winW: window.innerWidth };
        });
        if (st.missing || st.pos !== 'sticky' || st.gap > 1 || st.bg !== 'rgb(255, 247, 237)' || !st.hitInside || st.docW !== st.winW) vpOverflow.push(`sticky:${vp.width}:${JSON.stringify(st)}`);

        for (const tb of ['spec', 'sell', 'delivery', 'service', 'comp']) {
          await page.evaluate((t) => { window.scrollTo(0, 0); view.vehTab = t; render(true); }, tb);
          const ov = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          if (ov !== 0) vpOverflow.push(`ov:${vp.width}:${tb}:${ov}`);
          if (vp.width === 390 && tb === 'delivery') {
            await page.evaluate(() => { document.querySelector('.veh-tab-bar')?.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); });
            await shot('veh_tabs_390.png');
          }
        }
        // 弹窗在移动端/窄屏溢出检查
        await page.evaluate(() => { openVehTextEditModal('YU7|testdrive|routeTips'); });
        const mOv1 = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth - window.innerWidth, m: Math.max(0, (document.querySelector('.modal')?.scrollWidth || 0) - (document.querySelector('.modal')?.clientWidth || 0)) }));
        await page.evaluate(() => { closeModal(); promptDeleteVehItem('YU7|option_rule|opt-base'); });
        const mOv2 = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth - window.innerWidth, m: Math.max(0, (document.querySelector('.modal')?.scrollWidth || 0) - (document.querySelector('.modal')?.clientWidth || 0)) }));
        await page.evaluate(() => closeModal());
        if (mOv1.doc !== 0 || mOv1.m > 1 || mOv2.doc !== 0 || mOv2.m > 1) vpOverflow.push(`modalOv:${vp.width}:${JSON.stringify(mOv1)}:${JSON.stringify(mOv2)}`);
      }
      await page.setViewportSize({ width: 1440, height: 900 });
      assert(vpOverflow.length === 0, `[ITEM44-CRUD] 吸顶/三视口溢出失败: ${JSON.stringify(vpOverflow)}`);

      const nativeCalls = await page.evaluate(() => window.__item44NativeCalls || 0);
      assert(nativeCalls === 0 && item44NativeCnt === 0, `[ITEM44-CRUD] 出现原生弹窗调用: inPage=${nativeCalls}, pw=${item44NativeCnt}`);
      assert(errors.length === item44ErrBase, `[ITEM44-CRUD] 出现 console.error / pageerror: ${errors.slice(item44ErrBase).join(' | ')}`);
      pass('ITEM44-CRUD-SAFE', 'RBAC 直调/UI 双重拦截、全链路 XSS 转义、去黑话、Item 42 吸顶与三视口零溢出零原生弹窗');
    } catch (e) {
      fail('ITEM44-CRUD-SAFE', 'RBAC/XSS/视口安全验收', e.message);
    } finally {
      try {
        page.removeListener('dialog', item44OnDialog);
        await page.evaluate(({ wsKey, ls }) => {
          try {
            if (window.__item44OrigDialogs) { window.alert = window.__item44OrigDialogs.alert; window.confirm = window.__item44OrigDialogs.confirm; window.prompt = window.__item44OrigDialogs.prompt; }
            closeModal(); view.vehDrawer = null; dirty = false;
            if (wsKey) { if (ls) localStorage.setItem(wsKey, ls); else localStorage.removeItem(wsKey); }
          } catch (e) {}
        }, { wsKey: item44WsKey, ls: item44LsSnapshot });
        await page.reload();
        await page.waitForSelector('header');
        await page.evaluate(() => { switchActor('hq'); closeModal(); view.vehEditMode = false; nav('home'); });
      } catch {}
    }



    // [ITEM44-CRUD] 盲审 3 项缺陷修复回归（纯追加，不删改旧断言）
    try {
      await page.setViewportSize({ width: 1440, height: 900 });
      // R-BLIND-1: addCustomSpecRow 新建撞 L1/L2 名拦截、弹窗保持打开、长度不变
      await page.evaluate(() => {
        closeModal(); switchActor('hq');
        const yu7 = vehRecordByName('YU7'); yu7.draft = null; save();
        view.vehColdDismissed = true; view.vehMasterUnlocked = true;
        nav('vehAdmin', { modelId: 'YU7', vehTab: 'spec', vehEditMode: true });
      });
      for (const badLabel of ['电池包', '高压平台架构']) {
        await page.locator('[data-a="vehAddCustomRow"]').first().click();
        await page.waitForSelector('form[data-f="addCustomSpecRow"]');
        await page.fill('form[data-f="addCustomSpecRow"] input[name="label"]', badLabel);
        await page.fill('form[data-f="addCustomSpecRow"] input[name="defaultVal"]', '测试值');
        const beforeLens = await page.evaluate(() => {
          const yu7 = vehRecordByName('YU7');
          return { d: yu7.draft.customSpecRows.length, l: yu7.customSpecRows.length };
        });
        await page.click('form[data-f="addCustomSpecRow"] button[type="submit"]');
        const afterTry = await page.evaluate((lbl) => {
          const yu7 = vehRecordByName('YU7');
          return {
            formStillOpen: !!document.querySelector('form[data-f="addCustomSpecRow"]'),
            toast: document.getElementById('toast')?.textContent || '',
            d: yu7.draft.customSpecRows.length,
            l: yu7.customSpecRows.length,
            notStored: !yu7.draft.customSpecRows.some(r => r.label === lbl) && !yu7.customSpecRows.some(r => r.label === lbl),
            directRet: addCustomSpecRow({ carName: 'YU7', label: lbl, defaultVal: 'x' })
          };
        }, badLabel);
        assert(afterTry.formStillOpen && afterTry.toast.includes(`已存在同名参数「${badLabel}」`) && afterTry.toast.includes('请换一个名称') && afterTry.d === beforeLens.d && afterTry.l === beforeLens.l && afterTry.notStored && afterTry.directRet === false, `[ITEM44-CRUD] addCustomSpecRow 撞名未拦截: ${JSON.stringify(afterTry)}`);
        await page.click('form[data-f="addCustomSpecRow"] [data-a="close"]');
      }
      const l3UniqueAdd = await page.evaluate(() => {
        const yu7 = vehRecordByName('YU7');
        const direct1 = addCustomSpecRow({ carName: 'YU7', label: '官方指导价', defaultVal: '1' });
        const direct2 = addCustomSpecRow({ carName: 'YU7', label: '10%-80% 快充时长', defaultVal: '1' });
        const okNew = addCustomSpecRow({ carName: 'YU7', label: '本车专属正常新建回归45', defaultVal: '标配' });
        const visibleInL3 = collectUnifiedVehicleRowDefs(yu7.draft).l3.some(r => (r.label || r.k) === '本车专属正常新建回归45');
        vehDiscardDraft('YU7');
        return { direct1, direct2, okNew, visibleInL3 };
      });
      assert(l3UniqueAdd.direct1 === false && l3UniqueAdd.direct2 === false && l3UniqueAdd.okNew === true && l3UniqueAdd.visibleInL3, `[ITEM44-CRUD] addCustomSpecRow 其他 L1/L2 撞名或正常新建异常: ${JSON.stringify(l3UniqueAdd)}`);

      // R-BLIND-2: 版型改名发布后 _trimRenamePairs 清空，同名版型再现时无伪 major Diff 且不误改 cmpBar
      const renLifecycle = await page.evaluate(() => {
        closeModal(); switchActor('hq');
        const yu7 = vehRecordByName('YU7'); yu7.draft = null; save();
        nav('vehAdmin', { modelId: 'YU7', vehTab: 'spec', vehEditMode: true });
        const d = yu7.draft, t0 = d.trims[0].trim, targetName = '盲审迁移测试版B44';
        vehRenameTrim('YU7', t0, targetName);
        view.cmpBar = [{ model: 'YU7', trim: t0 }];
        const d0 = computeVehDiffs(yu7, yu7.draft);
        commitVehRelease(yu7, { targetV: '9.44', level: 'major', note: '改名发布测试', diffs: d0.diffs });
        const clearedAfterPublish = Object.keys(yu7._trimRenamePairs || {}).length === 0 && Object.keys(yu7.versions[0].snapshot._trimRenamePairs || {}).length === 0;
        const cmpMappedOnce = view.cmpBar.some(it => it.model === 'YU7' && it.trim === targetName);
        // 模拟历史同名版型再次出现（线上新增回原名版型）
        const srcT = yu7.trims.find(x => x.trim === targetName);
        const backT = structuredClone(srcT); backT.trim = t0; if ('name' in backT) backT.name = t0;
        yu7.trims.push(backT);
        syncVehicleRegistries(); save();
        yu7.draft = null; view.vehEditMode = true;
        nav('vehAdmin', { modelId: 'YU7', vehTab: 'sell', vehEditMode: true });
        view.cmpBar = [{ model: 'YU7', trim: t0 }];
        saveVehTextField({ carName: 'YU7', group: 'sales', field: 'highlights', text: '仅改卖点文案不碰版型44' });
        const d2 = computeVehDiffs(yu7, yu7.draft);
        const noFakeRenameDiff = !d2.diffs.some(x => String(x.field).includes('版型重命名')) && d2.level === 'minor';
        const pubOk = submitVehPublish({ carName: 'YU7', note: '仅文案免审直发' });
        const afterPubCmp = view.cmpBar.find(it => it.model === 'YU7')?.trim;
        const directPublishNotReview = yu7.draft === null && (!yu7.reviewMeta || yu7.reviewMeta.status !== '待审核');
        const cmpUntouched = afterPubCmp === t0;
        // 定时分支：草稿改名进入 scheduledRelease 后线上 _trimRenamePairs 清空，手动立即生效同步 cmpBar 并销毁
        view.vehEditMode = true; yu7.draft = null;
        nav('vehAdmin', { modelId: 'YU7', vehTab: 'spec', vehEditMode: true });
        const curT0 = yu7.draft.trims[0].trim, schNew = '定时改名版44';
        vehRenameTrim('YU7', curT0, schNew);
        const srDiff = computeVehDiffs(yu7, yu7.draft).diffs;
        commitVehRelease(yu7, { targetV: '9.45', level: 'major', note: '定时改名', effectiveMode: 'scheduled', scheduledAt: '2099-01-01', diffs: srDiff });
        const livePairsClearOnSched = Object.keys(yu7._trimRenamePairs || {}).length === 0 && yu7.draft === null;
        view.cmpBar = [{ model: 'YU7', trim: curT0 }];
        const schedNowOk = applyVehScheduledNow('YU7') === true;
        const afterSchedPairsClear = Object.keys(yu7._trimRenamePairs || {}).length === 0 && yu7.scheduledRelease === null;
        const schedCmpOk = view.cmpBar.some(it => it.model === 'YU7' && it.trim === schNew);
        // ensureVehVersionMeta 到期自动生效分支
        yu7.draft = null;
        const fakeDraftPayload = cloneVehPayload(yu7);
        fakeDraftPayload._trimRenamePairs = { [schNew]: curT0 };
        yu7.scheduledRelease = { v: '9.46', scheduledAt: '2020-01-01', level: 'major', note: '自动到期', payload: fakeDraftPayload, diffs: [] };
        view.cmpBar = [{ model: 'YU7', trim: schNew }];
        ensureVehVersionMeta(yu7);
        const autoMetaClear = Object.keys(yu7._trimRenamePairs || {}).length === 0 && yu7.scheduledRelease === null && view.cmpBar.some(it => it.model === 'YU7' && it.trim === curT0);
        view.cmpBar = []; view.vehEditMode = false; save();
        return { clearedAfterPublish, cmpMappedOnce, noFakeRenameDiff, cmpUntouched, directPublishNotReview, livePairsClearOnSched, schedNowOk, afterSchedPairsClear, schedCmpOk, autoMetaClear };
      });
      assert(Object.values(renLifecycle).every(Boolean), `[ITEM44-CRUD] _trimRenamePairs 发布后/定时生效清理与 cmpBar 回归失败: ${JSON.stringify(renLifecycle)}`);

      // R-BLIND-3: Tab 6 新增竞品 -> 侧栏离开 -> 通用竞品后台新增竞品不串回旧车 Tab 6（真实 UI 点击）
      await page.evaluate(() => { closeModal(); switchActor('hq'); nav('vehAdmin', { modelId: '新一代 SU7', vehTab: 'comp', vehEditMode: false }); });
      await page.click('.veh-tab6-mgr-bar [data-a="vehCompAddFor"]');
      await page.waitForSelector('.cmp-page-back [data-a="cmpBackToAdmin"]');
      const tab6BackLabel = await page.evaluate(() => document.querySelector('.cmp-page-back [data-a="cmpBackToAdmin"]')?.innerText.trim());
      await page.click('aside [data-a="go"][data-v="vehAdmin"]');
      await page.click('[data-a="setVehAdminTab"][data-v="comp"]');
      const genericAdminState = await page.evaluate(() => ({ p: view.p, mid: view.modelId || '', tab: view.vehAdminTab, bars: document.querySelectorAll('.veh-comp-ctx-bar').length }));
      assert(tab6BackLabel === '← 返回 新一代 SU7 竞品对标' && genericAdminState.p === 'vehAdmin' && !genericAdminState.mid && genericAdminState.tab === 'comp' && genericAdminState.bars === 0, `[ITEM44-CRUD] 侧栏离开后通用竞品后台残留旧车横幅: ${JSON.stringify({ tab6BackLabel, genericAdminState })}`);
      await page.click('[data-a="compNew"]');
      await page.waitForSelector('.cmp-page-back [data-a="cmpBackToAdmin"]');
      const genericNewBackLabel = await page.evaluate(() => document.querySelector('.cmp-page-back [data-a="cmpBackToAdmin"]')?.innerText.trim());
      assert(genericNewBackLabel === '← 返回车型与竞品', `[ITEM44-CRUD] 通用新增竞品返回按钮未恢复通用文案: ${genericNewBackLabel}`);
      await page.click('.cmp-page-back [data-a="cmpBackToAdmin"]');
      const backAfterGeneric = await page.evaluate(() => ({ p: view.p, mid: view.modelId || '', tab: view.vehTab || '' }));
      assert(backAfterGeneric.p === 'vehAdmin' && !backAfterGeneric.mid, `[ITEM44-CRUD] 通用新增竞品返回误跳旧车 Tab 6: ${JSON.stringify(backAfterGeneric)}`);
      // 正向 Tab 6 管理入口路径不受 nav 清理影响
      await page.evaluate(() => { nav('vehAdmin', { modelId: 'YU7', vehTab: 'comp', vehEditMode: false }); });
      await page.click('.veh-tab6-mgr-bar [data-a="vehCompManage"]');
      await page.waitForSelector('[data-a="vehCompBackTab6"]');
      await page.click('[data-a="vehCompBackTab6"]');
      const posBackTab6 = await page.evaluate(() => ({ p: view.p, mid: view.modelId, tab: view.vehTab, active: document.querySelector('.veh-tab-btn.active')?.dataset.v }));
      assert(posBackTab6.p === 'vehAdmin' && posBackTab6.mid === 'YU7' && posBackTab6.tab === 'comp' && posBackTab6.active === 'comp', `[ITEM44-CRUD] Tab 6 管理竞品正向返回路径被破坏: ${JSON.stringify(posBackTab6)}`);

      assert(item44NativeCnt === 0, `[ITEM44-CRUD] 盲审回归出现原生弹窗: ${item44NativeCnt}`);
      assert(errors.length === item44ErrBase, `[ITEM44-CRUD] 盲审回归出现控制台/页面报错: ${errors.slice(item44ErrBase).join(' | ')}`);
      pass('ITEM44-CRUD-BLIND-FIX', '盲审 DEFECT-1/2/3 回归：addCustomSpecRow 防撞名、改名映射发布后销毁（含定时路径）、竞品返回上下文不串车');
    } catch (e) {
      fail('ITEM44-CRUD-BLIND-FIX', '盲审 3 项缺陷回归', e.message);
    } finally {
      try { await page.evaluate(() => { closeModal(); view.cmpBar = []; switchActor('hq'); view.vehEditMode = false; nav('home'); }); } catch {}
    }

  } catch (e) {
    fail('ITEM44-CRUD', 'Item 44 总块执行异常', e.message);
  }

  // ============================================================================
  // [ITEM46-W1-P0] 全站 14 项 P0 止血清零端到端回归测试（纯追加）
  // ============================================================================
  try {
    const i46StartErr = errors.length;
    let i46NativeDlg = 0;
    const i46OnDlg = d => { i46NativeDlg++; d.dismiss(); };
    page.on('dialog', i46OnDlg);
    const cleanNav = async (p, extra = {}) => {
      await page.evaluate(() => { dirty = false; closeModal(); });
      await page.evaluate(([pg, ex]) => { nav(pg, ex, true); }, [p, extra]);
    };
    const ensureHq = async () => {
      await page.evaluate(() => { dirty = false; closeModal(); if (whoAmI() !== 'hq') switchActor('hq'); nav('home', {}, true); });
    };

    // 1) task_engine 车型字段修复 + 任务中心一键跳转车型档案（FK-01 / NV-02）
    try {
      await ensureHq();
      const tInfo = await page.evaluate(() => {
        ensureTaskStore();
        const rId = 'rule-item46-veh-tpl-test';
        db.taskRules = db.taskRules.filter(r => r.id !== rId);
        db.taskRules.push({ id: rId, name: '模板补齐I46验证', trigger: 'vehicle_template.published', taskType: 'vehicle_tpl_upgrade', titlePrefix: '按新模板补齐字段', perImpactVehicle: true, enabled: true, assigneeRule: 'vehicle_owner', dueDays: 3, priority: 'medium' });
        db.tasks = db.tasks.filter(t => t.ruleId !== rId);
        const tplId = 'tpl-bev';
        const beforeIds = new Set(db.tasks.map(t => t.id));
        emitChangeEvent({ action: 'vehicle_template.published', objectType: 'vehicle_template', objectId: tplId, level: 'major', summary: 'I46模板升级测试', payload: { title: 'I46模板' } });
        const ts = db.tasks.filter(t => t.ruleId === rId && !beforeIds.has(t.id) || (t.ruleId === rId && t.objectType === 'vehicle'));
        const bad = ts.filter(t => /undefined/.test(t.title + t.detail + t.objectId) || !t.objectId || t.objectType !== 'vehicle');
        const btnHtml = ts[0] ? taskJumpBtn(ts[0]) : '';
        const t0 = ts[0];
        db.tasks = db.tasks.filter(t => t.ruleId !== rId);
        db.taskRules = db.taskRules.filter(r => r.id !== rId);
        if (typeof save === 'function') save();
        return { count: ts.length, badCount: bad.length, hasBtn: btnHtml.includes('openVehAdminModel') || btnHtml.includes('openModel'), objId: t0?.objectId || '', btnVal: t0?.objectId || '' };
      });
      assert(tInfo.count > 0 && tInfo.badCount === 0, `[ITEM46-W1-P0] 车型模板任务标题/详情/objectId 必须真实且不含 undefined: ${JSON.stringify(tInfo)}`);
      assert(tInfo.hasBtn && tInfo.objId, '[ITEM46-W1-P0] 车型补齐任务必须渲染 taskJumpBtn 跳转按钮');
      // 用一条带真实 objectId 的车型任务走完整 UI 点击跳转
      await page.evaluate(objId => {
        db.tasks.unshift({ id: 'TSK-I46-JUMP', type: 'vehicle_tpl_upgrade', ruleId: 'rule-i46-manual-jump', title: '按新模板补齐字段：' + objId, detail: '请补齐 ' + objId, objectType: 'vehicle', objectId: objId, targetId: '', priority: 'high', assignee: '产品营销负责人', assigneeRole: 'hq', creator: '总部运营', creatorRole: 'hq', status: 'open', dueAt: today(), createdAt: today(), updatedAt: today() });
        save(); nav('tasks', { taskTab: 'mine' }, true);
      }, tInfo.objId);
      await page.click('[data-task-id="TSK-I46-JUMP"] [data-a="openVehAdminModel"], [data-task-id="TSK-I46-JUMP"] [data-a="openModel"]');
      await page.waitForTimeout(120);
      const jumpedOk = await page.evaluate(objId => view.p === 'vehAdmin' && view.modelId === objId && (document.querySelector('main')?.innerText || '').includes(objId), tInfo.objId);
      assert(jumpedOk, '[ITEM46-W1-P0] 点击任务跳转按钮应直达对应车型档案');
      await page.evaluate(() => { db.tasks = db.tasks.filter(t => t.id !== 'TSK-I46-JUMP'); save(); });
      pass('ITEM46-W1-P0-TASK-JUMP', 'task_engine 车型任务真实 name/objectId 零 undefined 且 taskJumpBtn 可跳车型档案');
    } catch (e) {
      await page.evaluate(() => { db.tasks = (db.tasks || []).filter(t => t.id !== 'TSK-I46-JUMP' && t.ruleId !== 'rule-item46-veh-tpl-test'); db.taskRules = (db.taskRules || []).filter(r => r.id !== 'rule-item46-veh-tpl-test'); }).catch(() => {});
      fail('ITEM46-W1-P0-TASK-JUMP', 'task_engine 车型任务字段与跳转', e.message);
    }

    // 2) 4 选项（D）与多选题答案标签全链路零 undefined（NV-01 + kp_projects.js:613）
    try {
      await ensureHq();
      const ansInfo = await page.evaluate(() => {
        const doc0 = db.docs.find(d => valid(d));
        const qD = { id: 'DQ-I46-D', kp: 'KP-A01', kps: ['KP-A01'], kb: doc0.id, v: doc0.v, q: 'I46考四选项D正确答案', opts: ['选项甲', '选项乙', '选项丙', '选项丁'], ans: 3, why: '第四项正确' };
        const qM = { id: 'DQ-I46-M', kp: 'KP-A01', kps: ['KP-A01'], kb: doc0.id, v: doc0.v, q: 'I46考多选AC正确答案', opts: ['选项一', '选项二', '选项三', '选项四'], ans: [0, 2], qType: 'multi', why: '多选AC' };
        const qDId = qD.id, qMId = qM.id;
        db.diagQuestions = db.diagQuestions.filter(q => q.id !== qDId && q.id !== qMId);
        db.diagQuestions.push(qD, qM);

        const lblD = qAnsLabel(qD), lblM = qAnsLabel(qM);
        const prevLk = linkerState;
        linkerState = { mode: 'kp_questions', q: '', filter: '全部', onlyUnbound: false, selected: new Set() };
        const cands = linkerCandidates().filtered.filter(x => x.id === qDId || x.id === qMId);
        linkerState = prevLk;
        const candText = cands.map(c => `${c.meta} ${c.snippetHtml} ${c.previewHtml()}`).join(' ');
        const prevQs = db.diagQuestions.slice();
        const savedQs = db.diagQuestions.filter(q => q.id === qDId || q.id === qMId);
        // 渲染组卷选择视图（1733）与已入卷列表（1762）
        openProjectForm();
        let projHtml = '', foundExam = false;
        if (pfDraft && Array.isArray(pfDraft.modules)) {
          for (let mi = 0; mi < pfDraft.modules.length && !foundExam; mi++) {
            const nodes = pfDraft.modules[mi].nodes || [];
            for (let ni = 0; ni < nodes.length; ni++) {
              if (nodes[ni].k === 'exam') {
                nodes[ni].paperMode = 'select';
                nodes[ni].paperQIds = [qDId, qMId];
                pfDraft.openTile = [mi, ni];
                foundExam = true; break;
              }
            }
          }
          if (foundExam) projHtml = projectFormPage();
        }
        pfDraft = null; dirty = false; closeModal();

        // 考题编辑弹窗 ans=3 与多选均显示 qAnsLabel 而非 undefined
        newDiagQModal('KP-A01', qDId);
        const modalD = document.querySelector('.modal')?.innerText || '';
        const selD = document.querySelector('.modal select[name="ans"]')?.value || '';
        closeModal();
        newDiagQModal('KP-A01', qMId);
        const modalM = document.querySelector('.modal')?.innerText || '';
        closeModal();

        db.diagQuestions = db.diagQuestions.filter(q => q.id !== qDId && q.id !== qMId);
        save();
        return { lblD, lblM, candHasD: candText.includes('答案 D') || candText.includes('D：'), candHasM: candText.includes('A、C'), candUndef: candText.includes('答案 undefined'), foundExam, projDCount: (projHtml.match(/答案(?:\s*|<[^>]+>)*D/g) || []).length, projMCount: (projHtml.match(/A、C/g) || []).length, projUndef: projHtml.includes('答案 undefined'), modalDHasD: selD === 'D' && modalD.includes('D'), modalMUndef: modalM.includes('undefined'), modalMHasLbl: modalM.includes('A、C') };
      });
      // 静态复核源码内不再残留未走 qAnsLabel 的 'ABC'[...ans] 硬编码
      const fsP = fs;
      const pathP = path;
      const filesToCheck = ['kp_projects.js', 'train_pages.js'];
      let hardcodedLeft = 0;
      for (const fn of filesToCheck) {
        const txt = fsP.readFileSync(pathP.resolve(__dirname, '..', fn), 'utf8');
        hardcodedLeft += (txt.match(/'ABC'\s*\[[^\]\n]*\.ans/g) || []).filter(seg => !seg.includes('qAnsLabel')).length;
      }
      assert(ansInfo.lblD === 'D' && ansInfo.lblM === 'A、C', `[ITEM46-W1-P0] qAnsLabel 4选项D/多选输出错误: ${JSON.stringify(ansInfo)}`);
      assert(ansInfo.candHasD && ansInfo.candHasM && !ansInfo.candUndef, '[ITEM46-W1-P0] 题目关联卡片 meta/snippet 必须显示 D 与 A、C 且无 undefined');
      assert(ansInfo.projUndef === false && ansInfo.projDCount >= 1 && ansInfo.projMCount >= 1, '[ITEM46-W1-P0] 组卷页答案渲染必须正确显示 D / A、C 且无 undefined');
      assert(ansInfo.modalDHasD && !ansInfo.modalMUndef && ansInfo.modalMHasLbl, '[ITEM46-W1-P0] 考题编辑弹窗答案必须正确显示 D 与多选标签');
      assert(hardcodedLeft === 0, '[ITEM46-W1-P0] 源码仍残留硬编码 ABC[.ans]');
      pass('ITEM46-W1-P0-Q-ANS', '4 选项（D）与多选题答案在卡片/组卷/编辑弹窗均走 qAnsLabel 且零 undefined');
    } catch (e) {
      fail('ITEM46-W1-P0-Q-ANS', '考题答案 qAnsLabel 回归', e.message);
    }

    // 3) kbConfig 2 Tab + 旧入口兼容重定向 + vehTplMgr 2 子 Tab + phev 动态联动 + compare energyKpis（IA-01/DT-01/FK-03/PM-03/UX-01/02）
    try {
      await ensureHq();
      const cfgInfo = await page.evaluate(() => {
        switchActor('hq');
        nav('kbConfig', { kbCfgSub: 'knowTpl' }, true);
        const tabs = [...document.querySelectorAll('main [data-a="kbCfgSub"]')].map(b => ({ k: b.dataset.v, t: b.textContent.trim() }));
        const redirects = [];
        nav('kbConfig', { kbCfgSub: 'vehTpl' }, true); redirects.push(view.p === 'vehTplMgr');
        nav('kbConfig', { kbCfgSub: 'dicts' }, true); redirects.push(view.p === 'vehTplMgr' && view.vehTplMgrTab === 'dicts');
        nav('config', { cfgSub: 'vehTpl' }, true); redirects.push(view.p === 'vehTplMgr');
        nav('config', { cfgSub: 'dicts' }, true); redirects.push(view.p === 'vehTplMgr' && view.vehTplMgrTab === 'dicts');
        handle('taskJump', 'config|vehTpl'); redirects.push(view.p === 'vehTplMgr');
        handle('taskJump', 'kbConfig|dicts'); redirects.push(view.p === 'vehTplMgr' && view.vehTplMgrTab === 'dicts');
        nav('vehTplMgr', { vehTplMgrTab: 'fields' }, true);
        const vtTabs = [...document.querySelectorAll('main [data-a="vehTplMgrTab"]')].map(b => b.textContent.trim());

        // 权限统一 isOwner：tech 可进 vehTplMgr 且 dictAddModal/dictToggle 守卫放行，sales 拦截
        switchActor('tech');
        const techOk = maySeePage('vehTplMgr') && guardAction('dictAddModal') && guardAction('dictToggle') && guardAction('vehFieldTplMgr');
        switchActor('sales');
        const salesBlocked = !maySeePage('vehTplMgr') && !guardAction('dictAddModal') && !guardAction('dictToggle');
        switchActor('hq');

        // 在「能源与车身字典」子 Tab 通过真实表单新增 phev
        nav('vehTplMgr', { vehTplMgrTab: 'dicts' }, true);
        return { tabs, redirects, vtTabs, techOk, salesBlocked };
      });
      assert(cfgInfo.tabs.length === 2 && cfgInfo.tabs[0].k === 'knowTpl' && cfgInfo.tabs[1].k === 'searchCfg', `[ITEM46-W1-P0] kbConfig 必须精确为 knowTpl/searchCfg 2 个 Tab: ${JSON.stringify(cfgInfo.tabs)}`);
      assert(cfgInfo.redirects.every(Boolean) && cfgInfo.vtTabs.length === 2 && cfgInfo.vtTabs[0] === '参数字段主表' && cfgInfo.vtTabs[1] === '能源与车身字典', '[ITEM46-W1-P0] 旧入口重定向与 vehTplMgr 双子 Tab 未生效');
      assert(cfgInfo.techOk && cfgInfo.salesBlocked, '[ITEM46-W1-P0] vehTplMgr 与字典操作权限必须统一为 isOwner()');

      // 若 phev 已存在则先移除以便完整走一遍 UI 新增（含其字段与测试车清理）
      await page.evaluate(() => {
        ensureDicts();
        db.dicts.powertrainTypes = db.dicts.powertrainTypes.filter(x => x.id !== 'phev');
        save();
      });
      await page.click('[data-a="dictAddModal"][data-v="powertrainTypes"]');
      await page.fill('form[data-f="dictAdd"] input[name="id"]', 'phev');
      await page.fill('form[data-f="dictAdd"] input[name="label"]', '插电混动 PHEV');
      await page.fill('form[data-f="dictAdd"] input[name="short"]', '插混');
      await page.fill('form[data-f="dictAdd"] input[name="kpis"]', 'cltc:插混纯电续航:km,combCltc:插混综合续航:km');
      await page.click('form[data-f="dictAdd"] button.primary');
      await page.waitForTimeout(100);

      const dynInfo = await page.evaluate(() => {
        syncFieldVehicleTypeDefs();
        const inDefs = FIELD_VEHICLE_TYPE_DEFS.some(d => d.id === 'phev');
        // 字段主表筛选芯片与新增表单多选、设置弹窗 tabs 同步
        nav('vehTplMgr', { vehTplMgrTab: 'fields' }, true);
        const chipPhev = !!document.querySelector('.field-dict-vt-chip[data-v="phev"]');
        openVehTplSettingModal('phev');
        const modalPhevTab = [...document.querySelectorAll('.modal [data-a="vehTplSettingTab"]')].some(b => b.dataset.v === 'phev');
        closeModal();
        view.tplAddingField = 'grp-custom-fields';
        render(true);
        const formChkPhev = !!document.querySelector('#fieldDictAddForm input[name="vehicleTypes"][value="phev"]');
        view.tplAddingField = '';

        // 通过主表新增一个 phev 专属 trim 字段，验证字段主表与 trimColumnsOf 同源
        const addOk = saveUnifiedVehicleField({ label: '插混专属能量管理策略', vehicleTypes: ['phev'], scope: 'trim', ph: '智能保电' });

        // 对比页：默认 bev+erev 保持原行不退化；加入 phev 车后动态呈现 phev energyKpis 行；修改 bev energyKpis 立即生效
        const dicts = ensureDicts();
        const bevDict = dicts.powertrainTypes.find(x => x.id === 'bev');
        bevDict.energyKpis.push({ k: 'chargeRateCustomI46', label: 'I46定制超充倍率', unit: 'C' });
        const base = structuredClone(db.vehicles[0]);
        base.name = 'I46插混测试车'; base.powertrain = 'phev'; base.status = '在售主力';
        db.vehicles.push(base); ensureVehicles();
        const baseRow = { ...(base.trims?.[0] || {}), cltc: '220 km', combCltc: '1180 km' };
        base.trims = [{ ...baseRow, trim: 'I46插混标准版' }];
        ensureVehicles();
        const iPhev = variants.findIndex(v => v[0] === 'I46插混测试车' && v[1] === 'I46插混标准版');
        const iBev = variants.findIndex(v => v[0] === '新一代 SU7');
        const erevVeh = (db.vehicles || []).find(v => v.powertrain === 'erev');
        const iErev = variants.findIndex(v => v[0] === erevVeh?.name);

        nav('compare', { cmpCols: [iBev, iErev >= 0 ? iErev : iBev], diff: false, hideEmpty: false, cmpViewMode: 'internal' }, true);
        const labelsDefault = [...document.querySelectorAll('.cmp-row .cmp-lbl')].map(el => el.innerText || '');
        const cmpHtmlMixed = (() => {
          view.cmpCols = [iBev, iPhev]; render(true);
          return [...document.querySelectorAll('.cmp-row')].map(r => r.innerText).join('\n');
        })();
        const labelsMixed = [...document.querySelectorAll('.cmp-row .cmp-lbl')].map(el => el.innerText || '');

        // 清理测试车与测试 kpi / 字段，恢复字段主表与车型数据
        db.vehicles = db.vehicles.filter(v => v.name !== 'I46插混测试车');
        bevDict.energyKpis = bevDict.energyKpis.filter(k => k.k !== 'chargeRateCustomI46');
        ensureVehicles();
        return { inDefs, chipPhev, modalPhevTab, formChkPhev, addOk, defErevRows: labelsDefault.includes('CLTC 综合续航') && labelsDefault.includes('WLTC 亏电油耗'), mixedHasPhevCltc: labelsMixed.some(l => l.includes('插混纯电续航')), mixedHasPhevComb: labelsMixed.some(l => l.includes('插混综合续航')), customBevKpiShown: labelsMixed.some(l => l.includes('I46定制超充倍率')) === false, // 该列 phev/bev 应渲染自定义 bev kpi，下面单独重验
          mixedBevCustomLabelPresent: cmpHtmlMixed.includes('I46定制超充倍率'), phevTrimColInSource: listUnifiedVehicleFields().some(f => f.label === '插混专属能量管理策略') };
      });
      // 单独验证修改 bev energyKpis 在纯 bev 对比中立即呈现（排除被清理影响）
      const bevKpiCheck = await page.evaluate(() => {
        const bevDict = ensureDicts().powertrainTypes.find(x => x.id === 'bev');
        bevDict.energyKpis.push({ k: 'chargeRateCustomI46', label: 'I46定制超充倍率', unit: 'C' });
        const iBev = variants.findIndex(v => v[0] === '新一代 SU7');
        const iBev2 = variants.findIndex((v, i) => i !== iBev && v[0] === '新一代 SU7');
        nav('compare', { cmpCols: [iBev, iBev2 >= 0 ? iBev2 : iBev], diff: false, hideEmpty: false, cmpViewMode: 'internal' }, true);
        const hit = [...document.querySelectorAll('.cmp-row .cmp-lbl')].some(el => (el.innerText || '').includes('I46定制超充倍率'));
        bevDict.energyKpis = bevDict.energyKpis.filter(k => k.k !== 'chargeRateCustomI46');
        save();
        return hit;
      });
      assert(dynInfo.inDefs && dynInfo.chipPhev && dynInfo.modalPhevTab && dynInfo.formChkPhev && dynInfo.addOk, `[ITEM46-W1-P0] phev 未同步到字段主表筛选/多选/设置弹窗: ${JSON.stringify(dynInfo)}`);
      assert(dynInfo.defErevRows, '[ITEM46-W1-P0] 默认 BEV/EREV 对比页能源指标行退化');
      assert(dynInfo.mixedHasPhevCltc && dynInfo.mixedHasPhevComb && dynInfo.mixedBevCustomLabelPresent, `[ITEM46-W1-P0] compare() 未动态消费 phev 或修改后的 energyKpis: ${JSON.stringify(dynInfo)}`);
      assert(bevKpiCheck, '[ITEM46-W1-P0] 修改 bev energyKpis 后 compare() 未即时呈现');
      pass('ITEM46-W1-P0-KBCFG-VEHTPL-ENERGY', 'kbConfig 2 Tab、旧入口重定向、vehTplMgr 2 子 Tab 权限统一、phev 与 energyKpis 动态生效');
    } catch (e) {
      fail('ITEM46-W1-P0-KBCFG-VEHTPL-ENERGY', 'kbConfig/vehTplMgr/phev/energyKpis 回归', e.message);
    }

    // 4) tagTrees 编辑器勾选/移除 → 保存 → 详情/列表徽标 + 标签筛选 + 搜索匹配（FK-02）
    try {
      await ensureHq();
      const tagRes = await page.evaluate(async () => {
        switchActor('hq');
        const trees = ensureTagTrees();
        trees.push({ id: 'tag-i46-root', name: '雪豹专测专题', desc: 'I46测试', children: [{ id: 'tag-i46-sub', name: '续航对比', children: [{ id: 'tag-i46-l3', name: '冬季实测', children: [] }] }] });
        save();
        const fullPath = '雪豹专测专题 / 续航对比 / 冬季实测';
        const parentPath = '雪豹专测专题 / 续航对比';
        // 控制文档（无标签）
        const ctrl = { id: 987601, title: 'I46无标签对照文档', hits: 0, down: 0, answer: '对照内容', tags: '', blocks: [freshPage('<p>普通对照正文</p>', '核心回答与对客段落')], folder: 'prod-su7', scope: 'staff', cars: ['全车系'], area: '全国', v: '1.0', start: today(), end: '', status: '已发布', date: today(), tpl: 'qa', granularity: 'qa' };
        db.docs.push(ctrl);
        edit(null, { folder: 'prod-su7', tpl: 'qa', title: 'I46自定义标签文档' });
        const cb = document.querySelector(`#editor input[name="tagPathPick"][value="${CSS.escape(fullPath)}"]`);
        if (!cb) return { fail: 'editor checkbox missing' };
        cb.checked = true;
        cb.dispatchEvent(new Event('change', { bubbles: true }));
        const checkedInDraft = getDraft().tagPaths.includes(fullPath);
        view.data.title = 'I46自定义标签文档';
        view.data.answer = '这是一篇带自定义专题标签的测试摘要';
        view.data.tags = 'I46标签检索词';
        await saveDraft(false);
        const draft = db.review.find(a => a.title === 'I46自定义标签文档');
        const savedPaths = draft?.tagPaths || [];
        const pubId = 987602;
        const pub = { ...draft, id: pubId, status: '已发布', v: '1.0', start: today(), end: '', date: today(), recalled: false, archived: false };
        db.review = db.review.filter(x => x.id !== draft.id);
        db.docs.unshift(pub);
        save(); dirty = false; closeModal();

        readDoc(pubId);
        const detailHtml = document.querySelector('main')?.innerHTML || '';
        const detailHasBadge = (document.querySelector('.doc-tag-badges')?.textContent || '').includes('冬季实测') || (document.querySelector('main')?.innerText || '').includes(fullPath);

        nav('lib', { tagPath: fullPath, q: '' }, true);
        const libTxt = document.querySelector('main')?.innerText || '';
        nav('lib', { tagPath: parentPath, q: '' }, true);
        const libParentTxt = document.querySelector('main')?.innerText || '';
        nav('lib', { tagPath: '', q: '' }, true);
        const libAllTxt = document.querySelector('main')?.innerText || '';
        nav('manage', { tagPath: fullPath, tab: '全部', words: '' }, true);
        const mgTxt = document.querySelector('main')?.innerText || '';
        nav('manage', { tagPath: '雪豹专测专题 / 不存在的路径', tab: '全部' }, true);
        const mgOtherTxt = document.querySelector('main')?.innerText || '';

        // 搜索/检索纳入标签路径匹配
        const scoredByTag = scored('雪豹专测专题').some(x => x.a.id === pubId);
        const fullDocHasTag = fullDocText(pub).includes(fullPath);

        // 移除测试：重新进入编辑器通过 removeDocTagPath 移除标签（不保存，仅验证交互）
        edit(pubId);
        handle('removeDocTagPath', fullPath);
        const afterRemove = (view.data?.tagPaths || []).includes(fullPath);
        dirty = false; closeModal(); view.p = 'home';

        // 清理测试文档与测试标签树，保留页面展示需要的路径在测试后面截图另建？此处清理数据避免污染后续测试
        db.docs = db.docs.filter(x => x.id !== pubId && x.id !== 987601);
        db.tagTrees = db.tagTrees.filter(t => t.id !== 'tag-i46-root');
        save();
        return { checkedInDraft, savedPaths, detailHasBadge, libHas: libTxt.includes('I46自定义标签文档'), libCtrlHidden: !libTxt.includes('I46无标签对照文档'), libParentHas: libParentTxt.includes('I46自定义标签文档'), libAllHas: libAllTxt.includes('I46自定义标签文档'), mgHas: mgTxt.includes('I46自定义标签文档'), mgOtherClean: !mgOtherTxt.includes('I46自定义标签文档'), scoredByTag, fullDocHasTag, afterRemove, detailNoRawXss: !detailHtml.includes('undefined') };
      });
      assert(tagRes.checkedInDraft && tagRes.savedPaths?.includes('雪豹专测专题 / 续航对比 / 冬季实测'), `[ITEM46-W1-P0] 标签勾选未保存至 doc.tagPaths: ${JSON.stringify(tagRes)}`);
      assert(tagRes.detailHasBadge && tagRes.libHas && tagRes.libCtrlHidden && tagRes.libParentHas && tagRes.libAllHas, '[ITEM46-W1-P0] 知识详情/列表徽标展示或按标签（含父级路径）筛选未生效');
      assert(tagRes.mgHas && tagRes.mgOtherClean, '[ITEM46-W1-P0] 知识库管理按自定义标签筛选未生效');
      assert(tagRes.scoredByTag && tagRes.fullDocHasTag && !tagRes.afterRemove, '[ITEM46-W1-P0] 搜索检索未纳入标签路径或移除标签失效');
      pass('ITEM46-W1-P0-TAGTREE', 'tagTrees 编辑器勾选保存、详情/列表徽标、父子路径筛选与搜索匹配全链路接通');
    } catch (e) {
      await page.evaluate(() => { db.docs = db.docs.filter(x => x.id !== 987602 && x.id !== 987601); db.review = (db.review || []).filter(x => x.title !== 'I46自定义标签文档'); db.tagTrees = (db.tagTrees || []).filter(t => t.id !== 'tag-i46-root'); dirty = false; closeModal(); save(); }).catch(() => {});
      fail('ITEM46-W1-P0-TAGTREE', 'tagTrees 业务接通回归', e.message);
    }

    // 5) dirRule editScope / reviewRoles / coOwners 运行时权限与 UI 双重拦截（FK-06）
    try {
      await ensureHq();
      const drRes = await page.evaluate(async () => {
        const dirId = 'ops-gov';
        const origRule = db.dirRules[dirId] ? structuredClone(db.dirRules[dirId]) : null;
        // 测试文档与待审稿件
        const tDoc = { id: 987611, title: 'I46目录权限测试文档', hits: 0, answer: '权限测试正文', folder: dirId, d: 3, scope: 'joint', internalOnly: true, authorRole: 'support', tpl: 'manual', type: '产品手册', granularity: 'standard', cars: ['全车系'], positions: ['技术专员', '客服专员'], kps: [], blocks: [freshPage('<p>目录权限测试正文</p>', '核心内容')], v: '1.0', date: today(), start: today(), end: '', hits: 0, status: '已发布', ref: '内部测试', past: [] };
        const tDraft = { ...structuredClone(tDoc), id: 987612, title: 'I46目录权限待审稿', status: '待审核', authorRole: 'tech', submittedBy: 'regional', submittedByPerson: 11, approvalStep: 1, reviewComments: [], v: '1.0' };
        db.docs.push(tDoc); db.review.push(tDraft);

        db.dirRules[dirId] = {
          customRule: true,
          editScope: { mode: 'custom', channels: [], types: [], positions: ['客服专员'] },
          reviewRoles: ['客服专员'],
          coOwners: []
        };
        save();
        const out = {};
        out.pureCanEdit = { hq: canEditDir(dirId, 'hq'), sup: canEditDir(dirId, 'support'), tech: canEditDir(dirId, 'tech') };
        out.pureCanReview = { hq: canReviewDir(dirId, 'hq'), sup: canReviewDir(dirId, 'support'), tech: canReviewDir(dirId, 'tech') };

        // tech 非授权：UI 提示 + guardAction + edit() 双重拦截
        switchActor('tech');
        nav('manage', { tab: '全部', folder: '' }, true);
        out.uiEditLockHint = (document.querySelector('main')?.innerText || '').includes('目录限编');
        out.guardEditTech = guardAction('edit', tDoc.id);
        const editRet = edit(tDoc.id);
        out.editBlocked = editRet === false && view.p !== 'edit';
        nav('review', { tab: '待审核' }, true);
        out.uiReviewLockHint = (document.querySelector('main')?.innerText || '').includes('限指定审核角色');
        out.guardAuditTech = guardAction('audit', tDraft.id) || guardAction('reject', tDraft.id) || guardAction('publish', tDraft.id);
        const auditRet = audit(tDraft.id);
        out.auditModalBlocked = (auditRet === false || !document.querySelector('.modal')) && !document.querySelector('.modal [data-a="publish"]');
        const stepBefore = tDraft.approvalStep;
        handle('advanceApprovalStep', tDraft.id);
        const decRet = await decide(tDraft.id, false);
        out.flowUnchanged = tDraft.approvalStep === stepBefore && tDraft.status === '待审核' && decRet === false;

        // support 授权：可编辑并保存草稿；同时在编辑器内收紧规则后 saveDraft 首行硬守卫零写入
        switchActor('support');
        const edRet = edit(tDoc.id);
        out.supportCanOpenEdit = view.p === 'edit' && !!document.querySelector('#editor');
        view.data.title = 'I46目录权限测试文档（support修订）';
        const titleInp = document.querySelector('#editor input[name="title"]');
        if (titleInp) titleInp.value = view.data.title;
        const savedOk = await saveDraft(false);
        out.supportSaveOk = !!savedOk || db.review.some(x => x.title === 'I46目录权限测试文档（support修订）');
        // 重新进入编辑器后临时收紧 editScope 至 tech，验证 saveDraft 拦截
        edit(tDoc.id);
        db.dirRules[dirId].editScope = { mode: 'custom', channels: [], types: [], positions: ['技术专员'] };
        const revBefore = db.review.length;
        const blockSaveRet = await saveDraft(false);
        out.saveDraftHardBlock = blockSaveRet === false && db.review.length === revBefore;
        db.dirRules[dirId].editScope = { mode: 'custom', channels: [], types: [], positions: ['客服专员'] };
        dirty = false; closeModal();

        // coOwners 命中后放行编辑与审核
        db.dirRules[dirId].coOwners = ['技术专员'];
        switchActor('tech');
        const coEditRet = edit(tDoc.id);
        out.coOwnerCanEdit = canEditDir(dirId, 'tech') && view.p === 'edit' && !!document.querySelector('#editor');
        dirty = false; closeModal();
        out.coOwnerCanReview = canReviewDir(dirId, 'tech');
        db.dirRules[dirId].coOwners = [];

        // reviewRoles 非空配置下 support 可打开审核弹窗，空数组按默认放行
        switchActor('support');
        audit(tDraft.id);
        out.supAuditModalOk = !!document.querySelector('.modal') && document.querySelector('.modal').innerText.includes('审核');
        closeModal();
        db.dirRules[dirId].reviewRoles = [];
        out.emptyReviewPass = canReviewDir(dirId, 'tech') === true;
        db.dirRules[dirId].reviewRoles = ['客服专员'];

        // 清理测试数据并恢复目录规则
        db.docs = db.docs.filter(x => x.id !== tDoc.id);
        db.review = db.review.filter(x => x.id !== tDraft.id && x.id !== tDoc.id && x.title !== 'I46目录权限测试文档（support修订）');
        if (origRule) db.dirRules[dirId] = origRule; else delete db.dirRules[dirId];
        switchActor('hq'); dirty = false; closeModal(); nav('home', {}, true);
        save();
        return out;
      });
      assert(drRes.pureCanEdit.hq && drRes.pureCanEdit.sup && !drRes.pureCanEdit.tech, `[ITEM46-W1-P0] canEditDir editScope 判定错误: ${JSON.stringify(drRes.pureCanEdit)}`);
      assert(drRes.pureCanReview.hq && drRes.pureCanReview.sup && !drRes.pureCanReview.tech, '[ITEM46-W1-P0] canReviewDir reviewRoles 判定错误');
      assert(drRes.uiEditLockHint && !drRes.guardEditTech && drRes.editBlocked, '[ITEM46-W1-P0] 非授权角色编辑未被 UI 提示与函数/guardAction 双重拦截');
      assert(drRes.uiReviewLockHint && !drRes.guardAuditTech && drRes.auditModalBlocked && drRes.flowUnchanged, '[ITEM46-W1-P0] 非授权角色审核/流转/驳回未被 UI 与函数双重拦截或发生写库');
      assert(drRes.supportCanOpenEdit && drRes.supportSaveOk && drRes.saveDraftHardBlock, '[ITEM46-W1-P0] 授权角色可编辑保存，收紧后 saveDraft 未首行拦截');
      assert(drRes.coOwnerCanEdit && drRes.coOwnerCanReview && drRes.supAuditModalOk && drRes.emptyReviewPass, '[ITEM46-W1-P0] coOwners 放行或 reviewRoles 空数组默认放行未生效');
      pass('ITEM46-W1-P0-DIRRULE-PERM', 'dirRule editScope/reviewRoles/coOwners 在编辑、保存、审核、流转入口 UI 与函数双重生效');
    } catch (e) {
      await page.evaluate(() => { db.docs = db.docs.filter(x => x.id !== 987611); db.review = (db.review || []).filter(x => x.id !== 987612 && x.id !== 987611 && !(x.title || '').startsWith('I46目录权限测试文档')); delete db.dirRules['ops-gov']; switchActor('hq'); dirty = false; closeModal(); nav('home', {}, true); save(); }).catch(() => {});
      fail('ITEM46-W1-P0-DIRRULE-PERM', 'dirRule 权限接通回归', e.message);
    }

    // 6) 知识模板单源合并与 draft 过滤（DT-02 / FK-10）
    try {
      await ensureHq();
      const tplInfo = await page.evaluate(async () => {
        switchActor('hq');
        db.knowledgeTemplates = db.knowledgeTemplates.filter(t => !['ktpl-draft-i46', 'ctpl-legacy-i46', 'ktpl-dir-i46'].includes(t.id) && t.name !== '编辑器直存模板I46');
        db.customTemplates = [{ id: 'ctpl-legacy-i46', name: '历史目录模板I46', folder: 'prod-su7', tpl: 'sop', type: '流程 SOP', blocks: [freshPage('<p>历史模板专属段落</p>', '前置准备')], author: '测试', createdAt: today() }];
        ensureKnowledgeTemplates();
        const merged = db.knowledgeTemplates.find(t => t.id === 'ctpl-legacy-i46');
        const customCleared = Array.isArray(db.customTemplates) && db.customTemplates.length === 0;
        // 直接 push 一个 draft 模板与 published 模板
        db.knowledgeTemplates.push({ id: 'ktpl-draft-i46', name: '草稿模板不可见I46', badge: '草稿', color: 'gray', granularity: 'standard', type: '产品手册', reviewCycle: 90, needRich: true, needSteps: false, desc: '草稿', fields: [], sections: [{ label: '草稿节', access: 'inherit', defaultHtml: '<p>草稿</p>' }], builtIn: false, version: 1, status: 'draft' });
        const allIds = templatesAll().map(t => t.id);
        const draftInAll = allIds.includes('ktpl-draft-i46');
        const mergedInAll = allIds.includes('ctpl-legacy-i46');
        // 新建知识编辑器类型下拉不包含草稿
        edit(null, { tpl: 'qa', title: 'I46模板下拉验证' });
        const selIds = [...document.querySelectorAll('#editor select[name="tplSelect"] option')].map(o => o.value);
        // 编辑器直存模板走 knowledgeTemplates
        view.data.title = '模板源文档'; view.data.answer = '内容摘要';
        saveAsDirTemplate('编辑器直存模板I46');
        const inKnowAfterSave = ensureKnowledgeTemplates().some(t => t.name === '编辑器直存模板I46');
        const customStillEmpty = !db.customTemplates || db.customTemplates.length === 0;
        dirty = false; closeModal();
        // kbConfig → 知识模板配置仍显示草稿供编辑发布
        const knowPanelHtml = knowTplConfigPanel();
        const draftInCfg = knowPanelHtml.includes('草稿模板不可见I46');
        // 幂等性：再次 ensure 不重复合并
        db.customTemplates = [{ id: 'ctpl-legacy-i46', name: '历史目录模板I46' }];
        ensureKnowledgeTemplates();
        const dupCount = db.knowledgeTemplates.filter(t => t.id === 'ctpl-legacy-i46').length;
        db.knowledgeTemplates = db.knowledgeTemplates.filter(t => !['ktpl-draft-i46', 'ctpl-legacy-i46'].includes(t.id) && t.name !== '编辑器直存模板I46');
        db.customTemplates = [];
        save();
        return { hasMerged: !!merged && Array.isArray(merged.sections) && merged.sections.length > 0, customCleared, draftInAll, mergedInAll, draftInSel: selIds.includes('ktpl-draft-i46'), mergedInSel: selIds.includes('ctpl-legacy-i46'), inKnowAfterSave, customStillEmpty, draftInCfg, dupCount };
      });
      assert(tplInfo.hasMerged && tplInfo.customCleared && tplInfo.mergedInAll && !tplInfo.draftInAll && !tplInfo.draftInSel && tplInfo.mergedInSel && tplInfo.dupCount === 1, `[ITEM46-W1-P0] 模板迁移合并或 draft 过滤未生效: ${JSON.stringify(tplInfo)}`);
      assert(tplInfo.inKnowAfterSave && tplInfo.customStillEmpty && tplInfo.draftInCfg, '[ITEM46-W1-P0] 编辑器存为模板未单写 knowledgeTemplates 或配置页未显示草稿');
      pass('ITEM46-W1-P0-TPL-SINGLE', 'customTemplates 幂等并入 knowledgeTemplates，draft 仅在配置页可见、新建下拉不可见');
    } catch (e) {
      fail('ITEM46-W1-P0-TPL-SINGLE', '知识模板单源回归', e.message);
    }

    // 7) 10 个新加守卫写函数直调返回 false + 零写库 + UI/guardAction 双层核对（PM-01 / PM-02）
    try {
      await ensureHq();
      const guardInfo = await page.evaluate(() => {
        const out = {};
        // 准备守卫测试任务（hq 归属 vs sales 归属）
        db.tasks = db.tasks.filter(t => !String(t.id).startsWith('TSK-I46-G-'));
        db.tasks.unshift(
         { id: 'TSK-I46-G-HQ', type: 'general', ruleId: 'manual-i46-g1', title: '总部归属守卫测试任务', detail: '', objectType: '', objectId: '', targetId: '', priority: 'medium', assignee: '总部运营', assigneeRole: 'hq', creator: '总部运营', creatorRole: 'hq', status: 'open', dueAt: addDays(today(), 3), createdAt: today(), updatedAt: today(), nudges: 0 },
         { id: 'TSK-I46-G-S', type: 'general', ruleId: 'manual-i46-g2', title: '零售归属任务', detail: '', objectType: '', objectId: '', targetId: '', priority: 'medium', assignee: roles.sales[0], assigneeRole: 'sales', creator: '总部运营', creatorRole: 'hq', status: 'open', dueAt: addDays(today(), 3), createdAt: today(), updatedAt: today(), nudges: 0 }
        );
        const snapCfg = () => JSON.stringify({ tagTrees: db.tagTrees, typeDef: db.dicts.typeDef, trainTypes: db.dicts.trainTypes, indicators: db.indicators });
        const snapTasks = () => JSON.stringify(db.tasks.map(t => [t.id, t.status, t.assignee, t.nudges || 0, t.detail]));

        // 4 个配置写函数以 tech 直调（非 HQ）
        switchActor('tech');
        const c0 = snapCfg();
        const tagId = ensureTagTrees()[0].id;
        const rSaveTagDetail = saveTagNodeDetail({ tagId, name: '越权改名标签' });
        const rInlineTag = addInlineChildTag({ parentId: tagId, childName: '越权子标签' });
        const rAddTrainType = addTrainType({ name: '越权培训类型I46', main: '考试通过率' });
        const rAddIndicator = addIndicator({ name: '越权指标I46', src: 'X', formula: 'Y', target: '90' });
        out.cfgGuard = [rSaveTagDetail, rInlineTag, rAddTrainType, rAddIndicator].every(r => r === false) && snapCfg() === c0;

        // 6 个任务函数以 sales（L4 一线且非归属人）直调
        switchActor('sales');
        const t0 = snapTasks();
        const rAssign = assignTask('TSK-I46-G-HQ', '销售甲', 'sales');
        const rDismiss = dismissTask('TSK-I46-G-HQ', '越权忽略');
        const rNewTask = saveNewManualTask({ title: '越权新建任务I46' });
        const rNudge = nudgeTask('TSK-I46-G-HQ');
        const rStart = startTask('TSK-I46-G-HQ');
        const rComplete = completeTask('TSK-I46-G-HQ', '越权完成');
        out.taskGuard = [rAssign, rDismiss, rNewTask, rNudge, rStart, rComplete].every(r => r === false) && snapTasks() === t0;
        out.guardActionBlocked = !guardAction('taskNudge', 'TSK-I46-G-HQ', null, 'TSK-I46-G-HQ') && !guardAction('taskAssignModal', 'TSK-I46-G-HQ', null, 'TSK-I46-G-HQ') && !guardAction('taskNewModal', '', null, '') && !guardAction('taskAssign', '', null, '');
        out.guardActionStartNoId = guardAction('taskStart') === true; // I17 兼容

        // 合法归属一线 startTask 可执行、hq assignTask 可执行（确保不误伤合法流程）
        const ownStartRet = startTask('TSK-I46-G-S');
        const ownTaskNow = db.tasks.find(t => t.id === 'TSK-I46-G-S')?.status === 'in_progress';
        switchActor('hq');
        const hqAssignRet = assignTask('TSK-I46-G-HQ', '技术专员', 'tech');
        out.legitOk = ownTaskNow && !!hqAssignRet;

        db.tasks = db.tasks.filter(t => !String(t.id).startsWith('TSK-I46-G-'));
        save(); switchActor('hq');
        return out;
      });
      assert(guardInfo.cfgGuard, '[ITEM46-W1-P0] 4 个配置写函数在非 HQ 直调时必须返回 false 且零写库');
      assert(guardInfo.taskGuard, '[ITEM46-W1-P0] 6 个任务写函数在非授权角色直调时必须返回 false 且零写库');
      assert(guardInfo.guardActionBlocked && guardInfo.guardActionStartNoId && guardInfo.legitOk, `[ITEM46-W1-P0] guardAction 与合法角色流转保护异常: ${JSON.stringify(guardInfo)}`);
      pass('ITEM46-W1-P0-WRITE-GUARDS', '10 个新守卫写函数非授权直调返回 false 零写库，guardAction/UI 双防且合法流程不误伤');
    } catch (e) {
      await page.evaluate(() => { db.tasks = (db.tasks || []).filter(t => !String(t.id).startsWith('TSK-I46-G-')); }).catch(() => {});
      fail('ITEM46-W1-P0-WRITE-GUARDS', '写函数权限守卫回归', e.message);
    }

    // 8) XSS 注入新接入 tagTrees 路径与 energyKpis 均被 esc() 转义
    try {
      await ensureHq();
      const xssInfo = await page.evaluate(() => {
        switchActor('hq');
        window.__xssTT = 0; window.__xssKpi = 0;
        const payload = '<img src=x onerror="window.__xssTT=1">';
        ensureTagTrees().push({ id: 'tag-xss-i46', name: payload, children: [] });
        const xPath = payload;
        const docX = { id: 987631, title: 'I46 XSS标签文档', answer: 'xss验证', folder: 'prod-su7', scope: 'staff', cars: ['全车系'], tagPaths: [xPath], blocks: [], v: '1.0', start: today(), status: '已发布', date: today(), tpl: 'qa' };
        db.docs.push(docX);
        edit(docX.id);
        const edHtml = document.querySelector('#edField_tagTrees')?.innerHTML || '';
        dirty = false; closeModal();
        const badgeHtml = docTagBadgesHtml(docX);
        const bodyHtml = articleBodyHtml(docX, true);

        // energyKpis XSS：写入字典与 compare 行标签
        const bev = ensureDicts().powertrainTypes.find(x => x.id === 'bev');
        bev.energyKpis.push({ k: 'xssKpiI46', label: '<img src=x onerror="window.__xssKpi=1">', unit: 'km' });
        saveDictAdd({ kind: 'bodyTypes', id: 'xss-bt-i46', label: '<img src=x onerror="window.__xssKpi=2">', powertrain: 'bev' });
        const dictHtml = dictsConfigPanel();
        const bevIdx = variants.findIndex(v => v[0] === '新一代 SU7');
        nav('compare', { cmpCols: [bevIdx, bevIdx + 1 >= 0 ? bevIdx + 1 : 0], diff: false, hideEmpty: false }, true);
        const cmpHtml = document.querySelector('main')?.innerHTML || '';
        const cmpImgCount = document.querySelectorAll('.cmp-table img[src="x"]').length;

        // 清理注入数据
        db.tagTrees = db.tagTrees.filter(t => t.id !== 'tag-xss-i46');
        db.docs = db.docs.filter(x => x.id !== 987631);
        bev.energyKpis = bev.energyKpis.filter(k => k.k !== 'xssKpiI46');
        ensureDicts().bodyTypes = ensureDicts().bodyTypes.filter(b => b.id !== 'xss-bt-i46');
        save(); nav('home', {}, true);
        return {
         edEscaped: edHtml.includes('&lt;img') && !edHtml.includes('<img src=x'),
         badgeEscaped: badgeHtml.includes('&lt;img') && !badgeHtml.includes('<img src=x'),
         bodyEscaped: bodyHtml.includes('&lt;img') && !bodyHtml.includes('<img src=x'),
         dictEscaped: dictHtml.includes('&lt;img') && !dictHtml.includes('<img src=x'),
         cmpHasEscaped: cmpHtml.includes('&lt;img') && cmpImgCount === 0,
         flags: [window.__xssTT, window.__xssKpi]
        };
      });
      await page.waitForTimeout(100);
      assert(xssInfo.edEscaped && xssInfo.badgeEscaped && xssInfo.bodyEscaped && xssInfo.dictEscaped && xssInfo.cmpHasEscaped, `[ITEM46-W1-P0] 新接入 tagTrees/energyKpis 未全部 esc() 转义: ${JSON.stringify(xssInfo)}`);
      assert(xssInfo.flags.every(f => f === 0), '[ITEM46-W1-P0] XSS payload 被实际执行');
      pass('ITEM46-W1-P0-XSS', 'tagTrees 路径与 energyKpis 在编辑器/徽标/详情/字典/对比页全部 esc() 转义');
    } catch (e) {
      await page.evaluate(() => { db.tagTrees = (db.tagTrees || []).filter(t => t.id !== 'tag-xss-i46'); db.docs = db.docs.filter(x => x.id !== 987631); const d = ensureDicts(); const b = d.powertrainTypes.find(x => x.id === 'bev'); if (b) b.energyKpis = b.energyKpis.filter(k => k.k !== 'xssKpiI46'); d.bodyTypes = d.bodyTypes.filter(x => x.id !== 'xss-bt-i46'); }).catch(() => {});
      fail('ITEM46-W1-P0-XSS', 'tagTrees/energyKpis XSS 转义回归', e.message);
    }

    // 9) 培训类型单写 dicts、幂等迁移 customTrainTypes、删除后 reload 不复活（DT-03）
    try {
      await ensureHq();
      // 使用独立浏览器页面验证真实刷新持久化（不干扰主测试页上下文）
      const p2 = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      const p2Errors = [];
      p2.on('pageerror', e => p2Errors.push('pageerror: ' + e.message));
      p2.on('console', m => { if (m.type() === 'error') p2Errors.push('console: ' + m.text()); });
      let p2Dlg = 0; p2.on('dialog', d => { p2Dlg++; d.dismiss(); });
      try {
        await p2.goto(FILE_URL);
        await p2.waitForSelector('header');
        const step1 = await p2.evaluate(() => {
          switchActor('hq');
          db.customTrainTypes = { 'I46历史迁移训': { main: '考试通过率', aux: ['开口率'], rel: 'B', cycle: 12 } };
          ensureTrainDicts();
          const migrated = !!db.dicts.typeDef['I46历史迁移训'] && db.dicts.trainTypes.includes('I46历史迁移训');
          const legacyCleared = !db.customTrainTypes;
          const addRet = addTrainType({ name: 'I46单写培训训', main: '考试通过率', aux: '转化率', rel: 'A', cycle: 15, subs: '子类甲' });
          const singleOnly = db.dicts.typeDef['I46单写培训训'] && db.dicts.trainTypes.includes('I46单写培训训') && !db.customTrainTypes;
          // 非 HQ 调 addTrainType 返回 false
          switchActor('tech');
          const nonHqAdd = addTrainType({ name: '越权训类型' });
          switchActor('hq');
          return { migrated, legacyCleared, singleOnly: !!singleOnly, nonHqAdd: nonHqAdd === false, addRet: addRet === true || undefined };
        });
        assert(step1.migrated && step1.legacyCleared && step1.singleOnly && step1.nonHqAdd, `[ITEM46-W1-P0] customTrainTypes 迁移清理或 addTrainType 单写失败: ${JSON.stringify(step1)}`);

        const delInfo = await p2.evaluate(() => {
          switchActor('hq');
          const d1 = delTrainType('I46历史迁移训');
          const d2 = delTrainType('I46单写培训训');
          const goneNow = !db.dicts.typeDef['I46历史迁移训'] && !db.dicts.trainTypes.includes('I46历史迁移训') && !db.dicts.typeDef['I46单写培训训'] && !db.dicts.trainTypes.includes('I46单写培训训');
          return { d1, d2, goneNow };
        });
        assert(delInfo.d1 === true && delInfo.d2 === true && delInfo.goneNow, '[ITEM46-W1-P0] 培训类型删除未即时清理 dicts');
        await p2.reload();
        await p2.waitForSelector('header');
        const afterReload = await p2.evaluate(() => {
          ensureTrainDicts();
          return { goneTypes: !trainTypesAll().includes('I46历史迁移训') && !trainTypesAll().includes('I46单写培训训'), goneDef: !typeDefAll()['I46历史迁移训'] && !typeDefAll()['I46单写培训训'], noCustom: !db.customTrainTypes };
        });
        assert(afterReload.goneTypes && afterReload.goneDef && afterReload.noCustom, `[ITEM46-W1-P0] 删除后 reload 培训类型复活: ${JSON.stringify(afterReload)}`);
      } finally {
        await p2.close();
      }
      assert(p2Errors.length === 0 && p2Dlg === 0, `[ITEM46-W1-P0] 培训类型 reload 流程出现控制台错误或原生弹窗: ${p2Errors.join('|')} dlg=${p2Dlg}`);
      pass('ITEM46-W1-P0-TRAINTYPE-SINGLE', 'addTrainType 单写 db.dicts、历史 customTrainTypes 幂等迁移清理、删除后 reload 不复活');
    } catch (e) {
      fail('ITEM46-W1-P0-TRAINTYPE-SINGLE', '培训类型单源持久化回归', e.message);
    }

    // 10) 三视口零溢出 + 零 console.error/pageerror/原生弹窗综合巡检（独立页面）
    try {
      await ensureHq();
      // 在主页面准备临时 phev + 标签以便溢出检查覆盖动态行
      await page.evaluate(() => {
        switchActor('hq');
        ensureDicts();
        if (!db.dicts.powertrainTypes.some(x => x.id === 'phev')) {
          db.dicts.powertrainTypes.push({ id: 'phev', label: '插电混动 PHEV', short: '插混', enabled: true, order: 4, energyKpis: [{ k: 'cltc', label: '插混纯电续航', unit: 'km' }] });
        }
        if (!ensureTagTrees().some(t => t.id === 'tag-i46-ov')) {
          ensureTagTrees().push({ id: 'tag-i46-ov', name: 'I46溢出巡检标签', children: [{ id: 'tag-i46-ov-1', name: '二级长名称标签节点用于移动端折行检查', children: [] }] });
        }
        save();
      });
      const p3 = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      const p3Errors = [];
      p3.on('pageerror', e => p3Errors.push('pageerror: ' + e.message));
      p3.on('console', m => { if (m.type() === 'error') p3Errors.push('console: ' + m.text()); });
      let p3Dlg = 0; p3.on('dialog', d => { p3Dlg++; d.dismiss(); });
      const overflows = [];
      try {
        await p3.goto(FILE_URL);
        await p3.waitForSelector('header');
        const tagP = 'I46溢出巡检标签 / 二级长名称标签节点用于移动端折行检查';
        for (const [w, h] of [[1440, 900], [1280, 800], [390, 844]]) {
          await p3.setViewportSize({ width: w, height: h });
          const routes = [
            ['kbConfig', { kbCfgSub: 'knowTpl' }],
            ['kbConfig', { kbCfgSub: 'searchCfg' }],
            ['vehTplMgr', { vehTplMgrTab: 'fields' }],
            ['vehTplMgr', { vehTplMgrTab: 'dicts' }],
            ['lib', { tagPath: tagP }],
            ['manage', { tagPath: tagP }],
            ['compare', { diff: false, hideEmpty: false }]
          ];
          for (const [pg, ex] of routes) {
            const ov = await p3.evaluate(([r, e]) => {
              switchActor('hq');
              dirty = false; closeModal();
              nav(r, e, true);
              return { p: view.p, ov: document.documentElement.scrollWidth - window.innerWidth };
            }, [pg, ex]);
            overflows.push(`${w}x${h} ${pg}/${JSON.stringify(ex)} ov=${ov.ov}`);
            assert(ov.ov <= 0, `[ITEM46-W1-P0] ${w}x${h} 在 ${pg} 出现横向溢出 ${ov.ov}px`);
          }
          // 编辑器标签选择器视口检查
          const edOv = await p3.evaluate(() => {
            edit(null, { folder: 'prod-su7', tpl: 'qa', title: '溢出巡检草稿' });
            const ov = document.documentElement.scrollWidth - window.innerWidth;
            dirty = false; closeModal(); nav('home', {}, true);
            return ov;
          });
          assert(edOv <= 0, `[ITEM46-W1-P0] ${w}x${h} 知识编辑器标签选择器横向溢出 ${edOv}px`);
        }
        // 顺手把 phev 与巡检标签清理，恢复共享 localStorage 干净状态
        await p3.evaluate(() => {
          ensureDicts();
          db.dicts.powertrainTypes = db.dicts.powertrainTypes.filter(x => x.id !== 'phev');
          db.tagTrees = ensureTagTrees().filter(t => t.id !== 'tag-i46-ov');
          if (typeof syncFieldVehicleTypeDefs === 'function') syncFieldVehicleTypeDefs();
          db.tasks = (db.tasks || []).filter(t => t.ruleId !== 'rule-i46-manual-jump');
          save();
        });
      } finally {
        await p3.close();
      }
      assert(p3Errors.length === 0 && p3Dlg === 0, `[ITEM46-W1-P0] 三视口巡检出现 console.error/pageerror 或原生弹窗: ${p3Errors.join(' | ')} dlg=${p3Dlg}`);
      await ensureHq();
      // 同步清理主页面内存中的 phev 与巡检标签，并落盘一次，确保后续 I18 与外部使用干净
      await page.evaluate(() => {
        ensureDicts();
        db.dicts.powertrainTypes = db.dicts.powertrainTypes.filter(x => x.id !== 'phev');
        db.tagTrees = (db.tagTrees || []).filter(t => t.id !== 'tag-i46-ov');
        db.vehicles = db.vehicles.filter(v => v.name !== 'I46插混测试车');
        db.tasks = (db.tasks || []).filter(t => t.ruleId !== 'rule-i46-manual-jump' && !String(t.id).startsWith('TSK-I46-'));
        if (typeof syncFieldVehicleTypeDefs === 'function') syncFieldVehicleTypeDefs();
        if (typeof ensureVehicles === 'function') ensureVehicles();
        dirty = false; closeModal(); save(); nav('home', {}, true);
      });
      assert(errors.length === i46StartErr, `[ITEM46-W1-P0] 主页面新增 console/page 错误: ${errors.slice(i46StartErr).join(' | ')}`);
      assert(i46NativeDlg === 0, `[ITEM46-W1-P0] 主页面出现原生弹窗 ${i46NativeDlg} 次`);
      pass('ITEM46-W1-P0-VIEWPORTS', '1440×900 / 1280×800 / 390×844 全链路 0px 溢出、零 console.error/pageerror、零原生弹窗');
    } catch (e) {
      try { page.off('dialog', i46OnDlg); } catch {}
      await ensureHq();
      fail('ITEM46-W1-P0-VIEWPORTS', '三视口零溢出与零报错巡检', e.message);
    } finally {
      try { page.off('dialog', i46OnDlg); } catch {}
    }

  } catch (e) {
    try { await ensureHq(); } catch {}
    fail('ITEM46-W1-P0-OUTER', '[ITEM46-W1-P0] 回归总块未预期异常', e.message);
  }
  // [ITEM46-W1-P0] 盲审阻断缺陷修复回归（纯追加：锁标跨列遮挡/搜索框裁切 + 多选题编辑原样保存）
  try {
    const pLock = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const lockErrs = [];
    pLock.on('pageerror', e => lockErrs.push('pageerror: ' + e.message));
    pLock.on('console', m => { if (m.type() === 'error') lockErrs.push('console: ' + m.text()); });
    let lockDlg = 0; pLock.on('dialog', d => { lockDlg++; d.dismiss(); });
    try {
      await pLock.goto(FILE_URL);
      await pLock.waitForSelector('header');
      await pLock.evaluate(() => {
        ensureDirRules();
        db.dirRules['ops-spec'] = { customRule: true, editScope: ['客服专员'], reviewRoles: ['客服专员'], coOwners: [] };
        const base = db.docs.find(d => valid(d));
        const mk = (id, scope, title, st) => ({ ...structuredClone(base), id, title, folder: 'ops-spec', scope, status: st, v: '1.0', start: today(), end: '', authorRole: 'tech', submittedBy: 'regional', approvalStep: 1, reviewComments: [], archived: false, recalled: false });
        db.docs.push(mk(98101, 'joint', '限编测试联合文档A', '已发布'), mk(98103, 'joint', '限编测试联合文档B', '已发布'));
        db.review.unshift(mk(98102, 'joint', '限审测试待审稿A', '待审核'));
        save();
      });
      for (const [w, h] of [[1440, 900], [1280, 800]]) {
        await pLock.setViewportSize({ width: w, height: h });
        for (const pg of ['manage', 'review']) {
          const m = await pLock.evaluate(({ pg, w }) => {
            switchActor('tech'); dirty = false; closeModal();
            nav(pg, { tab: pg === 'review' ? '待审核' : '全部', folder: '' }, true);
            const overlap = (a, b) => { const r1 = a.getBoundingClientRect(), r2 = b.getBoundingClientRect(); const ix = Math.min(r1.right, r2.right) - Math.max(r1.left, r2.left), iy = Math.min(r1.bottom, r2.bottom) - Math.max(r1.top, r2.top); return ix > 0 && iy > 0 ? ix * iy : 0; };
            let maxOverlap = 0, lockBadges = 0, outsideCell = 0, checkedPairs = 0;
            for (const tr of document.querySelectorAll('table.manage-table tbody tr')) {
              const st = [...tr.querySelectorAll('.c-status .tag')], ac = [...tr.querySelectorAll('.mg-acts > *')];
              const acCell = tr.querySelector('.c-actions').getBoundingClientRect();
              for (const a of st) for (const b of ac) { maxOverlap = Math.max(maxOverlap, overlap(a, b)); checkedPairs++; }
              for (const b of ac) {
                if (b.classList.contains('tag')) {
                  lockBadges++;
                  const r = b.getBoundingClientRect();
                  if (r.left < acCell.left - 0.5 || r.right > acCell.right + 0.5) outsideCell++;
                }
              }
            }
            const searchForm = document.querySelector('.mg-search');
            const rs = searchForm.getBoundingClientRect();
            const hit = document.elementFromPoint(rs.left + rs.width / 2, rs.top + rs.height / 2);
            return { pg, w, maxOverlap, lockBadges, outsideCell, checkedPairs, sLeft: +rs.left.toFixed(1), sRight: +rs.right.toFixed(1), vw: window.innerWidth, hitInsideSearch: !!hit && !!hit.closest('.mg-search'), docOverflow: document.documentElement.scrollWidth - window.innerWidth };
          }, { pg, w });
          assert(m.checkedPairs > 0 && m.lockBadges >= 1, `[ITEM46-W1-P0] ${w} ${pg} 未渲染预期限编/限审徽标，测试不能空过: ${JSON.stringify(m)}`);
          assert(m.maxOverlap === 0 && m.outsideCell === 0, `[ITEM46-W1-P0] ${w} ${pg} 徽标与状态列存在相交重叠或跨出操作列: ${JSON.stringify(m)}`);
          assert(m.sLeft >= 0 && m.sRight <= m.vw && m.hitInsideSearch && m.docOverflow <= 0, `[ITEM46-W1-P0] ${w} ${pg} 搜索框超出视口/被裁切不可点击: ${JSON.stringify(m)}`);
          await pLock.click('.mg-search input', { timeout: 5000 });
        }
      }
      assert(lockErrs.length === 0 && lockDlg === 0, `[ITEM46-W1-P0] 锁标/筛选布局验证出现报错或原生弹窗: ${lockErrs.join(' | ')}`);
      pass('ITEM46-W1-P0-LOCK-LAYOUT', 'tech 在 1440/1280 打开 manage 与 review：锁标 0 重叠且搜索框完整可见可点击');
    } finally {
      await pLock.close();
    }
  } catch (e) {
    fail('ITEM46-W1-P0-LOCK-LAYOUT', '锁标重叠与搜索框裁切回归', e.message);
  }

  try {
    const pMulti = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const mErrs = [];
    pMulti.on('pageerror', e => mErrs.push('pageerror: ' + e.message));
    pMulti.on('console', m => { if (m.type() === 'error') mErrs.push('console: ' + m.text()); });
    let mDlg = 0; pMulti.on('dialog', d => { mDlg++; d.dismiss(); });
    try {
      await pMulti.goto(FILE_URL);
      await pMulti.waitForSelector('header');
      await pMulti.evaluate(() => {
        switchActor('hq');
        const d = db.docs.find(x => valid(x));
        db.diagQuestions = db.diagQuestions.filter(q => q.id !== 'DQ-I46-MULTI-KEEP');
        db.diagQuestions.push({ id: 'DQ-I46-MULTI-KEEP', kp: 'KP-A01', kps: ['KP-A01'], kb: d.id, v: d.v, q: 'I46多选原样保存回归题', opts: ['选项甲', '选项乙', '选项丙', '选项丁'], ans: [0, 2], qType: 'multi', why: '多选原样保存验证' });
        save();
        nav('kp', { kpId: 'KP-A01', kpTab: 'q' }, true);
        handle('editDiagQ', 'KP-A01:DQ-I46-MULTI-KEEP');
      });
      const beforeSave = await pMulti.evaluate(() => {
        const sel = document.querySelector('form[data-f="addDiagQ"] select[name="ans"]');
        return { value: sel?.value || '', hasComboOption: [...(sel?.options || [])].some(o => o.value === 'A、C'), modalOpen: !!document.querySelector('form[data-f="addDiagQ"]') };
      });
      assert(beforeSave.modalOpen && beforeSave.hasComboOption && beforeSave.value === 'A、C', `[ITEM46-W1-P0] 多选题编辑弹窗 select 必须选中 A、C: ${JSON.stringify(beforeSave)}`);
      await pMulti.click('form[data-f="addDiagQ"] button.primary');
      await pMulti.waitForTimeout(100);
      const afterSave = await pMulti.evaluate(() => {
        const q = db.diagQuestions.find(x => x.id === 'DQ-I46-MULTI-KEEP');
        const modalClosed = !document.querySelector('form[data-f="addDiagQ"]');
        const res = { ans: q?.ans, qType: q?.qType, version: q?.version, modalClosed };
        db.diagQuestions = db.diagQuestions.filter(x => x.id !== 'DQ-I46-MULTI-KEEP');
        save();
        return res;
      });
      assert(Array.isArray(afterSave.ans) && afterSave.ans.length === 2 && afterSave.ans[0] === 0 && afterSave.ans[1] === 2 && afterSave.qType === 'multi' && afterSave.modalClosed && afterSave.version > 1, `[ITEM46-W1-P0] 多选题不改直接保存后 ans/qType 被篡改: ${JSON.stringify(afterSave)}`);
      assert(mErrs.length === 0 && mDlg === 0, `[ITEM46-W1-P0] 多选题保存回归出现报错或原生弹窗: ${mErrs.join(' | ')}`);
      pass('ITEM46-W1-P0-MULTI-ROUNDTRIP', '多选题编辑弹窗 select 选中 A、C，原样提交后 ans=[0,2] 且 qType=multi 不丢失');
    } finally {
      await pMulti.close();
    }
  } catch (e) {
    fail('ITEM46-W1-P0-MULTI-ROUNDTRIP', '多选题编辑保存持久化回归', e.message);
  }

  // [ITEM46-W2-P1P2] Wave 2 架构归位、权限对齐、字典联动与 P2 文案清零回归
  const w2Errors = [], w2Dialogs = [];
  const w2OnPageErr = e => w2Errors.push('pageerror: ' + e.message);
  const w2OnConsole = m => { if (m.type() === 'error') w2Errors.push('console.error: ' + m.text()); };
  const w2OnDlg = d => { w2Dialogs.push(d.message()); d.dismiss().catch(() => {}); };
  page.on('pageerror', w2OnPageErr);
  page.on('console', w2OnConsole);
  page.on('dialog', w2OnDlg);
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => { if (whoAmI() !== 'hq') switchActor('hq'); closeModal(); pfDraft = null; dirty = false; });

    // 1. 错放配置归位（expWarn / feishuDigest）与演示模拟标注 + 字典僵尸清理与真联动
    try {
      const trainSide = await page.evaluate(() => {
        switchActor('hq'); closeModal();
        nav('trainConfig', { trainCfgSub: 'rules' });
        return {
          expInTrain: !!document.querySelector('main input[name="expWarn"]'),
          feishuInTrain: !!document.querySelector('main select[name="feishuDigest"]'),
          saveCfgForm: !!document.querySelector('main form[data-f="saveCfg"]'),
          trTabs: document.querySelectorAll('main [data-a="trainCfgSub"]').length
        };
      });
      assert(!trainSide.expInTrain && !trainSide.feishuInTrain && trainSide.saveCfgForm && trainSide.trTabs === 4, `[ITEM46-W2-P1P2] trainConfig 未干净迁出 expWarn/feishuDigest: ${JSON.stringify(trainSide)}`);

      await page.evaluate(() => nav('kbConfig', { kbCfgSub: 'knowTpl' }));
      await page.waitForSelector('#kbGovSettings form[data-f="saveKbGovCfg"]');
      const kbSide = await page.evaluate(() => ({
        expInKb: !!document.querySelector('#kbGovSettings input[name="expWarn"]'),
        feishuInKb: !!document.querySelector('#kbGovSettings select[name="feishuDigest"]'),
        govTxt: document.querySelector('#kbGovSettings')?.innerText || '',
        kbTabs: document.querySelectorAll('main [data-a="kbCfgSub"]').length
      }));
      assert(kbSide.expInKb && kbSide.feishuInKb && kbSide.govTxt.includes('演示模拟') && kbSide.kbTabs === 2, `[ITEM46-W2-P1P2] kbConfig 治理卡片或演示模拟标注缺失: ${JSON.stringify(kbSide)}`);

      await page.fill('#kbGovSettings input[name="expWarn"]', '21');
      await page.selectOption('#kbGovSettings select[name="feishuDigest"]', '每周一 09:00');
      await page.click('#kbGovSettings form[data-f="saveKbGovCfg"] button.primary');
      await page.waitForTimeout(120);
      const savedCfg = await page.evaluate(() => ({ exp: db.cfg.expWarn, freq: db.cfg.feishuDigest }));
      assert(savedCfg.exp === 21 && savedCfg.freq === '每周一 09:00', `[ITEM46-W2-P1P2] saveKbGovCfg 保存未生效: ${JSON.stringify(savedCfg)}`);
      await page.click('#kbGovSettings [data-a="feishuDigest"]');
      await page.waitForSelector('.modal');
      const digestModalTxt = await page.textContent('.modal');
      assert(digestModalTxt.includes('演示模拟'), `[ITEM46-W2-P1P2] 飞书摘要弹窗缺演示模拟标注: ${digestModalTxt.slice(0, 120)}`);
      await page.evaluate(() => {
        closeModal();
        db.cfg.expWarn = 14; db.cfg.feishuDigest = '每日 09:00'; save();

        // 僵尸子字典旧 localStorage 残留清理
        db.dicts.docTypes = [{ id: 'legacy', label: '旧类型' }];
        db.dicts.knowledgeScenes = [{ id: 'legacy', label: '旧场景' }];
        db.dicts.authorityLevels = [{ id: 'legacy', label: '旧级别' }];
        db.dicts.priorities = [{ id: 'legacy', label: '旧优先级' }];
        const d = ensureDicts();
        window.__w2ZombieCleaned = ['docTypes', 'knowledgeScenes', 'authorityLevels', 'priorities'].every(k => !(k in d) && !(k in DEFAULT_DICTS));

        // vehicleStatuses 补全与 4 态芯片动态驱动
        nav('vehAdmin', { modelId: '', vehAdminTab: 'own' });
        window.__w2OrigVsLabel = d.vehicleStatuses.find(x => x.id === '历史保有')?.label || '';
      });
      const vsInfo = await page.evaluate(() => {
        const d = ensureDicts();
        const chipTxt1 = [...document.querySelectorAll('main [data-a="setVehAdminStatus"]')].map(b => b.innerText);
        const his = d.vehicleStatuses.find(x => x.id === '历史保有');
        if (his) his.label = '历史典藏测试态';
        render(true);
        const chipTxt2 = [...document.querySelectorAll('main [data-a="setVehAdminStatus"]')].map(b => b.innerText);
        if (his) his.label = window.__w2OrigVsLabel;
        render(true);
        return { ids: d.vehicleStatuses.map(x => x.id), chipTxt1, chipTxt2, zombieCleaned: !!window.__w2ZombieCleaned, defaultVs: DEFAULT_DICTS.vehicleStatuses.length };
      });
      assert(vsInfo.defaultVs === 4 && ['预热草稿', '在售主力', '历史保有', '已下线'].every(x => vsInfo.ids.includes(x)), `[ITEM46-W2-P1P2] vehicleStatuses 未补齐 4 态: ${JSON.stringify(vsInfo)}`);
      assert(vsInfo.chipTxt1.length === 5 && vsInfo.chipTxt1.some(t => t.includes('已下线')) && vsInfo.chipTxt2.some(t => t.includes('历史典藏测试态')), `[ITEM46-W2-P1P2] vehAdminPage 状态芯片未由字典动态驱动: ${JSON.stringify(vsInfo.chipTxt2)}`);
      assert(vsInfo.zombieCleaned, '[ITEM46-W2-P1P2] ensureDicts 未清理 4 张僵尸子字典旧残留');

      // bodyTypes 接入 openVehBaseModal：新增立即可见、停用立即消失
      await page.evaluate(() => {
        const d = ensureDicts();
        d.bodyTypes.push({ id: 'bt-i46w2', label: '插混旅行车W2', powertrain: 'bev', enabled: true, order: 99 });
        closeModal(); openVehBaseModal('新一代 SU7');
      });
      await page.waitForSelector('.modal [data-a="vehBasePickBody"]');
      const btChipSel = '.modal [data-a="vehBasePickBody"][data-v="插混旅行车W2"]';
      assert(await page.locator(btChipSel).count() === 1, '[ITEM46-W2-P1P2] 新增车身形态未在 openVehBaseModal 立即可见');
      const btDatalist = await page.evaluate(() => [...document.querySelectorAll('#vehBodyTypeOptions option')].map(o => o.value));
      assert(btDatalist.includes('插混旅行车W2'), '[ITEM46-W2-P1P2] bodyType datalist 未读取动态 bodyTypes');
      await page.click(btChipSel);
      const btVal = await page.evaluate(() => document.querySelector('.modal input[name="bodyType"]')?.value);
      assert(btVal === '插混旅行车W2', `[ITEM46-W2-P1P2] 点击车身形态建议芯片未写回 input: ${btVal}`);
      await page.evaluate(() => {
        const b = ensureDicts().bodyTypes.find(x => x.id === 'bt-i46w2');
        b.enabled = false;
        closeModal(); openVehBaseModal('新一代 SU7');
      });
      assert(await page.locator(btChipSel).count() === 0, '[ITEM46-W2-P1P2] 停用车身形态后建议项未消失');
      await page.evaluate(() => {
        ensureDicts().bodyTypes = ensureDicts().bodyTypes.filter(x => x.id !== 'bt-i46w2');
        closeModal(); nav('home', {}, true);
      });
      pass('ITEM46-W2-GOV-DICT', 'expWarn/feishuDigest 归位 kbConfig 并标演示模拟、僵尸子字典清理、vehicleStatuses/bodyTypes 字典真联动');
    } catch (e) {
      await page.evaluate(() => { closeModal(); db.cfg.expWarn = 14; db.cfg.feishuDigest = '每日 09:00'; ensureDicts().bodyTypes = ensureDicts().bodyTypes.filter(x => x.id !== 'bt-i46w2'); nav('home', {}, true); }).catch(() => {});
      fail('ITEM46-W2-GOV-DICT', '配置归位与字典真联动', e.message);
    }

    // 2. config 动态评测集条数 + 自定义目录进入知识分布图 + 知识库管理通晒快捷入口
    try {
      await page.evaluate(() => { switchActor('hq'); nav('config', { cfgSub: 'taskRules' }); });
      const numOf = txt => { const m = String(txt).match(/(\d+)\s*条语料评测集/); return m ? +m[1] : -1; };
      const beforeTxt = await page.textContent('.cfg-shortcuts-grid');
      const beforeN = numOf(beforeTxt);
      assert(beforeN > 0 && beforeTxt.includes(beforeN + ' 条语料评测集'), `[ITEM46-W2-P1P2] config 卡片评测集文案异常: ${beforeTxt}`);
      await page.evaluate(() => {
        searchEvalAll().push({ id: 'EVAL-I46-W2', q: 'Wave2临时追加评测问题', expect: 'none' });
        render(true);
      });
      const afterN = numOf(await page.textContent('.cfg-shortcuts-grid'));
      await page.evaluate(() => {
        db.searchEval = searchEvalAll().filter(x => x.id !== 'EVAL-I46-W2');
        render(true);
      });
      const restoredN = numOf(await page.textContent('.cfg-shortcuts-grid'));
      assert(afterN === beforeN + 1 && restoredN === beforeN, `[ITEM46-W2-P1P2] 评测集条数未动态 +1 / 恢复: before=${beforeN}, after=${afterN}, restored=${restoredN}`);

      // 自定义一级/二级目录 + 一条自定义目录生效知识
      await page.evaluate(() => {
        window.__w2OrigCp = structuredClone(db.customPrimaryFolders || []);
        window.__w2OrigCf = structuredClone(db.customFolders || []);
        window.__w2DocBase = structuredClone(live()[0]);
        db.customPrimaryFolders = [...(db.customPrimaryFolders || []), { id: 'cat-i46w2', name: 'Wave2自定义知识分布目录', d: 3, children: [] }];
        db.customFolders = [...(db.customFolders || []), { id: 'fld-i46w2', parent: 'cat-i46w2', name: 'Wave2自定义二级目录' }];
        const cd = { ...structuredClone(window.__w2DocBase), id: 987652, title: 'Wave2自定义目录测试知识', folder: 'fld-i46w2', d: 2 };
        db.docs.push(cd);
        nav('stats', { statSub: 'effect' });
      });
      await page.waitForSelector('.stat-tab-bar');
      const chartInfo = await page.evaluate(() => {
        const bars = [...document.querySelectorAll('main .bar')].map(el => ({ name: el.querySelector('span')?.textContent || '', val: +(el.querySelector('b')?.textContent || 0) }));
        const hit = bars.find(b => b.name.includes('Wave2自定义知识分布目录'));
        return { hit: hit || null, tabCount: document.querySelectorAll('.stat-tab-bar [data-a="statSub"]').length, headGroups: [...document.querySelectorAll('.stats-head-grp-label')].map(e => e.textContent) };
      });
      assert(chartInfo.hit && chartInfo.hit.val >= 1, `[ITEM46-W2-P1P2] stats effect 知识分布未包含自定义目录: ${JSON.stringify(chartInfo)}`);
      assert(chartInfo.tabCount === 4 && chartInfo.headGroups.some(t => t.includes('专项视图')) && chartInfo.headGroups.some(t => t.includes('操作')), `[ITEM46-W2-P1P2] stats 头部按钮分组或 4 Tab 契约异常: ${JSON.stringify(chartInfo)}`);

      await page.evaluate(() => {
        db.customPrimaryFolders = window.__w2OrigCp;
        db.customFolders = window.__w2OrigCf;
        db.docs = db.docs.filter(x => x.id !== 987652);
        delete window.__w2OrigCp; delete window.__w2OrigCf; delete window.__w2DocBase;
        nav('manage');
      });
      await page.waitForSelector('main [data-a="openKbOpsStats"]');
      await page.click('main [data-a="openKbOpsStats"]');
      const opsJump = await page.evaluate(() => ({ p: view.p, sub: view.statSub, txt: document.querySelector('main')?.innerText || '' }));
      assert(opsJump.p === 'stats' && opsJump.sub === 'kbops' && opsJump.txt.includes('知识运营'), `[ITEM46-W2-P1P2] manage 知识运营通晒快捷入口跳转失败: ${JSON.stringify(opsJump)}`);
      pass('ITEM46-W2-DYN-DIR-EVAL', 'config 评测集条数动态读取、自定义目录进知识分布图、manage 知识运营通晒快捷入口与 stats 分组');
    } catch (e) {
      await page.evaluate(() => { db.customPrimaryFolders = window.__w2OrigCp || db.customPrimaryFolders; db.customFolders = window.__w2OrigCf || db.customFolders; db.docs = db.docs.filter(x => x.id !== 987652); db.searchEval = (db.searchEval || []).filter(x => x.id !== 'EVAL-I46-W2'); nav('home', {}, true); }).catch(() => {});
      fail('ITEM46-W2-DYN-DIR-EVAL', '动态评测集与自定义目录统计', e.message);
    }

    // 3. 多店店长 openPerson / switchLearnDemo、tech/support 任务边界、addTopic 权限与 config 顶栏高亮、纯函数概览
    try {
      const multiStore = await page.evaluate(() => {
        switchActor('hq');
        const mgrPrimaryStore = people[roles.manager[2]][2];
        const idx2 = people.findIndex(p => p[2] && p[2] !== mgrPrimaryStore);
        const st2 = people[idx2][2];
        const origExtra = roles.manager[6];
        roles.manager[6] = [st2];
        try {
          switchActor('manager');
          const gOpen = guardAction('openPerson', String(idx2));
          handle('openPerson', String(idx2));
          const modalTxt = document.querySelector('.modal')?.innerText || '';
          const gSwitch = guardAction('switchLearnDemo', String(idx2), null, String(idx2));
          closeModal();
          switchActor('hq');
          roles.manager[6] = origExtra;
          return { idx2, st2, gOpen, openedName: modalTxt.includes(people[idx2][0]), gSwitch, backActor: whoAmI() };
        } catch (err) {
          roles.manager[6] = origExtra; closeModal();
          return { err: err.message };
        }
      });
      assert(!multiStore.err && multiStore.gOpen && multiStore.openedName && multiStore.gSwitch && multiStore.backActor === 'hq', `[ITEM46-W2-P1P2] 多店店长访问第 2 家店员工被误拦: ${JSON.stringify(multiStore)}`);

      const permInfo = await page.evaluate(() => {
        const out = {};
        switchActor('tech');
        out.techTaskNewGuard = guardAction('taskNewModal');
        out.techNudgeGuard = guardAction('taskNudge', 'TSK-NOPE');
        out.techAssignGuard = guardAction('taskAssignModal', 'TSK-NOPE');
        out.techCreateManual = canCreateManualTask();
        const beforeTopics = db.topicsPool.length;
        addTopic({ title: '越权课题测试', kp: 'KP-P01', priority: '中', metric: 'x', note: 'x' });
        out.techAddTopicBlocked = db.topicsPool.length === beforeTopics;
        switchActor('hq');
        nav('tasks');
        out.hqTaskNewGuard = guardAction('taskNewModal');
        out.hqCreateManual = canCreateManualTask();
        nav('config', { cfgSub: 'data' });
        const gear = document.querySelector('header [data-a="go"][data-v="config"]');
        out.gearActive = !!gear?.classList.contains('active');
        out.topActive = [...document.querySelectorAll('.topnav button.active')].map(b => b.innerText);
        out.sideTxt = document.querySelector('aside')?.innerText || '';
        out.sideActive = [...document.querySelectorAll('aside button.active')].map(b => b.innerText).join('|');
        const actorBefore = db.actor;
        const html = rolePermOverviewHtml();
        out.actorUnchanged = db.actor === actorBefore && html.includes('11 角色权限与前后台隔离概览');
        out.topModulesTrainLen = TOP_MODULES.find(m => m.id === 'train')?.items.length;
        out.moduleOfConfig = moduleOfPage('config');
        nav('home', {}, true);
        return out;
      });
      assert(!permInfo.techTaskNewGuard && !permInfo.techNudgeGuard && !permInfo.techAssignGuard && !permInfo.techCreateManual && permInfo.techAddTopicBlocked && permInfo.hqTaskNewGuard && permInfo.hqCreateManual, `[ITEM46-W2-P1P2] tech/support 任务权限收紧或 addTopic 对齐异常: ${JSON.stringify(permInfo)}`);
      assert(permInfo.gearActive && permInfo.topActive.length === 0 && permInfo.sideTxt.includes('全局独立设置') && !permInfo.sideActive.includes('知识库管理') && permInfo.actorUnchanged && permInfo.topModulesTrainLen === 6 && permInfo.moduleOfConfig === 'gov', `[ITEM46-W2-P1P2] config 齿轮激活/侧栏独立或纯函数概览异常: ${JSON.stringify(permInfo)}`);
      pass('ITEM46-W2-PERM-SCOPE', '多店店长跨店员工档案/演示切换放行、tech/support 任务权限收紧、addTopic 对齐 isHQ、config 高亮与纯函数概览');
    } catch (e) {
      await page.evaluate(() => { closeModal(); if (whoAmI() !== 'hq') switchActor('hq'); nav('home', {}, true); }).catch(() => {});
      fail('ITEM46-W2-PERM-SCOPE', '权限范围与 config 高亮', e.message);
    }

    // 4. pfJump 展开 #pf_adv、areaNationwide 勾选框读写与分页筛选器重置
    try {
      await page.evaluate(() => { switchActor('hq'); openProjectForm({}); });
      await page.waitForSelector('#pf_cover');
      await page.evaluate(() => { document.querySelector('#pf_adv').open = false; });
      await page.click('[data-a="pfJump"][data-v="adv"]');
      const advOpen = await page.evaluate(() => document.querySelector('#pf_adv')?.open === true);
      assert(advOpen, '[ITEM46-W2-P1P2] pfJump 点击进阶评估后 #pf_adv 未自动展开');

      const nationBox = page.locator('input[data-pf="areaNationwide"]');
      assert(await nationBox.count() === 1, '[ITEM46-W2-P1P2] projectFormPage 缺少全国勾选框');
      if (await nationBox.isChecked()) await nationBox.uncheck();
      let pfState = await page.evaluate(() => ({ v: pfDraft.areaNationwide, checked: document.querySelector('input[data-pf="areaNationwide"]').checked }));
      assert(pfState.v === false && pfState.checked === false, `[ITEM46-W2-P1P2] 全国取消勾选未写回 areaNationwide: ${JSON.stringify(pfState)}`);
      await nationBox.check();
      pfState = await page.evaluate(() => ({ v: pfDraft.areaNationwide, checked: document.querySelector('input[data-pf="areaNationwide"]').checked, allReg: REGION_LIST.every(r => pfDraft.regions.includes(r)) }));
      assert(pfState.v === true && pfState.checked === true && pfState.allReg, `[ITEM46-W2-P1P2] 全国勾选未写回 areaNationwide/大区: ${JSON.stringify(pfState)}`);
      // 取消某大区自动回到非全国
      await page.evaluate(() => { pfDraft._dirty = false; pfDraft = null; dirty = false; closeModal(); });

      const filterResets = await page.evaluate(() => {
        const fire = (sel, val) => {
          const s = document.querySelector(sel);
          if (!s) return false;
          s.value = val; s.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        };
        const out = {};
        nav('kp', { kpView: 'publish' });
        view.pubPg = 4;
        out.pubFired = fire('select[data-k="pubKp"]', '全部');
        out.pubPg = view.pubPg;

        nav('trainHome', { thMain: 'topics' });
        view.tpPg = 3;
        out.tpFired = fire('select[data-k="tpPri"]', '高');
        out.tpPg = view.tpPg; out.tpPri = view.tpPri;

        nav('tasks');
        view.taskPg = 5;
        out.taskFired = fire('select[data-k="taskPrio"]', 'high');
        out.taskPg = view.taskPg; out.taskPrio = view.taskPrio;
        nav('home', {}, true);
        return out;
      });
      assert(filterResets.pubFired && filterResets.pubPg === 1 && filterResets.tpFired && filterResets.tpPg === 1 && filterResets.tpPri === '高' && filterResets.taskFired && filterResets.taskPg === 1 && filterResets.taskPrio === 'high', `[ITEM46-W2-P1P2] 分页筛选器切换未重置页码为 1: ${JSON.stringify(filterResets)}`);
      pass('ITEM46-W2-FORM-NAV-FILTER', 'pfJump 自动展开 #pf_adv、全国勾选框正确读写 areaNationwide、分页筛选器切换重置页码');
    } catch (e) {
      await page.evaluate(() => { if (typeof pfDraft !== 'undefined' && pfDraft) pfDraft._dirty = false; pfDraft = null; dirty = false; closeModal(); nav('home', {}, true); }).catch(() => {});
      fail('ITEM46-W2-FORM-NAV-FILTER', '项目表单与筛选分页回归', e.message);
    }

    // 5. 全站关键页面文本零指定黑话/错别字 + 受保护契约不变
    try {
      const jargonScan = await page.evaluate(() => {
        switchActor('hq'); closeModal();
        const badWords = ['交时生效', '需Owner', 'SLA 超期', '外部 IAM', 'PII', '未配置槽位', 'scope=trim'];
        const found = [];
        const scan = (label, txt) => { for (const w of badWords) if (txt.includes(w)) found.push(label + ':' + w); };
        const visit = (label, fn) => { fn(); render(true); scan(label, document.querySelector('main')?.innerText || ''); };

        visit('ticket', () => nav('ticket', { sub: 'blind' }));
        nav('ticket', { sub: 'blind' }); handle('feishuDigest', '');
        scan('feishuDigestModal', document.querySelector('.modal')?.innerText || ''); closeModal();
        visit('trainHome.topics', () => nav('trainHome', { thMain: 'topics' }));
        visit('trainHome.home', () => nav('trainHome', { thMain: 'home' }));
        visit('kp.publish', () => nav('kp', { kpView: 'publish' }));
        visit('stats.kbops', () => nav('stats', { statSub: 'kbops' }));
        visit('stats.effect', () => nav('stats', { statSub: 'effect' }));
        visit('stats.roi', () => nav('stats', { statSub: 'roi' }));
        visit('config.rules', () => nav('config', { cfgSub: 'taskRules' }));
        visit('config.data', () => nav('config', { cfgSub: 'data' }));
        visit('kbConfig.knowTpl', () => nav('kbConfig', { kbCfgSub: 'knowTpl' }));
        visit('kbConfig.searchCfg', () => nav('kbConfig', { kbCfgSub: 'searchCfg' }));
        visit('trainConfig.rules', () => nav('trainConfig', { trainCfgSub: 'rules' }));
        visit('manage', () => nav('manage'));
        openProjectForm({});
        pfDraft.type = '新人训'; pfDraft._dirty = false; render(true);
        scan('projectForm.newbie', document.querySelector('main')?.innerText || '');
        pfDraft = null; dirty = false;

        const contracts = {
          trainItems: TOP_MODULES.find(m => m.id === 'train')?.items.length,
          schemaVersion: db.schemaVersion,
          defaultStores: DEFAULT_STORES.length,
          kps: db.kps.length,
          people: people.length,
          classesStrArr: db.projects.every(p => Array.isArray(p.classes) && p.classes.every(c => typeof c === 'string'))
        };
        nav('home', {}, true);
        return { found, contracts };
      });
      assert(jargonScan.found.length === 0, `[ITEM46-W2-P1P2] 页面仍残留指定黑话/错别字: ${JSON.stringify(jargonScan.found)}`);
      const c = jargonScan.contracts;
      assert(c.trainItems === 6 && c.schemaVersion === 8 && c.defaultStores === 7 && c.kps === 32 && c.people === 12 && c.classesStrArr, `[ITEM46-W2-P1P2] 受保护契约被破坏: ${JSON.stringify(c)}`);
      pass('ITEM46-W2-JARGON-CONTRACT', '全站关键页面与弹窗零指定黑话/错别字，TOP_MODULES/schema/stores/kps/people/classes 契约完好');
    } catch (e) {
      await page.evaluate(() => { if (typeof pfDraft !== 'undefined' && pfDraft) pfDraft._dirty = false; pfDraft = null; dirty = false; closeModal(); nav('home', {}, true); }).catch(() => {});
      fail('ITEM46-W2-JARGON-CONTRACT', '文案清零与受保护契约回归', e.message);
    }

    // 6. 三视口（1440 / 1280 / 390）0px 溢出 + 0 console.error/pageerror/原生弹窗
    try {
      for (const w of [1440, 1280, 390]) {
        await page.setViewportSize({ width: w, height: 900 });
        await page.evaluate(() => { switchActor('hq'); closeModal(); });
        const viewsToCheck = [
          ['kbConfig', { kbCfgSub: 'knowTpl' }],
          ['kbConfig', { kbCfgSub: 'searchCfg' }],
          ['stats', { statSub: 'kbops' }],
          ['stats', { statSub: 'effect' }],
          ['stats', { statSub: 'people' }],
          ['config', { cfgSub: 'taskRules' }],
          ['config', { cfgSub: 'data' }],
          ['manage'],
          ['trainConfig', { trainCfgSub: 'rules' }]
        ];
        for (const [pName, extra] of viewsToCheck) {
          const ov = await page.evaluate(({ pName, extra }) => {
            pfDraft = null; dirty = false;
            nav(pName, extra, true);
            return { overflow: document.documentElement.scrollWidth - window.innerWidth, label: view.p + ':' + (view.statSub || view.kbCfgSub || view.cfgSub || '') };
          }, { pName, extra });
          assert(ov.overflow <= 0, `[ITEM46-W2-P1P2] ${w}px 视口页面溢出: ${ov.label} overflow=${ov.overflow}`);
        }
        const pfOv = await page.evaluate(() => {
          openProjectForm({}); pfDraft._dirty = false;
          const overflow = document.documentElement.scrollWidth - window.innerWidth;
          pfDraft = null; dirty = false;
          return overflow;
        });
        assert(pfOv <= 0, `[ITEM46-W2-P1P2] ${w}px 视口 projectFormPage 溢出: ${pfOv}`);

        await page.evaluate(() => { nav('vehAdmin', { modelId: '', vehAdminTab: 'own' }, true); openVehBaseModal('新一代 SU7'); });
        const modalFit = await page.evaluate(() => {
          const m = document.querySelector('.modal');
          const r = m?.getBoundingClientRect();
          return { overflow: document.documentElement.scrollWidth - window.innerWidth, right: r?.right || 0, vw: window.innerWidth };
        });
        assert(modalFit.overflow <= 0 && modalFit.right <= modalFit.vw + 1, `[ITEM46-W2-P1P2] ${w}px 视口车型主档弹窗溢出: ${JSON.stringify(modalFit)}`);
        await page.evaluate(() => closeModal());
      }
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.evaluate(() => { pfDraft = null; dirty = false; switchActor('hq'); nav('home', {}, true); });
      assert(w2Errors.length === 0 && w2Dialogs.length === 0, `[ITEM46-W2-P1P2] 存在 console/pageerror 或原生弹窗: ${JSON.stringify({ w2Errors, w2Dialogs })}`);
      pass('ITEM46-W2-VIEWPORTS', '1440/1280/390 三视口 Wave 2 相关页面与弹窗 0px 溢出，全程 0 console.error/pageerror/原生弹窗');
    } catch (e) {
      await page.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
      await page.evaluate(() => { pfDraft = null; dirty = false; closeModal(); switchActor('hq'); nav('home', {}, true); }).catch(() => {});
      fail('ITEM46-W2-VIEWPORTS', '三视口与零报错零弹窗回归', `${e.message} | errors=${JSON.stringify(w2Errors)} dialogs=${JSON.stringify(w2Dialogs)}`);
    }
  } finally {
    page.off('pageerror', w2OnPageErr);
    page.off('console', w2OnConsole);
    page.off('dialog', w2OnDlg);
  }

  // I18: 零控制台报错
  if (errors.length === 0) {
    pass('I18', '全流程零控制台报错');
  } else {
    fail('I18', '全流程零控制台报错', errors.join(' | '));
  }

  await browser.close();
  const failed = results.filter(r => !r.ok);
  console.log(`\nSummary: ${results.length - failed.length}/${results.length} passed`);
  if (failed.length) process.exit(1);
}

run().catch(e => { console.error(e); process.exit(1); });
