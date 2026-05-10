export const GENRE_MAP: Record<string, string> = {
  // 玄幻奇幻
  fantasy: '玄幻',
  xuanhuan: '玄幻修仙',
  xianxia: '仙侠',
  yiling: '亡灵世界',
  qihuan: '奇幻冒险',
  yishi: '异世大陆',
  yixing: '异形怪物',
  yineng: '异能特工',

  // 武侠江湖
  wuxia: '武侠江湖',
  gudai: '古代传奇',
  gongting: '宫廷权谋',

  // 都市现代
  urban: '都市',
  dushi: '都市种田',
  zhichang: '职场',
  campus: '校园恋爱',
  haozhai: '豪门总裁',
  xianhou: '先婚后爱',

  // 科幻未来
  scifi: '科幻',
  xingji: '星际探索',
  moshi: '末世求生',
  jijia: '机甲战争',
  bianxing: '变形生物',

  // 历史军事
  historical: '历史',
  military: '军事战争',
  haidao: '海盗冒险',

  // 悬疑惊悚
  mystery: '悬疑推理',
  zhentan: '侦探悬案',
  kongbu: '恐怖惊悚',
  lingyi: '灵异鬼怪',

  // 言情情感
  romance: '言情',
  tianchong: '甜宠',
  nuewen: '虐文',
  chunai: '纯爱',
  nqiang: '女强人',

  // 冒险探险
  adventure: '冒险',
  tanxian: '探险寻宝',

  // 特殊类型
  youxi: '游戏',
  tiyu: '体育',
  gaoxiao: '搞笑轻松',
  chongsheng: '重生',
  chuanyue: '穿越',
  wunao: '无脑爽',
  banzhu: '扮猪吃老虎',
  shanhai: '山海经',

  // 角色类型
  dan_nv: '单女主',
  shuang_nv: '双女主',
  duo_nv: '多女主',
  dan_nan: '单男主',
  shuang_nan: '双男主',
  duo_nan: '多男主',
  nvdi: '女帝',
  zhongtian: '种田',

  // 其他
  lightnovel: '轻小说',
  xiangcun: '乡村',
  xiaohua: '校花',
};

export const GENRE_OPTIONS = Object.entries(GENRE_MAP).map(([value, label]) => ({
  value,
  label,
}));

/** 题材分组（用于选择器分类展示） */
export const GENRE_GROUPS = [
  {
    label: '玄幻奇幻',
    genres: ['fantasy', 'xuanhuan', 'xianxia', 'yiling', 'qihuan', 'yishi', 'yixing', 'yineng'],
  },
  {
    label: '武侠江湖',
    genres: ['wuxia', 'gudai', 'gongting'],
  },
  {
    label: '都市现代',
    genres: ['urban', 'dushi', 'zhichang', 'campus', 'haozhai', 'xianhou'],
  },
  {
    label: '科幻未来',
    genres: ['scifi', 'xingji', 'moshi', 'jijia', 'bianxing'],
  },
  {
    label: '历史军事',
    genres: ['historical', 'military', 'haidao'],
  },
  {
    label: '悬疑惊悚',
    genres: ['mystery', 'zhentan', 'kongbu', 'lingyi'],
  },
  {
    label: '言情情感',
    genres: ['romance', 'tianchong', 'nuewen', 'chunai', 'nqiang'],
  },
  {
    label: '冒险探险',
    genres: ['adventure', 'tanxian'],
  },
  {
    label: '特殊类型',
    genres: ['youxi', 'tiyu', 'gaoxiao', 'chongsheng', 'chuanyue', 'wunao', 'banzhu', 'shanhai'],
  },
  {
    label: '角色类型',
    genres: ['dan_nv', 'shuang_nv', 'duo_nv', 'dan_nan', 'shuang_nan', 'duo_nan', 'nvdi', 'zhongtian'],
  },
  {
    label: '其他',
    genres: ['lightnovel', 'xiangcun', 'xiaohua'],
  },
] as const;
