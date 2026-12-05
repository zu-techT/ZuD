import React, { createContext, useContext, useState, useEffect } from 'react';
import { syncWatchProgressFromBackend } from '../utils/watchProgress';
import { api, getUser, setUser, removeUser, setToken, removeToken } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setCurrentUser] = useState(getUser());
  const [loading, setLoading] = useState(true);
  const [activeProfile, setActiveProfileState] = useState(() => {
    const stored = localStorage.getItem('dramora_active_profile');
    return stored ? JSON.parse(stored) : null;
  });

  const setActiveProfile = (profile) => {
    if (profile) {
      localStorage.setItem('dramora_active_profile', JSON.stringify(profile));
      syncWatchProgressFromBackend(profile._id);
    } else {
      localStorage.removeItem('dramora_active_profile');
    }
    setActiveProfileState(profile);
  };

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (getUser()) {
          const res = await api.getMe();
          setCurrentUser(res.data);
          setUser(res.data);
        }
      } catch (err) {
        logout();
      } finally {
        setLoading(false);
      }
    };
    initAuth();
  }, []);

  const login = async (email, password, options = {}) => {
    const payload = typeof options === 'string'
      ? { email, password, kickDeviceId: options }
      : { email, password, ...options };
    const res = await api.login(payload);
    setToken(res.token);
    setUser(res.data);
    setCurrentUser(res.data);
    return res;
  };

  const register = async (name, email, password, extra = {}) => {
    const res = await api.register({ name, email, password, ...extra });
    setToken(res.token);
    setUser(res.data);
    setCurrentUser(res.data);
    return res;
  };

  const socialLogin = async (data) => {
    const res = await api.socialLogin(data);
    setToken(res.token);
    setUser(res.data);
    setCurrentUser(res.data);
    return res;
  };

  const phoneLogin = async (data) => {
    const res = await api.phoneLogin(data);
    setToken(res.token);
    setUser(res.data);
    setCurrentUser(res.data);
    return res;
  };

  const loginWithToken = async (token) => {
    setToken(token);
    const res = await api.getMe();
    setUser(res.data);
    setCurrentUser(res.data);
    return res.data;
  };

  const refreshUser = async () => {
    try {
      const res = await api.getMe();
      if (res.data) {
        setUser(res.data);
        setCurrentUser(res.data);
      }
      return res.data;
    } catch (_) {
      return null;
    }
  };

  const logout = () => {
    removeToken();
    removeUser();
    localStorage.removeItem('dramora_active_profile');
    setCurrentUser(null);
    setActiveProfileState(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        activeProfile,
        setActiveProfile,
        loading,
        login,
        register,
        socialLogin,
        phoneLogin,
        loginWithToken,
        refreshUser,
        logout,
        isAdmin: user?.role === 'admin',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

