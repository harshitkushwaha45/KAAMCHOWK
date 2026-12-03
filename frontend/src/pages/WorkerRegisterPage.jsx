import {
  CheckCircle2,
  ChevronDown,
  Crosshair,
  Info,
  Loader2,
  MapPin,
  Phone,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LocationMap } from '../components/LocationMap';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useCatalogData } from '../hooks/useCatalogData';
import { api, getErrorMessage } from '../services/api';
import { getBrowserGeolocation } from '../services/mapService';

export function WorkerRegisterPage() {
  const { isHindi, t } = useLanguage();
  const { categories, cities } = useCatalogData();
  const { setWorker } = useAuth();

  // Method A Basic fields
  const [phone, setPhone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [name, setName] = useState('');
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [city, setCity] = useState('');
  const [locality, setLocality] = useState('');
  const [pincode, setPincode] = useState('');
  const [pinLocalities, setPinLocalities] = useState([]);
  const [pinStatus, setPinStatus] = useState('');
  const [serviceRadiusKm, setServiceRadiusKm] = useState(5);
  const [coordinates, setCoordinates] = useState(null);
  const [consent, setConsent] = useState(false);

  // Auto-resolve city & locality suggestions when 6-digit Indian PIN code is typed
  useEffect(() => {
    const clean = pincode.trim();
    if (!/^[1-9][0-9]{5}$/.test(clean)) {
      setPinLocalities([]);
      setPinStatus('');
      return;
    }
    let active = true;
    setPinStatus('Looking up PIN...');
    api
      .get(`/locations/pincode/${clean}`)
      .then((res) => {
        if (!active) return;
        const loc = res.data.location;
        if (loc) {
          if (loc.city || loc.district) setCity(loc.city || loc.district);
          if (loc.localities?.length > 0) {
            setPinLocalities(loc.localities);
            setLocality((prev) => prev || loc.primaryLocality || loc.localities[0]);
          }
          if (loc.coordinates?.length === 2) {
            setCoordinates(loc.coordinates);
          }
          setPinStatus(
            `${loc.city || loc.district}${loc.state ? `, ${loc.state}` : ''}`
          );
        }
      })
      .catch(() => {
        if (active) setPinStatus('');
      });
    return () => {
      active = false;
    };
  }, [pincode]);

  // Optional OTP verification
  const [otpSentInfo, setOtpSentInfo] = useState(null);
  const [otpCode, setOtpCode] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);

  // Method C Optional Advanced fields
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [experienceYears, setExperienceYears] = useState('');
  const [workingHours, setWorkingHours] = useState('');
  const [bio, setBio] = useState('');
  const [pricingType, setPricingType] = useState('not_provided');
  const [pricingAmount, setPricingAmount] = useState('');
  const [labourNote, setLabourNote] = useState('');

  // UI state
  const [detecting, setDetecting] = useState(false);
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdResult, setCreatedResult] = useState(null);

  const selectedCityObj = cities.find((c) => c.name.toLowerCase() === city.toLowerCase());
  const localities = selectedCityObj?.localities || [];
  const defaultMapCenter = selectedCityObj?.center?.coordinates
    ? [selectedCityObj.center.coordinates[1], selectedCityObj.center.coordinates[0]]
    : [22.7196, 75.8577];

  const toggleSkill = (slug) => {
    setSelectedSkills((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const handleDetectGPS = async () => {
    setError('');
    setDetecting(true);
    try {
      const pos = await getBrowserGeolocation();
      setCoordinates([pos.lng, pos.lat]);
    } catch (err) {
      setError(err.message);
    } finally {
      setDetecting(false);
    }
  };

  const handleRequestOtp = async () => {
    setError('');
    setSendingOtp(true);
    try {
      const res = await api.post('/workers/otp/request', {
        phone,
        purpose: 'worker_register',
      });
      setOtpSentInfo(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (selectedSkills.length === 0) {
      setError(isHindi ? 'कृपया कम से कम एक काम (कौशल) चुनें।' : 'Please select at least one skill.');
      return;
    }
    if (!consent) {
      setError(
        isHindi
          ? 'मोबाइल नंबर सार्वजनिक करने की सहमति आवश्यक है।'
          : 'Explicit phone display consent is required.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        phone,
        whatsappNumber: whatsappNumber || phone,
        name,
        skillSlugs: selectedSkills,
        city,
        locality,
        pincode,
        serviceRadiusKm: Number(serviceRadiusKm),
        phoneDisplayConsent: true,
        otpCode: otpCode.trim(),
        registrationTier: showAdvanced ? 'advanced' : 'basic',
        ...(coordinates ? { coordinates } : {}),
        ...(showAdvanced
          ? {
              experienceYears: experienceYears !== '' ? Number(experienceYears) : null,
              workingHours,
              bio,
              pricing: {
                pricingType,
                amount: pricingAmount !== '' ? Number(pricingAmount) : null,
                labourNote,
              },
            }
          : {}),
      };

      const res = await api.post('/workers/register', payload);
      setWorker(res.data.worker);
      setCreatedResult(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (createdResult) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14">
        <div className="card-surface p-8 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
          <h1 className="mt-4 text-2xl font-extrabold text-brand-navy">
            {isHindi ? 'आपकी लिस्टिंग सफलतापूर्वक जमा हो गई!' : 'Worker Listing Submitted!'}
          </h1>
          <p className="mt-2 text-sm text-slate-600">{createdResult.message}</p>
          <div className="mt-4 inline-block rounded-full bg-amber-50 px-4 py-1.5 text-xs font-bold text-amber-800">
            Status: {createdResult.approvalStatus?.toUpperCase()}
          </div>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/worker/manage" className="btn-primary">
              Manage Skills & Availability
            </Link>
            <Link to="/" className="btn-secondary">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-brand-saffron">
          <Wrench className="h-3.5 w-3.5" />
          {isHindi ? 'निःशुल्क कारीगर पंजीकरण' : 'Free Basic Onboarding'}
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-brand-navy sm:text-3xl">
          {t('workerReg.title')}
        </h1>
        <p className="mt-2 text-sm text-slate-600">{t('workerReg.subtitle')}</p>
      </div>

      <form onSubmit={handleSubmit} className="card-surface space-y-6 p-6 sm:p-8">
        {/* Step 1: Mobile & Optional OTP */}
        <div className="space-y-3">
          <label className="block text-sm font-bold text-brand-navy">
            1. {t('workerReg.mobileLabel')} *
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9826012345"
                className="input-field pl-9 text-base font-semibold"
              />
            </div>
            <button
              type="button"
              onClick={handleRequestOtp}
              disabled={sendingOtp || phone.trim().length < 10}
              className="btn-secondary shrink-0 py-2.5 text-xs"
            >
              {sendingOtp ? 'Sending...' : t('workerReg.otpVerifyBtn')}
            </button>
          </div>

          {otpSentInfo && (
            <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
              <div className="flex items-start gap-2">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
                <div className="flex-1 space-y-2">
                  <p>
                    {otpSentInfo.providerMode === 'dev_fallback'
                      ? `Development OTP Fallback Active — Use OTP: ${otpSentInfo.devOtp}`
                      : 'OTP sent to your mobile number.'}
                  </p>
                  <input
                    type="text"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    className="input-field max-w-[180px] bg-white py-1.5 text-sm font-bold tracking-widest"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="grid gap-3 pt-1 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                {t('workerReg.nameLabel')}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isHindi ? 'जैसे: रमेश वर्मा (वैकल्पिक)' : 'e.g. Ramesh Verma (Optional)'}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                {t('workerReg.whatsappLabel')}
              </label>
              <input
                type="tel"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="Same as mobile if left blank"
                className="input-field"
              />
            </div>
          </div>
        </div>

        {/* Step 2: Skills (Multi-skill on one mobile) */}
        <div className="space-y-2.5 border-t border-slate-100 pt-5">
          <label className="block text-sm font-bold text-brand-navy">
            2. {t('workerReg.skillsLabel')} *
          </label>
          <p className="text-xs text-slate-500">
            {isHindi
              ? 'एक ही नंबर पर कई काम चुन सकते हैं (जैसे प्लंबर + मोटर रिपेयर)।'
              : 'Tap all services you offer — one mobile number supports multiple skills.'}
          </p>
          <div className="grid max-h-60 grid-cols-2 gap-2 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-3">
            {categories.map((cat) => {
              const selected = selectedSkills.includes(cat.slug);
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => toggleSkill(cat.slug)}
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                    selected
                      ? 'border-brand-saffron bg-brand-saffron text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-brand-saffron'
                  }`}
                >
                  {isHindi && cat.nameHi ? cat.nameHi.split('(')[0].trim() : cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 3: Approximate Working Location */}
        <div className="space-y-3 border-t border-slate-100 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-sm font-bold text-brand-navy">
              3. {isHindi ? 'आप किस इलाके में काम करते हैं?' : 'Working City & Area'} *
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleDetectGPS}
                disabled={detecting}
                className="inline-flex items-center gap-1 rounded-lg bg-orange-50 px-2.5 py-1 text-xs font-semibold text-brand-saffron hover:bg-orange-100"
              >
                {detecting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Crosshair className="h-3.5 w-3.5" />}
                {t('workerReg.detectArea')}
              </button>
              <button
                type="button"
                onClick={() => setShowMapPicker((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <MapPin className="h-3.5 w-3.5" /> Pin on Map
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                {t('workerReg.pincodeLabel')}
              </label>
              <input
                type="text"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="e.g. 274502 or 452010"
                className="input-field"
              />
              {pinStatus && <span className="mt-1 block text-[11px] font-semibold text-emerald-700">{pinStatus}</span>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                {t('workerReg.cityLabel')} *
              </label>
              <input
                type="text"
                required
                list="kc-reg-cities"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Type any Indian city / district"
                className="input-field"
              />
              <datalist id="kc-reg-cities">
                {cities.map((c) => (
                  <option key={c.slug} value={c.name} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                {t('workerReg.localityLabel')} *
              </label>
              <input
                type="text"
                required
                list="kc-reg-localities"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                placeholder="Area / Town / Village"
                className="input-field"
              />
              <datalist id="kc-reg-localities">
                {pinLocalities.map((name) => (
                  <option key={name} value={name} />
                ))}
                {localities.map((l) => (
                  <option key={l.slug} value={l.name} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              {t('workerReg.radiusLabel')}: <span className="text-brand-saffron">{serviceRadiusKm} km</span>
            </label>
            <input
              type="range"
              min={2}
              max={25}
              value={serviceRadiusKm}
              onChange={(e) => setServiceRadiusKm(Number(e.target.value))}
              className="w-full accent-brand-saffron"
            />
          </div>

          {coordinates && (
            <p className="text-xs font-medium text-emerald-700">
              Approximate working pin set ({coordinates[1].toFixed(4)}, {coordinates[0].toFixed(4)}) — exact home address is never shown.
            </p>
          )}

          {showMapPicker && (
            <LocationMap
              center={coordinates ? [coordinates[1], coordinates[0]] : defaultMapCenter}
              radiusKm={serviceRadiusKm}
              heightClass="h-56"
              onSelectLocation={({ lat, lng }) => setCoordinates([lng, lat])}
            />
          )}
        </div>

        {/* Method C Optional Advanced Toggle */}
        <div className="border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-xs font-bold text-brand-navy"
          >
            <span>{t('workerReg.optionalToggle')}</span>
            <ChevronDown className={`h-4 w-4 transition ${showAdvanced ? 'rotate-180' : ''}`} />
          </button>

          {showAdvanced && (
            <div className="mt-4 space-y-3 rounded-xl border border-slate-200 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Experience (Years)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    placeholder="e.g. 5"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Working Hours
                  </label>
                  <input
                    type="text"
                    value={workingHours}
                    onChange={(e) => setWorkingHours(e.target.value)}
                    placeholder="e.g. 9:00 AM - 8:00 PM"
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Pricing Type (Optional)
                  </label>
                  <select
                    value={pricingType}
                    onChange={(e) => setPricingType(e.target.value)}
                    className="input-field"
                  >
                    <option value="not_provided">Prefer not to list / Discuss on call</option>
                    <option value="visit_charge">Visit / Inspection Charge</option>
                    <option value="starting_price">Starting Labour Charge</option>
                    <option value="hourly">Hourly Rate</option>
                    <option value="fixed">Fixed Service Rate</option>
                    <option value="quotation">Quotation-Based</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Amount in ₹ (Optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={pricingAmount}
                    onChange={(e) => setPricingAmount(e.target.value)}
                    placeholder="e.g. 150"
                    className="input-field"
                  />
                </div>
              </div>

              <input
                type="text"
                value={labourNote}
                onChange={(e) => setLabourNote(e.target.value)}
                placeholder="Pricing note (e.g. Material / spare parts billed separately)"
                className="input-field"
              />
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Short description of your work experience (optional)"
                className="input-field"
              />
            </div>
          )}
        </div>

        {/* Explicit Contact Display Consent */}
        <label className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs leading-relaxed text-emerald-950">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded accent-emerald-600"
          />
          <span>
            <strong className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
              Explicit Phone Consent:
            </strong>{' '}
            {t('workerReg.consentText')}
          </span>
        </label>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary w-full justify-center py-3.5 text-base"
        >
          {submitting ? 'Submitting...' : t('workerReg.submitBasic')}
        </button>
      </form>
    </div>
  );
}
