import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Filter,
  List,
  Map as MapIcon,
  MapPin,
  Radar,
  RefreshCw,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LocationMap } from '../components/LocationMap';
import { SearchWidget } from '../components/SearchWidget';
import { WorkerCard } from '../components/WorkerCard';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useCatalogData } from '../hooks/useCatalogData';
import { api, getErrorMessage } from '../services/api';

const RADIUS_OPTIONS = [2, 3, 5, 10, 25];

export function SearchResultsPage() {
  const { isHindi, t } = useLanguage();
  const { categories, cities } = useCatalogData();
  const { customer, setCustomer } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [results, setResults] = useState([]);
  const [meta, setMeta] = useState({
    searchedRadiusKm: 2,
    expansionPath: [],
    isExpanded: false,
    suggestedNextRadiusKm: null,
    resolvedLocation: null,
    category: null,
    fallbackTextSearch: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // UI view & filter state
  const [mobileView, setMobileView] = useState('list');
  const [pickMapOpen, setPickMapOpen] = useState(false);

  const activeCategory = searchParams.get('category') || '';
  const activeCity = searchParams.get('city') || '';
  const activeLocality = searchParams.get('locality') || '';
  const activePincode = searchParams.get('pincode') || '';
  const activeLat = searchParams.get('lat') || '';
  const activeLng = searchParams.get('lng') || '';
  const activeRadius = searchParams.get('radiusKm') || '';
  const autoExpand = searchParams.get('autoExpand') !== 'false';
  const verifiedOnly = searchParams.get('verifiedOnly') === 'true';
  const availability = searchParams.get('availability') || '';
  const minExperience = searchParams.get('minExperience') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sortBy = searchParams.get('sortBy') || 'relevance';

  const runSearch = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        category: activeCategory,
        city: activeCity,
        locality: activeLocality,
        pincode: activePincode,
        lat: activeLat,
        lng: activeLng,
        radiusKm: activeRadius,
        autoExpand: autoExpand ? 'true' : 'false',
        verifiedOnly: verifiedOnly ? 'true' : '',
        availability,
        minExperience,
        maxPrice,
        sortBy,
      };
      const res = await api.get('/workers/search', { params });
      setResults(res.data.workers || []);
      setMeta({
        searchedRadiusKm: res.data.searchedRadiusKm,
        expansionPath: res.data.expansionPath || [],
        isExpanded: Boolean(res.data.isExpanded),
        suggestedNextRadiusKm: res.data.suggestedNextRadiusKm,
        resolvedLocation: res.data.resolvedLocation,
        category: res.data.category,
        fallbackTextSearch: Boolean(res.data.fallbackTextSearch),
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load search results right now.'));
    } finally {
      setLoading(false);
    }
  }, [
    activeCategory,
    activeCity,
    activeLocality,
    activePincode,
    activeLat,
    activeLng,
    activeRadius,
    autoExpand,
    verifiedOnly,
    availability,
    minExperience,
    maxPrice,
    sortBy,
  ]);

  useEffect(() => {
    runSearch();
  }, [runSearch]);

  const updateParam = (updates) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (v === '' || v === null || v === undefined || v === false) {
        next.delete(k);
      } else {
        next.set(k, String(v));
      }
    }
    setSearchParams(next);
  };

  const handleToggleFavourite = async (workerId) => {
    if (!customer) return;
    try {
      const res = await api.post(`/customers/favourites/${workerId}`);
      setCustomer((prev) => (prev ? { ...prev, favourites: res.data.favourites } : prev));
    } catch {
      // ignore
    }
  };

  const mapCenter = meta.resolvedLocation?.coordinates
    ? [meta.resolvedLocation.coordinates[1], meta.resolvedLocation.coordinates[0]]
    : [22.7533, 75.8937];

  const favouriteIds = new Set((customer?.favourites || []).map((id) => String(id)));

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Search Bar */}
      <SearchWidget
        categories={categories}
        cities={cities}
        initialCategory={activeCategory}
        initialLocationText={activePincode || activeLocality || activeCity}
        compact
        onSearchSubmit={(newParams) => {
          setSearchParams({ ...newParams, sortBy });
        }}
      />

      {/* Map Pick Toggle + Status Header */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-brand-navy sm:text-2xl">
            {meta.category
              ? isHindi && meta.category.nameHi
                ? meta.category.nameHi
                : meta.category.name
              : t('search.title')}
            {meta.resolvedLocation?.label ? ` • ${meta.resolvedLocation.label}` : ''}
          </h1>

          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="font-semibold text-brand-navy">
              {results.length} {results.length === 1 ? 'professional' : 'professionals'} found
            </span>
            {meta.searchedRadiusKm && (
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 font-semibold text-brand-saffron">
                <Radar className="h-3.5 w-3.5" />
                {t('search.radiusLabel')}: {meta.searchedRadiusKm} km
              </span>
            )}
            {meta.isExpanded && meta.expansionPath.length > 1 && (
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-medium text-amber-800">
                {t('search.expandedNotice')} ({meta.expansionPath.join('km → ')}km)
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPickMapOpen((v) => !v)}
            className="btn-secondary py-2 text-xs"
          >
            <MapPin className="h-3.5 w-3.5 text-brand-saffron" />
            {pickMapOpen ? 'Done Picking' : t('search.pickOnMap')}
          </button>

          {/* Mobile List/Map Toggle */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileView('list')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                mobileView === 'list' ? 'bg-brand-navy text-white' : 'text-slate-600'
              }`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
            <button
              type="button"
              onClick={() => setMobileView('map')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                mobileView === 'map' ? 'bg-brand-navy text-white' : 'text-slate-600'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" /> Map
            </button>
          </div>
        </div>
      </div>

      {/* Dedicated Click-on-Map Picker Drawer */}
      {pickMapOpen && (
        <div className="card-surface mt-4 p-4">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold text-brand-navy">
              Click anywhere on the map to set your exact search location:
            </span>
            <button
              type="button"
              onClick={() => setPickMapOpen(false)}
              className="font-semibold text-brand-saffron"
            >
              Close
            </button>
          </div>
          <LocationMap
            center={mapCenter}
            radiusKm={meta.searchedRadiusKm || 5}
            workers={results}
            heightClass="h-64"
            onSelectLocation={({ lat, lng }) => {
              updateParam({ lat, lng, locality: '', pincode: '' });
              setPickMapOpen(false);
            }}
          />
        </div>
      )}

      {/* Radius & Filter Bar */}
      <div className="card-surface mt-4 flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 text-xs font-bold text-slate-600">
            <Filter className="h-3.5 w-3.5" /> Radius:
          </span>
          {RADIUS_OPTIONS.map((r) => {
            const isActive = Number(activeRadius || meta.searchedRadiusKm) === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => updateParam({ radiusKm: r, autoExpand: 'false' })}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-brand-navy text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {r} km
              </button>
            );
          })}
          {!autoExpand && (
            <button
              type="button"
              onClick={() => updateParam({ radiusKm: '', autoExpand: 'true' })}
              className="ml-1 text-xs font-semibold text-brand-saffron hover:underline"
            >
              Auto (2→10km)
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => updateParam({ verifiedOnly: verifiedOnly ? '' : 'true' })}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-semibold ${
              verifiedOnly
                ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            {verifiedOnly && <Check className="h-3.5 w-3.5" />}
            Verified Only
          </button>

          <select
            value={availability}
            onChange={(e) => updateParam({ availability: e.target.value })}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700"
          >
            <option value="">Any Availability</option>
            <option value="available">Available Now</option>
            <option value="busy">Busy</option>
          </select>

          <select
            value={minExperience}
            onChange={(e) => updateParam({ minExperience: e.target.value })}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700"
          >
            <option value="">Any Experience</option>
            <option value="2">2+ yrs exp</option>
            <option value="5">5+ yrs exp</option>
            <option value="10">10+ yrs exp</option>
          </select>

          <select
            value={maxPrice}
            onChange={(e) => updateParam({ maxPrice: e.target.value })}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700"
          >
            <option value="">Any Price</option>
            <option value="200">Under ₹200</option>
            <option value="500">Under ₹500</option>
            <option value="1000">Under ₹1000</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => updateParam({ sortBy: e.target.value })}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-semibold text-brand-navy"
          >
            <option value="relevance">Sort: Best Match</option>
            <option value="distance">Sort: Nearest First</option>
            <option value="experience">Sort: Experience</option>
            <option value="price">Sort: Lowest Listed Rate</option>
          </select>
        </div>
      </div>

      {/* Category Workflow Guidance if Construction/Manufacturing */}
      {meta.category?.workflowType === 'construction_quote' && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          <span>
            <strong>Need quotes for a full construction or renovation project?</strong> Post your requirement so local contractors can send estimates.
          </span>
          <Link to="/projects/new" className="inline-flex items-center gap-1 font-bold text-amber-800 underline">
            Post Project Request <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
      {meta.category?.workflowType === 'manufacturing_rfq' && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3 text-xs text-violet-950">
          <span>
            <strong>Looking for bulk fabrication or custom manufacturing?</strong> Use our dedicated RFQ workflow for dimensions, drawings & quantities.
          </span>
          <Link to="/rfq/new" className="inline-flex items-center gap-1 font-bold text-violet-800 underline">
            Submit Bulk RFQ <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Results Split View */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Worker List */}
        <div
          className={`space-y-4 lg:col-span-7 ${
            mobileView === 'map' ? 'hidden lg:block' : 'block'
          }`}
        >
          {error && (
            <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-64 animate-pulse rounded-2xl bg-slate-200" />
              ))}
            </div>
          ) : results.length === 0 ? (
            <div className="card-surface p-8 text-center">
              <MapPin className="mx-auto h-10 w-10 text-slate-300" />
              <h2 className="mt-3 text-lg font-bold text-brand-navy">{t('search.noResultsTitle')}</h2>
              <p className="mt-1 text-sm text-slate-600">{t('search.noResultsHint')}</p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                {meta.suggestedNextRadiusKm && (
                  <button
                    type="button"
                    onClick={() =>
                      updateParam({ radiusKm: meta.suggestedNextRadiusKm, autoExpand: 'false' })
                    }
                    className="btn-primary py-2.5 text-xs"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {t('search.expandRadiusBtn')} {meta.suggestedNextRadiusKm} km
                  </button>
                )}
                {activeCity || meta.resolvedLocation?.cityName ? (
                  <button
                    type="button"
                    onClick={() =>
                      setSearchParams({
                        city: activeCity || meta.resolvedLocation?.cityName,
                        radiusKm: '25',
                        autoExpand: 'false',
                      })
                    }
                    className="btn-secondary py-2.5 text-xs"
                  >
                    Show All Services in {activeCity || meta.resolvedLocation?.cityName}
                  </button>
                ) : null}
                <Link to="/worker/register" className="btn-secondary py-2.5 text-xs">
                  Register a Worker in This Area
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {results.map((w) => (
                <WorkerCard
                  key={w.id}
                  worker={w}
                  activeCategorySlug={activeCategory}
                  searchRadiusKm={meta.searchedRadiusKm}
                  isFavourite={favouriteIds.has(String(w.id))}
                  onToggleFavourite={customer ? handleToggleFavourite : null}
                />
              ))}
            </div>
          )}
        </div>

        {/* Interactive Map Column */}
        <div
          className={`lg:col-span-5 ${
            mobileView === 'list' ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="sticky top-24 space-y-2">
            <LocationMap
              center={mapCenter}
              radiusKm={meta.searchedRadiusKm || 5}
              workers={results}
              heightClass="h-[440px] lg:h-[580px]"
            />
            <p className="text-[11px] text-slate-500">
              Privacy note: Map pins show approximate locality areas only — never exact home addresses.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
