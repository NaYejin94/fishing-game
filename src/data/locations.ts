import { Location } from '../types';

export const LOCATIONS: Location[] = [
  {
    id: 'pond',
    name: '신비한 연못',
    emoji: '🌿',
    description: '맑고 잔잔한 연못. 입문자에게 좋은 곳.',
    bgColors: ['#0a1628', '#0d2137', '#0a1628'],
    unlockCost: 0,
    fishIds: ['star_minnow', 'dream_crucian', 'fairy_loach', 'moon_bass', 'rainbow_trout'],
    rarityBonus: {},
  },
  {
    id: 'river',
    name: '황금 강',
    emoji: '🌊',
    description: '물살이 빠른 강. B/A급 물고기가 많이 서식.',
    bgColors: ['#081a10', '#0d2a18', '#081a10'],
    unlockCost: 200,
    fishIds: ['moon_bass', 'rainbow_trout', 'princess_koi', 'aurora_salmon', 'deep_dragon'],
    rarityBonus: { B: 0.05, A: 0.03 },
  },
  {
    id: 'ocean',
    name: '심해 바다',
    emoji: '🌌',
    description: '끝없는 심해. 전설의 물고기가 기다린다.',
    bgColors: ['#060614', '#0a0a22', '#060614'],
    unlockCost: 500,
    fishIds: ['aurora_salmon', 'deep_dragon', 'golden_dragon_king', 'star_spirit'],
    rarityBonus: { A: 0.05, S: 0.03 },
  },
];

export function getLocation(id: string): Location {
  return LOCATIONS.find(l => l.id === id) ?? LOCATIONS[0];
}
