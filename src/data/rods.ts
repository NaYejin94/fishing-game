import { Rod } from '../types';

export const RODS: Rod[] = [
  {
    level: 1,
    name: '나무 낚싯대',
    emoji: '🪵',
    upgradeCost: 0,     // 초기 장비
    speedBonus: 0,
    greenBonus: 0,
    rarityBonus: {},
  },
  {
    level: 2,
    name: '강화 낚싯대',
    emoji: '🎣',
    upgradeCost: 50,
    speedBonus: 150,    // +150ms (느려짐 = 쉬워짐)
    greenBonus: 0.03,
    rarityBonus: {},
  },
  {
    level: 3,
    name: '은빛 낚싯대',
    emoji: '🌿',
    upgradeCost: 150,
    speedBonus: 350,
    greenBonus: 0.06,
    rarityBonus: { B: 0.05 },
  },
  {
    level: 4,
    name: '황금 낚싯대',
    emoji: '✨',
    upgradeCost: 300,
    speedBonus: 600,
    greenBonus: 0.10,
    rarityBonus: { B: 0.05, A: 0.03 },
  },
  {
    level: 5,
    name: '전설의 낚싯대',
    emoji: '🏆',
    upgradeCost: 600,
    speedBonus: 900,
    greenBonus: 0.14,
    rarityBonus: { B: 0.08, A: 0.05, S: 0.02 },
  },
];

export function getRod(level: number): Rod {
  return RODS.find(r => r.level === level) ?? RODS[0];
}
