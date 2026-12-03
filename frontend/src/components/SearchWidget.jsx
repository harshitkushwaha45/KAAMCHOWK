import { Crosshair, Loader2, MapPin, Search, Wrench, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import { getBrowserGeolocation } from '../services/mapService';

export function SearchWidget({
  categories = [],
  cities = [],
  initialCategory = '',
  initialLocationText = '',
  onSearchSubmit = null,
  compact = false,
}) {
  const { isHindi, t } = useLanguage();
  const navigate = useNavigate();

  const [category, setCategory] = useState(initialCategory);
  const [locationInput, setLocationInput] = useState(initialLocationText);
  const [coords, setCoords] = useState(null);
  const [selectedSuggestion, setSelectedSuggestion] = useState(null);
  const [pinResolved, setPinResolved] = useState(null);
  const [pinLoading, setPinLoading] = useState(false);

  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [geoError, setGeoError] = useState('');

  const containerRef = useRef(null);

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    setLocationInput(initialLocationText);
  }, [initialLocationText]);

  // Close suggestion dropdown when clicking outside
  useEffect(() => {
    const onDocClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Auto-resolve 6-digit PIN OR fetch India-wide place suggestions
  useEffect(() => {
    const trimmed = locationInput.trim();
    if (!trimmed || trimmed.startsWith('GPS (')) {
      setPinResolved(null);
      setSuggestions([]);
      return;
    }

    if (/^[1-9][0-9]{5}$/.test(trimmed)) {
      let active = true;
      setPinLoading(true);
      api
        .get(`/locations/pincode/${trimmed}`)
        .then((res) => {
          if (!active) return;
          setPinResolved(res.data.location);
          setSuggestions([]);
        })
        .catch(() => {
          if (active) setPinResolved(null);
        })
        .finally(() => {
          if (active) setPinLoading(false);
        });
      return () => {
        active = false;
      };
    }

    setPinResolved(null);
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(() => {
      api
        .get('/locations/suggest', { params: { q: trimmed } })
        .then((res) => {
          setSuggestions(res.data.suggestions || []);
        })
        .catch(() => setSuggestions([]));
    }, 280);

    return () => clearTimeout(timer);
  }, [locationInput]);

  const handleDetectGPS = async () => {
    setGeoError('');
    setDetecting(true);
    setSelectedSuggestion(null);
    setPinResolved(null);
    try {
      const pos = await getBrowserGeolocation();
      setCoords(pos);
      setLocationInput(`GPS (${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)})`);
      setShowSuggestions(false);
    } catch (err) {
      setGeoError(err.message);
    } finally {
      setDetecting(false);
    }
  };

  const handlePickSuggestion = (sug) => {
    setSelectedSuggestion(sug);
    setCoords(null);
    setLocationInput(sug.pincode || sug.label);
    setShowSuggestions(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setShowSuggestions(false);
    const params = new URLSearchParams();
    if (category) params.set('category', category);

    const trimmedLoc = locationInput.trim();
    const isPincode = /^[1-9][0-9]{5}$/.test(trimmedLoc);

    if (coords && trimmedLoc.startsWith('GPS')) {
      params.set('lat', String(coords.lat));
      params.set('lng', String(coords.lng));
    } else if (isPincode) {
      params.set('pincode', trimmedLoc);
      if (pinResolved?.city) params.set('city', pinResolved.city);
    } else if (selectedSuggestion) {
      if (selectedSuggestion.pincode) params.set('pincode', selectedSuggestion.pincode);
      if (selectedSuggestion.locality) params.set('locality', selectedSuggestion.locality);
      if (selectedSuggestion.city) params.set('city', selectedSuggestion.city);
      if (selectedSuggestion.coordinates?.length === 2) {
        params.set('lng', String(selectedSuggestion.coordinates[0]));
        params.set('lat', String(selectedSuggestion.coordinates[1]));
      }
    } else if (trimmedLoc) {
      params.set('locality', trimmedLoc);
    }

    if (onSearchSubmit) {
      onSearchSubmit(Object.fromEntries(params.entries()));
    } else {
      navigate(`/search?${params.toString()}`);
    }
  };

  return (
    <form
      ref={containerRef}
      onSubmit={handleSubmit}
      className={`rounded-2xl border border-slate-200 bg-white shadow-elevated ${
        compact ? 'p-3' : 'p-4 sm:p-5'
      }`}
    >
      <div className="grid gap-3 md:grid-cols-12">
        {/* Service Category Select */}
        <div className="md:col-span-4">
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            {isHindi ? 'कौन सी सेवा चाहिए?' : 'Service Needed'}
          </label>
          <div className="relative">
            <Wrench className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-saffron" />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="input-field pl-9 font-medium"
            >
              <option value="">{t('hero.servicePlaceholder')}</option>
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {isHindi && cat.nameHi ? `${cat.name} / ${cat.nameHi}` : cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* All-India PIN Code / Any City / Town / Locality */}
        <div className="relative md:col-span-6">
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            {isHindi
              ? 'पिन कोड, शहर, कस्बा या मोहल्ला (पूरा भारत)'
              : 'PIN Code or Any Indian City / Town / Locality'}
          </label>
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={locationInput}
              onFocus={() => setShowSuggestions(true)}
              onChange={(e) => {
                setLocationInput(e.target.value);
                setCoords(null);
                setSelectedSuggestion(null);
                setShowSuggestions(true);
              }}
              placeholder={
                isHindi
                  ? 'जैसे: 274502, देवरिया, गोरखपुर, इंदौर, जयपुर...'
                  : 'Enter 6-digit PIN (e.g. 274502) or type any city / town in India...'
              }
              className="input-field pl-9 pr-16"
            />
            {locationInput && (
              <button
                type="button"
                onClick={() => {
                  setLocationInput('');
                  setCoords(null);
                  setSelectedSuggestion(null);
                  setPinResolved(null);
                  setSuggestions([]);
                }}
                title="Clear location"
                className="absolute right-9 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={handleDetectGPS}
              disabled={detecting}
              title={t('hero.detectLocation')}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-brand-saffron hover:bg-orange-50"
            >
              {detecting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Crosshair className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Live India-wide Suggestions Dropdown */}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-elevated">
              {suggestions.map((sug, idx) => (
                <button
                  key={`${sug.label}-${idx}`}
                  type="button"
                  onClick={() => handlePickSuggestion(sug)}
                  className="flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-xs hover:bg-orange-50"
                >
                  <span className="flex items-center gap-2 font-medium text-slate-800">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-saffron" />
                    {sug.label}
                  </span>
                  <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] uppercase text-slate-500">
                    {sug.type === 'pincode' ? 'PIN' : sug.type === 'india_place' ? 'India' : sug.type}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Search Submit */}
        <div className="flex items-end md:col-span-2">
          <button type="submit" className="btn-primary h-[42px] w-full justify-center px-4">
            <Search className="h-4 w-4" />
            <span>{t('hero.searchBtn')}</span>
          </button>
        </div>
      </div>

      {/* Quick GPS pill, live PIN resolution preview, & popular shortcuts */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDetectGPS}
            disabled={detecting}
            className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 font-semibold text-brand-saffron hover:bg-orange-100"
          >
            <Crosshair className="h-3.5 w-3.5" />
            {detecting ? t('hero.detecting') : t('hero.detectLocation')}
          </button>

          {pinLoading && <span className="text-slate-500">Resolving PIN code...</span>}

          {pinResolved && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800">
              <MapPin className="h-3.5 w-3.5 text-emerald-600" />
              PIN {pinResolved.pincode}: {pinResolved.primaryLocality}
              {pinResolved.district && pinResolved.district !== pinResolved.primaryLocality
                ? `, ${pinResolved.district}`
                : ''}
              {pinResolved.state ? `, ${pinResolved.state}` : ''}
            </span>
          )}

          {!pinResolved &&
            !pinLoading &&
            cities.slice(0, 4).map((c) => (
              <button
                key={c.slug}
                type="button"
                onClick={() => {
                  setCoords(null);
                  setSelectedSuggestion({
                    type: 'city',
                    label: `${c.name}, ${c.state}`,
                    city: c.name,
                    locality: '',
                    pincode: '',
                    coordinates: c.center?.coordinates || null,
                  });
                  setLocationInput(c.name);
                  setShowSuggestions(false);
                }}
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-600 hover:border-brand-saffron hover:text-brand-saffron"
              >
                {c.name}
              </button>
            ))}
        </div>
        {geoError && <span className="font-medium text-rose-600">{geoError}</span>}
      </div>
    </form>
  );
}
