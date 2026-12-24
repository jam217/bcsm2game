/* 安全音频管理器（没有音频文件或自动播放受限时绝不报错） */
window.AudioManager = {
  bgmEl: null,
  currentBgmKey: "",

  init() {
    this.bgmEl = new Audio();
    this.bgmEl.loop = true;
    this.applyVolume();
  },

  applyVolume() {
    if (this.bgmEl && window.GAME_SETTINGS) {
      this.bgmEl.volume = Math.max(0, Math.min(1, (window.GAME_SETTINGS.bgmVolume || 0) / 100));
    }
  },

  playBgm(key) {
    try {
      const url = window.GAME_ASSETS && window.GAME_ASSETS.audio && window.GAME_ASSETS.audio.bgm[key];
      if (!url) {
        if (this.bgmEl) this.bgmEl.pause();
        this.currentBgmKey = "";
        return;
      }
      if (this.currentBgmKey === key && !this.bgmEl.paused) return;
      this.bgmEl.src = url;
      this.currentBgmKey = key;
      this.applyVolume();
      const p = this.bgmEl.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch (e) {}
  },

  playSfx(key) {
    try {
      const vol = window.GAME_SETTINGS ? (window.GAME_SETTINGS.sfxVolume || 0) / 100 : 0.7;
      if (vol <= 0) return;
      const url = window.GAME_ASSETS && window.GAME_ASSETS.audio && window.GAME_ASSETS.audio.sfx[key];
      if (!url) return;
      const sfx = new Audio(url);
      sfx.volume = Math.max(0, Math.min(1, vol));
      const p = sfx.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch (e) {}
  }
};
