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
const btnBg = require('../assets/wallpaper/onb_button_bg.png');

const storyImg1 = require('../assets/stories/story_1.png');
const storyImg2 = require('../assets/stories/story_2.png');

type Props = NativeStackScreenProps<RootStackParamList, 'DriftTales'>;
type StoryId = 'story1' | 'story2';

const STORY_ORDER: StoryId[] = ['story1', 'story2'];

const STORIES: Record<
  StoryId,
  {
    title: string;
    img: any;
    text: string;
    mood: string;
  }
> = {
  story1: {
    title: 'Silence Before Dawn',
    img: storyImg1,
    mood: 'Quiet water',
    text:
      `There is a moment that many people know, but very few can explain. ` +
      `It comes a little before dawn, when the water is still dark, the sky is only beginning to change, ` +
      `and the whole place feels suspended between night and morning.\n\n` +
      `At that time, fishing stops feeling like a task. It becomes a state of attention. ` +
      `The question of whether there will be a catch matters less than the fact that you are there for the first change in light.\n\n` +
      `Those mornings stay in memory not because of movement on the line, but because the silence itself feels complete.`,
  },
  story2: {
    title: 'A Day Without a Bite',
    img: storyImg2,
    mood: 'Slow rhythm',
    text:
      `Sometimes the water gives nothing back. No bite, no sign, no clear movement, only long stretches of waiting. ` +
      `At first that kind of day feels frustrating. Then it becomes something else.\n\n` +
      `You begin to notice how quickly the mind wants to force a result. You change place, adjust tackle, rethink the plan, and still the water stays quiet.\n\n` +
      `And then the lesson appears: not every session is meant to prove something. ` +
      `Some days exist only to teach patience, steadiness, and the ability to stay present without demanding more than the moment offers.`,
  },
};

const LAST_STORY_KEY = 'drift_tales_last_story_v1';
const FAVORITES_KEY = 'drift_tales_favorites_v1';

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
    <Pressable onPress={onPress} disabled={disabled} style={{ alignSelf: 'center', opacity: disabled ? 0.55 : 1 }}>
      <ImageBackground source={btnBg} resizeMode="stretch" style={[styles.btn, { width: w, height: h }]}>
        <Text style={[styles.btnText, { fontSize }]} numberOfLines={1}>
          {title}
        </Text>
      </ImageBackground>
    </Pressable>
  );
}

export default function DriftTalesScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isTiny = height < 700;
  const isSmall = height < 780;
  const isNarrow = width < 360;

  const initialStoryId: StoryId =
    route.params?.storyId && STORY_ORDER.includes(route.params.storyId) ? route.params.storyId : 'story1';

  const [activeStoryId, setActiveStoryId] = useState<StoryId>(initialStoryId);
  const [favorites, setFavorites] = useState<Record<StoryId, boolean>>({
    story1: false,
    story2: false,
  });

  useFocusEffect(
    useCallback(() => {
      navigation.setOptions?.({ gestureEnabled: false, fullScreenGestureEnabled: false });
      if (Platform.OS === 'android') {
        const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
        return () => sub.remove();
      }
      return;
    }, [navigation])
  );

  useEffect(() => {
    const nextStory = route.params?.storyId;
    if (nextStory && STORY_ORDER.includes(nextStory)) {
      setActiveStoryId(nextStory);
    }
  }, [route.params?.storyId]);

  useEffect(() => {
    AsyncStorage.setItem(LAST_STORY_KEY, activeStoryId).catch(() => {});
  }, [activeStoryId]);

  useEffect(() => {
    AsyncStorage.getItem(FAVORITES_KEY)
      .then(raw => {
        if (!raw) {
          return;
        }
        const parsed = JSON.parse(raw) as Partial<Record<StoryId, boolean>>;
        setFavorites({
          story1: parsed.story1 === true,
          story2: parsed.story2 === true,
        });
      })
      .catch(() => {});
  }, []);

  const storyIndex = useMemo(() => STORY_ORDER.indexOf(activeStoryId), [activeStoryId]);
  const story = useMemo(() => STORIES[activeStoryId] ?? STORIES.story1, [activeStoryId]);
  const favoriteCount = useMemo(() => Object.values(favorites).filter(Boolean).length, [favorites]);

  const layout = useMemo(() => {
    const panelW = Math.min(430, width - (isNarrow ? 24 : 36));
    const padH = isTiny ? 12 : 16;
    const padTop = isTiny ? 12 : 16;
    const padBottom = isTiny ? 12 : 14;

    const titleSize = isTiny ? 14 : isSmall ? 15 : 16;
    const photoH = Math.round(Math.max(150, Math.min(210, height * (isTiny ? 0.22 : 0.26))));
    const textSize = isTiny ? 12.5 : 13;
    const lineH = isTiny ? 17 : 18.5;

    const btnW = isNarrow ? 145 : 156;
    const btnH = isTiny ? 40 : 44;
    const btnFont = isTiny ? 12 : 13;

    const headerTop = insets.top + (isTiny ? 8 : 14);
    const badgeH = isTiny ? 34 : 38;
    const topMetaH = isTiny ? 30 : 34;

    return {
      panelW,
      padH,
      padTop,
      padBottom,
      titleSize,
      photoH,
      textSize,
      lineH,
      btnW,
      btnH,
      btnFont,
      headerTop,
      badgeH,
      topMetaH,
    };
  }, [width, height, insets.top, isTiny, isSmall, isNarrow]);

  const toggleFavorite = useCallback(async () => {
    const next = {
      ...favorites,
      [activeStoryId]: !favorites[activeStoryId],
    };
    setFavorites(next);
    try {
      await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
    } catch {}
  }, [activeStoryId, favorites]);

  const onShare = useCallback(async () => {
    try {
      await Share.share({
        message: `${story.title}\n\n${story.text}`,
      });
    } catch {}
  }, [story]);

  const goPrev = useCallback(() => {
    if (storyIndex <= 0) {
      return;
    }
    setActiveStoryId(STORY_ORDER[storyIndex - 1]);
  }, [storyIndex]);

  const goNext = useCallback(() => {
    if (storyIndex >= STORY_ORDER.length - 1) {
      return;
    }
    setActiveStoryId(STORY_ORDER[storyIndex + 1]);
  }, [storyIndex]);

  return (
    <ImageBackground source={bg} style={styles.bg} resizeMode="cover">
      <View style={[styles.header, { paddingTop: layout.headerTop }]}>
        <Pressable hitSlop={12} onPress={() => navigation.goBack()} style={styles.headerLeft}>
          <Text style={[styles.close, { fontSize: isTiny ? 24 : 26 }]}>×</Text>
        </Pressable>

        <Text style={[styles.headerMid, { fontSize: isTiny ? 12 : 13 }]} numberOfLines={1}>
          DRIFT TALES
        </Text>

        <View style={styles.headerRight}>
          <View style={[styles.counterBadge, { minHeight: layout.badgeH }]}>
            <Text style={styles.counterBadgeText}>{favoriteCount}</Text>
          </View>
        </View>
      </View>

      <View style={[styles.center, { paddingBottom: insets.bottom + (isTiny ? 10 : 16) }]}>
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
        >
          <View style={styles.metaTop}>
            <View style={[styles.metaBadge, { minHeight: layout.topMetaH }]}>
              <Text style={styles.metaBadgeText}>
                STORY {storyIndex + 1}/{STORY_ORDER.length}
              </Text>
            </View>

            <View style={[styles.metaBadge, { minHeight: layout.topMetaH }]}>
              <Text style={styles.metaBadgeText}>{story.mood}</Text>
            </View>
          </View>

          <Text
            style={[
              styles.title,
              {
                fontSize: layout.titleSize,
                textAlign: 'center',
                marginTop: 4,
                marginBottom: 10,
              },
            ]}
            numberOfLines={2}
          >
            {story.title}
          </Text>

          <Image
            source={story.img}
            resizeMode="cover"
            style={[
              styles.photo,
              {
                height: layout.photoH,
                borderRadius: isTiny ? 14 : 16,
              },
            ]}
          />

          <View style={{ flex: 1, marginTop: isTiny ? 10 : 12 }}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: isTiny ? 10 : 14 }}
              bounces={Platform.OS === 'ios'}
              overScrollMode="never"
            >
              <Text style={[styles.text, { fontSize: layout.textSize, lineHeight: layout.lineH }]}>
                {story.text}
              </Text>

              <View style={{ height: 14 }} />

              <View style={styles.noteBox}>
                <Text style={styles.noteTitle}>Story note</Text>
                <Text style={styles.noteText}>
                  These entries are meant to feel slower and more reflective, so you can move through them one by one and
                  return later to the stories you want to keep.
                </Text>
              </View>

              <View style={{ height: 14 }} />

              <View style={styles.actionRow}>
                <ActionButton
                  title="Prev"
                  onPress={goPrev}
                  w={layout.btnW}
                  h={layout.btnH}
                  fontSize={layout.btnFont}
                  disabled={storyIndex === 0}
                />
                <ActionButton
                  title={favorites[activeStoryId] ? 'Saved' : 'Save'}
                  onPress={toggleFavorite}
                  w={layout.btnW}
                  h={layout.btnH}
                  fontSize={layout.btnFont}
                />
              </View>

              <View style={{ height: 10 }} />

              <View style={styles.actionRow}>
                <ActionButton title="Share" onPress={onShare} w={layout.btnW} h={layout.btnH} fontSize={layout.btnFont} />
                <ActionButton
                  title="Next"
                  onPress={goNext}
                  w={layout.btnW}
                  h={layout.btnH}
                  fontSize={layout.btnFont}
                  disabled={storyIndex === STORY_ORDER.length - 1}
                />
              </View>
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
    paddingHorizontal: 18,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  headerLeft: {
    width: 34,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },

  close: {
    color: '#fff',
    fontWeight: '700',
  },

  headerMid: {
    color: '#fff',
    fontWeight: '900',
    letterSpacing: 0.6,
  },

  headerRight: {
    width: 50,
    alignItems: 'flex-end',
  },

  counterBadge: {
    minWidth: 42,
    borderRadius: 30,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.26)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  counterBadgeText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 13,
  },

  center: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 12,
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
    marginBottom: 8,
    flexWrap: 'wrap',
  },

  metaBadge: {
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
  },

  photo: {
    width: '100%',
    backgroundColor: 'rgba(0,0,0,0.12)',
  },

  text: {
    color: 'rgba(27,27,27,0.85)',
    fontWeight: '700',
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

  actionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    flexWrap: 'wrap',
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
});