export type Rarity = 'C' | 'B' | 'A' | 'S';

export interface Fish {
  id: string;
  name: string;
  emoji: string;
  rarity: Rarity;
  description: string;
  cardColor: [string, string];
  coinReward: number;
  timingSpeed: number;
  greenZone: number;
  // 물고기 무게; 어항 수익 계산과 릴링 난이도에 활용
  weight: number;
}

export interface Rod {
  level: number;
  name: string;
  emoji: string;
  upgradeCost: number;
  speedBonus: number;
  greenBonus: number;
  rarityBonus: Record<string, number>;
}

export interface Bait {
  id: string;
  name: string;
  emoji: string;
  description: string;
  cost: number;
  rarityBonus: Record<string, number>;
}

export type WeatherType = 'sunny' | 'cloudy' | 'rainy' | 'storm';

export interface Weather {
  type: WeatherType;
  emoji: string;
  label: string;
  rarityBonus: Record<string, number>;
  waitTimeMultiplier: number;
  biteWindowBonus: number;
}

export type QuestType =
  | 'catch_rarity_above'
  | 'consecutive_success'
  | 'total_catch'
  | 'first_rarity'
  | 'catch_maximum'; // 오늘의 최대어 3마리 낚기

export interface Quest {
  id: string;
  type: QuestType;
  description: string;
  target: number;
  progress: number;
  reward: number;
  completed: boolean;
  rarity?: Rarity;
}

// 낚시터 장소
export interface Location {
  id: string;
  name: string;
  emoji: string;
  description: string;
  bgColors: [string, string, string];
  unlockCost: number;
  fishIds: string[];
  rarityBonus: Record<string, number>;
}

// 어항 슬롯
export interface AquariumSlot {
  fishId: string;
  placedAt: number;
  weight: number; // 실제로 어항에 넣은 물고기 무게
}

// 이벤트
export type EventType = 'golden_time' | 'legendary_aura' | 'fish_frenzy';

export interface ActiveEvent {
  type: EventType;
  label: string;
  emoji: string;
  remainingCasts: number;
  coinsMultiplier: number;
  rarityBonus: Record<string, number>;
  waitTimeMultiplier: number;
}
