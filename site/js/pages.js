'use strict';

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}
function iconText(text) { return `<span aria-hidden="true">${text}</span>`; }

const UI = {
  pageName: null,
  pageParams: {},
  mapRegion: 'harem',
  timeCollapsed: false,
  toast(text) {
    const node = document.getElementById('toast');
    node.textContent = text;
    node.classList.add('show');
    clearTimeout(Game.toastTimer);
    Game.toastTimer = setTimeout(() => node.classList.remove('show'), 2200);
  },
  showScreen(id) {
    document.querySelectorAll('.screen').forEach(screen => screen.classList.remove('active'));
    document.getElementById(id)?.classList.add('active');
  },
  refreshGame() {
    if (!Game.state) return;
    const state = Game.state;
    const location = Game.currentLocation();
    const region = Game.currentRegion();
    const scene = document.getElementById('scene-background');
    const periodKey = state.world.period >= 3 ? 'night' : state.world.period === 2 ? 'dusk' : 'day';
    const globalOverrides = readJSON('bcsm_global_image_overrides', {});
    const roleKey = `location_${location.id}_${periodKey}`;
    const custom = state.imageOverrides?.[roleKey] || globalOverrides[roleKey] || state.imageOverrides?.[`location_${location.id}`];
    const img = custom || location.image || region.map;
    scene.style.backgroundImage = `url("${img}")`;
    document.getElementById('time-year').textContent = Game.timeLabel();
    document.getElementById('game-title').textContent = GAME_CONFIG.title;
    document.getElementById('time-date').textContent = Game.dateLabel();
    document.getElementById('silver-value').textContent = Number(state.world.silver || 0).toLocaleString('zh-CN');
    document.getElementById('location-region').textContent = region.name;
    document.getElementById('location-name').textContent = location.name;
    document.getElementById('user-portrait').src = Game.playerPortrait();
    const avatar = document.getElementById('time-avatar');
    avatar.innerHTML = `<img src="${esc(Game.playerPortrait())}" alt="玩家头像">`;
    document.getElementById('time-pill').classList.toggle('collapsed', this.timeCollapsed);
    document.getElementById('auto-button').classList.toggle('active', state.settings.autoEnabled);
    const npc = Game.npcById(state.currentNpcId);
    const npcSprite = document.getElementById('npc-sprite');
    if (npc) {
      npcSprite.classList.remove('hidden');
      document.getElementById('npc-portrait').src = npc.portrait || ASSETS.malePortrait;
      document.getElementById('npc-name-tag').textContent = npc.name;
    } else {
      npcSprite.classList.add('hidden');
    }
    const gameTitle = state.player.gender === 'female' ? `${state.player.name} · ${state.player.rank}` : `${state.player.name} · 平民`;
    document.title = `${gameTitle} · 未定名`;
  },
  showPage(name, params = {}) {
    this.pageName = name;
    this.pageParams = params;
    this.renderPage(name, params);
    this.showScreen(name === 'create' ? 'create-screen' : 'page-screen');
  },
  renderPage(name, params = {}) {
    this.pageName = name;
    const titles = {
      settings: ['设置', '偏好与体验'], update: ['更新', '更新记录'], tutorial: ['教程', '行走于世'],
      menu: ['菜单', '行止之间'], saves: ['存档', '保存与读取'], attributes: ['属性', '人物档案'],
      characters: ['人物', '芸芸众生'], character: ['人物详情', '一人一面'], journal: ['记事', '来往与见闻'],
      inventory: ['背包', '随身之物'], assets: ['素材管理', '立绘与场景'], cheat: ['制霸', '隐秘权限']
    };
    const [title, eyebrow] = titles[name] || ['页面', '档案'];
    document.getElementById('page-title').textContent = title;
    document.getElementById('page-eyebrow').textContent = eyebrow;
    const pageBg = document.getElementById('page-background');
    pageBg.style.backgroundImage = name === 'settings' ? `url("${ASSETS.settings}")` : `url("${Game.state ? Game.currentRegion().map : ASSETS.cover}")`;
    pageBg.style.filter = name === 'settings' ? 'brightness(.92) saturate(.86)' : 'brightness(.78) saturate(.78)';
    document.getElementById('page-tools').innerHTML = '';
    const content = document.getElementById('page-content');
    if (name === 'assets') {
      content.innerHTML = '<p class="prose muted">正在整理素材清单……</p>';
      this.assetsMarkup().then(html => { if (this.pageName === 'assets') content.innerHTML = html; }).catch(() => { if (this.pageName === 'assets') content.innerHTML = '<p class="prose">素材清单暂时无法读取。</p>'; });
    } else {
      content.innerHTML = this.pageMarkup(name, params);
    }
    content.scrollTop = 0;
  },
  pageMarkup(name, params) {
    switch (name) {
      case 'settings': return this.settingsMarkup();
      case 'update': return this.updateMarkup();
      case 'tutorial': return this.tutorialMarkup();
      case 'menu': return this.menuMarkup();
      case 'saves': return this.savesMarkup();
      case 'attributes': return this.attributesMarkup(params.tab || 'identity');
      case 'characters': return this.charactersMarkup(params.category || '全部');
      case 'character': return this.characterMarkup(params.id);
      case 'journal': return this.journalMarkup(params.category || '全部');
      case 'inventory': return this.inventoryMarkup();
      case 'assets': return this.assetsMarkup();
      case 'cheat': return this.cheatMarkup();
      default: return '<p class="prose">此处暂未开放。</p>';
    }
  },
  settingsMarkup() {
    const s = Game.state?.settings || { bgm: 55, sfx: 65, textSpeed: 42, autoSpeed: 4 };
    return `
      <section class="panel-section">
        <div class="section-heading"><h3>声音</h3><small>音量独立调节</small></div>
        ${this.settingSlider('bgm', '背景音乐', s.bgm, '%')}
        ${this.settingSlider('sfx', '点击音效', s.sfx, '%')}
        <div class="action-row"><button class="inline-link" data-action="test-sound">试听点击音</button><span class="muted" style="font-size:18px">当前原型以轻量合成音作测试，尚未配置正式曲目。</span></div>
      </section>
      <section class="panel-section">
        <div class="section-heading"><h3>文字</h3><small>阅读节奏</small></div>
        ${this.settingSlider('textSpeed', '文字速度', s.textSpeed, '')}
        ${this.settingSlider('autoSpeed', '自动播放间隔', s.autoSpeed, '秒', 1, 10)}
      </section>
      <section class="panel-section">
        <div class="section-heading"><h3>历法</h3><small>每日四个时辰</small></div>
        <div class="setting-row"><label for="setting-monthDays">每月天数</label><input id="setting-monthDays" type="number" min="1" max="60" value="${Game.state?.world.monthDays || readJSON('bcsm_global_settings', {}).monthDays || 3}" data-setting="monthDays"><output id="output-monthDays">${Game.state?.world.monthDays || readJSON('bcsm_global_settings', {}).monthDays || 3} 日</output></div>
      </section>
      <section class="panel-section">
        <div class="section-heading"><h3>存储</h3></div>
        <p class="prose muted">浏览器本地存档可在此设备继续使用。建议定期导出文件备份。</p>
        <div class="action-row"><button class="ink-button" data-action="request-persist">申请持久化</button><button class="ink-button" data-action="open-saves">存档管理</button></div>
      </section>`;
  },
  settingSlider(key, label, value, suffix, min = 0, max = 100) {
    return `<div class="setting-row"><label for="setting-${key}">${label}</label><input id="setting-${key}" type="range" min="${min}" max="${max}" value="${value}" data-setting="${key}"><output id="output-${key}">${value}${suffix}</output></div>`;
  },
  updateMarkup() {
    return `<div class="tabs"><button class="active" data-action="open-updates">更新记录</button><button data-action="open-tutorial">教程</button></div>
      <section class="panel-section"><div class="section-heading"><h3>原型初版</h3><small>2026 · 基础框架</small></div>
        <div class="prose">本次建立了全新的单机基础框架。后续更新会持续记录在这里。</div>
        <details class="update-detail" open><summary>已完成</summary><ul class="prose"><li>16:9 横屏舞台与竖屏旋转提示。</li><li>封面、角色创建、主界面和全屏模式。</li><li>四个区域地图、地点选择与场景切换。</li><li>人物分类、人物详情、属性与才艺分栏。</li><li>四时辰时间推进、转月、转年与月天数设置入口。</li><li>记事、背包、本地存档、导入与导出。</li><li>设置、更新、教程与素材管理页面。</li><li>隐藏制霸入口与基础的随机事件骨架。</li></ul></details>
        <details class="update-detail"><summary>后续计划</summary><ul class="prose"><li>完善人物关系、NPC 每日行为与更多随机事件。</li><li>增加地点专属场景图、昼暮夜切换。</li><li>接入 Supabase 云存档、Discord 身份校验与双人同步。</li><li>在后端接入可控的 NPC 对话 API。</li></ul></details>
      </section>`;
  },
  tutorialMarkup() {
    return `<div class="tabs"><button data-action="open-updates">更新记录</button><button class="active" data-action="open-tutorial">教程</button></div>
      <section class="panel-section"><details class="update-detail" open><summary>开始一段新篇</summary><p class="prose">在封面选择“开始新篇”，填写姓名、年龄与性别。创建页面里的数值可以重新随机，也可以使用额外点数调整。进入游戏后，属性会转换为文字等级，不再直接显示数字。</p></details>
      <details class="update-detail"><summary>地图与地点</summary><p class="prose">点击主界面右侧“地图”，先选择皇宫、后宫、宫外或郊外，再点选地点。场景图可在素材管理中逐步替换。</p></details>
      <details class="update-detail"><summary>人物与记事</summary><p class="prose">人物按身份分类，点选人物可查看详情、心境、特质与关系。每日推进时辰后，人物可能产生新的行动记录，相关内容会写入记事。</p></details>
      <details class="update-detail"><summary>存档与备份</summary><p class="prose">游戏菜单中可以保存到多个本地档位，也可以导出 JSON 文件。换设备时使用导入存档恢复。API 密钥不属于存档内容。</p></details>
      <details class="update-detail"><summary>素材管理</summary><p class="prose">可以粘贴图片直链或一次选择多张本地图片。直链和本地素材会保存在当前浏览器；本地图片不会自动上传到云端，因此朋友的设备暂时无法看到，联机阶段需要接入云存储。</p></details>
      <details class="update-detail"><summary>制霸模式</summary><p class="prose">连续点击主界面左上角时间头像七次，可开启隐藏权限入口。制霸可调整部分世界参数，适合测试，不建议在正式存档中随意改动。</p></details>
      </section>`;
  },
  menuMarkup() {
    const unlocked = Game.state?.cheatUnlocked;
    return `<div class="menu-tiles">
      <button class="menu-tile" data-action="open-saves"><span>▧</span><b>存档</b><small>保存当前进度</small></button>
      <button class="menu-tile" data-action="open-saves"><span>▤</span><b>读档</b><small>读取已有进度</small></button>
      <button class="menu-tile" data-action="open-settings"><span>⚙</span><b>设置</b><small>声音与阅读节奏</small></button>
      <button class="menu-tile" data-action="open-updates"><span>✧</span><b>更新</b><small>查看版本记录</small></button>
      <button class="menu-tile" data-action="open-assets"><span>◫</span><b>素材管理</b><small>立绘与场景图</small></button>
      <button class="menu-tile" data-action="export-save"><span>⇩</span><b>导出存档</b><small>备份为文件</small></button>
      ${unlocked ? '<button class="menu-tile" data-action="open-cheat"><span>◇</span><b>制霸</b><small>隐秘权限</small></button>' : ''}
      <button class="menu-tile" data-action="back-cover"><span>⌂</span><b>返回封面</b><small>暂离当前篇章</small></button>
      </div>`;
  },
  savesMarkup() {
    const slots = getSaveSlots();
    let cards = '';
    for (let i = 1; i <= 9; i++) {
      const item = slots[String(i)];
      const text = item ? this.formatSaveInfo(item) : '空存档位';
      cards += `<div class="save-slot"><b>存档 · ${String(i).padStart(2, '0')}</b><small>${esc(text)}</small><div class="action-row"><button class="inline-link" data-action="save-slot" data-slot="${i}">保存</button><button class="inline-link" data-action="load-slot" data-slot="${i}" ${item ? '' : 'disabled'}>读取</button></div></div>`;
    }
    return `<div class="action-row" style="margin-bottom:28px"><button class="ink-button" data-action="export-save">导出当前存档</button><button class="ink-button" data-action="import-save">导入存档</button></div>
      <div class="save-grid">${cards}</div>`;
  },
  formatSaveInfo(item) {
    const s = item.state;
    const w = s.world;
    const time = `${s.player?.name || '未知'} · ${w?.year || 1}年${w?.month || 1}月${w?.day || 1}日`;
    const saved = item.savedAt ? new Date(item.savedAt).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
    return `${time}\n保存于 ${saved}`;
  },
  attributesMarkup(tab) {
    const p = Game.state.player;
    const active = key => tab === key ? 'active' : '';
    let body = '';
    if (tab === 'identity') {
      body = `<div class="two-column"><section class="panel-section"><div class="section-heading"><h3>身份</h3></div><div class="prose">姓名：${esc(p.name)}<br>性别：${p.gender === 'female' ? '女' : '男'}<br>年龄：${p.age}<br>生辰：${esc(p.birth || '未记')}<br>状态：${esc(p.status)}<br>位分：${esc(p.rank)}<br>封号：${esc(p.title)}<br>性格：${esc(p.temperament)}<br>家世：${esc(p.family)}<br>擅长：${(p.abilities || []).map(esc).join('、')}<br>特质：${(p.traits || []).map(esc).join('、')}<br>爱好：${(p.interests || []).map(esc).join('、')}<br>私库：${p.privateSilver || 0} 两<br>能力：${esc(p.reputation || '初入世间')}<br>勤勉：${tierFor(p.stats.will).label}</div></section><section class="panel-section"><div class="section-heading"><h3>自我心境</h3></div><div class="field"><label>此刻心境</label><input id="player-mood" value="${esc(p.mood || '平静')}" maxlength="20"></div><div class="field" style="margin-top:22px"><label>个人印象</label><textarea id="player-impression" placeholder="写下你对当下处境的看法">${esc(p.impression || '')}</textarea></div><button class="ink-button" data-action="save-player-notes" style="margin-top:20px">记下心念</button></section></div>`;
    } else if (tab === 'values') {
      body = `<section class="panel-section"><div class="section-heading"><h3>综合数值</h3><small>以四字评语呈现</small></div><div class="stat-grid">${STAT_DEFS.map(def => this.statRow(def, p.stats[def.id])).join('')}</div></section>`;
    } else {
      body = `<section class="panel-section"><div class="section-heading"><h3>才艺与技能</h3></div><div class="stat-grid">${SKILL_DEFS.map(def => this.statRow(def, p.skills?.[def.id] || 0)).join('')}</div></section>`;
    }
    return `<div class="tabs"><button class="${active('identity')}" data-action="attribute-tab" data-tab="identity">身份</button><button class="${active('values')}" data-action="attribute-tab" data-tab="values">数值</button><button class="${active('skills')}" data-action="attribute-tab" data-tab="skills">才艺</button></div>${body}`;
  },
  statRow(def, value) {
    const tier = tierFor(value);
    return `<div class="stat-row"><span class="stat-name">${esc(def.name)}</span><span class="stat-tier ${tier.className}">${tier.label}</span></div>`;
  },
  charactersMarkup(category) {
    const categories = ['全部', '皇室', '后宫', '知己', '朝堂', '宫人', '民间'];
    const chars = Game.state.characters.filter(c => category === '全部' || c.category === category);
    return `<div class="tabs">${categories.map(cat => `<button class="${category === cat ? 'active' : ''}" data-action="character-filter" data-category="${cat}">${cat}</button>`).join('')}</div>
      <div class="character-grid">${chars.map(c => `<button class="character-card" data-action="open-character" data-id="${esc(c.id)}"><span class="character-thumb"><img src="${esc(c.portrait || ASSETS.malePortrait)}" alt=""></span><span><b>${esc(c.name)}</b><small>${esc(c.role)} · ${esc(c.rank)} · ${esc(c.mood || '平静')}</small></span></button>`).join('')}</div>`;
  },
  characterMarkup(id) {
    const c = Game.npcById(id);
    if (!c) return '<p class="prose">未找到此人物。</p>';
    return `<div class="two-column"><section class="panel-section"><div style="display:flex;gap:30px;align-items:center;margin-bottom:28px"><div class="character-thumb" style="width:150px;height:150px"><img src="${esc(c.portrait || ASSETS.malePortrait)}" alt=""></div><div><h3 style="font-size:34px;font-weight:500;letter-spacing:6px;margin:0 0 12px">${esc(c.name)}</h3><div class="prose muted">${esc(c.category)} · ${esc(c.role)} · ${esc(c.rank)}</div></div></div>
      <div class="prose">年龄：${c.age}<br>生辰：${esc(c.birth || '未记')}<br>性别：${c.gender}<br>状态：${esc(c.mood || '平静')}<br>心境：${esc(c.mood || '平静')}<br>特质：${(c.traits || []).map(esc).join('、')}<br>近况：${esc(c.lastAction || '暂无近况')}<br>对你印象：${esc(c.impression || '尚未留下明确印象')}<br>对你关系：${esc(c.relation || '泛泛之交')}</div></section>
      <section class="panel-section"><div class="section-heading"><h3>人物属性</h3></div><div class="stat-grid">${STAT_DEFS.map(def => this.statRow(def, c.stats[def.id])).join('')}</div><div class="section-heading" style="margin-top:28px"><h3>关系记录</h3></div><div class="prose">好感：${tierFor(c.affection + 500).label}<br>交恶：${tierFor(c.hostility * 10 + 1).label}<br>交好：${tierFor(c.stats.friendship || 1).label}</div></section></div>
      <section class="panel-section"><div class="section-heading"><h3>才艺与技能</h3></div><div class="stat-grid">${SKILL_DEFS.map(def => this.statRow(def, c.skills?.[def.id] || 0)).join('')}</div></section>
      <section class="panel-section"><div class="section-heading"><h3>你的印象</h3></div><div class="field"><textarea id="npc-impression" placeholder="写下你对${esc(c.name)}的印象">${esc(c.impression || '')}</textarea></div><div class="action-row" style="margin-top:18px"><button class="ink-button" data-action="save-npc-impression" data-id="${esc(c.id)}">保存印象</button><button class="ink-button" data-action="talk-npc" data-id="${esc(c.id)}">与其交谈</button><button class="ink-button" data-action="intrigue-npc" data-id="${esc(c.id)}">谋划</button></div></section>`;
  },
  journalMarkup(category) {
    const categories = ['全部', '生平', '日常', '见闻', '人物往来', '人物动向', '传闻', '行程', '岁时', '隐秘行事'];
    const entries = Game.state.journal.filter(item => category === '全部' || item.category === category);
    return `<div class="tabs">${categories.map(cat => `<button class="${category === cat ? 'active' : ''}" data-action="journal-filter" data-category="${cat}">${cat}</button>`).join('')}</div>
      <div class="record-list">${entries.length ? entries.map(item => `<div class="record-item"><div class="record-date">${item.year}年${item.month}月${item.day}日 · ${['晨','午','暮','夜'][item.period] || '晨'}<br><span class="muted">${esc(item.category)}</span></div><div class="record-copy">${esc(item.text)}</div></div>`).join('') : '<p class="prose muted">此处暂时空空如也。</p>'}</div>`;
  },
  inventoryMarkup() {
    const items = Game.state.inventory || [];
    return `<div class="item-grid">${items.map(item => `<div class="item-card"><b>${esc(item.name)}</b><p>${esc(item.description || '')}</p><div class="muted" style="font-size:18px">数量 · ${item.count}</div></div>`).join('')}</div>`;
  },
  async assetsMarkup() {
    const localAssets = await AssetDB.all().catch(() => []);
    const links = readJSON(STORAGE_KEYS.customAssets, []);
    const all = [...links.map(item => ({ ...item, local: false })), ...localAssets.map(item => ({ ...item, local: true }))];
    const assetCategories = ['未分类','玩家女','玩家男','女帝','皇帝','女妃','男妃','封面','设置','其他', ...SPRITE_LIBRARIES.filter(item => item.category.startsWith('NPC库:')).map(item => item.category), ...NPC_SEED.map(npc => `人物立绘:${npc.name}`), ...REGIONS.map(region => `地图:${region.name}`), ...LOCATIONS.flatMap(location => [`地点:${location.name}:昼`, `地点:${location.name}:暮`, `地点:${location.name}:夜`])];
    return `<section class="panel-section"><div class="section-heading"><h3>批量添加图片直链</h3><small>每行一条，格式：名称 | URL | 分类</small></div>
      <div class="field"><textarea id="asset-url-list" placeholder="女主立绘 | https://example.com/portrait.png | 玩家女\n御花园 | https://example.com/garden.webp | 场景"></textarea></div>
      <div class="action-row" style="margin-top:18px"><button class="ink-button" data-action="add-asset-urls">保存直链</button><button class="ink-button" data-action="pick-asset-files">选择本地图片</button></div>
      <p class="prose muted" style="font-size:20px;margin-top:18px">本地图片会压缩后保存在当前浏览器的素材库，不会自动上传到云端；朋友暂时无法从自己的设备读取。直链图片也只记录 URL。后续接入 Supabase Storage 后，才可以做共享上传。</p>
      </section>
      <section class="panel-section"><div class="section-heading"><h3>已收录素材</h3><small>${all.length} 项</small></div>
      <div class="asset-list">${all.length ? all.map(item => `<div class="asset-row"><img src="${esc(item.src || item.url)}" alt=""><div><b>${esc(item.name)}</b><small>${item.local ? '本地图片' : '图片直链'}</small><select class="asset-category-select" data-asset-category data-id="${esc(item.id)}" data-local="${item.local ? '1' : '0'}">${assetCategories.map(cat => `<option value="${cat}" ${item.category === cat ? 'selected' : ''}>${cat}</option>`).join('')}</select></div><button class="inline-link" data-action="use-asset" data-id="${esc(item.id)}" data-local="${item.local ? '1' : '0'}">应用</button><button class="inline-link" data-action="remove-asset" data-id="${esc(item.id)}" data-local="${item.local ? '1' : '0'}">移除</button></div>`).join('') : '<p class="prose muted">还没有添加自定义素材。</p>'}</div>
      </section>`;
  },
  cheatMarkup() {
    const s = Game.state;
    const p = s.player;
    return `<section class="panel-section"><div class="section-heading"><h3>玩家参数</h3><small>测试用途</small></div>
      <div class="form-grid"><div class="field"><label>姓名</label><input id="cheat-name" value="${esc(p.name)}"></div><div class="field"><label>年龄</label><input id="cheat-age" type="number" min="18" max="99" value="${p.age}"></div><div class="field"><label>身份状态</label><input id="cheat-status" value="${esc(p.status)}"></div><div class="field"><label>位分 / 身份</label><input id="cheat-rank" value="${esc(p.rank)}"></div><div class="field"><label>封号</label><input id="cheat-title" value="${esc(p.title)}"></div><div class="field"><label>银两</label><input id="cheat-silver" type="number" value="${s.world.silver}"></div><div class="field"><label>月份天数</label><input id="cheat-month-days" type="number" min="1" max="60" value="${s.world.monthDays}"></div></div>
      <div class="section-heading" style="margin-top:30px"><h3>世界时间</h3></div><div class="form-grid"><div class="field"><label>年</label><input id="cheat-year" type="number" min="1" value="${s.world.year}"></div><div class="field"><label>月</label><input id="cheat-month" type="number" min="1" max="12" value="${s.world.month}"></div><div class="field"><label>日</label><input id="cheat-day" type="number" min="1" value="${s.world.day}"></div><div class="field"><label>时辰</label><select id="cheat-period"><option value="0" ${s.world.period === 0 ? 'selected' : ''}>晨</option><option value="1" ${s.world.period === 1 ? 'selected' : ''}>午</option><option value="2" ${s.world.period === 2 ? 'selected' : ''}>暮</option><option value="3" ${s.world.period === 3 ? 'selected' : ''}>夜</option></select></div></div>
      <div class="section-heading" style="margin-top:30px"><h3>玩家数值</h3></div><div class="create-stat-list">${STAT_DEFS.map(def => `<div class="create-stat"><b>${def.name}</b><input type="number" min="1" max="1000" id="cheat-stat-${def.id}" value="${p.stats[def.id]}"></div>`).join('')}</div>
      <div class="section-heading" style="margin-top:30px"><h3>人物数值</h3></div><div class="field"><label>选择人物</label><select id="cheat-character">${s.characters.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></div><div class="create-stat-list">${STAT_DEFS.map(def => `<div class="create-stat"><b>${def.name}</b><input type="number" min="1" max="1000" id="cheat-npc-stat-${def.id}" value="${s.characters[0].stats[def.id]}"></div>`).join('')}</div>
      <div class="action-row" style="margin-top:30px"><button class="ink-button" data-action="apply-cheat">应用修改</button><button class="ink-button ghost" data-action="close-cheat">返回</button></div>
      </section>`;
  }
};

function tierFor(value) { return getTier(Math.max(1, Math.min(1000, Number(value) || 1))); }
