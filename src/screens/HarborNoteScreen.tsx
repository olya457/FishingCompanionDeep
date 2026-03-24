import React, { useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Image,
  Pressable,
  ScrollView,
  useWindowDimensions,
  Share,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

const bg = require('../assets/wallpaper/bg_loader.png');
const logo = require('../assets/senves.png');
const panel = require('../assets/wallpaper/onb_panel.png');
const btnBg = require('../assets/wallpaper/onb_button_bg.png');

type Props = NativeStackScreenProps<RootStackParamList, 'HarborNote'>;

const featureItems = [
  'Quick notes and short reflections',
  'Saved places with simple descriptions',
  'Clear review of your recent entries',
] as const;

export default function HarborNoteScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isTiny = height <= 680;
  const isSmall = height <= 760;
  const isCompactWidth = width <= 360;
  const isVeryCompactWidth = width <= 340;

  const ui = useMemo(() => {
    const horizontalPad = isVeryCompactWidth ? 14 : isCompactWidth ? 16 : 20;
    const topPad = insets.top + (isTiny ? 8 : isSmall ? 12 : 18);
    const bottomPad = insets.bottom + (isTiny ? 20 : 28);

    const titleSize = isTiny ? 17 : isSmall ? 19 : 21;
    const closeSize = isTiny ? 28 : 30;

    const logoSize = isTiny ? 96 : isSmall ? 112 : 132;
    const logoRadius = isTiny ? 24 : 28;

    const panelWidth = Math.min(430, width - horizontalPad * 2);
    const panelRadius = isTiny ? 18 : 22;
    const panelPadH = isTiny ? 14 : 18;
    const panelPadV = isTiny ? 14 : 18;

    const bodySize = isTiny ? 12.5 : 14;
    const bodyLine = isTiny ? 18 : 21;

    const featureTextSize = isTiny ? 11.5 : 12.5;
    const featureLine = isTiny ? 16 : 18;

    const buttonWidth = Math.min(270, Math.max(220, width * 0.68));
    const buttonHeight = isTiny ? 50 : 58;

    const headerBottom = isTiny ? 10 : 16;
    const logoBottom = isTiny ? 12 : 18;
    const panelTop = isTiny ? 2 : 4;
    const featuresGap = isTiny ? 10 : 14;
    const buttonTop = isTiny ? 16 : 22;

    return {
      horizontalPad,
      topPad,
      bottomPad,
      titleSize,
      closeSize,
      logoSize,
      logoRadius,
      panelWidth,
      panelRadius,
      panelPadH,
      panelPadV,
      bodySize,
      bodyLine,
      featureTextSize,
      featureLine,
      buttonWidth,
      buttonHeight,
      headerBottom,
      logoBottom,
      panelTop,
      featuresGap,
      buttonTop,
    };
  }, [width, height, insets.top, insets.bottom, isTiny, isSmall, isCompactWidth, isVeryCompactWidth]);

  const shareMessage = useMemo(() => {
    return [
      'Harbor Note keeps short notes, saved places, and recent records in one simple space.',
      '',
      'Use it to store quick thoughts, return to important locations, and review details whenever you need.',
    ].join('\n');
  }, []);

  const onShare = useCallback(async () => {
    try {
      await Share.share({
        message: shareMessage,
      });
    } catch {}
  }, [shareMessage]);

  return (
    <ImageBackground source={bg} style={styles.background} resizeMode="cover">
      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: ui.topPad,
            paddingBottom: ui.bottomPad,
            paddingHorizontal: ui.horizontalPad,
          },
        ]}
      >
        <View style={[styles.header, { marginBottom: ui.headerBottom }]}>
          <View style={styles.headerLeft}>
            <Pressable
              onPress={() => navigation.goBack()}
              hitSlop={12}
              style={({ pressed }) => [
                styles.closeButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.closeText, { fontSize: ui.closeSize }]}>×</Text>
            </Pressable>
          </View>

          <Text
            style={[styles.title, { fontSize: ui.titleSize }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
          >
            HARBOR NOTE
          </Text>

          <View style={styles.headerRight} />
        </View>

        <Image
          source={logo}
          resizeMode="cover"
          style={[
            styles.logo,
            {
              width: ui.logoSize,
              height: ui.logoSize,
              borderRadius: ui.logoRadius,
              marginBottom: ui.logoBottom,
            },
          ]}
        />

        <ImageBackground
          source={panel}
          resizeMode="stretch"
          style={[
            styles.panel,
            {
              width: ui.panelWidth,
              borderRadius: ui.panelRadius,
              marginTop: ui.panelTop,
            },
          ]}
          imageStyle={{ borderRadius: ui.panelRadius }}
        >
          <View
            style={{
              paddingHorizontal: ui.panelPadH,
              paddingVertical: ui.panelPadV,
            }}
          >
            <Text
              style={[
                styles.description,
                {
                  fontSize: ui.bodySize,
                  lineHeight: ui.bodyLine,
                },
              ]}
            >
              Harbor Note is designed as a simple personal space for short records,
              saved places and everyday observations.
              {'\n\n'}
              The structure stays focused on clarity: add something quickly, return
              later, and keep your entries easy to review without extra steps.
              {'\n\n'}
              It works as a calm reference point inside the app, giving you one place
              for notes that matter, locations you want to remember, and small details
              worth keeping.
            </Text>

            <View style={{ height: ui.featuresGap }} />

            <View style={styles.featureBox}>
              {featureItems.map((item, index) => (
                <View
                  key={`${item}-${index}`}
                  style={[
                    styles.featureRow,
                    index === 0 ? styles.featureRowFirst : null,
                  ]}
                >
                  <View style={styles.featureDot} />
                  <Text
                    style={[
                      styles.featureText,
                      {
                        fontSize: ui.featureTextSize,
                        lineHeight: ui.featureLine,
                      },
                    ]}
                  >
                    {item}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </ImageBackground>

        <Pressable
          onPress={onShare}
          style={({ pressed }) => [
            styles.buttonWrap,
            { marginTop: ui.buttonTop },
            pressed && styles.pressed,
          ]}
        >
          <ImageBackground
            source={btnBg}
            resizeMode="stretch"
            style={[
              styles.button,
              {
                width: ui.buttonWidth,
                height: ui.buttonHeight,
              },
            ]}
          >
            <Text style={styles.buttonText}>Share</Text>
          </ImageBackground>
        </Pressable>
      </ScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
  },

  header: {
    width: '100%',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
  },

  headerLeft: {
    width: 44,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },

  headerRight: {
    width: 44,
  },

  closeButton: {
    minWidth: 36,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },

  closeText: {
    color: '#FFFFFF',
    fontWeight: '700',
    lineHeight: Platform.OS === 'ios' ? undefined : 34,
  },

  title: {
    flex: 1,
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 0.6,
    textAlign: 'center',
  },

  logo: {
    overflow: 'hidden',
  },

  panel: {
    overflow: 'hidden',
  },

  description: {
    color: '#1B1B1B',
    fontWeight: '700',
    textAlign: 'left',
  },

  featureBox: {
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.44)',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 7,
  },

  featureRowFirst: {
    marginTop: 0,
  },

  featureDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#1B1B1B',
    marginTop: 6,
    marginRight: 10,
    opacity: 0.8,
    flexShrink: 0,
  },

  featureText: {
    flex: 1,
    color: '#1B1B1B',
    fontWeight: '800',
  },

  buttonWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  buttonText: {
    color: '#1B1B1B',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.4,
  },

  pressed: {
    opacity: 0.85,
  },
});