import { Crosshair, Loader2, MapPin, Search, Wrench } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { getBrowserGeolocation } from '../services/mapService';

export function SearchWidget({
  categories = [],
  cities = [],
  initialCategory = '',
  initialCity = 'Indore',
  initialLocationText = '',
  onSearchSubmit = null,
  compact = false,
}) {
  const { isHindi, t } = useLanguage();
  const navigate = useNavigate();

  const [category, setCategory] = useState(initialCategory);
  const [city, setCity] = useState(initialCity);
  const [locationInput, setLocationInput] = useState(initialLocationText);
  const [coords, setCoords] = useState(null);
  const [detecting, setDetecting] = useState(false);
  const [geoError, setGeoError] = useState('');

  const selectedCityObj = cities.find(
    (c) => c.name.toLowerCase() === String(city).toLowerCase()
  );
  const localities = selectedCityObj?.localities || [];

  const handleDetectGPS = async () => {
    setGeoError('');
    setDetecting(true);
    try {
      const pos = await getBrowserGeolocation();
      setCoords(pos);
      setLocationInput(`GPS (${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)})`);
    } catch (err) {
      setGeoError(err.message);
    } finally {
      setDetecting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (category) params.set('category', category);

    const trimmedLoc = locationInput.trim();
    const isPincode = /^[1-9][0-9]{5}$/.test(trimmedLoc);

    if (coords && trimmedLoc.startsWith('GPS')) {
      params.set('lat', String(coords.lat));
      params.set('lng', String(coords.lng));
    } else if (isPincode) {
      params.set('pincode', trimmedLoc);
    } else if (trimmedLoc) {
      params.set('locality', trimmedLoc);
    }
    if (city) params.set('city', city);

    if (onSearchSubmit) {
      onSearchSubmit(Object.fromEntries(params.entries()));
    } else {
      navigate(`/search?${params.toString()}`);
    }
  };

  return (
    <form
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

        {/* City Select */}
        <div className="md:col-span-3">
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            {isHindi ? 'शहर चुनें' : 'City'}
          </label>
          <select
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setCoords(null);
            }}
            className="input-field font-medium"
          >
            <option value="">{t('hero.cityPlaceholder')}</option>
            {cities.map((c) => (
              <option key={c.slug} value={c.name}>
                {c.name} ({c.state})
              </option>
            ))}
          </select>
        </div>

        {/* Locality / PIN / GPS */}
        <div className="md:col-span-3">
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            {isHindi ? 'इलाका या पिन कोड' : 'Locality / PIN Code'}
          </label>
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              list="kc-localities-list"
              value={locationInput}
              onChange={(e) => {
                setLocationInput(e.target.value);
                setCoords(null);
              }}
              placeholder={t('hero.locationPlaceholder')}
              className="input-field pl-9 pr-9"
            />
            <datalist id="kc-localities-list">
              {localities.map((l) => (
                <option key={l._id || l.slug} value={l.name}>
                  {l.name} ({l.pincode})
                </option>
              ))}
            </datalist>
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
        </div>

        {/* Search Submit */}
        <div className="flex items-end md:col-span-2">
          <button type="submit" className="btn-primary h-[42px] w-full justify-center px-4">
            <Search className="h-4 w-4" />
            <span>{t('hero.searchBtn')}</span>
          </button>
        </div>
      </div>

      {/* Quick GPS pill & Locality shortcuts */}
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
          {localities.slice(0, 4).map((l) => (
            <button
              key={l.slug}
              type="button"
              onClick={() => {
                setCoords(null);
                setLocationInput(l.name);
              }}
              className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-600 hover:border-brand-saffron hover:text-brand-saffron"
            >
              {l.name}
            </button>
          ))}
        </div>
        {geoError && <span className="font-medium text-rose-600">{geoError}</span>}
      </div>
    </form>
  );
}
