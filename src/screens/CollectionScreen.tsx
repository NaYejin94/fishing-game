import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  Alert,
  Modal,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { FISH_DATA } from '../data/fish';
import { FISH_IMAGES } from '../data/images';
import { useCollection } from '../hooks/useCollection';
import { useCoins } from '../hooks/useCoins';
import { Fish, Rarity } from '../types';

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_SIZE = (SCREEN_W - 48) / 3 - 8;

const RARITY_LABEL: Record<string, string> = { C: 'C', B: 'B', A: 'A', S: 'S' };
const RARITY_COLOR: Record<string, string> = {
  C: '#95a5a6',
  B: '#27ae60',
  A: '#8e44ad',
  S: '#f39c12',
};
const SYNTH_LABEL: Partial<Record<Rarity, string>> = {
  C: 'C×3 → B',
  B: 'B×3 → A',
  A: 'A×3 → S',
};
const SYNTH_REWARD: Partial<Record<Rarity, number>> = {
  C: 20, B: 60, A: 150,
};

interface FishCardProps {
  fish: Fish;
  caught: boolean;
  count: number;
  onPress?: () => void;
}

function FishCard({ fish, caught, count, onPress }: FishCardProps) {
  const canSynth = caught && count >= 3 && fish.rarity !== 'S';

  if (!caught) {
    return (
      <View style={[styles.card, styles.cardLocked]}>
        <Text style={styles.lockedEmoji}>❓</Text>
        <View style={[styles.rarityDot, { backgroundColor: RARITY_COLOR[fish.rarity] }]} />
      </View>
    );
  }

  return (
    <TouchableOpacity onPress={onPress} disabled={!canSynth} activeOpacity={0.7}>
      <LinearGradient colors={fish.cardColor} style={[styles.card, canSynth && styles.cardSynthReady]}>
        <Image
          source={FISH_IMAGES[fish.id]}
          style={styles.cardImage}
          resizeMode="contain"
        />
        <Text style={styles.cardName} numberOfLines={1}>{fish.name}</Text>
        <View style={styles.cardBottom}>
          <View style={[styles.rarityBadge, { backgroundColor: RARITY_COLOR[fish.rarity] }]}>
            <Text style={styles.rarityBadgeText}>{RARITY_LABEL[fish.rarity]}</Text>
          </View>
          {count > 1 && <Text style={styles.countText}>×{count}</Text>}
        </View>
        {canSynth && (
          <View style={styles.synthBadge}>
            <Text style={styles.synthBadgeText}>합성</Text>
          </View>
        )}
      </LinearGradient>
    </TouchableOpacity>
  );
}

export default function CollectionScreen() {
  const { collection, totalCaught, synthesize } = useCollection();
  const { addCoins } = useCoins();
  const [synthResult, setSynthResult] = useState<{ fish: Fish; coinReward: number } | null>(null);
  const total = FISH_DATA.length;

  const grouped = {
    S: FISH_DATA.filter(f => f.rarity === 'S'),
    A: FISH_DATA.filter(f => f.rarity === 'A'),
    B: FISH_DATA.filter(f => f.rarity === 'B'),
    C: FISH_DATA.filter(f => f.rarity === 'C'),
  };

  const handleSynthesize = async (fish: Fish) => {
    const rarity = fish.rarity as Rarity;
    const reward = SYNTH_REWARD[rarity] ?? 0;
    const label = SYNTH_LABEL[rarity] ?? '';
    const count = collection[fish.id]?.count ?? 0;

    if (count < 3) return;

    Alert.alert(
      '물고기 합성',
      `${fish.name} 3마리를 소모하여\n상위 등급 물고기 1마리 + 🪙${reward}를 획득합니다.\n\n${label}`,
      [
        { text: '취소', style: 'cancel' },
        {
          text: '합성!',
          onPress: async () => {
            const result = await synthesize(fish.id);
            if (!result) {
              Alert.alert('실패', '합성에 실패했습니다.');
              return;
            }
            await addCoins(result.coinReward);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            const newFish = FISH_DATA.find(f => f.id === result.newFishId);
            if (newFish) {
              setSynthResult({ fish: newFish, coinReward: result.coinReward });
            }
          },
        },
      ]
    );
  };

  return (
    <LinearGradient colors={['#0a1628', '#0d2137', '#0a1628']} style={styles.container}>
      {/* 헤더 */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>물고기 도감</Text>
        <Text style={styles.headerSub}>{totalCaught} / {total} 수집</Text>
      </View>

      {/* 진행 바 */}
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${(totalCaught / total) * 100}%` }]} />
      </View>

      {/* 합성 안내 */}
      <View style={styles.synthHint}>
        <Text style={styles.synthHintText}>
          💡 같은 물고기 3마리 → 상위 등급 합성 가능
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {(['S', 'A', 'B', 'C'] as const).map(rarity => (
          <View key={rarity} style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={[styles.sectionDot, { backgroundColor: RARITY_COLOR[rarity] }]} />
              <Text style={[styles.sectionTitle, { color: RARITY_COLOR[rarity] }]}>
                {rarity === 'S' ? '전설' : rarity === 'A' ? '희귀' : rarity === 'B' ? '보통' : '흔함'}
              </Text>
              {rarity !== 'S' && (
                <Text style={styles.synthLabel}>{SYNTH_LABEL[rarity]}</Text>
              )}
              <Text style={styles.sectionCount}>
                {grouped[rarity].filter(f => !!collection[f.id]).length}/{grouped[rarity].length}
              </Text>
            </View>

            <View style={styles.grid}>
              {grouped[rarity].map(fish => (
                <FishCard
                  key={fish.id}
                  fish={fish}
                  caught={!!collection[fish.id]}
                  count={collection[fish.id]?.count ?? 0}
                  onPress={() => handleSynthesize(fish)}
                />
              ))}
            </View>
          </View>
        ))}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* 합성 결과 모달 */}
      <Modal visible={!!synthResult} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.synthResultCard}>
            <Text style={styles.synthResultTitle}>✨ 합성 성공!</Text>
            {synthResult && (
              <>
                <LinearGradient
                  colors={synthResult.fish.cardColor}
                  style={styles.synthFishCard}
                >
                  <Image
                    source={FISH_IMAGES[synthResult.fish.id]}
                    style={styles.synthFishImage}
                    resizeMode="contain"
                  />
                  <View style={[styles.rarityBadge, { backgroundColor: RARITY_COLOR[synthResult.fish.rarity] }]}>
                    <Text style={styles.rarityBadgeText}>{RARITY_LABEL[synthResult.fish.rarity]}</Text>
                  </View>
                  <Text style={styles.synthFishName}>{synthResult.fish.name}</Text>
                </LinearGradient>
                <Text style={styles.synthRewardText}>+{synthResult.coinReward} 🪙</Text>
              </>
            )}
            <TouchableOpacity
              style={styles.synthCloseBtn}
              onPress={() => setSynthResult(null)}
            >
              <Text style={styles.synthCloseBtnText}>확인</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingTop: 60,
    paddingBottom: 12,
    alignItems: 'center',
  },
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold', letterSpacing: 1 },
  headerSub: { color: '#7fb3d3', fontSize: 14, marginTop: 4 },
  progressBar: {
    height: 6,
    backgroundColor: '#1a2a4a',
    marginHorizontal: 24,
    borderRadius: 3,
    marginBottom: 10,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#1e6091',
    borderRadius: 3,
  },
  synthHint: {
    marginHorizontal: 24,
    marginBottom: 12,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 10,
    padding: 8,
    alignItems: 'center',
  },
  synthHintText: { color: '#7fb3d3', fontSize: 12 },
  scrollContent: { paddingHorizontal: 16 },
  section: { marginBottom: 24 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    paddingLeft: 4,
  },
  sectionDot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold' },
  synthLabel: { color: '#4a6a8a', fontSize: 11, marginLeft: 8, flex: 1 },
  sectionCount: { color: '#556', fontSize: 13 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  card: {
    width: CARD_SIZE,
    height: CARD_SIZE + 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    position: 'relative',
  },
  cardLocked: {
    backgroundColor: '#1a2a4a',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  cardSynthReady: {
    borderWidth: 2,
    borderColor: '#f1c40f',
  },
  lockedEmoji: { fontSize: 32, opacity: 0.4 },
  cardEmoji: { fontSize: 32, marginBottom: 4 },
  cardImage: { width: CARD_SIZE - 16, height: CARD_SIZE - 16, marginBottom: 2 },
  cardName: { color: '#fff', fontSize: 11, fontWeight: '600', textAlign: 'center' },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  rarityBadge: {
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  rarityBadgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  rarityDot: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  countText: { color: 'rgba(255,255,255,0.7)', fontSize: 10 },
  synthBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: '#f1c40f',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  synthBadgeText: { color: '#000', fontSize: 9, fontWeight: 'bold' },
  // 합성 결과 모달
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  synthResultCard: {
    width: SCREEN_W - 80,
    backgroundColor: '#0d1f3c',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(241,196,15,0.3)',
  },
  synthResultTitle: { color: '#f1c40f', fontSize: 22, fontWeight: 'bold', marginBottom: 16 },
  synthFishCard: {
    width: '100%',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 12,
  },
  synthFishEmoji: { fontSize: 56, marginBottom: 8 },
  synthFishImage: { width: 120, height: 120, marginBottom: 8 },
  synthFishName: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginTop: 6 },
  synthRewardText: { color: '#f1c40f', fontSize: 22, fontWeight: 'bold', marginBottom: 12 },
  synthCloseBtn: {
    backgroundColor: '#1e6091',
    borderRadius: 24,
    paddingHorizontal: 36,
    paddingVertical: 14,
    marginTop: 4,
  },
  synthCloseBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
