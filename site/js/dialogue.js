window.GameDialogue = {
  timer: null,
  fullText: "",
  charIndex: 0,
  isTyping: false,
  speakerEl: null,
  textEl: null,
  nextEl: null,

  init: function () {
    this.speakerEl = document.getElementById("dialogue-speaker");
    this.textEl = document.getElementById("dialogue-text");
    this.nextEl = document.getElementById("dialogue-next");
  },

  getCharDelay: function () {
    var speed = window.GameState.settings.textSpeed || 55;
    // speed: 10 (慢) -> 95ms, 100 (快) -> 14ms
    return Math.round(104 - speed * 0.9);
  },

  stopTimer: function () {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  },

  showSceneLine: function (sceneId, index) {
    var scene = window.StateStore.getSceneConfig(sceneId);
    var lines = scene.dialogues || [];
    if (!lines.length) {
      this.showLine("旁白", "");
      return;
    }
    var safeIndex = index >= 0 && index < lines.length ? index : 0;
    window.GameState.dialogue.sceneId = scene.id;
    window.GameState.dialogue.index = safeIndex;
    var entry = lines[safeIndex];
    this.showLine(entry.speaker || "", entry.text || "");
  },

  showLine: function (speaker, text) {
    if (!this.speakerEl || !this.textEl) return;
    this.stopTimer();
    this.speakerEl.textContent = speaker;
    this.fullText = text;
    this.charIndex = 0;
    this.textEl.textContent = "";
    this.isTyping = true;
    if (this.nextEl) this.nextEl.classList.remove("visible");

    if (!this.fullText.length) {
      this.finishTyping();
      return;
    }
    this.tick();
  },

  tick: function () {
    var self = this;
    if (!this.isTyping) return;
    if (this.charIndex < this.fullText.length) {
      this.charIndex += 1;
      this.textEl.textContent = this.fullText.slice(0, this.charIndex);
      this.timer = setTimeout(function () {
        self.tick();
      }, this.getCharDelay());
    } else {
      this.finishTyping();
    }
  },

  finishTyping: function () {
    this.stopTimer();
    this.isTyping = false;
    this.charIndex = this.fullText.length;
    if (this.textEl) this.textEl.textContent = this.fullText;
    if (this.nextEl) this.nextEl.classList.add("visible");
  },

  handleClick: function () {
    if (this.isTyping) {
      this.finishTyping();
      return;
    }
    var scene = window.StateStore.getSceneConfig();
    var lines = scene.dialogues || [];
    if (!lines.length) return;
    var nextIndex = (window.GameState.dialogue.index + 1) % lines.length;
    this.showSceneLine(scene.id, nextIndex);
    window.GameSave.saveAuto();
  },

  updateSpeedLive: function () {
    if (this.isTyping) {
      this.stopTimer();
      this.tick();
    }
  }
};
