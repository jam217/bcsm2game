window.GameConfig = {
  gameTitle: "未定名",
  version: "v0.1.0",
  stageWidth: 1280,
  stageHeight: 720,
  saveSlotCount: 4,
  storagePrefix: "palace_avg_v1_",

  defaultTime: {
    dynasty: "大盛",
    reign: "嘉宁三年",
    date: "三月十五",
    period: "辰时"
  },

  scenes: [
    {
      id: "user_chamber",
      name: "用户寝殿",
      bgKey: "userChamber",
      portraitKey: "consort",
      dialogues: [
        { speaker: "宫女", text: "晨光已透窗纱，主子今日可要起身梳妆？" },
        { speaker: "你", text: "先更衣吧，宫里今日怕是不会太清静。" },
        { speaker: "宫女", text: "奴婢已备好温水与素簪，稍后由右下角地图即可移步他处。" }
      ]
    },
    {
      id: "suburbs",
      name: "郊外",
      bgKey: "suburbs",
      portraitKey: "maleLead",
      dialogues: [
        { speaker: "旁白", text: "城外风清柳静，远山笼着一层薄雾。" },
        { speaker: "神秘男子", text: "难得见你出宫走动，可是宫中又起风波？" }
      ]
    },
    {
      id: "palace",
      name: "宫内",
      bgKey: "palace",
      portraitKey: "maleLead",
      dialogues: [
        { speaker: "旁白", text: "朱墙长街笔直向前，巡逻侍卫的脚步声渐行渐远。" },
        { speaker: "侍卫", text: "宫道深远，还请主子步履谨慎。" }
      ]
    },
    {
      id: "harem",
      name: "后宫",
      bgKey: "harem",
      portraitKey: "consort",
      dialogues: [
        { speaker: "旁白", text: "各宫垂帘未卷，檐下铜铃随风轻响。" },
        { speaker: "妃子", text: "妹妹来得正好，茶刚温好，不妨坐下说几句话。" }
      ]
    },
    {
      id: "outside",
      name: "宫外",
      bgKey: "outside",
      portraitKey: "maleLead",
      dialogues: [
        { speaker: "旁白", text: "长街车马往来，市声与酒肆茶香混在一处。" },
        { speaker: "随侍", text: "宫门落钥前务必回转，莫要耽搁时辰。" }
      ]
    },
    {
      id: "emperor_chamber",
      name: "皇帝寝殿",
      bgKey: "emperorChamber",
      portraitKey: "emperor",
      dialogues: [
        { speaker: "旁白", text: "龙涎香缭绕殿中，案上奏折堆叠如山。" },
        { speaker: "皇帝", text: "既来了，便不必拘礼。今日前来，所为何事？" }
      ]
    }
  ],

  characters: [
    { id: "emperor", name: "皇帝", role: "天子", portraitKey: "emperor", favor: 0 },
    { id: "consort", name: "妃子", role: "后宫妃嫔", portraitKey: "consort", favor: 0 },
    { id: "male_lead", name: "男立绘", role: "朝臣", portraitKey: "maleLead", favor: 0 }
  ],

  initialItems: [
    { id: "jade_token", name: "素玉佩", count: 1 },
    { id: "silver", name: "碎银", count: 20 },
    { id: "tea_leaf", name: "雨前茶", count: 2 }
  ],

  initialStats: [
    { key: "favor", label: "圣眷", value: 10 },
    { key: "charm", label: "容色", value: 25 },
    { key: "wit", label: "心计", value: 20 },
    { key: "prestige", label: "位望", value: 15 },
    { key: "health", label: "体魄", value: 80 }
  ],

  changelog: [
    {
      title: "v0.1.0 单机外壳完成",
      lines: [
        "搭建 16:9 横屏等比缩放舞台与竖屏旋转提示。",
        "完成封面、主界面、地图、菜单、设置、更新、对话框。",
        "接入本地存档、导入导出文件与持久化存储申请。",
        "游戏状态集中于单一对象，预留后续扩展结构。"
      ]
    },
    {
      title: "界面与素材规范",
      lines: [
        "采用墨色半透明底、暗金细线与菱形按钮。",
        "图像与音频路径集中于 assets.js 统一管理。"
      ]
    }
  ],

  tutorials: [
    {
      title: "基础操作",
      lines: [
        "点击对话框可立即显示全句；完整显示后再次点击切换下一句。",
        "点击左上角朝代时间，可收起或展开详细时辰与地点。"
      ]
    },
    {
      title: "地图与菜单",
      lines: [
        "点击右下角地图按钮，可在六个预设场景之间自由切换。",
        "在菜单中可打开存档、读档、设置、更新或返回封面。"
      ]
    },
    {
      title: "存档与备份",
      lines: [
        "游戏会自动记录最近进度，封面点击继续即可读取。",
        "可在存档界面导出 JSON 文件备份，或导入已有存档文件。"
      ]
    }
  ]
};
