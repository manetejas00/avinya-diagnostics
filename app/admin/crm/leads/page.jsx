'use client';

import AdminPage from '@/components/admin/AdminPage';
import View from '@/app/admin/_views/AdminCrmLeadsPage';

export default function Page() {
  return <AdminPage view={View} permission="crm.view" />;
}
