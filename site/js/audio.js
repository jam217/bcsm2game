window.GameAudio = {
  bgmEl: null,
  currentBgmKey: "",

  init: function () {
    try {
      this.bgmEl = new Audio();
      this.bgmEl.loop = true;
      this.applyVolume();
    } catch (e) {
      this.bgmEl = null;
    }
  },

  applyVolume: function () {
    if (!this.bgmEl) return;
    var vol = window.GameState ? window.GameState.settings.bgmVolume : 60;
    this.bgmEl.volume = Math.max(0, Math.min(1, vol / 100));
  },

  playBgm: function (key) {
    if (!this.bgmEl) return;
    var src = window.GameAssets && window.GameAssets.audio && window.GameAssets.audio.bgm
      ? window.GameAssets.audio.bgm[key]
      : "";
    if (!src) return;
    if (this.currentBgmKey === key && !this.bgmEl.paused) return;

    try {
      this.currentBgmKey = key;
      this.bgmEl.src = src;
      this.applyVolume();
      var promise = this.bgmEl.play();
      if (promise && typeof promise.catch === "function") {
        promise.catch(function () {});
      }
    } catch (e) {
      // 无音频或自动播放受限时静默忽略
    }
  },

  stopBgm: function () {
    if (!this.bgmEl) return;
    try {
      this.bgmEl.pause();
      this.bgmEl.currentTime = 0;
      this.currentBgmKey = "";
    } catch (e) {
      // 忽略异常
    }
  },

  playSfx: function (key) {
    var src = window.GameAssets && window.GameAssets.audio && window.GameAssets.audio.sfx
      ? window.GameAssets.audio.sfx[key]
      : "";
    if (!src) return;
    try {
      var vol = window.GameState ? window.GameState.settings.sfxVolume : 70;
      var audio = new Audio(src);
      audio.volume = Math.max(0, Math.min(1, vol / 100));
      var promise = audio.play();
      if (promise && typeof promise.catch === "function") {
        promise.catch(function () {});
      }
    } catch (e) {
      // 无音频时静默忽略
    }
  }
};
