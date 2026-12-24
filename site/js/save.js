window.GameSave = {
  AUTO_KEY: "auto",
  SETTINGS_KEY: "settings",

  getKey: function (suffix) {
    return window.GameConfig.storagePrefix + suffix;
  },

  requestPersistence: function () {
    if (navigator.storage && typeof navigator.storage.persist === "function") {
      navigator.storage.persist().catch(function () {});
    }
  },

  saveSettings: function () {
    try {
      localStorage.setItem(
        this.getKey(this.SETTINGS_KEY),
        JSON.stringify(window.GameState.settings)
      );
    } catch (e) {
      // 存储受限时忽略
    }
  },

  loadSettings: function () {
    try {
      var raw = localStorage.getItem(this.getKey(this.SETTINGS_KEY));
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        window.GameState.settings = Object.assign({}, window.GameState.settings, parsed);
      }
    } catch (e) {
      // 解析失败时使用默认设置
    }
  },

  saveAuto: function () {
    return this.saveSlot(this.AUTO_KEY, true);
  },

  hasAuto: function () {
    return this.readSlot(this.AUTO_KEY) !== null;
  },

  saveSlot: function (slotId, silent) {
    try {
      var payload = {
        savedAt: Date.now(),
        sceneName: window.StateStore.getSceneConfig().name,
        time: Object.assign({}, window.GameState.time),
        state: JSON.parse(window.StateStore.serialize())
      };
      localStorage.setItem(this.getKey("slot_" + slotId), JSON.stringify(payload));
      if (!silent && window.GameUI) {
        window.GameUI.showToast("已保存存档");
      }
      return true;
    } catch (e) {
      if (!silent && window.GameUI) {
        window.GameUI.showToast("保存失败");
      }
      return false;
    }
  },

  readSlot: function (slotId) {
    try {
      var raw = localStorage.getItem(this.getKey("slot_" + slotId));
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.state) return null;
      return parsed;
    } catch (e) {
      return null;
    }
  },

  loadSlot: function (slotId) {
    var record = this.readSlot(slotId);
    if (!record) return false;
    window.StateStore.replace(record.state);
    this.saveSettings();
    return true;
  },

  deleteSlot: function (slotId) {
    try {
      localStorage.removeItem(this.getKey("slot_" + slotId));
      return true;
    } catch (e) {
      return false;
    }
  },

  exportToFile: function () {
    var payload = {
      format: "palace_avg_save",
      version: 1,
      exportedAt: new Date().toISOString(),
      state: JSON.parse(window.StateStore.serialize())
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    var stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = window.GameConfig.gameTitle + "-存档-" + stamp + ".json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
    if (window.GameUI) {
      window.GameUI.showToast("已导出存档文件");
    }
  },

  importFromFile: function (file, onDone) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result || ""));
        var incomingState = parsed && parsed.state ? parsed.state : parsed;
        if (!incomingState || typeof incomingState !== "object" || !incomingState.scene) {
          if (window.GameUI) window.GameUI.showToast("存档格式无效");
          if (onDone) onDone(false);
          return;
        }
        window.StateStore.replace(incomingState);
        window.GameSave.saveAuto();
        window.GameSave.saveSettings();
        if (window.GameUI) window.GameUI.showToast("已导入存档");
        if (onDone) onDone(true);
      } catch (e) {
        if (window.GameUI) window.GameUI.showToast("存档读取失败");
        if (onDone) onDone(false);
      }
    };
    reader.onerror = function () {
      if (window.GameUI) window.GameUI.showToast("存档读取失败");
      if (onDone) onDone(false);
    };
    reader.readAsText(file, "utf-8");
  },

  formatTime: function (timestamp) {
    if (!timestamp) return "";
    var d = new Date(timestamp);
    var pad = function (n) { return n < 10 ? "0" + n : String(n); };
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }
};
