export const STATUS_MAP: Record<string, { color: string; text: string }> = {
  active: { color: 'green', text: '进行中' },
  completed: { color: 'blue', text: '已完成' },
  draft: { color: 'orange', text: '草稿' },
  paused: { color: 'default', text: '已暂停' },
};
