/* 游戏启动与事件调度 */
window.MainApp = {
  init() {
    window.StateStore.requestPersistence();
    window.AudioManager.init();
    window.UI.init();
    this.bindEvents();
    window.UI.showScreen("cover");
  },

  bindEvents() {
    // 封面按钮
    document.querySelectorAll("[data-action]").forEach(el => {
      el.addEventListener("click", (e) => {
        const action = el.dataset.action;
        window.AudioManager.playSfx("click");
        if (action === "cover-start") {
          window.Pages.openCreate();
        } else if (action === "cover-continue") {
          const latest = window.StateStore.getLatestSaveSlot();
          if (latest) {
            const loaded = window.StateStore.loadFromSlot(latest.slotIndex);
            if (loaded) {
              window.GAME_STATE = loaded;
              window.GAME_STATE.customAssets = window.GAME_CUSTOM_ASSETS;
              window.UI.showScreen("game");
              window.UI.startDialogue([{ speaker: "", text: "回返前尘，旧日风声未歇。" }]);
              return;
            }
          }
          window.Pages.openSaves("load");
        } else if (action === "cover-multiplayer") {
          window.UI.showToast("联机待接入云端后开放");
        } else if (action === "cover-settings") {
          window.Pages.openSettings();
        } else if (action === "cover-update") {
          window.Pages.openUpdate("changelog");
        } else if (action === "page-back") {
          const backTo = window.GAME_STATE ? "game" : "cover";
          window.UI.showScreen(backTo);
        } else if (action === "characters-back") {
          if (window.Pages.selectedCharId) {
            window.Pages.selectedCharId = null;
            window.Pages.renderCharacters();
          } else {
            window.UI.showScreen("game");
          }
        } else if (action === "open-map") {
          window.Pages.openMap();
        } else if (action === "close-map") {
          window.Pages.closeMap();
        } else if (action === "open-characters") {
          window.Pages.openCharacters();
        } else if (action === "open-bag") {
          window.Pages.openBag();
        } else if (action === "open-attributes") {
          window.Pages.openAttributes();
        } else if (action === "open-journal") {
          window.Pages.openJournal();
        } else if (action === "open-menu") {
          window.Pages.openMenu();
        }
      });
    });

    // 左上头像收起/展开时间条（无箭头按钮）
    const avatarBtn = document.getElementById("hud-avatar-btn");
    const profileWrap = document.getElementById("hud-profile");
    if (avatarBtn && profileWrap) {
      avatarBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        window.AudioManager.playSfx("click");
        profileWrap.classList.toggle("collapsed");
      });
    }

    // 对话框点击推进与自动播放按钮
    const dlgBox = document.getElementById("dialogue-box");
    if (dlgBox) {
      dlgBox.addEventListener("click", () => window.UI.advanceDialogue());
    }
    const autoBtn = document.getElementById("btn-auto-play");
    if (autoBtn) {
      autoBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        window.UI.toggleAutoPlay();
      });
    }

    // 更新页标签切换
    document.querySelectorAll("[data-update-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        window.AudioManager.playSfx("click");
        window.Pages.updateTab = btn.dataset.updateTab;
        window.Pages.renderUpdate();
      });
    });

    // 隐秘制霸入口：在设置页连点「设置」标题5次
    const settingsTitle = document.getElementById("settings-title");
    if (settingsTitle) {
      settingsTitle.addEventListener("click", () => {
        window.Pages.settingsTitleTaps += 1;
        clearTimeout(window.Pages.settingsTapTimer);
        window.Pages.settingsTapTimer = setTimeout(() => { window.Pages.settingsTitleTaps = 0; }, 2200);
        if (window.Pages.settingsTitleTaps >= 5) {
          window.Pages.settingsTitleTaps = 0;
          if (window.GAME_STATE) {
            window.Pages.openZhba();
            window.UI.showToast("已开启制霸");
          } else {
            window.UI.showToast("请先开始游戏再开启制霸");
          }
        }
      });
    }

    // 存档 JSON 文件导入
    const importInput = document.getElementById("input-import-save");
    if (importInput) {
      importInput.addEventListener("change", () => {
        const file = importInput.files && importInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const data = JSON.parse(String(reader.result));
            if (!data || !data.user) throw new Error("invalid");
            window.GAME_STATE = data;
            window.GAME_STATE.customAssets = window.GAME_CUSTOM_ASSETS;
            window.StateStore.saveToSlot(0, window.GAME_STATE);
            window.UI.showScreen("game");
            window.UI.showToast("已导入存档");
          } catch (err) {
            window.UI.showToast("存档文件格式有误");
          }
        };
        reader.readAsText(file);
        importInput.value = "";
      });
    }

    // 本地图片批量导入预览（仅存于当前浏览器，接入云端后可同步同伴）
    const imgInput = document.getElementById("input-upload-images");
    if (imgInput) {
      imgInput.addEventListener("change", () => {
        const files = Array.from(imgInput.files || []);
        if (!files.length) return;
        const typeEl = document.getElementById("asset-import-type");
        const libEl = document.getElementById("asset-import-lib");
        const type = typeEl ? typeEl.value : "sprite";
        const lib = libEl ? libEl.value : "other";
        let done = 0;
        files.forEach(file => {
          const reader = new FileReader();
          reader.onload = () => {
            const name = file.name.replace(/\.[^.]+$/, "");
            const dataUrl = String(reader.result);
            if (type === "sprite") {
              window.GAME_CUSTOM_ASSETS.sprites.push({ name, url: dataUrl, lib });
            } else {
              const loc = window.GAME_LOCATIONS.find(l => l.name === name || l.id === name);
              if (loc) window.GAME_CUSTOM_ASSETS.scenes[loc.id] = { day: dataUrl, dusk: "", night: "" };
            }
            done += 1;
            if (done === files.length) {
              window.StateStore.saveCustomAssets(window.GAME_CUSTOM_ASSETS);
              window.UI.showToast(`已载入 ${done} 张本地图片`);
              if (window.UI.currentScreen === "assets") window.Pages.renderAssets();
            }
          };
          reader.readAsDataURL(file);
        });
        imgInput.value = "";
      });
    }
  },

  addMyLog(text) {
    const s = window.GAME_STATE;
    if (!s) return;
    s.myLogs.push({ date: window.StateStore.formatShortDate(s.time), text });
    if (s.myLogs.length > 120) s.myLogs.shift();
  },

  addRumorLog(text) {
    const s = window.GAME_STATE;
    if (!s) return;
    s.rumorLogs.push({ date: window.StateStore.formatShortDate(s.time), text });
    if (s.rumorLogs.length > 120) s.rumorLogs.shift();
  },

  // 地点切换并随机触发环境见闻或偶遇人物
  travelTo(locId) {
    const s = window.GAME_STATE;
    if (!s) return;
    s.locationId = locId;
    const loc = window.getLocationById(locId);
    window.UI.refreshGameVisuals();

    const encounterRoll = window.StateStore.randomInt(1, 100);
    if (encounterRoll <= 48 && s.characters.length > 0) {
      const npc = s.characters[Math.floor(Math.random() * s.characters.length)];
      const line = window.GAME_EVENTS.generateNpcLine(npc);
      window.UI.startDialogue([
        { speaker: "", text: `行至${loc.name}，迎面恰好撞见${npc.name}。`, npcSprite: npc.sprite },
        { speaker: npc.name, text: line, npcSprite: npc.sprite }
      ], { npc });
      this.addMyLog(`前往${loc.name}，偶遇${npc.name}。`);
    } else {
      const pool = window.GAME_EVENTS.locationPool[loc.area] || ["四周静谧，微风徐来。"];
      const desc = pool[Math.floor(Math.random() * pool.length)];
      window.UI.startDialogue([{ speaker: "", text: desc, npcSprite: "" }]);
    }
    window.StateStore.saveToSlot(0, s);
  },

  // 推进时辰并生成 NPC 自主传闻
  advancePeriod(steps = 1) {
    const s = window.GAME_STATE;
    if (!s) return;
    const t = s.time;
    const dpm = Number(window.GAME_SETTINGS.daysPerMonth) || t.daysPerMonth || 3;
    t.daysPerMonth = dpm;

    for (let i = 0; i < steps; i++) {
      t.periodIndex += 1;
      if (t.periodIndex >= window.GAME_CONFIG.periods.length) {
        t.periodIndex = 0;
        t.day += 1;
        t.weather = window.GAME_CONFIG.weathers[Math.floor(Math.random() * window.GAME_CONFIG.weathers.length)];
        this.generateNpcRumor();
        if (t.day > dpm) {
          t.day = 1;
          t.month += 1;
          this.generateNpcRumor();
          if (t.month > 12) {
            t.month = 1;
            t.year += 1;
            s.user.age += 1;
            s.characters.forEach(c => { c.age += 1; });
            this.addMyLog(`岁序更替，迎来${t.eraName}${t.year}年。`);
          }
        }
      }
    }

    window.UI.refreshGameVisuals();
    window.StateStore.saveToSlot(0, s);
  },

  advanceMonth() {
    const s = window.GAME_STATE;
    if (!s) return;
    const steps = (s.time.daysPerMonth || 3) * 4;
    this.advancePeriod(steps);
  },

  advanceYear() {
    const s = window.GAME_STATE;
    if (!s) return;
    const steps = (s.time.daysPerMonth || 3) * 4 * 12;
    this.advancePeriod(steps);
  },

  generateNpcRumor() {
    const s = window.GAME_STATE;
    if (!s || s.characters.length < 2) return;
    const pool = window.GAME_EVENTS.rumorTemplates;
    const tpl = pool[Math.floor(Math.random() * pool.length)];
    const i = Math.floor(Math.random() * s.characters.length);
    let j = Math.floor(Math.random() * s.characters.length);
    if (j === i) j = (i + 1) % s.characters.length;
    const text = tpl.replace("{a}", s.characters[i].name).replace("{b}", s.characters[j].name);
    this.addRumorLog(text);
  }
};

document.addEventListener("DOMContentLoaded", () => {
  window.MainApp.init();
});
