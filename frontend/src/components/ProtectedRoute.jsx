import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function homeFor(role) {
  if (role === 'agent') return '/agent';
  if (role === 'customer') return '/my-parcels';
  return '/track';
}

// No token -> login page. Wrong role -> that role's home page (customers go to /my-parcels).
export default function ProtectedRoute({ role, children }) {
  const auth = useAuth();

  if (!auth.token) return <Navigate to="/" replace />;
  if (role && auth.role !== role) return <Navigate to={homeFor(auth.role)} replace />;
  return children;
}
