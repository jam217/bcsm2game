/* 舞台缩放、页面严格切换、对话框逐字引擎与全屏控制 */
window.UI = {
  currentScreen: "cover",
  previousScreen: "cover",
  revealTimer: null,
  toastTimer: null,

  // 对话队列状态
  dialogueQueue: [],
  dialogueIndex: 0,
  dialogueActiveNpc: null,
  dialogueOnComplete: null,
  typingTimer: null,
  autoTimer: null,
  isTyping: false,
  autoPlay: false,
  currentFullText: "",
  currentShownLen: 0,

  init() {
    this.scaleStage();
    window.addEventListener("resize", () => this.scaleStage());
    window.addEventListener("orientationchange", () => setTimeout(() => this.scaleStage(), 120));

    // 对话框顶部暗金SVG纹饰，加载失败自动隐藏不破图
    const orn = document.getElementById("dialogue-ornament");
    if (orn) {
      orn.src = window.GAME_ASSETS.ornaments.dialogueTop;
      orn.onerror = () => {
        orn.style.display = "none";
      };
    }

    // 封面标题读取配置
    const titleEl = document.getElementById("cover-title");
    if (titleEl) titleEl.textContent = window.GAME_CONFIG.title;
    document.title = window.GAME_CONFIG.title;

    // 绑定全屏按钮与轻触空白处显亮
    const fsBtn = document.getElementById("btn-fullscreen");
    if (fsBtn) {
      fsBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.toggleFullscreen();
      });
    }

    const stage = document.getElementById("stage");
    if (stage) {
      stage.addEventListener("click", () => {
        if (!fsBtn) return;
        fsBtn.classList.add("revealed");
        clearTimeout(this.revealTimer);
        this.revealTimer = setTimeout(() => fsBtn.classList.remove("revealed"), 5000);
      });
    }
  },

  scaleStage() {
    const stage = document.getElementById("stage");
    if (!stage) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const scale = Math.min(vw / 1920, vh / 1080);
    stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  },

  async toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
        if (screen.orientation && screen.orientation.lock) {
          try {
            await screen.orientation.lock("landscape");
          } catch (e) {}
        }
      } else {
        if (document.exitFullscreen) await document.exitFullscreen();
      }
    } catch (e) {}
  },

  showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.add("hidden"), 2200);
  },

  setBackground(url) {
    const bg = document.getElementById("stage-bg");
    if (!bg) return;
    if (url) {
      bg.style.backgroundImage = `url("${url}")`;
    } else {
      bg.style.backgroundImage = "none";
    }
  },

  // 切换主屏：严格互斥，绝不叠层
  showScreen(name, options = {}) {
    if (!options.skipHistory && this.currentScreen !== name) {
      this.previousScreen = this.currentScreen;
    }
    this.currentScreen = name;

    document.querySelectorAll(".screen").forEach(el => el.classList.remove("active"));
    const target = document.getElementById("screen-" + name);
    if (target) target.classList.add("active");

    const stage = document.getElementById("stage");
    const spriteLayer = document.getElementById("sprite-layer");
    const mapModal = document.getElementById("modal-map");
    if (mapModal) mapModal.classList.add("hidden");

    if (name === "cover") {
      stage.dataset.mode = "cover";
      this.setBackground(window.GAME_ASSETS.coverBg);
      spriteLayer.classList.add("hidden");
      this.stopAutoPlay();
      window.AudioManager.playBgm("cover");
    } else if (name === "game") {
      stage.dataset.mode = "game";
      this.refreshGameVisuals();
      spriteLayer.classList.remove("hidden");
      window.AudioManager.playBgm("daily");
    } else if (name === "settings") {
      stage.dataset.mode = "settings";
      this.setBackground(window.GAME_ASSETS.settingsBg);
      spriteLayer.classList.add("hidden");
      this.stopAutoPlay();
    } else {
      stage.dataset.mode = "page";
      const bg = window.GAME_STATE
        ? window.getLocationBg(
            window.getLocationById(window.GAME_STATE.locationId),
            window.StateStore.getCurrentLighting(window.GAME_STATE, window.GAME_SETTINGS),
            window.GAME_CUSTOM_ASSETS.scenes
          )
        : window.GAME_ASSETS.coverBg;
      this.setBackground(bg);
      spriteLayer.classList.add("hidden");
      this.stopAutoPlay();
    }
  },

  // 刷新主界面场景、时间条、银两、用户立绘与头像
  refreshGameVisuals() {
    const s = window.GAME_STATE;
    if (!s) return;
    const loc = window.getLocationById(s.locationId);
    const lighting = window.StateStore.getCurrentLighting(s, window.GAME_SETTINGS);
    this.setBackground(window.getLocationBg(loc, lighting, window.GAME_CUSTOM_ASSETS.scenes));

    const eraEl = document.getElementById("hud-era-line");
    const dateEl = document.getElementById("hud-date-line");
    const silverEl = document.getElementById("hud-silver-value");
    const locEl = document.getElementById("hud-location-text");
    const avatarEl = document.getElementById("hud-avatar-img");
    const userSpriteEl = document.getElementById("user-sprite");

    if (eraEl) eraEl.textContent = window.StateStore.formatEraLine(s.time);
    if (dateEl) dateEl.textContent = window.StateStore.formatDateLine(s.time);
    if (silverEl) silverEl.textContent = String(s.user.silver);
    if (locEl) locEl.textContent = `${loc.area} · ${loc.name}`;
    if (avatarEl) avatarEl.src = s.user.sprite;
    if (userSpriteEl) {
      userSpriteEl.src = s.user.sprite;
      userSpriteEl.classList.remove("hidden");
    }

    // 根据光影给场景加轻微色调（夜/暮）
    const bg = document.getElementById("stage-bg");
    if (bg) {
      if (lighting === "night") {
        bg.style.filter = "brightness(0.76) saturate(0.9)";
      } else if (lighting === "dusk") {
        bg.style.filter = "brightness(0.92) sepia(0.12)";
      } else {
        bg.style.filter = "none";
      }
    }
  },

  setNpcSprite(url) {
    const el = document.getElementById("npc-sprite");
    if (!el) return;
    if (url) {
      el.src = url;
      el.classList.remove("hidden");
    } else {
      el.classList.add("hidden");
      el.removeAttribute("src");
    }
  },

  // 启动一段对话序列
  startDialogue(lines, options = {}) {
    this.stopTyping();
    this.dialogueQueue = Array.isArray(lines) ? lines : [];
    this.dialogueIndex = 0;
    this.dialogueActiveNpc = options.npc || null;
    this.dialogueOnComplete = typeof options.onComplete === "function" ? options.onComplete : null;

    if (this.dialogueActiveNpc && this.dialogueActiveNpc.sprite) {
      this.setNpcSprite(this.dialogueActiveNpc.sprite);
    } else {
      this.setNpcSprite("");
    }

    this.renderCurrentDialogueLine();
  },

  renderCurrentDialogueLine() {
    const speakerEl = document.getElementById("dialogue-speaker");
    const textEl = document.getElementById("dialogue-text");
    const choicesEl = document.getElementById("dialogue-choices");
    if (!textEl || !speakerEl || !choicesEl) return;

    choicesEl.innerHTML = "";
    choicesEl.classList.add("hidden");

    const entry = this.dialogueQueue[this.dialogueIndex];
    if (!entry) {
      if (this.dialogueOnComplete) {
        const cb = this.dialogueOnComplete;
        this.dialogueOnComplete = null;
        cb();
      }
      return;
    }

    // 只有角色说话时显示名字，旁白不显示名字也不显示"旁白"
    if (entry.speaker) {
      speakerEl.textContent = entry.speaker;
      speakerEl.classList.remove("hidden");
    } else {
      speakerEl.textContent = "";
      speakerEl.classList.add("hidden");
    }

    if (entry.npcSprite !== undefined) {
      this.setNpcSprite(entry.npcSprite);
    }

    this.currentFullText = entry.text || "";
    this.currentShownLen = 0;
    textEl.textContent = "";
    this.isTyping = true;

    const speed = window.GAME_SETTINGS ? Number(window.GAME_SETTINGS.textSpeed) || 65 : 65;
    const intervalMs = Math.max(12, Math.round(92 - speed * 0.78));

    this.typingTimer = setInterval(() => {
      this.currentShownLen += 1;
      textEl.textContent = this.currentFullText.slice(0, this.currentShownLen);
      if (this.currentShownLen >= this.currentFullText.length) {
        this.finishCurrentLine();
      }
    }, intervalMs);
  },

  finishCurrentLine() {
    this.stopTyping();
    const textEl = document.getElementById("dialogue-text");
    if (textEl) textEl.textContent = this.currentFullText;
    this.isTyping = false;

    const entry = this.dialogueQueue[this.dialogueIndex];
    if (entry && Array.isArray(entry.choices) && entry.choices.length > 0) {
      this.stopAutoPlay();
      const choicesEl = document.getElementById("dialogue-choices");
      choicesEl.innerHTML = "";
      entry.choices.forEach(choice => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dialogue-choice-btn";
        btn.textContent = choice.label;
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          window.AudioManager.playSfx("click");
          choicesEl.classList.add("hidden");
          if (typeof choice.onSelect === "function") choice.onSelect();
        });
        choicesEl.appendChild(btn);
      });
      choicesEl.classList.remove("hidden");
      return;
    }

    if (this.autoPlay && this.dialogueIndex < this.dialogueQueue.length - 1) {
      const autoSpeed = window.GAME_SETTINGS ? Number(window.GAME_SETTINGS.autoSpeed) || 55 : 55;
      const delay = Math.max(850, Math.round(3200 - autoSpeed * 22));
      this.autoTimer = setTimeout(() => this.advanceDialogue(), delay);
    }
  },

  advanceDialogue() {
    const choicesEl = document.getElementById("dialogue-choices");
    if (choicesEl && !choicesEl.classList.contains("hidden")) return;

    if (this.isTyping) {
      this.finishCurrentLine();
      return;
    }

    if (this.dialogueIndex < this.dialogueQueue.length - 1) {
      this.dialogueIndex += 1;
      this.renderCurrentDialogueLine();
    } else if (this.dialogueOnComplete) {
      const cb = this.dialogueOnComplete;
      this.dialogueOnComplete = null;
      cb();
    }
  },

  stopTyping() {
    if (this.typingTimer) {
      clearInterval(this.typingTimer);
      this.typingTimer = null;
    }
    if (this.autoTimer) {
      clearTimeout(this.autoTimer);
      this.autoTimer = null;
    }
  },

  toggleAutoPlay() {
    this.autoPlay = !this.autoPlay;
    const btn = document.getElementById("btn-auto-play");
    if (btn) btn.classList.toggle("active", this.autoPlay);
    if (this.autoPlay && !this.isTyping) {
      const autoSpeed = window.GAME_SETTINGS ? Number(window.GAME_SETTINGS.autoSpeed) || 55 : 55;
      const delay = Math.max(750, Math.round(2600 - autoSpeed * 18));
      this.autoTimer = setTimeout(() => this.advanceDialogue(), delay);
    } else if (!this.autoPlay && this.autoTimer) {
      clearTimeout(this.autoTimer);
      this.autoTimer = null;
    }
  },

  stopAutoPlay() {
    this.autoPlay = false;
    const btn = document.getElementById("btn-auto-play");
    if (btn) btn.classList.remove("active");
    if (this.autoTimer) {
      clearTimeout(this.autoTimer);
      this.autoTimer = null;
    }
  }
};
