'use client';

import AdminPage from '@/components/admin/AdminPage';
import View from '@/app/admin/_views/AdminSeedersPage';

export default function Page() {
  return <AdminPage view={View} roles={['super_admin']} />;
}
