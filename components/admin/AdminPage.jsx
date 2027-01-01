'use client';

import * as React from 'react';
import RequireAuth from '@/components/common/RequireAuth';

/**
 * Wraps a migrated admin view with the same role/permission checks the
 * original React Router configuration applied per route.
 */
export default function AdminPage({ view: View, permission, roles }) {
  return (
    <RequireAuth roles={roles} permission={permission}>
      <React.Suspense fallback={<div className="state-box">Loading module…</div>}>
        <View />
      </React.Suspense>
    </RequireAuth>
  );
}
