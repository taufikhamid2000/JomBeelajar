import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, useWindowDimensions } from 'react-native';
import { SideBar } from '@/components/SideBar';
import { useT } from '@/lib/i18n';
import { useTheme } from '@/theme/ThemeProvider';
import { SIDEBAR, space, TAP, text, weight } from '@/theme/tokens';

/** Reached from another page, More or the sidebar, not the bottom bar. */
const PAGES = [
  'index',
  'leaderboard/schools',
  'schools/[id]',
  'profile/[userId]',
  'quiz/[subject]/chapters',
  'quiz/[subject]/[topic]/index',
  'quiz/[subject]/[topic]/create',
  'quiz/[subject]/[topic]/play/[quizId]',
  'quiz/[subject]/[topic]/[quizId]/questions',
  'career-guidance/contribute',
  'education-pathway',
  'rewards/index',
  'rewards/success',
  'settings',
  'settings/general',
  'settings/account',
  'settings/app',
  'admin/index',
  'admin/users/index',
  'admin/users/[id]',
  'admin/content/index',
  'admin/content/[kind]/[id]',
  'admin/quizzes/index',
  'admin/quizzes/all',
  'admin/quizzes/pending',
  'admin/quizzes/new',
  'admin/quizzes/stats',
  'admin/quizzes/[quizId]/audit',
  'admin/quizzes/[quizId]/preview',
  'admin/quizzes/[quizId]/questions',
  'admin/achievements',
  'admin/schools',
  'admin/comments',
  'admin/analytics',
  'admin/settings',
  'admin/logs',
  'admin/make-admin',
  'admin/migrations',
];

type Icon = React.ComponentProps<typeof Ionicons>['name'];

const TAB = (outline: Icon, filled: Icon) =>
  function TabIcon({ color, focused, size }: { color: any; focused: boolean; size: number }) {
    return <Ionicons name={focused ? filled : outline} size={size} color={color} />;
  };

/** Guests can browse everything except the screens wrapped in Protected. */
export default function TabsLayout() {
  const { colors } = useTheme();
  const t = useT();
  // Laptops and wide tablets get a sidebar listing every page instead of the bottom tabs.
  const wide = useWindowDimensions().width >= SIDEBAR;
  /*
   * Not `href: null`: since SDK 58 that marks the tab hidden, and expo-router redirects any visit
   * to a hidden tab back to the first tab.
   */
  const hidden = { display: 'none' } as const;
  return (
    <Tabs
      backBehavior="history"
      tabBar={wide ? () => <SideBar /> : undefined}
      screenOptions={{
        tabBarPosition: wide ? 'left' : 'bottom',
        headerShown: false,
        tabBarActiveTintColor: colors.primaryText,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarStyle: {
          backgroundColor: colors.tabBar,
          borderTopColor: colors.border,
          minHeight: TAP + space.lg,
          paddingTop: space.xs,
          // On web the bar grows with large text instead of cutting the labels off.
          ...(Platform.OS === 'web' ? { height: 'auto' as const } : null),
        },
        tabBarLabelStyle: { fontSize: text.xsmall.fontSize, fontWeight: weight.semibold },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="dashboard" options={{ title: t.tabs.learn, tabBarIcon: TAB('book-outline', 'book') }} />
      <Tabs.Screen name="leaderboard/index" options={{ title: t.tabs.leaderboard, tabBarAccessibilityLabel: t.nav.leaderboard, tabBarIcon: TAB('trophy-outline', 'trophy') }} />
      <Tabs.Screen name="career-guidance/index" options={{ title: t.tabs.career, tabBarAccessibilityLabel: t.nav.career, tabBarIcon: TAB('compass-outline', 'compass') }} />
      <Tabs.Screen name="profile/index" options={{ title: t.tabs.profile, tabBarIcon: TAB('person-outline', 'person') }} />
      <Tabs.Screen name="more" options={{ title: t.tabs.more, tabBarIcon: TAB('menu-outline', 'menu') }} />
      {PAGES.map((name) => (
        <Tabs.Screen key={name} name={name} options={{ tabBarItemStyle: hidden }} />
      ))}
    </Tabs>
  );
}
