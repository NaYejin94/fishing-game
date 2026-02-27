import { useState, useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Quest, QuestType, Rarity } from '../types';

const STORAGE_KEY = 'fishing_quests';
const DATE_KEY = 'fishing_quests_date';

function todayString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function generateDailyQuests(seed: number): Quest[] {
  const quests: Quest[] = [];

  const bTarget = 3 + (seed % 3); // 3~5
  quests.push({
    id: 'q1',
    type: 'catch_rarity_above',
    description: `B급 이상 물고기 ${bTarget}마리 잡기`,
    target: bTarget,
    progress: 0,
    reward: 40,
    completed: false,
    rarity: 'B',
  });

  const comboTarget = 3 + ((seed * 3) % 3); // 3~5
  quests.push({
    id: 'q2',
    type: 'consecutive_success',
    description: `연속 타이밍 성공 ${comboTarget}번`,
    target: comboTarget,
    progress: 0,
    reward: 50,
    completed: false,
  });

  const totalTarget = 5 + ((seed * 7) % 6); // 5~10
  quests.push({
    id: 'q3',
    type: 'total_catch',
    description: `물고기 총 ${totalTarget}마리 잡기`,
    target: totalTarget,
    progress: 0,
    reward: 30,
    completed: false,
  });

  // 특별 일일 퀘스트: 최대어 3마리 낚기
  quests.push({
    id: 'q4',
    type: 'catch_maximum',
    description: `오늘의 최대어 3마리 낚기`,
    target: 3,
    progress: 0,
    reward: 100,
    completed: false,
  });

  return quests;
}

export function useQuests() {
  const [quests, setQuests] = useState<Quest[]>([]);
  // 최신 퀘스트 상태를 ref로 동기적으로 접근
  const questsRef = useRef<Quest[]>([]);

  useEffect(() => {
    questsRef.current = quests;
  }, [quests]);

  useEffect(() => {
    const init = async () => {
      const today = todayString();
      const savedDate = await AsyncStorage.getItem(DATE_KEY);
      const savedQuests = await AsyncStorage.getItem(STORAGE_KEY);

      if (savedDate === today && savedQuests) {
        const loaded = JSON.parse(savedQuests);
        setQuests(loaded);
        questsRef.current = loaded;
      } else {
        const seed = new Date().getDate() + new Date().getMonth() * 31;
        const fresh = generateDailyQuests(seed);
        setQuests(fresh);
        questsRef.current = fresh;
        await AsyncStorage.setItem(DATE_KEY, today);
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      }
    };
    init();
  }, []);

  // 낚시 성공 시 퀘스트 진행 업데이트
  // returns 보상 코인과 완료된 퀘스트 ID 목록
  const updateQuests = useCallback((
    rarity: string,
    consecutiveCombo: number,
    weight?: number
  ): { coins: number; completedIds: string[] } => {
    const current = questsRef.current;
    let totalReward = 0;
    const completedIds: string[] = [];

    const next = current.map(q => {
      if (q.completed) return q;
      let newProgress = q.progress;

      if (q.type === 'catch_rarity_above') {
        const qualifies =
          (q.rarity === 'B' && ['B', 'A', 'S'].includes(rarity)) ||
          (q.rarity === 'A' && ['A', 'S'].includes(rarity)) ||
          (q.rarity === 'S' && rarity === 'S');
        if (qualifies) newProgress += 1;
      } else if (q.type === 'consecutive_success') {
        newProgress = consecutiveCombo;
      } else if (q.type === 'total_catch') {
        newProgress += 1;
      } else if (q.type === 'catch_maximum') {
        if ((weight && weight >= 4) || ['A','S'].includes(rarity)) {
          newProgress += 1;
        }
      }

      const completed = newProgress >= q.target;
      if (completed && !q.completed) {
        totalReward += q.reward;
        completedIds.push(q.id);
      }
      return { ...q, progress: Math.min(newProgress, q.target), completed };
    });

    setQuests(next);
    questsRef.current = next;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));

    return { coins: totalReward, completedIds };
  }, []);

  const completedCount = quests.filter(q => q.completed).length;

  return { quests, updateQuests, completedCount };
}
