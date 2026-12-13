import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, clearToken, getToken, saveToken, setUnauthorizedHandler } from '../api/client.js';

const AuthContext = createContext(null);

// Holds the logged-in user and the login, register and logout actions.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // If a token is saved, we check it with the server before showing any page.
  const [checking, setChecking] = useState(() => Boolean(getToken()));

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  // Any 401 from the API logs the user out.
  useEffect(() => {
    setUnauthorizedHandler(logout);
  }, [logout]);

  useEffect(() => {
    if (!getToken()) return;
    api('/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

  async function login(email, password) {
    const data = await api('/auth/login', { method: 'POST', body: { email, password } });
    saveToken(data.token);
    setUser(data.user);
  }

  async function register(name, email, password) {
    const data = await api('/auth/register', { method: 'POST', body: { name, email, password } });
    saveToken(data.token);
    setUser(data.user);
  }

  return (
    <AuthContext.Provider value={{ user, checking, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
