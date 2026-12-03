import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  MapPin,
  PhoneCall,
  Search,
  ShieldCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { useEffect } from 'react';
import { SearchWidget } from '../components/SearchWidget';
import { WorkerCard } from '../components/WorkerCard';
import { BRAND_CONFIG } from '../config/brand';
import { useLanguage } from '../context/LanguageContext';
import { useCatalogData } from '../hooks/useCatalogData';
import { api } from '../services/api';
import { CATEGORY_GROUP_META, getCategoryIcon } from '../utils/iconMap';

const FAQS = [
  {
    q: 'Do I need to create an account or pay online to contact a plumber or electrician?',
    qHi: 'क्या मिस्त्री या प्लंबर का नंबर देखने के लिए अकाउंट बनाना या ऑनलाइन भुगतान करना जरूरी है?',
    a: 'No. Customers can search nearby workers and click Call Now or WhatsApp directly without logging in or paying any commission.',
    aHi: 'नहीं। ग्राहक बिना लॉगिन किए और बिना किसी ऑनलाइन भुगतान के सीधे कॉल या व्हाट्सएप कर सकते हैं।',
  },
  {
    q: 'How does worker registration work if a worker is not comfortable with smartphones?',
    qHi: 'अगर किसी कारीगर को मोबाइल चलाना कम आता है तो वह कैसे जुड़ सकता है?',
    a: 'Workers can submit a 1-minute basic form with just their mobile number, skill, and area, OR our admin/field representatives can onboard them with their explicit phone consent.',
    aHi: 'सिर्फ मोबाइल नंबर, काम और इलाके की जानकारी देकर 1 मिनट में जुड़ सकते हैं, या हमारे प्रतिनिधि फोन पर सहमति लेकर उनकी लिस्टिंग बना देते हैं।',
  },
  {
    q: 'How does nearby search radius expansion work?',
    qHi: 'आसपास खोज (Radius Expansion) कैसे काम करता है?',
    a: 'We start within 2 km of your selected location. If fewer than 3 matching professionals are available nearby, we automatically expand to 3 km, 5 km, and 10 km.',
    aHi: 'हम पहले 2 किमी में खोजते हैं। पर्याप्त कारीगर न मिलने पर दायरा अपने आप 3 किमी, 5 किमी और 10 किमी तक बढ़ जाता है।',
  },
  {
    q: 'Does every listing mean KaamChowk has certified the worker’s background?',
    qHi: 'क्या हर लिस्टिंग का मतलब बैकग्राउंड सर्टिफिकेशन है?',
    a: 'No. We strictly distinguish earned checks: Phone Verified, ID Checked, Skill Doc Checked, and Admin Approved. We never show fake ratings or unverified badges.',
    aHi: 'नहीं। हम केवल उन्हीं जांचों को दिखाते हैं जो वास्तव में हुई हैं — जैसे फोन सत्यापित, पहचान जांच और कौशल प्रमाण।',
  },
];

export function HomePage() {
  const { isHindi, t } = useLanguage();
  const { categories, cities, loading } = useCatalogData();
  const [nearbyWorkers, setNearbyWorkers] = useState([]);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    api
      .get('/workers/search', { params: { city: BRAND_CONFIG.defaultCity, radiusKm: 10 } })
      .then((res) => setNearbyWorkers((res.data.workers || []).slice(0, 6)))
      .catch(() => {});
  }, []);

  const popularCats = categories.filter((c) => c.isPopular).slice(0, 8);
  const groupKeys = Object.keys(CATEGORY_GROUP_META);

  return (
    <div>
      {/* 1. HERO + LOCATION SEARCH */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-navy via-slate-900 to-slate-800 pb-16 pt-12 text-white sm:pb-20 sm:pt-16">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-saffron/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-orange-400/30 bg-orange-500/10 px-3.5 py-1 text-xs font-semibold text-orange-200">
              <MapPin className="h-3.5 w-3.5 text-brand-saffron" />
              {t('hero.badge')}
            </span>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              {t('hero.headline')}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
              {t('hero.subtitle')}
            </p>

            {/* Primary Dual Actions */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link to="/search" className="btn-primary px-6 py-3 text-base">
                <Search className="h-4 w-4" />
                {t('hero.ctaFind')}
              </Link>
              <Link
                to="/worker/register"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800/80 px-6 py-3 text-base font-semibold text-white transition hover:border-brand-saffron hover:bg-slate-800"
              >
                <Wrench className="h-4 w-4 text-brand-saffron" />
                {t('hero.ctaRegister')}
              </Link>
            </div>
          </div>

          <div className="mx-auto mt-9 max-w-5xl text-slate-900">
            <SearchWidget categories={categories} cities={cities} initialCity={BRAND_CONFIG.defaultCity} />
          </div>

          {/* Honest Platform Pillars */}
          <div className="mx-auto mt-8 grid max-w-4xl grid-cols-2 gap-3 text-center text-xs text-slate-300 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-700/70 bg-slate-800/40 px-3 py-2.5">
              <div className="font-bold text-white">Direct Call & WhatsApp</div>
              <div className="mt-0.5 text-slate-400">Zero middleman commission</div>
            </div>
            <div className="rounded-xl border border-slate-700/70 bg-slate-800/40 px-3 py-2.5">
              <div className="font-bold text-white">2km → 10km Auto Search</div>
              <div className="mt-0.5 text-slate-400">Smart hyperlocal matching</div>
            </div>
            <div className="rounded-xl border border-slate-700/70 bg-slate-800/40 px-3 py-2.5">
              <div className="font-bold text-white">1-Min Worker Onboarding</div>
              <div className="mt-0.5 text-slate-400">No app download forced</div>
            </div>
            <div className="rounded-xl border border-slate-700/70 bg-slate-800/40 px-3 py-2.5">
              <div className="font-bold text-white">Consent-First Privacy</div>
              <div className="mt-0.5 text-slate-400">Earned verification labels</div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. POPULAR SERVICES */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-brand-navy sm:text-3xl">
              {t('home.popularTitle')}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{t('home.popularSub')}</p>
          </div>
          <Link
            to="/categories"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-saffron hover:underline"
          >
            {t('common.viewAll')} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-200" />
              ))
            : popularCats.map((cat) => {
                const Icon = getCategoryIcon(cat.iconName);
                return (
                  <Link
                    key={cat.slug}
                    to={`/search?category=${cat.slug}&city=${BRAND_CONFIG.defaultCity}`}
                    className="card-surface group flex flex-col justify-between p-5 transition hover:-translate-y-0.5 hover:border-brand-saffron/60 hover:shadow-elevated"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-brand-saffron transition group-hover:bg-brand-saffron group-hover:text-white">
                        <Icon className="h-5 w-5" />
                      </div>
                      {cat.workerCount > 0 && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                          {cat.workerCount} listed
                        </span>
                      )}
                    </div>
                    <div className="mt-4">
                      <div className="font-bold text-brand-navy group-hover:text-brand-saffron">
                        {isHindi && cat.nameHi ? cat.nameHi : cat.name}
                      </div>
                      <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                        {isHindi && cat.descriptionHi ? cat.descriptionHi : cat.description}
                      </p>
                    </div>
                  </Link>
                );
              })}
        </div>
      </section>

      {/* 3. BROWSE BY CATEGORY GROUP (A - F) */}
      <section className="border-y border-slate-200/80 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-extrabold text-brand-navy sm:text-3xl">
              {t('home.browseTitle')}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{t('home.browseSub')}</p>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {groupKeys.map((gk) => {
              const meta = CATEGORY_GROUP_META[gk];
              const groupCats = categories.filter((c) => c.group === gk);
              return (
                <div key={gk} className="card-surface flex flex-col justify-between p-5">
                  <div>
                    <span
                      className={`inline-block rounded-full border px-3 py-1 text-xs font-bold ${meta.badge}`}
                    >
                      {isHindi ? meta.labelHi : meta.label}
                    </span>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {groupCats.slice(0, 6).map((c) => (
                        <Link
                          key={c.slug}
                          to={`/categories/${c.slug}`}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-brand-saffron hover:text-brand-saffron"
                        >
                          {isHindi && c.nameHi ? c.nameHi.split('(')[0].trim() : c.name}
                        </Link>
                      ))}
                      {groupCats.length > 6 && (
                        <Link
                          to={`/categories?group=${gk}`}
                          className="rounded-lg px-2 py-1 text-xs font-semibold text-brand-saffron hover:underline"
                        >
                          +{groupCats.length - 6} more
                        </Link>
                      )}
                    </div>
                  </div>
                  <div className="mt-4 border-t border-slate-100 pt-3">
                    {gk === 'construction' ? (
                      <Link
                        to="/projects/new"
                        className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 hover:underline"
                      >
                        Post Construction Project Quotation <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : gk === 'manufacturing_fabrication' ? (
                      <Link
                        to="/rfq/new"
                        className="inline-flex items-center gap-1 text-xs font-bold text-violet-700 hover:underline"
                      >
                        Submit Manufacturing RFQ <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : (
                      <Link
                        to={`/categories?group=${gk}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-brand-navy hover:underline"
                      >
                        Explore {meta.label} <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. PROFESSIONALS NEAR YOU PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-brand-navy sm:text-3xl">
              {t('home.nearbyTitle')}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{t('home.nearbySub')}</p>
          </div>
          <Link to="/search" className="btn-secondary py-2 text-xs">
            Explore All Nearby <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {nearbyWorkers.map((w) => (
            <WorkerCard key={w.id} worker={w} />
          ))}
        </div>
      </section>

      {/* 5. HOW KAAMCHOWK WORKS & WHY CHOOSE US */}
      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-2">
            <div>
              <h2 className="text-2xl font-extrabold text-brand-navy">{t('home.howTitle')}</h2>
              <div className="mt-6 space-y-5">
                {[
                  {
                    step: '01',
                    title: isHindi ? 'सेवा और लोकेशन चुनें' : 'Select Service & Location',
                    desc: isHindi
                      ? 'प्लंबर, इलेक्ट्रीशियन या मैकेनिक चुनें और GPS, पिन कोड या इलाका डालें।'
                      : 'Choose the skill you need and share GPS or pick your city, locality, or PIN code.',
                  },
                  {
                    step: '02',
                    title: isHindi ? 'आसपास के कारीगर देखें' : 'Compare Local Professionals',
                    desc: isHindi
                      ? 'दूरी, अनुभव, उपलब्धता और सत्यापित स्टेटस के साथ तुलना करें।'
                      : 'Compare nearby listings across 2km to 10km with genuine verification status and optional prices.',
                  },
                  {
                    step: '03',
                    title: isHindi ? 'सीधे कॉल या व्हाट्सएप करें' : 'Call Now or WhatsApp Directly',
                    desc: isHindi
                      ? 'बिना किसी कमीशन या बीच वाले के सीधे बात करें और काम तय करें।'
                      : 'Connect straight with the worker via phone call or WhatsApp — zero middlemen or forced online payments.',
                  },
                ].map((item) => (
                  <div key={item.step} className="flex gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-sm font-extrabold text-brand-saffron">
                      {item.step}
                    </div>
                    <div>
                      <h3 className="font-bold text-brand-navy">{item.title}</h3>
                      <p className="mt-1 text-sm text-slate-600">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-2xl font-extrabold text-brand-navy">{t('home.whyTitle')}</h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {[
                  {
                    icon: PhoneCall,
                    title: 'Direct Connection',
                    desc: 'No forced booking wallets or hidden markups on everyday repairs.',
                  },
                  {
                    icon: Users,
                    title: 'Built for Bharat',
                    desc: 'English & Hindi bilingual experience tailored for Tier-2 & Tier-3 towns.',
                  },
                  {
                    icon: ShieldCheck,
                    title: 'Honest Verification',
                    desc: 'Only earned Phone, ID, and Skill checks are displayed — never fake badges.',
                  },
                  {
                    icon: CheckCircle2,
                    title: 'Separate B2B & Projects',
                    desc: 'Dedicated quotation workflows for construction projects & bulk manufacturing RFQs.',
                  },
                ].map((f) => {
                  const FIcon = f.icon;
                  return (
                    <div key={f.title} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                      <FIcon className="h-5 w-5 text-brand-saffron" />
                      <h3 className="mt-2.5 text-sm font-bold text-brand-navy">{f.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{f.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. BECOME A SERVICE PROVIDER */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl bg-gradient-to-r from-brand-saffron to-orange-700 p-8 text-white shadow-elevated sm:p-12">
          <div className="grid items-center gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wide">
                Free Worker Onboarding
              </span>
              <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">{t('home.becomeTitle')}</h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-orange-50 sm:text-base">
                {t('home.becomeSub')}
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
              <Link
                to="/worker/register"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-brand-navy shadow-sm transition hover:bg-orange-50"
              >
                <Wrench className="h-4 w-4 text-brand-saffron" />
                {t('hero.ctaRegister')}
              </Link>
              <Link
                to="/worker/manage"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/40 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10"
              >
                Already listed? Update Profile
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FAQ */}
      <section className="mx-auto max-w-4xl px-4 pb-16 sm:px-6 lg:px-8">
        <h2 className="text-center text-2xl font-extrabold text-brand-navy sm:text-3xl">
          {t('home.faqTitle')}
        </h2>
        <div className="mt-7 space-y-3">
          {FAQS.map((item, idx) => (
            <div key={idx} className="card-surface overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-brand-navy"
              >
                <span>{isHindi ? item.qHi : item.q}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-400 transition ${
                    openFaq === idx ? 'rotate-180 text-brand-saffron' : ''
                  }`}
                />
              </button>
              {openFaq === idx && (
                <div className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600">
                  {isHindi ? item.aHi : item.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
