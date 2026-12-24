/* 四大区域与二十四处地点（坐标为百分比，昼/暮/夜未填时回落至区域底图） */
window.GAME_LOCATIONS = [
  // 皇宫（7处）
  { id: "court_hall", name: "朝堂", area: "皇宫", x: 50, y: 34, day: "", dusk: "", night: "" },
  { id: "imperial_study", name: "御书房", area: "皇宫", x: 32, y: 46, day: "", dusk: "", night: "" },
  { id: "imperial_garden", name: "御花园", area: "皇宫", x: 68, y: 54, day: "", dusk: "", night: "" },
  { id: "imperial_kitchen", name: "御膳房", area: "皇宫", x: 24, y: 66, day: "", dusk: "", night: "" },
  { id: "imperial_clinic", name: "太医院", area: "皇宫", x: 74, y: 36, day: "", dusk: "", night: "" },
  { id: "cining_palace", name: "慈宁宫", area: "皇宫", x: 46, y: 72, day: "", dusk: "", night: "" },
  {
    id: "emperor_chamber",
    name: "皇帝寝殿",
    area: "皇宫",
    x: 52,
    y: 52,
    day: window.GAME_ASSETS.scenes.emperor_chamber.day,
    dusk: window.GAME_ASSETS.scenes.emperor_chamber.dusk,
    night: window.GAME_ASSETS.scenes.emperor_chamber.night
  },

  // 后宫（6处）
  {
    id: "user_chamber",
    name: "用户寝殿",
    area: "后宫",
    x: 34,
    y: 44,
    day: window.GAME_ASSETS.scenes.user_chamber.day,
    dusk: window.GAME_ASSETS.scenes.user_chamber.dusk,
    night: window.GAME_ASSETS.scenes.user_chamber.night
  },
  { id: "consort_courts", name: "妃嫔宫苑", area: "后宫", x: 62, y: 38, day: "", dusk: "", night: "" },
  { id: "cold_palace", name: "冷宫", area: "后宫", x: 20, y: 70, day: "", dusk: "", night: "" },
  { id: "laundry_bureau", name: "浣衣局", area: "后宫", x: 44, y: 72, day: "", dusk: "", night: "" },
  { id: "buddha_hall", name: "小佛堂", area: "后宫", x: 74, y: 64, day: "", dusk: "", night: "" },
  { id: "plum_garden", name: "梅园", area: "后宫", x: 54, y: 24, day: "", dusk: "", night: "" },

  // 宫外（6处）
  { id: "market", name: "街市", area: "宫外", x: 46, y: 50, day: "", dusk: "", night: "" },
  { id: "teahouse", name: "茶楼", area: "宫外", x: 66, y: 36, day: "", dusk: "", night: "" },
  { id: "pharmacy", name: "药铺", area: "宫外", x: 28, y: 40, day: "", dusk: "", night: "" },
  { id: "inn", name: "客栈", area: "宫外", x: 68, y: 64, day: "", dusk: "", night: "" },
  { id: "yamen", name: "衙门", area: "宫外", x: 32, y: 68, day: "", dusk: "", night: "" },
  { id: "prince_manor", name: "王府", area: "宫外", x: 52, y: 22, day: "", dusk: "", night: "" },

  // 郊外（5处）
  { id: "mountain_temple", name: "山寺", area: "郊外", x: 34, y: 28, day: "", dusk: "", night: "" },
  { id: "hunting_ground", name: "猎场", area: "郊外", x: 66, y: 34, day: "", dusk: "", night: "" },
  { id: "riverside", name: "河畔", area: "郊外", x: 48, y: 64, day: "", dusk: "", night: "" },
  { id: "village", name: "村落", area: "郊外", x: 24, y: 62, day: "", dusk: "", night: "" },
  { id: "post_station", name: "驿站", area: "郊外", x: 74, y: 68, day: "", dusk: "", night: "" }
];

window.getLocationById = function (id) {
  return window.GAME_LOCATIONS.find(loc => loc.id === id) || window.GAME_LOCATIONS[0];
};

window.getLocationBg = function (loc, lighting, customScenes) {
  if (!loc) return window.GAME_ASSETS.coverBg;
  if (customScenes && customScenes[loc.id]) {
    const custom = customScenes[loc.id];
    if (typeof custom === "string" && custom) return custom;
    if (custom[lighting]) return custom[lighting];
    if (custom.day) return custom.day;
  }
  if (lighting && loc[lighting]) return loc[lighting];
  if (loc.day) return loc.day;
  return window.GAME_ASSETS.maps[loc.area] || window.GAME_ASSETS.coverBg;
};
