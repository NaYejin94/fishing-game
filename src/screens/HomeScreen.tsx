import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  Modal,
  Alert,
  ImageBackground,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Fish, ActiveEvent } from '../types';
import { pickRandomFish } from '../data/fish';
import { BAITS } from '../data/baits';
import { LOCATIONS } from '../data/locations';
import { useCoins } from '../hooks/useCoins';
import { useCollection } from '../hooks/useCollection';
import { useRod } from '../hooks/useRod';
import { useBait } from '../hooks/useBait';
import { useWeather } from '../hooks/useWeather';
import { useQuests } from '../hooks/useQuests';
import { useLocation } from '../hooks/useLocation';
import { FISH_IMAGES, LOCATION_BG } from '../data/images';

const { width: SCREEN_W } = Dimensions.get('window');
const BAR_WIDTH = SCREEN_W - 80;

type GameState = 'idle' | 'waiting' | 'bite' | 'timing' | 'reeling' | 'result';

interface CatchResult {
  fish: Fish;
  success: boolean;
  isNew: boolean;
  earnedCoins: number;
  combo: number;
  questReward: number;
}

const RARITY_LABEL: Record<string, string> = { C: '흔함', B: '보통', A: '희귀', S: '전설' };
const RARITY_COLOR: Record<string, string> = { C: '#95a5a6', B: '#27ae60', A: '#8e44ad', S: '#f39c12' };

// 릴링 설정 (등급별)
const REEL_CONFIG: Record<string, { struggleAmt: number; struggleInterval: number; timeLimit: number }> = {
  C: { struggleAmt: 10, struggleInterval: 5000, timeLimit: 12000 },
  B: { struggleAmt: 20, struggleInterval: 4000, timeLimit: 14000 },
  A: { struggleAmt: 28, struggleInterval: 3000, timeLimit: 16000 },
  S: { struggleAmt: 36, struggleInterval: 2500, timeLimit: 20000 },
};

// 이벤트 정의
const EVENT_POOL: ActiveEvent[] = [
  {
    type: 'golden_time',
    label: '황금 타임!',
    emoji: '✨',
    remainingCasts: 3,
    coinsMultiplier: 3,
    rarityBonus: {},
    waitTimeMultiplier: 1.0,
  },
  {
    type: 'legendary_aura',
    label: '전설의 기운',
    emoji: '🌟',
    remainingCasts: 2,
    coinsMultiplier: 1,
    rarityBonus: { S: 0.10, A: 0.05 },
    waitTimeMultiplier: 1.0,
  },
  {
    type: 'fish_frenzy',
    label: '물고기 폭풍!',
    emoji: '🌊',
    remainingCasts: 4,
    coinsMultiplier: 1,
    rarityBonus: {},
    waitTimeMultiplier: 0.2,
  },
];

function getComboMultiplier(combo: number): number {
  if (combo >= 4) return 3.0;
  if (combo === 3) return 2.0;
  if (combo === 2) return 1.5;
  return 1.0;
}

export default function HomeScreen() {
  const [gameState, setGameState] = useState<GameState>('idle');
  const [result, setResult] = useState<CatchResult | null>(null);
  const [biteMessage, setBiteMessage] = useState('');
  const [combo, setCombo] = useState(0);

  // parallax background animation
  const parallaxAnim = useRef(new Animated.Value(0)).current;

  // ripple effect
  const [showRipple, setShowRipple] = useState(false);
  const rippleAnim = useRef(new Animated.Value(0)).current;

  // success particles
  const [particles, setParticles] = useState<Array<{
    id: number;
    color: string;
    animX: Animated.Value;
    animY: Animated.Value;
    animOp: Animated.Value;
  }>>([]);
  const particleIdRef = useRef(0);
  const comboRef = useRef(0);

  // 릴링 상태
  const [reelingGauge, setReelingGauge] = useState(20);
  const reelingGaugeRef = useRef(20);
  const reelingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reelingStruggleRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [struggleFlash, setStruggleFlash] = useState(false);

  // 새로운 텐션 게이지 / 스위트존
  const [isHolding, setIsHolding] = useState(false);
  const [fishHealth, setFishHealth] = useState(0);
  const [sweetZone, setSweetZone] = useState<{start: number; end: number}>({ start: 0, end: 0 });
  const [reverseMode, setReverseMode] = useState(false);
  const zoneMoveRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reverseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 이벤트
  const [activeEvent, setActiveEvent] = useState<ActiveEvent | null>(null);

  // 낚시터 모달
  const [showLocationModal, setShowLocationModal] = useState(false);

  // 애니메이션
  const indicatorAnim = useRef(new Animated.Value(0)).current;
  const indicatorDir = useRef(1);
  const animRef = useRef<Animated.CompositeAnimation | null>(null);
  const waitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const biteWindowRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentFishRef = useRef<Fish | null>(null);

  const { coins, addCoins, spendCoins } = useCoins();
  const { recordCatch, hasCaught } = useCollection();
  const { currentRod } = useRod();
  const { selectedBait, setSelectedBait, consumeBait, getStock } = useBait();
  const { weather } = useWeather();
  const { updateQuests } = useQuests();
  const { currentLocation, isUnlocked, changeLocation, unlockLocation } = useLocation();

  useEffect(() => { comboRef.current = combo; }, [combo]);

  // parallax oscillation
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(parallaxAnim, { toValue: 1, duration: 8000, useNativeDriver: true }),
        Animated.timing(parallaxAnim, { toValue: 0, duration: 8000, useNativeDriver: true }),
      ])
    ).start();
  }, [parallaxAnim]);

  // ripple on bite
  useEffect(() => {
    if (gameState === 'bite') {
      setShowRipple(true);
      rippleAnim.setValue(0);
      Animated.timing(rippleAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start(() => {
        setShowRipple(false);
      });
      Haptics.selectionAsync();
    }
  }, [gameState]);

  const spawnParticles = (color: string) => {
    const newParticles: typeof particles = [];
    Array.from({ length: 12 }).forEach(() => {
      const id = particleIdRef.current++;
      const angle = Math.random() * Math.PI * 2;
      const dist = 30 + Math.random() * 20;
      const animX = new Animated.Value(0);
      const animY = new Animated.Value(0);
      const animOp = new Animated.Value(1);
      newParticles.push({ id, color, animX, animY, animOp });
      Animated.parallel([
        Animated.timing(animX, { toValue: Math.cos(angle) * dist, duration: 500, useNativeDriver: true }),
        Animated.timing(animY, { toValue: Math.sin(angle) * dist, duration: 500, useNativeDriver: true }),
        Animated.timing(animOp, { toValue: 0, duration: 500, useNativeDriver: true }),
      ]).start();
    });
    setParticles(newParticles);
    setTimeout(() => setParticles([]), 600);
  };

  // ─── 타이밍 바 ────────────────────────────────────────
  const startTimingBar = useCallback((fish: Fish) => {
    indicatorAnim.setValue(0);
    indicatorDir.current = 1;
    const speed = Math.max(500, fish.timingSpeed - currentRod.speedBonus);
    const sweep = () => {
      const toValue = indicatorDir.current === 1 ? 1 : 0;
      animRef.current = Animated.timing(indicatorAnim, {
        toValue, duration: speed, useNativeDriver: false,
      });
      animRef.current.start(({ finished }) => {
        if (finished) { indicatorDir.current *= -1; sweep(); }
      });
    };
    sweep();
  }, [indicatorAnim, currentRod.speedBonus]);

  const stopTimingBar = useCallback(() => { animRef.current?.stop(); }, []);

  // ─── 릴링 ────────────────────────────────────────────
  const stopReeling = useCallback(() => {
    if (reelingTimerRef.current) clearTimeout(reelingTimerRef.current);
    if (reelingStruggleRef.current) clearTimeout(reelingStruggleRef.current);
    if (zoneMoveRef.current) clearInterval(zoneMoveRef.current);
    if (reverseTimerRef.current) clearTimeout(reverseTimerRef.current);
    reelingTimerRef.current = null;
    reelingStruggleRef.current = null;
    zoneMoveRef.current = null;
    reverseTimerRef.current = null;
    setIsHolding(false);
    setReverseMode(false);
  }, []);

  const handleReelingResult = useCallback(async (caught: boolean) => {
    stopReeling();
    const fish = currentFishRef.current!;
    currentFishRef.current = null;

    let earnedCoins = 0;
    let newCombo = 0;
    let questReward = 0;

    if (caught) {
      spawnParticles(RARITY_COLOR[fish.rarity]);
      newCombo = comboRef.current + 1;
      const multiplier = getComboMultiplier(newCombo);
      const eventMultiplier = activeEvent?.coinsMultiplier ?? 1;
      earnedCoins = Math.round(fish.coinReward * multiplier * eventMultiplier);

      await recordCatch(fish.id);
      await addCoins(earnedCoins);

      const qres = updateQuests(fish.rarity, newCombo, fish.weight);
      questReward = qres.coins;
      if (questReward > 0) await addCoins(questReward);
      if (qres.completedIds.includes('q4')) {
        Alert.alert('🎁 한정판 장식물 획득!', '오늘의 최대어 3마리를 달성하여 특별 장식물을 받았습니다.');
      }

      setCombo(newCombo);
      comboRef.current = newCombo;

      // 이벤트 소모
      if (activeEvent) {
        const remaining = activeEvent.remainingCasts - 1;
        if (remaining <= 0) setActiveEvent(null);
        else setActiveEvent({ ...activeEvent, remainingCasts: remaining });
      }
    } else {
      setCombo(0);
      comboRef.current = 0;
    }

    const isNew = !hasCaught(fish.id);
    setResult({ fish, success: caught, isNew, earnedCoins, combo: newCombo, questReward });
    setGameState('result');
  }, [stopReeling, activeEvent, comboRef, recordCatch, addCoins, updateQuests, hasCaught]);

  const startReeling = useCallback((fish: Fish) => {
    const cfg = REEL_CONFIG[fish.rarity] ?? REEL_CONFIG.C;
    reelingGaugeRef.current = 20;
    setReelingGauge(20);

    // 물고기 체력 설정 (무게 또는 등급에 비례)
    const initialHealth = Math.round(fish.weight * 20 + 50);
    setFishHealth(initialHealth);

    // 스위트존 초기값
    let zoneWidth = 30; // 기본 폭
    if (fish.rarity === 'A') zoneWidth = 25;
    else if (fish.rarity === 'S') zoneWidth = 20;
    const center = 50;
    setSweetZone({ start: center - zoneWidth / 2, end: center + zoneWidth / 2 });

    // 등급별 행동
    if (fish.rarity === 'A' || fish.rarity === 'S') {
      // zone을 좌우로 움직이기
      let direction = 1;
      zoneMoveRef.current = setInterval(() => {
        setSweetZone(prev => {
          let c = (prev.start + prev.end) / 2;
          c += direction * 1.5; // 이동 속도
          if (c < zoneWidth / 2) { c = zoneWidth / 2; direction = 1; }
          if (c > 100 - zoneWidth / 2) { c = 100 - zoneWidth / 2; direction = -1; }
          return { start: c - zoneWidth / 2, end: c + zoneWidth / 2 };
        });
      }, fish.rarity === 'S' ? 40 : 80);
    }

    if (fish.rarity === 'S') {
      const scheduleReverse = () => {
        reverseTimerRef.current = setTimeout(() => {
          setReverseMode(r => !r);
          scheduleReverse();
        }, 3000 + Math.random() * 4000);
      };
      scheduleReverse();
    }

    // 시간 제한
    reelingTimerRef.current = setTimeout(() => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      handleReelingResult(false);
    }, cfg.timeLimit);

    // 물고기 저항 (반복 스케줄)
    const scheduleStruggle = () => {
      reelingStruggleRef.current = setTimeout(() => {
        if (currentFishRef.current === null) return;
        const next = Math.max(0, reelingGaugeRef.current - cfg.struggleAmt);
        reelingGaugeRef.current = next;
        setReelingGauge(next);
        setStruggleFlash(true);
        setTimeout(() => setStruggleFlash(false), 300);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        scheduleStruggle();
      }, cfg.struggleInterval);
    };
    scheduleStruggle();
  }, [handleReelingResult]);

  // 더 이상 개별 탭으로 릴링하지 않고 홀드/릴리즈로 조작
  const handleReelingTap = useCallback(() => {
    // 유지하되 사용할 일 없을 수도 있음
  }, []);

  // 릴링 진행 중 게이지 업데이트 (홀드/릴리즈 물리)
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (gameState === 'reeling') {
      interval = setInterval(() => {
        // gauge 상승/하강
        const delta = isHolding ? 2 : -1;
        let next = reelingGaugeRef.current + delta;
        next = Math.max(0, Math.min(100, next));
        reelingGaugeRef.current = next;
        setReelingGauge(next);

        if (next <= 0) {
          handleReelingResult(false);
          return;
        }

        // sweet zone 검사
        const inZone = next >= sweetZone.start && next <= sweetZone.end;
        const successZone = reverseMode ? !inZone : inZone;
        if (successZone && currentFishRef.current) {
          setFishHealth(h => {
            if (h <= 1) {
              handleReelingResult(true);
              return 0;
            }
            return h - 1;
          });
        }
      }, 50);
    }
    return () => { if (interval) clearInterval(interval); };
  }, [gameState, isHolding, sweetZone, reverseMode, handleReelingResult]);

  // ─── 이벤트 트리거 ───────────────────────────────────
  const tryTriggerEvent = useCallback(() => {
    if (activeEvent) return; // 이벤트 중 재발동 없음
    if (Math.random() < 0.18) {
      const event = EVENT_POOL[Math.floor(Math.random() * EVENT_POOL.length)];
      setActiveEvent({ ...event });
    }
  }, [activeEvent]);

  // ─── 낚시 시작 ───────────────────────────────────────
  const handleCast = useCallback(async () => {
    if (gameState !== 'idle') return;

    const consumed = await consumeBait(selectedBait);
    if (!consumed) setSelectedBait('normal');

    tryTriggerEvent();
    setGameState('waiting');
    setBiteMessage('낚싯줄을 드리웠습니다...');

    const baseWait = 3000 + Math.random() * 5000;
    const eventWait = activeEvent?.waitTimeMultiplier ?? 1.0;
    const waitMs = baseWait * weather.waitTimeMultiplier * eventWait;

    waitTimerRef.current = setTimeout(() => {
      const bait = BAITS.find(b => b.id === selectedBait);
      const fish = pickRandomFish(
        currentRod,
        weather,
        bait,
        currentLocation.fishIds,
        activeEvent?.rarityBonus
      );
      currentFishRef.current = fish;
      setBiteMessage(`찌가 움직인다! ${fish.emoji}`);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setGameState('bite');

      const biteWindow = Math.max(800, 1500 + weather.biteWindowBonus);
      biteWindowRef.current = setTimeout(() => {
        setBiteMessage('물고기가 도망갔다...');
        setCombo(0);
        comboRef.current = 0;
        setGameState('idle');
        currentFishRef.current = null;
      }, biteWindow);
    }, waitMs);
  }, [
    gameState, selectedBait, consumeBait, setSelectedBait,
    tryTriggerEvent, activeEvent, weather, currentRod, currentLocation,
  ]);

  // ─── 찌 탭 ──────────────────────────────────────────
  const handleBiteTap = useCallback(() => {
    if (gameState !== 'bite') return;
    if (biteWindowRef.current) clearTimeout(biteWindowRef.current);
    const fish = currentFishRef.current!;
    setGameState('timing');
    startTimingBar(fish);
  }, [gameState, startTimingBar]);

  // ─── 타이밍 탭 ──────────────────────────────────────
  const handleTimingTap = useCallback(() => {
    if (gameState !== 'timing') return;
    stopTimingBar();

    const fish = currentFishRef.current!;
    const pos = (indicatorAnim as any)._value as number;
    const effectiveGreen = Math.min(0.80, fish.greenZone + currentRod.greenBonus);
    const success = Math.abs(pos - 0.5) <= effectiveGreen / 2;

    Haptics.impactAsync(
      success ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light
    );

    if (!success) {
      setCombo(0);
      comboRef.current = 0;
      setResult({ fish, success: false, isNew: false, earnedCoins: 0, combo: 0, questReward: 0 });
      setGameState('result');
      currentFishRef.current = null;
      return;
    }

    // 타이밍 성공 → 릴링으로
    setGameState('reeling');
    startReeling(fish);
  }, [gameState, indicatorAnim, stopTimingBar, currentRod.greenBonus, startReeling]);

  const handleCloseResult = useCallback(() => {
    setResult(null);
    setGameState('idle');
  }, []);

  // 낚시터 잠금 해제
  const handleUnlockLocation = useCallback(async (locationId: string, cost: number) => {
    const ok = await spendCoins(cost);
    if (!ok) {
      Alert.alert('코인 부족', `${cost} 🪙 가 필요합니다.`);
      return;
    }
    await unlockLocation(locationId);
    Alert.alert('잠금 해제!', '새 낚시터를 이용할 수 있습니다.');
  }, [spendCoins, unlockLocation]);

  useEffect(() => {
    return () => {
      waitTimerRef.current && clearTimeout(waitTimerRef.current);
      biteWindowRef.current && clearTimeout(biteWindowRef.current);
      animRef.current?.stop();
      stopReeling();
    };
  }, [stopReeling]);

  const indicatorLeft = indicatorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, BAR_WIDTH - 24],
  });
  const effectiveGreen = Math.min(0.80, (currentFishRef.current?.greenZone ?? 0.3) + currentRod.greenBonus);
  const greenLeft = (0.5 - effectiveGreen / 2) * BAR_WIDTH;
  const greenWidth = effectiveGreen * BAR_WIDTH;

  const reelingCfg = currentFishRef.current
    ? REEL_CONFIG[currentFishRef.current.rarity]
    : REEL_CONFIG.C;
  const timeLeftSec = Math.ceil(reelingCfg.timeLimit / 1000);

  return (
    <>
      {/* parallax layers */}
      <Animated.View
        style={[StyleSheet.absoluteFill, { transform: [{ translateX: parallaxAnim.interpolate({inputRange:[0,1],outputRange:[0, -20]}) }] }]}
      >
        <LinearGradient colors={['#0a1628', '#1b1f3b']} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Animated.View
        style={[StyleSheet.absoluteFill, { transform: [{ translateX: parallaxAnim.interpolate({inputRange:[0,1],outputRange:[0, -40]}) }] }]}
      >
        <LinearGradient colors={['#1b1f3b', '#0a1628']} style={StyleSheet.absoluteFill} />
      </Animated.View>

      <ImageBackground
        source={LOCATION_BG[currentLocation.id]}
        style={styles.container}
        resizeMode="cover"
      >
      {/* 반투명 오버레이 — 배경 위 UI 가독성 확보 */}
      <LinearGradient
        colors={['rgba(0,0,0,0.45)', 'rgba(0,0,0,0.25)', 'rgba(0,0,0,0.5)']}
        style={StyleSheet.absoluteFill}
      />
      {/* ripple */}
      {showRipple && (
        <Animated.View
          style={[
            styles.ripple,
            {
              transform: [
                { scale: rippleAnim.interpolate({ inputRange: [0,1], outputRange: [0.2, 2] }) },
              ],
              opacity: rippleAnim.interpolate({ inputRange: [0,1], outputRange: [0.8, 0] }),
            },
          ]}
        />
      )}
      {/* particles */}
      {particles.map(p => (
        <Animated.View
          key={p.id}
          style={[
            styles.particle,
            { backgroundColor: p.color, opacity: p.animOp, transform: [{ translateX: p.animX }, { translateY: p.animY }] },
          ]}
        />
      ))}

      {/* ─── 상단 HUD ─── */}
      <View style={styles.hud}>
        <TouchableOpacity style={styles.locationBtn} onPress={() => setShowLocationModal(true)}>
          <Text style={styles.locationBtnText}>{currentLocation.emoji} {currentLocation.name}</Text>
        </TouchableOpacity>
        {combo > 0 && (
          <View style={[styles.comboBadge, combo >= 4 && styles.comboBadgeLegend]}>
            <Text style={styles.comboText}>{combo} COMBO ×{getComboMultiplier(combo)}</Text>
          </View>
        )}
        <View style={styles.coinBadge}>
          <Text style={styles.coinText}>🪙 {coins}</Text>
        </View>
      </View>

      {/* 이벤트 배너 */}
      {activeEvent && (
        <View style={[styles.eventBanner, activeEvent.type === 'golden_time' && styles.eventBannerGold]}>
          <Text style={styles.eventText}>
            {activeEvent.emoji} {activeEvent.label} (남은 {activeEvent.remainingCasts}회)
          </Text>
        </View>
      )}

      {/* 낚싯대 + 날씨 */}
      <View style={styles.infoRow}>
        <Text style={styles.infoText}>{currentRod.emoji} {currentRod.name}</Text>
        <Text style={styles.infoText}>{weather.emoji} {weather.label}</Text>
      </View>

      {/* 연못 */}
      <View style={styles.pondArea}>
        <Text style={styles.pondEmoji}>
          {gameState === 'reeling' && currentFishRef.current
            ? currentFishRef.current.emoji
            : '🌊'}
        </Text>
        <Text style={styles.pondText}>
          {gameState === 'reeling' ? '물고기가 도망가려 한다!' : currentLocation.name}
        </Text>
      </View>

      {/* 상태 메시지 */}
      <Text style={styles.statusMsg}>
        {gameState === 'idle' && '낚시를 시작하세요!'}
        {gameState === 'waiting' && biteMessage}
        {gameState === 'bite' && biteMessage}
        {gameState === 'timing' && '지금 탭하세요! 🎯'}
        {gameState === 'reeling' && (
          currentFishRef.current
            ? `${RARITY_LABEL[currentFishRef.current.rarity]} ${currentFishRef.current.name}`
            : '릴링 중...'
        )}
      </Text>

      {/* 타이밍 바 */}
      {gameState === 'timing' && (
        <View style={[styles.timingBar, { width: BAR_WIDTH }]}>
          <View style={[styles.greenZone, { left: greenLeft, width: greenWidth }]} />
          <Animated.View style={[styles.indicator, { left: indicatorLeft }]} />
        </View>
      )}

      {/* 릴링 게이지 */}
      {gameState === 'reeling' && (
        <View style={styles.reelingContainer}>
          <View style={[styles.reelingBarBg, { width: BAR_WIDTH }]}>
            {/* 스위트존 표시 */}
            <View
              style={[
                styles.sweetZone,
                {
                  left: `${sweetZone.start}%`,
                  width: `${sweetZone.end - sweetZone.start}%`,
                },
                reverseMode && { backgroundColor: 'rgba(231,76,60,0.3)' },
              ]}
            />
            <View
              style={[
                styles.reelingBarFill,
                { width: `${reelingGauge}%` },
                struggleFlash && styles.reelingBarFlash,
                currentFishRef.current && { backgroundColor: RARITY_COLOR[currentFishRef.current.rarity] },
              ]}
            />
            <Text style={styles.reelingPct}>{Math.round(reelingGauge)}%</Text>
          </View>
          <Text style={styles.reelingHint}>
            {struggleFlash
              ? '⚡ 물고기가 버둥댄다!'
              : reverseMode
              ? '⏪ 방어 구간! 릴리즈하세요'
              : '홀드해서 게이지 유지' }
          </Text>
          <Text style={styles.healthText}>HP: {fishHealth}</Text>
        </View>
      )}

      {/* 미끼 선택 (idle) */}
      {gameState === 'idle' && (
        <View style={styles.baitRow}>
          {BAITS.map(bait => {
            const stockCount = getStock(bait.id);
            const hasStock = bait.id === 'normal' || stockCount > 0;
            return (
              <TouchableOpacity
                key={bait.id}
                style={[
                  styles.baitOption,
                  selectedBait === bait.id && styles.baitOptionActive,
                  !hasStock && styles.baitOptionEmpty,
                ]}
                onPress={() => hasStock && setSelectedBait(bait.id)}
                disabled={!hasStock}
              >
                <Text style={styles.baitOptionEmoji}>{bait.emoji}</Text>
                {bait.id !== 'normal' && (
                  <Text style={styles.baitOptionCount}>{stockCount > 0 ? stockCount : '0'}</Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* 메인 액션 버튼 */}
      <TouchableOpacity
        style={[
          styles.actionBtn,
          gameState === 'bite' && styles.actionBtnBite,
          gameState === 'waiting' && styles.actionBtnDisabled,
          gameState === 'reeling' && styles.actionBtnReel,
        ]}
        onPress={
          gameState === 'idle' ? handleCast :
          gameState === 'bite' ? handleBiteTap :
          gameState === 'timing' ? handleTimingTap :
          undefined
        }
        onPressIn={gameState === 'reeling' ? () => setIsHolding(true) : undefined}
        onPressOut={gameState === 'reeling' ? () => setIsHolding(false) : undefined}
        activeOpacity={0.6}
      >
        <Text style={styles.actionBtnText}>
          {gameState === 'idle' && `🎣 낚시 시작`}
          {gameState === 'waiting' && '대기 중...'}
          {gameState === 'bite' && '⚡ 낚아채기!'}
          {gameState === 'timing' && '🎯 TAP!'}
          {gameState === 'reeling' && '🎣 REEL!'}
        </Text>
      </TouchableOpacity>

      {/* 낚시터 선택 모달 */}
      <Modal visible={showLocationModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.locationModal}>
            <Text style={styles.locationModalTitle}>낚시터 선택</Text>
            {LOCATIONS.map(loc => {
              const unlocked = isUnlocked(loc.id);
              const active = loc.id === currentLocation.id;
              return (
                <TouchableOpacity
                  key={loc.id}
                  style={[
                    styles.locationItem,
                    active && styles.locationItemActive,
                    !unlocked && styles.locationItemLocked,
                  ]}
                  onPress={() => {
                    if (unlocked) {
                      changeLocation(loc.id);
                      setShowLocationModal(false);
                    } else {
                      handleUnlockLocation(loc.id, loc.unlockCost);
                    }
                  }}
                >
                  <Text style={styles.locationItemEmoji}>{loc.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.locationItemName, unlocked && styles.locationItemNameUnlocked]}>
                      {loc.name}
                    </Text>
                    <Text style={styles.locationItemDesc}>{loc.description}</Text>
                    {Object.keys(loc.rarityBonus).length > 0 && (
                      <Text style={styles.locationBonus}>
                        {Object.entries(loc.rarityBonus).map(([r, v]) =>
                          `${r}+${Math.round(v * 100)}%`
                        ).join(' ')}
                      </Text>
                    )}
                  </View>
                  {active ? (
                    <Text style={styles.locationCheckmark}>✓</Text>
                  ) : !unlocked ? (
                    <Text style={styles.locationCost}>🪙{loc.unlockCost}</Text>
                  ) : null}
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setShowLocationModal(false)}>
              <Text style={styles.modalCloseBtnText}>닫기</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* 결과 모달 */}
      <Modal visible={gameState === 'result' && !!result} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.resultCard}>
            {result?.success ? (
              <>
                <LinearGradient colors={result.fish.cardColor} style={styles.fishCardGrad}>
                  {result.isNew && (
                    <View style={styles.newBadge}>
                      <Text style={styles.newBadgeText}>NEW!</Text>
                    </View>
                  )}
                  <Image
                    source={FISH_IMAGES[result.fish.id]}
                    style={styles.fishIllust}
                    resizeMode="contain"
                  />
                  <View style={[styles.rarityTag, { backgroundColor: RARITY_COLOR[result.fish.rarity] }]}>
                    <Text style={styles.rarityTagText}>{RARITY_LABEL[result.fish.rarity]}</Text>
                  </View>
                  <Text style={styles.fishName}>{result.fish.name}</Text>
                </LinearGradient>
                <Text style={styles.fishDesc}>{result.fish.description}</Text>
                <View style={styles.rewardSection}>
                  <Text style={styles.rewardText}>+{result.earnedCoins} 🪙</Text>
                  {result.combo > 1 && (
                    <View style={styles.comboBadgeSmall}>
                      <Text style={styles.comboSmallText}>
                        {result.combo} COMBO ×{getComboMultiplier(result.combo)}
                      </Text>
                    </View>
                  )}
                  {result.fish.id === 'moonlight_carp' && (
                    <Text style={{ color: '#ecf0f1', marginTop: 6 }}>🌙 야간 특별 월광어!</Text>
                  )}
                  {activeEvent?.type === 'golden_time' && (
                    <Text style={styles.eventRewardText}>✨ 황금 타임 ×3 적용!</Text>
                  )}
                  {result.questReward > 0 && (
                    <Text style={styles.questRewardText}>📋 퀘스트 완료 +{result.questReward} 🪙</Text>
                  )}
                </View>
              </>
            ) : (
              <>
                <Text style={styles.failEmoji}>💨</Text>
                <Text style={styles.failText}>놓쳤다!</Text>
                <Text style={styles.failSub}>
                  {result?.fish.name}이(가) 도망갔어요
                </Text>
              </>
            )}
            <TouchableOpacity style={styles.closeBtn} onPress={handleCloseResult}>
              <Text style={styles.closeBtnText}>계속 낚시하기</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ImageBackground>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', paddingTop: 60 },
  hud: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 6,
  },
  locationBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  locationBtnText: { color: '#7fb3d3', fontSize: 12, fontWeight: '600' },
  comboBadge: {
    flex: 1,
    backgroundColor: 'rgba(241,196,15,0.2)',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(241,196,15,0.5)',
  },
  comboBadgeLegend: { backgroundColor: 'rgba(231,76,60,0.25)', borderColor: '#e74c3c' },
  comboText: { color: '#f1c40f', fontWeight: 'bold', fontSize: 11 },
  coinBadge: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  coinText: { color: '#f1c40f', fontWeight: 'bold', fontSize: 15 },
  eventBanner: {
    marginTop: 76,
    backgroundColor: 'rgba(52,211,153,0.2)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.5)',
  },
  eventBannerGold: {
    backgroundColor: 'rgba(241,196,15,0.25)',
    borderColor: 'rgba(241,196,15,0.6)',
  },
  eventText: { color: '#fff', fontSize: 13, fontWeight: 'bold' },
  infoRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 16,
  },
  infoText: { color: '#4a6a8a', fontSize: 12 },
  pondArea: { marginTop: 12, alignItems: 'center' },
  pondEmoji: { fontSize: 72 },
  pondText: { color: '#7fb3d3', fontSize: 14, marginTop: 8, letterSpacing: 1 },
  ripple: {
    position: 'absolute',
    top: '40%',
    left: '50%',
    width: 100,
    height: 100,
    marginLeft: -50,
    marginTop: -50,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  particle: {
    position: 'absolute',
    top: '45%',
    left: '50%',
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusMsg: {
    color: '#cde',
    fontSize: 17,
    marginTop: 20,
    marginBottom: 10,
    textAlign: 'center',
    minHeight: 26,
    paddingHorizontal: 20,
  },
  // 타이밍 바
  timingBar: {
    height: 40, backgroundColor: '#1a2a4a', borderRadius: 20,
    marginHorizontal: 40, marginBottom: 20, overflow: 'hidden', position: 'relative',
  },
  greenZone: { position: 'absolute', top: 0, bottom: 0, backgroundColor: 'rgba(46,204,113,0.5)', borderRadius: 8 },
  indicator: {
    position: 'absolute', top: 4, width: 24, height: 32, borderRadius: 6,
    backgroundColor: '#fff', shadowColor: '#fff', shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8, shadowRadius: 6, elevation: 4,
  },
  // 릴링 게이지
  reelingContainer: { width: SCREEN_W - 40, marginBottom: 12, alignItems: 'center' },
  reelingBarBg: {
    height: 36, backgroundColor: '#1a2a4a', borderRadius: 18,
    overflow: 'hidden', position: 'relative', justifyContent: 'center',
  },
  reelingBarFill: {
    position: 'absolute', left: 0, top: 0, bottom: 0,
    backgroundColor: '#27ae60', borderRadius: 18,
  },
  reelingBarFlash: { backgroundColor: '#e74c3c' },
  reelingPct: {
    color: '#fff', fontSize: 13, fontWeight: 'bold',
    textAlign: 'center', zIndex: 1,
  },
  reelingHint: { color: '#7fb3d3', fontSize: 12, marginTop: 6 },
  healthText: { color: '#f1c40f', fontSize: 12, marginTop: 4, fontWeight: '600' },
  sweetZone: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(46,204,113,0.3)',
    borderRadius: 18,
    zIndex: 0,
  },
  // 미끼 선택
  baitRow: { flexDirection: 'row', gap: 10, marginTop: 4, marginBottom: 12 },
  baitOption: {
    width: 52, height: 52, borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center',
  },
  baitOptionActive: { borderColor: '#1e6091', backgroundColor: 'rgba(30,96,145,0.3)' },
  baitOptionEmpty: { opacity: 0.3 },
  baitOptionEmoji: { fontSize: 22 },
  baitOptionCount: {
    color: '#f1c40f', fontSize: 10, fontWeight: 'bold',
    position: 'absolute', bottom: 4, right: 4,
  },
  // 액션 버튼
  actionBtn: {
    marginTop: 6, backgroundColor: '#1e6091', borderRadius: 32,
    paddingHorizontal: 48, paddingVertical: 18, elevation: 4,
  },
  actionBtnBite: { backgroundColor: '#e74c3c' },
  actionBtnDisabled: { backgroundColor: '#2c3e50', opacity: 0.6 },
  actionBtnReel: { backgroundColor: '#16a085', paddingHorizontal: 60 },
  actionBtnText: { color: '#fff', fontSize: 20, fontWeight: 'bold', letterSpacing: 1 },
  // 낚시터 모달
  locationModal: {
    backgroundColor: '#0d1f3c', borderRadius: 24, padding: 20,
    marginHorizontal: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  locationModalTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginBottom: 16 },
  locationItem: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 14, padding: 14, marginBottom: 10,
    borderWidth: 1, borderColor: 'transparent',
  },
  locationItemActive: { borderColor: '#1e6091', backgroundColor: 'rgba(30,96,145,0.15)' },
  locationItemLocked: { opacity: 0.6 },
  locationItemEmoji: { fontSize: 32, marginRight: 12 },
  locationItemName: { color: '#7fb3d3', fontSize: 15, fontWeight: 'bold' },
  locationItemNameUnlocked: { color: '#fff' },
  locationItemDesc: { color: '#4a6a8a', fontSize: 12, marginTop: 2 },
  locationBonus: { color: '#34d399', fontSize: 11, marginTop: 3 },
  locationCheckmark: { color: '#34d399', fontSize: 20, fontWeight: 'bold' },
  locationCost: { color: '#f1c40f', fontWeight: 'bold', fontSize: 13 },
  modalCloseBtn: {
    backgroundColor: '#1e6091', borderRadius: 20,
    paddingVertical: 12, alignItems: 'center', marginTop: 4,
  },
  modalCloseBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  // 결과 모달
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center', alignItems: 'center',
  },
  resultCard: {
    width: SCREEN_W - 60, backgroundColor: '#0d1f3c', borderRadius: 24,
    padding: 24, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  fishCardGrad: {
    width: '100%', borderRadius: 16, padding: 24,
    alignItems: 'center', marginBottom: 16, position: 'relative',
  },
  newBadge: {
    position: 'absolute', top: 10, right: 10,
    backgroundColor: '#e74c3c', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3,
  },
  newBadgeText: { color: '#fff', fontWeight: 'bold', fontSize: 11 },
  fishEmoji: { fontSize: 60, marginBottom: 8 },
  fishIllust: { width: 120, height: 120, marginBottom: 8 },
  rarityTag: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 3, marginBottom: 6 },
  rarityTagText: { color: '#fff', fontWeight: 'bold', fontSize: 12 },
  fishName: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  fishDesc: { color: '#aaa', fontSize: 14, textAlign: 'center', marginBottom: 12 },
  rewardSection: { alignItems: 'center', marginBottom: 8 },
  rewardText: { color: '#f1c40f', fontSize: 24, fontWeight: 'bold' },
  comboBadgeSmall: {
    backgroundColor: 'rgba(241,196,15,0.2)', borderRadius: 12,
    paddingHorizontal: 10, paddingVertical: 3, marginTop: 4,
  },
  comboSmallText: { color: '#f1c40f', fontSize: 12, fontWeight: 'bold' },
  eventRewardText: { color: '#f1c40f', fontSize: 12, marginTop: 4 },
  questRewardText: { color: '#34d399', fontSize: 13, marginTop: 6, fontWeight: '600' },
  failEmoji: { fontSize: 60, marginBottom: 8 },
  failText: { color: '#e74c3c', fontSize: 26, fontWeight: 'bold' },
  failSub: { color: '#888', fontSize: 14, marginBottom: 12, marginTop: 4 },
  closeBtn: {
    marginTop: 8, backgroundColor: '#1e6091', borderRadius: 24,
    paddingHorizontal: 36, paddingVertical: 14,
  },
  closeBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
