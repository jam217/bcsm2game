/* 单一集中状态对象与存档管理（绝不存放API密钥） */
(function () {
  const CFG = window.GAME_CONFIG;

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function createDefaultSettings() {
    return {
      bgmVolume: 65,
      sfxVolume: 75,
      textSpeed: 65,     // 1-100，越大越快
      autoSpeed: 55,     // 1-100，越大越快
      daysPerMonth: CFG.defaultDaysPerMonth,
      lightingOverride: "auto" // auto | day | dusk | night
    };
  }

  function createDefaultUser(gender) {
    const isMale = gender === "男";
    const attrs = {};
    CFG.creationAttrs.forEach(k => {
      attrs[k] = randomInt(260, 560);
    });
    attrs["圣宠"] = isMale ? 120 : randomInt(220, 420);
    attrs["权势"] = isMale ? 160 : randomInt(180, 340);

    const talents = {};
    CFG.talents.forEach(k => {
      talents[k] = randomInt(160, 520);
    });

    const defaultSprite = isMale
      ? "https://i.postimg.cc/kMyyB06X/1.png"
      : "https://i.postimg.cc/Wp77hBFp/1.png";

    return {
      name: isMale ? "云舟" : "清晏",
      gender: isMale ? "男" : "女",
      age: 18,
      birthday: "三月十六",
      status: "康健",
      rank: window.GAME_EVENTS.determineInitialRank(isMale ? "男" : "女", attrs),
      title: isMale ? "无" : "暂无",
      family: isMale ? "布衣寒门" : "江南书香",
      personality: "沉静自持",
      specialty: isMale ? "观势" : "清谈",
      hobby: isMale ? "游历、弈棋" : "品茗、读书",
      diligence: "稳妥勤勉",
      mood: "平淡安宁",
      silver: isMale ? 300 : 500,
      traits: isMale ? ["谨慎机敏", "温润如玉"] : ["冰雪聪明", "淡泊宁静"],
      friends: [],
      enemies: [],
      sprite: defaultSprite,
      attrs,
      talents
    };
  }

  function createNewGameState(userData) {
    const isMale = userData.gender === "男";
    const startLocId = isMale ? "market" : "user_chamber";
    const chars = clone(window.GAME_INITIAL_CHARACTERS);
    const items = clone(window.GAME_INITIAL_ITEMS);

    return {
      version: CFG.version,
      started: true,
      zhbaUnlocked: false,
      time: {
        dynasty: CFG.dynasty,
        eraName: CFG.eraName,
        year: CFG.startYear,
        month: CFG.startMonth,
        day: CFG.startDay,
        periodIndex: 0, // 0晨 1午 2暮 3夜
        daysPerMonth: CFG.defaultDaysPerMonth,
        weather: "晴朗"
      },
      locationId: startLocId,
      user: userData,
      characters: chars,
      items,
      myLogs: [
        {
          date: "景和三年 三月 上旬",
          text: isMale
            ? "初入京城外市井，万事皆待徐徐筹谋。"
            : "初入大晟后宫，受赐位分【" + userData.rank + "】，入住宫苑。"
        }
      ],
      rumorLogs: [
        {
          date: "景和三年 三月 上旬",
          text: "宫中传闻，今岁春猎比往年早了半月，各宫皆在暗中留意动向。"
        }
      ],
      customAssets: {
        sprites: [],
        scenes: {}
      },
      updatedAt: Date.now()
    };
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(CFG.storageKeyPrefix + "settings");
      if (raw) {
        return Object.assign(createDefaultSettings(), JSON.parse(raw));
      }
    } catch (e) {}
    return createDefaultSettings();
  }

  function saveSettings(settings) {
    try {
      localStorage.setItem(CFG.storageKeyPrefix + "settings", JSON.stringify(settings));
    } catch (e) {}
  }

  function loadCustomAssets() {
    try {
      const raw = localStorage.getItem(CFG.storageKeyPrefix + "assets");
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          sprites: Array.isArray(parsed.sprites) ? parsed.sprites : [],
          scenes: parsed.scenes && typeof parsed.scenes === "object" ? parsed.scenes : {}
        };
      }
    } catch (e) {}
    return { sprites: [], scenes: {} };
  }

  function saveCustomAssets(customAssets) {
    try {
      localStorage.setItem(CFG.storageKeyPrefix + "assets", JSON.stringify(customAssets));
    } catch (e) {}
  }

  // 申请浏览器持久化存储（降低被自动清理风险）
  async function requestPersistence() {
    if (navigator.storage && navigator.storage.persist) {
      try {
        await navigator.storage.persist();
      } catch (e) {}
    }
  }

  function slotKey(slotIndex) {
    return CFG.storageKeyPrefix + "slot_" + slotIndex;
  }

  function getSaveSlotMeta(slotIndex) {
    try {
      const raw = localStorage.getItem(slotKey(slotIndex));
      if (!raw) return null;
      const data = JSON.parse(raw);
      return {
        slotIndex,
        name: data.user ? data.user.name : "未命名",
        rank: data.user ? data.user.rank : "",
        dateText: formatShortDate(data.time),
        locationName: window.getLocationById(data.locationId).name,
        updatedAt: data.updatedAt || Date.now()
      };
    } catch (e) {
      return null;
    }
  }

  function saveToSlot(slotIndex, state) {
    if (!state) return false;
    try {
      const payload = clone(state);
      // 严禁把任何敏感密钥写入存档
      delete payload.apiKey;
      delete payload.token;
      payload.updatedAt = Date.now();
      localStorage.setItem(slotKey(slotIndex), JSON.stringify(payload));
      localStorage.setItem(CFG.storageKeyPrefix + "last_slot", String(slotIndex));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadFromSlot(slotIndex) {
    try {
      const raw = localStorage.getItem(slotKey(slotIndex));
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !data.user) return null;
      return data;
    } catch (e) {
      return null;
    }
  }

  function deleteSlot(slotIndex) {
    try {
      localStorage.removeItem(slotKey(slotIndex));
      return true;
    } catch (e) {
      return false;
    }
  }

  function getLatestSaveSlot() {
    let best = null;
    for (let i = 0; i < CFG.saveSlotCount; i++) {
      const meta = getSaveSlotMeta(i);
      if (meta && (!best || meta.updatedAt > best.updatedAt)) {
        best = meta;
      }
    }
    return best;
  }

  function formatNumberCn(num) {
    const map = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
    if (num <= 10) return map[num];
    if (num < 20) return "十" + (num % 10 === 0 ? "" : map[num % 10]);
    const tens = Math.floor(num / 10);
    const ones = num % 10;
    return map[tens] + "十" + (ones === 0 ? "" : map[ones]);
  }

  function getTenDayLabel(day, daysPerMonth) {
    const dpm = Math.max(3, Number(daysPerMonth) || 3);
    const ratio = day / dpm;
    if (ratio <= 1 / 3 + 0.001) return "上旬";
    if (ratio <= 2 / 3 + 0.001) return "中旬";
    return "下旬";
  }

  function formatEraLine(t) {
    if (!t) return "大晟 景和三年";
    return `${t.dynasty} ${t.eraName}${formatNumberCn(t.year)}年`;
  }

  function formatDateLine(t) {
    if (!t) return "三月 上旬 晨";
    const period = CFG.periods[t.periodIndex] || "晨";
    const xun = getTenDayLabel(t.day, t.daysPerMonth);
    if (t.daysPerMonth > 3) {
      return `${formatNumberCn(t.month)}月 ${formatNumberCn(t.day)}日 ${period}`;
    }
    return `${formatNumberCn(t.month)}月 ${xun} ${period}`;
  }

  function formatShortDate(t) {
    if (!t) return "";
    const xun = getTenDayLabel(t.day, t.daysPerMonth);
    return `${t.eraName}${formatNumberCn(t.year)}年 ${formatNumberCn(t.month)}月 ${xun}`;
  }

  function getCurrentLighting(state, settings) {
    if (settings && settings.lightingOverride && settings.lightingOverride !== "auto") {
      return settings.lightingOverride;
    }
    const idx = state && state.time ? state.time.periodIndex : 0;
    return CFG.periodLighting[idx] || "day";
  }

  window.GAME_SETTINGS = loadSettings();
  window.GAME_CUSTOM_ASSETS = loadCustomAssets();
  window.GAME_STATE = null;

  window.StateStore = {
    createDefaultUser,
    createNewGameState,
    saveSettings,
    saveCustomAssets,
    requestPersistence,
    getSaveSlotMeta,
    saveToSlot,
    loadFromSlot,
    deleteSlot,
    getLatestSaveSlot,
    formatEraLine,
    formatDateLine,
    formatShortDate,
    getCurrentLighting,
    randomInt
  };
})();
