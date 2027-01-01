'use client';

import * as React from 'react';
import { Card, PageHead } from '@/components/common/States';
import { useAuth } from '@/context/AuthContext';
import { Navigate } from '@/lib/router-compat';
import AdminDashboardPage from '@/app/admin/_views/AdminDashboardPage';
import RequireAuth from '@/components/common/RequireAuth';
import { STAFF_ROLES } from '@/lib/brand';

function AdminHome() {
  const { hasPermission } = useAuth();
  if (hasPermission('dashboard.view')) return <AdminDashboardPage />;
  if (hasPermission('appointments.view')) return <Navigate to="/admin/appointments" replace />;
  return (
    <div className="state-box">
      <h3>Access denied</h3>
      <p>Your account does not have access to a dashboard module yet. Contact an administrator.</p>
    </div>
  );
}

export default function AdminHomePage() {
  return (
    <RequireAuth roles={STAFF_ROLES}>
      <React.Suspense fallback={<div className="state-box">Loading dashboard…</div>}>
        <AdminHome />
      </React.Suspense>
    </RequireAuth>
  );
}
