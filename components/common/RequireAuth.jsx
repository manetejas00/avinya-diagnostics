'use client';

import { Navigate, useLocation } from '@/lib/router-compat';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { LoadingState } from './States';

export function AccessDenied({ message = 'You do not have permission to view this page.' }) {
  return (
    <div className="container" style={{ padding: '3rem 0' }}>
      <div className="state-box">
        <ShieldAlert size={28} color="#b42318" />
        <h3>Access denied</h3>
        <p>{message}</p>
        <a href="/" className="btn btn-secondary btn-sm">Go to home</a>
      </div>
    </div>
  );
}

export default function RequireAuth({ children, roles, permission }) {
  const { user, loading, hasPermission } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container" style={{ padding: '3rem 0' }}>
        <LoadingState label="Checking your sessionâ€¦" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/admin/login?from=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }

  if (roles && roles.length > 0 && !roles.includes(user.role_name)) {
    return <AccessDenied />;
  }

  if (permission && !hasPermission(permission)) {
    return <AccessDenied />;
  }

  return children;
}
