// AI 生成计划全屏覆盖页：noKey / idle / loading / result / error 状态机。
import { useEffect, useRef, useState } from 'react';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useUIStore } from '@/store/useUIStore';
import { usePlanStore, PLAN_COLORS } from '@/store/usePlanStore';
import { generatePlan, type AIGeneratedPlan } from '@/lib/deepseek';
import { validateSlots, todayKey } from '@/lib/date';
import { PlanPreviewCard } from './PlanPreviewCard';
import { Icon } from '@/components/ui/Icon';
import { Z } from '@/lib/layers';

const TAGS = ['学习备考', '健身打卡', '早起', '阅读', '英语', '冥想', '减肥', '习惯养成'];

const LOADING_TEXT = ['正在理解你的需求…', '正在规划每日时间表…', '正在优化时间节奏…', '即将完成…'];

type Phase = 'idle' | 'loading' | 'result' | 'error';

export function AIPlanPage() {
  const apiKey = useSettingsStore((s) => s.settings.deepseekApiKey ?? '');
  const closeAIPage = useUIStore((s) => s.closeAIPage);
  const setTab = useUIStore((s) => s.setTab);
  const openPlanEditor = useUIStore((s) => s.openPlanEditor);
  const createPlan = usePlanStore((s) => s.createPlan);

  const [need, setNeed] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [phase, setPhase] = useState<Phase>('idle');
  const [generated, setGenerated] = useState<AIGeneratedPlan | null>(null);
  const [error, setError] = useState('');
  const [loadingIdx, setLoadingIdx] = useState(0);
  const cancelledRef = useRef(false);
  const needRef = useRef<HTMLTextAreaElement>(null);
  const [emptyHint, setEmptyHint] = useState(false);

  // 加载中轮换状态文案
  useEffect(() => {
    if (phase !== 'loading') return;
    const t = setInterval(() => setLoadingIdx((i) => (i + 1) % LOADING_TEXT.length), 900);
    return () => clearInterval(t);
  }, [phase]);

  const toggleTag = (tag: string) =>
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));

  const generate = async () => {
    // 直接读 DOM 当前值：中文输入法在 Android WebView 下，受控 state 可能不同步，
    // 靠 input 事件会丢（要删一个字才触发），这里以 textarea 实际内容为准，不依赖事件时机。
    const text = (needRef.current?.value ?? need).trim();
    if (!text) {
      setEmptyHint(true);
      needRef.current?.focus();
      return;
    }
    setEmptyHint(false);
    setNeed(text);
    setPhase('loading');
    setError('');
    setLoadingIdx(0);
    cancelledRef.current = false;
    try {
      const plan = await generatePlan(apiKey, text, tags);
      if (cancelledRef.current) return;
      setGenerated(plan);
      setPhase('result');
    } catch (e) {
      if (cancelledRef.current) return;
      setError(e instanceof Error ? e.message : '生成失败');
      setPhase('error');
    }
  };

  const cancel = () => {
    cancelledRef.current = true;
    setPhase('idle');
  };

  const importPlan = (editAfter: boolean) => {
    if (!generated) return;
    if (generated.slots.length === 0) {
      setError('AI 没有生成有效的时间段，请重新生成');
      setPhase('error');
      return;
    }
    const err = validateSlots(generated.slots);
    if (err) {
      setError('AI 生成的时间表有问题，请重新生成');
      setPhase('error');
      return;
    }
    const plan = createPlan({
      name: generated.name,
      description: generated.description,
      startDate: todayKey(),
      durationDays: generated.durationDays,
      skipDays: generated.skipDays,
      color: PLAN_COLORS[generated.colorIndex] ?? PLAN_COLORS[0],
      slots: generated.slots,
      applyToAllDays: true,
    });
    if (editAfter) {
      closeAIPage();
      openPlanEditor(plan.id);
    } else {
      closeAIPage();
      setTab('today');
    }
  };

  const noKey = !apiKey;

  return (
    <div className="fixed inset-0 flex flex-col bg-warm-50/95 dark:bg-night-900/95" style={{ zIndex: Z.ai }}>
      {/* 头部 */}
      <div className="flex shrink-0 items-center justify-between px-4 pb-3 pt-[var(--xiao-safe-top)]">
        <button onClick={closeAIPage} className="rounded-full px-3 py-2 text-warm-600 transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:text-warm-400">
          取消
        </button>
        <h2 className="text-lg font-bold">AI 生成计划</h2>
        <span className="w-12" />
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-8">
        {noKey ? (
          // 无 Key
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-warm-200 to-warm-300">
              <Icon name="key" size={40} className="text-white" />
            </div>
            <p className="mt-4 max-w-xs text-base font-medium text-slate-600 dark:text-night-200">
              请先在设置中填写 DeepSeek API Key
            </p>
            <button
              onClick={() => {
                closeAIPage();
                setTab('settings');
              }}
              className="mt-6 rounded-full bg-gradient-to-r from-warm-600 to-warm-700 px-8 py-3 font-semibold text-white shadow-soft transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 focus-visible:ring-offset-2"
            >
              去设置
            </button>
          </div>
        ) : phase === 'idle' ? (
          // 输入
          <div className="space-y-5">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-500 dark:text-night-300">
                你想培养什么习惯或达成什么目标？
              </span>
              <textarea
                ref={needRef}
                defaultValue={need}
                onChange={(e) => setNeed(e.target.value)}
                onCompositionEnd={(e) => setNeed(e.currentTarget.value)}
                placeholder="例如：我想在三个月内备考通过英语六级，每天能投入 2 小时"
                rows={4}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:border-night-600 dark:bg-night-800"
              />
            </label>
            <div>
              <span className="mb-2 block text-sm font-medium text-slate-500 dark:text-night-300">快捷标签（可多选）</span>
              <div className="flex flex-wrap gap-2">
                {TAGS.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => toggleTag(tag)}
                    className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 ${
                      tags.includes(tag)
                        ? 'bg-gradient-to-r from-warm-600 to-warm-700 text-white'
                        : 'bg-white/70 text-slate-600 dark:bg-night-700/70 dark:text-night-200'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={generate}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-warm-600 to-warm-700 py-4 text-base font-bold text-white shadow-soft transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 focus-visible:ring-offset-2"
            >
              <Icon name="sparkles" size={18} />
              生成计划
            </button>
            {emptyHint && (
              <p className="text-center text-sm font-medium text-red-400 dark:text-red-300">请先输入你的目标</p>
            )}
          </div>
        ) : phase === 'loading' ? (
          // 加载
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="animate-breathe flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-warm-300 to-warm-500 text-4xl font-bold text-white shadow-soft">
              晓
            </div>
            <p className="mt-6 text-sm font-medium text-slate-500 dark:text-night-300">
              {LOADING_TEXT[loadingIdx]}
            </p>
            <button onClick={cancel} className="mt-8 text-sm font-medium text-slate-500 transition active:scale-[0.98] dark:text-night-300">
              取消
            </button>
          </div>
        ) : phase === 'result' && generated ? (
          // 结果
          <div className="space-y-4">
            <PlanPreviewCard plan={generated} />
            <div className="flex gap-3">
              <button
                onClick={() => importPlan(false)}
                className="flex-1 rounded-full bg-gradient-to-r from-warm-600 to-warm-700 py-3.5 text-base font-bold text-white shadow-soft transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 focus-visible:ring-offset-2"
              >
                一键导入
              </button>
              <button
                onClick={() => importPlan(true)}
                className="flex-1 rounded-full border border-warm-300 py-3.5 text-base font-semibold text-warm-700 transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:text-warm-300"
              >
                导入并编辑
              </button>
            </div>
            <button onClick={() => setPhase('idle')} className="flex w-full items-center justify-center gap-1 py-2 text-sm font-medium text-slate-500 transition active:scale-[0.98] dark:text-night-300">
              <Icon name="arrow-left" size={16} />
              重新生成
            </button>
          </div>
        ) : (
          // 错误
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/40">
              <Icon name="alert" size={32} className="text-red-500 dark:text-red-300" />
            </div>
            <p className="mt-4 max-w-xs text-sm text-slate-600 dark:text-night-200">
              {error || '生成失败'}
            </p>
            <div className="mt-6 flex gap-3">
              <button
                onClick={generate}
                className="rounded-full bg-gradient-to-r from-warm-600 to-warm-700 px-6 py-2.5 font-semibold text-white shadow-soft transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 focus-visible:ring-offset-2"
              >
                重新生成
              </button>
              <button
                onClick={() => {
                  closeAIPage();
                  setTab('settings');
                }}
                className="rounded-full border border-slate-300 px-6 py-2.5 font-medium text-slate-600 transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 dark:border-night-600 dark:text-night-200"
              >
                更换 Key
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
