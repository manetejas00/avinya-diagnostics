'use client';

import AdminPage from '@/components/admin/AdminPage';
import View from '@/app/admin/_views/AdminContactMessagesPage';

export default function Page() {
  return <AdminPage view={View} permission="contact.view" />;
}
