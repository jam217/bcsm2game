window.GameApp = {
  stageEl: null,
  sceneBgEl: null,
  portraitImgEl: null,
  timeWidgetEl: null,

  init: function () {
    this.stageEl = document.getElementById("game-stage");
    this.sceneBgEl = document.getElementById("scene-bg");
    this.portraitImgEl = document.getElementById("portrait-img");
    this.timeWidgetEl = document.getElementById("time-widget");

    document.title = window.GameConfig.gameTitle;
    var coverTitle = document.getElementById("cover-title");
    if (coverTitle) coverTitle.textContent = window.GameConfig.gameTitle;
    var coverVersion = document.getElementById("cover-version");
    if (coverVersion) coverVersion.textContent = window.GameConfig.version;

    var coverBg = document.querySelector(".cover-bg");
    if (coverBg) {
      coverBg.style.backgroundImage = 'url("' + window.GameAssets.getBackground("cover") + '")';
    }

    window.GameSave.requestPersistence();
    window.GameSave.loadSettings();
    window.GameAudio.init();
    window.GameDialogue.init();
    window.GameUI.init();
    window.GameAssets.preload();

    this.bindEvents();
    this.resizeStage();
    this.refreshContinueButton();
    this.syncFromState();
    this.showView("cover");
  },

  resizeStage: function () {
    if (!this.stageEl) return;
    var w = window.innerWidth;
    var h = window.innerHeight;
    var scale = Math.min(w / window.GameConfig.stageWidth, h / window.GameConfig.stageHeight);
    this.stageEl.style.transform = "translate(-50%, -50%) scale(" + scale + ")";
  },

  bindEvents: function () {
    var self = this;

    window.addEventListener("resize", function () {
      self.resizeStage();
    });
    window.addEventListener("orientationchange", function () {
      setTimeout(function () {
        self.resizeStage();
      }, 80);
    });

    // 封面按钮
    document.querySelectorAll("[data-action]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var action = btn.getAttribute("data-action");
        window.GameAudio.playSfx("click");
        if (action === "start") {
          window.StateStore.reset(true);
          window.GameSave.saveAuto();
          self.refreshContinueButton();
          self.syncFromState();
          self.showView("main");
        } else if (action === "continue") {
          if (window.GameSave.loadSlot(window.GameSave.AUTO_KEY)) {
            self.syncFromState();
            self.showView("main");
          } else {
            window.GameUI.showToast("暂无本地进度");
          }
        } else if (action === "multiplayer") {
          window.GameUI.showToast("暂未开放");
        } else if (action === "settings") {
          window.GameUI.openPanel("settings");
        } else if (action === "updates") {
          window.GameUI.openPanel("updates");
        }
      });
    });

    // 右下菱形按钮
    document.querySelectorAll("[data-panel]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        window.GameAudio.playSfx("click");
        var panel = btn.getAttribute("data-panel");
        window.GameUI.openPanel(panel);
      });
    });

    // 左上朝代时间收起/展开
    if (this.timeWidgetEl) {
      this.timeWidgetEl.addEventListener("click", function () {
        window.GameState.timeExpanded = !window.GameState.timeExpanded;
        self.applyTimeWidget();
      });
    }

    // 对话框点击
    var dialogueBox = document.getElementById("dialogue-box");
    if (dialogueBox) {
      dialogueBox.addEventListener("click", function () {
        window.GameDialogue.handleClick();
      });
      dialogueBox.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          window.GameDialogue.handleClick();
        }
      });
    }

    // 导入存档文件
    var importInput = document.getElementById("save-import-input");
    if (importInput) {
      importInput.addEventListener("change", function () {
        var file = importInput.files && importInput.files[0];
        if (!file) return;
        window.GameSave.importFromFile(file, function (ok) {
          if (ok) {
            self.refreshContinueButton();
            self.syncFromState();
            if (window.GameUI.currentPanel === "save" || window.GameUI.currentPanel === "load") {
              window.GameUI.openPanel(window.GameUI.currentPanel);
            } else {
              window.GameUI.closePanel();
              self.showView("main");
            }
          }
        });
      });
    }
  },

  refreshContinueButton: function () {
    var btn = document.getElementById("btn-continue");
    if (!btn) return;
    if (window.GameSave.hasAuto()) {
      btn.classList.remove("is-disabled");
    } else {
      btn.classList.add("is-disabled");
    }
  },

  showView: function (viewName) {
    window.GameState.view = viewName;
    document.querySelectorAll(".view").forEach(function (v) {
      v.classList.remove("active");
    });
    var target = document.getElementById("view-" + viewName);
    if (target) target.classList.add("active");

    if (viewName === "cover") {
      window.GameAudio.playBgm("cover");
      this.portraitImgEl.classList.remove("visible");
    } else {
      window.GameAudio.playBgm("main");
      this.switchScene(window.GameState.scene.currentId, window.GameState.dialogue.index);
    }
  },

  switchScene: function (sceneId, dialogueIndex) {
    var scene = window.StateStore.getSceneConfig(sceneId);
    window.GameState.scene.currentId = scene.id;

    var bgUrl = window.GameAssets.getBackground(scene.bgKey);
    if (this.sceneBgEl && bgUrl) {
      this.sceneBgEl.style.backgroundImage = 'url("' + bgUrl + '")';
    }

    var portraitUrl = window.GameAssets.getPortrait(scene.portraitKey);
    if (this.portraitImgEl) {
      if (portraitUrl) {
        this.portraitImgEl.src = portraitUrl;
        this.portraitImgEl.classList.add("visible");
      } else {
        this.portraitImgEl.classList.remove("visible");
      }
    }

    this.applyTimeWidget();
    var lineIndex = typeof dialogueIndex === "number" ? dialogueIndex : 0;
    window.GameDialogue.showSceneLine(scene.id, lineIndex);
    window.GameSave.saveAuto();
    this.refreshContinueButton();
  },

  applyTimeWidget: function () {
    var t = window.GameState.time;
    var scene = window.StateStore.getSceneConfig();
    var dynastyEl = document.getElementById("time-dynasty");
    var reignEl = document.getElementById("time-reign");
    var dateEl = document.getElementById("time-date");
    var periodEl = document.getElementById("time-period");
    var sceneTagEl = document.getElementById("scene-name-tag");

    if (dynastyEl) dynastyEl.textContent = t.dynasty;
    if (reignEl) reignEl.textContent = t.reign;
    if (dateEl) dateEl.textContent = t.date;
    if (periodEl) periodEl.textContent = t.period;
    if (sceneTagEl) sceneTagEl.textContent = scene.name;

    if (this.timeWidgetEl) {
      var expanded = window.GameState.timeExpanded !== false;
      this.timeWidgetEl.classList.toggle("is-collapsed", !expanded);
      this.timeWidgetEl.setAttribute("aria-expanded", expanded ? "true" : "false");
    }
  },

  syncFromState: function () {
    this.applyTimeWidget();
    window.GameAudio.applyVolume();
  }
};

document.addEventListener("DOMContentLoaded", function () {
  window.GameApp.init();
});
