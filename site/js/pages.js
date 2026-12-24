/* 全部全屏页面与地图弹窗渲染逻辑 */
window.Pages = {
  createDraft: null,
  saveMode: "save", // save | load
  updateTab: "changelog",
  attrTab: "identity", // identity | attrs | talents
  charCategory: "皇室",
  selectedCharId: null,
  charDetailTab: "identity",
  journalTab: "my", // my | rumor
  mapArea: "后宫",
  settingsTitleTaps: 0,
  settingsTapTimer: null,

  /* ========== 创设角色 ========== */
  openCreate() {
    this.createDraft = {
      gender: "女",
      name: "清晏",
      age: 18,
      remaining: window.GAME_CONFIG.creationFreePoints,
      attrs: {}
    };
    window.GAME_CONFIG.creationAttrs.forEach(k => {
      this.createDraft.attrs[k] = window.StateStore.randomInt(220, 560);
    });
    this.renderCreate();
    window.UI.showScreen("create");
  },

  renderCreate() {
    const body = document.getElementById("create-body");
    const d = this.createDraft;
    if (!body || !d) return;

    const previewSprite = d.gender === "男"
      ? "https://i.postimg.cc/kMyyB06X/1.png"
      : "https://i.postimg.cc/Wp77hBFp/1.png";

    const attrRows = window.GAME_CONFIG.creationAttrs.map(name => `
      <div class="attr-alloc-row">
        <span class="attr-alloc-name">${name}</span>
        <div class="attr-alloc-ctrl">
          <button class="step-btn" data-alloc-minus="${name}" type="button">−</button>
          <button class="attr-num-btn" data-alloc-rand="${name}" type="button">${d.attrs[name]}</button>
          <button class="step-btn" data-alloc-plus="${name}" type="button">+</button>
        </div>
      </div>
    `).join("");

    body.innerHTML = `
      <div class="create-layout">
        <div class="create-left">
          <div class="form-row">
            <span class="form-label">性别</span>
            <div class="gender-group">
              <button class="gender-btn ${d.gender === "女" ? "active" : ""}" data-set-gender="女" type="button">女</button>
              <button class="gender-btn ${d.gender === "男" ? "active" : ""}" data-set-gender="男" type="button">男</button>
            </div>
          </div>
          <div class="form-row">
            <span class="form-label">姓名</span>
            <input id="create-name-input" class="form-input" type="text" maxlength="10" value="${d.name}" />
          </div>
          <div class="form-row">
            <span class="form-label">年龄</span>
            <input id="create-age-input" class="form-input" type="number" min="15" max="45" value="${d.age}" />
          </div>
          <div class="create-preview-wrap">
            <img class="create-sprite-preview" src="${previewSprite}" alt="" />
            <div style="display:flex;flex-direction:column;gap:14px;font-size:30px;color:var(--text-main);">
              <div style="color:var(--gold-light);font-size:34px;">${d.gender === "女" ? "入宫" : "城外平民"}</div>
              <div>${d.gender === "女" ? "初始居于后宫" : "初始居于宫外"}</div>
              <div>定下后不可更改性别</div>
            </div>
          </div>
        </div>

        <div>
          <div class="create-points-bar">
            <span class="create-points-text">可用点数：${d.remaining}</span>
            <button id="btn-rand-all" class="text-action-btn" type="button">全部重随</button>
          </div>
          <div class="attr-alloc-grid">${attrRows}</div>
          <div class="create-submit-wrap">
            <button id="btn-confirm-create" class="primary-btn" type="button">启程</button>
          </div>
        </div>
      </div>
    `;

    body.querySelectorAll("[data-set-gender]").forEach(btn => {
      btn.addEventListener("click", () => {
        window.AudioManager.playSfx("click");
        d.gender = btn.dataset.setGender;
        if (d.gender === "男" && d.name === "清晏") d.name = "云舟";
        if (d.gender === "女" && d.name === "云舟") d.name = "清晏";
        this.renderCreate();
      });
    });

    const nameInput = document.getElementById("create-name-input");
    if (nameInput) nameInput.addEventListener("input", () => { d.name = nameInput.value.trim(); });
    const ageInput = document.getElementById("create-age-input");
    if (ageInput) ageInput.addEventListener("change", () => {
      d.age = Math.max(15, Math.min(45, Number(ageInput.value) || 18));
      ageInput.value = d.age;
    });

    body.querySelectorAll("[data-alloc-rand]").forEach(btn => {
      btn.addEventListener("click", () => {
        window.AudioManager.playSfx("click");
        const k = btn.dataset.allocRand;
        d.attrs[k] = window.StateStore.randomInt(120, 620);
        this.renderCreate();
      });
    });

    body.querySelectorAll("[data-alloc-plus]").forEach(btn => {
      btn.addEventListener("click", () => {
        const k = btn.dataset.allocPlus;
        const step = Math.min(20, d.remaining, 1000 - d.attrs[k]);
        if (step > 0) {
          d.attrs[k] += step;
          d.remaining -= step;
          this.renderCreate();
        }
      });
    });

    body.querySelectorAll("[data-alloc-minus]").forEach(btn => {
      btn.addEventListener("click", () => {
        const k = btn.dataset.allocMinus;
        const step = Math.min(20, d.attrs[k] - 1);
        if (step > 0) {
          d.attrs[k] -= step;
          d.remaining += step;
          this.renderCreate();
        }
      });
    });

    document.getElementById("btn-rand-all").addEventListener("click", () => {
      window.AudioManager.playSfx("click");
      window.GAME_CONFIG.creationAttrs.forEach(k => {
        d.attrs[k] = window.StateStore.randomInt(180, 600);
      });
      d.remaining = window.GAME_CONFIG.creationFreePoints;
      this.renderCreate();
    });

    document.getElementById("btn-confirm-create").addEventListener("click", () => {
      window.AudioManager.playSfx("page");
      const user = window.StateStore.createDefaultUser(d.gender);
      user.name = d.name || (d.gender === "男" ? "云舟" : "清晏");
      user.age = d.age || 18;
      Object.assign(user.attrs, d.attrs);
      user.rank = window.GAME_EVENTS.determineInitialRank(d.gender, user.attrs);

      window.GAME_STATE = window.StateStore.createNewGameState(user);
      window.GAME_STATE.customAssets = window.GAME_CUSTOM_ASSETS;
      window.StateStore.saveToSlot(0, window.GAME_STATE);

      window.UI.showScreen("game");
      const opening = d.gender === "女" ? window.GAME_EVENTS.openingFemale : window.GAME_EVENTS.openingMale;
      window.UI.startDialogue(opening.concat([
        {
          speaker: "",
          text: d.gender === "女"
            ? `宫中依礼为你拟定初始位分「${user.rank}」。可自右侧地图游历各方，或开启记事与人物页查看近况。`
            : `你以「${user.rank}」之身暂居城外。可自右侧地图游历市井与郊野，亦可打探宫中动静。`
        }
      ]));
    });
  },

  /* ========== 设置页 ========== */
  openSettings() {
    this.renderSettings();
    window.UI.showScreen("settings");
  },

  renderSettings() {
    const body = document.getElementById("settings-body");
    const st = window.GAME_SETTINGS;
    if (!body) return;

    const daysChips = window.GAME_CONFIG.daysPerMonthOptions.map(n => `
      <button class="chip-btn ${Number(st.daysPerMonth) === n ? "active" : ""}" data-set-dpm="${n}" type="button">${n}日</button>
    `).join("");

    const lightOptions = [
      { key: "auto", label: "随时间" },
      { key: "day", label: "昼" },
      { key: "dusk", label: "暮" },
      { key: "night", label: "夜" }
    ];
    const lightChips = lightOptions.map(o => `
      <button class="chip-btn ${st.lightingOverride === o.key ? "active" : ""}" data-set-light="${o.key}" type="button">${o.label}</button>
    `).join("");

    body.innerHTML = `
      <div class="settings-list">
        <div class="setting-row">
          <span class="setting-label">BGM 音量</span>
          <div class="setting-control">
            <input class="gold-slider" type="range" min="0" max="100" value="${st.bgmVolume}" data-setting-key="bgmVolume" />
            <span class="setting-value" id="val-bgmVolume">${st.bgmVolume}</span>
          </div>
        </div>

        <div class="setting-row">
          <span class="setting-label">音效音量</span>
          <div class="setting-control">
            <input class="gold-slider" type="range" min="0" max="100" value="${st.sfxVolume}" data-setting-key="sfxVolume" />
            <span class="setting-value" id="val-sfxVolume">${st.sfxVolume}</span>
          </div>
        </div>

        <div class="setting-row">
          <span class="setting-label">文字速度</span>
          <div class="setting-control">
            <input class="gold-slider" type="range" min="1" max="100" value="${st.textSpeed}" data-setting-key="textSpeed" />
            <span class="setting-value" id="val-textSpeed">${st.textSpeed}</span>
          </div>
        </div>

        <div class="setting-row">
          <span class="setting-label">自动播放速度</span>
          <div class="setting-control">
            <input class="gold-slider" type="range" min="1" max="100" value="${st.autoSpeed}" data-setting-key="autoSpeed" />
            <span class="setting-value" id="val-autoSpeed">${st.autoSpeed}</span>
          </div>
        </div>

        <div class="setting-row">
          <span class="setting-label">每月日数</span>
          <div class="setting-control">
            <div class="chip-group">${daysChips}</div>
          </div>
        </div>

        <div class="setting-row">
          <span class="setting-label">场景光影</span>
          <div class="setting-control">
            <div class="chip-group">${lightChips}</div>
          </div>
        </div>
      </div>
    `;

    body.querySelectorAll("[data-setting-key]").forEach(slider => {
      slider.addEventListener("input", () => {
        const key = slider.dataset.settingKey;
        st[key] = Number(slider.value);
        const valEl = document.getElementById("val-" + key);
        if (valEl) valEl.textContent = String(st[key]);
        window.StateStore.saveSettings(st);
        window.AudioManager.applyVolume();
      });
    });

    body.querySelectorAll("[data-set-dpm]").forEach(btn => {
      btn.addEventListener("click", () => {
        window.AudioManager.playSfx("click");
        const val = Number(btn.dataset.setDpm);
        st.daysPerMonth = val;
        if (window.GAME_STATE && window.GAME_STATE.time) {
          window.GAME_STATE.time.daysPerMonth = val;
          if (window.GAME_STATE.time.day > val) window.GAME_STATE.time.day = val;
        }
        window.StateStore.saveSettings(st);
        this.renderSettings();
      });
    });

    body.querySelectorAll("[data-set-light]").forEach(btn => {
      btn.addEventListener("click", () => {
        window.AudioManager.playSfx("click");
        st.lightingOverride = btn.dataset.setLight;
        window.StateStore.saveSettings(st);
        this.renderSettings();
      });
    });
  },

  /* ========== 更新与教程页（点标题展开，无折叠按钮） ========== */
  openUpdate(tab) {
    if (tab) this.updateTab = tab;
    this.renderUpdate();
    window.UI.showScreen("update");
  },

  renderUpdate() {
    document.querySelectorAll("[data-update-tab]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.updateTab === this.updateTab);
    });
    const body = document.getElementById("update-body");
    if (!body) return;

    const list = this.updateTab === "tutorial"
      ? window.GAME_CONFIG.tutorials
      : window.GAME_CONFIG.changelog;

    body.innerHTML = `
      <div class="accordion-list">
        ${list.map((item, idx) => `
          <div class="accordion-item ${idx === 0 ? "open" : ""}">
            <button class="accordion-title" type="button">${item.title}</button>
            <div class="accordion-content">${item.content}</div>
          </div>
        `).join("")}
      </div>
    `;

    body.querySelectorAll(".accordion-title").forEach(btn => {
      btn.addEventListener("click", () => {
        window.AudioManager.playSfx("click");
        btn.parentElement.classList.toggle("open");
      });
    });
  },

  /* ========== 存档 / 读档 ========== */
  openSaves(mode) {
    this.saveMode = mode || "save";
    const titleEl = document.getElementById("saves-title");
    if (titleEl) titleEl.textContent = this.saveMode === "load" ? "读档" : "存档";
    this.renderSaves();
    window.UI.showScreen("saves");
  },

  renderSaves() {
    const body = document.getElementById("saves-body");
    if (!body) return;

    const slotsHtml = [];
    for (let i = 0; i < window.GAME_CONFIG.saveSlotCount; i++) {
      const meta = window.StateStore.getSaveSlotMeta(i);
      const label = i === 0 ? "自动档" : `存档 ${i}`;
      slotsHtml.push(`
        <div class="save-slot">
          <div class="save-info">
            <div class="save-name">${label}${meta ? ` · ${meta.name}` : ""}</div>
            <div class="save-meta">${meta ? `${meta.dateText} · ${meta.locationName}` : "空"}</div>
          </div>
          <div class="save-btns">
            ${this.saveMode === "save" && window.GAME_STATE ? `<button class="text-action-btn" data-save-slot="${i}" type="button">保存</button>` : ""}
            ${meta ? `<button class="text-action-btn" data-load-slot="${i}" type="button">读取</button>` : ""}
            ${meta ? `<button class="text-action-btn danger" data-del-slot="${i}" type="button">删除</button>` : ""}
          </div>
        </div>
      `);
    }

    body.innerHTML = `
      <div class="saves-actions">
        ${window.GAME_STATE ? `<button id="btn-export-save" class="text-action-btn" type="button">导出存档文件</button>` : ""}
        <button id="btn-import-save" class="text-action-btn" type="button">导入存档文件</button>
      </div>
      <div class="saves-grid">${slotsHtml.join("")}</div>
    `;

    body.querySelectorAll("[data-save-slot]").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.saveSlot);
        const ok = window.StateStore.saveToSlot(idx, window.GAME_STATE);
        window.UI.showToast(ok ? "已保存" : "保存失败");
        this.renderSaves();
      });
    });

    body.querySelectorAll("[data-load-slot]").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.loadSlot);
        const loaded = window.StateStore.loadFromSlot(idx);
        if (loaded) {
          window.GAME_STATE = loaded;
          window.GAME_STATE.customAssets = window.GAME_CUSTOM_ASSETS;
          window.UI.showScreen("game");
          window.UI.showToast("已读档");
        } else {
          window.UI.showToast("读档失败");
        }
      });
    });

    body.querySelectorAll("[data-del-slot]").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.delSlot);
        window.StateStore.deleteSlot(idx);
        this.renderSaves();
      });
    });

    const expBtn = document.getElementById("btn-export-save");
    if (expBtn) {
      expBtn.addEventListener("click", () => {
        if (!window.GAME_STATE) return;
        const copy = JSON.parse(JSON.stringify(window.GAME_STATE));
        delete copy.apiKey;
        delete copy.token;
        const blob = new Blob([JSON.stringify(copy, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `${copy.user.name || "palace"}_save.json`;
        a.click();
        URL.revokeObjectURL(a.href);
        window.UI.showToast("已导出");
      });
    }

    const impBtn = document.getElementById("btn-import-save");
    if (impBtn) {
      impBtn.addEventListener("click", () => {
        document.getElementById("input-import-save").click();
      });
    }
  },

  /* ========== 属性页（三分页：身份 / 数值 / 才艺，全程成语色阶不露数字） ========== */
  openAttributes() {
    if (!window.GAME_STATE) return;
    this.renderAttributes();
    window.UI.showScreen("attributes");
  },

  renderAttributes() {
    const body = document.getElementById("attributes-body");
    const u = window.GAME_STATE && window.GAME_STATE.user;
    if (!body || !u) return;

    let tabHtml = "";
    if (this.attrTab === "identity") {
      tabHtml = `
        <div class="info-grid">
          <div class="info-row"><span class="info-key">姓名</span><span class="info-val">${u.name}</span></div>
          <div class="info-row"><span class="info-key">性别</span><span class="info-val">${u.gender}</span></div>
          <div class="info-row"><span class="info-key">年龄</span><span class="info-val">${u.age}</span></div>
          <div class="info-row"><span class="info-key">生辰</span><span class="info-val">${u.birthday}</span></div>
          <div class="info-row"><span class="info-key">状态</span><span class="info-val">${u.status}</span></div>
          <div class="info-row"><span class="info-key">位分</span><span class="info-val">${u.rank}</span></div>
          <div class="info-row"><span class="info-key">封号</span><span class="info-val">${u.title}</span></div>
          <div class="info-row"><span class="info-key">家世</span><span class="info-val">${u.family}</span></div>
          <div class="info-row"><span class="info-key">私库</span><span class="info-val">${u.silver} 两</span></div>
          <div class="info-row"><span class="info-key">勤勉</span><span class="info-val">${u.diligence}</span></div>
          <div class="info-row"><span class="info-key">性格</span><span class="info-val">${u.personality}</span></div>
          <div class="info-row"><span class="info-key">擅长</span><span class="info-val">${u.specialty}</span></div>
          <div class="info-row"><span class="info-key">爱好</span><span class="info-val">${u.hobby}</span></div>
          <div class="info-row"><span class="info-key">交好</span><span class="info-val">${u.friends.length ? u.friends.join("、") : "暂无"}</span></div>
          <div class="info-row"><span class="info-key">交恶</span><span class="info-val">${u.enemies.length ? u.enemies.join("、") : "暂无"}</span></div>
          <div class="info-row full">
            <span class="info-key">心境</span>
            <input id="input-user-mood" class="info-input" type="text" maxlength="20" value="${u.mood || ""}" />
          </div>
          <div class="info-row full">
            <span class="info-key">特质</span>
            <div class="trait-list">
              ${(u.traits || []).map(t => `<span class="trait-item">${t}</span>`).join("") || "无"}
            </div>
          </div>
        </div>
      `;
    } else if (this.attrTab === "attrs") {
      tabHtml = `
        <div class="info-grid">
          ${window.GAME_CONFIG.displayAttrs.map(name => {
            const disp = window.GAME_IDIOMS.getAttrDisplay(name, u.attrs[name]);
            return `
              <div class="info-row">
                <span class="info-key">${name}</span>
                <span class="info-val ${disp.className}">${disp.text}</span>
              </div>
            `;
          }).join("")}
        </div>
      `;
    } else {
      tabHtml = `
        <div class="info-grid">
          ${window.GAME_CONFIG.talents.map(name => {
            const disp = window.GAME_IDIOMS.getTalentDisplay(name, u.talents[name]);
            return `
              <div class="info-row">
                <span class="info-key">${name}</span>
                <span class="info-val ${disp.className}">${disp.text}</span>
              </div>
            `;
          }).join("")}
        </div>
      `;
    }

    body.innerHTML = `
      <div class="split-layout">
        <div class="split-left">
          <img class="split-portrait" src="${u.sprite}" alt="" />
          <div class="split-portrait-actions">
            <button id="btn-switch-user-sprite" class="text-action-btn" type="button">更换立绘</button>
          </div>
        </div>
        <div class="split-right">
          <div class="sub-tabs">
            <button class="sub-tab-btn ${this.attrTab === "identity" ? "active" : ""}" data-attr-tab="identity" type="button">身份</button>
            <button class="sub-tab-btn ${this.attrTab === "attrs" ? "active" : ""}" data-attr-tab="attrs" type="button">数值</button>
            <button class="sub-tab-btn ${this.attrTab === "talents" ? "active" : ""}" data-attr-tab="talents" type="button">才艺</button>
          </div>
          <div class="split-scroll scroll-hidden">${tabHtml}</div>
        </div>
      </div>
    `;

    body.querySelectorAll("[data-attr-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        window.AudioManager.playSfx("click");
        this.attrTab = btn.dataset.attrTab;
        this.renderAttributes();
      });
    });

    const moodInput = document.getElementById("input-user-mood");
    if (moodInput) {
      moodInput.addEventListener("change", () => {
        u.mood = moodInput.value.trim();
        window.UI.showToast("已更新心境");
      });
    }

    document.getElementById("btn-switch-user-sprite").addEventListener("click", () => {
      const pool = window.GAME_ASSETS.getSelectableUserSprites(u.gender, window.GAME_CUSTOM_ASSETS.sprites);
      if (!pool.length) return;
      const idx = pool.findIndex(item => item.url === u.sprite);
      const next = pool[(idx + 1) % pool.length];
      u.sprite = next.url;
      window.UI.showToast(`已换为：${next.name}`);
      this.renderAttributes();
    });
  },

  /* ========== 人物页（分类 + 详情） ========== */
  openCharacters() {
    if (!window.GAME_STATE) return;
    this.selectedCharId = null;
    this.renderCharacters();
    window.UI.showScreen("characters");
  },

  renderCharacters() {
    const body = document.getElementById("characters-body");
    const titleEl = document.getElementById("characters-title");
    if (!body || !window.GAME_STATE) return;

    if (this.selectedCharId) {
      const npc = window.GAME_STATE.characters.find(c => c.id === this.selectedCharId);
      if (npc) {
        if (titleEl) titleEl.textContent = npc.name;
        this.renderCharacterDetail(body, npc);
        return;
      }
      this.selectedCharId = null;
    }

    if (titleEl) titleEl.textContent = "人物";
    const tabs = window.GAME_CONFIG.characterCategories.map(cat => `
      <button class="tab-btn ${this.charCategory === cat ? "active" : ""}" data-char-cat="${cat}" type="button">${cat}</button>
    `).join("");

    const filtered = window.GAME_STATE.characters.filter(c => c.category === this.charCategory);
    const cards = filtered.map(c => {
      const fav = window.GAME_IDIOMS.getAttrDisplay("好感", c.favor);
      return `
        <button class="char-card" data-open-char="${c.id}" type="button">
          <img class="char-avatar" src="${c.sprite}" alt="" />
          <div class="char-meta">
            <div class="char-name">${c.name}</div>
            <div class="char-rank">${c.rank}${c.title ? ` · ${c.title}` : ""}</div>
            <div class="char-mood">${c.mood} · <span class="${fav.className}">${fav.text}</span></div>
          </div>
        </button>
      `;
    }).join("");

    body.innerHTML = `
      <div class="chars-layout">
        <div class="chars-tabs">${tabs}</div>
        <div class="chars-grid scroll-hidden">${cards || `<div style="font-size:32px;color:var(--text-sub);">此栏暂无人物</div>`}</div>
      </div>
    `;

    body.querySelectorAll("[data-char-cat]").forEach(btn => {
      btn.addEventListener("click", () => {
        window.AudioManager.playSfx("click");
        this.charCategory = btn.dataset.charCat;
        this.renderCharacters();
      });
    });

    body.querySelectorAll("[data-open-char]").forEach(btn => {
      btn.addEventListener("click", () => {
        window.AudioManager.playSfx("page");
        this.selectedCharId = btn.dataset.openChar;
        this.charDetailTab = "identity";
        this.renderCharacters();
      });
    });
  },

  renderCharacterDetail(container, npc) {
    const fav = window.GAME_IDIOMS.getAttrDisplay("好感", npc.favor);
    let tabHtml = "";
    if (this.charDetailTab === "identity") {
      tabHtml = `
        <div class="info-grid">
          <div class="info-row"><span class="info-key">姓名</span><span class="info-val">${npc.name}</span></div>
          <div class="info-row"><span class="info-key">性别</span><span class="info-val">${npc.gender}</span></div>
          <div class="info-row"><span class="info-key">年龄</span><span class="info-val">${npc.age}</span></div>
          <div class="info-row"><span class="info-key">身份</span><span class="info-val">${npc.rank}</span></div>
          <div class="info-row"><span class="info-key">封号</span><span class="info-val">${npc.title || "无"}</span></div>
          <div class="info-row"><span class="info-key">好感</span><span class="info-val ${fav.className}">${fav.text}</span></div>
          <div class="info-row"><span class="info-key">性格</span><span class="info-val">${npc.personality}</span></div>
          <div class="info-row"><span class="info-key">心境</span><span class="info-val">${npc.mood}</span></div>
          <div class="info-row"><span class="info-key">擅长</span><span class="info-val">${npc.specialty || "无"}</span></div>
          <div class="info-row"><span class="info-key">爱好</span><span class="info-val">${npc.hobby || "无"}</span></div>
          <div class="info-row full">
            <span class="info-key">特质</span>
            <div class="trait-list">${(npc.traits || []).map(t => `<span class="trait-item">${t}</span>`).join("") || "无"}</div>
          </div>
          <div class="info-row full">
            <span class="info-key">印象</span>
            <input id="input-npc-impression" class="info-input" type="text" maxlength="60" value="${npc.impression || ""}" />
          </div>
        </div>
      `;
    } else if (this.charDetailTab === "attrs") {
      tabHtml = `
        <div class="info-grid">
          ${window.GAME_CONFIG.displayAttrs.map(name => {
            const disp = window.GAME_IDIOMS.getAttrDisplay(name, npc.attrs[name]);
            return `<div class="info-row"><span class="info-key">${name}</span><span class="info-val ${disp.className}">${disp.text}</span></div>`;
          }).join("")}
        </div>
      `;
    } else {
      tabHtml = `
        <div class="info-grid">
          ${window.GAME_CONFIG.talents.map(name => {
            const disp = window.GAME_IDIOMS.getTalentDisplay(name, npc.talents[name]);
            return `<div class="info-row"><span class="info-key">${name}</span><span class="info-val ${disp.className}">${disp.text}</span></div>`;
          }).join("")}
        </div>
      `;
    }

    container.innerHTML = `
      <div class="split-layout">
        <div class="split-left">
          <img class="split-portrait" src="${npc.sprite}" alt="" />
          <div class="split-portrait-actions">
            <button id="btn-npc-talk" class="text-action-btn" type="button">交谈</button>
            <button id="btn-npc-sprite" class="text-action-btn" type="button">更换立绘</button>
          </div>
        </div>
        <div class="split-right">
          <div class="sub-tabs">
            <button class="sub-tab-btn ${this.charDetailTab === "identity" ? "active" : ""}" data-cd-tab="identity" type="button">身份</button>
            <button class="sub-tab-btn ${this.charDetailTab === "attrs" ? "active" : ""}" data-cd-tab="attrs" type="button">数值</button>
            <button class="sub-tab-btn ${this.charDetailTab === "talents" ? "active" : ""}" data-cd-tab="talents" type="button">才艺</button>
          </div>
          <div class="split-scroll scroll-hidden">${tabHtml}</div>
        </div>
      </div>
    `;

    container.querySelectorAll("[data-cd-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        this.charDetailTab = btn.dataset.cdTab;
        this.renderCharacterDetail(container, npc);
      });
    });

    const impInput = document.getElementById("input-npc-impression");
    if (impInput) {
      impInput.addEventListener("change", () => {
        npc.impression = impInput.value.trim();
        window.UI.showToast("已保存印象");
      });
    }

    document.getElementById("btn-npc-sprite").addEventListener("click", () => {
      const pool = window.GAME_ASSETS.getAllSprites(window.GAME_CUSTOM_ASSETS.sprites);
      if (!pool.length) return;
      const idx = pool.findIndex(item => item.url === npc.sprite);
      const next = pool[(idx + 1) % pool.length];
      npc.sprite = next.url;
      window.UI.showToast(`已换为：${next.name}`);
      this.renderCharacterDetail(container, npc);
    });

    document.getElementById("btn-npc-talk").addEventListener("click", () => {
      window.AudioManager.playSfx("page");
      window.UI.showScreen("game");
      const line = window.GAME_EVENTS.generateNpcLine(npc);
      window.UI.startDialogue([
        { speaker: npc.name, text: line, npcSprite: npc.sprite },
        {
          speaker: "",
          text: `与${npc.name}短暂寒暄，各自心下留了三分思量。`,
          choices: [
            {
              label: "温言示好",
              onSelect: () => {
                npc.favor = Math.min(1000, npc.favor + 18);
                window.MainApp.addMyLog(`与${npc.name}温言相谈，彼此好感渐增。`);
                window.UI.startDialogue([{ speaker: npc.name, text: "“难得你如此懂我心意，日后常来坐坐便是。”", npcSprite: npc.sprite }]);
              }
            },
            {
              label: "不动声色",
              onSelect: () => {
                window.MainApp.addMyLog(`与${npc.name}浅谈数语，未露半点底细。`);
                window.UI.startDialogue([{ speaker: "", text: "你淡然一笑，并未多言。" }]);
              }
            }
          ]
        }
      ], { npc });
    });
  },

  /* ========== 记事页 ========== */
  openJournal() {
    if (!window.GAME_STATE) return;
    this.renderJournal();
    window.UI.showScreen("journal");
  },

  renderJournal() {
    const body = document.getElementById("journal-body");
    const s = window.GAME_STATE;
    if (!body || !s) return;

    const logs = this.journalTab === "rumor" ? s.rumorLogs : s.myLogs;
    body.innerHTML = `
      <div class="journal-toolbar">
        <div class="sub-tabs" style="margin:0;border:none;">
          <button class="sub-tab-btn ${this.journalTab === "my" ? "active" : ""}" data-j-tab="my" type="button">我的记事</button>
          <button class="sub-tab-btn ${this.journalTab === "rumor" ? "active" : ""}" data-j-tab="rumor" type="button">宫中传闻</button>
        </div>
        <div class="chip-group">
          <button class="text-action-btn" id="btn-adv-period" type="button">推进时辰</button>
          <button class="text-action-btn" id="btn-adv-month" type="button">转月</button>
          <button class="text-action-btn" id="btn-adv-year" type="button">转年</button>
        </div>
      </div>
      <div class="log-list">
        ${logs.slice().reverse().map(item => `
          <div class="log-item">
            <span class="log-date">${item.date}</span>
            <span class="log-text">${item.text}</span>
          </div>
        `).join("")}
      </div>
    `;

    body.querySelectorAll("[data-j-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        this.journalTab = btn.dataset.jTab;
        this.renderJournal();
      });
    });

    document.getElementById("btn-adv-period").addEventListener("click", () => {
      window.MainApp.advancePeriod(1);
      this.renderJournal();
    });
    document.getElementById("btn-adv-month").addEventListener("click", () => {
      window.MainApp.advanceMonth();
      this.renderJournal();
    });
    document.getElementById("btn-adv-year").addEventListener("click", () => {
      window.MainApp.advanceYear();
      this.renderJournal();
    });
  },

  /* ========== 背包页 ========== */
  openBag() {
    if (!window.GAME_STATE) return;
    this.renderBag();
    window.UI.showScreen("bag");
  },

  renderBag() {
    const body = document.getElementById("bag-body");
    const items = window.GAME_STATE ? window.GAME_STATE.items : [];
    if (!body) return;

    body.innerHTML = items.map((it, idx) => `
      <div class="bag-row">
        <div class="bag-info">
          <div class="bag-name">${it.name}</div>
          <div class="bag-desc">${it.desc}</div>
        </div>
        <div class="bag-right">
          <span>× ${it.qty}</span>
          <button class="text-action-btn" data-use-item="${idx}" type="button">使用</button>
        </div>
      </div>
    `).join("") || `<div style="font-size:32px;color:var(--text-sub);">行囊空空</div>`;

    body.querySelectorAll("[data-use-item]").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.useItem);
        const item = items[idx];
        if (!item || item.qty <= 0) return;
        const u = window.GAME_STATE.user;

        if (item.effect.startsWith("silver:")) {
          const amt = Number(item.effect.split(":")[1]) || 0;
          u.silver += amt;
          item.qty -= 1;
          window.UI.showToast(`银两增加 ${amt} 两`);
        } else if (item.effect.startsWith("attr:")) {
          const parts = item.effect.split(":");
          const k = parts[1];
          const v = Number(parts[2]) || 0;
          u.attrs[k] = Math.min(1000, (u.attrs[k] || 0) + v);
          item.qty -= 1;
          window.UI.showToast(`${k}有所精进`);
        } else if (item.effect.startsWith("talent:")) {
          const pairs = item.effect.slice(7).split(",");
          pairs.forEach(p => {
            const [k, v] = p.split(":");
            u.talents[k] = Math.min(1000, (u.talents[k] || 0) + (Number(v) || 0));
          });
          item.qty -= 1;
          window.UI.showToast("才艺有所进益");
        } else if (item.effect === "poison") {
          this.triggerAssassinationAttempt();
          return;
        } else {
          window.UI.showToast("暂留作礼赠之物");
          return;
        }

        if (item.qty <= 0) items.splice(idx, 1);
        this.renderBag();
      });
    });
  },

  triggerAssassinationAttempt() {
    const s = window.GAME_STATE;
    const u = s.user;
    const chance = Math.min(92, Math.max(12, Math.round((u.attrs["心计"] * 0.4 + u.talents["毒术"] * 0.4 + u.attrs["武艺"] * 0.2) / 10)));
    const roll = window.StateStore.randomInt(1, 100);
    const poisonItem = s.items.find(i => i.id === "secret_poison");
    if (poisonItem) poisonItem.qty = Math.max(0, poisonItem.qty - 1);

    window.UI.showScreen("game");
    if (roll <= chance) {
      window.MainApp.addMyLog("夜深人静之际暗行毒计，竟未露半分破绽，朝野局势骤变。");
      u.rank = u.gender === "女" ? "共主 · 女帝" : "共主 · 新帝";
      window.UI.startDialogue([
        { speaker: "", text: "烛火摇曳间，那盏参茶悄然入喉。翌晨钟鸣骤起，宫门紧闭，旧主已再无回天之力。" },
        { speaker: "", text: "自今日起，天下权柄易手。若想恢复或继续游历，随时可自记事与制霸中调整。" }
      ]);
    } else {
      window.MainApp.addMyLog("谋划败露，御前侍卫骤起合围，所幸提前留有退路，险险脱身。");
      u.silver = Math.max(0, u.silver - 120);
      u.status = "轻伤潜避";
      window.UI.startDialogue([
        { speaker: "", text: "茶盏刚递至案前，殿外忽起甲胄碰撞之声。事败之际，你借夜色自偏廊遁走，银钱损去不少。" }
      ]);
    }
  },

  /* ========== 菜单页 ========== */
  openMenu() {
    this.renderMenu();
    window.UI.showScreen("menu");
  },

  renderMenu() {
    const body = document.getElementById("menu-body");
    if (!body) return;
    const zhbaVisible = window.GAME_STATE && window.GAME_STATE.zhbaUnlocked;

    body.innerHTML = `
      <div class="menu-list">
        <button class="menu-item-btn" data-menu="advance" type="button">推进时辰</button>
        <button class="menu-item-btn" data-menu="save" type="button">存档</button>
        <button class="menu-item-btn" data-menu="load" type="button">读档</button>
        <button class="menu-item-btn" data-menu="settings" type="button">设置</button>
        <button class="menu-item-btn" data-menu="update" type="button">更新</button>
        <button class="menu-item-btn" data-menu="assets" type="button">素材</button>
        ${zhbaVisible ? `<button class="menu-item-btn" data-menu="zhba" type="button">制霸</button>` : ""}
        <button class="menu-item-btn" data-menu="cover" type="button">返回封面</button>
      </div>
    `;

    body.querySelectorAll("[data-menu]").forEach(btn => {
      btn.addEventListener("click", () => {
        window.AudioManager.playSfx("page");
        const act = btn.dataset.menu;
        if (act === "advance") {
          window.MainApp.advancePeriod(1);
          window.UI.showScreen("game");
        } else if (act === "save") this.openSaves("save");
        else if (act === "load") this.openSaves("load");
        else if (act === "settings") this.openSettings();
        else if (act === "update") this.openUpdate("changelog");
        else if (act === "assets") this.openAssets();
        else if (act === "zhba") this.openZhba();
        else if (act === "cover") window.UI.showScreen("cover");
      });
    });
  },

  /* ========== 批量素材管理 ========== */
  openAssets() {
    this.renderAssets();
    window.UI.showScreen("assets");
  },

  renderAssets() {
    const body = document.getElementById("assets-body");
    if (!body) return;
    const libOptions = Object.keys(window.GAME_CONFIG.spriteLibraries).map(k =>
      `<option value="${k}">${window.GAME_CONFIG.spriteLibraries[k]}</option>`
    ).join("");

    const countSprites = window.GAME_CUSTOM_ASSETS.sprites.length;
    const countScenes = Object.keys(window.GAME_CUSTOM_ASSETS.scenes).length;

    body.innerHTML = `
      <div class="asset-section">
        <div class="section-heading">批量贴入直链（每行「名称:链接」）</div>
        <div style="display:flex;gap:28px;align-items:center;">
          <select id="asset-import-type">
            <option value="sprite">立绘</option>
            <option value="scene">场景</option>
          </select>
          <select id="asset-import-lib">${libOptions}</select>
          <button id="btn-import-urls" class="text-action-btn" type="button">导入链接</button>
          <button id="btn-pick-local-imgs" class="text-action-btn" type="button">选择本地图片</button>
        </div>
        <textarea id="asset-url-textarea" class="asset-textarea" placeholder="例：&#10;太和殿:https://i.postimg.cc/...&#10;新女妃:https://i.postimg.cc/..."></textarea>
        <div style="font-size:28px;color:var(--text-sub);">已保存自添立绘 ${countSprites} 张，自添场景 ${countScenes} 处</div>
      </div>
    `;

    document.getElementById("btn-import-urls").addEventListener("click", () => {
      const text = document.getElementById("asset-url-textarea").value || "";
      const type = document.getElementById("asset-import-type").value;
      const lib = document.getElementById("asset-import-lib").value;
      const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      let added = 0;

      lines.forEach(line => {
        const sep = line.indexOf(":") > -1 ? line.indexOf(":") : line.indexOf("：");
        if (sep === -1) return;
        const name = line.slice(0, sep).trim();
        const url = line.slice(sep + 1).trim();
        if (!name || !/^https?:\/\//i.test(url)) return;

        if (type === "sprite") {
          window.GAME_CUSTOM_ASSETS.sprites.push({ name, url, lib });
          added++;
        } else {
          const loc = window.GAME_LOCATIONS.find(l => l.name === name || l.id === name);
          if (loc) {
            window.GAME_CUSTOM_ASSETS.scenes[loc.id] = { day: url, dusk: "", night: "" };
            added++;
          }
        }
      });

      window.StateStore.saveCustomAssets(window.GAME_CUSTOM_ASSETS);
      window.UI.showToast(added ? `已导入 ${added} 项` : "未识别到有效链接");
      this.renderAssets();
    });

    document.getElementById("btn-pick-local-imgs").addEventListener("click", () => {
      document.getElementById("input-upload-images").click();
    });
  },

  /* ========== 隐秘制霸面板 ========== */
  openZhba() {
    if (!window.GAME_STATE) return;
    window.GAME_STATE.zhbaUnlocked = true;
    this.renderZhba();
    window.UI.showScreen("zhba");
  },

  renderZhba() {
    const body = document.getElementById("zhba-body");
    const s = window.GAME_STATE;
    if (!body || !s) return;
    const u = s.user;

    body.innerHTML = `
      <div class="asset-section">
        <div class="section-heading">时间、天气与银两</div>
        <div class="info-grid">
          <div class="info-row">
            <span class="info-key">银两</span>
            <input id="zhba-silver" class="info-input" type="number" value="${u.silver}" />
          </div>
          <div class="info-row">
            <span class="info-key">位分</span>
            <input id="zhba-rank" class="info-input" type="text" value="${u.rank}" />
          </div>
          <div class="info-row">
            <span class="info-key">天气</span>
            <select id="zhba-weather">
              ${window.GAME_CONFIG.weathers.map(w => `<option value="${w}" ${s.time.weather === w ? "selected" : ""}>${w}</option>`).join("")}
            </select>
          </div>
          <div class="info-row">
            <span class="info-key">年份</span>
            <input id="zhba-year" class="info-input" type="number" min="1" value="${s.time.year}" />
          </div>
        </div>
        <div style="display:flex;gap:28px;margin-top:12px;">
          <button id="zhba-save-basic" class="text-action-btn" type="button">应用改动</button>
          <button id="zhba-max-all" class="text-action-btn" type="button">属性全满</button>
          <button id="zhba-hide-panel" class="text-action-btn danger" type="button">关闭制霸</button>
        </div>
      </div>

      <div class="asset-section">
        <div class="section-heading">主角数值（直改）</div>
        <div class="info-grid">
          ${window.GAME_CONFIG.displayAttrs.map(name => `
            <div class="info-row">
              <span class="info-key">${name}</span>
              <input class="info-input zhba-attr-input" data-zhba-attr="${name}" type="number" min="1" max="1000" value="${u.attrs[name] || 1}" />
            </div>
          `).join("")}
        </div>
      </div>

      <div class="asset-section">
        <div class="section-heading">新增人物</div>
        <div class="info-grid">
          <div class="info-row"><span class="info-key">姓名</span><input id="zhba-new-name" class="info-input" type="text" placeholder="输入姓名" /></div>
          <div class="info-row">
            <span class="info-key">分类</span>
            <select id="zhba-new-cat">
              ${window.GAME_CONFIG.characterCategories.map(c => `<option value="${c}">${c}</option>`).join("")}
            </select>
          </div>
          <div class="info-row"><span class="info-key">身份</span><input id="zhba-new-rank" class="info-input" type="text" placeholder="如：贵人、侍卫" /></div>
          <div class="info-row"><span class="info-key">立绘直链</span><input id="zhba-new-sprite" class="info-input" type="text" placeholder="可留空" /></div>
        </div>
        <div>
          <button id="zhba-add-npc" class="text-action-btn" type="button">加入名录</button>
        </div>
      </div>
    `;

    document.getElementById("zhba-save-basic").addEventListener("click", () => {
      u.silver = Number(document.getElementById("zhba-silver").value) || 0;
      u.rank = document.getElementById("zhba-rank").value.trim() || u.rank;
      s.time.weather = document.getElementById("zhba-weather").value;
      s.time.year = Math.max(1, Number(document.getElementById("zhba-year").value) || 1);
      body.querySelectorAll(".zhba-attr-input").forEach(inp => {
        u.attrs[inp.dataset.zhbaAttr] = Math.max(1, Math.min(1000, Number(inp.value) || 1));
      });
      window.UI.showToast("制霸已生效");
    });

    document.getElementById("zhba-max-all").addEventListener("click", () => {
      window.GAME_CONFIG.displayAttrs.forEach(k => { u.attrs[k] = 1000; });
      window.GAME_CONFIG.talents.forEach(k => { u.talents[k] = 1000; });
      window.UI.showToast("已全部升至顶档");
      this.renderZhba();
    });

    document.getElementById("zhba-hide-panel").addEventListener("click", () => {
      s.zhbaUnlocked = false;
      window.UI.showScreen("game");
    });

    document.getElementById("zhba-add-npc").addEventListener("click", () => {
      const name = document.getElementById("zhba-new-name").value.trim();
      if (!name) return;
      const category = document.getElementById("zhba-new-cat").value;
      const rank = document.getElementById("zhba-new-rank").value.trim() || "新客";
      const sprite = document.getElementById("zhba-new-sprite").value.trim() || "https://i.postimg.cc/Wp77hBFp/1.png";
      const attrs = {};
      window.GAME_CONFIG.displayAttrs.forEach(k => { attrs[k] = 500; });
      const talents = {};
      window.GAME_CONFIG.talents.forEach(k => { talents[k] = 400; });

      s.characters.push({
        id: "custom_" + Date.now(),
        name,
        gender: "女",
        age: 20,
        category,
        rank,
        title: "",
        spriteLib: "other",
        sprite,
        personality: "自定义人物",
        specialty: "暂无",
        hobby: "暂无",
        mood: "从容",
        traits: ["淡泊宁静"],
        impression: "",
        favor: 500,
        attrs,
        talents,
        lines: ["“久仰大名，今日终得相见。”"]
      });
      window.UI.showToast(`已新增 ${name}`);
      document.getElementById("zhba-new-name").value = "";
    });
  },

  /* ========== 地图弹窗 ========== */
  openMap() {
    if (!window.GAME_STATE) return;
    const loc = window.getLocationById(window.GAME_STATE.locationId);
    this.mapArea = loc ? loc.area : "后宫";
    this.renderMap();
    document.getElementById("sprite-layer").classList.add("hidden");
    document.getElementById("modal-map").classList.remove("hidden");
  },

  closeMap() {
    document.getElementById("modal-map").classList.add("hidden");
    if (window.UI.currentScreen === "game") {
      document.getElementById("sprite-layer").classList.remove("hidden");
    }
  },

  renderMap() {
    const tabsEl = document.getElementById("map-area-tabs");
    const bgEl = document.getElementById("map-bg-img");
    const pinsEl = document.getElementById("map-pins");
    if (!tabsEl || !bgEl || !pinsEl) return;

    const areas = ["皇宫", "后宫", "宫外", "郊外"];
    tabsEl.innerHTML = areas.map(a => `
      <button class="map-area-tab ${this.mapArea === a ? "active" : ""}" data-map-area="${a}" type="button">${a}</button>
    `).join("");

    bgEl.src = window.GAME_ASSETS.maps[this.mapArea] || window.GAME_ASSETS.coverBg;

    const locs = window.GAME_LOCATIONS.filter(l => l.area === this.mapArea);
    pinsEl.innerHTML = locs.map(l => `
      <button class="map-pin-btn" data-go-loc="${l.id}" style="left:${l.x}%;top:${l.y}%;" type="button">${l.name}</button>
    `).join("");

    tabsEl.querySelectorAll("[data-map-area]").forEach(btn => {
      btn.addEventListener("click", () => {
        window.AudioManager.playSfx("click");
        this.mapArea = btn.dataset.mapArea;
        this.renderMap();
      });
    });

    pinsEl.querySelectorAll("[data-go-loc]").forEach(btn => {
      btn.addEventListener("click", () => {
        window.AudioManager.playSfx("page");
        window.MainApp.travelTo(btn.dataset.goLoc);
        this.closeMap();
      });
    });
  }
};
