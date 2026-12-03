import { Clock, Flag, Heart, History, LayoutDashboard, LogOut, Search, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, useLocation } from 'react-router-dom';
import { WorkerCard } from '../components/WorkerCard';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export function CustomerDashboardPage() {
  const { customer, setCustomer, loadingSessions, logoutCustomer } = useAuth();
  const location = useLocation();
  const [activity, setActivity] = useState({
    favourites: [],
    recentlyViewed: [],
    searchHistory: [],
    reviews: [],
    reports: [],
    projects: [],
    rfqs: [],
  });
  const [profileForm, setProfileForm] = useState({ name: '', email: '', city: '', locality: '' });
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (customer) {
      setProfileForm({
        name: customer.name || '',
        email: customer.email || '',
        city: customer.city || '',
        locality: customer.locality || '',
      });
      api
        .get('/customers/activity')
        .then((res) => setActivity(res.data))
        .catch(() => {});
    }
  }, [customer]);

  if (!loadingSessions && !customer) {
    return <Navigate to="/login" replace />;
  }

  if (loadingSessions || !customer) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-56 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  const currentSection = location.pathname.split('/')[2] || 'dashboard';

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavedMsg('');
    const res = await api.patch('/customers/me', profileForm);
    setCustomer(res.data.customer);
    setSavedMsg('Profile saved.');
  };

  const navItems = [
    { path: '/customer/dashboard', id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { path: '/customer/favourites', id: 'favourites', label: 'Favourite Workers', icon: Heart },
    { path: '/customer/recent', id: 'recent', label: 'Recently Viewed', icon: Clock },
    { path: '/customer/history', id: 'history', label: 'Search History', icon: History },
    { path: '/customer/feedback', id: 'feedback', label: 'Feedback & Reports', icon: Flag },
    { path: '/customer/profile', id: 'profile', label: 'My Profile', icon: User },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="lg:col-span-3">
          <div className="card-surface p-4">
            <div className="border-b border-slate-100 pb-4">
              <div className="text-sm font-extrabold text-brand-navy">{customer.name || 'KaamChowk Customer'}</div>
              <div className="text-xs text-slate-500">{customer.phone}</div>
            </div>
            <nav className="mt-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.id}
                    to={item.path}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold ${
                        isActive ? 'bg-brand-navy text-white' : 'text-slate-700 hover:bg-slate-50'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                );
              })}
              <button
                type="button"
                onClick={logoutCustomer}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" /> Logout
              </button>
            </nav>
          </div>
        </aside>

        {/* Main Content */}
        <div className="space-y-6 lg:col-span-9">
          {currentSection === 'dashboard' && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="card-surface p-5">
                  <div className="text-xs font-semibold text-slate-500">Favourite Workers</div>
                  <div className="mt-1 text-2xl font-extrabold text-brand-navy">{activity.favourites.length}</div>
                </div>
                <div className="card-surface p-5">
                  <div className="text-xs font-semibold text-slate-500">Recently Viewed</div>
                  <div className="mt-1 text-2xl font-extrabold text-brand-navy">{activity.recentlyViewed.length}</div>
                </div>
                <div className="card-surface p-5">
                  <div className="text-xs font-semibold text-slate-500">Searches Saved</div>
                  <div className="mt-1 text-2xl font-extrabold text-brand-navy">{activity.searchHistory.length}</div>
                </div>
              </div>

              <div className="card-surface p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-brand-navy">Quick Repeat Contact (Favourites)</h2>
                  <Link to="/search" className="btn-primary py-2 text-xs">
                    <Search className="h-3.5 w-3.5" /> New Search
                  </Link>
                </div>
                {activity.favourites.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">No favourite workers saved yet. Tap the heart icon on any worker card to save for repeat contact.</p>
                ) : (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {activity.favourites.slice(0, 4).map((w) => (
                      <WorkerCard key={w.id} worker={w} />
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {currentSection === 'favourites' && (
            <div className="card-surface p-6">
              <h1 className="text-xl font-extrabold text-brand-navy">Favourite Workers</h1>
              {activity.favourites.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No saved workers yet.</p>
              ) : (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {activity.favourites.map((w) => (
                    <WorkerCard key={w.id} worker={w} isFavourite />
                  ))}
                </div>
              )}
            </div>
          )}

          {currentSection === 'recent' && (
            <div className="card-surface p-6">
              <h1 className="text-xl font-extrabold text-brand-navy">Recently Viewed Workers</h1>
              {activity.recentlyViewed.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No recently viewed workers yet.</p>
              ) : (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {activity.recentlyViewed.map((item) => (
                    <WorkerCard key={item.worker.id} worker={item.worker} />
                  ))}
                </div>
              )}
            </div>
          )}

          {currentSection === 'history' && (
            <div className="card-surface p-6">
              <h1 className="text-xl font-extrabold text-brand-navy">Search History</h1>
              {activity.searchHistory.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No searches recorded yet.</p>
              ) : (
                <div className="mt-4 divide-y divide-slate-100">
                  {activity.searchHistory.map((h, i) => (
                    <div key={i} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                      <div>
                        <span className="font-bold text-brand-navy">{h.categoryName}</span> • {h.locationLabel} ({h.radiusKm} km)
                        <div className="text-xs text-slate-400">{new Date(h.searchedAt).toLocaleString()}</div>
                      </div>
                      <Link
                        to={`/search?category=${h.categorySlug}&locality=${encodeURIComponent(h.locationLabel)}`}
                        className="btn-secondary py-1.5 text-xs"
                      >
                        Search Again
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {currentSection === 'feedback' && (
            <div className="space-y-4">
              <div className="card-surface p-6">
                <h1 className="text-xl font-extrabold text-brand-navy">My Feedback & Reports</h1>
                <h2 className="mt-4 text-sm font-bold text-slate-700">Submitted Reviews ({activity.reviews.length})</h2>
                {activity.reviews.map((r) => (
                  <div key={r._id} className="mt-2 rounded-xl bg-slate-50 p-3 text-xs">
                    <strong>{r.worker?.name || 'Worker'}</strong> — {r.rating}/5 ({r.moderationStatus})
                    <p className="mt-1 text-slate-600">{r.comment}</p>
                  </div>
                ))}

                <h2 className="mt-6 text-sm font-bold text-slate-700">Submitted Reports ({activity.reports.length})</h2>
                {activity.reports.map((rep) => (
                  <div key={rep._id} className="mt-2 rounded-xl bg-slate-50 p-3 text-xs">
                    <strong>{rep.reason}</strong> — Status: {rep.status}
                    <p className="mt-1 text-slate-600">{rep.details}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {currentSection === 'profile' && (
            <form onSubmit={handleSaveProfile} className="card-surface space-y-4 p-6">
              <h1 className="text-xl font-extrabold text-brand-navy">My Profile</h1>
              <div className="grid gap-4 sm:grid-cols-2">
                <input value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} placeholder="Full Name" className="input-field" />
                <input type="email" value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} placeholder="Email" className="input-field" />
                <input value={profileForm.city} onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })} placeholder="City" className="input-field" />
                <input value={profileForm.locality} onChange={(e) => setProfileForm({ ...profileForm, locality: e.target.value })} placeholder="Locality" className="input-field" />
              </div>
              <button type="submit" className="btn-primary">Save Profile</button>
              {savedMsg && <p className="text-xs font-bold text-emerald-700">{savedMsg}</p>}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
