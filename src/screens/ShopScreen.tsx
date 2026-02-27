import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useCoins } from '../hooks/useCoins';
import { useRod } from '../hooks/useRod';
import { useBait } from '../hooks/useBait';
import { useQuests } from '../hooks/useQuests';
import { RODS } from '../data/rods';
import { BAITS } from '../data/baits';

const { width: SCREEN_W } = Dimensions.get('window');

const RARITY_COLOR: Record<string, string> = {
  C: '#95a5a6', B: '#27ae60', A: '#8e44ad', S: '#f39c12',
};

export default function ShopScreen() {
  const { coins, spendCoins } = useCoins();
  const { rodLevel, upgradeRod } = useRod();
  const { stock, addBait } = useBait();
  const { quests, completedCount } = useQuests();
  const [tab, setTab] = useState<'rod' | 'bait' | 'quest'>('rod');

  // 낚싯대 업그레이드
  const handleUpgradeRod = async () => {
    if (rodLevel >= 5) {
      Alert.alert('최대 레벨', '이미 최고 등급 낚싯대입니다!');
      return;
    }
    const nextRod = RODS.find(r => r.level === rodLevel + 1);
    if (!nextRod) return;

    const ok = await spendCoins(nextRod.upgradeCost);
    if (!ok) {
      Alert.alert('코인 부족', `${nextRod.upgradeCost} 🪙 가 필요합니다.`);
      return;
    }
    await upgradeRod();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('업그레이드 완료!', `${nextRod.emoji} ${nextRod.name} 획득!`);
  };

  // 미끼 구매
  const handleBuyBait = async (baitId: 'shiny' | 'magic', cost: number) => {
    const ok = await spendCoins(cost);
    if (!ok) {
      Alert.alert('코인 부족', `${cost} 🪙 가 필요합니다.`);
      return;
    }
    await addBait(baitId, 3); // 3개 묶음 구매
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert('구매 완료!', `${baitId === 'shiny' ? '✨ 반짝이 미끼' : '💎 마법 미끼'} 3개 획득!`);
  };

  const currentRod = RODS.find(r => r.level === rodLevel)!;
  const nextRod = RODS.find(r => r.level === rodLevel + 1);

  return (
    <LinearGradient colors={['#0a1628', '#0d2137', '#0a1628']} style={styles.container}>
      {/* 헤더 */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>상점</Text>
        <View style={styles.coinBadge}>
          <Text style={styles.coinText}>🪙 {coins}</Text>
        </View>
      </View>

      {/* 탭 */}
      <View style={styles.tabRow}>
        {(['rod', 'bait', 'quest'] as const).map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.tabBtn, tab === t && styles.tabBtnActive]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabBtnText, tab === t && styles.tabBtnTextActive]}>
              {t === 'rod' ? '🎣 낚싯대' : t === 'bait' ? '🪱 미끼' : '📋 퀘스트'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ─── 낚싯대 탭 ─── */}
        {tab === 'rod' && (
          <View>
            {/* 현재 낚싯대 */}
            <View style={styles.currentCard}>
              <Text style={styles.sectionLabel}>현재 장비</Text>
              <Text style={styles.currentRodEmoji}>{currentRod.emoji}</Text>
              <Text style={styles.currentRodName}>{currentRod.name}</Text>
              <Text style={styles.currentRodLevel}>Lv. {rodLevel} / 5</Text>

              {/* 스탯 */}
              <View style={styles.statRow}>
                <StatBar
                  label="타이밍 속도"
                  value={rodLevel / 5}
                  color="#60a5fa"
                />
                <StatBar
                  label="성공 구간"
                  value={rodLevel / 5}
                  color="#34d399"
                />
              </View>
              {currentRod.rarityBonus && Object.keys(currentRod.rarityBonus).length > 0 && (
                <View style={styles.bonusRow}>
                  {Object.entries(currentRod.rarityBonus).map(([r, v]) => (
                    <View key={r} style={[styles.bonusBadge, { backgroundColor: RARITY_COLOR[r] }]}>
                      <Text style={styles.bonusBadgeText}>{r} +{Math.round(v * 100)}%</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* 업그레이드 */}
            {nextRod ? (
              <View style={styles.upgradeCard}>
                <Text style={styles.sectionLabel}>다음 단계</Text>
                <View style={styles.upgradeRow}>
                  <Text style={styles.upgradeEmoji}>{nextRod.emoji}</Text>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.upgradeName}>{nextRod.name}</Text>
                    <Text style={styles.upgradeDesc}>
                      타이밍 속도 +{nextRod.speedBonus}ms · 구간 +{Math.round(nextRod.greenBonus * 100)}%
                    </Text>
                    {Object.keys(nextRod.rarityBonus).length > 0 && (
                      <View style={styles.bonusRow}>
                        {Object.entries(nextRod.rarityBonus).map(([r, v]) => (
                          <View key={r} style={[styles.bonusBadge, { backgroundColor: RARITY_COLOR[r] }]}>
                            <Text style={styles.bonusBadgeText}>{r} +{Math.round(v * 100)}%</Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                </View>
                <TouchableOpacity
                  style={[styles.buyBtn, coins < nextRod.upgradeCost && styles.buyBtnDisabled]}
                  onPress={handleUpgradeRod}
                  disabled={coins < nextRod.upgradeCost}
                >
                  <Text style={styles.buyBtnText}>
                    업그레이드 🪙 {nextRod.upgradeCost}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.maxCard}>
                <Text style={styles.maxText}>🏆 최고 등급 달성!</Text>
                <Text style={styles.maxSub}>전설의 낚싯대를 보유 중입니다</Text>
              </View>
            )}

            {/* 전체 로드맵 */}
            <Text style={styles.sectionLabel2}>업그레이드 로드맵</Text>
            {RODS.map(rod => (
              <View
                key={rod.level}
                style={[
                  styles.roadmapItem,
                  rod.level === rodLevel && styles.roadmapItemActive,
                  rod.level < rodLevel && styles.roadmapItemDone,
                ]}
              >
                <Text style={styles.roadmapEmoji}>{rod.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.roadmapName, rod.level <= rodLevel && styles.roadmapNameDone]}>
                    Lv.{rod.level} {rod.name}
                  </Text>
                  {rod.upgradeCost > 0 && (
                    <Text style={styles.roadmapCost}>🪙 {rod.upgradeCost}</Text>
                  )}
                </View>
                {rod.level <= rodLevel && (
                  <Text style={styles.roadmapCheck}>✓</Text>
                )}
              </View>
            ))}
          </View>
        )}

        {/* ─── 미끼 탭 ─── */}
        {tab === 'bait' && (
          <View>
            <Text style={styles.baitNote}>미끼는 낚시 1회 사용 후 소모됩니다.</Text>
            {BAITS.map(bait => (
              <View key={bait.id} style={styles.baitCard}>
                <Text style={styles.baitEmoji}>{bait.emoji}</Text>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.baitName}>{bait.name}</Text>
                  <Text style={styles.baitDesc}>{bait.description}</Text>
                  {bait.id !== 'normal' && (
                    <Text style={styles.baitStock}>
                      재고: {stock[bait.id as 'shiny' | 'magic']}개
                    </Text>
                  )}
                </View>
                {bait.id === 'normal' ? (
                  <View style={styles.freeBadge}>
                    <Text style={styles.freeBadgeText}>무료</Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={[styles.buyBtn, coins < bait.cost && styles.buyBtnDisabled]}
                    onPress={() => handleBuyBait(bait.id as 'shiny' | 'magic', bait.cost)}
                    disabled={coins < bait.cost}
                  >
                    <Text style={styles.buyBtnText}>🪙 {bait.cost}</Text>
                    <Text style={styles.buyBtnSub}>3개</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        )}

        {/* ─── 퀘스트 탭 ─── */}
        {tab === 'quest' && (
          <View>
            <View style={styles.questHeader}>
              <Text style={styles.questTitle}>오늘의 퀘스트</Text>
              <Text style={styles.questProgress}>{completedCount}/{quests.length} 완료</Text>
            </View>
            {quests.map(q => (
              <View key={q.id} style={[styles.questCard, q.completed && styles.questCardDone]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.questDesc, q.completed && styles.questDescDone]}>
                    {q.completed ? '✅ ' : '⬜ '}{q.description}
                  </Text>
                  <View style={styles.questBarBg}>
                    <View
                      style={[
                        styles.questBarFill,
                        { width: `${Math.min(100, (q.progress / q.target) * 100)}%` },
                        q.completed && styles.questBarDone,
                      ]}
                    />
                  </View>
                  <Text style={styles.questProgressText}>
                    {q.progress} / {q.target}
                  </Text>
                </View>
                <View style={styles.questReward}>
                  <Text style={styles.questRewardText}>🪙 {q.reward}</Text>
                </View>
              </View>
            ))}
            <Text style={styles.questNote}>퀘스트는 매일 자정에 초기화됩니다.</Text>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </LinearGradient>
  );
}

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: value, duration: 500, useNativeDriver: false }).start();
  }, [value]);

  const widthInterp = anim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <View style={statStyles.row}>
      <Text style={statStyles.label}>{label}</Text>
      <View style={statStyles.barBg}>
        <Animated.View style={[statStyles.barFill, { width: widthInterp, backgroundColor: color }]} />
      </View>
    </View>
  );
}

const statStyles = StyleSheet.create({
  row: { marginVertical: 4 },
  label: { color: '#7fb3d3', fontSize: 12, marginBottom: 2 },
  barBg: {
    height: 6,
    backgroundColor: '#1a2a4a',
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFill: { height: '100%', borderRadius: 3 },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingTop: 60,
    paddingBottom: 12,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold', letterSpacing: 1 },
  coinBadge: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  coinText: { color: '#f1c40f', fontWeight: 'bold', fontSize: 16 },
  tabRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: '#0d1f3c',
    borderRadius: 12,
    padding: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 9,
  },
  tabBtnActive: { backgroundColor: '#1e6091' },
  tabBtnText: { color: '#4a6a8a', fontSize: 12, fontWeight: '600' },
  tabBtnTextActive: { color: '#fff' },
  scrollContent: { paddingHorizontal: 16 },
  sectionLabel: { color: '#7fb3d3', fontSize: 12, marginBottom: 8, letterSpacing: 1 },
  sectionLabel2: {
    color: '#7fb3d3',
    fontSize: 12,
    marginTop: 20,
    marginBottom: 8,
    letterSpacing: 1,
  },
  // 현재 낚싯대 카드
  currentCard: {
    backgroundColor: '#0d1f3c',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(30,96,145,0.5)',
    marginBottom: 12,
  },
  currentRodEmoji: { fontSize: 48, marginVertical: 8 },
  currentRodName: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  currentRodLevel: { color: '#7fb3d3', fontSize: 13, marginTop: 4, marginBottom: 12 },
  statRow: { width: '100%', marginTop: 4 },
  bonusRow: { flexDirection: 'row', gap: 6, marginTop: 8, flexWrap: 'wrap' },
  bonusBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  bonusBadgeText: { color: '#fff', fontSize: 11, fontWeight: 'bold' },
  // 업그레이드 카드
  upgradeCard: {
    backgroundColor: '#0d1f3c',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(241,196,15,0.3)',
    marginBottom: 12,
  },
  upgradeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  upgradeEmoji: { fontSize: 40 },
  upgradeName: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  upgradeDesc: { color: '#7fb3d3', fontSize: 12, marginTop: 4 },
  buyBtn: {
    backgroundColor: '#1e6091',
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'center',
  },
  buyBtnDisabled: { backgroundColor: '#2c3e50', opacity: 0.5 },
  buyBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  buyBtnSub: { color: 'rgba(255,255,255,0.7)', fontSize: 11, marginTop: 2 },
  maxCard: {
    backgroundColor: '#1a2a1a',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#f39c12',
    marginBottom: 12,
  },
  maxText: { color: '#f39c12', fontSize: 18, fontWeight: 'bold' },
  maxSub: { color: '#7fb3d3', fontSize: 13, marginTop: 4 },
  // 로드맵
  roadmapItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0d1f3c',
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    opacity: 0.5,
  },
  roadmapItemActive: { opacity: 1, borderWidth: 1, borderColor: '#1e6091' },
  roadmapItemDone: { opacity: 0.8 },
  roadmapEmoji: { fontSize: 28, marginRight: 12 },
  roadmapName: { color: '#7fb3d3', fontSize: 14 },
  roadmapNameDone: { color: '#fff' },
  roadmapCost: { color: '#f1c40f', fontSize: 12, marginTop: 2 },
  roadmapCheck: { color: '#34d399', fontSize: 18, fontWeight: 'bold' },
  // 미끼
  baitNote: { color: '#7fb3d3', fontSize: 12, marginBottom: 12, textAlign: 'center' },
  baitCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0d1f3c',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  baitEmoji: { fontSize: 36 },
  baitName: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
  baitDesc: { color: '#7fb3d3', fontSize: 12, marginTop: 2 },
  baitStock: { color: '#f1c40f', fontSize: 12, marginTop: 4 },
  freeBadge: {
    backgroundColor: '#2c3e50',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  freeBadgeText: { color: '#7fb3d3', fontSize: 12 },
  // 퀘스트
  questHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  questTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  questProgress: { color: '#7fb3d3', fontSize: 13 },
  questCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0d1f3c',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  questCardDone: { borderColor: 'rgba(52,211,153,0.4)', opacity: 0.8 },
  questDesc: { color: '#fff', fontSize: 14, marginBottom: 8 },
  questDescDone: { color: '#34d399' },
  questBarBg: {
    height: 4,
    backgroundColor: '#1a2a4a',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 4,
  },
  questBarFill: {
    height: '100%',
    backgroundColor: '#1e6091',
    borderRadius: 2,
  },
  questBarDone: { backgroundColor: '#34d399' },
  questProgressText: { color: '#7fb3d3', fontSize: 11 },
  questReward: { marginLeft: 12, alignItems: 'center' },
  questRewardText: { color: '#f1c40f', fontWeight: 'bold', fontSize: 14 },
  questNote: {
    color: '#4a6a8a',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
});
