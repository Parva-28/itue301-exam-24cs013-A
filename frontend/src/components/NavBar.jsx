import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const LINKS = {
  customer: [
    { to: '/book', label: 'Book Parcel' },
    { to: '/my-parcels', label: 'My Parcels' },
  ],
  agent: [{ to: '/agent', label: 'Agent Panel' }],
};

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const links = token ? LINKS[role] || [] : [{ to: '/', label: 'Login' }];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M12 2 22 7v10l-10 5L2 17V7z M2 7l10 5 10-5 M12 12v10" />
          </svg>
          SwiftParcel
        </Link>
        <div className="nav-links mono">
          {links.map((link) => (
            <Link key={link.to} to={link.to} className={pathname === link.to ? 'active' : ''}>
              {link.label}
            </Link>
          ))}
        </div>
        <div className="nav-user">
          {token && (
            <>
              <span className="muted">{customer?.name}</span>
              <button type="button" className="button" onClick={handleLogout}>
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
