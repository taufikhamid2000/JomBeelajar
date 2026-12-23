import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useT } from '@/lib/i18n';
import type { Query } from '@/lib/query';
import { LoadError } from './LoadError';
import { ListSkeleton } from './Skeleton';
import { EmptyState, Txt } from './ui';
import { space } from '@/theme/tokens';

/** The quiz server sleeps when idle, so a slow first load explains itself. */
function Waiting({ count }: { count: number }) {
  const { errors: t } = useT();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <View style={{ gap: space.md }}>
      {slow ? <Txt size="small" tone="muted" role="status">{t.waking}</Txt> : null}
      <ListSkeleton count={count} compact />
    </View>
  );
}

/** Loading, failed, not found (null), or the data. */
export function Loaded<T>({ query, count = 3, children }: { query: Query<T | null>; count?: number; children: (data: T) => React.ReactNode }) {
  const { errors: t } = useT();
  if (query.data === undefined) return query.error ? <LoadError onRetry={query.refresh} /> : <Waiting count={count} />;
  if (query.data === null) return <EmptyState icon="help-buoy-outline" title={t.notFound} body={t.notFoundBody} />;
  return <>{children(query.data)}</>;
}
