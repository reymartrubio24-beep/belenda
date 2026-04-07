import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api';

const AuthContext = createContext(null);

// Local fallback credentials (used when backend is not running)
const LOCAL_ADMIN = {
  username: 'admin',
  password: '123123',
  user: {
    id: 1,
    role: 'admin',
    username: 'admin',
    full_name: 'System Administrator'
  }
};

// Generate a simple local token for offline mode
function generateLocalToken(user) {
  const payload = btoa(JSON.stringify({ id: user.id, role: user.role, username: user.username, exp: Date.now() + 12 * 60 * 60 * 1000 }));
  return `local.${payload}.offline`;
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    // Clear any stale local offline tokens — they cause 403 errors against the real backend
    const token = localStorage.getItem('token');
    if (token && token.startsWith('local.')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('authMode');
      return null;
    }
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  });
  const [loading, setLoading] = useState(false);

  const login = async (username, password) => {
    setLoading(true);
    try {
      // Try the backend server first
      const res = await api.post('/auth/login', { username, password });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      localStorage.setItem('authMode', 'server');
      setUser(res.data.user);
      return { success: true };
    } catch (err) {
      // If it's a network error (backend not running), fall back to local auth
      const isNetworkError = !err.response || err.code === 'ERR_NETWORK' || err.message === 'Network Error';
      
      if (isNetworkError) {
        // Backend is not reachable — use local fallback auth
        if (username.toLowerCase() === LOCAL_ADMIN.username && password === LOCAL_ADMIN.password) {
          const token = generateLocalToken(LOCAL_ADMIN.user);
          localStorage.setItem('token', token);
          localStorage.setItem('user', JSON.stringify(LOCAL_ADMIN.user));
          localStorage.setItem('authMode', 'local');
          setUser(LOCAL_ADMIN.user);
          return { success: true };
        }
        return { success: false, message: 'Invalid credentials. (Backend server is offline — using local auth)' };
      }
      
      // Backend responded with an error (e.g. wrong password)
      return { success: false, message: err.response?.data?.message || 'Login failed.' };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('authMode');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
