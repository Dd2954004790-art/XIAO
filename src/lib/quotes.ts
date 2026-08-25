// 内置励志语句库（30+ 条，按场景分类）。
import type { Quote, QuoteCategory } from '@/types';

interface SeedQuote {
  text: string;
  category: QuoteCategory;
}

const seed: SeedQuote[] = [
  // 早起
  { text: '每一个清晨，都是重新开始的最好时刻。', category: '早起' },
  { text: '早起的人，已经赢在了时间的前面。', category: '早起' },
  { text: '叫醒你的不是闹钟，而是对今天的期待。', category: '早起' },
  { text: '一日之计在于晨，晨起的每一步都算数。', category: '早起' },
  { text: '清晨的第一缕光，只留给愿意睁开眼睛的人。', category: '早起' },
  // 学习
  { text: '学习是抵御平庸最锋利的武器。', category: '学习' },
  { text: '每天进步一点点，一年后你会感谢现在的自己。', category: '学习' },
  { text: '知识不会辜负每一个认真对待它的人。', category: '学习' },
  { text: '今天的积累，是明天从容的底气。', category: '学习' },
  { text: '真正的成长，源于日复一日的坚持输入。', category: '学习' },
  // 运动
  { text: '身体是灵魂的容器，动起来才能装下更大的世界。', category: '运动' },
  { text: '汗水不会骗人，每一滴都在雕刻更好的你。', category: '运动' },
  { text: '坚持运动的人，连时间都更偏爱。', category: '运动' },
  { text: '每一次气喘吁吁，都是身体在悄悄变强。', category: '运动' },
  { text: '自律给你自由，从今天的运动开始。', category: '运动' },
  // 专注
  { text: '专注，是这个时代最稀缺的能力。', category: '专注' },
  { text: '一次只做一件事，把这件事做到极致。', category: '专注' },
  { text: '心无旁骛，方能致远。', category: '专注' },
  { text: '把手机放下，把心收回来。', category: '专注' },
  { text: '深度专注一小时，胜过心不在焉一整天。', category: '专注' },
  // 坚持
  { text: '不是看到了希望才坚持，而是坚持了才看到希望。', category: '坚持' },
  { text: '坚持，是平凡人最不平凡的品质。', category: '坚持' },
  { text: '最慢的步伐不是跬步，而是徘徊；最快的脚步不是冲刺，而是坚持。', category: '坚持' },
  { text: '成功往往藏在再坚持一下的努力之中。', category: '坚持' },
  { text: '滴水穿石，不是力量大，而是功夫深。', category: '坚持' },
  // 休息
  { text: '会休息的人，才能走得更远。', category: '休息' },
  { text: '张弛有度，才是长久之道。', category: '休息' },
  { text: '给自己一点喘息，是为了下一次更好的出发。', category: '休息' },
  // 通用
  { text: '种一棵树最好的时间是十年前，其次是现在。', category: '通用' },
  { text: '你只管努力，剩下的交给时间。', category: '通用' },
  { text: '每一个不曾起舞的日子，都是对生命的辜负。', category: '通用' },
  { text: '今天，也要成为更好的自己。', category: '通用' },
];

/** 生成带 id 的内置语句 */
export function builtinQuotes(): Quote[] {
  return seed.map((q, i) => ({
    id: `builtin-${i + 1}`,
    text: q.text,
    category: q.category,
    isCustom: false,
  }));
}
