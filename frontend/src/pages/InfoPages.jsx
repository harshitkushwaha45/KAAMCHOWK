import { CheckCircle2, Mail, MapPin, Phone, Shield, Users, Wrench } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BRAND_CONFIG } from '../config/brand';
import { api, getErrorMessage } from '../services/api';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div>
        <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-brand-saffron">
          About {BRAND_CONFIG.name}
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-brand-navy sm:text-4xl">
          {BRAND_CONFIG.primaryTagline} — {BRAND_CONFIG.secondaryTagline}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600">
          KaamChowk is built to organize India’s fragmented local skilled-services ecosystem, starting with Tier-2 and Tier-3 cities. Whether you need a plumber for a leaking tap or a metal fabricator for custom gates, local discovery should take seconds — not hours of asking around.
        </p>
      </div>

      <div className="card-surface bg-brand-navy p-7 text-white">
        <h2 className="text-lg font-bold text-orange-300">Core Philosophy</h2>
        <p className="mt-2 text-xl font-extrabold">
          “Customers use technology to discover workers. Workers do not necessarily need technology to receive customers.”
        </p>
        <p className="mt-2 text-sm text-slate-300">
          We never force local plumbers, electricians, or masons to install complicated apps, pay heavy onboarding fees, or manage complex dashboards just to receive calls from nearby households.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        {[
          { icon: MapPin, title: 'Hyperlocal First', text: 'MongoDB 2dsphere search starting within 2 km and expanding thoughtfully.' },
          { icon: Shield, title: 'Earned Trust', text: 'Explicit phone consent & distinct Phone, ID, and Skill verification checks.' },
          { icon: Users, title: 'Built to Scale', text: 'Expanding from household repairs into contractors, fabricators & manufacturers.' },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.title} className="card-surface p-5">
              <Icon className="h-6 w-6 text-brand-saffron" />
              <h3 className="mt-3 font-bold text-brand-navy">{c.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{c.text}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold text-brand-navy">How KaamChowk Works</h1>
        <p className="mt-2 text-sm text-slate-600">
          Simple direct connections for home repairs, and structured quotations for large projects & manufacturing.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="card-surface p-6">
          <h2 className="text-lg font-bold text-brand-navy">For Customers</h2>
          <ol className="mt-4 space-y-3 text-sm text-slate-700">
            <li className="flex gap-2.5"><CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" /> Select a service (e.g. Plumber) without mandatory registration.</li>
            <li className="flex gap-2.5"><CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" /> Share GPS or enter city, locality, or 6-digit PIN code.</li>
            <li className="flex gap-2.5"><CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" /> Review nearby listings across 2km → 3km → 5km → 10km.</li>
            <li className="flex gap-2.5"><CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" /> Click Call Now or WhatsApp to connect directly.</li>
          </ol>
          <Link to="/search" className="btn-primary mt-6">Find Professionals Now</Link>
        </div>

        <div className="card-surface p-6">
          <h2 className="text-lg font-bold text-brand-navy">For Skilled Workers</h2>
          <ol className="mt-4 space-y-3 text-sm text-slate-700">
            <li className="flex gap-2.5"><Wrench className="h-5 w-5 shrink-0 text-brand-saffron" /> Method A: 1-minute basic registration with phone, skill & area.</li>
            <li className="flex gap-2.5"><Wrench className="h-5 w-5 shrink-0 text-brand-saffron" /> Method B: Assisted onboarding via KaamChowk field representatives.</li>
            <li className="flex gap-2.5"><Wrench className="h-5 w-5 shrink-0 text-brand-saffron" /> Method C: Optional advanced profile with rates, timings & multiple skills.</li>
            <li className="flex gap-2.5"><Wrench className="h-5 w-5 shrink-0 text-brand-saffron" /> Receive customer calls directly on your phone after admin approval.</li>
          </ol>
          <Link to="/worker/register" className="btn-secondary mt-6">Register as a Worker</Link>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const [form, setForm] = useState({ name: '', phone: '', email: '', city: '', topic: 'general', message: '' });
  const [status, setStatus] = useState('');
  const [err, setErr] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('');
    setErr('');
    try {
      const res = await api.post('/contact', form);
      setStatus(res.data.message);
      setForm({ name: '', phone: '', email: '', city: '', topic: 'general', message: '' });
    } catch (error) {
      setErr(getErrorMessage(error));
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-8 md:grid-cols-12">
        <div className="space-y-4 md:col-span-5">
          <h1 className="text-3xl font-extrabold text-brand-navy">Contact KaamChowk</h1>
          <p className="text-sm text-slate-600">
            Reach out for customer support, worker onboarding help, or field representative partnerships across Tier-2 & Tier-3 cities.
          </p>
          <div className="card-surface space-y-3 p-5 text-sm">
            <div className="flex items-center gap-2.5 text-slate-700">
              <Phone className="h-4 w-4 text-brand-saffron" /> {BRAND_CONFIG.supportPhone}
            </div>
            <div className="flex items-center gap-2.5 text-slate-700">
              <Mail className="h-4 w-4 text-brand-saffron" /> {BRAND_CONFIG.supportEmail}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="card-surface space-y-4 p-6 md:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <input required placeholder="Your Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
            <input required placeholder="Mobile Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <input type="email" placeholder="Email (Optional)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
            <input placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-field" />
          </div>
          <select value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} className="input-field">
            <option value="general">General Enquiry</option>
            <option value="worker_onboarding">Help Registering a Worker</option>
            <option value="field_partnership">Field Representative / City Partner</option>
            <option value="business_listing">Contractor / Manufacturer Partnership</option>
            <option value="support">Customer Support</option>
          </select>
          <textarea required rows={4} placeholder="How can we help?" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="input-field" />
          <button type="submit" className="btn-primary">Send Message</button>
          {status && <p className="text-sm font-semibold text-emerald-700">{status}</p>}
          {err && <p className="text-sm font-semibold text-rose-600">{err}</p>}
        </form>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-5 text-sm leading-relaxed text-slate-700">
      <h1 className="text-3xl font-extrabold text-brand-navy">Privacy & Consent Policy</h1>
      <p>
        <strong>Explicit Contact Consent:</strong> KaamChowk never publishes a worker’s phone or WhatsApp number without explicit recorded consent. Workers can revoke public phone display at any time.
      </p>
      <p>
        <strong>Approximate Location Privacy:</strong> We never expose a worker’s exact home address. Public maps display approximate locality/area coordinates (~150m grid snapped) and radial distances only. We do not perform continuous background GPS tracking of workers.
      </p>
      <p>
        <strong>Customer Location Permission:</strong> Browser GPS access is requested strictly when you click “Detect My Location”. Manual city, locality, and PIN code selection always remain available.
      </p>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-5 text-sm leading-relaxed text-slate-700">
      <h1 className="text-3xl font-extrabold text-brand-navy">Terms and Conditions</h1>
      <p>
        KaamChowk acts as a local discovery and connection marketplace connecting customers with independent service providers, contractors, and manufacturers.
      </p>
      <p>
        <strong>Verification Meaning:</strong> Badges reflect specific checks actually completed (Phone Verified, Identity Checked, Skill Doc Checked, Admin Approved). A listing or sponsored placement never implies government licensing or guaranteed outcome.
      </p>
      <p>
        <strong>Direct Engagement:</strong> Service terms, labour charges, separate material costs, and final quotations are agreed directly between customer and professional prior to starting work.
      </p>
    </div>
  );
}
