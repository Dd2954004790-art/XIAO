// 通知点击 / 冷启动 → 触发全屏提醒。
import { useEffect } from 'react';
import { App } from '@capacitor/app';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { NotificationExtra } from '@/lib/notifications';
import { isNative } from '@/lib/notifications';
import { xiaoNotification } from '@/lib/nativeNotifications';
import { triggerReminder } from '@/lib/reminderTrigger';

export function useNotificationTap(): void {
  useEffect(() => {
    if (!isNative) return;

    // 1) JS 调度的通知被点击（含 app 在后台被点击）
    const actionListener = LocalNotifications.addListener(
      'localNotificationActionPerformed',
      (notification) => {
        const extra = notification.notification.extra as NotificationExtra | undefined;
        if (extra?.slotId) triggerReminder(extra);
      },
    );

    // 2) 原生调度的通知点击：冷启动 + 回到前台时轮询待处理数据
    const consumePending = async () => {
      const payload = await xiaoNotification.getPendingTap();
      if (payload?.slotId) triggerReminder(payload);
    };
    consumePending();
    const appListener = App.addListener('appStateChange', (state) => {
      if (state.isActive) consumePending();
    });

    return () => {
      void actionListener.then((l) => l.remove());
      void appListener.then((l) => l.remove());
    };
  }, []);
}
