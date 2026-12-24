window.GameUI = {
  overlayEl: null,
  overlayBgEl: null,
  panelEl: null,
  titleEl: null,
  bodyEl: null,
  toastEl: null,
  toastTimer: null,
  currentPanel: "",

  init: function () {
    this.overlayEl = document.getElementById("overlay");
    this.overlayBgEl = document.getElementById("overlay-bg");
    this.panelEl = document.getElementById("overlay-panel");
    this.titleEl = document.getElementById("panel-title");
    this.bodyEl = document.getElementById("panel-body");
    this.toastEl = document.getElementById("toast");

    var closeBtn = document.getElementById("panel-close");
    if (closeBtn) {
      closeBtn.addEventListener("click", this.closePanel.bind(this));
    }

    if (this.overlayBgEl) {
      this.overlayBgEl.addEventListener("click", this.closePanel.bind(this));
    }
  },

  showToast: function (msg) {
    if (!this.toastEl) return;
    this.toastEl.textContent = msg;
    this.toastEl.classList.add("show");
    if (this.toastTimer) clearTimeout(this.toastTimer);
    var self = this;
    this.toastTimer = setTimeout(function () {
      self.toastEl.classList.remove("show");
    }, 1800);
  },

  openPanel: function (name) {
    this.currentPanel = name;
    this.panelEl.classList.remove("is-narrow");
    this.overlayBgEl.style.backgroundImage = "";
    this.bodyEl.innerHTML = "";

    if (name === "map") {
      this.renderMap();
    } else if (name === "characters") {
      this.renderCharacters();
    } else if (name === "bag") {
      this.renderBag();
    } else if (name === "stats") {
      this.renderStats();
    } else if (name === "menu") {
      this.renderMenu();
    } else if (name === "save") {
      this.renderSaveLoad("save");
    } else if (name === "load") {
      this.renderSaveLoad("load");
    } else if (name === "settings") {
      this.renderSettings();
    } else if (name === "updates") {
      this.renderUpdates();
    } else {
      return;
    }

    this.overlayEl.classList.add("open");
    this.overlayEl.setAttribute("aria-hidden", "false");
  },

  closePanel: function () {
    if (!this.overlayEl) return;
    this.overlayEl.classList.remove("open");
    this.overlayEl.setAttribute("aria-hidden", "true");
    this.currentPanel = "";
  },

  renderMap: function () {
    var self = this;
    this.titleEl.textContent = "地图";
    var grid = document.createElement("div");
    grid.className = "map-grid";

    window.GameConfig.scenes.forEach(function (scene) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "map-node" + (scene.id === window.GameState.scene.currentId ? " is-current" : "");

      var dot = document.createElement("span");
      dot.className = "map-node-diamond";
      var label = document.createElement("span");
      label.className = "map-node-name";
      label.textContent = scene.name;

      btn.appendChild(dot);
      btn.appendChild(label);
      btn.addEventListener("click", function () {
        window.GameAudio.playSfx("switchScene");
        window.GameApp.switchScene(scene.id, 0);
        self.closePanel();
      });
      grid.appendChild(btn);
    });

    this.bodyEl.appendChild(grid);
  },

  renderCharacters: function () {
    this.titleEl.textContent = "人物";
    var list = document.createElement("div");
    list.className = "character-list";

    Object.keys(window.GameState.characters).forEach(function (id) {
      var c = window.GameState.characters[id];
      var card = document.createElement("div");
      card.className = "character-entry";

      var portraitWrap = document.createElement("div");
      portraitWrap.className = "character-portrait";
      var img = document.createElement("img");
      img.src = window.GameAssets.getPortrait(c.portraitKey);
      img.alt = c.name;
      portraitWrap.appendChild(img);

      var name = document.createElement("div");
      name.className = "character-name";
      name.textContent = c.name;

      var role = document.createElement("div");
      role.className = "character-role";
      role.textContent = c.role + " · 好感 " + c.favor;

      card.appendChild(portraitWrap);
      card.appendChild(name);
      card.appendChild(role);
      list.appendChild(card);
    });

    this.bodyEl.appendChild(list);
  },

  renderBag: function () {
    this.titleEl.textContent = "背包";
    this.panelEl.classList.add("is-narrow");
    var items = window.GameState.inventory || [];
    if (!items.length) {
      var empty = document.createElement("div");
      empty.className = "hairline-row";
      empty.textContent = "行囊为空";
      this.bodyEl.appendChild(empty);
      return;
    }

    items.forEach(function (item) {
      var row = document.createElement("div");
      row.className = "hairline-row";

      var label = document.createElement("span");
      label.className = "row-label";
      label.textContent = item.name;

      var count = document.createElement("span");
      count.className = "row-value";
      count.textContent = "× " + item.count;

      row.appendChild(label);
      row.appendChild(count);
      this.bodyEl.appendChild(row);
    }, this);
  },

  renderStats: function () {
    this.titleEl.textContent = "属性";
    this.panelEl.classList.add("is-narrow");
    var stats = window.GameState.player.stats || {};

    window.GameConfig.initialStats.forEach(function (def) {
      var row = document.createElement("div");
      row.className = "hairline-row";

      var label = document.createElement("span");
      label.className = "row-label";
      label.textContent = def.label;

      var val = document.createElement("span");
      val.className = "row-value";
      val.textContent = String(typeof stats[def.key] === "number" ? stats[def.key] : def.value);

      row.appendChild(label);
      row.appendChild(val);
      this.bodyEl.appendChild(row);
    }, this);
  },

  renderMenu: function () {
    var self = this;
    this.titleEl.textContent = "菜单";
    this.panelEl.classList.add("is-narrow");

    var list = document.createElement("div");
    list.className = "menu-list";

    var entries = [
      { label: "存档", action: function () { self.openPanel("save"); } },
      { label: "读档", action: function () { self.openPanel("load"); } },
      { label: "设置", action: function () { self.openPanel("settings"); } },
      { label: "更新", action: function () { self.openPanel("updates"); } },
      { label: "返回封面", action: function () { self.closePanel(); window.GameApp.showView("cover"); } }
    ];

    entries.forEach(function (item) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "menu-item";

      var text = document.createElement("span");
      text.textContent = item.label;

      var mark = document.createElement("span");
      mark.className = "menu-item-mark";

      btn.appendChild(text);
      btn.appendChild(mark);
      btn.addEventListener("click", function () {
        window.GameAudio.playSfx("click");
        item.action();
      });
      list.appendChild(btn);
    });

    this.bodyEl.appendChild(list);
  },

  renderSaveLoad: function (mode) {
    var self = this;
    this.titleEl.textContent = mode === "save" ? "存档" : "读档";

    var bar = document.createElement("div");
    bar.className = "save-actions-bar";

    var exportBtn = document.createElement("button");
    exportBtn.type = "button";
    exportBtn.className = "text-action";
    exportBtn.textContent = "导出存档文件";
    exportBtn.addEventListener("click", function () {
      window.GameSave.exportToFile();
    });

    var importBtn = document.createElement("button");
    importBtn.type = "button";
    importBtn.className = "text-action";
    importBtn.textContent = "导入存档文件";
    importBtn.addEventListener("click", function () {
      var input = document.getElementById("save-import-input");
      if (input) {
        input.value = "";
        input.click();
      }
    });

    bar.appendChild(exportBtn);
    bar.appendChild(importBtn);
    this.bodyEl.appendChild(bar);

    for (var i = 1; i <= window.GameConfig.saveSlotCount; i += 1) {
      (function (slotIndex) {
        var record = window.GameSave.readSlot(slotIndex);
        var row = document.createElement("div");
        row.className = "slot-row";

        var info = document.createElement("div");
        info.className = "slot-info";

        var title = document.createElement("div");
        title.className = "slot-title";
        title.textContent = "存档位 " + slotIndex;

        var meta = document.createElement("div");
        meta.className = "slot-meta";
        if (record) {
          var t = record.time || {};
          meta.textContent = (t.dynasty || "") + (t.reign || "") + " · " + (record.sceneName || "") + " · " + window.GameSave.formatTime(record.savedAt);
        } else {
          meta.textContent = "空位";
        }

        info.appendChild(title);
        info.appendChild(meta);

        var ops = document.createElement("div");
        ops.className = "slot-ops";

        if (mode === "save") {
          var saveBtn = document.createElement("button");
          saveBtn.type = "button";
          saveBtn.className = "text-action";
          saveBtn.textContent = record ? "覆盖" : "保存";
          saveBtn.addEventListener("click", function () {
            window.GameAudio.playSfx("save");
            window.GameSave.saveSlot(slotIndex);
            window.GameSave.saveAuto();
            window.GameApp.refreshContinueButton();
            self.openPanel("save");
          });
          ops.appendChild(saveBtn);
        } else if (record) {
          var loadBtn = document.createElement("button");
          loadBtn.type = "button";
          loadBtn.className = "text-action";
          loadBtn.textContent = "读取";
          loadBtn.addEventListener("click", function () {
            window.GameAudio.playSfx("click");
            if (window.GameSave.loadSlot(slotIndex)) {
              self.closePanel();
              window.GameApp.syncFromState();
              window.GameApp.showView("main");
              self.showToast("已读取存档");
            }
          });
          ops.appendChild(loadBtn);
        }

        if (record) {
          var delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "text-action";
          delBtn.textContent = "删除";
          delBtn.addEventListener("click", function () {
            window.GameSave.deleteSlot(slotIndex);
            self.openPanel(mode);
          });
          ops.appendChild(delBtn);
        }

        row.appendChild(info);
        row.appendChild(ops);
        self.bodyEl.appendChild(row);
      })(i);
    }
  },

  renderSettings: function () {
    this.titleEl.textContent = "设置";
    this.panelEl.classList.add("is-narrow");
    var bgUrl = window.GameAssets.getBackground("settings");
    if (bgUrl) {
      this.overlayBgEl.style.backgroundImage = 'url("' + bgUrl + '")';
    }

    var configs = [
      { key: "bgmVolume", label: "BGM音量", min: 0, max: 100 },
      { key: "sfxVolume", label: "音效音量", min: 0, max: 100 },
      { key: "textSpeed", label: "文字速度", min: 10, max: 100 }
    ];

    configs.forEach(function (cfg) {
      var row = document.createElement("div");
      row.className = "hairline-row";

      var label = document.createElement("span");
      label.className = "row-label";
      label.textContent = cfg.label;

      var group = document.createElement("div");
      group.className = "slider-group";

      var slider = document.createElement("input");
      slider.type = "range";
      slider.className = "thin-slider";
      slider.min = String(cfg.min);
      slider.max = String(cfg.max);
      slider.value = String(window.GameState.settings[cfg.key]);

      var val = document.createElement("span");
      val.className = "row-value";
      val.textContent = slider.value;

      slider.addEventListener("input", function () {
        var num = Number(slider.value);
        window.GameState.settings[cfg.key] = num;
        val.textContent = String(num);
        if (cfg.key === "bgmVolume") {
          window.GameAudio.applyVolume();
        } else if (cfg.key === "textSpeed") {
          window.GameDialogue.updateSpeedLive();
        }
        window.GameSave.saveSettings();
      });

      group.appendChild(slider);
      group.appendChild(val);
      row.appendChild(label);
      row.appendChild(group);
      this.bodyEl.appendChild(row);
    }, this);
  },

  renderUpdates: function () {
    this.titleEl.textContent = "更新";
    var cols = document.createElement("div");
    cols.className = "updates-columns";

    cols.appendChild(this.buildAccordionColumn("更新记录", window.GameConfig.changelog));
    cols.appendChild(this.buildAccordionColumn("教程", window.GameConfig.tutorials));

    this.bodyEl.appendChild(cols);
  },

  buildAccordionColumn: function (heading, items) {
    var col = document.createElement("div");
    var title = document.createElement("h3");
    title.className = "updates-col-title";
    title.textContent = heading;
    col.appendChild(title);

    (items || []).forEach(function (entry, idx) {
      var item = document.createElement("div");
      item.className = "accordion-item" + (idx === 0 ? " is-open" : "");

      var trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "accordion-title";
      trigger.textContent = entry.title;

      var content = document.createElement("div");
      content.className = "accordion-content";
      (entry.lines || []).forEach(function (line) {
        var p = document.createElement("p");
        p.textContent = line;
        content.appendChild(p);
      });

      trigger.addEventListener("click", function () {
        item.classList.toggle("is-open");
      });

      item.appendChild(trigger);
      item.appendChild(content);
      col.appendChild(item);
    });

    return col;
  }
};
