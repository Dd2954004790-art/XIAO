// 权限请求与系统设置引导。
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { isNative } from './notifications';
import { xiaoNotification } from './nativeNotifications';

/** 请求系统通知权限（Android 13+ POST_NOTIFICATIONS） */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (!isNative) return true;
  try {
    const result = await LocalNotifications.requestPermissions();
    return result.display === 'granted';
  } catch (e) {
    console.warn('请求通知权限失败', e);
    return false;
  }
}

/** 检查通知权限 */
export async function checkNotificationPermission(): Promise<boolean> {
  if (!isNative) return true;
  try {
    const result = await LocalNotifications.checkPermissions();
    return result.display === 'granted';
  } catch {
    return false;
  }
}

export interface PermissionStatus {
  notifications: boolean;
  fullScreen: boolean;
  exactAlarm: boolean;
}

/** 汇总权限状态 */
export async function getPermissionStatus(): Promise<PermissionStatus> {
  if (!isNative) {
    return { notifications: true, fullScreen: false, exactAlarm: false };
  }
  const notifications = await checkNotificationPermission();
  const fullScreen = (await xiaoNotification.hasFullScreenPermission()).granted;
  const exactAlarm = (await xiaoNotification.hasExactAlarmPermission()).granted;
  return { notifications, fullScreen, exactAlarm };
}

/** 打开精确闹钟授权设置 */
export async function openExactAlarmSettings(): Promise<void> {
  await xiaoNotification.openExactAlarmSettings();
}

/** 打开全屏通知授权设置 */
export async function openFullScreenSettings(): Promise<void> {
  await xiaoNotification.openFullScreenPermissionSettings();
}

/** 打开忽略电池优化设置 */
export async function openBatteryOptimizationSettings(): Promise<void> {
  await xiaoNotification.openBatteryOptimizationSettings();
}

/** 打开应用通知设置 */
export async function openNotificationSettings(): Promise<void> {
  await xiaoNotification.openNotificationSettings();
}

/** 是否运行在原生 Android 环境 */
export const isAndroidNative = Capacitor.getPlatform() === 'android';
