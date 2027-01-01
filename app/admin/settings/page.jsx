'use client';

import AdminPage from '@/components/admin/AdminPage';
import View from '@/app/admin/_views/AdminSettingsPage';

export default function Page() {
  return <AdminPage view={View} permission="settings.view" />;
}
