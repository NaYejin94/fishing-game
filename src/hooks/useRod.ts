import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getRod } from '../data/rods';
import { Rod } from '../types';

const STORAGE_KEY = 'fishing_rod_level';

export function useRod() {
  const [rodLevel, setRodLevel] = useState(1);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(val => {
      if (val) setRodLevel(parseInt(val, 10));
    });
  }, []);

  const upgradeRod = useCallback(async () => {
    setRodLevel(prev => {
      const next = Math.min(prev + 1, 5);
      AsyncStorage.setItem(STORAGE_KEY, String(next));
      return next;
    });
  }, []);

  const currentRod: Rod = getRod(rodLevel);

  return { rodLevel, currentRod, upgradeRod };
}
