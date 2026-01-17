import { Tabs } from 'expo-router';
import React from 'react';

import { GlassTabBar } from '@/ui/GlassTabBar';

export default function TabLayout() {
  return (
      <Tabs
        screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: 'transparent', borderTopWidth: 0, position: 'absolute' },
      }}
      tabBar={(props) => <GlassTabBar {...props} />}
      initialRouteName="dashboard">
      <Tabs.Screen
        name="index"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="workouts"
        options={{
          title: 'Workouts',
        }}
      />
      <Tabs.Screen
        name="measurements"
        options={{
          title: 'Calendar',
        }}
      />
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Dashboard',
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="support"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: 'Progress',
        }}
      />
      <Tabs.Screen
        name="strength"
        options={{
          title: 'Strength',
        }}
      />
      <Tabs.Screen
        name="about"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="resources"
        options={{
          title: 'Resources',
        }}
      />
    </Tabs>
  );
}
