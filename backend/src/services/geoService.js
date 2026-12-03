import { City, Locality, PlatformSetting, Worker } from '../models/index.js';
import { lookupIndiaPincode, resolveIndiaPlaceText } from './indiaLocationService.js';

const DEFAULT_RADII_STEPS = [2, 3, 5, 10];
const DEFAULT_MIN_RESULTS = 3;

/**
 * Resolves geographic center [lng, lat] from GPS coordinates, India-wide PIN code, locality, or any Indian city/town.
 */
export async function resolveSearchLocation({ lat, lng, city, locality, pincode }) {
  const parsedLat = lat !== undefined && lat !== '' ? Number(lat) : null;
  const parsedLng = lng !== undefined && lng !== '' ? Number(lng) : null;

  if (
    parsedLat !== null &&
    parsedLng !== null &&
    !Number.isNaN(parsedLat) &&
    !Number.isNaN(parsedLng) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLng >= -180 &&
    parsedLng <= 180
  ) {
    return {
      coordinates: [parsedLng, parsedLat],
      label: locality || city || pincode || 'Current Location',
      resolvedBy: 'coordinates',
      cityName: city || '',
      localityName: locality || '',
      pincode: pincode || '',
    };
  }

  // 1. PIN code takes strict priority — never fall back to an unrelated city if PIN was provided
  if (pincode && /^[1-9][0-9]{5}$/.test(String(pincode).trim())) {
    const cleanPin = String(pincode).trim();
    const pinInfo = await lookupIndiaPincode(cleanPin);
    if (pinInfo) {
      const labelCity = pinInfo.district || pinInfo.city;
      const label = [
        pinInfo.primaryLocality,
        labelCity && labelCity !== pinInfo.primaryLocality ? labelCity : '',
        pinInfo.state || '',
      ]
        .filter(Boolean)
        .join(', ');
      return {
        coordinates: pinInfo.coordinates || null,
        label: `${label || cleanPin} (${cleanPin})`,
        resolvedBy: pinInfo.source || 'pincode',
        cityName: pinInfo.city || pinInfo.district || '',
        localityName: pinInfo.primaryLocality || '',
        state: pinInfo.state || '',
        pincode: cleanPin,
      };
    }
    return {
      coordinates: null,
      label: `PIN ${cleanPin}`,
      resolvedBy: 'pincode_unmapped',
      cityName: '',
      localityName: '',
      pincode: cleanPin,
    };
  }

  // 2. Manual Locality / Town / City search across India
  if (locality) {
    const cleanLocality = String(locality).trim();
    const combinedQuery =
      city && !cleanLocality.toLowerCase().includes(String(city).trim().toLowerCase())
        ? `${cleanLocality}, ${String(city).trim()}`
        : cleanLocality;

    const escaped = cleanLocality.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`^${escaped}$`, 'i');
    const locDoc = await Locality.findOne({ name: regex, isActive: true }).populate('city');
    if (locDoc && (!city || locDoc.city?.name.toLowerCase() === String(city).trim().toLowerCase())) {
      return {
        coordinates: locDoc.center.coordinates,
        label: `${locDoc.name}, ${locDoc.city?.name || ''}`,
        resolvedBy: 'locality',
        cityName: locDoc.city?.name || '',
        localityName: locDoc.name,
        pincode: locDoc.pincode,
      };
    }

    const place = await resolveIndiaPlaceText(combinedQuery);
    if (place) {
      return {
        coordinates: place.coordinates || null,
        label: place.label,
        resolvedBy: place.source,
        cityName: place.city,
        localityName: place.locality,
        state: place.state || '',
        pincode: place.pincode || '',
      };
    }
  }

  // 3. Explicit City name across India
  if (city) {
    const cleanCity = String(city).trim();
    const escaped = cleanCity.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const cityDoc = await City.findOne({ name: new RegExp(`^${escaped}$`, 'i'), isActive: true });
    if (cityDoc) {
      return {
        coordinates: cityDoc.center.coordinates,
        label: `${cityDoc.name}, ${cityDoc.state}`,
        resolvedBy: 'city',
        cityName: cityDoc.name,
        localityName: '',
        state: cityDoc.state,
        pincode: '',
      };
    }

    const place = await resolveIndiaPlaceText(cleanCity);
    if (place) {
      return {
        coordinates: place.coordinates || null,
        label: place.label,
        resolvedBy: place.source,
        cityName: place.city,
        localityName: place.locality,
        state: place.state || '',
        pincode: place.pincode || '',
      };
    }
  }

  return null;
}

function buildMatchFilter({
  categorySlug,
  minExperience,
  verifiedOnly,
  availability,
  maxPrice,
}) {
  const match = {
    approvalStatus: 'approved',
    listingStatus: 'active',
  };

  if (categorySlug) {
    match['skills.categorySlug'] = String(categorySlug).toLowerCase().trim();
  }
  if (minExperience !== undefined && minExperience !== '' && !Number.isNaN(Number(minExperience))) {
    match.experienceYears = { $gte: Number(minExperience) };
  }
  if (verifiedOnly === 'true' || verifiedOnly === true) {
    match.$or = [
      { 'verification.phoneVerified': true },
      { 'verification.identityChecked': true },
      { 'verification.skillDocChecked': true },
    ];
  }
  if (availability && ['available', 'busy', 'unavailable'].includes(availability)) {
    match.availabilityStatus = availability;
  }
  if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
    match['pricing.amount'] = { $lte: Number(maxPrice), $ne: null };
  }

  return match;
}

function sortWorkers(workersWithDistance, { categorySlug, sortBy }) {
  const availabilityWeight = {
    available: 0,
    unknown: 1,
    busy: 2,
    unavailable: 3,
  };

  const verificationScore = (w) =>
    (w.verification?.adminApproved ? 1 : 0) +
    (w.verification?.phoneVerified ? 1 : 0) +
    (w.verification?.identityChecked ? 2 : 0) +
    (w.verification?.skillDocChecked ? 2 : 0);

  return [...workersWithDistance].sort((a, b) => {
    if (sortBy === 'distance') {
      return a._distanceKm - b._distanceKm;
    }
    if (sortBy === 'experience') {
      return (b.experienceYears ?? -1) - (a.experienceYears ?? -1) || a._distanceKm - b._distanceKm;
    }
    if (sortBy === 'price') {
      const pa = a.pricing?.amount ?? Number.MAX_SAFE_INTEGER;
      const pb = b.pricing?.amount ?? Number.MAX_SAFE_INTEGER;
      return pa - pb || a._distanceKm - b._distanceKm;
    }

    // Default relevance ranking:
    // 1. Primary category match
    if (categorySlug) {
      const aPrimary = a.skills?.some((s) => s.categorySlug === categorySlug && s.isPrimary) ? 0 : 1;
      const bPrimary = b.skills?.some((s) => s.categorySlug === categorySlug && s.isPrimary) ? 0 : 1;
      if (aPrimary !== bPrimary) return aPrimary - bPrimary;
    }
    // 2. Availability
    const availDiff =
      (availabilityWeight[a.availabilityStatus] ?? 1) -
      (availabilityWeight[b.availabilityStatus] ?? 1);
    if (availDiff !== 0) return availDiff;

    // 3. Distance (bucketed to 0.5km bands so very close verified workers rank sensibly)
    const distDiff = a._distanceKm - b._distanceKm;
    if (Math.abs(distDiff) > 0.5) return distDiff;

    // 4. Earned verification score
    const verDiff = verificationScore(b) - verificationScore(a);
    if (verDiff !== 0) return verDiff;

    // 5. Genuine moderated feedback (only if reviewed)
    const revA = a.ratingSummary?.count > 0 ? a.ratingSummary.average : 0;
    const revB = b.ratingSummary?.count > 0 ? b.ratingSummary.average : 0;
    return revB - revA || distDiff;
  });
}

async function queryWithinRadius(coordinates, radiusKm, matchQuery, limit = 60) {
  const docs = await Worker.aggregate([
    {
      $geoNear: {
        near: { type: 'Point', coordinates },
        distanceField: 'distanceMeters',
        maxDistance: radiusKm * 1000,
        spherical: true,
        query: matchQuery,
      },
    },
    { $limit: limit },
  ]);

  return docs.map((d) => {
    const model = Worker.hydrate(d);
    model._distanceKm = (d.distanceMeters || 0) / 1000;
    return model;
  });
}

/**
 * Performs MongoDB 2dsphere search with automatic radius expansion: 2km -> 3km -> 5km -> 10km.
 */
export async function searchNearbyWorkers(params) {
  const {
    categorySlug = '',
    lat,
    lng,
    city,
    locality,
    pincode,
    radiusKm,
    autoExpand = true,
    minExperience,
    verifiedOnly,
    availability,
    maxPrice,
    sortBy = 'relevance',
  } = params;

  const settings = await PlatformSetting.findOne({ key: 'global' }).lean();
  const radiiSteps =
    settings?.defaultRadiiKm?.length > 0 ? settings.defaultRadiiKm : DEFAULT_RADII_STEPS;
  const minResults = settings?.minResultsBeforeExpand || DEFAULT_MIN_RESULTS;

  const resolvedLocation = await resolveSearchLocation({ lat, lng, city, locality, pincode });
  const matchQuery = buildMatchFilter({
    categorySlug,
    minExperience,
    verifiedOnly,
    availability,
    maxPrice,
  });

  // If no coordinates could be resolved (e.g. offline geocoder), fallback cleanly using resolved city/locality/pincode text
  if (!resolvedLocation || !resolvedLocation.coordinates) {
    if (pincode) {
      matchQuery.pincode = String(pincode).trim();
    } else {
      if (resolvedLocation?.cityName || city) {
        matchQuery.city = new RegExp(String(resolvedLocation?.cityName || city).trim(), 'i');
      }
      if (locality) matchQuery.locality = new RegExp(String(locality).trim(), 'i');
    }

    const fallbackDocs = await Worker.find(matchQuery).limit(50);
    const wrapped = fallbackDocs.map((w) => {
      w._distanceKm = null;
      return w;
    });
    return {
      workers: wrapped.map((w) => w.toPublicJSON(null)),
      resolvedLocation: resolvedLocation || null,
      searchedRadiusKm: null,
      expansionPath: [],
      isExpanded: false,
      suggestedNextRadiusKm: null,
      fallbackTextSearch: true,
    };
  }

  const manualRadius = radiusKm !== undefined && radiusKm !== '' ? Number(radiusKm) : null;
  let results = [];
  const expansionPath = [];
  let searchedRadiusKm = manualRadius || radiiSteps[0];

  if (manualRadius && !autoExpand) {
    expansionPath.push(manualRadius);
    results = await queryWithinRadius(resolvedLocation.coordinates, manualRadius, matchQuery);
    searchedRadiusKm = manualRadius;
  } else {
    const stepsToTry = manualRadius
      ? radiiSteps.filter((r) => r >= manualRadius)
      : radiiSteps;
    const effectiveSteps = stepsToTry.length > 0 ? stepsToTry : [manualRadius || 10];

    for (const stepKm of effectiveSteps) {
      expansionPath.push(stepKm);
      searchedRadiusKm = stepKm;
      results = await queryWithinRadius(resolvedLocation.coordinates, stepKm, matchQuery);
      if (results.length >= minResults || stepKm === effectiveSteps[effectiveSteps.length - 1]) {
        break;
      }
    }
  }

  const sorted = sortWorkers(results, { categorySlug, sortBy });
  const nextStep = radiiSteps.find((r) => r > searchedRadiusKm) || (searchedRadiusKm < 25 ? 25 : null);

  return {
    workers: sorted.map((w) => w.toPublicJSON(w._distanceKm)),
    resolvedLocation,
    searchedRadiusKm,
    expansionPath,
    isExpanded: expansionPath.length > 1,
    suggestedNextRadiusKm: nextStep,
    fallbackTextSearch: false,
  };
}
