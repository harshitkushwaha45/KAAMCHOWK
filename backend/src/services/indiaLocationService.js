import { City, Locality, Worker } from '../models/index.js';

const USER_AGENT = 'KaamChowkMarketplace/1.0 (https://kaamchowk.in)';
const PIN_CACHE = new Map();
const GEO_CACHE = new Map();
const SUGGEST_CACHE = new Map();

function setBoundedCache(map, key, value, maxSize = 500) {
  if (map.size >= maxSize) {
    const firstKey = map.keys().next().value;
    map.delete(firstKey);
  }
  map.set(key, { value, cachedAt: Date.now() });
}

function getBoundedCache(map, key, ttlMs = 1000 * 60 * 60 * 6) {
  const entry = map.get(key);
  if (!entry) return null;
  if (Date.now() - entry.cachedAt > ttlMs) {
    map.delete(key);
    return null;
  }
  return entry.value;
}

async function fetchJsonWithTimeout(url, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (!resp.ok) return null;
    return await resp.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function geocodeIndiaNominatim(query) {
  const clean = String(query || '').trim();
  if (!clean) return null;

  const cacheKey = clean.toLowerCase();
  const cached = getBoundedCache(GEO_CACHE, cacheKey);
  if (cached !== null) return cached;

  const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=1&q=${encodeURIComponent(
    clean
  )}`;
  const data = await fetchJsonWithTimeout(url, 4500);
  if (Array.isArray(data) && data.length > 0) {
    const first = data[0];
    const lat = Number(first.lat);
    const lng = Number(first.lon);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      const result = {
        coordinates: [lng, lat],
        displayName: first.display_name,
      };
      setBoundedCache(GEO_CACHE, cacheKey, result);
      return result;
    }
  }
  return null;
}

/**
 * Resolves ANY 6-digit Indian PIN code using local DB first, then India Post API + OSM Nominatim.
 */
export async function lookupIndiaPincode(rawPin) {
  const pincode = String(rawPin || '').trim();
  if (!/^[1-9][0-9]{5}$/.test(pincode)) return null;

  const cached = getBoundedCache(PIN_CACHE, pincode);
  if (cached) return cached;

  // 1. Check local MongoDB Locality first
  const localLocs = await Locality.find({ pincode, isActive: true }).populate('city').lean();
  if (localLocs.length > 0) {
    const first = localLocs[0];
    const result = {
      pincode,
      city: first.city?.name || '',
      district: first.city?.name || '',
      state: first.city?.state || '',
      localities: localLocs.map((l) => l.name),
      primaryLocality: first.name,
      coordinates: first.center?.coordinates || null,
      source: 'local_db',
    };
    setBoundedCache(PIN_CACHE, pincode, result);
    return result;
  }

  // 2. Check existing approved workers in this PIN
  const workerWithPin = await Worker.findOne({ pincode, approvalStatus: 'approved' }).lean();
  if (workerWithPin?.location?.coordinates) {
    const result = {
      pincode,
      city: workerWithPin.city,
      district: workerWithPin.city,
      state: '',
      localities: [workerWithPin.locality].filter(Boolean),
      primaryLocality: workerWithPin.locality,
      coordinates: workerWithPin.location.coordinates,
      source: 'worker_area',
    };
    setBoundedCache(PIN_CACHE, pincode, result);
    return result;
  }

  // 3. Query India Post official PIN API
  const postalData = await fetchJsonWithTimeout(
    `https://api.postalpincode.in/pincode/${pincode}`,
    4500
  );
  const entry = Array.isArray(postalData) ? postalData[0] : null;
  if (entry?.Status === 'Success' && Array.isArray(entry.PostOffice) && entry.PostOffice.length > 0) {
    const pos = entry.PostOffice;
    const firstPo = pos[0];
    const district = firstPo.District || '';
    const state = firstPo.State || '';
    const block = firstPo.Block && firstPo.Block !== 'NA' ? firstPo.Block : '';
    const localities = [...new Set(pos.map((p) => p.Name).filter(Boolean))];
    const primaryCity = block || district;

    // Geocode block/district/state in India via Nominatim
    let geo = null;
    if (block && district && state) {
      geo = await geocodeIndiaNominatim(`${block}, ${district}, ${state}, India`);
    }
    if (!geo && district && state) {
      geo = await geocodeIndiaNominatim(`${district}, ${state}, India`);
    }
    if (!geo && localities[0] && state) {
      geo = await geocodeIndiaNominatim(`${localities[0]}, ${state}, India`);
    }

    const result = {
      pincode,
      city: district || block || localities[0] || '',
      block,
      district,
      state,
      localities,
      primaryLocality: block || localities[0] || district,
      coordinates: geo?.coordinates || null,
      source: 'india_post',
    };
    setBoundedCache(PIN_CACHE, pincode, result);
    return result;
  }

  return null;
}

/**
 * Resolves any Indian city/town/locality text via local DB or Nominatim India search.
 */
export async function resolveIndiaPlaceText(text) {
  const clean = String(text || '').trim();
  if (!clean) return null;

  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const exactRegex = new RegExp(`^${escaped}$`, 'i');

  const locDoc = await Locality.findOne({ name: exactRegex, isActive: true }).populate('city').lean();
  if (locDoc) {
    return {
      label: `${locDoc.name}, ${locDoc.city?.name || ''}`,
      city: locDoc.city?.name || '',
      locality: locDoc.name,
      state: locDoc.city?.state || '',
      pincode: locDoc.pincode || '',
      coordinates: locDoc.center?.coordinates || null,
      source: 'local_locality',
    };
  }

  const cityDoc = await City.findOne({ name: exactRegex, isActive: true }).lean();
  if (cityDoc) {
    return {
      label: `${cityDoc.name}, ${cityDoc.state}`,
      city: cityDoc.name,
      locality: '',
      state: cityDoc.state,
      pincode: '',
      coordinates: cityDoc.center?.coordinates || null,
      source: 'local_city',
    };
  }

  // Fallback to India-wide Nominatim geocoding
  const geo = await geocodeIndiaNominatim(`${clean}, India`);
  if (geo) {
    const parts = geo.displayName.split(',').map((s) => s.trim());
    return {
      label: parts.slice(0, 3).join(', '),
      city: parts[0] || clean,
      locality: parts[0] || clean,
      state: parts.length >= 2 ? parts[parts.length - 2] : '',
      pincode: '',
      coordinates: geo.coordinates,
      source: 'nominatim_india',
    };
  }

  return null;
}

/**
 * Autocomplete suggestions across seeded cities/localities + India Post PIN + Nominatim India places.
 */
export async function suggestIndiaLocations(rawQuery) {
  const q = String(rawQuery || '').trim();
  if (!q) return [];

  const cacheKey = q.toLowerCase();
  const cached = getBoundedCache(SUGGEST_CACHE, cacheKey, 1000 * 60 * 30);
  if (cached) return cached;

  const suggestions = [];

  // 1. If 6-digit PIN code
  if (/^[1-9][0-9]{5}$/.test(q)) {
    const pinInfo = await lookupIndiaPincode(q);
    if (pinInfo) {
      suggestions.push({
        type: 'pincode',
        label: `${pinInfo.primaryLocality}, ${pinInfo.district}${
          pinInfo.state ? `, ${pinInfo.state}` : ''
        } (${q})`,
        pincode: q,
        city: pinInfo.city || pinInfo.district,
        locality: pinInfo.primaryLocality,
        state: pinInfo.state,
        coordinates: pinInfo.coordinates,
      });
    }
    setBoundedCache(SUGGEST_CACHE, cacheKey, suggestions);
    return suggestions;
  }

  // 2. Local DB partial matches
  const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const [cities, localities] = await Promise.all([
    City.find({ isActive: true, $or: [{ name: rx }, { nameHi: rx }] })
      .limit(4)
      .lean(),
    Locality.find({ isActive: true, $or: [{ name: rx }, { pincode: rx }] })
      .populate('city', 'name state')
      .limit(5)
      .lean(),
  ]);

  for (const loc of localities) {
    suggestions.push({
      type: 'locality',
      label: `${loc.name}, ${loc.city?.name || ''} (${loc.pincode})`,
      city: loc.city?.name || '',
      locality: loc.name,
      pincode: loc.pincode,
      state: loc.city?.state || '',
      coordinates: loc.center?.coordinates || null,
    });
  }
  for (const c of cities) {
    suggestions.push({
      type: 'city',
      label: `${c.name}, ${c.state}`,
      city: c.name,
      locality: '',
      pincode: '',
      state: c.state,
      coordinates: c.center?.coordinates || null,
    });
  }

  // 3. Live India-wide places via OSM Nominatim when query >= 3 chars
  if (q.length >= 3 && suggestions.length < 6) {
    const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&addressdetails=1&limit=6&q=${encodeURIComponent(
      q
    )}`;
    const remote = await fetchJsonWithTimeout(url, 4000);
    if (Array.isArray(remote)) {
      const seenLabels = new Set(suggestions.map((s) => s.label.toLowerCase()));
      for (const item of remote) {
        const addr = item.address || {};
        const name =
          addr.city ||
          addr.town ||
          addr.village ||
          addr.suburb ||
          addr.county ||
          addr.state_district ||
          item.name;
        const state = addr.state || '';
        const postcode = addr.postcode && /^[1-9][0-9]{5}$/.test(addr.postcode) ? addr.postcode : '';
        if (!name) continue;
        const label = [name, addr.state_district && addr.state_district !== name ? addr.state_district : '', state]
          .filter(Boolean)
          .join(', ');
        if (seenLabels.has(label.toLowerCase())) continue;
        seenLabels.add(label.toLowerCase());
        suggestions.push({
          type: 'india_place',
          label: postcode ? `${label} (${postcode})` : label,
          city: addr.city || addr.town || addr.state_district || name,
          locality: addr.suburb || addr.village || name,
          pincode: postcode,
          state,
          coordinates: [Number(item.lon), Number(item.lat)],
        });
      }
    }
  }

  setBoundedCache(SUGGEST_CACHE, cacheKey, suggestions);
  return suggestions;
}
