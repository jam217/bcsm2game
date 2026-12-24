'use strict';

function randomInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function clone(value) { return JSON.parse(JSON.stringify(value)); }
function makeStats(baseMin = 180, baseMax = 620) {
  return Object.fromEntries(STAT_DEFS.map(stat => [stat.id, randomInt(baseMin, baseMax)]));
}
function makeSkills() {
  return Object.fromEntries(SKILL_DEFS.map(skill => [skill.id, randomInt(20, 260)]));
}
function getTier(value) {
  return ATTRIBUTE_TIERS.find(tier => value >= tier.min && value <= tier.max) || ATTRIBUTE_TIERS[0];
}
function determineRank(stats) {
  const score = Math.round((stats.appearance + stats.charm + stats.intellect + stats.virtue + stats.literary + stats.scheming + (stats.favor || 0)) / 7);
  if (score >= 730) return '婕妤';
  if (score >= 620) return '贵人';
  if (score >= 500) return '才人';
  if (score >= 380) return '常在';
  return '答应';
}
function createInitialState(player) {
  const globalImages = readJSON('bcsm_global_image_overrides', {});
  const characters = NPC_SEED.map(seed => ({
    ...clone(seed),
    portrait: globalImages[`character_${seed.id}`] || globalImages[`npcLibrary_${({ emperor: 'emperor', consort_lan: 'female_consort', consort_yu: 'female_consort', eunuch: 'eunuch', attendant: 'maid', guard: 'guard', minister: 'official', merchant: 'merchant', commoner_female: 'civilian_female', child: 'child' })[seed.id] || 'other'}`] || (seed.category === '后宫' && seed.gender === '女' ? globalImages.consortFemale : null) || (seed.category === '后宫' && seed.gender === '男' ? globalImages.consortMale : null) || seed.portrait,
    stats: makeStats(200, 780),
    skills: makeSkills(),
    mood: ['平静', '愉悦', '忧思', '烦闷'][randomInt(0, 3)],
    birth: `景和${randomInt(1, 12)}年${randomInt(1, 12)}月${randomInt(1, 28)}日`,
    impression: '',
    relation: '泛泛之交',
    lastAction: '暂无近况'
  }));
  const isFemale = player.gender === 'female';
  return {
    version: 2,
    player: {
      ...clone(player),
      portrait: player.portrait || (isFemale ? ASSETS.consortFemale : ASSETS.malePortrait),
      avatar: player.portrait || (isFemale ? ASSETS.consortFemale : ASSETS.malePortrait),
      birth: `景和${randomInt(1, 12)}年${randomInt(1, 12)}月${randomInt(1, 28)}日`,
      status: isFemale ? '新入宫人' : '城外平民',
      rank: isFemale ? determineRank(player.stats) : '平民',
      title: isFemale ? '待册' : '无',
      family: ['寒门', '小康之家', '书香门第', '商贾之家'][randomInt(0, 3)],
      temperament: ['沉静', '明敏', '疏朗', '谨慎', '洒脱'][randomInt(0, 4)],
      interests: ['读书', '赏花', '弈棋'].slice(0, 2),
      abilities: ['察言观色', '持重自守'],
      traits: ['心思缜密', '沉着冷静', '才思敏捷', '克己复礼', '体魄强健', '心怀高远'].sort(() => Math.random() - .5).slice(0, 2),
      mood: '平静', impression: '',
      privateSilver: randomInt(80, 240),
      reputation: '初入世间'
    },
    world: {
      dynasty: '大晟', year: 1, yearName: '景和', month: 1, monthDays: Number(readJSON('bcsm_global_settings', {}).monthDays) || 3, day: 1, period: 0,
      locationId: isFemale ? 'user_chamber' : 'market', silver: 1200,
      weather: '晴', season: '春', regionId: isFemale ? 'harem' : 'outside'
    },
    characters,
    journal: [],
    inventory: [
      { id: 'letter', name: '素笺', count: 3, description: '寻常书信所用的纸笺。' },
      { id: 'incense', name: '安神香', count: 2, description: '气息清淡，可用于日常静心。' },
      { id: 'silver_token', name: '碎银', count: 12, description: '可在市集与商铺使用。' }
    ],
    settings: { bgm: 55, sfx: 65, textSpeed: 42, autoSpeed: 4, ...readJSON('bcsm_global_settings', {}), autoEnabled: false },
    currentDialogue: { speaker: '', text: isFemale ? '大晟景和元年，春。宫门缓缓开启，你的名字自此写入宫籍。' : '大晟景和元年，春。你从城外入城，身无显赫门第，亦尚有一身未定的本领。' },
    currentNpcId: null,
    activePage: null,
    activeRegion: isFemale ? 'harem' : 'outside',
    cheatUnlocked: false,
    imageOverrides: readJSON('bcsm_global_image_overrides', {}),
    lastSavedAt: null
  };
}

const Game = {
  state: null,
  createDraft: null,
  typeTimer: null,
  autoTimer: null,
  typeIndex: 0,
  isTyping: false,
  toastTimer: null,

  init() {
    const existing = loadCurrentState();
    if (existing?.player && existing?.world) this.state = existing;
    this.ensureStateShape();
    requestPersistentStorage().then(persisted => {
      if (persisted) console.info('浏览器已允许持久化存储。');
    });
  },

  ensureStateShape() {
    if (!this.state) return;
    this.state.settings ||= { bgm: 55, sfx: 65, textSpeed: 42, autoSpeed: 4, autoEnabled: false };
    this.state.journal ||= [];
    this.state.inventory ||= [];
    this.state.characters ||= [];
    this.state.imageOverrides ||= {};
    this.state.world.monthDays ||= 3;
    this.state.world.period ??= 0;
    this.state.world.day ||= 1;
    this.state.cheatUnlocked ||= false;
  },

  persist() {
    if (!this.state) return false;
    try { saveCurrentState(this.state); return true; }
    catch (error) { UI.toast(error.message || '存档失败'); return false; }
  },

  setState(state) {
    this.stopAuto();
    this.state = state;
    this.ensureStateShape();
    this.persist();
    UI.refreshGame();
  },

  addJournal(text, category = '日常') {
    if (!this.state) return;
    this.state.journal.unshift({
      id: `${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
      year: this.state.world.year, month: this.state.world.month, day: this.state.world.day,
      period: this.state.world.period, category, text
    });
    if (this.state.journal.length > 600) this.state.journal.length = 600;
  },

  dateLabel() {
    const w = this.state.world;
    const periodNames = ['晨', '午', '暮', '夜'];
    let dayLabel;
    if (w.monthDays === 3) dayLabel = ['上旬', '中旬', '下旬'][Math.min(2, w.day - 1)];
    else dayLabel = `第${w.day}日`;
    return `${this.monthName(w.month)} · ${dayLabel} · ${periodNames[w.period]}`;
  },

  monthName(month) { return `${['正','二','三','四','五','六','七','八','九','十','冬','腊'][month - 1] || month}月`; },

  timeLabel() { const w = this.state.world; return `${w.dynasty} · ${w.yearName || '景和'}${w.year}年`; },

  currentLocation() { return LOCATIONS.find(loc => loc.id === this.state.world.locationId) || LOCATIONS[0]; },
  currentRegion() { const loc = this.currentLocation(); return REGIONS.find(region => region.id === loc.region) || REGIONS[0]; },

  start(player) {
    this.state = createInitialState(player);
    const intro = OPENING_LINES[player.gender];
    this.state.currentDialogue = clone(intro[0]);
    this.state.currentNpcId = null;
    this.addJournal(player.gender === 'female' ? `你以「${this.state.player.rank}」身份入宫，暂居${this.currentLocation().name}。` : '你来到城中，开始以平民身份生活。', '生平');
    this.persist();
    UI.showScreen('game-screen');
    UI.refreshGame();
    this.showDialogue(this.state.currentDialogue, false);
  },

  showDialogue(dialogue, typewriter = true) {
    if (!dialogue) return;
    this.state.currentDialogue = dialogue;
    this.typeIndex = 0;
    this.isTyping = typewriter;
    clearInterval(this.typeTimer);
    const textNode = document.getElementById('dialogue-text');
    const speakerNode = document.getElementById('speaker-name');
    speakerNode.textContent = dialogue.speaker || '';
    const text = dialogue.text || '';
    if (!typewriter) {
      textNode.textContent = text;
      this.isTyping = false;
    } else {
      textNode.textContent = '';
      const interval = Math.max(10, 74 - this.state.settings.textSpeed * 1.25);
      this.typeTimer = setInterval(() => {
        this.typeIndex += 1;
        textNode.textContent = text.slice(0, this.typeIndex);
        if (this.typeIndex >= text.length) {
          clearInterval(this.typeTimer);
          this.isTyping = false;
          if (this.state.settings.autoEnabled) this.scheduleAuto();
        }
      }, interval);
    }
    this.persist();
  },

  nextDialogue() {
    if (!this.state) return;
    if (this.isTyping) {
      clearInterval(this.typeTimer);
      document.getElementById('dialogue-text').textContent = this.state.currentDialogue.text;
      this.isTyping = false;
      if (this.state.settings.autoEnabled) this.scheduleAuto();
      return;
    }
    const npcId = this.state.currentNpcId;
    if (npcId) {
      this.state.currentNpcId = null;
      document.getElementById('npc-sprite').classList.add('hidden');
    }
    const line = Math.random() < .42 ? EVENT_LINES[randomInt(0, EVENT_LINES.length - 1)] : this.makeAmbientLine();
    this.addJournal(line, '见闻');
    this.showDialogue({ speaker: '', text: line }, true);
  },

  makeAmbientLine() {
    const place = this.currentLocation().name;
    const period = ['晨间', '午后', '暮色渐起时', '夜深之后'][this.state.world.period];
    return `${period}，${place}里的人来人往。你留意到几张陌生面孔，也听见了些许闲谈。`;
  },

  meetNpc(id) {
    const npc = this.state.characters.find(character => character.id === id);
    if (!npc) return;
    this.state.currentNpcId = id;
    const lines = NPC_DIALOGUES[id] || ['“今日可有新的消息？”'];
    const text = lines[randomInt(0, lines.length - 1)];
    this.state.world.silver = Math.max(0, this.state.world.silver);
    this.addJournal(`你在${this.currentLocation().name}遇见${npc.name}，与其交谈片刻。`, '人物往来');
    this.showDialogue({ speaker: npc.name, text }, true);
    UI.refreshGame();
  },

  advancePeriod() {
    if (!this.state) return;
    const w = this.state.world;
    w.period += 1;
    if (w.period > 3) {
      w.period = 0;
      w.day += 1;
      if (w.day > w.monthDays) {
        w.day = 1;
        w.month += 1;
        if (w.month > 12) { w.month = 1; w.year += 1; }
        this.addJournal('新的一月开始了。', '岁时');
      }
      this.dailyTurn();
    }
    this.persist();
    UI.refreshGame();
    const line = EVENT_LINES[randomInt(0, EVENT_LINES.length - 1)];
    this.showDialogue({ speaker: '', text: line }, true);
  },

  dailyTurn() {
    const dayLine = `${this.dateLabel()}，新的一日开始。各处的人都有自己的行止。`;
    this.addJournal(dayLine, '岁时');
    this.state.characters.forEach(npc => {
      const moods = ['平静', '愉悦', '忧思', '烦闷', '戒备'];
      npc.mood = moods[randomInt(0, moods.length - 1)];
      if (Math.random() < .28) {
        const notes = ['在自己的住处休息', '往园中走了一趟', '与熟人小聚', '处理手头事务', '听闻一则新消息'];
        npc.lastAction = notes[randomInt(0, notes.length - 1)];
        this.addJournal(`${npc.name}${npc.lastAction}。`, '人物动向');
      }
    });
    if (Math.random() < .35) this.addJournal(EVENT_LINES[randomInt(0, EVENT_LINES.length - 1)], '传闻');
  },

  advanceMonth() {
    if (!this.state) return;
    const w = this.state.world;
    w.month += 1;
    if (w.month > 12) { w.month = 1; w.year += 1; }
    w.day = 1; w.period = 0;
    this.addJournal(`你将日历翻至${this.monthName(w.month)}，新的篇章开始。`, '岁时');
    this.persist(); UI.refreshGame(); UI.toast('已转至下月');
  },

  advanceYear() {
    if (!this.state) return;
    this.state.world.year += 1;
    this.state.world.month = 1; this.state.world.day = 1; this.state.world.period = 0;
    this.addJournal(`新岁已至，${this.timeLabel()}。`, '岁时');
    this.persist(); UI.refreshGame(); UI.toast('已转至新年');
  },

  moveTo(locationId) {
    const location = LOCATIONS.find(item => item.id === locationId);
    if (!location) return;
    this.state.world.locationId = location.id;
    this.state.world.regionId = location.region;
    this.state.activeRegion = location.region;
    this.state.currentNpcId = null;
    document.getElementById('npc-sprite').classList.add('hidden');
    this.addJournal(`你前往${location.name}。`, '行程');
    this.persist();
    UI.showScreen('game-screen');
    UI.refreshGame();
    this.showDialogue({ speaker: '', text: `你来到了${location.name}。四下景致各异，或许会有新的际遇。` }, true);
  },

  playerPortrait() {
    const isFemale = this.state.player.gender === 'female';
    const key = isFemale && String(this.state.player.status || '').includes('皇帝') ? 'userFemaleEmperor' : (isFemale ? 'userFemale' : 'userMale');
    return this.state.imageOverrides[key] || this.state.imageOverrides[isFemale ? 'userFemale' : 'userMale'] || this.state.player.portrait || (isFemale ? ASSETS.consortFemale : ASSETS.malePortrait);
  },

  npcById(id) { return this.state.characters.find(character => character.id === id); },

  saveSlot(slot) {
    putSaveSlot(slot, this.state);
    this.persist();
    UI.toast(`已保存至第${slot}档`);
    UI.renderPage('saves');
  },

  loadSlot(slot) {
    const loaded = readSaveSlot(slot);
    if (!loaded) { UI.toast('此存档位尚无记录'); return; }
    this.setState(loaded);
    UI.showScreen('game-screen');
    UI.toast(`已读取第${slot}档`);
  },

  toggleAuto() {
    this.state.settings.autoEnabled = !this.state.settings.autoEnabled;
    document.getElementById('auto-button').classList.toggle('active', this.state.settings.autoEnabled);
    if (this.state.settings.autoEnabled) this.scheduleAuto(); else this.stopAuto();
    this.persist();
  },

  scheduleAuto() {
    this.stopAuto();
    if (!this.state?.settings.autoEnabled) return;
    this.autoTimer = setTimeout(() => this.nextDialogue(), Math.max(2, this.state.settings.autoSpeed) * 1000);
  },

  stopAuto() { clearTimeout(this.autoTimer); this.autoTimer = null; },

  attemptIntrigue(targetId) {
    const target = this.npcById(targetId);
    if (!target) return;
    const playerPower = (this.state.player.stats.scheming + this.state.player.stats.intellect + this.state.player.stats.will) / 3;
    const targetGuard = (target.stats.will + target.stats.intellect) / 2;
    const chance = Math.max(5, Math.min(92, 42 + (playerPower - targetGuard) * .12));
    const roll = randomInt(1, 100);
    let line;
    if (roll <= chance * .68) {
      line = `一场隐秘的谋划暂时得逞，${target.name}的处境发生变化。此事尚未引起明确怀疑。`;
      target.mood = '戒备';
      target.affection = Math.max(-100, (target.affection || 0) - 8);
      this.addJournal(`针对${target.name}的谋划暂时得逞。`, '隐秘行事');
    } else if (roll <= chance) {
      line = `谋划未能如愿，局势没有按预想发展。你需要重新审视眼前的人与事。`;
      this.addJournal(`针对${target.name}的谋划未能奏效。`, '隐秘行事');
    } else {
      line = `此事出现了意外的纰漏，${target.name}似乎察觉到异样。你的处境变得微妙。`;
      target.hostility = Math.min(100, (target.hostility || 0) + 15);
      target.affection = Math.max(-100, (target.affection || 0) - 15);
      this.addJournal(`针对${target.name}的谋划出现纰漏，关系有所恶化。`, '隐秘行事');
    }
    this.persist();
    this.showDialogue({ speaker: '', text: line }, true);
    UI.toast('谋划结果已记入记事');
  },

  unlockCheat() {
    if (!this.state) return;
    this.state.cheatUnlocked = true;
    this.persist();
    UI.toast('隐秘权限已开启');
  }
};
