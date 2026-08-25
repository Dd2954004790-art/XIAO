// DeepSeek AI 计划生成。原生端显式走 CapacitorHttp 原生请求（绕过 CORS），Web 开发走 Vite 代理。
import { Capacitor, CapacitorHttp } from '@capacitor/core';

export interface AIGeneratedSlot {
  startTime: string;
  endTime: string;
  task: string;
}

export interface AIGeneratedPlan {
  name: string;
  description: string;
  durationDays: number;
  skipDays: number[];
  colorIndex: number;
  slots: AIGeneratedSlot[];
}

const ENDPOINT = 'https://api.deepseek.com/chat/completions';
const MODEL = 'deepseek-chat';

const SYSTEM_PROMPT = `你是「晓」App 的自律计划生成助手。根据用户的需求与标签，生成一份可执行的每日计划。

只返回一个 JSON 对象，不要输出任何 markdown、代码块或解释文字。JSON 结构如下：
{
  "name": "计划名称（≤12 字）",
  "description": "一句话说明目标（≤30 字）",
  "durationDays": 21,
  "skipDays": [0, 6],
  "colorIndex": 0,
  "slots": [
    { "startTime": "07:00", "endTime": "07:30", "task": "晨读英语" }
  ]
}

规则：
1. durationDays 取 7 / 14 / 21 / 30 / 60 / 90 中与需求最贴合的一个整数。
2. skipDays 是跳过的星期几（0=周日 … 6=周六）；若用户说「每天」则为 []。
3. colorIndex 是 0~7 的整数，任选一个与主题氛围相符的。
4. slots 为每日时间模板，1~8 项；startTime/endTime 用 HH:mm 格式（24 小时制）；endTime 必须晚于 startTime；时间段之间不得重叠；task 简短具体（≤20 字）；按时间先后排序。`;

function clampInt(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === 'number' ? Math.round(v) : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function normalizeTime(v: unknown): string {
  const s = String(v ?? '').trim();
  const m = s.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return '';
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return '';
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

function parseJSON(text: string): unknown {
  const s = text
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/m, '')
    .trim();
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) throw new Error('AI 返回内容无法解析');
  return JSON.parse(s.slice(start, end + 1));
}

function normalize(raw: unknown): AIGeneratedPlan {
  const r = (raw ?? {}) as Record<string, unknown>;
  const rawSlots = Array.isArray(r.slots) ? r.slots : [];
  const slots: AIGeneratedSlot[] = rawSlots
    .map((s) => {
      const o = (s ?? {}) as Record<string, unknown>;
      return {
        startTime: normalizeTime(o.startTime),
        endTime: normalizeTime(o.endTime),
        task: String(o.task ?? '').trim(),
      };
    })
    .filter((s) => s.startTime && s.endTime && s.task)
    .slice(0, 8);

  const name = String(r.name ?? '').trim().slice(0, 24) || '我的自律计划';
  const description = String(r.description ?? '').trim().slice(0, 80);
  const durationDays = clampInt(r.durationDays, 1, 361, 21);
  const colorIndex = clampInt(r.colorIndex, 0, 7, 0);
  const skipDays = Array.isArray(r.skipDays)
    ? r.skipDays
        .map(Number)
        .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6)
        .filter((v, i, a) => a.indexOf(v) === i)
    : [];

  return { name, description, durationDays, skipDays, colorIndex, slots };
}

/** 调用 DeepSeek 生成计划；失败抛出 Error（信息友好） */
export async function generatePlan(
  apiKey: string,
  need: string,
  tags: string[],
): Promise<AIGeneratedPlan> {
  const userContent = `需求：${need}\n关注标签：${tags.length ? tags.join('、') : '无'}`;
  const body = {
    model: MODEL,
    temperature: 0.6,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userContent },
    ],
  };

  let text: string;
  if (Capacitor.isNativePlatform()) {
    // 原生端：显式走 CapacitorHttp 原生请求（绕过 CORS），不 patch 全局 fetch
    const res = await CapacitorHttp.request({
      url: ENDPOINT,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      data: body,
    });
    if (res.status !== 200) {
      const data = res.data as { error?: { message?: string } };
      throw new Error(data?.error?.message ?? `请求失败(${res.status})`);
    }
    text =
      (res.data as { choices?: { message?: { content?: string } }[] }).choices?.[0]?.message
        ?.content ?? '';
  } else {
    // Web 开发端：走 Vite 代理
    const res = await fetch('/api/deepseek/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      let msg = `请求失败(${res.status})`;
      try {
        const data = await res.json();
        msg = data?.error?.message ?? msg;
      } catch {
        /* ignore */
      }
      throw new Error(msg);
    }
    const data = await res.json();
    text = data?.choices?.[0]?.message?.content ?? '';
  }

  if (!text) throw new Error('AI 未返回内容');
  return normalize(parseJSON(text));
}
