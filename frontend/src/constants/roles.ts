export const ROLE_OPTIONS = [
  { value: 'protagonist', label: '主角', color: 'blue' },
  { value: 'supporting', label: '配角', color: 'green' },
  { value: 'antagonist', label: '反派', color: 'red' },
  { value: 'mentor', label: '导师', color: 'purple' },
  { value: 'ally', label: '盟友', color: 'cyan' },
] as const;

export const ROLE_MAP: Record<string, { label: string; color: string }> = {};
ROLE_OPTIONS.forEach((opt) => {
  ROLE_MAP[opt.value] = { label: opt.label, color: opt.color };
});
