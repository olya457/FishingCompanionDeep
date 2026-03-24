import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from './types';

import WakeScreen from '../screens/WakeScreen';
import FirstCastScreen from '../screens/FirstCastScreen';
import AnchorHubScreen from '../screens/AnchorHubScreen';
import TidePlayScreen from '../screens/TidePlayScreen';
import DockWordsScreen from '../screens/DockWordsScreen';
import CatchBoardScreen from '../screens/CatchBoardScreen';
import EchoLogScreen from '../screens/EchoLogScreen';
import HarborNoteScreen from '../screens/HarborNoteScreen';
import DriftTalesScreen from '../screens/DriftTalesScreen';
import DeckGuideScreen from '../screens/DeckGuideScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Wake"
      screenOptions={{
        headerShown: false,
        animation: 'fade',
      }}
    >
      <Stack.Screen name="Wake" component={WakeScreen} />
      <Stack.Screen name="FirstCast" component={FirstCastScreen} />
      <Stack.Screen name="AnchorHub" component={AnchorHubScreen} />
      <Stack.Screen name="TidePlay" component={TidePlayScreen} />
      <Stack.Screen name="DockWords" component={DockWordsScreen} />
      <Stack.Screen name="CatchBoard" component={CatchBoardScreen} />
      <Stack.Screen name="EchoLog" component={EchoLogScreen} />
      <Stack.Screen name="HarborNote" component={HarborNoteScreen} />
      <Stack.Screen name="DriftTales" component={DriftTalesScreen} />
      <Stack.Screen name="DeckGuide" component={DeckGuideScreen} />
    </Stack.Navigator>
  );
}