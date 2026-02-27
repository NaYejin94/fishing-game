import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'fishing_coins';

export function useCoins() {
  const [coins, setCoins] = useState(0);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(val => {
      if (val) setCoins(parseInt(val, 10));
    });
  }, []);

  const addCoins = useCallback(async (amount: number) => {
    setCoins(prev => {
      const next = prev + amount;
      AsyncStorage.setItem(STORAGE_KEY, String(next));
      return next;
    });
  }, []);

  // 코인 차감 - 잔액 부족 시 false 반환
  const spendCoins = useCallback(async (amount: number): Promise<boolean> => {
    return new Promise(resolve => {
      setCoins(prev => {
        if (prev < amount) {
          resolve(false);
          return prev;
        }
        const next = prev - amount;
        AsyncStorage.setItem(STORAGE_KEY, String(next));
        resolve(true);
        return next;
      });
    });
  }, []);

  return { coins, addCoins, spendCoins };
}
