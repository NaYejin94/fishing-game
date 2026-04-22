import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Dimensions,
  Alert,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { FISH_DATA } from '../data/fish';
import { useAquarium, MAX_AQUARIUM_SLOTS } from '../hooks/useAquarium';
import { useCollection } from '../hooks/useCollection';
import { useCoins } from '../hooks/useCoins';
import { Fish } from '../types';
import { FISH_IMAGES } from '../data/images';

const { width: SCREEN_W } = Dimensions.get('window');
const SLOT_SIZE = (SCREEN_W - 48) / 2 - 8;

const RARITY_COLOR: Record<string, string> = {
  C: '#95a5a6', B: '#27ae60', A: '#8e44ad', S: '#f39c12',
};
const RARITY_LABEL: Record<string, string> = { C: '흔함', B: '보통', A: '희귀', S: '전설' };

export default function AquariumScreen() {
  const {
    slots,
    pendingCoins,
    addFish,
    removeFish,
    collectCoins,
    refreshPending,
    needsClean,
    needsFeed,
    cleanWater,
    feedFish,
  } = useAquarium();
  const { collection } = useCollection();
  const { addCoins } = useCoins();
  const [showAddModal, setShowAddModal] = useState(false);

  // 수확
  const handleCollect = useCallback(async () => {
    refreshPending();
    const earned = await collectCoins();
    if (earned <= 0) {
      Alert.alert('아직 수확 시간이 아니에요', '물고기들이 30분마다 코인을 생산합니다.');
      return;
    }
    await addCoins(earned);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    let msg = `🪙 ${earned}코인을 획득했어요!`;
    if (needsClean || needsFeed) {
      msg += '\n(수질이나 먹이 관리를 하지 않아 효율이 감소했습니다.)';
    }
    Alert.alert('수확 완료!', msg);
  }, [refreshPending, collectCoins, addCoins, needsClean, needsFeed]);

  // 슬롯에서 물고기 빼기
  const handleRemove = useCallback(async (idx: number) => {
    const fish = FISH_DATA.find(f => f.id === slots[idx]?.fishId);
    if (!fish) return;
    Alert.alert(
      '어항에서 꺼내기',
      `${fish.name}을(를) 어항에서 꺼낼까요?`,
      [
        { text: '취소', style: 'cancel' },
        {
          text: '꺼내기',
          onPress: async () => {
            await removeFish(idx);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          },
        },
      ]
    );
  }, [slots, removeFish]);

  // 물고기 추가
  const handleAddFish = useCallback(async (fishId: string) => {
    const fish = FISH_DATA.find(f => f.id === fishId);
    const weight = fish ? fish.weight : 1;
    const ok = await addFish(fishId, weight);
    if (!ok) {
      Alert.alert('어항이 꽉 찼어요', '물고기를 꺼내고 다시 시도하세요.');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowAddModal(false);
  }, [addFish]);

  // 어항에 넣을 수 있는 물고기 목록 (수집한 물고기 중 아직 슬롯에 없는 것)
  const slotFishIds = slots.filter(s => s !== null).map(s => s!.fishId);
  const availableFish = FISH_DATA.filter(
    f => collection[f.id] && !slotFishIds.includes(f.id)
  );

  const fishCount = slots.filter(s => s !== null).length;

  return (
    <LinearGradient colors={['#050a14', '#091526', '#050a14']} style={styles.container}>
      {/* 헤더 */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🐠 나의 어항</Text>
        <Text style={styles.headerSub}>{fishCount} / {MAX_AQUARIUM_SLOTS} 마리</Text>
      </View>

      {/* 패시브 수입 카드 */}
      <View style={styles.earningsCard}>
        <View style={styles.earningsLeft}>
          <Text style={styles.earningsLabel}>🪙 수확 가능</Text>
          <Text style={styles.earningsAmount}>{pendingCoins} 코인</Text>
          <Text style={styles.earningsNote}>
            {fishCount > 0
              ? `🐟 ${fishCount}마리 × 30분마다 1코인`
              : '물고기를 넣으면 코인을 생산해요'}
          </Text>
          {(needsClean || needsFeed) && (
            <Text style={styles.warningText}>
              {needsClean ? '🐸 수질 청소 필요' : ''}
              {needsFeed ? ' 🍤 먹이 주기 필요' : ''}
            </Text>
          )}
        </View>
        <TouchableOpacity
          style={[styles.collectBtn, pendingCoins === 0 && styles.collectBtnDisabled]}
          onPress={handleCollect}
        >
          <Text style={styles.collectBtnText}>수확하기</Text>
        </TouchableOpacity>
      </View>
      {(needsClean || needsFeed) && (
        <View style={styles.maintainRow}>
          {needsClean && (
            <TouchableOpacity
              style={styles.maintainBtn}
              onPress={async () => { await cleanWater(); Alert.alert('청소 완료!', '어항이 깨끗해졌어요.'); }}
            >
              <Text style={styles.maintainBtnText}>청소하기</Text>
            </TouchableOpacity>
          )}
          {needsFeed && (
            <TouchableOpacity
              style={styles.maintainBtn}
              onPress={async () => { await feedFish(); Alert.alert('먹이 공급 완료!', '물고기들이 배불러요.'); }}
            >
              <Text style={styles.maintainBtnText}>먹이 주기</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* 어항 슬롯 그리드 */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.grid}>
          {Array(MAX_AQUARIUM_SLOTS).fill(null).map((_, idx) => {
            const slot = slots[idx];
            const fish = slot ? FISH_DATA.find(f => f.id === slot.fishId) : null;

            if (!fish) {
              return (
                <TouchableOpacity
                  key={idx}
                  style={[styles.slot, styles.slotEmpty]}
                  onPress={() => setShowAddModal(true)}
                >
                  <Text style={styles.slotPlusIcon}>+</Text>
                  <Text style={styles.slotEmptyText}>물고기 추가</Text>
                </TouchableOpacity>
              );
            }

            return (
              <TouchableOpacity
                key={idx}
                style={styles.slot}
                onLongPress={() => handleRemove(idx)}
                activeOpacity={0.8}
              >
                <LinearGradient colors={fish.cardColor || ['#1a2a4a', '#2a3a5a']} style={styles.slotGrad}>
                  <Image
                    source={FISH_IMAGES[fish.id]}
                    style={styles.slotFishImage}
                    resizeMode="contain"
                  />
                  <Text style={styles.slotFishName} numberOfLines={1}>{fish.name}</Text>
                  <View style={[styles.rarityBadge, { backgroundColor: RARITY_COLOR[fish.rarity] }]}>
                    <Text style={styles.rarityBadgeText}>{RARITY_LABEL[fish.rarity]}</Text>
                  </View>
                  <Text style={styles.slotWeight}>⚖️ {slot?.weight ?? fish.weight ?? 1}</Text>
                  <Text style={styles.slotEarning}>+1🪙/30분</Text>
                </LinearGradient>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.hint}>💡 물고기 꾹 누르면 꺼낼 수 있어요</Text>
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* 물고기 추가 모달 */}
      <Modal visible={showAddModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.addModal}>
            <Text style={styles.addModalTitle}>어항에 넣을 물고기 선택</Text>
            {availableFish.length === 0 ? (
              <Text style={styles.noFishText}>
                넣을 수 있는 물고기가 없어요.{'\n'}낚시를 더 해보세요!
              </Text>
            ) : (
              <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false}>
                {availableFish.map(fish => (
                  <TouchableOpacity
                    key={fish.id}
                    style={styles.addFishItem}
                    onPress={() => handleAddFish(fish.id)}
                  >
                    <Image
                      source={FISH_IMAGES[fish.id]}
                      style={styles.addFishImage}
                      resizeMode="contain"
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.addFishName}>{fish.name}</Text>
                      <Text style={styles.addFishCount}>
                        보유 {collection[fish.id]?.count ?? 0}마리
                      </Text>
                    </View>
                    <View style={[styles.rarityBadge, { backgroundColor: RARITY_COLOR[fish.rarity] }]}>
                      <Text style={styles.rarityBadgeText}>{RARITY_LABEL[fish.rarity]}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
            <TouchableOpacity
              style={styles.addModalCloseBtn}
              onPress={() => setShowAddModal(false)}
            >
              <Text style={styles.addModalCloseBtnText}>닫기</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 60, paddingBottom: 10, alignItems: 'center' },
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold', letterSpacing: 1 },
  headerSub: { color: '#7fb3d3', fontSize: 13, marginTop: 4 },
  earningsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(241,196,15,0.1)',
    borderRadius: 16,
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(241,196,15,0.3)',
  },
  earningsLeft: { flex: 1 },
  earningsLabel: { color: '#f1c40f', fontSize: 12, fontWeight: '600' },
  earningsAmount: { color: '#fff', fontSize: 22, fontWeight: 'bold', marginVertical: 2 },
  earningsNote: { color: '#7fb3d3', fontSize: 11 },
  collectBtn: {
    backgroundColor: '#f1c40f',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  collectBtnDisabled: { backgroundColor: '#2c3e50', opacity: 0.5 },
  collectBtnText: { color: '#000', fontWeight: 'bold', fontSize: 13 },
  scrollContent: { paddingHorizontal: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  slot: {
    width: SLOT_SIZE,
    height: SLOT_SIZE + 20,
    borderRadius: 16,
    overflow: 'hidden',
  },
  slotGrad: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    gap: 4,
  },
  slotEmpty: {
    backgroundColor: '#0d1f3c',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.08)',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotPlusIcon: { color: '#1e6091', fontSize: 32, fontWeight: 'bold' },
  slotEmptyText: { color: '#4a6a8a', fontSize: 11, marginTop: 4 },
  slotFishEmoji: { fontSize: 44 },
  slotFishImage: { width: SLOT_SIZE - 32, height: SLOT_SIZE - 48 },
  slotFishName: { color: '#fff', fontSize: 12, fontWeight: 'bold', textAlign: 'center' },
  rarityBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  rarityBadgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  slotWeight: { color: 'rgba(255,255,255,0.7)', fontSize: 10, marginTop: 2 },
  slotEarning: { color: 'rgba(255,255,255,0.6)', fontSize: 10, marginTop: 2 },
  warningText: { color: '#e74c3c', fontSize: 11, marginTop: 4 },
  maintainRow: { flexDirection: 'row', gap: 10, marginTop: 8, justifyContent: 'center' },
  maintainBtn: { backgroundColor: '#1e6091', borderRadius: 20, paddingVertical: 6, paddingHorizontal: 16 },
  maintainBtnText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  hint: { color: '#4a6a8a', fontSize: 12, textAlign: 'center', marginTop: 16 },
  // 추가 모달
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'flex-end',
  },
  addModal: {
    backgroundColor: '#0d1f3c',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '70%',
  },
  addModalTitle: {
    color: '#fff', fontSize: 18, fontWeight: 'bold',
    textAlign: 'center', marginBottom: 16,
  },
  noFishText: {
    color: '#7fb3d3', textAlign: 'center',
    fontSize: 14, paddingVertical: 30, lineHeight: 22,
  },
  addFishItem: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 12, padding: 12, marginBottom: 8,
  },
  addFishEmoji: { fontSize: 32, marginRight: 12 },
  addFishImage: { width: 48, height: 48, marginRight: 12 },
  addFishName: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
  addFishCount: { color: '#7fb3d3', fontSize: 12, marginTop: 2 },
  addModalCloseBtn: {
    backgroundColor: '#1e6091', borderRadius: 20,
    paddingVertical: 12, alignItems: 'center', marginTop: 12,
  },
  addModalCloseBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
});
