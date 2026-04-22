import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AquariumSlot } from '../types';
import { FISH_DATA } from '../data/fish';
import * as Notifications from 'expo-notifications';

// configure handler so notifications show while app in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: false, shouldSetBadge: false }),
});

const SLOTS_KEY = 'fishing_aquarium_slots';
const LAST_COLLECTED_KEY = 'fishing_aquarium_collected';

export const MAX_AQUARIUM_SLOTS = 6;
// 슬롯 1개당 30분마다 1코인 지급
const COLLECT_INTERVAL_MS = 30 * 60 * 1000;

export function useAquarium() {
  const [slots, setSlots] = useState<(AquariumSlot | null)[]>(
    Array(MAX_AQUARIUM_SLOTS).fill(null)
  );
  const [pendingCoins, setPendingCoins] = useState(0);
  const [lastCollected, setLastCollected] = useState(Date.now());

  const [lastClean, setLastClean] = useState(Date.now());
  const [lastFeed, setLastFeed] = useState(Date.now());
  const [needsClean, setNeedsClean] = useState(false);
  const [needsFeed, setNeedsFeed] = useState(false);

  const MAINT_INTERVAL_MS = 12 * 60 * 60 * 1000;

  useEffect(() => {
    const init = async () => {
      // request permissions for notifications
      const { status } = await Notifications.requestPermissionsAsync();
      // load stored data
      const [slotsRaw, collectedRaw, cleanRaw, feedRaw] = await Promise.all([
        AsyncStorage.getItem(SLOTS_KEY),
        AsyncStorage.getItem(LAST_COLLECTED_KEY),
        AsyncStorage.getItem('aquarium_last_clean'),
        AsyncStorage.getItem('aquarium_last_feed'),
      ]);
      let parsedSlots: (AquariumSlot | null)[] = slotsRaw
        ? JSON.parse(slotsRaw)
        : Array(MAX_AQUARIUM_SLOTS).fill(null);
      
      // 마이그레이션: weight 필드 채우기
      parsedSlots = parsedSlots.map(slot => {
        if (!slot) return null;
        if (slot.weight === undefined) {
          const fishDef = FISH_DATA.find(f => f.id === slot.fishId);
          slot.weight = fishDef?.weight ?? 1;
        }
        return slot;
      });
      const lastTime = collectedRaw ? parseInt(collectedRaw, 10) : Date.now();
      const cleanTime = cleanRaw ? parseInt(cleanRaw, 10) : Date.now();
      const feedTime = feedRaw ? parseInt(feedRaw, 10) : Date.now();

      setSlots(parsedSlots);
      setLastCollected(lastTime);
      setLastClean(cleanTime);
      setLastFeed(feedTime);

      const fishCount = parsedSlots.filter(s => s !== null).length;
      const intervals = Math.floor((Date.now() - lastTime) / COLLECT_INTERVAL_MS);
      setPendingCoins(intervals * fishCount);

      // maintenance flags
      const now = Date.now();
      setNeedsClean(now - cleanTime > MAINT_INTERVAL_MS);
      setNeedsFeed(now - feedTime > MAINT_INTERVAL_MS);

      // schedule next harvest reminder
      scheduleNextNotification(now, parsedSlots);
    };
    init();
  }, []);

  // weight 인자를 추가: 잡았을 때의 무게
  const addFish = useCallback(async (fishId: string, weight: number): Promise<boolean> => {
    let added = false;
    let newSlots: (AquariumSlot | null)[] = [];
    setSlots(prev => {
      const emptyIdx = prev.findIndex(s => s === null);
      if (emptyIdx === -1) { added = false; return prev; }
      const next = [...prev];
      next[emptyIdx] = { fishId, placedAt: Date.now(), weight };
      AsyncStorage.setItem(SLOTS_KEY, JSON.stringify(next));
      added = true;
      newSlots = next;
      return next;
    });
    await new Promise(r => setTimeout(r, 0));
    if (added) {
      scheduleNextNotification(Date.now(), newSlots);
    }
    return added;
  }, []);

  const removeFish = useCallback(async (slotIndex: number): Promise<string | null> => {
    const slot = slots[slotIndex];
    if (!slot) return null;
    setSlots(prev => {
      const next = [...prev];
      next[slotIndex] = null;
      AsyncStorage.setItem(SLOTS_KEY, JSON.stringify(next));
      return next;
    });
    return slot.fishId;
  }, [slots]);

  const collectCoins = useCallback(async (): Promise<number> => {
    const now = Date.now();
    const intervals = Math.floor((now - lastCollected) / COLLECT_INTERVAL_MS);
    let earned = 0;
    if (intervals > 0) {
      slots.forEach(slot => {
        if (!slot) return;
        const fish = FISH_DATA.find(f => f.id === slot.fishId);
        if (!fish) return;
        const w = slot.weight ?? fish.weight;
        const gradeMult = fish.rarity === 'B' ? 1.5 : fish.rarity === 'A' ? 2 : fish.rarity === 'S' ? 3 : 1;
        earned += intervals * w * gradeMult;
      });
      // 유지 보수 미이행 시 효율 감소
      if (now - lastClean > MAINT_INTERVAL_MS || now - lastFeed > MAINT_INTERVAL_MS) {
        earned *= 0.5;
      }
    }
    setLastCollected(now);
    setPendingCoins(0);
    await AsyncStorage.setItem(LAST_COLLECTED_KEY, String(now));
    // after collecting schedule reminder again
    scheduleNextNotification(now, slots);
    return Math.floor(earned);
  }, [slots, lastCollected, lastClean, lastFeed]);

  const refreshPending = useCallback(() => {
    const now = Date.now();
    // maintenance flags 업데이트
    setNeedsClean(now - lastClean > MAINT_INTERVAL_MS);
    setNeedsFeed(now - lastFeed > MAINT_INTERVAL_MS);

    const intervals = Math.floor((now - lastCollected) / COLLECT_INTERVAL_MS);
    let pending = 0;
    if (intervals > 0) {
      slots.forEach(slot => {
        if (!slot) return;
        const fish = FISH_DATA.find(f => f.id === slot.fishId);
        if (!fish) return;
        const w = slot.weight ?? fish.weight;
        const gradeMult = fish.rarity === 'B' ? 1.5 : fish.rarity === 'A' ? 2 : fish.rarity === 'S' ? 3 : 1;
        pending += intervals * w * gradeMult;
      });
      if (now - lastClean > MAINT_INTERVAL_MS || now - lastFeed > MAINT_INTERVAL_MS) {
        pending *= 0.5;
      }
    }
    setPendingCoins(Math.floor(pending));
  }, [slots, lastCollected, lastClean, lastFeed]);

  const cleanWater = useCallback(async () => {
    const now = Date.now();
    setLastClean(now);
    setNeedsClean(false);
    await AsyncStorage.setItem('aquarium_last_clean', String(now));
  }, []);

  const feedFish = useCallback(async () => {
    const now = Date.now();
    setLastFeed(now);
    setNeedsFeed(false);
    await AsyncStorage.setItem('aquarium_last_feed', String(now));
  }, []);

  // helper to calculate and schedule notification
  const scheduleNextNotification = async (now: number, slotArr: (AquariumSlot | null)[]) => {
    // cancel previous
    await Notifications.cancelAllScheduledNotificationsAsync();
    const fishCount = slotArr.filter(s => s !== null).length;
    if (fishCount === 0) return;
    const nextTime = now + COLLECT_INTERVAL_MS;
    await Notifications.scheduleNotificationAsync({
      content: { title: '어항 수확 가능!', body: '어항에 코인이 쌓였습니다. 수확하세요!', sound: false },
      trigger: { date: new Date(nextTime) },
    });
  };

  return { slots, pendingCoins, addFish, removeFish, collectCoins, refreshPending, needsClean, needsFeed, cleanWater, feedFish };
}
