'use strict';

const GAME_CONFIG = { title: '未定名' };

const ASSETS = {
  emperor: 'https://i.postimg.cc/QNqqH298/1.png',
  consortFemale: 'https://i.postimg.cc/Wp77hBFp/1.png',
  malePortrait: 'https://i.postimg.cc/kMyyB06X/1.png',
  cover: 'https://i.postimg.cc/L4VVncYm/1.png',
  mapOutskirts: 'https://i.postimg.cc/Y2xxh5GK/1.png',
  mapPalace: 'https://i.postimg.cc/sggHjVw5/1.png',
  mapHarem: 'https://i.postimg.cc/sfJJvkBt/1.png',
  mapOutside: 'https://i.postimg.cc/PfMMPgpG/1.png',
  emperorChamber: 'https://i.postimg.cc/NGxx53y3/1.png',
  userChamber: 'https://i.postimg.cc/sXLGhJr1/1.png',
  settings: 'https://i.postimg.cc/zBQHgkrv/1.jpg'
};

const REGIONS = [
  { id: 'palace', name: '皇宫', map: ASSETS.mapPalace },
  { id: 'harem', name: '后宫', map: ASSETS.mapHarem },
  { id: 'outside', name: '宫外', map: ASSETS.mapOutside },
  { id: 'outskirts', name: '郊外', map: ASSETS.mapOutskirts }
];

const LOCATIONS = [
  { id: 'taihedian', name: '太和殿', region: 'palace', image: null, images: { day: null, dusk: null, night: null } },
  { id: 'royal_study', name: '御书房', region: 'palace', image: null, images: { day: null, dusk: null, night: null } },
  { id: 'imperial_garden', name: '御花园', region: 'palace', image: null, images: { day: null, dusk: null, night: null } },
  { id: 'imperial_kitchen', name: '御膳房', region: 'palace', image: null, images: { day: null, dusk: null, night: null } },
  { id: 'medical_office', name: '太医院', region: 'palace', image: null, images: { day: null, dusk: null, night: null } },
  { id: 'empress_dowager', name: '慈宁宫', region: 'palace', image: null, images: { day: null, dusk: null, night: null } },
  { id: 'emperor_chamber', name: '皇帝寝殿', region: 'palace', image: ASSETS.emperorChamber, images: { day: null, dusk: null, night: null } },
  { id: 'user_chamber', name: '用户寝殿', region: 'harem', image: ASSETS.userChamber, images: { day: null, dusk: null, night: null } },
  { id: 'consort_court', name: '妃嫔宫苑', region: 'harem', image: null, images: { day: null, dusk: null, night: null } },
  { id: 'cold_palace', name: '冷宫', region: 'harem', image: null, images: { day: null, dusk: null, night: null } },
  { id: 'laundry', name: '浣衣局', region: 'harem', image: null, images: { day: null, dusk: null, night: null } },
  { id: 'buddha_hall', name: '小佛堂', region: 'harem', image: null, images: { day: null, dusk: null, night: null } },
  { id: 'plum_garden', name: '梅园', region: 'harem', image: null, images: { day: null, dusk: null, night: null } },
  { id: 'market', name: '街市', region: 'outside', image: null, images: { day: null, dusk: null, night: null } },
  { id: 'teahouse', name: '茶楼', region: 'outside', image: null, images: { day: null, dusk: null, night: null } },
  { id: 'herbal_shop', name: '药铺', region: 'outside', image: null, images: { day: null, dusk: null, night: null } },
  { id: 'inn', name: '客栈', region: 'outside', image: null, images: { day: null, dusk: null, night: null } },
  { id: 'yamen', name: '衙门', region: 'outside', image: null, images: { day: null, dusk: null, night: null } },
  { id: 'prince_mansion', name: '王府', region: 'outside', image: null, images: { day: null, dusk: null, night: null } },
  { id: 'mountain_temple', name: '山寺', region: 'outskirts', image: null, images: { day: null, dusk: null, night: null } },
  { id: 'hunting_ground', name: '猎场', region: 'outskirts', image: null, images: { day: null, dusk: null, night: null } },
  { id: 'riverbank', name: '河畔', region: 'outskirts', image: null, images: { day: null, dusk: null, night: null } },
  { id: 'village', name: '村落', region: 'outskirts', image: null, images: { day: null, dusk: null, night: null } },
  { id: 'post_station', name: '驿站', region: 'outskirts', image: null, images: { day: null, dusk: null, night: null } }
];

const STAT_DEFS = [
  { id: 'constitution', name: '体质' }, { id: 'will', name: '意志' },
  { id: 'intellect', name: '才智' }, { id: 'virtue', name: '道德' },
  { id: 'appearance', name: '容貌' }, { id: 'charm', name: '魅力' },
  { id: 'scheming', name: '心计' }, { id: 'favor', name: '圣宠' },
  { id: 'power', name: '权势' }, { id: 'literary', name: '文才' },
  { id: 'martial', name: '武艺' }, { id: 'ambition', name: '野心' },
  { id: 'hostility', name: '交恶' }, { id: 'friendship', name: '交好' }
];

const SKILL_DEFS = [
  { id: 'qin', name: '琴艺' }, { id: 'chess', name: '棋艺' }, { id: 'calligraphy', name: '书法' },
  { id: 'painting', name: '绘画' }, { id: 'singing', name: '歌艺' }, { id: 'dance', name: '舞艺' },
  { id: 'needlework', name: '女红' }, { id: 'cooking', name: '厨艺' }, { id: 'medicine', name: '医术' },
  { id: 'poison', name: '毒术' }, { id: 'riding', name: '骑射' }, { id: 'tea', name: '茶道' },
  { id: 'incense', name: '香道' }
];

const ATTRIBUTE_TIERS = [
  { min: 1, max: 200, label: '尚待磨砺', className: 'tier-1' },
  { min: 201, max: 400, label: '稍有根基', className: 'tier-2' },
  { min: 401, max: 600, label: '中规中矩', className: 'tier-3' },
  { min: 601, max: 800, label: '出类拔萃', className: 'tier-4' },
  { min: 801, max: 950, label: '卓然不群', className: 'tier-5' },
  { min: 951, max: 1000, label: '举世无双', className: 'tier-6' }
];


const SPRITE_LIBRARIES = [
  { id: 'player_female', name: '玩家女立绘', category: '玩家女' },
  { id: 'player_female_emperor', name: '玩家女帝装', category: '女帝' },
  { id: 'player_male', name: '玩家男立绘', category: '玩家男' },
  { id: 'emperor', name: '皇帝', category: '皇帝' },
  { id: 'female_consort', name: '女妃 / 女嫔', category: '女妃' },
  { id: 'male_consort', name: '男妃', category: '男妃' },
  { id: 'eunuch', name: '太监', category: 'NPC库:太监' },
  { id: 'maid', name: '宫女', category: 'NPC库:宫女' },
  { id: 'guard', name: '侍卫', category: 'NPC库:侍卫' },
  { id: 'official', name: '官员', category: 'NPC库:官员' },
  { id: 'civilian_male', name: '平民男', category: 'NPC库:平民男' },
  { id: 'civilian_female', name: '平民女', category: 'NPC库:平民女' },
  { id: 'merchant', name: '商人', category: 'NPC库:商人' },
  { id: 'child', name: '孩子', category: 'NPC库:孩子' },
  { id: 'other', name: '其他 NPC', category: 'NPC库:其他' }
];

const NPC_SEED = [
  { id: 'emperor', name: '萧承昀', category: '皇室', role: '皇帝', gender: '男', portrait: ASSETS.emperor, age: 29, traits: ['深藏不露', '喜怒难测'], rank: '天子', affection: 0, hostility: 0 },
  { id: 'dowager', name: '沈太后', category: '皇室', role: '太后', gender: '女', portrait: ASSETS.consortFemale, age: 52, traits: ['端肃持重', '洞察人心'], rank: '太后', affection: 10, hostility: 0 },
  { id: 'consort_lan', name: '兰昭仪', category: '后宫', role: '妃嫔', gender: '女', portrait: ASSETS.consortFemale, age: 24, traits: ['温婉端方', '心思细密'], rank: '昭仪', affection: 18, hostility: 0 },
  { id: 'consort_yu', name: '虞才人', category: '后宫', role: '妃嫔', gender: '女', portrait: ASSETS.consortFemale, age: 20, traits: ['争强好胜', '明艳动人'], rank: '才人', affection: -5, hostility: 8 },
  { id: 'prince', name: '萧景珩', category: '知己', role: '宗亲', gender: '男', portrait: ASSETS.malePortrait, age: 26, traits: ['温润如玉', '见微知著'], rank: '靖王', affection: 8, hostility: 0 },
  { id: 'minister', name: '裴知远', category: '朝堂', role: '官员', gender: '男', portrait: ASSETS.malePortrait, age: 34, traits: ['刚正不阿', '谨言慎行'], rank: '中书令', affection: 0, hostility: 0 },
  { id: 'attendant', name: '青禾', category: '宫人', role: '宫女', gender: '女', portrait: ASSETS.consortFemale, age: 18, traits: ['细致周全', '忠心耿耿'], rank: '贴身宫女', affection: 35, hostility: 0 },
  { id: 'merchant', name: '陆九安', category: '民间', role: '商人', gender: '男', portrait: ASSETS.malePortrait, age: 31, traits: ['八面玲珑', '重诺守信'], rank: '行商', affection: 0, hostility: 0 },
  { id: 'eunuch', name: '小全子', category: '宫人', role: '太监', gender: '男', portrait: ASSETS.malePortrait, age: 27, traits: ['谨小慎微', '耳聪目明'], rank: '内侍', affection: 5, hostility: 0 },
  { id: 'guard', name: '顾行', category: '宫人', role: '侍卫', gender: '男', portrait: ASSETS.malePortrait, age: 25, traits: ['沉默寡言', '恪尽职守'], rank: '侍卫', affection: 0, hostility: 0 },
  { id: 'commoner_female', name: '阿梨', category: '民间', role: '平民', gender: '女', portrait: ASSETS.consortFemale, age: 21, traits: ['勤劳朴实', '心直口快'], rank: '百姓', affection: 0, hostility: 0 },
  { id: 'child', name: '小团子', category: '皇室', role: '幼年皇嗣', gender: '男', portrait: ASSETS.malePortrait, age: 9, traits: ['天真烂漫', '聪颖好学'], rank: '皇嗣', affection: 0, hostility: 0 }
];

const OPENING_LINES = {
  female: [
    { speaker: '', text: '大晟景和元年，春。宫门缓缓开启，你的名字自此写入宫籍。' },
    { speaker: '', text: '一道旨意落定。名分、居所与前程，都将在这座深宫里慢慢显形。' },
    { speaker: '', text: '宫墙之内，人人有自己的心事。往后的路，便由你亲自走了。' }
  ],
  male: [
    { speaker: '', text: '大晟景和元年，春。你从城外入城，身无显赫门第，亦尚有一身未定的本领。' },
    { speaker: '', text: '市井有市井的规矩，朝堂有朝堂的风云。你决定先在这座城里安身。' },
    { speaker: '', text: '从今日起，去处由你选，际遇由你遇见。' }
  ]
};

const EVENT_LINES = [
  '廊下有人低声议论近日的赏赐，话说到一半，见你经过便停了。',
  '今日宫中传来一桩小事，各处都在猜测其中缘由。',
  '窗外风过竹梢，远处传来几声脚步。有人似乎正往这里来。',
  '一封未署名的短笺被放在案边，纸上只写了一个时辰。',
  '市集新到了一批货物，茶楼里也多了几张陌生面孔。',
  '有人向你问安时神色如常，袖口却沾着一点未干的墨迹。',
  '今日天气晴好，宫人们忙着修整花木，似乎人人都有些闲情。'
];

const NPC_DIALOGUES = {
  emperor: ['“你今日倒是清闲。”', '“宫中事务繁杂，凡事多留一分心。”', '“朕记得你。说吧，今日所为何事？”'],
  dowager: ['“宫里最不缺的便是聪明人，难得的是守得住本心。”', '“规矩摆在那里，如何行事，终究要看你自己。”'],
  consort_lan: ['“今儿天气不错，若得空，不妨去园中走走。”', '“有些话不必说尽，彼此心里明白便好。”'],
  consort_yu: ['“这宫里消息传得快，倒不知是真是假。”', '“你来得正好，我正想找个人说说话。”'],
  prince: ['“城中近日颇不平静，出门时多留意些。”', '“人心各有一杆秤，未必都称得出轻重。”'],
  minister: ['“公事自有章程，私情却最难衡量。”', '“若有疑问，不妨先看清来龙去脉。”'],
  attendant: ['“主子，今日的记录已经整理好了。”', '“外头有些新消息，奴婢替您记在册中了。”'],
  merchant: ['“客官想看些什么？新货才刚摆出来。”', '“买卖讲究一个缘字，今日遇见便是缘分。”']
};
