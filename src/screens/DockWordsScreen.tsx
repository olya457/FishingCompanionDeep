import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Image,
  Pressable,
  useWindowDimensions,
  Platform,
  BackHandler,
  Share,
  Animated,
  Easing,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'DockWords'>;

const bg = require('../assets/wallpaper/bg_loader.png');
const man = require('../assets/onboarding/onb_top_1.png');
const panel = require('../assets/wallpaper/onb_panel.png');
const btnBg = require('../assets/wallpaper/onb_button_bg.png');

const WORDS = [
  'Bite',
  'Hit',
  'Strike',
  'Nibble',
  'No bite',
  'Dead water',
  'On the bite',
  'Fish on',
  'Hooked',
  'Missed',
  'Set the hook',
  'Playing the fish',
  'Landed',
  'Lost it',
  'Break-off',
  'Snag',
  'Tangle',
  'Rig',
  'Setup',
  'Bait',
  'Groundbait',
  'Chum',
  'Spot',
  'Hole',
  'Drop-off',
  'Edge',
  'School',
  'Feeding frenzy',
  'Keeper',
  'Undersized',
  'Trophy',
  'Junk fish',
  'Take',
  'Run',
  'Holding',
  'Moving',
  'Shallow',
  'Deep',
  'Near shore',
  'Offshore',
  'Topwater',
  'Bottom',
  'Float fishing',
  'Bottom fishing',
  'Spinning',
  'Live bait',
  'Recast',
  'Retie',
  'Dialed in',
  'Tough day',
] as const;

const EXPLANATIONS: Record<string, string> = {
  Bite: 'A direct sign that something below is interested and ready to commit.',
  Hit: 'A fast contact moment, often sharper than a slow pull.',
  Strike: 'A stronger reaction point when movement suddenly turns active.',
  Nibble: 'A light touch that suggests interest without a full take.',
  'No bite': 'A quiet phase with little or no visible response.',
  'Dead water': 'A spot that feels still, slow, and unresponsive.',
  'On the bite': 'A short window when activity becomes noticeably stronger.',
  'Fish on': 'The moment the calm turns into action and control matters most.',
  Hooked: 'Contact is secured and the next step is keeping the rhythm.',
  Missed: 'There was a chance, but timing or pressure did not hold.',
  'Set the hook': 'A quick response that turns a signal into connection.',
  'Playing the fish': 'Control, patience, and tempo after the first contact.',
  Landed: 'The session moves from tension to result.',
  'Lost it': 'The line had promise, but the moment slipped away.',
  'Break-off': 'Pressure won over the setup and the connection ended.',
  Snag: 'Something below grabbed more than expected.',
  Tangle: 'The flow breaks and needs a reset.',
  Rig: 'The full working setup behind the cast.',
  Setup: 'The chosen combination for the current mood of the water.',
  Bait: 'The main invitation in the presentation.',
  Groundbait: 'Extra attraction used to keep attention in one zone.',
  Chum: 'Loose feed meant to pull activity closer.',
  Spot: 'A chosen section worth focusing on.',
  Hole: 'A deeper pocket that can hold movement and rest.',
  'Drop-off': 'A change in depth where fish often travel.',
  Edge: 'The line between one water behavior and another.',
  School: 'A grouped movement pattern rather than a single target.',
  'Feeding frenzy': 'A short burst when the pace suddenly rises.',
  Keeper: 'Worth keeping, not just catching.',
  Undersized: 'Present, but below the hoped-for size.',
  Trophy: 'A standout result that feels larger than the routine.',
  'Junk fish': 'An unplanned catch that changes the expected line.',
  Take: 'A softer version of commitment from below.',
  Run: 'A stronger pull that asks for quick control.',
  Holding: 'Fish remain in one place rather than roaming.',
  Moving: 'Activity is shifting and the read must adjust.',
  Shallow: 'Closer, lighter, and often more sensitive.',
  Deep: 'Lower, slower, and sometimes more stable.',
  'Near shore': 'The action stays closer than many expect.',
  Offshore: 'The focus moves farther out.',
  Topwater: 'Everything happens higher in the water column.',
  Bottom: 'The slower, lower layer where patience matters.',
  'Float fishing': 'A more visible and measured reading style.',
  'Bottom fishing': 'A lower and steadier approach.',
  Spinning: 'A more active tempo with repeated movement.',
  'Live bait': 'A more natural signal in the water.',
  Recast: 'A full reset of the line and the angle.',
  Retie: 'A technical pause before trying again.',
  'Dialed in': 'The pattern starts making sense and the setup aligns.',
  'Tough day': 'Progress is slow, but the reading still matters.',
};

type Mode = 'intro' | 'input' | 'loader' | 'result';

type KeySpec =
  | { t: string; kind?: 'char' }
  | { t: 'SPACE'; kind: 'space' }
  | { t: '⌫'; kind: 'back' }
  | { t: 'CLEAR'; kind: 'clear' }
  | { t: 'OK'; kind: 'ok' };

type HistoryItem = {
  typed: string;
  result: string;
  explanation: string;
};

const LAST_TYPED_KEY = 'dock_words_last_typed_v2';
const FAVORITES_KEY = 'dock_words_favorites_v2';
const HISTORY_KEY = 'dock_words_history_v2';

const ROWS: KeySpec[][] = [
  'QWERTYUIOP'.split('').map(t => ({ t })),
  'ASDFGHJKL'.split('').map(t => ({ t })),
  [{ t: '⌫', kind: 'back' }, ...'ZXCVBNM'.split('').map(t => ({ t })), { t: 'OK', kind: 'ok' }],
  [{ t: 'SPACE', kind: 'space' }, { t: 'CLEAR', kind: 'clear' }],
];

function norm(s: string) {
  return s.trim().replace(/\s+/g, ' ');
}

function normalizeWord(s: string) {
  return norm(s).toLowerCase();
}

function hashString(value: string) {
  let h = 0;
  for (let i = 0; i < value.length; i += 1) {
    h = (h * 31 + value.charCodeAt(i)) >>> 0;
  }
  return h;
}

function pickWordForInput(input: string) {
  const cleaned = normalizeWord(input);
  const exact = WORDS.find(item => normalizeWord(item) === cleaned);

  if (exact) {
    return exact;
  }

  if (!cleaned) {
    return WORDS[0];
  }

  return WORDS[hashString(cleaned) % WORDS.length];
}

function safeParseArray<T>(raw: string | null): T[] {
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function FancyBtn({
  title,
  width,
  height,
  onPress,
  disabled,
}: {
  title: string;
  width: number;
  height: number;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!!disabled}
      style={({ pressed }) => [
        {
          alignSelf: 'center',
          opacity: disabled ? 0.55 : pressed ? 0.82 : 1,
        },
      ]}
    >
      <ImageBackground source={btnBg} resizeMode="stretch" style={[styles.btn, { width, height }]}>
        <Text style={styles.btnText} numberOfLines={1}>
          {title}
        </Text>
      </ImageBackground>
    </Pressable>
  );
}

export default function DockWordsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isVerySmall = height < 680;
  const isTiny = height < 720;
  const isSmall = height < 780;
  const isNarrow = width < 360;

  const sizes = useMemo(() => {
    const side = isNarrow ? 14 : 18;
    const panelW = Math.min(430, width - side * 2);
    const manW = Math.min(isVerySmall ? 220 : isTiny ? 260 : 320, width - side * 2);
    const manH = Math.round(manW * 0.8);
    const btnW = Math.min(244, Math.round(width * 0.66));
    const btnH = isVerySmall ? 48 : isTiny ? 52 : 58;
    const kbPad = isVerySmall ? 8 : isTiny ? 10 : 12;
    const gap = isVerySmall ? 4 : isTiny ? 5 : 6;
    const innerW = panelW - kbPad * 2;
    const keyW = Math.floor((innerW - gap * 9) / 10);
    const keyH = isVerySmall ? 32 : isTiny ? 34 : 38;

    return {
      side,
      panelW,
      manW,
      manH,
      btnW,
      btnH,
      kbPad,
      gap,
      keyW,
      keyH,
      topPad: insets.top + 8,
      bottomPad: insets.bottom + 14,
      headerHeight: isVerySmall ? 46 : 52,
      sectionGap: isVerySmall ? 10 : 12,
    };
  }, [width, insets.top, insets.bottom, isNarrow, isTiny, isVerySmall]);

  const [mode, setMode] = useState<Mode>('intro');
  const [typed, setTyped] = useState('');
  const [resultWord, setResultWord] = useState('');
  const [explanation, setExplanation] = useState('');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const typedRef = useRef('');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fade = useRef(new Animated.Value(1)).current;
  const slide = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    typedRef.current = typed;
  }, [typed]);

  const runIn = useCallback(() => {
    fade.setValue(0);
    slide.setValue(18);
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(slide, {
        toValue: 0,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fade, slide]);

  const startSpinner = useCallback(() => {
    spin.setValue(0);
    Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 700,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  }, [spin]);

  const stopSpinner = useCallback(() => {
    spin.stopAnimation();
  }, [spin]);

  useEffect(() => {
    runIn();
    if (mode === 'loader') {
      startSpinner();
    } else {
      stopSpinner();
    }
  }, [mode, runIn, startSpinner, stopSpinner]);

  useEffect(() => {
    AsyncStorage.getItem(LAST_TYPED_KEY)
      .then(value => {
        if (value) {
          setTyped(value);
        }
      })
      .catch(() => {});

    AsyncStorage.getItem(FAVORITES_KEY)
      .then(value => {
        if (!value) {
          return;
        }
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) {
          setFavorites(parsed.filter(item => typeof item === 'string'));
        }
      })
      .catch(() => {});

    AsyncStorage.getItem(HISTORY_KEY)
      .then(value => {
        const parsed = safeParseArray<HistoryItem>(value);
        setHistory(
          parsed
            .filter(item => item && typeof item.typed === 'string' && typeof item.result === 'string' && typeof item.explanation === 'string')
            .slice(0, 5)
        );
      })
      .catch(() => {});
  }, []);

  useFocusEffect(
    useCallback(() => {
      navigation.setOptions({
        headerShown: false,
        gestureEnabled: false,
      });

      if (Platform.OS !== 'android') {
        return;
      }

      const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
      return () => sub.remove();
    }, [navigation])
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const persistFavorites = useCallback(async (next: string[]) => {
    setFavorites(next);
    try {
      await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
    } catch {}
  }, []);

  const persistHistory = useCallback(async (next: HistoryItem[]) => {
    setHistory(next);
    try {
      await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next.slice(0, 5)));
    } catch {}
  }, []);

  const closeOnly = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    navigation.goBack();
  }, [navigation]);

  const goInput = useCallback(() => {
    setResultWord('');
    setExplanation('');
    setMode('input');
  }, []);

  const completeSearch = useCallback(
    async (rawInput: string) => {
      const cleaned = norm(rawInput);
      const picked = pickWordForInput(cleaned);
      const pickedExplanation =
        EXPLANATIONS[picked] ?? 'A dock-side word shaped by timing, movement and the feel of the water.';

      setResultWord(picked);
      setExplanation(pickedExplanation);
      setMode('result');

      const nextHistory: HistoryItem[] = [
        {
          typed: cleaned,
          result: picked,
          explanation: pickedExplanation,
        },
        ...history,
      ].slice(0, 5);

      await persistHistory(nextHistory);
    },
    [history, persistHistory]
  );

  const runSearch = useCallback(() => {
    const value = norm(typedRef.current);
    if (!value) {
      return;
    }

    setMode('loader');

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    timerRef.current = setTimeout(() => {
      completeSearch(value);
    }, 850);
  }, [completeSearch]);

  const tryAgain = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    setTyped('');
    typedRef.current = '';
    setResultWord('');
    setExplanation('');
    AsyncStorage.setItem(LAST_TYPED_KEY, '').catch(() => {});
    setMode('input');
  }, []);

  const doShare = useCallback(async () => {
    try {
      await Share.share({
        message: `WORD: ${typedRef.current.trim() || '-'}\n\nDOCK WORD: ${resultWord || '-'}\n\n${explanation || '-'}`,
      });
    } catch {}
  }, [explanation, resultWord]);

  const addChar = useCallback((c: string) => {
    setTyped(prev => {
      const next = (prev + c).slice(0, 28).toUpperCase();
      AsyncStorage.setItem(LAST_TYPED_KEY, next).catch(() => {});
      return next;
    });
  }, []);

  const backspace = useCallback(() => {
    setTyped(prev => {
      const next = prev.length ? prev.slice(0, -1) : prev;
      AsyncStorage.setItem(LAST_TYPED_KEY, next).catch(() => {});
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    setTyped('');
    typedRef.current = '';
    AsyncStorage.setItem(LAST_TYPED_KEY, '').catch(() => {});
  }, []);

  const addSpace = useCallback(() => {
    setTyped(prev => {
      if (!prev.length || prev.endsWith(' ')) {
        return prev;
      }
      const next = (prev + ' ').slice(0, 28);
      AsyncStorage.setItem(LAST_TYPED_KEY, next).catch(() => {});
      return next;
    });
  }, []);

  const onKey = useCallback(
    (k: KeySpec) => {
      if (mode !== 'input') {
        return;
      }

      if (k.kind === 'back') {
        backspace();
        return;
      }

      if (k.kind === 'clear') {
        clear();
        return;
      }

      if (k.kind === 'space') {
        addSpace();
        return;
      }

      if (k.kind === 'ok') {
        runSearch();
        return;
      }

      addChar(k.t);
    },
    [addChar, addSpace, backspace, clear, mode, runSearch]
  );

  const spinDeg = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const isFavorite = useMemo(() => !!resultWord && favorites.includes(resultWord), [favorites, resultWord]);

  const toggleFavorite = useCallback(async () => {
    if (!resultWord) {
      return;
    }

    if (favorites.includes(resultWord)) {
      await persistFavorites(favorites.filter(item => item !== resultWord));
      return;
    }

    await persistFavorites([resultWord, ...favorites].slice(0, 20));
  }, [favorites, persistFavorites, resultWord]);

  const openHistoryItem = useCallback((item: HistoryItem) => {
    const nextTyped = item.typed.toUpperCase();
    setTyped(nextTyped);
    typedRef.current = nextTyped;
    setResultWord(item.result);
    setExplanation(item.explanation);
    setMode('result');
    AsyncStorage.setItem(LAST_TYPED_KEY, nextTyped).catch(() => {});
  }, []);

  const getKeyWidth = useCallback(
    (k: KeySpec) => {
      const kind = k.kind || 'char';
      if (kind === 'back' || kind === 'ok') {
        return Math.floor(sizes.keyW * 1.35);
      }
      return sizes.keyW;
    },
    [sizes.keyW]
  );

  const bodyMinHeight = Math.max(
    320,
    height - sizes.topPad - sizes.headerHeight - sizes.bottomPad - 24
  );

  return (
    <ImageBackground source={bg} style={styles.bg} resizeMode="cover">
      <View style={[styles.header, { paddingTop: sizes.topPad, paddingHorizontal: sizes.side, minHeight: sizes.headerHeight }]}>
        <Pressable hitSlop={12} onPress={closeOnly} style={styles.headerSide}>
          <Text style={styles.close}>×</Text>
        </Pressable>

        <Text style={[styles.headerTitle, { fontSize: isVerySmall ? 12 : isTiny ? 13 : 14 }]} numberOfLines={1}>
          DOCK WORDS
        </Text>

        <View style={styles.headerSide} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        bounces={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: sizes.side,
          paddingBottom: sizes.bottomPad,
        }}
      >
        <View
          style={[
            styles.body,
            {
              minHeight: bodyMinHeight,
              justifyContent: mode === 'input' ? 'center' : 'center',
            },
          ]}
        >
          <Animated.View
            style={{
              opacity: fade,
              transform: [{ translateY: slide }],
              width: '100%',
              alignItems: 'center',
            }}
          >
            {mode === 'intro' && (
              <View style={[styles.centerBlock, { gap: sizes.sectionGap }]}>
                <Image source={man} resizeMode="contain" style={{ width: sizes.manW, height: sizes.manH }} />

                <ImageBackground
                  source={panel}
                  resizeMode="stretch"
                  style={[styles.panel, { width: sizes.panelW }]}
                >
                  <Text
                    style={[
                      styles.panelText,
                      {
                        fontSize: isVerySmall ? 11.2 : isTiny ? 11.8 : 12.6,
                        lineHeight: isVerySmall ? 15 : isTiny ? 16 : 18,
                      },
                    ]}
                  >
                    Write a word and the screen will turn it into a dock-style fishing term with a short meaning you can
                    save, share or reopen later.
                  </Text>
                </ImageBackground>

                {history.length > 0 && (
                  <ImageBackground
                    source={panel}
                    resizeMode="stretch"
                    style={[styles.panel, { width: sizes.panelW }]}
                  >
                    <Text style={styles.historyTitle}>Recent results</Text>

                    <View style={{ marginTop: 8, gap: 6 }}>
                      {history.slice(0, 3).map((item, index) => (
                        <Pressable key={`${item.typed}_${item.result}_${index}`} onPress={() => openHistoryItem(item)} style={styles.historyRow}>
                          <Text style={styles.historyRowText} numberOfLines={1}>
                            {item.typed} → {item.result}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </ImageBackground>
                )}

                <FancyBtn title="WRITE WORD" width={sizes.btnW} height={sizes.btnH} onPress={goInput} />
              </View>
            )}

            {mode === 'input' && (
              <View style={[styles.centerBlock, { gap: sizes.sectionGap }]}>
                <ImageBackground source={panel} resizeMode="stretch" style={[styles.panel, { width: sizes.panelW }]}>
                  <Text style={[styles.inputTitle, { fontSize: isVerySmall ? 12 : isTiny ? 13 : 14 }]}>Enter your word:</Text>

                  <View style={[styles.inputBox, { height: isVerySmall ? 38 : isTiny ? 40 : 44 }]}>
                    <Text numberOfLines={1} style={[styles.inputText, { fontSize: isVerySmall ? 12 : isTiny ? 13 : 14 }]}>
                      {typed.length ? typed : 'EXAMPLE'}
                    </Text>
                  </View>

                  <Text style={styles.helperText}>Up to 28 symbols, uppercase style, stable result output.</Text>
                </ImageBackground>

                <ImageBackground
                  source={panel}
                  resizeMode="stretch"
                  style={[
                    styles.kbPanel,
                    {
                      width: sizes.panelW,
                      paddingHorizontal: sizes.kbPad,
                      paddingVertical: sizes.kbPad,
                    },
                  ]}
                >
                  {ROWS.map((row, rIdx) => {
                    const gap = sizes.gap;

                    if (rIdx === 3) {
                      const spaceW = sizes.keyW * 7 + gap * 6;
                      const clearW = sizes.keyW * 3 + gap * 2;

                      return (
                        <View key={`row_${rIdx}`} style={[styles.kbRow, { marginTop: gap }]}>
                          <Pressable onPress={() => onKey({ t: 'SPACE', kind: 'space' })} style={[styles.key, { width: spaceW, height: sizes.keyH }]}>
                            <Text style={styles.keyText}>SPACE</Text>
                          </Pressable>

                          <View style={{ width: gap }} />

                          <Pressable onPress={() => onKey({ t: 'CLEAR', kind: 'clear' })} style={[styles.key, { width: clearW, height: sizes.keyH }]}>
                            <Text style={styles.keyText}>CLEAR</Text>
                          </Pressable>
                        </View>
                      );
                    }

                    const widths = row.map(getKeyWidth);
                    const rowW = widths.reduce((s, w) => s + w, 0) + gap * (row.length - 1);
                    const innerW = sizes.panelW - sizes.kbPad * 2;
                    const leftPad = Math.max(0, (innerW - rowW) / 2);

                    return (
                      <View key={`row_${rIdx}`} style={[styles.kbRow, { marginTop: rIdx === 0 ? 0 : gap, paddingLeft: leftPad }]}>
                        {row.map((k, i) => {
                          const w = widths[i];
                          return (
                            <React.Fragment key={`${rIdx}_${i}_${k.t}`}>
                              <Pressable onPress={() => onKey(k)} style={[styles.key, { width: w, height: sizes.keyH }]}>
                                <Text style={styles.keyText}>{k.t}</Text>
                              </Pressable>
                              {i !== row.length - 1 && <View style={{ width: gap }} />}
                            </React.Fragment>
                          );
                        })}
                      </View>
                    );
                  })}
                </ImageBackground>

                <View style={{ gap: 10 }}>
                  <FancyBtn title="NEXT" width={sizes.btnW} height={sizes.btnH} onPress={runSearch} disabled={!typed.trim()} />
                  <FancyBtn title="BACK" width={sizes.btnW} height={sizes.btnH} onPress={() => setMode('intro')} />
                </View>
              </View>
            )}

            {mode === 'loader' && (
              <View style={styles.loaderWrap}>
                <View style={styles.loaderBox}>
                  <Animated.View style={{ transform: [{ rotate: spinDeg }] }}>
                    <View style={styles.loaderRing} />
                  </Animated.View>
                </View>
              </View>
            )}

            {mode === 'result' && (
              <View style={[styles.centerBlock, { gap: sizes.sectionGap }]}>
                <View style={{ alignItems: 'center' }}>
                  <Text style={[styles.wordLabel, { fontSize: isVerySmall ? 10 : isTiny ? 11 : 12 }]}>WORD:</Text>
                  <Text style={[styles.wordBig, { fontSize: isVerySmall ? 22 : isTiny ? 24 : 28 }]}>{typed.trim() || '-'}</Text>
                </View>

                <ImageBackground source={panel} resizeMode="stretch" style={[styles.panel, { width: sizes.panelW }]}>
                  <Text style={[styles.meaning, { fontSize: isVerySmall ? 14 : isTiny ? 15 : 16 }]}>{resultWord || 'Result'}</Text>
                  <Text style={styles.explanation}>{explanation || 'A dock-side word shaped by timing, movement and the feel of the water.'}</Text>
                </ImageBackground>

                <View style={[styles.favoriteRow, { width: sizes.panelW }]}>
                  <Text style={styles.favoriteState}>{isFavorite ? 'Saved in favorites' : 'Not saved yet'}</Text>
                  <Pressable onPress={toggleFavorite} style={styles.favoritePill}>
                    <Text style={styles.favoritePillText}>{isFavorite ? 'REMOVE' : 'SAVE'}</Text>
                  </Pressable>
                </View>

                <View style={{ gap: 10 }}>
                  <FancyBtn title="TRY AGAIN" width={sizes.btnW} height={sizes.btnH} onPress={tryAgain} />
                  <FancyBtn title="SHARE" width={sizes.btnW} height={sizes.btnH} onPress={doShare} />
                  <FancyBtn title="EXIT" width={sizes.btnW} height={sizes.btnH} onPress={closeOnly} />
                </View>
              </View>
            )}
          </Animated.View>
        </View>
      </ScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: {
    flex: 1,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  headerSide: {
    width: 44,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },

  close: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '700',
  },

  headerTitle: {
    flex: 1,
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 0.6,
    textAlign: 'center',
  },

  body: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
  },

  centerBlock: {
    width: '100%',
    alignItems: 'center',
  },

  panel: {
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },

  panelText: {
    color: '#1B1B1B',
    fontWeight: '800',
    textAlign: 'center',
  },

  btn: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  btnText: {
    color: '#1B1B1B',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.4,
  },

  inputTitle: {
    color: '#1B1B1B',
    fontWeight: '900',
    marginBottom: 10,
  },

  inputBox: {
    width: '100%',
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 12,
    justifyContent: 'center',
  },

  inputText: {
    color: '#FFFFFF',
    fontWeight: '900',
  },

  helperText: {
    marginTop: 8,
    color: 'rgba(27,27,27,0.72)',
    fontWeight: '700',
    fontSize: 11,
    textAlign: 'center',
  },

  kbPanel: {
    borderRadius: 16,
    overflow: 'hidden',
  },

  kbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },

  key: {
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  keyText: {
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 0.4,
    fontSize: 12,
  },

  loaderWrap: {
    minHeight: 260,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },

  loaderBox: {
    width: 92,
    height: 92,
    borderRadius: 16,
    backgroundColor: '#E24A3B',
    alignItems: 'center',
    justifyContent: 'center',
  },

  loaderRing: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 5,
    borderColor: 'rgba(255,255,255,0.35)',
    borderTopColor: '#FFFFFF',
  },

  wordLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  wordBig: {
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 0.8,
    marginTop: 2,
    textAlign: 'center',
  },

  meaning: {
    color: '#1B1B1B',
    fontWeight: '900',
    textAlign: 'center',
  },

  explanation: {
    marginTop: 10,
    color: 'rgba(27,27,27,0.82)',
    fontWeight: '700',
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },

  historyTitle: {
    color: '#1B1B1B',
    fontWeight: '900',
    textAlign: 'center',
    fontSize: 13,
  },

  historyRow: {
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.10)',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },

  historyRowText: {
    color: '#1B1B1B',
    fontWeight: '800',
    fontSize: 12,
    textAlign: 'center',
  },

  favoriteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  favoriteState: {
    flex: 1,
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },

  favoritePill: {
    minWidth: 88,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.26)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  favoritePillText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 12,
    letterSpacing: 0.4,
  },
});