import { Bait } from '../types';

export const BAITS: Bait[] = [
  {
    id: 'normal',
    name: '일반 미끼',
    emoji: '🪱',
    description: '평범한 지렁이. 기본 확률.',
    cost: 0,
    rarityBonus: {},
  },
  {
    id: 'shiny',
    name: '반짝이 미끼',
    emoji: '✨',
    description: 'B급 물고기를 유인하는 반짝이. B 확률 +10%.',
    cost: 20,
    rarityBonus: { B: 0.10 },
  },
  {
    id: 'magic',
    name: '마법 미끼',
    emoji: '💎',
    description: '전설 속 마법 미끼. A/S 확률 대폭 상승.',
    cost: 80,
    rarityBonus: { A: 0.08, S: 0.04 },
  },
];

export function getBait(id: string): Bait {
  return BAITS.find(b => b.id === id) ?? BAITS[0];
}
