import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Image,
  Pressable,
  ScrollView,
  useWindowDimensions,
  Animated,
  Easing,
  Modal,
  Share,
  BackHandler,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { getWallet, spendFish, type Wallet } from '../storage/fishWallet';

type Props = NativeStackScreenProps<RootStackParamList, 'CatchBoard'>;

type TabKey = 'wallpapers' | 'advice' | 'stories';
type StoryId = 'story1' | 'story2';
type TipId = 'tip1' | 'tip2' | 'tip3' | 'tip4' | 'tip5';
type WallpaperId = 'w1' | 'w2' | 'w3' | 'w4' | 'w5';

const bg = require('../assets/wallpaper/bg_loader.png');
const panel = require('../assets/wallpaper/onb_panel.png');
const btnBg = require('../assets/wallpaper/onb_button_bg.png');

const fish1 = require('../assets/fish/fish_1.png');
const fish2 = require('../assets/fish/fish_2.png');
const fish3 = require('../assets/fish/fish_3.png');

const storyImg1 = require('../assets/stories/story_1.png');
const storyImg2 = require('../assets/stories/story_2.png');

const w1 = require('../assets/wallpaper/wallpaper_1.png');
const w2 = require('../assets/wallpaper/wallpaper_2.png');
const w3 = require('../assets/wallpaper/wallpaper_3.png');
const w4 = require('../assets/wallpaper/wallpaper_4.png');
const w5 = require('../assets/wallpaper/wallpaper_5.png');

const COST_WALLPAPER = 15;
const COST_TIP = 15;
const COST_STORY = 15;

const KEY_UNLOCK_WALLPAPERS = 'catch_board_unlock_wallpapers_v3';
const KEY_UNLOCK_STORIES = 'catch_board_unlock_stories_v3';
const KEY_UNLOCK_TIPS = 'catch_board_unlock_tips_v3';
const KEY_LAST_TAB = 'catch_board_last_tab_v1';

function clampBoolRecord<T extends string>(obj: unknown, keys: readonly T[]): Record<T, boolean> {
  const source = typeof obj === 'object' && obj !== null ? (obj as Record<string, unknown>) : {};
  const out = {} as Record<T, boolean>;
  keys.forEach(key => {
    out[key] = source[key] === true;
  });
  return out;
}

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) {
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function MarketTabButton({
  title,
  active,
  onPress,
  width,
  height,
}: {
  title: string;
  active: boolean;
  onPress: () => void;
  width: number;
  height: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={12}
      android_ripple={{ color: 'rgba(0,0,0,0.10)' }}
      style={styles.tabPress}
    >
      <ImageBackground
        source={btnBg}
        resizeMode="stretch"
        style={[
          styles.tabBtn,
          {
            width,
            height,
            opacity: active ? 1 : 0.68,
            transform: [{ scale: active ? 1 : 0.985 }],
          },
        ]}
      >
        <Text style={[styles.tabBtnText, { opacity: active ? 1 : 0.8 }]} numberOfLines={1}>
          {title}
        </Text>
      </ImageBackground>
    </Pressable>
  );
}

function ActionButton({
  title,
  onPress,
  disabled,
  width,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  width?: number;
}) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={styles.actionPress}>
      <ImageBackground
        source={btnBg}
        resizeMode="stretch"
        style={[
          styles.actionBtn,
          {
            width: width ?? 140,
            opacity: disabled ? 0.55 : 1,
          },
        ]}
      >
        <Text style={styles.actionBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.9}>
          {title}
        </Text>
      </ImageBackground>
    </Pressable>
  );
}

function CostRow({
  fishImage,
  cost,
  label,
}: {
  fishImage: any;
  cost: number;
  label?: string;
}) {
  return (
    <View style={styles.costRow}>
      <Image source={fishImage} resizeMode="contain" style={styles.costFish} />
      <Text style={styles.costText}>
        {cost}
        {label ? ` · ${label}` : ''}
      </Text>
    </View>
  );
}

export default function CatchBoardScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isTiny = height < 700;
  const isSmall = height < 780;

  const sizes = useMemo(() => {
    const top = insets.top + (isTiny ? 10 : 16);
    const bottom = insets.bottom + (isTiny ? 12 : 18);

    const panelW = Math.min(460, width - (isTiny ? 22 : 28));
    const panelPad = isTiny ? 14 : 16;

    const headerH = isTiny ? 54 : 58;
    const reserved = top + bottom + headerH + (isTiny ? 14 : 18);
    const panelH = Math.max(isTiny ? 420 : 450, Math.min(800, height - reserved));

    const cardW = panelW - panelPad * 2;
    const thumbW = isTiny ? 88 : 102;
    const thumbH = isTiny ? 132 : 152;
    const wallpaperRowH = isTiny ? 194 : 206;

    const titleFont = isTiny ? 15 : 17;
    const subFont = isTiny ? 12 : 13;
    const headerFont = isTiny ? 18 : 20;

    const tabH = isTiny ? 44 : 48;
    const tabW = Math.min(150, Math.floor((panelW - panelPad * 2 - 12) / 2));
    const tabWideW = Math.min(panelW - panelPad * 2, tabW * 2 + 12);

    const panelTopPad = isTiny ? 14 : 16;
    const modalW = Math.min(440, width - 36);
    const modalImgH = Math.max(220, Math.min(isTiny ? 330 : 420, height - (isTiny ? 320 : 340)));

    return {
      top,
      bottom,
      panelW,
      panelH,
      panelPad,
      cardW,
      thumbW,
      thumbH,
      wallpaperRowH,
      titleFont,
      subFont,
      headerFont,
      tabH,
      tabW,
      tabWideW,
      headerH,
      panelTopPad,
      modalW,
      modalImgH,
    };
  }, [height, insets.bottom, insets.top, isTiny, width]);

  const panelIn = useRef(new Animated.Value(0)).current;
  const listIn = useRef(new Animated.Value(0)).current;

  const [tab, setTab] = useState<TabKey>('wallpapers');
  const [wallet, setWallet] = useState<Wallet>({ f0: 0, f1: 0, f2: 0 });

  const [unlockWallpapers, setUnlockWallpapers] = useState<Record<WallpaperId, boolean>>({
    w1: false,
    w2: false,
    w3: false,
    w4: false,
    w5: false,
  });

  const [unlockStories, setUnlockStories] = useState<Record<StoryId, boolean>>({
    story1: false,
    story2: false,
  });

  const [unlockTips, setUnlockTips] = useState<Record<TipId, boolean>>({
    tip1: false,
    tip2: false,
    tip3: false,
    tip4: false,
    tip5: false,
  });

  const [preview, setPreview] = useState<{ id: WallpaperId; img: any; title: string } | null>(null);

  const wallpapers = useMemo(
    () => [
      { id: 'w1' as const, title: 'North Current', img: w1, subtitle: 'Quiet dark surface with a cleaner mood.' },
      { id: 'w2' as const, title: 'Harbor Light', img: w2, subtitle: 'A brighter board with softer contrast.' },
      { id: 'w3' as const, title: 'Deep Route', img: w3, subtitle: 'A denser scene for a more focused look.' },
      { id: 'w4' as const, title: 'Calm Drift', img: w4, subtitle: 'A lighter motion with more open space.' },
      { id: 'w5' as const, title: 'Late Tide', img: w5, subtitle: 'A deeper evening tone for the main view.' },
    ],
    []
  );

  const stories = useMemo(
    () => [
      { id: 'story1' as const, title: 'Silence Before Dawn', img: storyImg1, subtitle: 'A quieter story with an early-water tone.' },
      { id: 'story2' as const, title: 'A Day Without a Bite', img: storyImg2, subtitle: 'A slower entry about patience and rhythm.' },
    ],
    []
  );

  const tips = useMemo(
    () => [
      { id: 'tip1' as const, title: 'Don’t start with long casts', subtitle: 'Shorter openings help you read the water first.' },
      { id: 'tip2' as const, title: 'Change the rhythm, not just the tackle', subtitle: 'Small tempo shifts often matter more.' },
      { id: 'tip3' as const, title: 'Watch the water, not just the float', subtitle: 'Surface movement often gives the first clue.' },
      { id: 'tip4' as const, title: 'Don’t ignore pauses', subtitle: 'Stillness can be part of the pattern.' },
      { id: 'tip5' as const, title: 'Record not only the catch', subtitle: 'Conditions help you understand the day later.' },
    ],
    []
  );

  const runEnter = useCallback(() => {
    panelIn.setValue(0);
    listIn.setValue(0);

    Animated.parallel([
      Animated.timing(panelIn, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(listIn, {
        toValue: 1,
        duration: 240,
        delay: 90,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [listIn, panelIn]);

  const refreshWallet = useCallback(async () => {
    const nextWallet = await getWallet();
    setWallet(nextWallet);
  }, []);

  const loadAll = useCallback(async () => {
    const [savedWallet, savedWallpapers, savedStories, savedTips, savedTab] = await Promise.all([
      getWallet(),
      readJson(KEY_UNLOCK_WALLPAPERS, {}),
      readJson(KEY_UNLOCK_STORIES, {}),
      readJson(KEY_UNLOCK_TIPS, {}),
      AsyncStorage.getItem(KEY_LAST_TAB),
    ]);

    setWallet(savedWallet);
    setUnlockWallpapers(clampBoolRecord<WallpaperId>(savedWallpapers, ['w1', 'w2', 'w3', 'w4', 'w5'] as const));
    setUnlockStories(clampBoolRecord<StoryId>(savedStories, ['story1', 'story2'] as const));
    setUnlockTips(clampBoolRecord<TipId>(savedTips, ['tip1', 'tip2', 'tip3', 'tip4', 'tip5'] as const));

    if (savedTab === 'wallpapers' || savedTab === 'advice' || savedTab === 'stories') {
      setTab(savedTab);
    }
  }, []);

  const persistUnlock = useCallback(
    async (kind: 'wallpapers' | 'stories' | 'tips', nextValue: Record<string, boolean>) => {
      const key =
        kind === 'wallpapers'
          ? KEY_UNLOCK_WALLPAPERS
          : kind === 'stories'
            ? KEY_UNLOCK_STORIES
            : KEY_UNLOCK_TIPS;

      await writeJson(key, nextValue);
    },
    []
  );

  const persistTab = useCallback(async (nextTab: TabKey) => {
    try {
      await AsyncStorage.setItem(KEY_LAST_TAB, nextTab);
    } catch {}
  }, []);

  const setTabWithSave = useCallback(
    (nextTab: TabKey) => {
      setTab(nextTab);
      persistTab(nextTab);
    },
    [persistTab]
  );

  useEffect(() => {
    loadAll();
    runEnter();
  }, [loadAll, runEnter]);

  useFocusEffect(
    useCallback(() => {
      navigation.setOptions?.({ gestureEnabled: false, fullScreenGestureEnabled: false });

      if (Platform.OS === 'android') {
        const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
        loadAll();
        return () => sub.remove();
      }

      loadAll();
      return undefined;
    }, [loadAll, navigation])
  );

  useEffect(() => {
    runEnter();
  }, [runEnter, tab]);

  const doExchangeWallpaper = useCallback(
    async (id: WallpaperId, img: any, title: string) => {
      if (unlockWallpapers[id]) {
        setPreview({ id, img, title });
        return;
      }

      const ok = await spendFish(1, COST_WALLPAPER);
      if (!ok) {
        return;
      }

      const nextUnlock: Record<WallpaperId, boolean> = { ...unlockWallpapers, [id]: true };
      setUnlockWallpapers(nextUnlock);
      await persistUnlock('wallpapers', nextUnlock);
      await refreshWallet();
      setPreview({ id, img, title });
    },
    [persistUnlock, refreshWallet, unlockWallpapers]
  );

  const doExchangeStory = useCallback(
    async (id: StoryId) => {
      if (unlockStories[id]) {
        navigation.navigate('DriftTales', { storyId: id });
        return;
      }

      const ok = await spendFish(2, COST_STORY);
      if (!ok) {
        return;
      }

      const nextUnlock: Record<StoryId, boolean> = { ...unlockStories, [id]: true };
      setUnlockStories(nextUnlock);
      await persistUnlock('stories', nextUnlock);
      await refreshWallet();
      navigation.navigate('DriftTales', { storyId: id });
    },
    [navigation, persistUnlock, refreshWallet, unlockStories]
  );

  const doExchangeTip = useCallback(
    async (id: TipId) => {
      if (unlockTips[id]) {
        navigation.navigate('DeckGuide', { tipId: id });
        return;
      }

      const ok = await spendFish(0, COST_TIP);
      if (!ok) {
        return;
      }

      const nextUnlock: Record<TipId, boolean> = { ...unlockTips, [id]: true };
      setUnlockTips(nextUnlock);
      await persistUnlock('tips', nextUnlock);
      await refreshWallet();
      navigation.navigate('DeckGuide', { tipId: id });
    },
    [navigation, persistUnlock, refreshWallet, unlockTips]
  );

  const onShareWallpaper = useCallback(async () => {
    if (!preview) {
      return;
    }

    try {
      await Share.share({
        message: `Unlocked wallpaper: ${preview.title}`,
      });
    } catch {}
  }, [preview]);

  const closeOnlyByX = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const canBuyWall = wallet.f1 >= COST_WALLPAPER;
  const canBuyTip = wallet.f0 >= COST_TIP;
  const canBuyStory = wallet.f2 >= COST_STORY;

  return (
    <ImageBackground source={bg} style={styles.bg} resizeMode="cover">
      <View style={[styles.header, { paddingTop: sizes.top, minHeight: sizes.headerH }]}>
        <View style={styles.headerSide}>
          <Pressable hitSlop={12} onPress={closeOnlyByX} style={styles.closeWrap}>
            <Text style={styles.close}>×</Text>
          </Pressable>
        </View>

        <Text style={[styles.headerTitle, { fontSize: sizes.headerFont }]} numberOfLines={1}>
          CATCH BOARD
        </Text>

        <View style={styles.headerSide} />
      </View>

      <View style={{ flex: 1, alignItems: 'center', paddingBottom: sizes.bottom }}>
        <Animated.View
          style={{
            width: sizes.panelW,
            height: sizes.panelH,
            opacity: panelIn,
            transform: [
              { translateY: panelIn.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
              { scale: panelIn.interpolate({ inputRange: [0, 1], outputRange: [0.985, 1] }) },
            ],
          }}
        >
          <ImageBackground
            source={panel}
            resizeMode="stretch"
            style={[
              styles.panel,
              {
                height: sizes.panelH,
                paddingHorizontal: sizes.panelPad,
                paddingBottom: sizes.panelPad,
                paddingTop: sizes.panelTopPad,
              },
            ]}
          >
            <View style={[styles.summaryRow, { paddingVertical: isTiny ? 10 : 12 }]}>
              <View style={styles.fishCell}>
                <Image source={fish1} resizeMode="contain" style={[styles.fishIcon, { width: isTiny ? 42 : 44 }]} />
                <Text style={[styles.fishCount, { fontSize: isTiny ? 16 : 18 }]}>{wallet.f0}</Text>
                <Text style={styles.fishLabel}>Tips</Text>
              </View>
              <View style={styles.fishCell}>
                <Image source={fish2} resizeMode="contain" style={[styles.fishIcon, { width: isTiny ? 42 : 44 }]} />
                <Text style={[styles.fishCount, { fontSize: isTiny ? 16 : 18 }]}>{wallet.f1}</Text>
                <Text style={styles.fishLabel}>Walls</Text>
              </View>
              <View style={styles.fishCell}>
                <Image source={fish3} resizeMode="contain" style={[styles.fishIcon, { width: isTiny ? 42 : 44 }]} />
                <Text style={[styles.fishCount, { fontSize: isTiny ? 16 : 18 }]}>{wallet.f2}</Text>
                <Text style={styles.fishLabel}>Stories</Text>
              </View>
            </View>

            <View style={styles.marketInfoBox}>
              <Text style={styles.marketInfoTitle}>Board Overview</Text>
              <Text style={styles.marketInfoText}>
                Unlock visual themes, note cards and reading entries using the fish you already collected in play.
              </Text>
            </View>

            <View style={styles.tabsRow}>
              <MarketTabButton
                title="Market"
                active={tab === 'wallpapers'}
                onPress={() => setTabWithSave('wallpapers')}
                width={sizes.tabW}
                height={sizes.tabH}
              />
              <MarketTabButton
                title="Advice"
                active={tab === 'advice'}
                onPress={() => setTabWithSave('advice')}
                width={sizes.tabW}
                height={sizes.tabH}
              />
            </View>

            <View style={[styles.tabsRow, { marginTop: 10, justifyContent: 'center' }]}>
              <MarketTabButton
                title="Story"
                active={tab === 'stories'}
                onPress={() => setTabWithSave('stories')}
                width={sizes.tabWideW}
                height={sizes.tabH}
              />
            </View>

            <Animated.View
              style={{
                flex: 1,
                opacity: listIn,
                transform: [{ translateY: listIn.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
              }}
            >
              <Text style={[styles.tabIndicator, { marginTop: isTiny ? 8 : 10 }]}>
                {tab === 'wallpapers' ? 'WALL THEMES' : tab === 'advice' ? 'GUIDE NOTES' : 'TALE ACCESS'}
              </Text>

              <ScrollView
                style={{ flex: 1 }}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingTop: 10, paddingBottom: isSmall ? 18 : 22 }}
              >
                {tab === 'wallpapers' ? (
                  wallpapers.map(item => {
                    const unlocked = unlockWallpapers[item.id];

                    return (
                      <View
                        key={item.id}
                        style={[
                          styles.wallpaperRow,
                          {
                            width: sizes.cardW,
                            minHeight: sizes.wallpaperRowH,
                            paddingVertical: isTiny ? 10 : 12,
                          },
                        ]}
                      >
                        <View style={styles.wallpaperLeft}>
                          <Text style={[styles.rowTitle, { fontSize: sizes.titleFont }]}>{item.title}</Text>
                          <Text style={[styles.rowSub, { fontSize: sizes.subFont }]}>{item.subtitle}</Text>

                          <View style={styles.rowGap} />

                          {unlocked ? (
                            <Text style={styles.unlockedText}>Unlocked and ready to preview.</Text>
                          ) : (
                            <>
                              <Text style={styles.exchangeLabel}>Exchange with wall fish:</Text>
                              <View style={styles.rowGapSmall} />
                              <CostRow fishImage={fish2} cost={COST_WALLPAPER} label="preview unlock" />
                            </>
                          )}

                          <View style={styles.rowGap} />

                          <ActionButton
                            title={unlocked ? 'Open' : 'Exchange'}
                            onPress={() => doExchangeWallpaper(item.id, item.img, item.title)}
                            disabled={!unlocked && !canBuyWall}
                            width={144}
                          />

                          {!canBuyWall && !unlocked ? <Text style={styles.noFunds}>Not enough fish for this exchange</Text> : null}
                        </View>

                        <Pressable
                          onPress={() => {
                            if (unlocked) {
                              setPreview({ id: item.id, img: item.img, title: item.title });
                            }
                          }}
                          style={[
                            styles.thumb,
                            {
                              width: sizes.thumbW,
                              height: sizes.thumbH,
                              opacity: unlocked ? 1 : 0.88,
                            },
                          ]}
                        >
                          <Image source={item.img} resizeMode="cover" style={styles.thumbImg} />
                        </Pressable>
                      </View>
                    );
                  })
                ) : tab === 'advice' ? (
                  <View style={[styles.sectionCard, { width: sizes.cardW }]}>
                    {tips.map(item => {
                      const unlocked = unlockTips[item.id];

                      return (
                        <View key={item.id} style={styles.smallRow}>
                          <View style={styles.smallRowLeft}>
                            <Text style={[styles.smallTitle, { fontSize: isTiny ? 12 : 13 }]} numberOfLines={2}>
                              {item.title}
                            </Text>
                            <Text style={styles.smallSubtitle}>{item.subtitle}</Text>
                            <View style={styles.rowGapSmall} />
                            <CostRow fishImage={fish1} cost={COST_TIP} label="guide unlock" />
                          </View>

                          <ActionButton
                            title={unlocked ? 'Open' : 'Exchange'}
                            onPress={() => doExchangeTip(item.id)}
                            disabled={!unlocked && !canBuyTip}
                            width={122}
                          />
                        </View>
                      );
                    })}
                    {!canBuyTip ? <Text style={styles.noFunds}>Not enough fish for a guide note</Text> : null}
                  </View>
                ) : (
                  stories.map(item => {
                    const unlocked = unlockStories[item.id];

                    return (
                      <View key={item.id} style={[styles.storyRow, { width: sizes.cardW }]}>
                        <View style={styles.wallpaperLeft}>
                          <Text style={[styles.rowTitle, { fontSize: sizes.titleFont }]}>{item.title}</Text>
                          <Text style={[styles.rowSub, { fontSize: sizes.subFont }]}>{item.subtitle}</Text>

                          <View style={styles.rowGap} />
                          <CostRow fishImage={fish3} cost={COST_STORY} label="story access" />
                          <View style={styles.rowGap} />

                          <ActionButton
                            title={unlocked ? 'Open' : 'Exchange'}
                            onPress={() => doExchangeStory(item.id)}
                            disabled={!unlocked && !canBuyStory}
                            width={144}
                          />

                          {!canBuyStory && !unlocked ? <Text style={styles.noFunds}>Not enough fish for this story</Text> : null}
                        </View>

                        <View style={[styles.thumb, { width: sizes.thumbW, height: sizes.thumbH }]}>
                          <Image source={item.img} resizeMode="cover" style={styles.thumbImg} />
                        </View>
                      </View>
                    );
                  })
                )}
              </ScrollView>
            </Animated.View>
          </ImageBackground>
        </Animated.View>
      </View>

      <Modal visible={preview !== null} transparent animationType="fade" onRequestClose={() => setPreview(null)}>
        <View style={styles.modalBg}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setPreview(null)} />

          <View style={[styles.modalCard, { width: sizes.modalW }]}>
            <View style={styles.modalTop}>
              <Text style={styles.modalTitle}>{preview?.title ?? 'WALLPAPER'}</Text>
              <Pressable hitSlop={12} onPress={() => setPreview(null)}>
                <Text style={styles.modalClose}>×</Text>
              </Pressable>
            </View>

            <View style={[styles.modalImgWrap, { height: sizes.modalImgH }]}>
              {preview ? <Image source={preview.img} resizeMode="cover" style={styles.modalImg} /> : null}
            </View>

            <Text style={styles.modalHint}>Preview unlocked theme for your collection board.</Text>

            <View style={styles.modalBtns}>
              <ActionButton title="Share" onPress={onShareWallpaper} width={140} />
              <View style={{ width: 10 }} />
              <ActionButton title="Close" onPress={() => setPreview(null)} width={140} />
            </View>
          </View>
        </View>
      </Modal>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: {
    flex: 1,
  },

  header: {
    paddingHorizontal: 18,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },

  headerSide: {
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },

  closeWrap: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },

  close: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
  },

  headerTitle: {
    flex: 1,
    textAlign: 'center',
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 0.7,
  },

  panel: {
    flex: 1,
    marginTop: 6,
  },

  summaryRow: {
    width: '100%',
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.55)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: 10,
  },

  fishCell: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '30%',
  },

  fishIcon: {
    height: 22,
  },

  fishCount: {
    marginTop: 4,
    color: '#1B1B1B',
    fontWeight: '900',
  },

  fishLabel: {
    marginTop: 2,
    color: 'rgba(27,27,27,0.7)',
    fontSize: 11,
    fontWeight: '800',
  },

  marketInfoBox: {
    marginTop: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.42)',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },

  marketInfoTitle: {
    color: '#1B1B1B',
    fontWeight: '900',
    fontSize: 15,
  },

  marketInfoText: {
    marginTop: 4,
    color: 'rgba(27,27,27,0.78)',
    fontWeight: '700',
    lineHeight: 17,
    fontSize: 12,
  },

  tabsRow: {
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },

  tabPress: {
    alignSelf: 'center',
  },

  tabBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  tabBtnText: {
    color: '#1B1B1B',
    fontWeight: '900',
    letterSpacing: 0.3,
    fontSize: 16,
  },

  tabIndicator: {
    alignSelf: 'center',
    marginBottom: 6,
    color: 'rgba(27,27,27,0.55)',
    fontWeight: '900',
    letterSpacing: 1.2,
  },

  wallpaperRow: {
    alignSelf: 'center',
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.55)',
    paddingHorizontal: 14,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },

  storyRow: {
    alignSelf: 'center',
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.55)',
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },

  wallpaperLeft: {
    flex: 1,
    paddingRight: 12,
  },

  rowTitle: {
    color: '#1B1B1B',
    fontWeight: '900',
  },

  rowSub: {
    marginTop: 4,
    color: 'rgba(27,27,27,0.78)',
    fontWeight: '700',
    lineHeight: 17,
  },

  exchangeLabel: {
    color: 'rgba(27,27,27,0.82)',
    fontWeight: '800',
    fontSize: 12,
  },

  unlockedText: {
    color: 'rgba(27,27,27,0.82)',
    fontWeight: '800',
    fontSize: 12,
  },

  rowGap: {
    height: 10,
  },

  rowGapSmall: {
    height: 8,
  },

  thumb: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.12)',
  },

  thumbImg: {
    width: '100%',
    height: '100%',
  },

  actionPress: {
    alignSelf: 'flex-start',
  },

  actionBtn: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

  actionBtnText: {
    color: '#1B1B1B',
    fontWeight: '900',
    letterSpacing: 0.2,
  },

  noFunds: {
    marginTop: 8,
    color: 'rgba(27,27,27,0.75)',
    fontWeight: '800',
    fontSize: 12,
  },

  sectionCard: {
    alignSelf: 'center',
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.55)',
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
  },

  smallRow: {
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.42)',
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },

  smallRowLeft: {
    flex: 1,
    paddingRight: 10,
  },

  smallTitle: {
    color: '#1B1B1B',
    fontWeight: '900',
    lineHeight: 17,
  },

  smallSubtitle: {
    marginTop: 4,
    color: 'rgba(27,27,27,0.74)',
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 16,
  },

  costRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  costFish: {
    width: 24,
    height: 14,
  },

  costText: {
    color: '#1B1B1B',
    fontWeight: '900',
    fontSize: 12,
  },

  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },

  modalCard: {
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.92)',
    overflow: 'hidden',
    padding: 14,
  },

  modalTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
  },

  modalTitle: {
    color: '#1B1B1B',
    fontWeight: '900',
    letterSpacing: 0.6,
    flex: 1,
    paddingRight: 10,
  },

  modalClose: {
    color: '#1B1B1B',
    fontSize: 26,
    fontWeight: '900',
  },

  modalImgWrap: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.1)',
  },

  modalImg: {
    width: '100%',
    height: '100%',
  },

  modalHint: {
    marginTop: 10,
    color: 'rgba(27,27,27,0.75)',
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 16,
    textAlign: 'center',
  },

  modalBtns: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingTop: 12,
  },
});