import React, { useState } from 'react';
import { View } from 'react-native';
import { useConfirm } from '@/components/ConfirmDialog';
import { Loaded } from '@/components/Loaded';
import { Page } from '@/components/Page';
import { Protected } from '@/components/Protected';
import { Choice } from '@/components/settings/parts';
import { StatusPill } from '@/components/StatusPill';
import { Button, Card, EmptyState, Field, Txt, type IconName } from '@/components/ui';
import { useAction } from '@/lib/action';
import type { Permissions } from '@/lib/permissions';
import { usePermissions } from '@/lib/role';
import { space } from '@/theme/tokens';

type Need = 'admin' | 'staff' | 'moderate';
const MAY: Record<Need, (p: Permissions) => boolean> = { admin: (p) => p.isAdmin, staff: (p) => p.isPlatformStaff, moderate: (p) => p.canModerateOwnSchool };

/** The staff area is in English only. The API and row-level security do the real checks. */
export function AdminPage({ title, back = '/admin', need = 'admin', right, children }: { title: string; back?: string | null; need?: Need; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Protected>
      <Gate title={title} back={back} need={need} right={right}>{children}</Gate>
    </Protected>
  );
}

function Gate({ title, back, need, right, children }: { title: string; back: string | null; need: Need; right?: React.ReactNode; children: React.ReactNode }) {
  const role = usePermissions();
  const ok = !!role.data && MAY[need](role.data);
  return (
    <Page wide title={title} back={(ok ? back : '/dashboard') ?? undefined} right={ok ? right : undefined}>
      {ok ? children : role.data || !role.loading ? <EmptyState icon="lock-closed-outline" title="No access" body="Your account can’t open this page." /> : <Loaded query={role}>{() => null}</Loaded>}
    </Page>
  );
}

export type Action = { label: string; icon?: IconName; onPress: () => void; danger?: boolean };

/** One record: title, status, details and its actions. */
export function Record({ title, detail, status, actions, children }: { title: string; detail?: string; status?: string; actions?: Action[]; children?: React.ReactNode }) {
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
        <View testID="record" style={{ flex: 1, gap: 2 }}>
          <Txt weight="bold">{title}</Txt>
          {detail ? <Txt size="small" tone="muted">{detail}</Txt> : null}
        </View>
        {status ? <StatusPill status={status} label={status[0].toUpperCase() + status.slice(1)} /> : null}
      </View>
      {children}
      {actions?.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {actions.map((a) => <Button key={a.label} label={a.label} icon={a.icon} size="small" variant={a.danger ? 'danger' : 'outline'} accessibilityLabel={`${a.label} ${title}`} onPress={a.onPress} />)}
        </View>
      ) : null}
    </Card>
  );
}

const PAGE = 20;

/** A list with search, one filter, a choice of order and "show more". */
export function Records<T>({ items, text, filters, sorts, render, empty }: {
  items: T[]; text: (x: T) => string; render: (x: T) => React.ReactNode; empty: string;
  filters?: { id: string; label: string; test: (x: T) => boolean }[];
  sorts?: { id: string; label: string; by: (a: T, b: T) => number }[];
}) {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState(sorts?.[0]?.id ?? '');
  const [shown, setShown] = useState(PAGE);
  const test = filters?.find((f) => f.id === filter)?.test;
  const by = sorts?.find((s) => s.id === sort)?.by;
  const found = items.filter((x) => (!test || test(x)) && text(x).toLowerCase().includes(q.trim().toLowerCase()));
  if (by) found.sort(by);
  return (
    <>
      <Field accessibilityLabel="Search" placeholder="Search" value={q} onChangeText={(v) => { setQ(v); setShown(PAGE); }} />
      {filters && filters.length > 1 ? <Choice options={[['all', 'All'], ...filters.map((f): [string, string] => [f.id, f.label])]} value={filter} onChange={setFilter} /> : null}
      {sorts && sorts.length > 1 ? (
        <View style={{ gap: space.xs }}>
          <Txt size="small" tone="muted">Sort by</Txt>
          <Choice options={sorts.map((s): [string, string] => [s.id, s.label])} value={sort} onChange={setSort} />
        </View>
      ) : null}
      <Txt size="small" tone="muted">{`${found.length} of ${items.length}`}</Txt>
      {found.slice(0, shown).map(render)}
      {found.length ? null : <Txt tone="muted">{items.length ? 'Nothing matches.' : empty}</Txt>}
      {found.length > shown ? <Button label="Show more" variant="outline" onPress={() => setShown(shown + PAGE)} /> : null}
    </>
  );
}

/** Asks first, then deletes, with a toast either way. */
export function useDelete() {
  const confirm = useConfirm();
  const { act } = useAction();
  return async (what: string, run: () => Promise<unknown>, done?: () => void) => {
    if (!(await confirm({ title: `Delete ${what}?`, message: 'This can’t be undone.', confirmLabel: 'Delete' }))) return;
    if (await act(run, 'Deleted')) done?.();
  };
}

export const day = (d: string | null | undefined) => (d ? new Date(d).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Unknown date');
