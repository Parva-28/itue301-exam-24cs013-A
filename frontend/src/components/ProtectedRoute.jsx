import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// No token -> login page. Wrong role -> My Parcels. Otherwise show the page.
export default function ProtectedRoute({ role, children }) {
  const auth = useAuth();

  if (!auth.token) return <Navigate to="/" replace />;
  if (role && auth.role !== role) return <Navigate to="/my-parcels" replace />;
  return children;
}
