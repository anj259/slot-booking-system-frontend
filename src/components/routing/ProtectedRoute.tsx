import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAppSelector } from '@/src/store/hooks';
import type { UserRole } from '@/src/types';
import { LoadingSpinner } from '@/src/components/ui/LoadingSpinner';

export interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, isInitializing, user } = useAppSelector((state) => state.auth);
  const location = useLocation();

  if (isInitializing) {
    return <LoadingSpinner fullScreen label="Restoring session..." />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallbackPath = user.role === 'admin' ? '/admin/dashboard' : '/';
    return <Navigate to={fallbackPath} replace />;
  }

  return <>{children}</>;
}
