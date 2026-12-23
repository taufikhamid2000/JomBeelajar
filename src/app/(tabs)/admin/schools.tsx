import React from 'react';
import { AdminPage } from '@/components/Admin';
import { Crud, type FieldSpec } from '@/components/CrudPage';

/** The database only accepts these. */
const TYPES = ['SMK', 'SMKA', 'MRSM', 'Sekolah Sains', 'Sekolah Sukan', 'Sekolah Seni', 'SBP', 'SMJK', 'KV'] as const;
const FIELDS: FieldSpec[] = [
  { key: 'name', label: 'Name', required: true },
  { key: 'type', label: 'Type', required: true, options: TYPES },
  { key: 'district', label: 'District', required: true },
  { key: 'state', label: 'State', required: true },
  { key: 'code', label: 'Code' },
  { key: 'address', label: 'Address' },
  { key: 'website', label: 'Website' },
  { key: 'phone', label: 'Phone' },
  { key: 'principalName', label: 'Principal' },
  { key: 'totalStudents', label: 'Students', number: true },
];

export default function Schools() {
  return (
    <AdminPage title="Schools">
      <Crud path="/api/schools" one="school" fields={FIELDS} filterKey="type" detail defaults={{ type: TYPES[0] }} title={(x) => String(x.name)} line={(x) => `${x.type} · ${x.district}, ${x.state} · average ${Number(x.averageScore).toFixed(1)}%`} />
    </AdminPage>
  );
}
