import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { apiFetch } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import ParticleGlobe from '../components/ParticleGlobe.jsx';

const EMPTY_FORM = { name: '', email: '', password: '', phone: '' };

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Already logged in (or just logged in): leave the login page
  if (token) return <Navigate to={role === 'agent' ? '/agent' : '/my-parcels'} replace />;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isRegister) await apiFetch('/auth/register', { method: 'POST', body: form });
      const { email, password } = form;
      const res = await apiFetch('/auth/login', { method: 'POST', body: { email, password } });
      login(res.token, res.customer);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <section className="container landing">
      <ParticleGlobe />
      <div className="landing-copy">
        <h1>
          Book parcels faster.
          <br />
          Track every one.
        </h1>
        <p>SwiftParcel moves bookings off the phone and tracking out of the spreadsheet.</p>
      </div>
      <div className="panel">
        <div className="tabs mono">
          <button type="button" className={isRegister ? '' : 'active'} onClick={() => setIsRegister(false)}>
            Login
          </button>
          <button type="button" className={isRegister ? 'active' : ''} onClick={() => setIsRegister(true)}>
            Register
          </button>
        </div>
        <form onSubmit={handleSubmit} className="form">
          {isRegister && (
            <>
              <label>
                <span className="mono">Name</span>
                <input name="name" value={form.name} onChange={handleChange} required />
              </label>
              <label>
                <span className="mono">Phone</span>
                <input name="phone" value={form.phone} onChange={handleChange} />
              </label>
            </>
          )}
          <label>
            <span className="mono">Email</span>
            <input type="email" name="email" value={form.email} onChange={handleChange} required />
          </label>
          <label>
            <span className="mono">Password</span>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              minLength={6}
              required
            />
          </label>
          <button type="submit" className="button wide" disabled={busy}>
            {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Login'}
            <span aria-hidden="true">›</span>
          </button>
        </form>
        {error && <p className="error">{error}</p>}
      </div>
    </section>
  );
}
