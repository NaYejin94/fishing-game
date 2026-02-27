import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LOCATIONS, getLocation } from '../data/locations';
import { Location } from '../types';

const CURRENT_KEY = 'fishing_location_current';
const UNLOCKED_KEY = 'fishing_location_unlocked';

export function useLocation() {
  const [currentLocationId, setCurrentLocationId] = useState('pond');
  const [unlockedIds, setUnlockedIds] = useState<string[]>(['pond']);

  useEffect(() => {
    const init = async () => {
      const [cur, unlocked] = await Promise.all([
        AsyncStorage.getItem(CURRENT_KEY),
        AsyncStorage.getItem(UNLOCKED_KEY),
      ]);
      if (cur) setCurrentLocationId(cur);
      if (unlocked) setUnlockedIds(JSON.parse(unlocked));
    };
    init();
  }, []);

  const changeLocation = useCallback(async (id: string) => {
    setCurrentLocationId(id);
    await AsyncStorage.setItem(CURRENT_KEY, id);
  }, []);

  const unlockLocation = useCallback(async (id: string) => {
    setUnlockedIds(prev => {
      const next = [...new Set([...prev, id])];
      AsyncStorage.setItem(UNLOCKED_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const isUnlocked = useCallback(
    (id: string) => unlockedIds.includes(id),
    [unlockedIds]
  );

  const currentLocation: Location = getLocation(currentLocationId);

  return { currentLocation, unlockedIds, isUnlocked, changeLocation, unlockLocation };
}
