// 《晓》核心数据模型

export type PlanStatus = 'active' | 'paused' | 'completed';

export interface Plan {
  id: string;
  name: string;
  description?: string;
  /** 开始日期，格式 YYYY-MM-DD */
  startDate: string;
  /** 持续天数，1 ~ 361 */
  durationDays: number;
  /** 跳过的星期几（0=周日 … 6=周六）；空数组 = 不跳过。持续天数按实际执行的天数计算 */
  skipDays: number[];
  status: PlanStatus;
  /** 计划专属颜色，用于今日多计划区分 */
  color: string;
  createdAt: number;
  updatedAt: number;
}

export interface TimeSlot {
  id: string;
  planId: string;
  /** 第几天（从 0 开始） */
  dayIndex: number;
  /** 开始时间 HH:mm */
  startTime: string;
  /** 结束时间 HH:mm */
  endTime: string;
  task: string;
  completed: boolean;
}

export type ReminderStatus = 'scheduled' | 'triggered' | 'confirmed';

export interface ReminderLog {
  id: string;
  planId: string;
  slotId: string;
  scheduledAt: number;
  triggeredAt?: number;
  confirmedAt?: number;
  status: ReminderStatus;
}

export type QuoteCategory = '早起' | '学习' | '运动' | '专注' | '坚持' | '休息' | '通用';

export interface Quote {
  id: string;
  text: string;
  category: QuoteCategory;
  /** 是否用户自定义 */
  isCustom: boolean;
}

export type BackgroundSource = 'builtin' | 'gallery';

export interface BackgroundImage {
  id: string;
  uri: string;
  source: BackgroundSource;
  /** 内置背景的文件名（source=builtin 时使用） */
  builtinName?: string;
}

export type ThemeMode = 'warm' | 'light' | 'dark';

export interface Settings {
  notificationsEnabled: boolean;
  remindBeforeMinutes: 0 | 5 | 10;
  themeMode: ThemeMode;
  /** 主界面背景图 id */
  backgroundImageId: string | null;
  /** 弹窗背景图 id（null 表示跟随主界面） */
  modalBackgroundImageId: string | null;
  soundEnabled: boolean;
  vibrateEnabled: boolean;
  /** 是否显示「稍后提醒」按钮（默认关闭） */
  snoozeEnabled: boolean;
  lastBackupAt: number | null;
  /** 是否已完成首次启动的权限引导 */
  onboarded: boolean;
  /** DeepSeek API Key（用户自填，仅存本机，不进备份导出） */
  deepseekApiKey?: string;
}
