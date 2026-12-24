'use strict';

let timeTapCount = 0;
let timeTapTimer = null;

function scaleStage() {
  const scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
  document.getElementById('stage').style.transform = `translate(-50%, -50%) scale(${scale})`;
}

function initCreateDraft() {
  const stats = makeStats(230, 610);
  Game.createDraft = {
    gender: 'female', name: '沈清和', age: 18, stats,
    bonus: Object.fromEntries(STAT_DEFS.map(stat => [stat.id, 0])), remaining: 300
  };
  renderCreatePage();
}

function renderCreatePage() {
  const draft = Game.createDraft;
  if (!draft) return;
  const content = document.getElementById('create-content');
  content.innerHTML = `
    <div class="creation-layout">
      <aside class="creation-aside">
        <section class="panel-section"><div class="section-heading"><h3>身份</h3></div>
          <div class="field"><label>性别</label><div class="choice-group"><button class="choice-button ${draft.gender === 'female' ? 'active' : ''}" data-action="create-gender" data-gender="female">女子</button><button class="choice-button ${draft.gender === 'male' ? 'active' : ''}" data-action="create-gender" data-gender="male">男子</button></div></div>
          <div class="field" style="margin-top:27px"><label for="create-name">姓名</label><input id="create-name" maxlength="12" value="${esc(draft.name)}"></div>
          <div class="field" style="margin-top:27px"><label for="create-age">年龄</label><input id="create-age" type="number" min="18" max="80" value="${draft.age}"></div>
        </section>
        <section class="panel-section"><div class="section-heading"><h3>初入世间</h3></div>
          <p class="prose muted">女子将由宫中授予初始位分；男子从城外平民身份开始。开始之后，性别不可更改。</p>
          <div class="action-row"><button class="ink-button" data-action="reroll-all">重随机遇</button></div>
        </section>
      </aside>
      <section class="creation-main">
        <div class="section-heading"><h3>先天资质</h3><small>点选数值可重新随机</small><span class="points-count" style="margin-left:auto">余点 ${draft.remaining}</span></div>
        <div class="create-stat-list">${STAT_DEFS.map(def => `<div class="create-stat"><b>${def.name}</b><button class="stat-number" data-action="reroll-stat" data-stat="${def.id}">${draft.stats[def.id]}</button><button class="step" data-action="stat-step" data-step="-10" data-stat="${def.id}" aria-label="减少">－</button><button class="step" data-action="stat-step" data-step="10" data-stat="${def.id}" aria-label="增加">＋</button></div>`).join('')}</div>
        <div class="prose muted" style="font-size:18px;margin-top:17px">每次增减 10 点；额外点数共 300 点。仅创建角色时显示具体数值。</div>
        <div class="action-row" style="margin-top:42px;justify-content:flex-end"><button class="ink-button" data-action="begin-game">踏入此世</button></div>
      </section>
    </div>`;
}

function renderMap() {
  const region = REGIONS.find(item => item.id === UI.mapRegion) || REGIONS[0];
  const globalOverrides = readJSON('bcsm_global_image_overrides', {});
  document.getElementById('map-image').style.backgroundImage = `url("${Game.state?.imageOverrides?.[`map_${region.id}`] || globalOverrides[`map_${region.id}`] || region.map}")`;
  document.getElementById('map-region-tabs').innerHTML = REGIONS.map(item => `<button data-action="map-region" data-region="${item.id}" class="${item.id === region.id ? 'active' : ''}">${item.name}</button>`).join('');
  const locations = LOCATIONS.filter(item => item.region === region.id);
  document.getElementById('map-location-list').innerHTML = locations.map(item => `<button class="location-choice" data-action="map-location" data-location="${item.id}">${item.name}</button>`).join('');
  document.getElementById('map-note').textContent = `当前区域 · ${region.name}　｜　选择一处地点前往`;
}

function audioClick() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const volume = (Game.state?.settings?.sfx ?? 65) / 100;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(510, ctx.currentTime + .035);
    gain.gain.setValueAtTime(.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(Math.max(.0001, volume * .055), ctx.currentTime + .006);
    gain.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + .075);
    osc.connect(gain).connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + .08);
    osc.onended = () => ctx.close();
  } catch (error) { console.info('当前浏览器未启用音频。'); }
}

async function compressImage(file) {
  if (file.size > 14 * 1024 * 1024) throw new Error(`${file.name} 超过 14MB，暂不导入。`);
  const bitmap = await createImageBitmap(file);
  const maxSide = 1800;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  return canvas.toDataURL('image/webp', .84);
}

function getAssetRole(category) {
  const value = String(category || '');
  if (value.includes('玩家女') || value.includes('女主')) return 'userFemale';
  if (value.includes('玩家男') || value.includes('男主')) return 'userMale';
  if (value.includes('女帝') || value.includes('皇帝装')) return 'userFemaleEmperor';
  if (value === '封面') return 'cover';
  if (value === '设置') return 'settings';
  if (value === '皇帝') return 'emperor';
  if (value === '女妃') return 'consortFemale';
  if (value === '男妃') return 'consortMale';
  if (value.startsWith('NPC库:')) {
    const sprite = SPRITE_LIBRARIES.find(item => item.category === value);
    if (sprite) return `npcLibrary_${sprite.id}`;
  }
  const characterMatch = value.match(/^人物立绘:(.+)$/);
  if (characterMatch) { const npc = NPC_SEED.find(item => item.name === characterMatch[1]); if (npc) return `character_${npc.id}`; }
  const region = REGIONS.find(item => value === `地图:${item.name}`);
  if (region) return `map_${region.id}`;
  const match = value.match(/^地点:(.+):(昼|暮|夜)$/);
  if (match) {
    const location = LOCATIONS.find(item => item.name === match[1]);
    if (location) return `location_${location.id}_${({ '昼': 'day', '暮': 'dusk', '夜': 'night' })[match[2]]}`;
  }
  return null;
}

function applyAssetToGame(asset) {
  const role = getAssetRole(asset.category);
  if (!role) { UI.toast('此分类暂未设置自动替换位置'); return; }
  const src = asset.src || asset.url;
  if (Game.state) {
    Game.state.imageOverrides[role] = src;
    if (role === 'userFemale' && Game.state.player.gender === 'female') Game.state.player.portrait = src;
    if (role === 'userMale' && Game.state.player.gender === 'male') Game.state.player.portrait = src;
    if (role === 'emperor') { const npc = Game.npcById('emperor'); if (npc) npc.portrait = src; }
    Game.persist();
  } else {
    const overrides = readJSON('bcsm_global_image_overrides', {});
    overrides[role] = src;
    writeJSON('bcsm_global_image_overrides', overrides);
  }
  if (role === 'cover') document.querySelector('.cover-image').style.backgroundImage = `url("${src}")`;
  if (role === 'settings') ASSETS.settings = src;
  if (role === 'emperor') ASSETS.emperor = src;
  if (role === 'consortFemale') ASSETS.consortFemale = src;
  if (role === 'consortMale') ASSETS.malePortrait = src;
  if (role.startsWith('npcLibrary_')) {
    if (Game.state) {
      const lib = role.slice('npcLibrary_'.length);
      const targetIds = { eunuch: ['eunuch'], maid: ['attendant'], official: ['minister'], merchant: ['merchant'], emperor: ['emperor'], female_consort: ['consort_lan','consort_yu'], male_consort: [], civilian_male: [], civilian_female: ['commoner_female'], guard: ['guard'], child: ['child'], other: ['dowager','prince'] }[lib] || [];
      Game.state.characters.filter(npc => targetIds.includes(npc.id)).forEach(npc => npc.portrait = src);
      Game.state.imageOverrides[role] = src; Game.persist();
    }
  }
  if (role.startsWith('character_') && Game.state) { const npc = Game.npcById(role.slice('character_'.length)); if (npc) npc.portrait = src; Game.persist(); }
  if (role === 'consortFemale' && Game.state) Game.state.characters.filter(npc => npc.category === '后宫' && npc.gender === '女').forEach(npc => npc.portrait = src);
  if (role === 'consortMale' && Game.state) Game.state.characters.filter(npc => npc.category === '后宫' && npc.gender === '男').forEach(npc => npc.portrait = src);
  if (role.startsWith('map_') || role.startsWith('location_')) UI.refreshGame();
  if (Game.state) UI.refreshGame();
  UI.toast(`已应用素材：${asset.name}`);
}

async function handleAssetFiles(files) {
  if (!files?.length) return;
  let added = 0;
  for (const file of Array.from(files)) {
    if (!file.type.startsWith('image/')) continue;
    try {
      const src = await compressImage(file);
      await AssetDB.add({ id: `local-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`, name: file.name.replace(/\.[^.]+$/, ''), category: '未分类', src, mime: 'image/webp', size: src.length, createdAt: new Date().toISOString() });
      added += 1;
    } catch (error) { UI.toast(error.message || '图片导入失败'); }
  }
  UI.renderPage('assets');
  UI.toast(`已收录 ${added} 张本地图片`);
}

function backFromPage() {
  if (Game.state) UI.showScreen('game-screen');
  else UI.showScreen('cover-screen');
}

function actionFromElement(button) {
  const action = button.dataset.action;
  if (!action) return;
  audioClick();
  const data = button.dataset;
  switch (action) {
    case 'cover-start': initCreateDraft(); UI.showScreen('create-screen'); break;
    case 'cover-continue': {
      const saved = loadCurrentState();
      if (saved?.player) { Game.setState(saved); UI.showScreen('game-screen'); }
      else UI.toast('尚无可继续的进度');
      break;
    }
    case 'cover-multiplayer': UI.toast('双人共游将在接入 Discord 与云端同步后开放'); break;
    case 'cover-settings': UI.showPage('settings'); break;
    case 'cover-update': UI.showPage('update'); break;
    case 'back-cover': case 'page-back': backFromPage(); break;
    case 'fullscreen': toggleFullscreen(); break;
    case 'create-gender': Game.createDraft.gender = data.gender; renderCreatePage(); break;
    case 'reroll-all': {
      const d = Game.createDraft;
      d.stats = makeStats(230, 610); d.remaining = 300; d.bonus = Object.fromEntries(STAT_DEFS.map(s => [s.id, 0])); renderCreatePage();
      break;
    }
    case 'reroll-stat': {
      const d = Game.createDraft; const id = data.stat;
      d.stats[id] = Math.min(1000, randomInt(230, 720) + (d.bonus[id] || 0)); renderCreatePage();
      break;
    }
    case 'stat-step': {
      const d = Game.createDraft; const id = data.stat; const step = Number(data.step);
      if (step > 0) {
        if (d.remaining < step || d.stats[id] + step > 1000) { UI.toast('可分配点数不足或已达上限'); break; }
        d.stats[id] += step; d.bonus[id] += step; d.remaining -= step;
      } else {
        if (d.bonus[id] < Math.abs(step)) { UI.toast('只能收回已分配的点数'); break; }
        d.stats[id] += step; d.bonus[id] += step; d.remaining -= step;
      }
      renderCreatePage(); break;
    }
    case 'begin-game': {
      const d = Game.createDraft;
      d.name = document.getElementById('create-name').value.trim();
      d.age = Number(document.getElementById('create-age').value);
      if (!d.name) { UI.toast('请先填写姓名'); break; }
      if (!Number.isFinite(d.age) || d.age < 18 || d.age > 80) { UI.toast('年龄请输入 18 至 80 之间的数字'); break; }
      Game.start({ gender: d.gender, name: d.name, age: d.age, stats: clone(d.stats), skills: makeSkills() });
      break;
    }
    case 'toggle-time': {
      timeTapCount += 1; clearTimeout(timeTapTimer); timeTapTimer = setTimeout(() => { timeTapCount = 0; }, 1800);
      if (timeTapCount >= 7) { Game.unlockCheat(); timeTapCount = 0; }
      else { UI.timeCollapsed = !UI.timeCollapsed; UI.refreshGame(); }
      break;
    }
    case 'open-map': UI.mapRegion = Game.state.activeRegion || Game.currentLocation().region; renderMap(); UI.showScreen('map-screen'); break;
    case 'close-map': UI.showScreen('game-screen'); break;
    case 'map-region': UI.mapRegion = data.region; renderMap(); break;
    case 'map-location': Game.moveTo(data.location); break;
    case 'open-characters': UI.showPage('characters', { category: '全部' }); break;
    case 'open-inventory': UI.showPage('inventory'); break;
    case 'open-attributes': UI.showPage('attributes', { tab: 'identity' }); break;
    case 'open-journal': UI.showPage('journal', { category: '全部' }); break;
    case 'open-menu': UI.showPage('menu'); break;
    case 'open-settings': UI.showPage('settings'); break;
    case 'open-updates': UI.showPage('update'); break;
    case 'open-tutorial': UI.showPage('tutorial'); break;
    case 'open-saves': UI.showPage('saves'); break;
    case 'open-assets': UI.showPage('assets'); break;
    case 'open-cheat': UI.showPage('cheat'); break;
    case 'open-character': UI.showPage('character', { id: data.id }); break;
    case 'character-filter': UI.showPage('characters', { category: data.category }); break;
    case 'attribute-tab': UI.showPage('attributes', { tab: data.tab }); break;
    case 'journal-filter': UI.showPage('journal', { category: data.category }); break;
    case 'dialogue-next': Game.nextDialogue(); break;
    case 'toggle-auto': Game.toggleAuto(); break;
    case 'advance-period': Game.advancePeriod(); break;
    case 'advance-month': Game.advanceMonth(); break;
    case 'advance-year': Game.advanceYear(); break;
    case 'save-slot': Game.saveSlot(data.slot); break;
    case 'load-slot': Game.loadSlot(data.slot); break;
    case 'export-save': if (Game.state) { exportStateFile(Game.state); UI.toast('存档文件已生成'); } else UI.toast('当前没有可导出的进度'); break;
    case 'import-save': document.getElementById('import-save-input').click(); break;
    case 'request-persist': requestPersistentStorage().then(ok => UI.toast(ok ? '已申请持久化存储' : '浏览器未授予持久化权限')); break;
    case 'test-sound': audioClick(); UI.toast('已试听'); break;
    case 'save-player-notes': {
      Game.state.player.mood = document.getElementById('player-mood').value.trim();
      Game.state.player.impression = document.getElementById('player-impression').value;
      Game.persist(); UI.toast('已记下心念'); break;
    }
    case 'save-npc-impression': {
      const npc = Game.npcById(data.id); if (npc) npc.impression = document.getElementById('npc-impression').value;
      Game.persist(); UI.toast('印象已保存'); break;
    }
    case 'talk-npc': UI.showScreen('game-screen'); Game.meetNpc(data.id); break;
    case 'intrigue-npc': Game.attemptIntrigue(data.id); break;
    case 'pick-asset-files': document.getElementById('asset-file-input').click(); break;
    case 'add-asset-urls': addAssetUrls(); break;
    case 'remove-asset': removeAsset(data.id, data.local === '1'); break;
    case 'use-asset': useAsset(data.id, data.local === '1'); break;
    case 'apply-cheat': applyCheat(); break;
    case 'close-cheat': UI.showPage('menu'); break;
    default: break;
  }
}

function addAssetUrls() {
  const text = document.getElementById('asset-url-list')?.value || '';
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const assets = readJSON(STORAGE_KEYS.customAssets, []);
  let added = 0;
  for (const line of lines) {
    const parts = line.split('|').map(part => part.trim());
    if (parts.length < 2) continue;
    const [name, url, category = '未分类'] = parts;
    try {
      const parsed = new URL(url);
      if (!['http:', 'https:'].includes(parsed.protocol)) continue;
      assets.push({ id: `url-${Date.now()}-${added}-${Math.random().toString(16).slice(2, 5)}`, name: name || '未命名素材', url: parsed.href, src: parsed.href, category, createdAt: new Date().toISOString() });
      added += 1;
    } catch { /* 忽略格式错误的行 */ }
  }
  writeJSON(STORAGE_KEYS.customAssets, assets);
  UI.renderPage('assets');
  UI.toast(`已收录 ${added} 条图片直链`);
}

async function removeAsset(id, local) {
  if (local) await AssetDB.remove(id).catch(() => {});
  else {
    const assets = readJSON(STORAGE_KEYS.customAssets, []).filter(item => item.id !== id);
    writeJSON(STORAGE_KEYS.customAssets, assets);
  }
  UI.renderPage('assets');
  UI.toast('素材已移除');
}

async function useAsset(id, local) {
  let asset;
  if (local) asset = (await AssetDB.all()).find(item => item.id === id);
  else asset = readJSON(STORAGE_KEYS.customAssets, []).find(item => item.id === id);
  if (asset) applyAssetToGame(asset);
}

async function updateAssetCategory(id, local, category) {
  if (local) {
    const items = await AssetDB.all().catch(() => []);
    const item = items.find(entry => entry.id === id);
    if (item) { item.category = category; await AssetDB.add(item); }
  } else {
    const items = readJSON(STORAGE_KEYS.customAssets, []);
    const item = items.find(entry => entry.id === id);
    if (item) { item.category = category; writeJSON(STORAGE_KEYS.customAssets, items); }
  }
  UI.toast('素材分类已更新');
}

function applyCheat() {
  const s = Game.state;
  const readNum = (id, fallback, min, max) => Math.max(min, Math.min(max, Number(document.getElementById(id)?.value ?? fallback) || fallback));
  s.player.name = document.getElementById('cheat-name').value.trim() || s.player.name;
  s.player.age = readNum('cheat-age', s.player.age, 18, 99);
  s.player.status = document.getElementById('cheat-status').value.trim() || s.player.status;
  s.player.rank = document.getElementById('cheat-rank').value.trim() || s.player.rank;
  s.player.title = document.getElementById('cheat-title').value.trim() || s.player.title;
  s.world.silver = readNum('cheat-silver', s.world.silver, 0, 99999999);
  s.world.monthDays = readNum('cheat-month-days', s.world.monthDays, 1, 60);
  s.world.year = readNum('cheat-year', s.world.year, 1, 9999);
  s.world.month = readNum('cheat-month', s.world.month, 1, 12);
  s.world.day = readNum('cheat-day', s.world.day, 1, s.world.monthDays);
  s.world.period = readNum('cheat-period', s.world.period, 0, 3);
  STAT_DEFS.forEach(def => { s.player.stats[def.id] = readNum(`cheat-stat-${def.id}`, s.player.stats[def.id], 1, 1000); });
  const target = s.characters.find(c => c.id === document.getElementById('cheat-character').value) || s.characters[0];
  STAT_DEFS.forEach(def => { target.stats[def.id] = readNum(`cheat-npc-stat-${def.id}`, target.stats[def.id], 1, 1000); });
  Game.persist(); UI.refreshGame(); UI.toast('制霸参数已应用');
}

async function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen?.();
      try { await screen.orientation?.lock?.('landscape'); } catch { /* 设备不支持横屏锁定时忽略 */ }
    } else {
      await document.exitFullscreen?.();
      try { screen.orientation?.unlock?.(); } catch { /* ignore */ }
    }
  } catch (error) { UI.toast('当前浏览器未允许全屏'); }
}

// 页面事件代理

document.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  if (button.dataset.action === 'toggle-auto') event.stopPropagation();
  actionFromElement(button);
});

document.addEventListener('input', event => {
  const target = event.target;
  if (target.id === 'create-name' && Game.createDraft) Game.createDraft.name = target.value;
  if (target.id === 'create-age' && Game.createDraft) Game.createDraft.age = Number(target.value);
  if (target.dataset.setting && Game.state) {
    const key = target.dataset.setting;
    if (key === 'monthDays') {
      const days = Math.max(1, Math.min(60, Number(target.value) || 3));
      target.value = days;
      if (Game.state) { Game.state.world.monthDays = days; Game.state.world.day = Math.min(Game.state.world.day, days); }
      const prefs = readJSON('bcsm_global_settings', {}); prefs.monthDays = days; writeJSON('bcsm_global_settings', prefs);
    } else {
      const prefs = readJSON('bcsm_global_settings', {}); prefs[key] = Number(target.value); writeJSON('bcsm_global_settings', prefs);
      if (Game.state) Game.state.settings[key] = Number(target.value);
    }
    const output = document.getElementById(`output-${key}`);
    if (output) output.textContent = `${target.value}${key === 'autoSpeed' ? '秒' : key === 'textSpeed' ? '' : key === 'monthDays' ? ' 日' : '%'}`;
    if (Game.state) Game.persist();
  }
});

document.addEventListener('change', event => {
  if (event.target.id === 'import-save-input') {
    const file = event.target.files?.[0];
    if (file) importStateFile(file).then(state => { Game.setState(state); UI.showScreen('game-screen'); UI.toast('存档导入成功'); }).catch(error => UI.toast(error.message || '导入失败'));
    event.target.value = '';
  }
  if (event.target.id === 'asset-file-input') {
    handleAssetFiles(event.target.files);
    event.target.value = '';
  }
  if (event.target.hasAttribute('data-asset-category')) {
    updateAssetCategory(event.target.dataset.id, event.target.dataset.local === '1', event.target.value);
  }
  if (event.target.id === 'cheat-character') {
    const npc = Game.npcById(event.target.value);
    if (npc) STAT_DEFS.forEach(def => { const input = document.getElementById(`cheat-npc-stat-${def.id}`); if (input) input.value = npc.stats[def.id]; });
  }
});

// 初始化
window.addEventListener('resize', scaleStage);
window.addEventListener('orientationchange', scaleStage);
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.getElementById('map-screen').classList.contains('active')) UI.showScreen('game-screen');
  if (event.key === 'F11') { /* 让浏览器处理 */ }
});

const initialImageOverrides = readJSON('bcsm_global_image_overrides', {});
Object.entries(initialImageOverrides).forEach(([key, value]) => {
  if (['emperor','consortFemale','consortMale','settings'].includes(key)) {
    if (key === 'consortMale') ASSETS.malePortrait = value;
    else ASSETS[key] = value;
  }
});
if (initialImageOverrides.cover) document.querySelector('.cover-image').style.backgroundImage = `url("${initialImageOverrides.cover}")`;

const dialogueOrnament = document.getElementById('dialogue-ornament');
if (dialogueOrnament) dialogueOrnament.addEventListener('error', () => dialogueOrnament.classList.add('hidden'), { once: true });
Game.init();
scaleStage();
if (Game.state) {
  UI.showScreen('cover-screen');
  UI.refreshGame();
} else {
  UI.showScreen('cover-screen');
}
