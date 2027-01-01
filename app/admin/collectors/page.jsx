'use client';

import AdminPage from '@/components/admin/AdminPage';
import View from '@/app/admin/_views/AdminCollectorsPage';

export default function Page() {
  return <AdminPage view={View} permission="users.view" />;
}
