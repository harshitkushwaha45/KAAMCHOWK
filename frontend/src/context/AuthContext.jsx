import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [worker, setWorker] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [loadingSessions, setLoadingSessions] = useState(true);

  const refreshSessions = async () => {
    setLoadingSessions(true);
    try {
      const [custRes, workRes, admRes] = await Promise.allSettled([
        api.get('/customers/me'),
        api.get('/workers/me/profile'),
        api.get('/admin/me'),
      ]);
      setCustomer(custRes.status === 'fulfilled' ? custRes.value.data.customer : null);
      setWorker(workRes.status === 'fulfilled' ? workRes.value.data.worker : null);
      setAdmin(admRes.status === 'fulfilled' ? admRes.value.data.admin : null);
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    refreshSessions();
  }, []);

  const logoutCustomer = async () => {
    await api.post('/customers/logout').catch(() => {});
    setCustomer(null);
  };

  const logoutWorker = async () => {
    await api.post('/workers/logout').catch(() => {});
    setWorker(null);
  };

  const logoutAdmin = async () => {
    await api.post('/admin/logout').catch(() => {});
    setAdmin(null);
  };

  return (
    <AuthContext.Provider
      value={{
        customer,
        setCustomer,
        worker,
        setWorker,
        admin,
        setAdmin,
        loadingSessions,
        refreshSessions,
        logoutCustomer,
        logoutWorker,
        logoutAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
