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
  Animated,
  Easing,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'FirstCast'>;

const bg = require('../assets/wallpaper/bg_loader.png');
const panelBg = require('../assets/wallpaper/onb_panel.png');
const buttonBg = require('../assets/wallpaper/onb_button_bg.png');

const ONBOARDING_DONE_KEY = 'first_cast_done_v1';

const steps = [
  {
    key: '1',
    topImage: require('../assets/onboarding/onb_top_1.png'),
    title: 'Meet Martin',
    text:
      "I'm Martin. I've spent years around quiet water, early starts and steady routines.\n\nThis space keeps useful notes, daily picks and simple fishing tools in one place — without extra noise.",
    button: 'START',
  },
  {
    key: '2',
    topImage: require('../assets/onboarding/onb_top_2.png'),
    title: 'Daily flow',
    text:
      'Each day opens with a different catch mood.\n\nCome in, check the daily direction, collect fish and move through the app at your own pace.',
    button: 'NEXT',
  },
  {
    key: '3',
    topImage: require('../assets/onboarding/onb_top_3.png'),
    title: 'Useful sections',
    text:
      'Inside you will find dock words, guide notes, stories, exchange screens and your own saved records.\n\nIt is built for short visits and easy return.',
    button: 'CONTINUE',
  },
  {
    key: '4',
    topImage: require('../assets/onboarding/onb_top_4.png'),
    title: 'Your own log',
    text:
      'No registration, no complicated setup.\n\nSave thoughts, mark places, keep track of useful details and return whenever you want.',
    button: 'ENTER',
  },
] as const;

export default function FirstCastScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isTiny = height < 700;
  const isSmall = height < 760;
  const isNarrow = width < 360;

  const [stepIndex, setStepIndex] = useState(0);

  const fade = useRef(new Animated.Value(1)).current;
  const rise = useRef(new Animated.Value(0)).current;

  const step = useMemo(() => steps[stepIndex], [stepIndex]);

  const bottomPad = insets.bottom + (isTiny ? 12 : 18);
  const topOffset = insets.top + (isTiny ? 24 : 34);
  const topImgW = Math.min(390, Math.round(width * (isTiny ? 0.8 : 0.84)));
  const topImgH = Math.round(topImgW * (isTiny ? 1.04 : 1.1));
  const panelW = Math.min(390, width - (isNarrow ? 24 : 32));
  const panelMinH = isTiny ? 320 : isSmall ? 352 : 382;

  const btnW = Math.min(270, Math.round(panelW * 0.72));
  const btnH = isTiny ? 54 : 60;

  const smallBtnW = isTiny ? 110 : 120;
  const smallBtnH = isTiny ? 40 : 44;

  const titleSize = isTiny ? 17 : isSmall ? 18 : 20;
  const fontSize = isTiny ? 13 : isSmall ? 14 : 15;
  const lineHeight = isTiny ? 18 : isSmall ? 20 : 22;

  const animateIn = useCallback(() => {
    fade.setValue(0);
    rise.setValue(10);
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(rise, {
        toValue: 0,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fade, rise]);

  useEffect(() => {
    animateIn();
  }, [animateIn, stepIndex]);

  const finishOnboarding = useCallback(async () => {
    try {
      await AsyncStorage.setItem(ONBOARDING_DONE_KEY, '1');
    } catch {}
    navigation.replace('AnchorHub');
  }, [navigation]);

  const onNext = useCallback(() => {
    if (stepIndex < steps.length - 1) {
      setStepIndex(prev => prev + 1);
      return;
    }
    finishOnboarding();
  }, [finishOnboarding, stepIndex]);

  const onBack = useCallback(() => {
    if (stepIndex > 0) {
      setStepIndex(prev => prev - 1);
    }
  }, [stepIndex]);

  const onSkip = useCallback(() => {
    finishOnboarding();
  }, [finishOnboarding]);

  return (
    <ImageBackground source={bg} style={styles.bg} resizeMode="cover">
      <View style={styles.root}>
        <View style={[styles.topBar, { paddingTop: insets.top + 8, paddingHorizontal: isNarrow ? 14 : 18 }]}>
          <View style={styles.topBarSide}>
            {stepIndex > 0 ? (
              <Pressable onPress={onBack} hitSlop={10} style={styles.topPill}>
                <Text style={styles.topPillText}>BACK</Text>
              </Pressable>
            ) : (
              <View style={styles.topPillGhost} />
            )}
          </View>

          <View style={styles.dotsRow}>
            {steps.map((item, idx) => (
              <View
                key={item.key}
                style={[
                  styles.dot,
                  idx === stepIndex ? styles.dotActive : null,
                ]}
              />
            ))}
          </View>

          <View style={styles.topBarSideRight}>
            <Pressable onPress={onSkip} hitSlop={10} style={styles.topPill}>
              <Text style={styles.topPillText}>SKIP</Text>
            </Pressable>
          </View>
        </View>

        <Animated.View
          style={[
            styles.topWrap,
            {
              paddingTop: topOffset,
              opacity: fade,
              transform: [{ translateY: rise }],
            },
          ]}
        >
          <Image
            source={step.topImage}
            style={{ width: topImgW, height: topImgH }}
            resizeMode="contain"
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.bottomWrap,
            {
              paddingBottom: bottomPad,
              opacity: fade,
              transform: [{ translateY: rise }],
            },
          ]}
        >
          <ImageBackground
            source={panelBg}
            resizeMode="stretch"
            style={[
              styles.panel,
              {
                width: panelW,
                minHeight: panelMinH,
                paddingTop: isTiny ? 18 : 22,
                paddingBottom: isTiny ? 16 : 18,
                paddingHorizontal: isTiny ? 16 : 20,
              },
            ]}
          >
            <View style={styles.metaRow}>
              <View style={styles.metaBadge}>
                <Text style={styles.metaBadgeText}>
                  STEP {stepIndex + 1}/{steps.length}
                </Text>
              </View>
            </View>

            <View style={styles.textBox}>
              <Text style={[styles.panelTitle, { fontSize: titleSize }]} numberOfLines={2}>
                {step.title}
              </Text>

              <Text
                style={[
                  styles.panelText,
                  {
                    fontSize,
                    lineHeight,
                    maxWidth: panelW - 54,
                  },
                ]}
              >
                {step.text}
              </Text>
            </View>

            <View style={styles.bottomButtons}>
              <Pressable onPress={onNext} style={styles.btnWrap}>
                <ImageBackground
                  source={buttonBg}
                  resizeMode="stretch"
                  style={[styles.btnBg, { width: btnW, height: btnH }]}
                >
                  <Text style={[styles.btnText, { fontSize: isTiny ? 16 : 18 }]}>
                    {step.button}
                  </Text>
                </ImageBackground>
              </Pressable>

              {stepIndex < steps.length - 1 ? (
                <Pressable onPress={() => setStepIndex(steps.length - 1)} style={styles.secondaryBtnWrap}>
                  <ImageBackground
                    source={buttonBg}
                    resizeMode="stretch"
                    style={[styles.secondaryBtnBg, { width: smallBtnW, height: smallBtnH }]}
                  >
                    <Text style={[styles.secondaryBtnText, { fontSize: isTiny ? 11 : 12 }]}>
                      LAST STEP
                    </Text>
                  </ImageBackground>
                </Pressable>
              ) : null}
            </View>
          </ImageBackground>
        </Animated.View>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: {
    flex: 1,
  },

  root: {
    flex: 1,
  },

  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  topBarSide: {
    width: 74,
    alignItems: 'flex-start',
  },

  topBarSideRight: {
    width: 74,
    alignItems: 'flex-end',
  },

  topPill: {
    minWidth: 62,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },

  topPillGhost: {
    width: 62,
    height: 32,
  },

  topPillText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 0.4,
  },

  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },

  dotActive: {
    width: 22,
    backgroundColor: '#FFFFFF',
  },

  topWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },

  bottomWrap: {
    paddingHorizontal: 16,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },

  panel: {
    alignSelf: 'center',
    justifyContent: 'space-between',
  },

  metaRow: {
    alignItems: 'center',
    marginBottom: 8,
  },

  metaBadge: {
    minHeight: 30,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  metaBadgeText: {
    color: '#1B1B1B',
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 0.4,
  },

  textBox: {
    width: '100%',
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },

  panelTitle: {
    textAlign: 'center',
    color: '#1B1B1B',
    fontWeight: '900',
    marginBottom: 10,
  },

  panelText: {
    textAlign: 'center',
    color: '#2B2B2B',
    fontWeight: '800',
    flexShrink: 1,
    ...(Platform.OS === 'android'
      ? { includeFontPadding: false, textAlignVertical: 'center' as const }
      : null),
  },

  bottomButtons: {
    alignItems: 'center',
    marginTop: 14,
  },

  btnWrap: {
    alignSelf: 'center',
  },

  btnBg: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  btnText: {
    color: '#1B1B1B',
    fontWeight: '900',
    letterSpacing: 0.4,
  },

  secondaryBtnWrap: {
    alignSelf: 'center',
    marginTop: 10,
  },

  secondaryBtnBg: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  secondaryBtnText: {
    color: '#1B1B1B',
    fontWeight: '900',
    letterSpacing: 0.35,
  },
});