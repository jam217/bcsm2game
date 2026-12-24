window.GameAssets = {
  portraits: {
    emperor: "https://i.postimg.cc/QNqqH298/1.png",
    consort: "https://i.postimg.cc/Wp77hBFp/1.png",
    maleLead: "https://i.postimg.cc/kMyyB06X/1.png"
  },
  backgrounds: {
    cover: "https://i.postimg.cc/L4VVncYm/1.png",
    suburbs: "https://i.postimg.cc/Y2xxh5GK/1.png",
    palace: "https://i.postimg.cc/sggHjVw5/1.png",
    harem: "https://i.postimg.cc/sfJJvkBt/1.png",
    outside: "https://i.postimg.cc/PfMMPgpG/1.png",
    emperorChamber: "https://i.postimg.cc/NGxx53y3/1.png",
    userChamber: "https://i.postimg.cc/sXLGhJr1/1.png",
    settings: "https://i.postimg.cc/zBQHgkrv/1.jpg"
  },
  audio: {
    bgm: {
      cover: "",
      main: ""
    },
    sfx: {
      click: "",
      switchScene: "",
      save: ""
    }
  },

  getBackground: function (key) {
    return this.backgrounds[key] || "";
  },

  getPortrait: function (key) {
    return this.portraits[key] || "";
  },

  preload: function () {
    var urls = [];
    Object.keys(this.backgrounds).forEach(function (k) {
      if (this.backgrounds[k]) urls.push(this.backgrounds[k]);
    }, this);
    Object.keys(this.portraits).forEach(function (k) {
      if (this.portraits[k]) urls.push(this.portraits[k]);
    }, this);

    urls.forEach(function (url) {
      var img = new Image();
      img.decoding = "async";
      img.src = url;
    });
  }
};
