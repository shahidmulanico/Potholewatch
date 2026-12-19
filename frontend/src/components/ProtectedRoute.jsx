import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import Spinner from './Spinner';

export default function ProtectedRoute({ children, adminOnly = false }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Spinner label="Checking your session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (adminOnly && !isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="pw-card-purple p-8">
          <h2 className="text-2xl font-medium text-brand-heading">Admin access required</h2>
          <p className="mt-2 text-sm text-brand-muted">
            This page is restricted to PotholeWatch India administrators.
          </p>
        </div>
      </div>
    );
  }

  return children;
}
