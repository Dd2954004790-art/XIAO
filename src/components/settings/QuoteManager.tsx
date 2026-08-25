// 励志语句管理：查看/新增/编辑/删除自定义语句。
import { useState } from 'react';
import { useQuoteStore } from '@/store/useQuoteStore';
import type { QuoteCategory } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

const CATEGORIES: QuoteCategory[] = ['早起', '学习', '运动', '专注', '坚持', '休息', '通用'];

export function QuoteManager() {
  const quotes = useQuoteStore((s) => s.quotes);
  const addQuote = useQuoteStore((s) => s.addQuote);
  const updateQuote = useQuoteStore((s) => s.updateQuote);
  const removeQuote = useQuoteStore((s) => s.removeQuote);

  const [editing, setEditing] = useState<{ id: string; text: string; category: QuoteCategory } | null>(null);
  const [creating, setCreating] = useState(false);
  const [text, setText] = useState('');
  const [category, setCategory] = useState<QuoteCategory>('通用');

  const openCreate = () => {
    setText('');
    setCategory('通用');
    setCreating(true);
  };
  const openEdit = (id: string, t: string, c: QuoteCategory) => {
    setEditing({ id, text: t, category: c });
    setText(t);
    setCategory(c);
  };
  const save = () => {
    if (!text.trim()) return;
    if (editing) updateQuote(editing.id, text.trim(), category);
    else addQuote(text.trim(), category);
    setEditing(null);
    setCreating(false);
  };

  const customCount = quotes.filter((q) => q.isCustom).length;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-slate-500">
          共 {quotes.length} 条，自定义 {customCount} 条
        </p>
        <button
          onClick={openCreate}
          className="rounded-full bg-warm-100 px-4 py-1.5 text-sm font-medium text-warm-700 dark:bg-slate-700 dark:text-warm-200"
        >
          + 新增
        </button>
      </div>

      <div className="max-h-80 space-y-2 overflow-y-auto">
        {quotes.map((q) => (
          <div
            key={q.id}
            className="flex items-center gap-2 rounded-xl bg-white/60 p-3 dark:bg-slate-800/60"
          >
            <span className="shrink-0 rounded-full bg-warm-100 px-2 py-0.5 text-[10px] font-medium text-warm-700 dark:bg-slate-700 dark:text-warm-200">
              {q.category}
            </span>
            <p className="flex-1 text-sm text-slate-700 dark:text-slate-200">{q.text}</p>
            {q.isCustom && (
              <div className="flex shrink-0 gap-1">
                <button
                  onClick={() => openEdit(q.id, q.text, q.category)}
                  className="rounded-full p-1.5 text-slate-400"
                  aria-label="编辑"
                >
                  ✎
                </button>
                <button
                  onClick={() => removeQuote(q.id)}
                  className="rounded-full p-1.5 text-red-400"
                  aria-label="删除"
                >
                  ✕
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <Modal open={creating || editing != null} onClose={() => {
        setCreating(false);
        setEditing(null);
      }}>
        <h3 className="mb-3 text-lg font-bold">{editing ? '编辑语句' : '新增语句'}</h3>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          placeholder="写下一句鼓励自己的话"
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-700"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                category === c ? 'bg-warm-500 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="mt-4 flex gap-2">
          <Button variant="ghost" className="flex-1" onClick={() => {
            setCreating(false);
            setEditing(null);
          }}>
            取消
          </Button>
          <Button className="flex-1" onClick={save}>
            保存
          </Button>
        </div>
      </Modal>
    </div>
  );
}
