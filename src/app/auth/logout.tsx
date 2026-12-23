import { Redirect } from 'expo-router';
import React, { useEffect } from 'react';
import { View } from 'react-native';
import { LogoMark } from '@/components/LogoMark';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/theme/ThemeProvider';

export default function LogoutScreen() {
  const { session, signOut } = useAuth();
  const { colors } = useTheme();
  useEffect(() => void signOut(), [signOut]);
  if (!session) return <Redirect href="/auth" />;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
      <LogoMark size={56} />
    </View>
  );
}
