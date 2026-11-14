import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LoadingState } from './ui';

export function RouteGuard() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState />;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
