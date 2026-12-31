import { z } from 'zod';

export const CLOCK_TIMEZONES = [
  { value: 'local', label: '系统本地时区' },
  { value: 'UTC', label: 'UTC (协调世界时)' },
  { value: 'Asia/Shanghai', label: 'Asia/Shanghai (北京时间)' },
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo (东京时间)' },
  { value: 'Europe/London', label: 'Europe/London (伦敦时间)' },
  { value: 'America/New_York', label: 'America/New_York (纽约时间)' },
  { value: 'America/Los_Angeles', label: 'America/Los_Angeles (旧金山时间)' },
] as const;

export const ClockThemePresetSchema = z.enum([
  'cyber-neon',
  'minimal-glass',
  'flip-matrix',
  'terminal-hud',
  'analog-dial',
  'bold-digital',
]);
export type ClockThemePreset = z.infer<typeof ClockThemePresetSchema>;

export const CLOCK_THEME_META: Record<ClockThemePreset, { label: string; desc: string }> = {
  'cyber-neon': { label: '赛博霓虹', desc: '遥测角标 + 脉冲冒号 + 周期进度条' },
  'minimal-glass': { label: '极简悬浮', desc: '纯净无干扰排版，适合全透明悬浮' },
  'flip-matrix': { label: '翻页矩阵', desc: '拟物分体翻页卡片，机械科技质感' },
  'terminal-hud': { label: '终端 HUD', desc: '命令行提示符风格 + 字符进度条' },
  'analog-dial': { label: '模拟表盘', desc: '经典时分表针与可选秒针' },
  'bold-digital': { label: '醒目数字', desc: '高对比大字号数字时钟' },
};

export const ClockConfigSchema = z.object({
  use24Hour: z.boolean().default(true),
  showSeconds: z.boolean().default(true),
  showDate: z.boolean().default(true),
  timezone: z.string().default('local'),
  showDayProgress: z.boolean().default(true),
  label: z.string().max(32).default('SYS.LOCAL'),
  themePreset: ClockThemePresetSchema.default('cyber-neon'),
});

export type ClockConfig = z.infer<typeof ClockConfigSchema>;

export const DEFAULT_CLOCK_CONFIG: ClockConfig = {
  use24Hour: true,
  showSeconds: true,
  showDate: true,
  timezone: 'local',
  showDayProgress: true,
  label: 'SYS.LOCAL',
  themePreset: 'cyber-neon',
};
