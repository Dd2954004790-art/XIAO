// 自定义原生插件 XiaoNotification 的类型化封装。
// 该插件在 android/ 目录下实现，负责全屏 Intent、精确闹钟、开机恢复、WorkManager 重建。
import { Capacitor, registerPlugin } from '@capacitor/core';
import type { NotificationExtra } from './notifications';

// 本地计算 isNative，避免与 notifications.ts 形成运行时循环依赖。
const isNative = Capacitor.isNativePlatform();

export interface XiaoNotificationPlugin {
  /** 是否有全屏 Intent 权限（USE_FULL_SCREEN_INTENT） */
  hasFullScreenPermission(): Promise<{ granted: boolean }>;
  /** 是否有精确闹钟权限（SCHEDULE_EXACT_ALARM） */
  hasExactAlarmPermission(): Promise<{ granted: boolean }>;
  /** 打开全屏通知授权设置页 */
  openFullScreenPermissionSettings(): Promise<void>;
  /** 打开精确闹钟授权设置页 */
  openExactAlarmSettings(): Promise<void>;
  /** 打开忽略电池优化设置页 */
  openBatteryOptimizationSettings(): Promise<void>;
  /** 打开应用通知设置页 */
  openNotificationSettings(): Promise<void>;
  /** 原生重建通知（读取 Preferences 中的调度 JSON，供 WorkManager/开机恢复调用） */
  rebuild(): Promise<void>;
  /** 取消所有已调度的原生通知并清空偏好 */
  cancelAll(): Promise<void>;
  /** 获取并清空「通知点击」待处理数据（冷启动/热启动路由用） */
  getPendingTap(): Promise<{ payload: NotificationExtra | null }>;
  /** 测试：seconds 秒后发一条系统通知 */
  triggerTestNotification(options: { seconds: number }): Promise<void>;
  /** 测试：立即触发全屏提醒 */
  triggerFullScreenTest(options: { title: string; body: string }): Promise<void>;
  /** 获取并清空待同步的确认记录（ReminderActivity 确认后写入） */
  getPendingConfirms(): Promise<{ confirms: string }>;
  /** 测试：直接启动 ReminderActivity 验证全屏提醒效果 */
  triggerReminderActivity(options: { planName: string; task: string; startTime: string; endTime: string }): Promise<void>;
  /** 开始持续震动（循环，直到 stopVibration） */
  startAlarmVibration(): Promise<void>;
  /** 停止震动 */
  stopVibration(): Promise<void>;
}

const XiaoNotification = registerPlugin<XiaoNotificationPlugin>('XiaoNotification');

/** 安全调用：非原生或插件未实现时返回兜底结果 */
export const xiaoNotification = {
  hasFullScreenPermission: async () => {
    if (!isNative) return { granted: false };
    try {
      return await XiaoNotification.hasFullScreenPermission();
    } catch {
      return { granted: false };
    }
  },
  hasExactAlarmPermission: async () => {
    if (!isNative) return { granted: false };
    try {
      return await XiaoNotification.hasExactAlarmPermission();
    } catch {
      return { granted: false };
    }
  },
  openFullScreenPermissionSettings: async () => {
    if (!isNative) return;
    try {
      await XiaoNotification.openFullScreenPermissionSettings();
    } catch (e) {
      console.warn(e);
    }
  },
  openExactAlarmSettings: async () => {
    if (!isNative) return;
    try {
      await XiaoNotification.openExactAlarmSettings();
    } catch (e) {
      console.warn(e);
    }
  },
  openBatteryOptimizationSettings: async () => {
    if (!isNative) return;
    try {
      await XiaoNotification.openBatteryOptimizationSettings();
    } catch (e) {
      console.warn(e);
    }
  },
  openNotificationSettings: async () => {
    if (!isNative) return;
    try {
      await XiaoNotification.openNotificationSettings();
    } catch (e) {
      console.warn(e);
    }
  },
  rebuild: async () => {
    if (!isNative) return;
    try {
      await XiaoNotification.rebuild();
    } catch (e) {
      console.warn(e);
    }
  },
  cancelAll: async () => {
    if (!isNative) return;
    try {
      await XiaoNotification.cancelAll();
    } catch (e) {
      console.warn(e);
    }
  },
  getPendingTap: async (): Promise<NotificationExtra | null> => {
    if (!isNative) return null;
    try {
      const r = await XiaoNotification.getPendingTap();
      return r.payload ?? null;
    } catch {
      return null;
    }
  },
  triggerTestNotification: async (seconds: number) => {
    if (!isNative) return;
    try {
      await XiaoNotification.triggerTestNotification({ seconds });
    } catch (e) {
      console.warn(e);
    }
  },
  triggerFullScreenTest: async (title: string, body: string) => {
    if (!isNative) return;
    try {
      await XiaoNotification.triggerFullScreenTest({ title, body });
    } catch (e) {
      console.warn(e);
    }
  },
  getPendingConfirms: async (): Promise<string> => {
    if (!isNative) return '[]';
    try {
      const r = await XiaoNotification.getPendingConfirms();
      return r.confirms ?? '[]';
    } catch {
      return '[]';
    }
  },
  triggerReminderActivity: async (planName: string, task: string, startTime: string, endTime: string) => {
    if (!isNative) return;
    try {
      await XiaoNotification.triggerReminderActivity({ planName, task, startTime, endTime });
    } catch (e) {
      console.warn(e);
    }
  },
  startAlarmVibration: async () => {
    if (!isNative) return;
    try {
      await XiaoNotification.startAlarmVibration();
    } catch (e) {
      console.warn(e);
    }
  },
  stopVibration: async () => {
    if (!isNative) return;
    try {
      await XiaoNotification.stopVibration();
    } catch (e) {
      console.warn(e);
    }
  },
};
