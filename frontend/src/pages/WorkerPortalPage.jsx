import { CheckCircle2, Info, LogOut, MapPin, Phone, Sliders, Wrench } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useCatalogData } from '../hooks/useCatalogData';
import { api, getErrorMessage } from '../services/api';

export function WorkerPortalPage() {
  const { isHindi } = useLanguage();
  const { worker, setWorker, logoutWorker } = useAuth();
  const { categories } = useCatalogData();

  // OTP Login state
  const [phone, setPhone] = useState('');
  const [otpInfo, setOtpInfo] = useState(null);
  const [otpCode, setOtpCode] = useState('');
  const [authErr, setAuthErr] = useState('');

  // Profile Edit state
  const [tab, setTab] = useState('availability');
  const [form, setForm] = useState(null);
  const [saveMsg, setSaveMsg] = useState('');
  const [saveErr, setSaveErr] = useState('');

  useEffect(() => {
    if (worker) {
      setForm({
        name: worker.name || '',
        whatsappNumber: worker.whatsappNumber || '',
        phoneDisplayConsent: Boolean(worker.phoneDisplayConsent),
        skillSlugs: (worker.skills || []).map((s) => s.categorySlug),
        city: worker.city || '',
        locality: worker.locality || '',
        pincode: worker.pincode || '',
        serviceRadiusKm: worker.serviceRadiusKm || 5,
        availabilityStatus: worker.availabilityStatus || 'unknown',
        experienceYears: worker.experienceYears ?? '',
        workingHours: worker.workingHours || '',
        bio: worker.bio || '',
        pricingType: worker.pricing?.pricingType || 'not_provided',
        pricingAmount: worker.pricing?.amount ?? '',
        labourNote: worker.pricing?.labourNote || '',
      });
    }
  }, [worker]);

  const requestLoginOtp = async (e) => {
    e.preventDefault();
    setAuthErr('');
    try {
      const res = await api.post('/workers/otp/request', { phone, purpose: 'worker_auth' });
      setOtpInfo(res.data);
    } catch (err) {
      setAuthErr(getErrorMessage(err));
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthErr('');
    try {
      const res = await api.post('/workers/login', { phone, otpCode });
      setWorker(res.data.worker);
    } catch (err) {
      setAuthErr(getErrorMessage(err));
    }
  };

  const handleSave = async (overrides = {}) => {
    setSaveMsg('');
    setSaveErr('');
    const merged = { ...form, ...overrides };
    try {
      const payload = {
        name: merged.name,
        whatsappNumber: merged.whatsappNumber,
        phoneDisplayConsent: merged.phoneDisplayConsent,
        skillSlugs: merged.skillSlugs,
        city: merged.city,
        locality: merged.locality,
        pincode: merged.pincode,
        serviceRadiusKm: Number(merged.serviceRadiusKm),
        availabilityStatus: merged.availabilityStatus,
        experienceYears: merged.experienceYears !== '' ? Number(merged.experienceYears) : null,
        workingHours: merged.workingHours,
        bio: merged.bio,
        pricing: {
          pricingType: merged.pricingType,
          amount: merged.pricingAmount !== '' ? Number(merged.pricingAmount) : null,
          labourNote: merged.labourNote,
        },
      };
      const res = await api.patch('/workers/me/profile', payload);
      setWorker(res.data.worker);
      setSaveMsg(isHindi ? 'जानकारी सुरक्षित रूप से अपडेट हो गई।' : 'Profile updated successfully.');
    } catch (err) {
      setSaveErr(getErrorMessage(err));
    }
  };

  if (!worker || !form) {
    return (
      <div className="mx-auto max-w-md px-4 py-14">
        <div className="card-surface p-6 sm:p-8">
          <h1 className="text-2xl font-extrabold text-brand-navy">
            {isHindi ? 'कारीगर प्रोफाइल अपडेट लॉगिन' : 'Worker Self-Update Login'}
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            {isHindi
              ? 'अपनी उपलब्धता, मोबाइल नंबर, इलाका या काम बदलने के लिए लॉगिन करें।'
              : 'Log in with your registered mobile number to update availability, skills, location, or consent.'}
          </p>

          <form onSubmit={otpInfo ? handleLogin : requestLoginOtp} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Registered Mobile</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9826011001"
                className="input-field font-semibold"
              />
            </div>

            {otpInfo && (
              <>
                <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
                  <Info className="mr-1 inline h-4 w-4 text-sky-700" />
                  {otpInfo.providerMode === 'dev_fallback'
                    ? `Dev OTP Fallback: ${otpInfo.devOtp}`
                    : 'OTP sent via SMS.'}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">6-Digit OTP</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="Enter OTP"
                    className="input-field font-bold tracking-widest"
                  />
                </div>
              </>
            )}

            {authErr && <p className="text-xs font-semibold text-rose-600">{authErr}</p>}

            <button type="submit" className="btn-primary w-full justify-center">
              {otpInfo ? 'Verify OTP & Open Portal' : 'Get Login OTP'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500">
            Not listed yet?{' '}
            <Link to="/worker/register" className="font-bold text-brand-saffron hover:underline">
              Register as a Worker
            </Link>
          </p>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'availability', label: isHindi ? 'उपलब्धता' : 'Availability', icon: CheckCircle2 },
    { id: 'skills', label: isHindi ? 'कौशल / काम' : 'Skills', icon: Wrench },
    { id: 'location', label: isHindi ? 'इलाका व दूरी' : 'Location', icon: MapPin },
    { id: 'contact', label: isHindi ? 'संपर्क व सहमति' : 'Contact & Consent', icon: Phone },
    { id: 'profile', label: isHindi ? 'वैकल्पिक प्रोफाइल' : 'Optional Profile', icon: Sliders },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-navy">
            {worker.name || worker.phone} — Worker Self-Service
          </h1>
          <p className="text-xs text-slate-600">
            Approval Status: <strong className="uppercase">{worker.approvalStatus}</strong> • Phone:{' '}
            {worker.phone}
          </p>
        </div>
        <button type="button" onClick={logoutWorker} className="btn-secondary py-2 text-xs">
          <LogOut className="h-3.5 w-3.5" /> Logout
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {tabs.map((tb) => {
          const Icon = tb.icon;
          return (
            <button
              key={tb.id}
              type="button"
              onClick={() => {
                setTab(tb.id);
                setSaveMsg('');
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                tab === tb.id
                  ? 'bg-brand-navy text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tb.label}
            </button>
          );
        })}
      </div>

      <div className="card-surface mt-5 space-y-5 p-6">
        {tab === 'availability' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-brand-navy">
              {isHindi ? 'आज काम के लिए उपलब्ध हैं?' : 'Quick Availability Status'}
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { val: 'available', title: isHindi ? 'उपलब्ध (Available)' : 'Available Now', cls: 'border-emerald-500 bg-emerald-50 text-emerald-900' },
                { val: 'busy', title: isHindi ? 'अभी व्यस्त (Busy)' : 'Currently Busy', cls: 'border-amber-500 bg-amber-50 text-amber-900' },
                { val: 'unavailable', title: isHindi ? 'छुट्टी / अनुपलब्ध' : 'Unavailable', cls: 'border-slate-500 bg-slate-100 text-slate-900' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => {
                    setForm({ ...form, availabilityStatus: opt.val });
                    handleSave({ availabilityStatus: opt.val });
                  }}
                  className={`rounded-2xl border-2 p-4 text-left text-sm font-bold transition ${
                    form.availabilityStatus === opt.val ? opt.cls : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {opt.title}
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === 'skills' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-brand-navy">Update Multiple Skills</h2>
            <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
              {categories.map((cat) => {
                const active = form.skillSlugs.includes(cat.slug);
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => {
                      const next = active
                        ? form.skillSlugs.filter((s) => s !== cat.slug)
                        : [...form.skillSlugs, cat.slug];
                      if (next.length > 0) setForm({ ...form, skillSlugs: next });
                    }}
                    className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
                      active
                        ? 'border-brand-saffron bg-brand-saffron text-white'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
            <button type="button" onClick={() => handleSave()} className="btn-primary">
              Save Skills
            </button>
          </div>
        )}

        {tab === 'location' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-brand-navy">Update Service Area & Radius</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City" className="input-field" />
              <input value={form.locality} onChange={(e) => setForm({ ...form, locality: e.target.value })} placeholder="Locality" className="input-field" />
              <input value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} placeholder="PIN Code" className="input-field" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Service Radius: {form.serviceRadiusKm} km</label>
              <input type="range" min={2} max={30} value={form.serviceRadiusKm} onChange={(e) => setForm({ ...form, serviceRadiusKm: Number(e.target.value) })} className="w-full accent-brand-saffron" />
            </div>
            <button type="button" onClick={() => handleSave()} className="btn-primary">
              Save Location
            </button>
          </div>
        )}

        {tab === 'contact' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-brand-navy">Contact & Public Display Consent</h2>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">WhatsApp Number</label>
              <input value={form.whatsappNumber} onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })} className="input-field max-w-sm" />
            </div>
            <label className="flex items-start gap-2.5 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={form.phoneDisplayConsent}
                onChange={(e) => setForm({ ...form, phoneDisplayConsent: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-emerald-600"
              />
              Allow KaamChowk to show my contact number publicly to customers. (Uncheck to hide phone immediately.)
            </label>
            <button type="button" onClick={() => handleSave()} className="btn-primary">
              Save Contact Preferences
            </button>
          </div>
        )}

        {tab === 'profile' && (
          <div className="space-y-3">
            <h2 className="text-base font-bold text-brand-navy">Optional Advanced Profile</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full Name" className="input-field" />
              <input type="number" value={form.experienceYears} onChange={(e) => setForm({ ...form, experienceYears: e.target.value })} placeholder="Experience (Years)" className="input-field" />
              <input value={form.workingHours} onChange={(e) => setForm({ ...form, workingHours: e.target.value })} placeholder="Working Hours" className="input-field" />
              <select value={form.pricingType} onChange={(e) => setForm({ ...form, pricingType: e.target.value })} className="input-field">
                <option value="not_provided">No Rate Listed</option>
                <option value="visit_charge">Visit Charge</option>
                <option value="starting_price">Starting Price</option>
                <option value="hourly">Hourly</option>
                <option value="fixed">Fixed</option>
                <option value="quotation">Quotation Based</option>
              </select>
              <input type="number" value={form.pricingAmount} onChange={(e) => setForm({ ...form, pricingAmount: e.target.value })} placeholder="Amount (₹)" className="input-field" />
              <input value={form.labourNote} onChange={(e) => setForm({ ...form, labourNote: e.target.value })} placeholder="Pricing / Material note" className="input-field" />
            </div>
            <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Short description of your skills" className="input-field" />
            <button type="button" onClick={() => handleSave()} className="btn-primary">
              Save Optional Profile
            </button>
          </div>
        )}

        {saveMsg && <p className="text-xs font-bold text-emerald-700">{saveMsg}</p>}
        {saveErr && <p className="text-xs font-bold text-rose-600">{saveErr}</p>}
      </div>
    </div>
  );
}
