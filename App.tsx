import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar, Platform, Animated } from 'react-native';
import HomeScreen from './src/screens/HomeScreen';
import CollectionScreen from './src/screens/CollectionScreen';
import AquariumScreen from './src/screens/AquariumScreen';
import ShopScreen from './src/screens/ShopScreen';

type Tab = 'home' | 'collection' | 'aquarium' | 'shop';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('home');

  const iconScales = {
    home: useState(new Animated.Value(1))[0],
    collection: useState(new Animated.Value(1))[0],
    aquarium: useState(new Animated.Value(1))[0],
    shop: useState(new Animated.Value(1))[0],
  } as Record<Tab, Animated.Value>;

  const handleTabPress = (tabKey: Tab) => {
    // bounce animation
    Animated.sequence([
      Animated.timing(iconScales[tabKey], { toValue: 1.4, duration: 100, useNativeDriver: true }),
      Animated.spring(iconScales[tabKey], { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
    setActiveTab(tabKey);
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="#0a1628" />

      <View style={styles.screen}>
        {activeTab === 'home' && <HomeScreen />}
        {activeTab === 'collection' && <CollectionScreen />}
        {activeTab === 'aquarium' && <AquariumScreen />}
        {activeTab === 'shop' && <ShopScreen />}
      </View>

      <View style={styles.tabBar}>
        {(
          [
            { key: 'home',       icon: '🎣', label: '낚시터' },
            { key: 'collection', icon: '📖', label: '도감'   },
            { key: 'aquarium',   icon: '🐠', label: '어항'   },
            { key: 'shop',       icon: '🏪', label: '상점'   },
          ] as const
        ).map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={styles.tabItem}
            onPress={() => handleTabPress(tab.key)}
          >
            <Animated.Text
              style={[
                styles.tabIcon,
                activeTab === tab.key && styles.tabIconActive,
                { transform: [{ scale: iconScales[tab.key] }] },
              ]}
            >
              {tab.icon}
            </Animated.Text>
            <Text style={[styles.tabLabel, activeTab === tab.key && styles.tabLabelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0a1628' },
  screen: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#0d1f3c',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
    paddingBottom: Platform.OS === 'ios' ? 20 : 8,
  },
  tabItem: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  tabIcon: { fontSize: 26, opacity: 0.4 },
  tabIconActive: { opacity: 1 },
  tabLabel: { fontSize: 10, color: '#4a6a8a', marginTop: 3 },
  tabLabelActive: { color: '#7fb3d3', fontWeight: '600' },
});
