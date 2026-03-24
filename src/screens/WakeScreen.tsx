import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  View,
  StyleSheet,
  ImageBackground,
  Platform,
  Pressable,
  Animated,
  Easing,
  useWindowDimensions,
} from 'react-native';
import { WebView } from 'react-native-webview';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Wake'>;

const bg = require('../assets/wallpaper/bg_loader.png');

export default function WakeScreen({ navigation }: Props) {
  const { width, height } = useWindowDimensions();

  const isTiny = height < 700;
  const isSmall = height < 780;
  const isNarrow = width < 360;

  const appear = useRef(new Animated.Value(0)).current;
  const finishedRef = useRef(false);

  const sizes = useMemo(() => {
    const boxSize = isTiny ? 210 : isSmall ? 232 : 260;
    const webSize = isTiny ? 238 : isSmall ? 252 : 280;
    const svgSize = isTiny ? 132 : isSmall ? 142 : 150;

    return {
      boxSize,
      webSize,
      svgSize,
      shadowBlur: isTiny ? 30 : 40,
    };
  }, [isTiny, isSmall]);

  const goNext = useCallback(() => {
    if (finishedRef.current) {
      return;
    }
    finishedRef.current = true;
    navigation.replace('FirstCast');
  }, [navigation]);

  useEffect(() => {
    Animated.timing(appear, {
      toValue: 1,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const t = setTimeout(() => {
      goNext();
    }, 5000);

    return () => clearTimeout(t);
  }, [appear, goNext]);

  const html = useMemo(() => {
    return `
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1, maximum-scale=1"
    />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        background: transparent;
        overflow: hidden;
      }

      .wrap {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        background: transparent;
      }

      .box {
        width: ${sizes.boxSize}px;
        height: ${sizes.boxSize}px;
        background: #E54B3F;
        border-radius: 0px;
        display: flex;
        align-items: center;
        justify-content: center;
        transform: translateZ(0);
        box-shadow: 0 18px ${sizes.shadowBlur}px rgba(0,0,0,0.22);
      }

      svg {
        width: ${sizes.svgSize}px;
        height: ${sizes.svgSize}px;
      }

      .ring {
        transform-origin: 50% 50%;
        animation: spin 1.25s linear infinite;
      }

      .ring2 {
        transform-origin: 50% 50%;
        animation: spin2 1.25s linear infinite;
      }

      @keyframes spin {
        0%   { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }

      @keyframes spin2 {
        0%   { transform: rotate(360deg); }
        100% { transform: rotate(0deg); }
      }
    </style>
  </head>
  <body>
    <div class="wrap">
      <div class="box">
        <svg viewBox="0 0 200 200" fill="none">
          <path
            class="ring"
            d="M40 95a60 60 0 0 1 120 0"
            stroke="#fff"
            stroke-width="18"
            stroke-linecap="round"
          />
          <path
            class="ring2"
            d="M55 120a45 45 0 0 0 90 0"
            stroke="#fff"
            stroke-width="18"
            stroke-linecap="round"
            opacity="0.95"
          />
          <path
            d="M92 64c10-6 22-8 36-4"
            stroke="#fff"
            stroke-width="18"
            stroke-linecap="round"
            opacity="0.95"
          />
        </svg>
      </div>
    </div>
  </body>
</html>
    `;
  }, [sizes.boxSize, sizes.shadowBlur, sizes.svgSize]);

  return (
    <ImageBackground source={bg} style={styles.bg} resizeMode="cover">
      <Pressable style={styles.touchArea} onPress={goNext}>
        <Animated.View
          style={[
            styles.center,
            {
              opacity: appear,
              transform: [
                {
                  translateY: appear.interpolate({
                    inputRange: [0, 1],
                    outputRange: [12, 0],
                  }),
                },
                {
                  scale: appear.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.985, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <WebView
            originWhitelist={['*']}
            source={{ html }}
            style={[
              styles.web,
              {
                width: sizes.webSize,
                height: sizes.webSize,
              },
            ]}
            containerStyle={[
              styles.webContainer,
              {
                width: sizes.webSize,
                height: sizes.webSize,
              },
            ]}
            scrollEnabled={false}
            showsVerticalScrollIndicator={false}
            showsHorizontalScrollIndicator={false}
            bounces={false}
            overScrollMode="never"
            javaScriptEnabled
            domStorageEnabled
            renderToHardwareTextureAndroid
            androidLayerType="hardware"
            setBuiltInZoomControls={false}
            setDisplayZoomControls={false}
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            automaticallyAdjustContentInsets={false}
            contentInsetAdjustmentBehavior="never"
            backgroundColor="transparent"
            opaque={false}
            pointerEvents="none"
            {...(Platform.OS === 'android'
              ? { mixedContentMode: 'always' as const }
              : null)}
          />
        </Animated.View>
      </Pressable>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: {
    flex: 1,
  },

  touchArea: {
    flex: 1,
  },

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  webContainer: {
    backgroundColor: 'transparent',
  },

  web: {
    backgroundColor: 'transparent',
  },
});