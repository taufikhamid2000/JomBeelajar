import React from 'react';
import { AdminPage } from '@/components/Admin';
import { Crud, type FieldSpec } from '@/components/CrudPage';

const FIELDS: FieldSpec[] = [
  { key: 'achievementType', label: 'Type', required: true, hint: 'For example quiz_streak' },
  { key: 'title', label: 'Title', required: true },
  { key: 'description', label: 'Description', required: true, multiline: true },
  { key: 'icon', label: 'Icon (emoji)', required: true },
  { key: 'maxProgress', label: 'Progress needed', number: true, hint: 'Leave blank for a one-off' },
];

export default function AchievementCatalog() {
  return (
    <AdminPage title="Achievements" need="staff">
      <Crud path="/api/achievements" one="achievement" fields={FIELDS} filterKey="achievementType" defaults={{ icon: '🏆' }} title={(x) => `${x.icon} ${x.title}`} line={(x) => `${x.description} · ${x.achievementType}${x.maxProgress ? ` · needs ${x.maxProgress}` : ''}`} />
    </AdminPage>
  );
}
