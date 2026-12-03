import {
  BarChart3,
  Check,
  CheckCircle2,
  Flag,
  FolderTree,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageSquare,
  Plus,
  Settings,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Navigate, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, getErrorMessage } from '../services/api';

export function AdminDashboardPage() {
  const { admin, loadingSessions, logoutAdmin } = useAuth();
  const location = useLocation();
  const section = location.pathname.split('/')[2] || 'dashboard';

  const [overview, setOverview] = useState(null);
  const [workers, setWorkers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cities, setCities] = useState([]);
  const [localities, setLocalities] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [reports, setReports] = useState([]);
  const [settings, setSettings] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [contactMsgs, setContactMsgs] = useState([]);
  const [expansion, setExpansion] = useState({ projects: [], rfqs: [], businesses: [] });

  const [workerFilter, setWorkerFilter] = useState({ q: '', approvalStatus: '', source: '' });
  const [showAddWorker, setShowAddWorker] = useState(false);
  const [newWorker, setNewWorker] = useState({
    phone: '',
    name: '',
    skillSlugs: ['plumber'],
    city: 'Indore',
    locality: 'Vijay Nagar',
    pincode: '452010',
    serviceRadiusKm: 5,
    phoneDisplayConsent: true,
    registrationSource: 'admin_assisted',
    experienceYears: '',
    approvalStatus: 'approved',
    phoneVerified: true,
    identityChecked: false,
    skillDocChecked: false,
    privateNotes: '',
  });

  const [newCategory, setNewCategory] = useState({
    name: '',
    nameHi: '',
    group: 'home_services',
    workflowType: 'direct_contact',
    description: '',
    isPopular: false,
  });

  const [newCity, setNewCity] = useState({ name: '', nameHi: '', state: '', tier: 'tier_2', lat: '', lng: '' });
  const [newLocality, setNewLocality] = useState({ cityId: '', name: '', nameHi: '', pincode: '', lat: '', lng: '' });

  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadSectionData = useCallback(async () => {
    if (!admin) return;
    try {
      const [ovRes, wRes, cRes] = await Promise.all([
        api.get('/admin/analytics/overview'),
        api.get('/admin/workers', { params: workerFilter }),
        api.get('/admin/categories'),
      ]);
      setOverview(ovRes.data);
      setWorkers(wRes.data.workers || []);
      setCategories(cRes.data.categories || []);

      if (section === 'customers') {
        const res = await api.get('/admin/customers');
        setCustomers(res.data.customers || []);
      } else if (section === 'locations') {
        const res = await api.get('/admin/locations');
        setCities(res.data.cities || []);
        setLocalities(res.data.localities || []);
      } else if (section === 'reviews') {
        const res = await api.get('/admin/reviews');
        setReviews(res.data.reviews || []);
      } else if (section === 'reports') {
        const res = await api.get('/admin/reports');
        setReports(res.data.reports || []);
      } else if (section === 'analytics') {
        const [aRes, mRes, eRes] = await Promise.all([
          api.get('/admin/audit-logs'),
          api.get('/admin/contact-messages'),
          api.get('/admin/expansion'),
        ]);
        setAuditLogs(aRes.data.logs || []);
        setContactMsgs(mRes.data.messages || []);
        setExpansion(eRes.data);
      } else if (section === 'settings') {
        const res = await api.get('/admin/settings');
        setSettings(res.data.settings);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, [admin, section, workerFilter]);

  useEffect(() => {
    loadSectionData();
  }, [loadSectionData]);

  if (!loadingSessions && !admin) {
    return <Navigate to="/admin/login" replace />;
  }

  if (loadingSessions || !admin) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  const handleAddWorker = async (e) => {
    e.preventDefault();
    setNotice('');
    setError('');
    try {
      await api.post('/admin/workers', {
        phone: newWorker.phone,
        name: newWorker.name,
        skillSlugs: newWorker.skillSlugs,
        city: newWorker.city,
        locality: newWorker.locality,
        pincode: newWorker.pincode,
        serviceRadiusKm: Number(newWorker.serviceRadiusKm),
        phoneDisplayConsent: newWorker.phoneDisplayConsent,
        registrationSource: newWorker.registrationSource,
        experienceYears: newWorker.experienceYears !== '' ? Number(newWorker.experienceYears) : null,
        approvalStatus: newWorker.approvalStatus,
        verification: {
          phoneVerified: newWorker.phoneVerified,
          identityChecked: newWorker.identityChecked,
          skillDocChecked: newWorker.skillDocChecked,
          adminApproved: newWorker.approvalStatus === 'approved',
        },
        privateNotes: newWorker.privateNotes,
      });
      setShowAddWorker(false);
      setNewWorker({ ...newWorker, phone: '', name: '', privateNotes: '' });
      setNotice('Worker added via Admin-Assisted Onboarding.');
      loadSectionData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleApproval = async (id, approvalStatus) => {
    await api.patch(`/admin/workers/${id}/approval`, { approvalStatus });
    setNotice(`Worker marked ${approvalStatus}.`);
    loadSectionData();
  };

  const handleToggleConsentOrStatus = async (w, patch) => {
    await api.patch(`/admin/workers/${w._id}`, patch);
    setNotice(`Updated listing for ${w.phone}.`);
    loadSectionData();
  };

  const handleDeleteWorker = async (id) => {
    await api.delete(`/admin/workers/${id}`);
    setNotice('Worker listing removed.');
    loadSectionData();
  };

  const handleVerificationUpdate = async (w, field) => {
    const currentVal = Boolean(w.verification?.[field]);
    await api.patch(`/admin/workers/${w._id}/verification`, { [field]: !currentVal });
    setNotice(`Updated verification (${field}) for ${w.phone}.`);
    loadSectionData();
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    await api.post('/admin/categories', newCategory);
    setNewCategory({ name: '', nameHi: '', group: 'home_services', workflowType: 'direct_contact', description: '', isPopular: false });
    setNotice('Category created.');
    loadSectionData();
  };

  const handleCreateCity = async (e) => {
    e.preventDefault();
    await api.post('/admin/cities', newCity);
    setNewCity({ name: '', nameHi: '', state: '', tier: 'tier_2', lat: '', lng: '' });
    setNotice('City created.');
    loadSectionData();
  };

  const handleCreateLocality = async (e) => {
    e.preventDefault();
    await api.post('/admin/localities', newLocality);
    setNewLocality({ cityId: '', name: '', nameHi: '', pincode: '', lat: '', lng: '' });
    setNotice('Locality added.');
    loadSectionData();
  };

  const handleModerateReview = async (id, moderationStatus) => {
    await api.patch(`/admin/reviews/${id}`, { moderationStatus });
    setNotice(`Review marked ${moderationStatus}.`);
    loadSectionData();
  };

  const handleResolveReport = async (id, status) => {
    await api.patch(`/admin/reports/${id}`, { status });
    setNotice(`Report updated to ${status}.`);
    loadSectionData();
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    await api.patch('/admin/settings', settings);
    setNotice('Platform settings updated.');
  };

  const navLinks = [
    { path: '/admin/dashboard', id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { path: '/admin/workers', id: 'workers', label: 'Workers & Onboarding', icon: Wrench },
    { path: '/admin/verifications', id: 'verifications', label: 'Verifications', icon: UserCheck },
    { path: '/admin/customers', id: 'customers', label: 'Customers', icon: Users },
    { path: '/admin/categories', id: 'categories', label: 'Categories', icon: FolderTree },
    { path: '/admin/locations', id: 'locations', label: 'Locations', icon: MapPin },
    { path: '/admin/reviews', id: 'reviews', label: 'Reviews', icon: MessageSquare },
    { path: '/admin/reports', id: 'reports', label: 'Reports', icon: Flag },
    { path: '/admin/analytics', id: 'analytics', label: 'Analytics & Audit', icon: BarChart3 },
    { path: '/admin/settings', id: 'settings', label: 'Platform Settings', icon: Settings },
  ];

  const kpis = overview?.kpis || {};

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="lg:col-span-3">
          <div className="card-surface sticky top-20 p-4">
            <div className="border-b border-slate-100 pb-3">
              <div className="text-sm font-extrabold text-brand-navy">{admin.name}</div>
              <div className="text-xs text-slate-500">{admin.email} • {admin.role}</div>
            </div>
            <nav className="mt-3 space-y-1">
              {navLinks.map((n) => {
                const Icon = n.icon;
                return (
                  <NavLink
                    key={n.id}
                    to={n.path}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold ${
                        isActive ? 'bg-brand-navy text-white' : 'text-slate-700 hover:bg-slate-50'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {n.label}
                  </NavLink>
                );
              })}
              <button
                type="button"
                onClick={logoutAdmin}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" /> Logout
              </button>
            </nav>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="space-y-6 lg:col-span-9">
          {notice && (
            <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
              <span>{notice}</span>
              <button type="button" onClick={() => setNotice('')}><X className="h-4 w-4" /></button>
            </div>
          )}
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          {/* OVERVIEW */}
          {section === 'dashboard' && (
            <div className="space-y-6">
              <h1 className="text-2xl font-extrabold text-brand-navy">Operations Dashboard</h1>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                  { label: 'Total Workers', val: kpis.totalWorkers ?? 0 },
                  { label: 'Approved Live', val: kpis.approvedWorkers ?? 0, cls: 'text-emerald-700' },
                  { label: 'Pending Approval', val: kpis.pendingWorkers ?? 0, cls: 'text-amber-700' },
                  { label: 'Total Customers', val: kpis.totalCustomers ?? 0 },
                  { label: 'Total Searches', val: kpis.totalSearches ?? 0 },
                  { label: 'Call Clicks', val: kpis.phoneClicks ?? 0, cls: 'text-brand-saffron' },
                  { label: 'WhatsApp Clicks', val: kpis.whatsappClicks ?? 0, cls: 'text-emerald-700' },
                  { label: 'Open Reports', val: kpis.openReports ?? 0, cls: 'text-rose-600' },
                ].map((k) => (
                  <div key={k.label} className="card-surface p-4">
                    <div className="text-xs font-semibold text-slate-500">{k.label}</div>
                    <div className={`mt-1 text-2xl font-extrabold ${k.cls || 'text-brand-navy'}`}>
                      {k.val}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="card-surface p-5">
                  <h2 className="text-sm font-bold text-brand-navy">Top Searched Categories</h2>
                  <div className="mt-3 space-y-2 text-xs">
                    {(overview?.topSearchCategories || []).map((c) => (
                      <div key={c._id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                        <span className="font-semibold capitalize">{c._id.replace(/-/g, ' ')}</span>
                        <span className="font-bold text-brand-saffron">{c.count} searches</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card-surface p-5">
                  <h2 className="text-sm font-bold text-brand-navy">Workers by City</h2>
                  <div className="mt-3 space-y-2 text-xs">
                    {(overview?.cityBreakdown || []).map((c) => (
                      <div key={c._id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                        <span className="font-semibold">{c._id}</span>
                        <span>{c.approved} approved / {c.total} total</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* WORKERS + ADMIN-ASSISTED ONBOARDING */}
          {section === 'workers' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-extrabold text-brand-navy">
                  Worker Management & Assisted Onboarding
                </h1>
                <button
                  type="button"
                  onClick={() => setShowAddWorker((v) => !v)}
                  className="btn-primary py-2 text-xs"
                >
                  <Plus className="h-4 w-4" /> Admin-Assisted Add Worker
                </button>
              </div>

              {showAddWorker && (
                <form onSubmit={handleAddWorker} className="card-surface space-y-4 border-brand-saffron/40 p-5">
                  <h2 className="text-base font-bold text-brand-navy">Method B: Admin / Field Representative Onboarding</h2>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <input required placeholder="Mobile Number *" value={newWorker.phone} onChange={(e) => setNewWorker({ ...newWorker, phone: e.target.value })} className="input-field" />
                    <input placeholder="Worker Name (Optional)" value={newWorker.name} onChange={(e) => setNewWorker({ ...newWorker, name: e.target.value })} className="input-field" />
                    <select value={newWorker.registrationSource} onChange={(e) => setNewWorker({ ...newWorker, registrationSource: e.target.value })} className="input-field">
                      <option value="admin_assisted">Admin-Assisted Registration</option>
                      <option value="field_representative">Field Representative</option>
                      <option value="business_partnership">Business Partnership</option>
                      <option value="self">Self-Registration</option>
                    </select>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-4">
                    <input required placeholder="City *" value={newWorker.city} onChange={(e) => setNewWorker({ ...newWorker, city: e.target.value })} className="input-field" />
                    <input required placeholder="Locality *" value={newWorker.locality} onChange={(e) => setNewWorker({ ...newWorker, locality: e.target.value })} className="input-field" />
                    <input placeholder="PIN Code" value={newWorker.pincode} onChange={(e) => setNewWorker({ ...newWorker, pincode: e.target.value })} className="input-field" />
                    <input type="number" placeholder="Experience Yrs" value={newWorker.experienceYears} onChange={(e) => setNewWorker({ ...newWorker, experienceYears: e.target.value })} className="input-field" />
                  </div>

                  <div>
                    <div className="mb-1 text-xs font-bold text-slate-600">Select Skills (Multi-skill supported):</div>
                    <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-slate-200 p-2.5">
                      {categories.map((cat) => {
                        const sel = newWorker.skillSlugs.includes(cat.slug);
                        return (
                          <button
                            key={cat.slug}
                            type="button"
                            onClick={() =>
                              setNewWorker((prev) => ({
                                ...prev,
                                skillSlugs: sel
                                  ? prev.skillSlugs.filter((s) => s !== cat.slug)
                                  : [...prev.skillSlugs, cat.slug],
                              }))
                            }
                            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                              sel ? 'bg-brand-saffron text-white' : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {cat.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs">
                    <label className="flex items-center gap-1.5 font-semibold">
                      <input type="checkbox" checked={newWorker.phoneDisplayConsent} onChange={(e) => setNewWorker({ ...newWorker, phoneDisplayConsent: e.target.checked })} />
                      Explicit Phone Display Consent Obtained
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input type="checkbox" checked={newWorker.phoneVerified} onChange={(e) => setNewWorker({ ...newWorker, phoneVerified: e.target.checked })} />
                      Phone Verified
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input type="checkbox" checked={newWorker.identityChecked} onChange={(e) => setNewWorker({ ...newWorker, identityChecked: e.target.checked })} />
                      Identity Checked
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input type="checkbox" checked={newWorker.skillDocChecked} onChange={(e) => setNewWorker({ ...newWorker, skillDocChecked: e.target.checked })} />
                      Skill Doc Checked
                    </label>
                  </div>

                  <input placeholder="Internal Admin Private Note (never shown publicly)" value={newWorker.privateNotes} onChange={(e) => setNewWorker({ ...newWorker, privateNotes: e.target.value })} className="input-field" />

                  <button type="submit" className="btn-primary py-2 text-xs">Save Worker Listing</button>
                </form>
              )}

              {/* Search & Filter */}
              <div className="card-surface flex flex-wrap gap-3 p-4">
                <input
                  placeholder="Search name, phone, locality, skill..."
                  value={workerFilter.q}
                  onChange={(e) => setWorkerFilter({ ...workerFilter, q: e.target.value })}
                  className="input-field max-w-xs"
                />
                <select
                  value={workerFilter.approvalStatus}
                  onChange={(e) => setWorkerFilter({ ...workerFilter, approvalStatus: e.target.value })}
                  className="input-field max-w-[180px]"
                >
                  <option value="">All Approval States</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
                <select
                  value={workerFilter.source}
                  onChange={(e) => setWorkerFilter({ ...workerFilter, source: e.target.value })}
                  className="input-field max-w-[200px]"
                >
                  <option value="">All Sources</option>
                  <option value="self">Self Registration</option>
                  <option value="admin_assisted">Admin Assisted</option>
                  <option value="field_representative">Field Representative</option>
                  <option value="business_partnership">Business Partnership</option>
                </select>
              </div>

              <div className="space-y-3">
                {workers.map((w) => (
                  <div key={w._id} className="card-surface flex flex-wrap items-center justify-between gap-4 p-4 text-xs">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-brand-navy">
                          {w.name || 'Unnamed Basic Listing'}
                        </span>
                        <span className="font-semibold text-slate-600">{w.phone}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-bold uppercase ${
                            w.approvalStatus === 'approved'
                              ? 'bg-emerald-50 text-emerald-700'
                              : w.approvalStatus === 'pending'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {w.approvalStatus}
                        </span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-600">
                          {w.registrationSource}
                        </span>
                        {w.isDemoData && <span className="rounded bg-slate-200 px-2 py-0.5">Demo</span>}
                      </div>
                      <div className="text-slate-600">
                        {(w.skills || []).map((s) => s.categoryName).join(', ')} • {w.locality}, {w.city} (Radius: {w.serviceRadiusKm}km)
                      </div>
                      <div className="text-slate-500">
                        Consent: {w.phoneDisplayConsent ? 'Yes' : 'No'} • Status: {w.listingStatus} • Views: {w.stats?.profileViews || 0} • Calls: {w.stats?.phoneClicks || 0} • WA: {w.stats?.whatsappClicks || 0}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {w.approvalStatus !== 'approved' && (
                        <button type="button" onClick={() => handleApproval(w._id, 'approved')} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 font-semibold text-white">
                          <Check className="h-3.5 w-3.5" /> Approve
                        </button>
                      )}
                      {w.approvalStatus !== 'rejected' && (
                        <button type="button" onClick={() => handleApproval(w._id, 'rejected')} className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 font-semibold text-amber-900">
                          Reject
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleConsentOrStatus(w, {
                            listingStatus: w.listingStatus === 'active' ? 'inactive' : 'active',
                          })
                        }
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700"
                      >
                        {w.listingStatus === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleConsentOrStatus(w, {
                            phoneDisplayConsent: !w.phoneDisplayConsent,
                          })
                        }
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700"
                      >
                        {w.phoneDisplayConsent ? 'Hide Phone' : 'Show Phone'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteWorker(w._id)}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                        title="Remove Listing"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VERIFICATIONS */}
          {section === 'verifications' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-extrabold text-brand-navy">Verification Management</h1>
              <p className="text-xs text-slate-600">
                Toggle only verification checks that have genuinely been completed. Never auto-verify skills or identities.
              </p>
              {workers.map((w) => (
                <div key={w._id} className="card-surface flex flex-wrap items-center justify-between gap-4 p-4 text-xs">
                  <div>
                    <div className="text-sm font-bold text-brand-navy">{w.name || w.phone}</div>
                    <div className="text-slate-500">{w.phone} • {w.city}</div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { field: 'phoneVerified', label: 'Phone Verified' },
                      { field: 'identityChecked', label: 'Identity Checked' },
                      { field: 'skillDocChecked', label: 'Skill Doc Checked' },
                      { field: 'adminApproved', label: 'Admin Approved' },
                    ].map((v) => {
                      const active = Boolean(w.verification?.[v.field]);
                      return (
                        <button
                          key={v.field}
                          type="button"
                          onClick={() => handleVerificationUpdate(w, v.field)}
                          className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 font-semibold ${
                            active
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                              : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          {v.label}: {active ? 'YES' : 'NO'}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* CUSTOMERS */}
          {section === 'customers' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-extrabold text-brand-navy">Customer Management</h1>
              {customers.length === 0 ? (
                <div className="card-surface p-6 text-sm text-slate-500">No registered customers yet.</div>
              ) : (
                customers.map((c) => (
                  <div key={c._id} className="card-surface flex items-center justify-between p-4 text-xs">
                    <div>
                      <div className="text-sm font-bold text-brand-navy">{c.name || 'Customer'} ({c.phone})</div>
                      <div className="text-slate-500">{c.city || 'No city'} • Favourites: {c.favourites?.length || 0}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.patch(`/admin/customers/${c._id}`, { isActive: !c.isActive });
                        loadSectionData();
                      }}
                      className="btn-secondary py-1.5 text-xs"
                    >
                      {c.isActive ? 'Deactivate' : 'Reactivate'}
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* CATEGORIES */}
          {section === 'categories' && (
            <div className="space-y-5">
              <h1 className="text-2xl font-extrabold text-brand-navy">Category Management</h1>
              <form onSubmit={handleCreateCategory} className="card-surface grid gap-3 p-5 sm:grid-cols-3">
                <input required placeholder="Category Name (EN)" value={newCategory.name} onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })} className="input-field" />
                <input placeholder="Hindi Name (Optional)" value={newCategory.nameHi} onChange={(e) => setNewCategory({ ...newCategory, nameHi: e.target.value })} className="input-field" />
                <select value={newCategory.group} onChange={(e) => setNewCategory({ ...newCategory, group: e.target.value })} className="input-field">
                  <option value="home_services">Home Services</option>
                  <option value="construction">Construction</option>
                  <option value="repair_maintenance">Repair & Maintenance</option>
                  <option value="manufacturing_fabrication">Manufacturing & Fabrication</option>
                  <option value="commercial_industrial">Commercial & Industrial</option>
                  <option value="other">Other</option>
                </select>
                <select value={newCategory.workflowType} onChange={(e) => setNewCategory({ ...newCategory, workflowType: e.target.value })} className="input-field">
                  <option value="direct_contact">Direct Contact Workflow</option>
                  <option value="construction_quote">Construction Quote Workflow</option>
                  <option value="manufacturing_rfq">Manufacturing RFQ Workflow</option>
                </select>
                <input placeholder="Description" value={newCategory.description} onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })} className="input-field" />
                <button type="submit" className="btn-primary py-2 text-xs">Add Category</button>
              </form>

              <div className="grid gap-3 sm:grid-cols-2">
                {categories.map((cat) => (
                  <div key={cat._id} className="card-surface flex items-center justify-between p-4 text-xs">
                    <div>
                      <div className="font-bold text-brand-navy">{cat.name}</div>
                      <div className="text-slate-500">{cat.group} • {cat.workflowType}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.patch(`/admin/categories/${cat._id}`, { isActive: !cat.isActive });
                        loadSectionData();
                      }}
                      className={`rounded-lg px-2.5 py-1 font-semibold ${
                        cat.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {cat.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* LOCATIONS */}
          {section === 'locations' && (
            <div className="space-y-5">
              <h1 className="text-2xl font-extrabold text-brand-navy">Location Management</h1>
              <div className="grid gap-5 md:grid-cols-2">
                <form onSubmit={handleCreateCity} className="card-surface space-y-3 p-5">
                  <h2 className="text-sm font-bold text-brand-navy">Add City</h2>
                  <input required placeholder="City Name" value={newCity.name} onChange={(e) => setNewCity({ ...newCity, name: e.target.value })} className="input-field" />
                  <input required placeholder="State" value={newCity.state} onChange={(e) => setNewCity({ ...newCity, state: e.target.value })} className="input-field" />
                  <div className="grid grid-cols-2 gap-2">
                    <input required type="number" step="any" placeholder="Latitude" value={newCity.lat} onChange={(e) => setNewCity({ ...newCity, lat: e.target.value })} className="input-field" />
                    <input required type="number" step="any" placeholder="Longitude" value={newCity.lng} onChange={(e) => setNewCity({ ...newCity, lng: e.target.value })} className="input-field" />
                  </div>
                  <button type="submit" className="btn-primary py-2 text-xs">Add City</button>
                </form>

                <form onSubmit={handleCreateLocality} className="card-surface space-y-3 p-5">
                  <h2 className="text-sm font-bold text-brand-navy">Add Locality & PIN Code</h2>
                  <select required value={newLocality.cityId} onChange={(e) => setNewLocality({ ...newLocality, cityId: e.target.value })} className="input-field">
                    <option value="">Select City</option>
                    {cities.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select>
                  <input required placeholder="Locality Name" value={newLocality.name} onChange={(e) => setNewLocality({ ...newLocality, name: e.target.value })} className="input-field" />
                  <input required placeholder="6-digit PIN Code" value={newLocality.pincode} onChange={(e) => setNewLocality({ ...newLocality, pincode: e.target.value })} className="input-field" />
                  <button type="submit" className="btn-primary py-2 text-xs">Add Locality</button>
                </form>
              </div>

              <div className="card-surface p-5">
                <h2 className="text-sm font-bold text-brand-navy">Active Cities & Localities ({localities.length})</h2>
                <div className="mt-3 grid gap-2 sm:grid-cols-3 text-xs">
                  {localities.map((l) => (
                    <div key={l._id} className="rounded-xl bg-slate-50 p-3">
                      <div className="font-bold text-brand-navy">{l.name} ({l.pincode})</div>
                      <div className="text-slate-500">{l.city?.name}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* REVIEWS */}
          {section === 'reviews' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-extrabold text-brand-navy">Review Moderation</h1>
              {reviews.length === 0 ? (
                <div className="card-surface p-6 text-sm text-slate-500">No reviews awaiting moderation.</div>
              ) : (
                reviews.map((r) => (
                  <div key={r._id} className="card-surface flex flex-wrap items-center justify-between gap-4 p-4 text-xs">
                    <div>
                      <div className="font-bold text-brand-navy">
                        {r.reviewerName} → {r.worker?.name || r.worker?.phone} ({r.rating}/5)
                      </div>
                      <p className="mt-1 text-slate-700">{r.comment}</p>
                      <span className="mt-1 inline-block rounded bg-slate-100 px-2 py-0.5 uppercase">{r.moderationStatus}</span>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => handleModerateReview(r._id, 'approved')} className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white">Approve</button>
                      <button type="button" onClick={() => handleModerateReview(r._id, 'rejected')} className="rounded-lg bg-rose-50 px-3 py-1.5 font-semibold text-rose-700">Reject</button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* REPORTS */}
          {section === 'reports' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-extrabold text-brand-navy">Complaints & Reported Listings</h1>
              {reports.length === 0 ? (
                <div className="card-surface p-6 text-sm text-slate-500">No reports submitted.</div>
              ) : (
                reports.map((rep) => (
                  <div key={rep._id} className="card-surface flex flex-wrap items-center justify-between gap-4 p-4 text-xs">
                    <div>
                      <div className="font-bold text-rose-700 uppercase">{rep.reason.replace(/_/g, ' ')}</div>
                      <div className="font-semibold text-brand-navy">Worker: {rep.worker?.name || rep.worker?.phone} ({rep.worker?.city})</div>
                      <p className="mt-1 text-slate-700">{rep.details}</p>
                      <span className="mt-1 inline-block rounded bg-slate-100 px-2 py-0.5 uppercase">{rep.status}</span>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => handleResolveReport(rep._id, 'resolved')} className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white">
                        <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" /> Resolve
                      </button>
                      <button type="button" onClick={() => handleResolveReport(rep._id, 'dismissed')} className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700">
                        Dismiss
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ANALYTICS & AUDIT LOGS */}
          {section === 'analytics' && (
            <div className="space-y-6">
              <h1 className="text-2xl font-extrabold text-brand-navy">Analytics, Expansion & Audit Trail</h1>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="card-surface p-4 text-xs">
                  <div className="text-slate-500">Construction Projects</div>
                  <div className="mt-1 text-2xl font-extrabold text-brand-navy">{expansion.projects.length}</div>
                </div>
                <div className="card-surface p-4 text-xs">
                  <div className="text-slate-500">Manufacturing RFQs</div>
                  <div className="mt-1 text-2xl font-extrabold text-brand-navy">{expansion.rfqs.length}</div>
                </div>
                <div className="card-surface p-4 text-xs">
                  <div className="text-slate-500">Contact Messages</div>
                  <div className="mt-1 text-2xl font-extrabold text-brand-navy">{contactMsgs.length}</div>
                </div>
              </div>

              <div className="card-surface p-5">
                <h2 className="text-sm font-bold text-brand-navy">Recent Admin Audit Logs</h2>
                <div className="mt-3 space-y-2 text-xs">
                  {auditLogs.map((log) => (
                    <div key={log._id} className="flex flex-wrap justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
                      <div>
                        <span className="font-bold text-brand-navy">{log.action}</span> • {log.actorEmail || log.actorType} • {log.changesSummary}
                      </div>
                      <span className="text-slate-400">{new Date(log.createdAt).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* PLATFORM SETTINGS */}
          {section === 'settings' && settings && (
            <form onSubmit={handleSaveSettings} className="card-surface space-y-4 p-6">
              <h1 className="text-2xl font-extrabold text-brand-navy">Platform Settings</h1>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">Brand Name</label>
                  <input value={settings.brandName || ''} onChange={(e) => setSettings({ ...settings, brandName: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">Default City</label>
                  <input value={settings.defaultCity || ''} onChange={(e) => setSettings({ ...settings, defaultCity: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">Support Phone</label>
                  <input value={settings.supportPhone || ''} onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">Support Email</label>
                  <input value={settings.supportEmail || ''} onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })} className="input-field" />
                </div>
              </div>
              <div className="space-y-2 text-xs">
                <label className="flex items-center gap-2 font-semibold">
                  <input type="checkbox" checked={Boolean(settings.autoApproveSelfRegistrations)} onChange={(e) => setSettings({ ...settings, autoApproveSelfRegistrations: e.target.checked })} />
                  Auto-approve self-registered workers (Keep unchecked for manual review safety)
                </label>
                <label className="flex items-center gap-2 font-semibold">
                  <input type="checkbox" checked={Boolean(settings.showDemoBanner)} onChange={(e) => setSettings({ ...settings, showDemoBanner: e.target.checked })} />
                  Show Demo Listing transparency banner
                </label>
              </div>
              <button type="submit" className="btn-primary">Save Settings</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
