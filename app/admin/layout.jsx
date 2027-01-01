'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { Toaster } from 'react-hot-toast';
import '@/styles/app.css';
import '@/styles/extra.css';
import { AuthProvider } from '@/context/AuthContext';
import RequireAuth from '@/components/common/RequireAuth';
import AdminShell from '@/components/admin/AdminShell';
import { STAFF_ROLES } from '@/lib/brand';

export default function AdminLayout({ children }) {
  const pathname = usePathname() || '';
  const isLogin = pathname === '/admin/login' || pathname === '/admin/login/';

  return (
    <AuthProvider>
      <React.Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center' }}>Loading…</div>}>
        {isLogin ? (
          children
        ) : (
          <RequireAuth roles={STAFF_ROLES}>
            <AdminShell>{children}</AdminShell>
          </RequireAuth>
        )}
      </React.Suspense>
      <Toaster
        position="top-right"
        toastOptions={{
          style: { borderRadius: '10px', background: '#0b1c3f', color: '#fff', fontSize: '0.87rem' },
          success: { iconTheme: { primary: '#0e7c86', secondary: '#0b1c3f' } },
        }}
      />
    </AuthProvider>
  );
}
