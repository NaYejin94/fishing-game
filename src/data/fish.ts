import { Fish, Rod, Bait, Weather } from '../types';

export const FISH_DATA: Fish[] = [
  // ─── C 등급 ───────────────────────────────────────────
  {
    id: 'star_minnow',
    name: '별빛 피라미',
    emoji: '🐟',
    rarity: 'C',
    description: '낮에는 평범한 피라미지만 달빛 아래선 은하수처럼 반짝인다. 근데 지금 낮이잖아.',
    cardColor: ['#4a90d9', '#a8d4f5'],
    coinReward: 5,
    timingSpeed: 1800,
    greenZone: 0.40,
    weight: 1.0,
  },
  {
    id: 'dream_crucian',
    name: '꿈꾸는 붕어',
    emoji: '🐡',
    rarity: 'C',
    description: '항상 몽롱한 눈빛으로 멍을 때린다. 사실 물속 철학자라는 소문이 있는데 진위는 불명.',
    cardColor: ['#c084fc', '#e9d5ff'],
    coinReward: 8,
    timingSpeed: 1700,
    greenZone: 0.38,
    weight: 1.2,
  },
  {
    id: 'fairy_loach',
    name: '요정 미꾸라지',
    emoji: '🌿',
    rarity: 'C',
    description: '진흙 속에 사는데 왜 요정이냐고? 그 미끌미끌하게 빠져나가는 솜씨가 요정이 아니면 설명이 안 된다.',
    cardColor: ['#34d399', '#a7f3d0'],
    coinReward: 10,
    timingSpeed: 1600,
    greenZone: 0.36,
    weight: 1.4,
  },

  // ─── B 등급 ───────────────────────────────────────────
  {
    id: 'moon_bass',
    name: '달빛 배스',
    emoji: '🌙',
    rarity: 'B',
    description: '보름달 밤에만 물 위로 뛰어오른다고 한다. 달빛 에너지를 충전 중이라 평소엔 좀 예민하다.',
    cardColor: ['#1e3a5f', '#60a5fa'],
    coinReward: 20,
    timingSpeed: 1400,
    greenZone: 0.32,
    weight: 2.0,
  },
  {
    id: 'rainbow_trout',
    name: '무지개 송어',
    emoji: '🌈',
    rarity: 'B',
    description: '헤엄칠 때마다 뒤로 무지개가 생긴다. 본인은 전혀 모르는 것 같다. 그냥 수줍게 헤엄친다.',
    cardColor: ['#f472b6', '#c084fc'],
    coinReward: 25,
    timingSpeed: 1350,
    greenZone: 0.30,
    weight: 2.3,
  },
  {
    id: 'princess_koi',
    name: '비단잉어 공주',
    emoji: '👑',
    rarity: 'B',
    description: '물속 귀족 가문 출신. 낚이면 굉장히 우아하게 화낸다. 아주 품위 있게.',
    cardColor: ['#f59e0b', '#fde68a'],
    coinReward: 30,
    timingSpeed: 1300,
    greenZone: 0.28,
    weight: 2.6,
  },

  // ─── A 등급 ───────────────────────────────────────────
  {
    id: 'aurora_salmon',
    name: '오로라 연어',
    emoji: '🌌',
    rarity: 'A',
    description: '북극 오로라의 기운을 받아 태어났다. 헤엄칠 때 빛의 잔상이 남아 물속에 궤적이 그려진다.',
    cardColor: ['#6366f1', '#06b6d4'],
    coinReward: 60,
    timingSpeed: 1100,
    greenZone: 0.24,
    weight: 3.5,
  },
  {
    id: 'deep_dragon',
    name: '심해 드래곤',
    emoji: '🐉',
    rarity: 'A',
    description: '뱀장어가 너무 오래 살면 된다는 전설의 물고기. 추정 나이 1,000살. 허리가 좀 아프다고 한다.',
    cardColor: ['#1e1b4b', '#7c3aed'],
    coinReward: 70,
    timingSpeed: 1050,
    greenZone: 0.22,
    weight: 3.8,
  },

  // ─── S 등급 ───────────────────────────────────────────
  {
    id: 'golden_dragon_king',
    name: '황금 용왕',
    emoji: '🏆',
    rarity: 'S',
    description: '물속 왕국의 지배자. 낚인 게 아니라 친히 낚싯바늘을 물어준 거라고 한다. 본인이 원한 거라고.',
    cardColor: ['#d97706', '#fbbf24'],
    coinReward: 150,
    timingSpeed: 800,
    greenZone: 0.18,
    weight: 5.0,
  },
  {
    id: 'star_spirit',
    name: '별의 정령',
    emoji: '💫',
    rarity: 'S',
    description: '별똥별이 연못에 빠져 물고기가 됐다. 가끔 밤하늘이 그립다는 표정을 짓는다. 낚지 말아야 할 것 같지만... 낚는다.',
    cardColor: ['#0f172a', '#818cf8'],
    coinReward: 200,
    timingSpeed: 750,
    greenZone: 0.15,
    weight: 6.0,
  },
  {
    id: 'moonlight_carp',
    name: '월광어',
    emoji: '🌕',
    rarity: 'S',
    description: '밤 10시부터 새벽 2시 사이에만 모습을 드러내는 신비한 물고기. 몸에서 은은한 빛이 뿜어난다.',
    cardColor: ['#2c3e50', '#ecf0f1'],
    coinReward: 250,
    timingSpeed: 700,
    greenZone: 0.12,
    weight: 7.0,
  },
];

export const BASE_RARITY_WEIGHTS: Record<string, number> = {
  C: 0.55,
  B: 0.30,
  A: 0.12,
  S: 0.03,
};

export function pickRandomFish(
  rod?: Partial<Rod>,
  weather?: Partial<Weather>,
  bait?: Partial<Bait>,
  fishPool?: string[],     // 낚시터별 물고기 풀
  extraRarityBonus?: Record<string, number>  // 이벤트 보너스
): Fish {
  const bonuses: Record<string, number> = {};
  const addBonus = (src?: Record<string, number>) => {
    if (!src) return;
    for (const [k, v] of Object.entries(src)) {
      bonuses[k] = (bonuses[k] ?? 0) + v;
    }
  };
  addBonus(rod?.rarityBonus);
  addBonus(weather?.rarityBonus);
  addBonus(bait?.rarityBonus);
  addBonus(extraRarityBonus);

  const weights: Record<string, number> = {
    C: Math.max(0.01, BASE_RARITY_WEIGHTS.C - (bonuses.B ?? 0) - (bonuses.A ?? 0) - (bonuses.S ?? 0)),
    B: Math.min(0.90, BASE_RARITY_WEIGHTS.B + (bonuses.B ?? 0)),
    A: Math.min(0.40, BASE_RARITY_WEIGHTS.A + (bonuses.A ?? 0)),
    S: Math.min(0.20, BASE_RARITY_WEIGHTS.S + (bonuses.S ?? 0)),
  };

  const total = weights.C + weights.B + weights.A + weights.S;
  const norm = {
    C: weights.C / total,
    B: weights.B / total,
    A: weights.A / total,
    S: weights.S / total,
  };

  const rand = Math.random();
  let rarity: string;
  if (rand < norm.C) rarity = 'C';
  else if (rand < norm.C + norm.B) rarity = 'B';
  else if (rand < norm.C + norm.B + norm.A) rarity = 'A';
  else rarity = 'S';

  // 낚시터 풀 적용
  let pool = FISH_DATA.filter(f => f.rarity === rarity);
  if (fishPool && fishPool.length > 0) {
    const filtered = pool.filter(f => fishPool.includes(f.id));
    if (filtered.length > 0) pool = filtered;
  }

  // 야간 월광어 이벤트
  const hour = new Date().getHours();
  const isNight = hour >= 22 || hour < 2;
  if (isNight && Math.random() < 0.15) {
    const moon = FISH_DATA.find(f => f.id === 'moonlight_carp');
    if (moon) {
      const variation = 0.2;
      const randFactor = 1 + (Math.random() * 2 - 1) * variation;
      return { ...moon, weight: Math.max(0.1, moon.weight * randFactor) };
    }
  }

  // 무게는 등급별 고정치에 ±20% 범위 랜덤 추가
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  const variation = 0.2; // 20%
  const randFactor = 1 + (Math.random() * 2 - 1) * variation;
  return { ...chosen, weight: Math.max(0.1, chosen.weight * randFactor) };
}
