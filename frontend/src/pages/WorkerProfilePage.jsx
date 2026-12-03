import {
  AlertTriangle,
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Clock,
  Flag,
  Heart,
  IndianRupee,
  Languages,
  MapPin,
  MessageCircle,
  Phone,
  Star,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LocationMap } from '../components/LocationMap';
import { VerificationBadges } from '../components/VerificationBadges';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { api, getErrorMessage } from '../services/api';
import { buildTelLink, buildWhatsAppLink, formatPricingDisplay } from '../utils/contactLinks';

export function WorkerProfilePage() {
  const { id } = useParams();
  const { lang, isHindi, t } = useLanguage();
  const { customer, setCustomer } = useAuth();

  const [worker, setWorker] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Review state
  const [rating, setRating] = useState(5);
  const [reviewerName, setReviewerName] = useState('');
  const [comment, setComment] = useState('');
  const [reviewNotice, setReviewNotice] = useState('');

  // Report modal state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('incorrect_number');
  const [reportDetails, setReportDetails] = useState('');
  const [reportPhone, setReportPhone] = useState('');
  const [reportStatus, setReportStatus] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get(`/workers/${id}`)
      .then((res) => {
        setWorker(res.data.worker);
        setReviews(res.data.reviews || []);
      })
      .catch((err) => setError(getErrorMessage(err, 'Worker profile not found.')))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (error || !worker) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <AlertTriangle className="mx-auto h-10 w-10 text-amber-500" />
        <h1 className="mt-3 text-xl font-bold text-brand-navy">{error || 'Profile unavailable'}</h1>
        <Link to="/search" className="btn-primary mt-5">
          Back to Worker Search
        </Link>
      </div>
    );
  }

  const primarySkill = worker.skills?.[0];
  const primarySkillName = isHindi
    ? primarySkill?.categoryNameHi || primarySkill?.categoryName
    : primarySkill?.categoryName;
  const displayName = worker.name || `Skilled ${primarySkillName || 'Professional'} (${worker.locality})`;
  const pricingInfo = formatPricingDisplay(worker.pricing, lang);
  const isFavourite = (customer?.favourites || []).some((fid) => String(fid) === String(worker.id));

  const trackClick = (actionType) => {
    api
      .post(`/workers/${worker.id}/track-click`, {
        actionType,
        categorySlug: primarySkill?.categorySlug || '',
        sourcePage: 'profile',
      })
      .catch(() => {});
  };

  const toggleFav = async () => {
    if (!customer) return;
    const res = await api.post(`/customers/favourites/${worker.id}`);
    setCustomer((prev) => (prev ? { ...prev, favourites: res.data.favourites } : prev));
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setReviewNotice('');
    try {
      const res = await api.post('/reviews', {
        workerId: worker.id,
        reviewerName: reviewerName || customer?.name || 'Local Customer',
        rating: Number(rating),
        comment,
      });
      setReviewNotice(res.data.message);
      setComment('');
    } catch (err) {
      setReviewNotice(getErrorMessage(err));
    }
  };

  const submitReport = async (e) => {
    e.preventDefault();
    setReportStatus('');
    try {
      const res = await api.post('/reports', {
        workerId: worker.id,
        reason: reportReason,
        details: reportDetails,
        reporterPhone: reportPhone,
      });
      setReportStatus(res.data.message);
      setReportDetails('');
    } catch (err) {
      setReportStatus(getErrorMessage(err));
    }
  };

  const mapCenter = worker.approximateLocation?.coordinates
    ? [worker.approximateLocation.coordinates[1], worker.approximateLocation.coordinates[0]]
    : [22.7533, 75.8937];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/search"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-brand-navy"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Nearby Results
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-12">
        {/* Main Profile Details */}
        <div className="space-y-6 lg:col-span-8">
          <div className="card-surface p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap gap-2">
                  {worker.isDemoData && (
                    <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                      {t('search.demoBadge')}
                    </span>
                  )}
                  {worker.isSponsored && (
                    <span className="rounded-md bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                      Sponsored Listing
                    </span>
                  )}
                  {worker.availabilityStatus && worker.availabilityStatus !== 'unknown' && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-emerald-700">
                      Status: {worker.availabilityStatus}
                    </span>
                  )}
                </div>

                <h1 className="mt-3 text-2xl font-extrabold text-brand-navy sm:text-3xl">
                  {displayName}
                </h1>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(worker.skills || []).map((s) => (
                    <span
                      key={s.categorySlug}
                      className="rounded-lg bg-orange-50 px-3 py-1 text-xs font-bold text-brand-saffron"
                    >
                      {isHindi && s.categoryNameHi ? s.categoryNameHi : s.categoryName}
                    </span>
                  ))}
                </div>
              </div>

              {customer && (
                <button
                  type="button"
                  onClick={toggleFav}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                    isFavourite
                      ? 'border-rose-200 bg-rose-50 text-rose-700'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isFavourite ? 'fill-current' : ''}`} />
                  {isFavourite ? 'Saved' : 'Save Worker'}
                </button>
              )}
            </div>

            <div className="mt-4">
              <VerificationBadges verification={worker.verification} />
            </div>

            {/* Key Facts — strictly omits unprovided fields */}
            <div className="mt-6 grid gap-3 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-saffron" />
                <div>
                  <div className="text-xs font-semibold text-slate-500">Approximate Area</div>
                  <div className="font-semibold text-slate-800">
                    {worker.locality}, {worker.city}
                    {worker.pincode ? ` - ${worker.pincode}` : ''}
                  </div>
                  <div className="text-xs text-slate-500">
                    Serves within ~{worker.serviceRadiusKm} km
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-brand-saffron" />
                <div>
                  <div className="text-xs font-semibold text-slate-500">Experience</div>
                  <div className="font-semibold text-slate-800">
                    {worker.experienceYears !== null && worker.experienceYears !== undefined
                      ? `${worker.experienceYears} years`
                      : t('search.notProvided')}
                  </div>
                </div>
              </div>

              {worker.workingHours && (
                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-saffron" />
                  <div>
                    <div className="text-xs font-semibold text-slate-500">Working Hours</div>
                    <div className="font-semibold text-slate-800">{worker.workingHours}</div>
                  </div>
                </div>
              )}

              {worker.languages?.length > 0 && (
                <div className="flex items-start gap-2.5">
                  <Languages className="mt-0.5 h-4 w-4 shrink-0 text-brand-saffron" />
                  <div>
                    <div className="text-xs font-semibold text-slate-500">Languages</div>
                    <div className="font-semibold text-slate-800">{worker.languages.join(', ')}</div>
                  </div>
                </div>
              )}
            </div>

            {worker.bio && (
              <div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                {worker.bio}
              </div>
            )}

            {/* Pricing Transparency Box */}
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600">
                <IndianRupee className="h-4 w-4 text-emerald-600" />
                Pricing & Estimate Transparency
              </div>
              {pricingInfo ? (
                <div className="mt-2 space-y-1 text-sm">
                  <div className="font-bold text-brand-navy">{pricingInfo.label}</div>
                  {pricingInfo.note && <p className="text-xs text-slate-600">{pricingInfo.note}</p>}
                  {worker.pricing?.materialSeparateNote && (
                    <p className="text-xs text-slate-500">
                      Material Policy: {worker.pricing.materialSeparateNote}
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-1.5 text-xs text-slate-500">
                  Rate card not provided. Call or WhatsApp directly to discuss inspection & quotation before work starts.
                </p>
              )}
            </div>
          </div>

          {/* Approximate Map */}
          <div className="card-surface p-5">
            <h2 className="mb-3 text-sm font-bold text-brand-navy">
              Approximate Service Coverage ({worker.locality}, {worker.city})
            </h2>
            <LocationMap
              center={mapCenter}
              radiusKm={worker.serviceRadiusKm || 5}
              workers={[worker]}
              heightClass="h-60"
            />
          </div>

          {/* Moderated Community Feedback & Reviews */}
          <div className="card-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-brand-navy">Community Feedback</h2>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-600">
                All feedback is moderated before display
              </span>
            </div>

            {reviews.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                No approved community reviews yet. Share genuine feedback after contacting or working with this professional.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {reviews.map((rev) => (
                  <div key={rev._id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                    <div className="flex items-center justify-between">
                      <div className="font-semibold text-sm text-brand-navy">{rev.reviewerName}</div>
                      <div className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                        <Star className="h-3.5 w-3.5 fill-current" /> {rev.rating}/5
                      </div>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-700">{rev.comment}</p>
                    <div className="mt-1 text-[11px] text-slate-400">
                      {rev.feedbackType === 'verified_transaction'
                        ? 'Verified Transaction Feedback'
                        : 'Community Feedback'}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={submitReview} className="mt-6 space-y-3 border-t border-slate-100 pt-5">
              <h3 className="text-sm font-bold text-brand-navy">Leave Genuine Feedback</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  placeholder={customer?.name || 'Your Name (Optional)'}
                  className="input-field"
                />
                <select
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="input-field"
                >
                  <option value={5}>5 Stars — Excellent</option>
                  <option value={4}>4 Stars — Good</option>
                  <option value={3}>3 Stars — Average</option>
                  <option value={2}>2 Stars — Poor</option>
                  <option value={1}>1 Star — Very Poor</option>
                </select>
              </div>
              <textarea
                rows={3}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your honest experience (timeliness, work clarity, communication)..."
                className="input-field"
              />
              <button type="submit" className="btn-secondary py-2 text-xs">
                Submit for Moderation
              </button>
              {reviewNotice && (
                <p className="text-xs font-medium text-emerald-700">{reviewNotice}</p>
              )}
            </form>
          </div>
        </div>

        {/* Sticky Direct Contact Sidebar */}
        <div className="lg:col-span-4">
          <div className="card-surface sticky top-24 space-y-4 p-5">
            <h2 className="text-base font-bold text-brand-navy">Connect Directly</h2>
            <p className="text-xs text-slate-600">
              No online payment or middleman booking needed. Call or WhatsApp directly to confirm availability and estimate.
            </p>

            {worker.phone ? (
              <div className="space-y-2.5">
                <a
                  href={buildTelLink(worker.phone)}
                  onClick={() => trackClick('call_click')}
                  className="btn-call w-full justify-center py-3 text-base"
                >
                  <Phone className="h-4 w-4" />
                  {t('search.callNow')} ({worker.phone})
                </a>
                <a
                  href={buildWhatsAppLink({
                    whatsappNumber: worker.whatsappNumber,
                    phone: worker.phone,
                    serviceName: primarySkillName,
                    lang,
                    locality: worker.locality,
                  })}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackClick('whatsapp_click')}
                  className="btn-whatsapp w-full justify-center py-3 text-base"
                >
                  <MessageCircle className="h-4 w-4" />
                  {t('search.whatsapp')}
                </a>
              </div>
            ) : (
              <div className="rounded-xl bg-slate-100 p-3 text-xs text-slate-600">
                Contact number hidden without active phone display consent.
              </div>
            )}

            <div className="rounded-xl bg-emerald-50/70 p-3 text-xs text-emerald-900">
              <div className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Direct Customer-Worker Safety Tip
              </div>
              <p className="mt-1 text-emerald-800">
                Agree on visit/inspection charges and separate material costs before starting major repair work.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setReportOpen((v) => !v)}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-rose-600"
            >
              <Flag className="h-3.5 w-3.5" />
              Report Listing / Request Correction
            </button>

            {reportOpen && (
              <form onSubmit={submitReport} className="space-y-2.5 border-t border-slate-100 pt-3">
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="input-field text-xs"
                >
                  <option value="incorrect_number">Incorrect phone number</option>
                  <option value="worker_unavailable">Worker permanently unavailable</option>
                  <option value="wrong_category">Wrong service category</option>
                  <option value="misleading_info">Misleading information</option>
                  <option value="unprofessional_behaviour">Unprofessional behaviour</option>
                  <option value="suspected_fraud">Suspected fraud</option>
                  <option value="correction_request">Request listing correction</option>
                </select>
                <input
                  type="text"
                  value={reportPhone}
                  onChange={(e) => setReportPhone(e.target.value)}
                  placeholder="Your mobile (optional)"
                  className="input-field text-xs"
                />
                <textarea
                  rows={2}
                  required
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Describe the issue or correction..."
                  className="input-field text-xs"
                />
                <button type="submit" className="btn-primary w-full py-2 text-xs">
                  Submit Report
                </button>
                {reportStatus && <p className="text-xs font-medium text-emerald-700">{reportStatus}</p>}
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
