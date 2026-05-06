export const GENRE_MAP: Record<string, string> = {
  fantasy: '奇幻',
  scifi: '科幻',
  romance: '言情',
  mystery: '悬疑',
  adventure: '冒险',
  historical: '历史',
  urban: '都市',
  wuxia: '武侠',
  xianxia: '仙侠',
  horror: '恐怖',
};

export const GENRE_OPTIONS = Object.entries(GENRE_MAP).map(([value, label]) => ({
  value,
  label,
}));
