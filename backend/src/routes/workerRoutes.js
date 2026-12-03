import { Router } from 'express';
import { z } from 'zod';
import {
  attachOptionalCustomer,
  requireWorker,
  setRoleCookie,
  clearRoleCookie,
  signRoleToken,
} from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { otpLimiter, publicWriteLimiter } from '../middleware/rateLimiters.js';
import {
  Category,
  City,
  ContactClickAnalytics,
  Locality,
  PlatformSetting,
  Review,
  SearchAnalytics,
  Worker,
} from '../models/index.js';
import { searchNearbyWorkers } from '../services/geoService.js';
import { lookupIndiaPincode, resolveIndiaPlaceText } from '../services/indiaLocationService.js';
import { requestOtp, verifyOtp } from '../services/otpService.js';
import { normalizePhone } from '../utils/phone.js';

const router = Router();

async function resolveCoordinatesForWorker({ coordinates, city, locality, pincode }) {
  if (
    Array.isArray(coordinates) &&
    coordinates.length === 2 &&
    Number.isFinite(Number(coordinates[0])) &&
    Number.isFinite(Number(coordinates[1])) &&
    !(Number(coordinates[0]) === 0 && Number(coordinates[1]) === 0)
  ) {
    return { coords: [Number(coordinates[0]), Number(coordinates[1])], cityDoc: null, locDoc: null };
  }

  let locDoc = null;
  if (pincode) {
    locDoc = await Locality.findOne({ pincode: String(pincode).trim() }).populate('city');
  }
  if (!locDoc && locality) {
    locDoc = await Locality.findOne({
      name: new RegExp(`^${String(locality).trim()}$`, 'i'),
    }).populate('city');
  }
  if (locDoc) {
    return {
      coords: locDoc.center.coordinates,
      cityDoc: locDoc.city || null,
      locDoc,
    };
  }

  if (city) {
    const cityDoc = await City.findOne({ name: new RegExp(`^${String(city).trim()}$`, 'i') });
    if (cityDoc) {
      return { coords: cityDoc.center.coordinates, cityDoc, locDoc: null };
    }
  }

  // India-wide PIN code resolution (e.g. Tier-2/3 towns via India Post + OSM Nominatim)
  if (pincode && /^[1-9][0-9]{5}$/.test(String(pincode).trim())) {
    const pinInfo = await lookupIndiaPincode(pincode);
    if (pinInfo?.coordinates) {
      return { coords: pinInfo.coordinates, cityDoc: null, locDoc: null };
    }
  }

  // India-wide City / Locality text geocoding
  const placeQuery = [locality, city].filter(Boolean).join(', ');
  if (placeQuery) {
    const place = await resolveIndiaPlaceText(placeQuery);
    if (place?.coordinates) {
      return { coords: place.coordinates, cityDoc: null, locDoc: null };
    }
  }

  // Final fallback if external geocoder is offline
  const firstLaunchCity = await City.findOne({ isLaunchRegion: true });
  return {
    coords: firstLaunchCity?.center?.coordinates || [75.8577, 22.7196],
    cityDoc: null,
    locDoc: null,
  };
}

async function resolveSkillEntries(skillSlugs) {
  const uniqueSlugs = [...new Set(skillSlugs.map((s) => String(s).toLowerCase().trim()))];
  const categories = await Category.find({ slug: { $in: uniqueSlugs }, isActive: true }).lean();
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));

  return uniqueSlugs
    .map((slug, index) => {
      const cat = catBySlug.get(slug);
      if (!cat) return null;
      return {
        category: cat._id,
        categorySlug: cat.slug,
        categoryName: cat.name,
        categoryNameHi: cat.nameHi || '',
        isPrimary: index === 0,
      };
    })
    .filter(Boolean);
}

// ---------------------------------------------------------------------------
// PUBLIC GEOSPATIAL DISCOVERY
// ---------------------------------------------------------------------------
router.get('/search', attachOptionalCustomer, async (req, res, next) => {
  try {
    const {
      category = '',
      lat,
      lng,
      city = '',
      locality = '',
      pincode = '',
      radiusKm,
      autoExpand = 'true',
      minExperience,
      verifiedOnly,
      availability,
      maxPrice,
      sortBy = 'relevance',
    } = req.query;

    const searchResult = await searchNearbyWorkers({
      categorySlug: category,
      lat,
      lng,
      city,
      locality,
      pincode,
      radiusKm,
      autoExpand: autoExpand !== 'false',
      minExperience,
      verifiedOnly,
      availability,
      maxPrice,
      sortBy,
    });

    const catDoc = category
      ? await Category.findOne({ slug: String(category).toLowerCase().trim() }).lean()
      : null;

    // Log search analytics (non-blocking)
    SearchAnalytics.create({
      category: catDoc?._id || null,
      categorySlug: String(category).toLowerCase().trim(),
      city: searchResult.resolvedLocation?.cityName || String(city),
      locality: searchResult.resolvedLocation?.localityName || String(locality),
      pincode: searchResult.resolvedLocation?.pincode || String(pincode),
      coordinates: {
        type: 'Point',
        coordinates: searchResult.resolvedLocation?.coordinates || [0, 0],
      },
      initialRadiusKm: radiusKm ? Number(radiusKm) : 2,
      resolvedRadiusKm: searchResult.searchedRadiusKm || 0,
      resultCount: searchResult.workers.length,
      customer: req.customer?._id || null,
      deviceType: /mobile/i.test(req.headers['user-agent'] || '') ? 'mobile' : 'desktop',
    }).catch(() => {});

    // Save into customer's searchHistory if authenticated
    if (req.customer) {
      req.customer.searchHistory.unshift({
        categorySlug: String(category).toLowerCase().trim(),
        categoryName: catDoc?.name || (category ? String(category) : 'All Services'),
        locationLabel:
          searchResult.resolvedLocation?.label ||
          [locality, city, pincode].filter(Boolean).join(', ') ||
          'Nearby',
        pincode: searchResult.resolvedLocation?.pincode || String(pincode),
        radiusKm: searchResult.searchedRadiusKm || 5,
        lat: searchResult.resolvedLocation?.coordinates?.[1] ?? null,
        lng: searchResult.resolvedLocation?.coordinates?.[0] ?? null,
        resultCount: searchResult.workers.length,
      });
      req.customer.searchHistory = req.customer.searchHistory.slice(0, 20);
      req.customer.save().catch(() => {});
    }

    res.json({
      ...searchResult,
      category: catDoc,
      totalMatches: searchResult.workers.length,
    });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// WORKER OTP REQUEST & LOGIN (Self-Service Management)
// ---------------------------------------------------------------------------
const otpReqSchema = z.object({
  phone: z.string().min(10).max(20),
  purpose: z.enum(['worker_register', 'worker_auth']).default('worker_register'),
});

router.post('/otp/request', otpLimiter, validateBody(otpReqSchema), async (req, res, next) => {
  try {
    const result = await requestOtp({
      rawPhone: req.validated.phone,
      purpose: req.validated.purpose,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

const workerLoginSchema = z.object({
  phone: z.string().min(10).max(20),
  otpCode: z.string().length(6, 'Enter 6-digit OTP'),
});

router.post('/login', otpLimiter, validateBody(workerLoginSchema), async (req, res, next) => {
  try {
    const { phone } = await verifyOtp({
      rawPhone: req.validated.phone,
      purpose: 'worker_auth',
      code: req.validated.otpCode,
    });

    const worker = await Worker.findOne({ phone });
    if (!worker) {
      return res.status(404).json({
        error: 'No worker listing found for this mobile number. Please register first.',
      });
    }

    if (!worker.verification.phoneVerified) {
      worker.verification.phoneVerified = true;
      await worker.save();
    }

    const token = signRoleToken({ id: worker._id, phone: worker.phone }, 'worker');
    setRoleCookie(res, 'worker', token);
    return res.json({
      worker,
      token,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', (_req, res) => {
  clearRoleCookie(res, 'worker');
  res.json({ message: 'Logged out of worker session.' });
});

// ---------------------------------------------------------------------------
// WORKER REGISTRATION (Method A Basic + Optional Method C Advanced)
// ---------------------------------------------------------------------------
const registerWorkerSchema = z.object({
  phone: z.string().min(10, 'Mobile number is required').max(20),
  whatsappNumber: z.string().max(20).optional().default(''),
  name: z.string().max(100).optional().default(''),
  skillSlugs: z.array(z.string()).min(1, 'Select at least one service skill'),
  city: z.string().min(2, 'City is required').max(80),
  locality: z.string().min(2, 'Locality or area is required').max(120),
  pincode: z
    .string()
    .regex(/^[1-9][0-9]{5}$/, 'PIN code must be 6 digits')
    .optional()
    .or(z.literal('')),
  coordinates: z.array(z.number()).length(2).optional(),
  serviceRadiusKm: z.number().min(1).max(100).optional().default(5),
  phoneDisplayConsent: z.literal(true, {
    errorMap: () => ({
      message: 'Explicit consent is required before your phone number can be listed publicly.',
    }),
  }),
  otpCode: z.string().optional().default(''),
  registrationTier: z.enum(['basic', 'advanced']).optional().default('basic'),
  // Optional advanced fields
  experienceYears: z.number().min(0).max(70).nullable().optional(),
  workingHours: z.string().max(120).optional().default(''),
  bio: z.string().max(800).optional().default(''),
  languages: z.array(z.string()).optional().default([]),
  pricing: z
    .object({
      pricingType: z
        .enum(['not_provided', 'visit_charge', 'starting_price', 'hourly', 'fixed', 'quotation'])
        .default('not_provided'),
      amount: z.number().min(0).nullable().optional(),
      labourNote: z.string().max(200).optional().default(''),
      materialSeparateNote: z.string().max(200).optional().default(''),
    })
    .optional(),
});

router.post('/register', publicWriteLimiter, validateBody(registerWorkerSchema), async (req, res, next) => {
  try {
    const data = req.validated;
    const normalizedPhone = normalizePhone(data.phone);
    if (!normalizedPhone) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
    }

    const existing = await Worker.findOne({ phone: normalizedPhone });
    if (existing) {
      return res.status(409).json({
        error: 'This mobile number is already registered on KaamChowk. Use Worker Login to update your skills or location.',
      });
    }

    const skills = await resolveSkillEntries(data.skillSlugs);
    if (skills.length === 0) {
      return res.status(400).json({ error: 'Selected service category is invalid.' });
    }

    let phoneVerified = false;
    if (data.otpCode && data.otpCode.trim().length === 6) {
      await verifyOtp({
        rawPhone: normalizedPhone,
        purpose: 'worker_register',
        code: data.otpCode,
      });
      phoneVerified = true;
    }

    const { coords, cityDoc, locDoc } = await resolveCoordinatesForWorker({
      coordinates: data.coordinates,
      city: data.city,
      locality: data.locality,
      pincode: data.pincode,
    });

    const settings = await PlatformSetting.findOne({ key: 'global' }).lean();
    const autoApprove = settings?.autoApproveSelfRegistrations === true;

    const normalizedWhatsapp = data.whatsappNumber
      ? normalizePhone(data.whatsappNumber) || normalizedPhone
      : normalizedPhone;

    const worker = await Worker.create({
      name: data.name || '',
      phone: normalizedPhone,
      whatsappNumber: normalizedWhatsapp,
      phoneDisplayConsent: true,
      consentRecordedAt: new Date(),
      skills,
      experienceYears: data.experienceYears ?? null,
      location: { type: 'Point', coordinates: coords },
      city: cityDoc?.name || data.city,
      cityId: cityDoc?._id || null,
      locality: locDoc?.name || data.locality,
      localityId: locDoc?._id || null,
      pincode: data.pincode || locDoc?.pincode || '',
      serviceRadiusKm: data.serviceRadiusKm || 5,
      registrationSource: 'self',
      registrationTier: data.registrationTier || 'basic',
      listingStatus: 'active',
      approvalStatus: autoApprove ? 'approved' : 'pending',
      verification: {
        phoneVerified,
        identityChecked: false,
        skillDocChecked: false,
        adminApproved: autoApprove,
        verifiedAt: autoApprove ? new Date() : null,
      },
      availabilityStatus: 'available',
      lastAvailabilityConfirmation: new Date(),
      pricing: data.pricing || { pricingType: 'not_provided', amount: null },
      workingHours: data.workingHours || '',
      bio: data.bio || '',
      languages: data.languages || [],
      isDemoData: false,
    });

    const token = signRoleToken({ id: worker._id, phone: worker.phone }, 'worker');
    setRoleCookie(res, 'worker', token);

    return res.status(201).json({
      message: autoApprove
        ? 'Worker listing published on KaamChowk.'
        : 'Listing submitted! Our verification team will review and approve it shortly.',
      worker,
      token,
      approvalStatus: worker.approvalStatus,
    });
  } catch (err) {
    return next(err);
  }
});

// ---------------------------------------------------------------------------
// AUTHENTICATED WORKER SELF-MANAGEMENT
// ---------------------------------------------------------------------------
router.get('/me/profile', requireWorker, async (req, res) => {
  res.json({ worker: req.worker });
});

const updateSelfSchema = z.object({
  name: z.string().max(100).optional(),
  whatsappNumber: z.string().max(20).optional().or(z.literal('')),
  phoneDisplayConsent: z.boolean().optional(),
  skillSlugs: z.array(z.string()).min(1).optional(),
  city: z.string().min(2).max(80).optional(),
  locality: z.string().min(2).max(120).optional(),
  pincode: z.string().regex(/^[1-9][0-9]{5}$/).optional().or(z.literal('')),
  coordinates: z.array(z.number()).length(2).optional(),
  serviceRadiusKm: z.number().min(1).max(100).optional(),
  availabilityStatus: z.enum(['available', 'busy', 'unavailable', 'unknown']).optional(),
  experienceYears: z.number().min(0).max(70).nullable().optional(),
  workingHours: z.string().max(120).optional(),
  bio: z.string().max(800).optional(),
  languages: z.array(z.string()).optional(),
  pricing: z
    .object({
      pricingType: z.enum([
        'not_provided',
        'visit_charge',
        'starting_price',
        'hourly',
        'fixed',
        'quotation',
      ]),
      amount: z.number().min(0).nullable().optional(),
      labourNote: z.string().max(200).optional().default(''),
      materialSeparateNote: z.string().max(200).optional().default(''),
    })
    .optional(),
});

router.patch('/me/profile', requireWorker, validateBody(updateSelfSchema), async (req, res, next) => {
  try {
    const data = req.validated;
    const worker = req.worker;

    if (data.name !== undefined) worker.name = data.name;
    if (data.whatsappNumber !== undefined) {
      worker.whatsappNumber = data.whatsappNumber ? normalizePhone(data.whatsappNumber) || worker.phone : '';
    }
    if (data.phoneDisplayConsent !== undefined) {
      worker.phoneDisplayConsent = data.phoneDisplayConsent;
      worker.consentRecordedAt = new Date();
    }
    if (data.skillSlugs) {
      const skills = await resolveSkillEntries(data.skillSlugs);
      if (skills.length > 0) worker.skills = skills;
    }
    if (data.city || data.locality || data.pincode || data.coordinates) {
      const nextCity = data.city || worker.city;
      const nextLocality = data.locality || worker.locality;
      const nextPin = data.pincode !== undefined ? data.pincode : worker.pincode;
      const { coords, cityDoc, locDoc } = await resolveCoordinatesForWorker({
        coordinates: data.coordinates,
        city: nextCity,
        locality: nextLocality,
        pincode: nextPin,
      });
      worker.city = cityDoc?.name || nextCity;
      worker.cityId = cityDoc?._id || worker.cityId;
      worker.locality = locDoc?.name || nextLocality;
      worker.localityId = locDoc?._id || worker.localityId;
      worker.pincode = nextPin || locDoc?.pincode || '';
      worker.location = { type: 'Point', coordinates: coords };
    }
    if (data.serviceRadiusKm !== undefined) worker.serviceRadiusKm = data.serviceRadiusKm;
    if (data.availabilityStatus !== undefined) {
      worker.availabilityStatus = data.availabilityStatus;
      worker.lastAvailabilityConfirmation = new Date();
    }
    if (data.experienceYears !== undefined) worker.experienceYears = data.experienceYears;
    if (data.workingHours !== undefined) worker.workingHours = data.workingHours;
    if (data.bio !== undefined) worker.bio = data.bio;
    if (data.languages !== undefined) worker.languages = data.languages;
    if (data.pricing !== undefined) worker.pricing = data.pricing;

    if (worker.experienceYears !== null || worker.bio || worker.workingHours) {
      worker.registrationTier = 'advanced';
    }

    await worker.save();
    res.json({ worker, message: 'Worker profile updated successfully.' });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// PUBLIC WORKER PROFILE & CLICK TRACKING
// ---------------------------------------------------------------------------
router.get('/:id', attachOptionalCustomer, async (req, res, next) => {
  try {
    const worker = await Worker.findOne({
      _id: req.params.id,
      approvalStatus: 'approved',
      listingStatus: 'active',
    });
    if (!worker) {
      return res.status(404).json({ error: 'Worker profile not found or currently unavailable.' });
    }

    // Increment view counter & log event
    Worker.updateOne({ _id: worker._id }, { $inc: { 'stats.profileViews': 1 } }).catch(() => {});
    ContactClickAnalytics.create({
      worker: worker._id,
      customer: req.customer?._id || null,
      actionType: 'profile_view',
      categorySlug: worker.skills?.[0]?.categorySlug || '',
      sourcePage: 'profile',
    }).catch(() => {});

    if (req.customer) {
      const filtered = req.customer.recentlyViewed.filter(
        (item) => String(item.worker) !== String(worker._id)
      );
      filtered.unshift({ worker: worker._id, viewedAt: new Date() });
      req.customer.recentlyViewed = filtered.slice(0, 20);
      req.customer.save().catch(() => {});
    }

    const reviews = await Review.find({
      worker: worker._id,
      moderationStatus: 'approved',
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    return res.json({
      worker: worker.toPublicJSON(null),
      reviews,
    });
  } catch (err) {
    return next(err);
  }
});

const trackClickSchema = z.object({
  actionType: z.enum(['call_click', 'whatsapp_click', 'profile_view']),
  categorySlug: z.string().optional().default(''),
  searchRadiusKm: z.number().nullable().optional(),
  sourcePage: z.string().optional().default('search'),
});

router.post(
  '/:id/track-click',
  attachOptionalCustomer,
  validateBody(trackClickSchema),
  async (req, res, next) => {
    try {
      const worker = await Worker.findOne({
        _id: req.params.id,
        approvalStatus: 'approved',
        listingStatus: 'active',
      });
      if (!worker) return res.status(404).json({ error: 'Worker not found.' });

      const { actionType, categorySlug, searchRadiusKm, sourcePage } = req.validated;

      const incField =
        actionType === 'call_click'
          ? { 'stats.phoneClicks': 1 }
          : actionType === 'whatsapp_click'
            ? { 'stats.whatsappClicks': 1 }
            : { 'stats.profileViews': 1 };

      await Promise.all([
        Worker.updateOne({ _id: worker._id }, { $inc: incField }),
        ContactClickAnalytics.create({
          worker: worker._id,
          customer: req.customer?._id || null,
          actionType,
          categorySlug,
          searchRadiusKm: searchRadiusKm ?? null,
          sourcePage,
        }),
      ]);

      return res.json({ tracked: true });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
