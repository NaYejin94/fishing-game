import { useMemo } from 'react';
import { Weather, WeatherType } from '../types';

const WEATHER_DATA: Record<WeatherType, Weather> = {
  sunny: {
    type: 'sunny',
    emoji: '☀️',
    label: '맑음',
    rarityBonus: {},
    waitTimeMultiplier: 1.0,
    biteWindowBonus: 0,
  },
  cloudy: {
    type: 'cloudy',
    emoji: '⛅',
    label: '흐림',
    rarityBonus: { B: 0.10 },
    waitTimeMultiplier: 1.0,
    biteWindowBonus: 0,
  },
  rainy: {
    type: 'rainy',
    emoji: '🌧️',
    label: '비',
    rarityBonus: { A: 0.05 },
    waitTimeMultiplier: 0.7,  // 대기시간 -30%
    biteWindowBonus: 0,
  },
  storm: {
    type: 'storm',
    emoji: '⛈️',
    label: '폭풍',
    rarityBonus: { S: 0.03 },
    waitTimeMultiplier: 1.0,
    biteWindowBonus: -500,   // 바이트 윈도우 -0.5초
  },
};

// 1시간마다 바뀌는 날씨 (시각 기반으로 결정, 저장 불필요)
function getWeatherByHour(): WeatherType {
  const hour = new Date().getHours();
  // 시간대를 시드로 사용해 날씨 결정
  const index = (hour * 7 + 3) % 10;
  if (index < 4) return 'sunny';
  if (index < 6) return 'cloudy';
  if (index < 8) return 'rainy';
  return 'storm';
}

export function useWeather() {
  const weather = useMemo(() => {
    const type = getWeatherByHour();
    return WEATHER_DATA[type];
  }, []);

  return { weather };
}
