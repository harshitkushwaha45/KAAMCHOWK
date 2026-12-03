import { Lock, Shield } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, getErrorMessage } from '../services/api';

export function AdminLoginPage() {
  const { admin, setAdmin, loadingSessions } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  if (!loadingSessions && admin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      const res = await api.post('/admin/login', { email, password });
      setAdmin(res.data.admin);
      navigate('/admin/dashboard');
    } catch (error) {
      setErr(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="card-surface p-7 sm:p-8">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-navy text-white">
          <Shield className="h-6 w-6 text-brand-saffron" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-brand-navy">KaamChowk Admin Console</h1>
        <p className="mt-1 text-xs text-slate-600">
          Authorized operations & moderation login. All actions are protected and audit-logged.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Admin Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@kaamchowk.in"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="input-field pl-9"
              />
            </div>
          </div>

          {err && <p className="text-xs font-semibold text-rose-600">{err}</p>}

          <button type="submit" disabled={loading} className="btn-call w-full justify-center py-3">
            {loading ? 'Signing in...' : 'Sign In to Admin Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
