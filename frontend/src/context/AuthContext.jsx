import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const AuthContext = createContext(null);
const STORAGE_KEY = 'swiftparcel-auth';
const LOGGED_OUT = { customer: null, token: null, role: null };

// sessionStorage keeps the login across a page refresh, until the tab is closed
function readSaved() {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) || LOGGED_OUT;
  } catch {
    return LOGGED_OUT;
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readSaved);

  const login = useCallback((token, customer) => {
    const next = { customer, token, role: customer.role };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setAuth(next);
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY);
    setAuth(LOGGED_OUT);
  }, []);

  const value = useMemo(() => ({ ...auth, login, logout }), [auth, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
