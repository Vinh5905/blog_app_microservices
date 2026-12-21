import React, { createContext, useEffect, useState } from 'react';
import createUserAuthService from '../api/userAuthService';
import { postAPI, commentAPI } from '../api';

export const AuthContext = createContext(null);
const getAuthToken = () => localStorage.getItem('jwtToken');
const service = createUserAuthService(getAuthToken);

export function AuthProvider({ children }) {
  const [username, setUsername] = useState('');
  const [status, setStatus] = useState('checking');
  useEffect(() => {
    function syncSession(event) {
      if (event.key === 'jwtToken' || event.key === null) {
        setUsername('');
        setStatus(getAuthToken() ? 'checking' : 'guest');
      }
    }
    window.addEventListener('storage', syncSession);
    return () => window.removeEventListener('storage', syncSession);
  }, []);
  function clear(next) {
    localStorage.removeItem('jwtToken');
    setUsername('');
    setStatus(next);
  }
  useEffect(() => {
    if (status !== 'checking') return;
    let active = true;
    if (!getAuthToken()) setStatus('guest');
    else
      service
        .getCurrentUser()
        .then((user) => {
          if (active) {
            setUsername(user.username);
            setStatus('ready');
          }
        })
        .catch((error) => {
          if (!active) return;
          if (error.response?.status === 401) clear('expired');
          else setStatus('offline');
        });
    return () => {
      active = false;
    };
  }, [status]);

  useEffect(() => {
    const uninstall = [postAPI, commentAPI].map((api) => {
      const key = api.interceptors.response.use(undefined, (error) => {
        if (
          error.response?.status === 401 &&
          getAuthToken() &&
          error.config.headers.Authorization === 'Bearer ' + getAuthToken()
        )
          clear('expired');
        return Promise.reject(error);
      });
      return () => api.interceptors.response.eject(key);
    });
    return () => uninstall.forEach((remove) => remove());
  }, []);

  async function login(name, password) {
    const data = await service.login(name, password);
    localStorage.setItem('jwtToken', data.token);
    setUsername(data.username);
    setStatus('ready');
  }
  function logout() {
    service.logout().catch(() => {});
    clear('guest');
  }
  return (
    <AuthContext.Provider
      value={{
        authenticated: status === 'ready',
        loading: status === 'checking',
        unavailable: status === 'offline',
        expired: status === 'expired',
        retry: () => setStatus('checking'),
        username,
        getAuthToken,
        login,
        logout,
        signup: service.signup,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
