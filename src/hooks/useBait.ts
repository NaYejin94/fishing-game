import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'fishing_bait_stock';

// 미끼 재고: { shiny: N, magic: N } (normal은 무제한이므로 저장 불필요)
type BaitStock = { shiny: number; magic: number };

export function useBait() {
  const [stock, setStock] = useState<BaitStock>({ shiny: 0, magic: 0 });
  const [selectedBait, setSelectedBait] = useState<string>('normal');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(val => {
      if (val) setStock(JSON.parse(val));
    });
  }, []);

  const addBait = useCallback(async (baitId: 'shiny' | 'magic', qty: number = 1) => {
    setStock(prev => {
      const next = { ...prev, [baitId]: prev[baitId] + qty };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  // 미끼 1개 소모. 재고 없으면 false 반환
  const consumeBait = useCallback(async (baitId: string): Promise<boolean> => {
    if (baitId === 'normal') return true;
    const key = baitId as 'shiny' | 'magic';
    return new Promise(resolve => {
      setStock(prev => {
        if (prev[key] <= 0) {
          resolve(false);
          return prev;
        }
        const next = { ...prev, [key]: prev[key] - 1 };
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        resolve(true);
        return next;
      });
    });
  }, []);

  const getStock = useCallback((baitId: string): number => {
    if (baitId === 'normal') return Infinity;
    return stock[baitId as 'shiny' | 'magic'] ?? 0;
  }, [stock]);

  return { stock, selectedBait, setSelectedBait, addBait, consumeBait, getStock };
}
