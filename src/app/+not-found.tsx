import { router } from 'expo-router';
import React from 'react';
import { Screen } from '@/components/Screen';
import { Button, EmptyState } from '@/components/ui';
import { useT } from '@/lib/i18n';

export default function NotFound() {
  const { errors: t } = useT();
  return (
    <Screen style={{ justifyContent: 'center' }}>
      <EmptyState icon="help-buoy-outline" title={t.notFound} body={t.notFoundBody}>
        <Button label={t.goHome} icon="book-outline" onPress={() => router.replace('/dashboard')} />
      </EmptyState>
    </Screen>
  );
}
