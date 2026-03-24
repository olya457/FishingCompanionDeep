import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Image,
  Pressable,
  useWindowDimensions,
  ScrollView,
  ImageSourcePropType,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'AnchorHub'>;

const bg = require('../assets/wallpaper/bg_loader.png');
const logo = require('../assets/senves.png');
const buttonBg = require('../assets/wallpaper/onb_button_bg.png');
const panelBg = require('../assets/wallpaper/onb_panel.png');

const FISH = [
  require('../assets/fish/fish_1.png'),
  require('../assets/fish/fish_2.png'),
  require('../assets/fish/fish_3.png'),
] as const;

const WALLPAPERS = [
  require('../assets/wallpaper/wallpaper_1.png'),
  require('../assets/wallpaper/wallpaper_2.png'),
  require('../assets/wallpaper/wallpaper_3.png'),
  require('../assets/wallpaper/wallpaper_4.png'),
  require('../assets/wallpaper/wallpaper_5.png'),
] as const;

type FishKind = 0 | 1 | 2;

const KEY_DAY = 'anchor_hub_day';
const KEY_FISH = 'anchor_hub_fish';
const KEY_CATCH_DAY = 'tide_play_day';
const KEY_CATCH_COUNT = 'tide_play_count';
const KEY_WALLPAPER_DAY = 'anchor_hub_wallpaper_day';
const KEY_WALLPAPER_INDEX = 'anchor_hub_wallpaper_index';

const MAX_POINTS = 15;

function todayKeyLocal(): string {
  const date = new Date();
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function randInt(min: number, max: number): number {
  return Math.floor(min + Math.random() * (max - min + 1));
}

function ActionButton({
  title,
  width,
  height,
  onPress,
}: {
  title: string;
  width: number;
  height: number;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.buttonPress}>
      <ImageBackground source={buttonBg} resizeMode="stretch" style={[styles.buttonBg, { width, height }]}>
        <Text style={styles.buttonText} numberOfLines={1}>
          {title}
        </Text>
      </ImageBackground>
    </Pressable>
  );
}

export default function AnchorHubScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isVerySmall = height < 680;
  const isSmall = height < 760;
  const isNarrow = width < 360;

  const horizontalPad = isNarrow ? 14 : 18;
  const topPad = insets.top + (isVerySmall ? 8 : 14);
  const bottomPad = insets.bottom + (isVerySmall ? 90 : 108);

  const topButtonW = Math.min(220, Math.round(width * 0.48));
  const topButtonH = isVerySmall ? 50 : 56;

  const panelW = Math.min(430, width - horizontalPad * 2);
  const panelMinH = isVerySmall ? 420 : isSmall ? 470 : 520;

  const mainButtonW = panelW - 34;
  const mainButtonH = isVerySmall ? 54 : 60;

  const halfButtonW = Math.floor((panelW - 34 - 10) / 2);
  const halfButtonH = isVerySmall ? 52 : 58;

  const fishCardW = isVerySmall ? 106 : 118;
  const fishCardH = isVerySmall ? 80 : 90;
  const fishW = isVerySmall ? 86 : 100;
  const fishH = isVerySmall ? 56 : 64;

  const previewW = panelW - 34;
  const previewH = isVerySmall ? 118 : 146;

  const [roundProgress, setRoundProgress] = useState<number>(0);
  const [dailyFish, setDailyFish] = useState<FishKind>(0);
  const [wallpaperIndex, setWallpaperIndex] = useState<number>(0);

  const fishSource: ImageSourcePropType = useMemo(() => FISH[dailyFish], [dailyFish]);
  const wallpaperSource: ImageSourcePropType = useMemo(() => WALLPAPERS[wallpaperIndex], [wallpaperIndex]);

  const dailyData = useMemo(() => {
    if (dailyFish === 0) {
      return {
        title: 'River Drift',
        note: 'A calmer daily entry with a smoother pace and an easier warm-up.',
        badge: 'Soft pace',
      };
    }
    if (dailyFish === 1) {
      return {
        title: 'Silver Route',
        note: 'A brighter daily selection with balanced rhythm and clear progress.',
        badge: 'Mid flow',
      };
    }
    return {
      title: 'Deep Current',
      note: 'A stronger daily focus with a more active tempo and denser movement.',
      badge: 'High push',
    };
  }, [dailyFish]);

  const progressText = useMemo(() => {
    if (roundProgress <= 0) {
      return 'Fresh start';
    }
    if (roundProgress >= MAX_POINTS - 1) {
      return 'Almost complete';
    }
    if (roundProgress >= Math.floor(MAX_POINTS * 0.6)) {
      return 'Good rhythm';
    }
    return 'In progress';
  }, [roundProgress]);

  const spotlightText = useMemo(() => {
    if (wallpaperIndex === 0) {
      return 'A lighter view for a softer start and a cleaner daily overview.';
    }
    if (wallpaperIndex === 1) {
      return 'A more active mood to make the main space feel less repetitive.';
    }
    if (wallpaperIndex === 2) {
      return 'A deeper backdrop for a more focused session inside the hub.';
    }
    if (wallpaperIndex === 3) {
      return 'A richer daily card that gives the screen more movement and depth.';
    }
    return 'A rotating visual scene that keeps the main screen feeling fresh.';
  }, [wallpaperIndex]);

  const loadDailyFish = useCallback(async () => {
    try {
      const today = todayKeyLocal();
      const savedDay = await AsyncStorage.getItem(KEY_DAY);
      const savedFish = await AsyncStorage.getItem(KEY_FISH);

      if (savedDay === today && savedFish != null) {
        const parsed = Number(savedFish);
        if (parsed === 0 || parsed === 1 || parsed === 2) {
          setDailyFish(parsed as FishKind);
          return;
        }
      }

      const nextFish = randInt(0, 2) as FishKind;
      await AsyncStorage.multiSet([
        [KEY_DAY, today],
        [KEY_FISH, String(nextFish)],
      ]);
      setDailyFish(nextFish);
    } catch {
      setDailyFish(0);
    }
  }, []);

  const loadRoundProgress = useCallback(async () => {
    try {
      const today = todayKeyLocal();
      const savedDay = await AsyncStorage.getItem(KEY_CATCH_DAY);
      const savedCount = await AsyncStorage.getItem(KEY_CATCH_COUNT);
      const total = savedCount ? Number(savedCount) : 0;

      if (savedDay === today && Number.isFinite(total)) {
        setRoundProgress(Math.max(0, total) % MAX_POINTS);
      } else {
        await AsyncStorage.multiSet([
          [KEY_CATCH_DAY, today],
          [KEY_CATCH_COUNT, '0'],
        ]);
        setRoundProgress(0);
      }
    } catch {
      setRoundProgress(0);
    }
  }, []);

  const loadWallpaper = useCallback(async () => {
    try {
      const today = todayKeyLocal();
      const savedDay = await AsyncStorage.getItem(KEY_WALLPAPER_DAY);
      const savedIndex = await AsyncStorage.getItem(KEY_WALLPAPER_INDEX);

      if (savedDay === today && savedIndex != null) {
        const parsed = Number(savedIndex);
        if (Number.isFinite(parsed) && parsed >= 0 && parsed < WALLPAPERS.length) {
          setWallpaperIndex(parsed);
          return;
        }
      }

      const nextIndex = randInt(0, WALLPAPERS.length - 1);
      await AsyncStorage.multiSet([
        [KEY_WALLPAPER_DAY, today],
        [KEY_WALLPAPER_INDEX, String(nextIndex)],
      ]);
      setWallpaperIndex(nextIndex);
    } catch {
      setWallpaperIndex(0);
    }
  }, []);

  const loadAll = useCallback(async () => {
    await Promise.all([loadDailyFish(), loadRoundProgress(), loadWallpaper()]);
  }, [loadDailyFish, loadRoundProgress, loadWallpaper]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [loadAll])
  );

  return (
    <ImageBackground source={bg} style={styles.bg} resizeMode="cover">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: topPad,
            paddingBottom: bottomPad,
            paddingHorizontal: horizontalPad,
          },
        ]}
      >
        <View style={styles.topRow}>
          <Image
            source={logo}
            resizeMode="cover"
            style={[
              styles.logo,
              {
                width: isVerySmall ? 86 : 100,
                height: isVerySmall ? 86 : 100,
                borderRadius: 22,
              },
            ]}
          />

          <ActionButton
            title="APP NOTE"
            width={topButtonW}
            height={topButtonH}
            onPress={() => navigation.navigate('HarborNote')}
          />
        </View>

        <ImageBackground
          source={panelBg}
          resizeMode="stretch"
          style={[
            styles.panel,
            {
              width: panelW,
              minHeight: panelMinH,
              marginTop: isVerySmall ? 16 : 20,
            },
          ]}
        >
          <View style={styles.panelHeader}>
            <Text style={[styles.panelTitle, { fontSize: isVerySmall ? 18 : 20 }]}>
              Anchor Hub
            </Text>
            <Text style={[styles.panelSubtitle, { fontSize: isVerySmall ? 12 : 13 }]}>
              Daily center with activity, notes, reference blocks and story entry points.
            </Text>
          </View>

          <ImageBackground
            source={wallpaperSource}
            resizeMode="cover"
            style={[
              styles.previewCard,
              {
                width: previewW,
                height: previewH,
                marginTop: isVerySmall ? 12 : 14,
              },
            ]}
            imageStyle={styles.previewImage}
          >
            <View style={styles.previewOverlay}>
              <Text style={styles.previewTitle}>Daily Spotlight</Text>
              <Text style={styles.previewText}>{spotlightText}</Text>
            </View>
          </ImageBackground>

          <View style={[styles.fishRow, { marginTop: isVerySmall ? 12 : 14 }]}>
            <View style={[styles.fishBox, { width: fishCardW, height: fishCardH }]}>
              <Image source={fishSource} resizeMode="contain" style={{ width: fishW, height: fishH }} />
            </View>

            <View style={styles.statusBlock}>
              <Text style={[styles.dailyTitle, { fontSize: isVerySmall ? 16 : 18 }]}>
                {dailyData.title}
              </Text>
              <Text style={[styles.dailyNote, { fontSize: isVerySmall ? 11 : 12 }]}>
                {dailyData.note}
              </Text>

              <View style={styles.metricsRow}>
                <View style={styles.metricMain}>
                  <Text style={styles.metricMainText}>
                    {roundProgress}/{MAX_POINTS}
                  </Text>
                </View>
                <View style={styles.metricSmall}>
                  <Text style={styles.metricSmallText}>{progressText}</Text>
                </View>
                <View style={styles.metricSmall}>
                  <Text style={styles.metricSmallText}>{dailyData.badge}</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={[styles.buttonsBlock, { marginTop: isVerySmall ? 14 : 16 }]}>
            <ActionButton
              title="OPEN TIDE PLAY"
              width={mainButtonW}
              height={mainButtonH}
              onPress={() => navigation.navigate('TidePlay')}
            />
          </View>

          <View style={[styles.rowButtons, { marginTop: isVerySmall ? 10 : 12 }]}>
            <ActionButton
              title="DECK GUIDE"
              width={halfButtonW}
              height={halfButtonH}
              onPress={() => navigation.navigate('DeckGuide', { tipId: 'tip1' })}
            />
            <ActionButton
              title="DOCK WORDS"
              width={halfButtonW}
              height={halfButtonH}
              onPress={() => navigation.navigate('DockWords')}
            />
          </View>

          <View style={[styles.rowButtons, { marginTop: isVerySmall ? 10 : 12 }]}>
            <ActionButton
              title="CATCH BOARD"
              width={halfButtonW}
              height={halfButtonH}
              onPress={() => navigation.navigate('CatchBoard')}
            />
            <ActionButton
              title="ECHO LOG"
              width={halfButtonW}
              height={halfButtonH}
              onPress={() => navigation.navigate('EchoLog')}
            />
          </View>

          <View style={[styles.buttonsBlock, { marginTop: isVerySmall ? 10 : 12 }]}>
            <ActionButton
              title="DRIFT TALES"
              width={mainButtonW}
              height={halfButtonH}
              onPress={() => navigation.navigate('DriftTales', { storyId: 'story1' })}
            />
          </View>
        </ImageBackground>
      </ScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: {
    flex: 1,
  },

  content: {
    alignItems: 'center',
  },

  topRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },

  logo: {
    overflow: 'hidden',
  },

  buttonPress: {
    alignSelf: 'center',
  },

  buttonBg: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  buttonText: {
    color: '#1B1B1B',
    fontWeight: '900',
    letterSpacing: 0.4,
    textAlign: 'center',
    fontSize: 14,
    paddingHorizontal: 12,
  },

  panel: {
    alignItems: 'center',
    paddingTop: 18,
    paddingBottom: 20,
    paddingHorizontal: 17,
  },

  panelHeader: {
    width: '100%',
    alignItems: 'center',
  },

  panelTitle: {
    color: '#1B1B1B',
    fontWeight: '900',
    letterSpacing: 0.6,
    textAlign: 'center',
  },

  panelSubtitle: {
    color: '#2B2B2B',
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 17,
    paddingHorizontal: 8,
  },

  previewCard: {
    overflow: 'hidden',
    borderRadius: 18,
    justifyContent: 'flex-end',
  },

  previewImage: {
    borderRadius: 18,
  },

  previewOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.22)',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },

  previewTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 0.45,
    fontSize: 15,
  },

  previewText: {
    color: '#F6F6F6',
    fontWeight: '600',
    lineHeight: 16,
    marginTop: 4,
    fontSize: 12,
  },

  fishRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  fishBox: {
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },

  statusBlock: {
    flex: 1,
  },

  dailyTitle: {
    color: '#1B1B1B',
    fontWeight: '900',
    letterSpacing: 0.4,
  },

  dailyNote: {
    color: '#2D2D2D',
    fontWeight: '600',
    lineHeight: 16,
    marginTop: 4,
    paddingRight: 2,
  },

  metricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
    alignItems: 'center',
  },

  metricMain: {
    minWidth: 74,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.68)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  metricMainText: {
    color: '#1B1B1B',
    fontWeight: '900',
    letterSpacing: 0.35,
    fontSize: 16,
  },

  metricSmall: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  metricSmallText: {
    color: '#1B1B1B',
    fontWeight: '800',
    letterSpacing: 0.2,
    fontSize: 11,
  },

  buttonsBlock: {
    width: '100%',
    alignItems: 'center',
  },

  rowButtons: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
});