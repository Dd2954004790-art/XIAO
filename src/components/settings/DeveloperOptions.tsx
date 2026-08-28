// 开发者选项：测试全屏弹窗 / 系统通知（真机验证提醒链路）。
import { useState } from 'react';
import { useReminderStore } from '@/store/useReminderStore';
import { xiaoNotification } from '@/lib/nativeNotifications';
import { isNative } from '@/lib/notifications';

export function DeveloperOptions() {
  const setActiveReminder = useReminderStore((s) => s.setActiveReminder);
  const [tip, setTip] = useState('');

  const testFullScreen = () => {
    setActiveReminder({
      planId: 'test',
      slotId: 'test-slot',
      dayIndex: 0,
      planName: '测试计划',
      task: '这是测试提醒内容',
      startTime: '09:00',
      endTime: '10:00',
    });
  };

  const testNotification = async () => {
    if (!isNative) {
      setTip('系统通知需在真机上测试');
      return;
    }
    await xiaoNotification.triggerTestNotification(5);
    setTip('已安排：5 秒后发送系统通知');
  };

  const testReminderActivity = async () => {
    if (!isNative) {
      setTip('ReminderActivity 需在真机上测试');
      return;
    }
    await xiaoNotification.triggerReminderActivity('测试计划', '这是原生全屏提醒测试', '09:00', '10:00');
    setTip('已启动原生全屏提醒');
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500 dark:text-night-300">仅用于真机调试提醒链路</p>
      <div className="flex gap-2">
        <button
          onClick={testFullScreen}
          className="flex-1 rounded-full bg-white/70 py-2.5 text-sm font-semibold text-slate-700 transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:bg-night-700/70 dark:text-night-200"
        >
          测试全屏弹窗
        </button>
        <button
          onClick={testNotification}
          className="flex-1 rounded-full bg-white/70 py-2.5 text-sm font-semibold text-slate-700 transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:bg-night-700/70 dark:text-night-200"
        >
          测试系统通知
        </button>
      </div>
      <div className="flex gap-2">
        <button
          onClick={testReminderActivity}
          className="flex-1 rounded-full bg-gradient-to-r from-warm-600 to-warm-700 py-2.5 text-sm font-semibold text-white shadow-soft transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 focus-visible:ring-offset-2"
        >
          测试原生全屏提醒
        </button>
      </div>
      {tip && <p className="text-xs text-warm-600">{tip}</p>}
    </div>
  );
}
