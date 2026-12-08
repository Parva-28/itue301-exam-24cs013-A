import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { apiFetch } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import ParticleGlobe from '../components/ParticleGlobe.jsx';
import { homeFor } from '../components/ProtectedRoute.jsx';
import PasswordStrength from '../components/PasswordStrength.jsx';
import { COUNTRIES, DEFAULT_COUNTRY } from '../utils/countries.js';

const EMPTY_FORM = { name: '', email: '', password: '', country: DEFAULT_COUNTRY, phone: '' };

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Already logged in (or just logged in): leave the login page
  if (token) return <Navigate to={homeFor(role)} replace />;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Keep only digits so the number joins cleanly with the dial code
  const handlePhoneChange = (e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') });

  const dialCode = COUNTRIES.find((c) => c.code === form.country).dial;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const { name, email, password, phone } = form;
    try {
      if (isRegister) {
        const fullPhone = phone ? `${dialCode} ${phone}` : undefined;
        await apiFetch('/auth/register', {
          method: 'POST',
          body: { name, email, password, phone: fullPhone },
        });
      }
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
              <div className="field">
                <span className="mono" id="phone-label">
                  Phone
                </span>
                <div className="phone-row">
                  <select
                    name="country"
                    value={form.country}
                    onChange={handleChange}
                    aria-label="Country code"
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} {c.dial}
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={form.phone}
                    onChange={handlePhoneChange}
                    aria-labelledby="phone-label"
                    placeholder="Phone number"
                    minLength={6}
                    maxLength={14}
                  />
                </div>
              </div>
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
          {isRegister && <PasswordStrength password={form.password} />}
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
