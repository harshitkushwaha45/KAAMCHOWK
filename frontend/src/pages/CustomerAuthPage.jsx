import { Info, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { api, getErrorMessage } from '../services/api';

export function CustomerAuthPage() {
  const { isHindi } = useLanguage();
  const { setCustomer } = useAuth();
  const navigate = useNavigate();

  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [otpInfo, setOtpInfo] = useState(null);
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      const res = await api.post('/customers/otp/request', { phone });
      setOtpInfo(res.data);
    } catch (error) {
      setErr(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      const res = await api.post('/customers/login', { phone, otpCode, name, city });
      setCustomer(res.data.customer);
      navigate('/customer/dashboard');
    } catch (error) {
      setErr(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="card-surface p-6 sm:p-8">
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-brand-saffron">
          <Smartphone className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-brand-navy">
          {isHindi ? 'ग्राहक लॉगिन / रजिस्ट्रेशन' : 'Customer Login & Registration'}
        </h1>
        <p className="mt-1 text-xs text-slate-600">
          Optional for discovery! Log in with mobile OTP to save favourites, track recent searches, and manage feedback.
        </p>

        <form onSubmit={otpInfo ? handleVerify : handleRequestOtp} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Mobile Number *</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit mobile number"
              className="input-field font-semibold"
            />
          </div>

          {!otpInfo ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your Name (Optional)"
                className="input-field"
              />
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City (Optional)"
                className="input-field"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
                <Info className="mr-1 inline h-4 w-4 text-sky-700" />
                {otpInfo.providerMode === 'dev_fallback'
                  ? `Development OTP Fallback: ${otpInfo.devOtp}`
                  : 'OTP sent to your mobile.'}
              </div>
              <input
                type="text"
                required
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="Enter 6-digit OTP"
                className="input-field font-bold tracking-widest"
              />
            </div>
          )}

          {err && <p className="text-xs font-semibold text-rose-600">{err}</p>}

          <button type="submit" disabled={loading} className="btn-primary w-full justify-center">
            {loading ? 'Please wait...' : otpInfo ? 'Verify OTP & Continue' : 'Send OTP'}
          </button>
        </form>
      </div>
    </div>
  );
}
