/* 素材统一管理（所有图床链接、装饰SVG、音频路径均在此集中管理） */
window.GAME_ASSETS = {
  // 封面与设置背景（原图方向正常，绝不翻转）
  coverBg: "https://i.postimg.cc/L4VVncYm/1.png",
  settingsBg: "https://i.postimg.cc/zBQHgkrv/1.jpg",

  // 装饰 SVG
  ornaments: {
    dialogueTop: "https://cool-king-51ee.jam34222220han.workers.dev/",
    accentA: "https://u-cdn.myrightone.com/app/puppy/feed/file/12413346/12413346-1798026676752.svg",
    accentB: "https://u-cdn.myrightone.com/app/puppy/feed/file/12413346/12413346-1798026902180.svg"
  },

  // 四大区域地图底图
  maps: {
    "皇宫": "https://i.postimg.cc/sggHjVw5/1.png",
    "后宫": "https://i.postimg.cc/sfJJvkBt/1.png",
    "宫外": "https://i.postimg.cc/PfMMPgpG/1.png",
    "郊外": "https://i.postimg.cc/Y2xxh5GK/1.png"
  },

  // 已绘制完成的独立场景底图（昼/暮/夜未补齐时自动回落到昼景或区域底图）
  scenes: {
    emperor_chamber: {
      day: "https://i.postimg.cc/NGxx53y3/1.png",
      dusk: "",
      night: ""
    },
    user_chamber: {
      day: "https://i.postimg.cc/sXLGhJr1/1.png",
      dusk: "",
      night: ""
    }
  },

  // 立绘库（后续跑图可按「名称:链接」在菜单→素材里批量追加，也可直接填入此处）
  sprites: {
    user_female: [
      { name: "女主宫装·素雅", url: "https://i.postimg.cc/Wp77hBFp/1.png" }
    ],
    user_female_emperor: [
      { name: "帝装·暂代", url: "https://i.postimg.cc/QNqqH298/1.png" }
    ],
    emperor: [
      { name: "皇帝·常服", url: "https://i.postimg.cc/QNqqH298/1.png" }
    ],
    consort_female: [
      { name: "女妃·端庄", url: "https://i.postimg.cc/Wp77hBFp/1.png" }
    ],
    consort_male: [
      { name: "男妃·清雅", url: "https://i.postimg.cc/kMyyB06X/1.png" }
    ],
    commoner: [
      { name: "平民·青衫", url: "https://i.postimg.cc/kMyyB06X/1.png" }
    ],
    guard: [
      { name: "侍卫·常服", url: "https://i.postimg.cc/kMyyB06X/1.png" }
    ],
    official: [
      { name: "官员·朝服", url: "https://i.postimg.cc/kMyyB06X/1.png" }
    ],
    palace_servant: [
      { name: "宫人·侍立", url: "https://i.postimg.cc/Wp77hBFp/1.png" }
    ],
    child: [
      { name: "孩童·暂代", url: "https://i.postimg.cc/Wp77hBFp/1.png" }
    ],
    other: [
      { name: "异士·暂代", url: "https://i.postimg.cc/kMyyB06X/1.png" }
    ]
  },

  // 音频路径（为空时不报错）
  audio: {
    bgm: {
      cover: "",
      daily: "",
      tense: ""
    },
    sfx: {
      click: "",
      page: "",
      alert: ""
    }
  },

  // 根据性别获取用户允许使用的立绘池
  getSelectableUserSprites(gender, customSprites) {
    const libs = Object.keys(this.sprites);
    const allowed = gender === "男"
      ? libs.filter(lib => lib !== "user_female" && lib !== "user_female_emperor")
      : libs;

    const list = [];
    allowed.forEach(lib => {
      const libName = (window.GAME_CONFIG && window.GAME_CONFIG.spriteLibraries[lib]) || lib;
      (this.sprites[lib] || []).forEach(item => {
        list.push({ lib, libName, name: item.name, url: item.url });
      });
    });

    if (Array.isArray(customSprites)) {
      customSprites.forEach(item => {
        if (gender === "男" && (item.lib === "user_female" || item.lib === "user_female_emperor")) {
          return;
        }
        list.push({
          lib: item.lib || "other",
          libName: "自添",
          name: item.name,
          url: item.url
        });
      });
    }
    return list;
  },

  // 获取所有可选立绘（给NPC换装用）
  getAllSprites(customSprites) {
    const list = [];
    Object.keys(this.sprites).forEach(lib => {
      const libName = (window.GAME_CONFIG && window.GAME_CONFIG.spriteLibraries[lib]) || lib;
      (this.sprites[lib] || []).forEach(item => {
        list.push({ lib, libName, name: item.name, url: item.url });
      });
    });
    if (Array.isArray(customSprites)) {
      customSprites.forEach(item => {
        list.push({
          lib: item.lib || "other",
          libName: "自添",
          name: item.name,
          url: item.url
        });
      });
    }
    return list;
  }
};
