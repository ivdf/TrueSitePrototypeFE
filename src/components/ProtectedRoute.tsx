import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ children, requireAdmin = false }: { children: React.ReactNode, requireAdmin?: boolean }) {
  const { user, token } = useAuth();

  // 1. Check localStorage directly for the most accurate, instant result
  const storedToken = localStorage.getItem('truesite_token');
  const storedUserStr = localStorage.getItem('truesite_user');
  
  // If the browser has no token, kick them out immediately
  if (!storedToken || !storedUserStr) {
    return <Navigate to="/signin" replace />;
  }

  let storedUser;
  try {
    storedUser = JSON.parse(storedUserStr);
  } catch {
    return <Navigate to="/signin" replace />;
  }

  // 2. If they are asking for the Admin page, but the stored user is NOT an admin
  if (requireAdmin && storedUser.Role !== 'Admin') {
    return <Navigate to="/" replace />; // Send them to home page
  }

  // 3. If React state hasn't caught up yet, just render the children
  // (The backend will reject API calls anyway if the token is bad)
  return <>{children}</>;
}