import React, { createContext, useContext, useState, useEffect } from 'react';
import { AUTH_TOKEN_KEY, getCurrentUser } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(AUTH_TOKEN_KEY));
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setToken(null);
      setAuthReady(true);
    };
    window.addEventListener('rentify:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('rentify:unauthorized', handleUnauthorized);
  }, []);

  useEffect(() => {
    let active = true;
    let savedUser = null;
    try {
      const saved = localStorage.getItem('rentify_user');
      savedUser = saved ? JSON.parse(saved) : null;
    } catch (error) {
      console.error('Failed to parse saved user from localStorage', error);
      localStorage.removeItem('rentify_user');
    }

    if (!savedUser) {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      setToken(null);
      setAuthReady(true);
      return () => { active = false; };
    }

    getCurrentUser().then((currentUser) => {
      if (!active) return;
      setUser(currentUser);
      localStorage.setItem('rentify_user', JSON.stringify(currentUser));
    }).catch((error) => {
      if (!active) return;
      console.error('Could not validate the current Rentify session', error);
      setUser(null);
      localStorage.removeItem('rentify_user');
      localStorage.removeItem(AUTH_TOKEN_KEY);
      setToken(null);
    }).finally(() => {
      if (active) setAuthReady(true);
    });

    return () => { active = false; };
  }, []);

  const login = (userData, accessToken) => {
    setUser(userData);
    localStorage.setItem('rentify_user', JSON.stringify(userData));
    if (accessToken) {
      setToken(accessToken);
      localStorage.setItem(AUTH_TOKEN_KEY, accessToken);
    }
    setAuthReady(true);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('rentify_user');
    localStorage.removeItem(AUTH_TOKEN_KEY);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isAuthenticated: !!user, authReady }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
