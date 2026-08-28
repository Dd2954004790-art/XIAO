// 全屏提醒弹窗：不可划掉/返回关闭，只能通过按钮确认。
import { useEffect, useMemo, useState } from 'react';
import { LocalNotifications } from '@capacitor/local-notifications';
import { useReminderStore } from '@/store/useReminderStore';
import { usePlanStore } from '@/store/usePlanStore';
import { useQuoteStore } from '@/store/useQuoteStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { resolveBackgroundUrl } from '@/lib/backgrounds';
import { isNative } from '@/lib/notifications';
import { xiaoNotification } from '@/lib/nativeNotifications';
import type { Quote } from '@/types';
import { Z } from '@/lib/layers';

export function FullScreenReminder() {
  const active = useReminderStore((s) => s.activeReminder);
  const setActive = useReminderStore((s) => s.setActiveReminder);
  const recordReminder = usePlanStore((s) => s.recordReminder);
  const pickRandom = useQuoteStore((s) => s.pickRandom);
  const settings = useSettingsStore((s) => s.settings);
  const getBackgroundById = useSettingsStore((s) => s.getBackgroundById);
  const [snoozing, setSnoozing] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null);

  useEffect(() => {
    if (active) setQuote(pickRandom());
    else setQuote(null);
  }, [active, pickRandom]);

  const background = useMemo(() => {
    if (!active) return '';
    const bg = getBackgroundById(
      settings.modalBackgroundImageId ?? settings.backgroundImageId,
    );
    return resolveBackgroundUrl(bg);
  }, [active, settings.modalBackgroundImageId, settings.backgroundImageId, getBackgroundById]);

  useEffect(() => {
    if (!active || !isNative) return;
    void xiaoNotification.startAlarmVibration();
    return () => {
      void xiaoNotification.stopVibration();
    };
  }, [active]);

  if (!active || !quote) return null;

  const confirm = () => {
    void xiaoNotification.stopVibration();
    recordReminder(active.planId, active.slotId, Date.now(), 'confirmed');
    setActive(null);
  };

  const snooze = async () => {
    setSnoozing(true);
    if (isNative) {
      try {
        await LocalNotifications.schedule({
          notifications: [
            {
              id: Math.floor(Math.random() * 1_000_000_000),
              title: `「${active.planName}」时间到`,
              body: `${active.startTime}–${active.endTime} ${active.task}`,
              schedule: { at: new Date(Date.now() + 5 * 60 * 1000) },
              extra: {
                planId: active.planId,
                slotId: active.slotId,
                dayIndex: active.dayIndex,
                planName: active.planName,
                task: active.task,
              },
            },
          ],
        });
      } catch (e) {
        console.warn(e);
      }
    }
    void xiaoNotification.stopVibration();
    setActive(null);
    setSnoozing(false);
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/75 p-5" style={{ zIndex: Z.reminder }}>
      <div className="flex w-full max-w-sm flex-col overflow-hidden rounded-3xl bg-white shadow-2xl animate-scale-in dark:bg-night-800">
        {/* 上方励志图片，约占 60% 高度 */}
        <div
          className="h-[58vh] w-full bg-cover bg-center"
          style={{ backgroundImage: background }}
        />
        {/* 中间励志语句 */}
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-6 text-center">
          <p className="text-xs font-medium uppercase tracking-widest text-warm-500">
            {quote.category}
          </p>
          <p className="mt-3 text-xl font-semibold leading-relaxed text-slate-800 dark:text-night-100">
            {quote.text}
          </p>
          <p className="mt-4 text-sm text-slate-500 dark:text-night-300">
            {active.planName} · {active.startTime}–{active.endTime}
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-night-200">{active.task}</p>
        </div>
        {/* 下方按钮 */}
        <div className="flex flex-col gap-2 px-6 pb-8 pt-2">
          <button
            onClick={confirm}
            className="w-full rounded-full bg-gradient-to-r from-warm-600 to-warm-700 px-6 py-4 text-lg font-bold text-white shadow-soft transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 focus-visible:ring-offset-2"
          >
            我一定要执行我的计划
          </button>
          {settings.snoozeEnabled && (
            <button
              onClick={snooze}
              disabled={snoozing}
              className="w-full rounded-full py-2 text-sm font-medium text-slate-500 transition active:scale-95 dark:text-night-300"
            >
              稍后提醒（5 分钟后）
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
