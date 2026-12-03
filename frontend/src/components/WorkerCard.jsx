import {
  Briefcase,
  ChevronRight,
  Heart,
  IndianRupee,
  MapPin,
  MessageCircle,
  Phone,
  Star,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import { buildTelLink, buildWhatsAppLink, formatPricingDisplay } from '../utils/contactLinks';
import { VerificationBadges } from './VerificationBadges';

export function WorkerCard({
  worker,
  activeCategorySlug = '',
  searchRadiusKm = null,
  isFavourite = false,
  onToggleFavourite = null,
}) {
  const { lang, isHindi, t } = useLanguage();

  const primarySkill =
    worker.skills?.find((s) => s.categorySlug === activeCategorySlug) || worker.skills?.[0];
  const primarySkillName = isHindi
    ? primarySkill?.categoryNameHi || primarySkill?.categoryName
    : primarySkill?.categoryName;

  const displayName =
    worker.name ||
    (isHindi
      ? `${primarySkillName || 'कुशल'} कारीगर (${worker.locality})`
      : `Skilled ${primarySkillName || 'Professional'} (${worker.locality})`);

  const pricingInfo = formatPricingDisplay(worker.pricing, lang);

  const availMeta = {
    available: {
      text: isHindi ? 'उपलब्ध' : 'Available',
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    busy: {
      text: isHindi ? 'व्यस्त' : 'Busy',
      cls: 'bg-amber-50 text-amber-800 border-amber-200',
    },
    unavailable: {
      text: isHindi ? 'अनुपलब्ध' : 'Unavailable',
      cls: 'bg-slate-100 text-slate-600 border-slate-200',
    },
  }[worker.availabilityStatus];

  const trackClick = (actionType) => {
    api
      .post(`/workers/${worker.id}/track-click`, {
        actionType,
        categorySlug: activeCategorySlug || primarySkill?.categorySlug || '',
        searchRadiusKm,
        sourcePage: 'search',
      })
      .catch(() => {});
  };

  return (
    <article className="card-surface flex flex-col justify-between p-5 transition hover:shadow-elevated">
      <div>
        {/* Top Row: Badges */}
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {worker.isDemoData && (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                {t('search.demoBadge')}
              </span>
            )}
            {worker.isSponsored && (
              <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                {t('search.sponsoredBadge')}
              </span>
            )}
            {availMeta && (
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${availMeta.cls}`}>
                {availMeta.text}
              </span>
            )}
          </div>

          {onToggleFavourite && (
            <button
              type="button"
              onClick={() => onToggleFavourite(worker.id)}
              className={`rounded-lg p-1.5 transition ${
                isFavourite
                  ? 'bg-rose-50 text-rose-600'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-rose-500'
              }`}
              title={isFavourite ? 'Remove from favourites' : 'Save to favourites'}
            >
              <Heart className={`h-4 w-4 ${isFavourite ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>

        {/* Name & Primary Skill */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <Link
              to={`/workers/${worker.id}`}
              className="text-lg font-bold text-brand-navy hover:text-brand-saffron"
            >
              {displayName}
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {(worker.skills || []).map((s) => (
                <span
                  key={s.categorySlug}
                  className="rounded-lg bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-brand-saffron"
                >
                  {isHindi ? s.categoryNameHi || s.categoryName : s.categoryName}
                </span>
              ))}
            </div>
          </div>

          {worker.ratingSummary && worker.ratingSummary.count > 0 && (
            <div className="flex shrink-0 items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-800">
              <Star className="h-3.5 w-3.5 fill-current" />
              {worker.ratingSummary.average} ({worker.ratingSummary.count})
            </div>
          )}
        </div>

        {/* Earned Verification Badges */}
        <div className="mt-3">
          <VerificationBadges verification={worker.verification} compact />
        </div>

        {/* Location, Experience, Pricing */}
        <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-sm text-slate-600">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
              <MapPin className="h-4 w-4 shrink-0 text-brand-saffron" />
              {worker.locality}, {worker.city}
              {worker.pincode ? ` (${worker.pincode})` : ''}
            </span>
            {worker.distanceKm !== null && (
              <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-brand-navy">
                {worker.distanceKm} km
              </span>
            )}
          </div>

          {worker.experienceYears !== null && worker.experienceYears !== undefined && (
            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <Briefcase className="h-3.5 w-3.5 text-slate-400" />
              {isHindi
                ? `${worker.experienceYears} वर्षों का अनुभव`
                : `${worker.experienceYears} years experience`}
            </div>
          )}

          {pricingInfo ? (
            <div className="rounded-xl bg-slate-50 px-3 py-2 text-xs">
              <div className="flex items-center gap-1 font-semibold text-slate-800">
                <IndianRupee className="h-3.5 w-3.5 text-emerald-600" />
                {pricingInfo.label}
              </div>
              {pricingInfo.note && <p className="mt-0.5 text-slate-500">{pricingInfo.note}</p>}
            </div>
          ) : (
            <div className="text-xs text-slate-400">
              {isHindi ? 'शुल्क जानकारी: उपलब्ध नहीं (सीधे बात करें)' : 'Rate estimate: Not provided'}
            </div>
          )}
        </div>
      </div>

      {/* Direct Contact Actions */}
      <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
        {worker.phone ? (
          <div className="grid grid-cols-2 gap-2.5">
            <a
              href={buildTelLink(worker.phone)}
              onClick={() => trackClick('call_click')}
              className="btn-call w-full justify-center"
            >
              <Phone className="h-4 w-4" />
              {t('search.callNow')}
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
              className="btn-whatsapp w-full justify-center"
            >
              <MessageCircle className="h-4 w-4" />
              {t('search.whatsapp')}
            </a>
          </div>
        ) : (
          <div className="rounded-xl bg-slate-100 px-3 py-2 text-center text-xs font-medium text-slate-500">
            Contact number hidden until worker consent is active
          </div>
        )}

        <Link
          to={`/workers/${worker.id}`}
          className="flex w-full items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-brand-navy"
        >
          {t('search.viewProfile')}
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
