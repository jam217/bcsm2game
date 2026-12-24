(function () {
  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function createInitialState() {
    var cfg = window.GameConfig;
    var stats = {};
    cfg.initialStats.forEach(function (item) {
      stats[item.key] = item.value;
    });

    var chars = {};
    cfg.characters.forEach(function (c) {
      chars[c.id] = {
        id: c.id,
        name: c.name,
        role: c.role,
        portraitKey: c.portraitKey,
        favor: c.favor
      };
    });

    return {
      meta: {
        schemaVersion: 1,
        gameVersion: cfg.version,
        updatedAt: Date.now()
      },
      view: "cover",
      time: clone(cfg.defaultTime),
      timeExpanded: true,
      scene: {
        currentId: cfg.scenes[0].id
      },
      dialogue: {
        sceneId: cfg.scenes[0].id,
        index: 0
      },
      player: {
        name: "你",
        stats: stats
      },
      characters: chars,
      inventory: clone(cfg.initialItems),
      flags: {},
      settings: {
        bgmVolume: 60,
        sfxVolume: 70,
        textSpeed: 55
      },
      multiplayer: {
        enabled: false,
        roomId: null,
        playerSlot: 1
      }
    };
  }

  function mergeState(target, incoming) {
    if (!incoming || typeof incoming !== "object") return target;
    var out = clone(target);

    if (incoming.time && typeof incoming.time === "object") {
      out.time = Object.assign({}, out.time, incoming.time);
    }
    if (typeof incoming.timeExpanded === "boolean") {
      out.timeExpanded = incoming.timeExpanded;
    }
    if (incoming.scene && typeof incoming.scene.currentId === "string") {
      var validScene = window.GameConfig.scenes.some(function (s) {
        return s.id === incoming.scene.currentId;
      });
      if (validScene) {
        out.scene.currentId = incoming.scene.currentId;
      }
    }
    if (incoming.dialogue && typeof incoming.dialogue === "object") {
      out.dialogue.sceneId = typeof incoming.dialogue.sceneId === "string"
        ? incoming.dialogue.sceneId
        : out.scene.currentId;
      out.dialogue.index = typeof incoming.dialogue.index === "number" && incoming.dialogue.index >= 0
        ? Math.floor(incoming.dialogue.index)
        : 0;
    }
    if (incoming.player && typeof incoming.player === "object") {
      if (typeof incoming.player.name === "string") {
        out.player.name = incoming.player.name;
      }
      if (incoming.player.stats && typeof incoming.player.stats === "object") {
        out.player.stats = Object.assign({}, out.player.stats, incoming.player.stats);
      }
    }
    if (incoming.characters && typeof incoming.characters === "object") {
      Object.keys(incoming.characters).forEach(function (id) {
        if (out.characters[id]) {
          out.characters[id] = Object.assign({}, out.characters[id], incoming.characters[id]);
        }
      });
    }
    if (Array.isArray(incoming.inventory)) {
      out.inventory = clone(incoming.inventory);
    }
    if (incoming.flags && typeof incoming.flags === "object") {
      out.flags = clone(incoming.flags);
    }
    if (incoming.settings && typeof incoming.settings === "object") {
      var s = incoming.settings;
      if (typeof s.bgmVolume === "number") out.settings.bgmVolume = clamp(s.bgmVolume, 0, 100);
      if (typeof s.sfxVolume === "number") out.settings.sfxVolume = clamp(s.sfxVolume, 0, 100);
      if (typeof s.textSpeed === "number") out.settings.textSpeed = clamp(s.textSpeed, 10, 100);
    }
    out.meta.updatedAt = Date.now();
    return out;
  }

  function clamp(num, min, max) {
    return Math.max(min, Math.min(max, num));
  }

  window.GameState = createInitialState();

  window.StateStore = {
    createInitialState: createInitialState,
    reset: function (keepSettings) {
      var prevSettings = keepSettings ? clone(window.GameState.settings) : null;
      window.GameState = createInitialState();
      if (prevSettings) {
        window.GameState.settings = prevSettings;
      }
      return window.GameState;
    },
    replace: function (data) {
      var base = createInitialState();
      window.GameState = mergeState(base, data);
      return window.GameState;
    },
    serialize: function () {
      window.GameState.meta.updatedAt = Date.now();
      return JSON.stringify(window.GameState, null, 2);
    },
    getSceneConfig: function (sceneId) {
      var targetId = sceneId || window.GameState.scene.currentId;
      return window.GameConfig.scenes.find(function (s) {
        return s.id === targetId;
      }) || window.GameConfig.scenes[0];
    }
  };
})();
