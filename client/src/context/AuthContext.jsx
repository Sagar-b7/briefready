import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  fetchCurrentUser,
  getAuthToken,
  loginCustomer as apiLoginCustomer,
  loginDeveloper as apiLoginDeveloper,
  logoutUser,
  registerCustomer as apiRegisterCustomer,
  setAuthToken,
} from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setChecking(false);
      return;
    }
    fetchCurrentUser()
      .then((res) => setUser(res.user))
      .catch(() => {
        setAuthToken('');
        setUser(null);
      })
      .finally(() => setChecking(false));
  }, []);

  const registerCustomer = async (payload) => {
    const res = await apiRegisterCustomer(payload);
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const loginCustomer = async (payload) => {
    const res = await apiLoginCustomer(payload);
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const loginDeveloper = async (payload) => {
    const res = await apiLoginDeveloper(payload);
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    try {
      await logoutUser();
    } catch {
      // ignore network error on logout
    }
    setAuthToken('');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        checking,
        registerCustomer,
        loginCustomer,
        loginDeveloper,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
