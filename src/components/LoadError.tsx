import React from 'react';
import { useT } from '@/lib/i18n';
import { Button, EmptyState } from './ui';

/** A query failed and there is nothing cached to show. */
export function LoadError({ onRetry }: { onRetry: () => void }) {
  const { errors: t } = useT();
  return (
    <EmptyState icon="cloud-offline-outline" title={t.loadTitle} body={t.loadBody}>
      <Button label={t.retry} icon="refresh" onPress={onRetry} />
    </EmptyState>
  );
}
