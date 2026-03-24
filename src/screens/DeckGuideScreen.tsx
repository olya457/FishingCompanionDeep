import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Image,
  Pressable,
  ScrollView,
  Share,
  BackHandler,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

const bg = require('../assets/wallpaper/bg_loader.png');
const panel = require('../assets/wallpaper/onb_panel.png');
const man = require('../assets/onboarding/onb_top_1.png');
const btnBg = require('../assets/wallpaper/onb_button_bg.png');

type Props = NativeStackScreenProps<RootStackParamList, 'DeckGuide'>;

const TIPS = {
  tip1: {
    title: 'Don’t start with long casts',
    text:
      'Many people immediately try to cast as far as possible, thinking that is where the fish are. In practice, catches are often made much closer to the shore, especially in the morning or evening. Fish often approach shallower water, where conditions feel calmer and food is easier to find. Start with shorter casts and only then move farther. This helps you read the water step by step and notice active zones that are easy to miss.',
    tone: 'Starting point',
  },
  tip2: {
    title: 'Change the rhythm, not just the tackle',
    text:
      'When there is no bite, many anglers first change bait or rig. But often the real difference comes from rhythm. Try a different casting pace, longer pauses, or more active movement. Fish respond not only to what they see, but also to how it behaves in the water. The same setup can feel completely different when the rhythm changes. Small tempo adjustments can matter more than a full gear reset.',
    tone: 'Tempo shift',
  },
  tip3: {
    title: 'Watch the water, not just the float',
    text:
      'The float or rod tip is important, but the water around you can reveal much more. Small circles on the surface, movement near the bank, activity in weeds, or subtle changes in reflection can all hint at life below. The more attention you give to the water itself, the more deliberate your decisions become. Fishing improves when observation becomes part of the process, not just waiting for visible contact.',
    tone: 'Observation',
  },
  tip4: {
    title: 'Don’t ignore pauses',
    text:
      'Pauses can be one of the strongest tools in your routine. Many bites happen while the bait is still. Fish often approach slowly, inspect, and only then commit. If movement is constant, that moment can disappear. Slowing down is not a loss of momentum. Sometimes a quiet pause creates the exact opening needed for interest to turn into action.',
    tone: 'Patience',
  },
  tip5: {
    title: 'Record not only the catch',
    text:
      'Try to note more than the result. Weather, time, water feel, pace, and even your own mood can all shape the day. Over time, those notes become more valuable than a single successful moment. Patterns begin to appear, and even slower sessions give something back. A record of conditions turns experience into something you can actually use later.',
    tone: 'Reflection',
  },
} as const;

type TipId = keyof typeof TIPS;

const TIP_ORDER: TipId[] = ['tip1', 'tip2', 'tip3', 'tip4', 'tip5'];

const LAST_TIP_KEY = 'deck_guide_last_tip_v1';
const FAVORITES_KEY = 'deck_guide_favorites_v1';

function ActionButton({
  title,
  onPress,
  w,
  h,
  fontSize,
  disabled,
}: {
  title: string;
  onPress: () => void;
  w: number;
  h: number;
  fontSize: number;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        { alignSelf: 'center', opacity: disabled ? 0.55 : pressed ? 0.82 : 1 },
      ]}
    >
      <ImageBackground source={btnBg} resizeMode="stretch" style={[styles.btn, { width: w, height: h }]}>
        <Text style={[styles.btnText, { fontSize }]} numberOfLines={1}>
          {title}
        </Text>
      </ImageBackground>
    </Pressable>
  );
}

export default function DeckGuideScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isTiny = height < 700;
  const isSmall = height < 780;
  const isNarrow = width < 360;

  const initialTipId =
    route.params?.tipId && TIP_ORDER.includes(route.params.tipId)
      ? route.params.tipId
      : 'tip1';

  const [activeTipId, setActiveTipId] = useState<TipId>(initialTipId);
  const [favorites, setFavorites] = useState<Record<TipId, boolean>>({
    tip1: false,
    tip2: false,
    tip3: false,
    tip4: false,
    tip5: false,
  });

  useFocusEffect(
    useCallback(() => {
      navigation.setOptions?.({
        gestureEnabled: false,
        fullScreenGestureEnabled: false,
      });

      if (Platform.OS === 'android') {
        const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
        return () => sub.remove();
      }

      return;
    }, [navigation])
  );

  useEffect(() => {
    const nextTip = route.params?.tipId;
    if (nextTip && TIP_ORDER.includes(nextTip)) {
      setActiveTipId(nextTip);
    }
  }, [route.params?.tipId]);

  useEffect(() => {
    AsyncStorage.setItem(LAST_TIP_KEY, activeTipId).catch(() => {});
  }, [activeTipId]);

  useEffect(() => {
    AsyncStorage.getItem(FAVORITES_KEY)
      .then(raw => {
        if (!raw) {
          return;
        }

        const parsed = JSON.parse(raw) as Partial<Record<TipId, boolean>>;

        setFavorites({
          tip1: parsed.tip1 === true,
          tip2: parsed.tip2 === true,
          tip3: parsed.tip3 === true,
          tip4: parsed.tip4 === true,
          tip5: parsed.tip5 === true,
        });
      })
      .catch(() => {});
  }, []);

  const tipIndex = useMemo(() => TIP_ORDER.indexOf(activeTipId), [activeTipId]);
  const tip = useMemo(() => TIPS[activeTipId] ?? TIPS.tip1, [activeTipId]);

  const layout = useMemo(() => {
    const sidePadding = isNarrow ? 12 : 18;
    const panelW = Math.min(430, width - sidePadding * 2);
    const padH = isTiny ? 12 : 16;
    const padTop = isTiny ? 12 : 16;
    const padBottom = isTiny ? 12 : 14;

    const titleSize = isTiny ? 14 : isSmall ? 15 : 16;
    const textSize = isTiny ? 12.5 : 13;
    const lineH = isTiny ? 17 : 19;

    const btnW = panelW > 360 ? 140 : Math.max(124, (panelW - 10) / 2);
    const btnH = isTiny ? 40 : 44;
    const btnFont = isTiny ? 12 : 13;

    const manH = Math.round(
      Math.max(150, Math.min(210, height * (isTiny ? 0.2 : 0.25)))
    );

    const headerTop = insets.top + (isTiny ? 8 : 14);

    return {
      panelW,
      padH,
      padTop,
      padBottom,
      titleSize,
      textSize,
      lineH,
      btnW,
      btnH,
      btnFont,
      manH,
      headerTop,
      sidePadding,
    };
  }, [width, height, insets.top, isTiny, isSmall, isNarrow]);

  const toggleFavorite = useCallback(async () => {
    const next = {
      ...favorites,
      [activeTipId]: !favorites[activeTipId],
    };

    setFavorites(next);

    try {
      await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
    } catch {}
  }, [activeTipId, favorites]);

  const onShare = useCallback(async () => {
    try {
      await Share.share({
        message: `${tip.title}\n\n${tip.text}`,
      });
    } catch {}
  }, [tip]);

  const goPrev = useCallback(() => {
    if (tipIndex <= 0) {
      return;
    }
    setActiveTipId(TIP_ORDER[tipIndex - 1]);
  }, [tipIndex]);

  const goNext = useCallback(() => {
    if (tipIndex >= TIP_ORDER.length - 1) {
      return;
    }
    setActiveTipId(TIP_ORDER[tipIndex + 1]);
  }, [tipIndex]);

  return (
    <ImageBackground source={bg} style={styles.bg} resizeMode="cover">
      <View style={[styles.header, { paddingTop: layout.headerTop, paddingHorizontal: layout.sidePadding }]}>
        <Pressable
          hitSlop={12}
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.headerSide, pressed && styles.pressed]}
        >
          <Text style={[styles.close, { fontSize: isTiny ? 24 : 26 }]}>×</Text>
        </Pressable>

        <Text style={[styles.headerTitle, { fontSize: isTiny ? 12 : 13 }]} numberOfLines={1}>
          DECK GUIDE
        </Text>

        <View style={styles.headerSide} />
      </View>

      <View style={[styles.center, { paddingHorizontal: layout.sidePadding, paddingBottom: insets.bottom + (isTiny ? 10 : 16) }]}>
        <ImageBackground
          source={panel}
          resizeMode="stretch"
          style={[
            styles.panel,
            {
              width: layout.panelW,
              paddingHorizontal: layout.padH,
              paddingTop: layout.padTop,
              paddingBottom: layout.padBottom,
              borderRadius: isTiny ? 18 : 22,
            },
          ]}
          imageStyle={{ borderRadius: isTiny ? 18 : 22 }}
        >
          <View style={styles.metaTop}>
            <View style={styles.metaBadge}>
              <Text style={styles.metaBadgeText}>
                TIP {tipIndex + 1}/{TIP_ORDER.length}
              </Text>
            </View>

            <View style={styles.metaBadge}>
              <Text style={styles.metaBadgeText}>{tip.tone}</Text>
            </View>
          </View>

          <Text
            style={[
              styles.title,
              {
                fontSize: layout.titleSize,
              },
            ]}
            numberOfLines={3}
          >
            {tip.title}
          </Text>

          <View style={styles.contentArea}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: isTiny ? 10 : 14 }}
              bounces={Platform.OS === 'ios'}
              overScrollMode="never"
            >
              <Text style={[styles.text, { fontSize: layout.textSize, lineHeight: layout.lineH }]}>
                {tip.text}
              </Text>

              <View style={{ height: 14 }} />

              <View style={styles.actionRow}>
                <ActionButton
                  title="Prev"
                  onPress={goPrev}
                  w={layout.btnW}
                  h={layout.btnH}
                  fontSize={layout.btnFont}
                  disabled={tipIndex === 0}
                />
                <ActionButton
                  title={favorites[activeTipId] ? 'Saved' : 'Save'}
                  onPress={toggleFavorite}
                  w={layout.btnW}
                  h={layout.btnH}
                  fontSize={layout.btnFont}
                />
              </View>

              <View style={{ height: 10 }} />

              <View style={styles.actionRow}>
                <ActionButton
                  title="Share"
                  onPress={onShare}
                  w={layout.btnW}
                  h={layout.btnH}
                  fontSize={layout.btnFont}
                />
                <ActionButton
                  title="Next"
                  onPress={goNext}
                  w={layout.btnW}
                  h={layout.btnH}
                  fontSize={layout.btnFont}
                  disabled={tipIndex === TIP_ORDER.length - 1}
                />
              </View>

              <View style={{ height: 14 }} />

              <View style={styles.noteBox}>
                <Text style={styles.noteTitle}>Guide note</Text>
                <Text style={styles.noteText}>
                  Move through tips one by one, save useful entries, and return later to the notes that match your own pace.
                </Text>
              </View>

              <View style={{ height: 14 }} />

              <Image source={man} resizeMode="contain" style={[styles.man, { height: layout.manH }]} />

              <View style={{ height: 6 }} />
            </ScrollView>
          </View>
        </ImageBackground>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: {
    flex: 1,
  },

  header: {
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },

  headerSide: {
    width: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },

  close: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  headerTitle: {
    flex: 1,
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 0.6,
    textAlign: 'center',
  },

  center: {
    flex: 1,
    alignItems: 'center',
  },

  panel: {
    marginTop: 10,
    overflow: 'hidden',
    flex: 1,
    maxHeight: '100%',
  },

  metaTop: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
    flexWrap: 'wrap',
  },

  metaBadge: {
    minHeight: 32,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  metaBadgeText: {
    color: '#1B1B1B',
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 0.3,
  },

  title: {
    color: '#1B1B1B',
    fontWeight: '900',
    textAlign: 'center',
    alignSelf: 'center',
  },

  contentArea: {
    flex: 1,
    marginTop: 12,
  },

  text: {
    marginTop: 2,
    color: 'rgba(27,27,27,0.85)',
    fontWeight: '700',
    textAlign: 'left',
  },

  actionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },

  noteBox: {
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.42)',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },

  noteTitle: {
    color: '#1B1B1B',
    fontWeight: '900',
    fontSize: 13,
  },

  noteText: {
    marginTop: 4,
    color: 'rgba(27,27,27,0.8)',
    fontWeight: '700',
    fontSize: 12,
    lineHeight: 17,
  },

  man: {
    width: '100%',
  },

  btn: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  btnText: {
    color: '#1B1B1B',
    fontWeight: '900',
    letterSpacing: 0.2,
  },

  pressed: {
    opacity: 0.82,
  },
});