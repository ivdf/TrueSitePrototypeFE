import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ForcePasswordGuard({ children }: { children: React.ReactNode }) {
  const { forcePasswordChange } = useAuth();
  
  // Check localStorage directly so it doesn't fail on page reload
  const forceChange = localStorage.getItem('truesite_force_change') === 'true';

  if (forceChange || forcePasswordChange) {
    return <Navigate to="/change-password" replace />;
  }

  return <>{children}</>;
}