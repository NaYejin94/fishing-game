import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FISH_DATA } from '../data/fish';
import { Rarity } from '../types';

const STORAGE_KEY = 'fishing_collection';

export interface CollectionEntry {
  fishId: string;
  count: number;       // 총 낚은 횟수
  firstCaughtAt: number; // timestamp
}

// 합성 시 보상 코인
const SYNTH_REWARD: Record<Rarity, number> = {
  C: 20,   // C×3 → B
  B: 60,   // B×3 → A
  A: 150,  // A×3 → S
  S: 0,    // S는 합성 불가
};

// 합성 결과 등급
const SYNTH_UP: Partial<Record<Rarity, Rarity>> = {
  C: 'B',
  B: 'A',
  A: 'S',
};

export function useCollection() {
  const [collection, setCollection] = useState<Record<string, CollectionEntry>>({});

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(val => {
      if (val) setCollection(JSON.parse(val));
    });
  }, []);

  const recordCatch = useCallback(async (fishId: string) => {
    setCollection(prev => {
      const entry = prev[fishId];
      const next: Record<string, CollectionEntry> = {
        ...prev,
        [fishId]: {
          fishId,
          count: (entry?.count ?? 0) + 1,
          firstCaughtAt: entry?.firstCaughtAt ?? Date.now(),
        },
      };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const hasCaught = useCallback(
    (fishId: string) => !!collection[fishId],
    [collection]
  );

  // 특정 물고기 count 차감 (합성에 사용)
  const decreaseCount = (
    prev: Record<string, CollectionEntry>,
    fishId: string,
    amount: number
  ): Record<string, CollectionEntry> => {
    const entry = prev[fishId];
    if (!entry) return prev;
    const newCount = entry.count - amount;
    if (newCount <= 0) {
      const { [fishId]: _, ...rest } = prev;
      return rest;
    }
    return { ...prev, [fishId]: { ...entry, count: newCount } };
  };

  // 합성: rarity 등급의 물고기 3마리 소모 → 상위 등급 랜덤 1마리 획득
  // returns { fish: 획득한 물고기, coinReward } | null (실패 시)
  const synthesize = useCallback(async (
    fishId: string
  ): Promise<{ newFishId: string; coinReward: number } | null> => {
    const fish = FISH_DATA.find(f => f.id === fishId);
    if (!fish) return null;

    const rarity = fish.rarity as Rarity;
    const nextRarity = SYNTH_UP[rarity];
    if (!nextRarity) return null; // S등급은 합성 불가

    const entry = collection[fishId];
    if (!entry || entry.count < 3) return null;

    // 상위 등급 풀에서 랜덤 선택
    const pool = FISH_DATA.filter(f => f.rarity === nextRarity);
    if (pool.length === 0) return null;
    const target = pool[Math.floor(Math.random() * pool.length)];

    setCollection(prev => {
      let next = decreaseCount(prev, fishId, 3);
      const existing = next[target.id];
      next = {
        ...next,
        [target.id]: {
          fishId: target.id,
          count: (existing?.count ?? 0) + 1,
          firstCaughtAt: existing?.firstCaughtAt ?? Date.now(),
        },
      };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });

    return { newFishId: target.id, coinReward: SYNTH_REWARD[rarity] };
  }, [collection]);

  const totalCaught = Object.keys(collection).length;

  return { collection, recordCatch, hasCaught, totalCaught, synthesize };
}
