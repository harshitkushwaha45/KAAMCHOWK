import { Router } from 'express';
import { z } from 'zod';
import {
  clearRoleCookie,
  requireAdmin,
  setRoleCookie,
  signRoleToken,
} from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { adminAuthLimiter } from '../middleware/rateLimiters.js';
import {
  Admin,
  AuditLog,
  BusinessProfile,
  Category,
  City,
  ContactClickAnalytics,
  ContactMessage,
  Customer,
  Locality,
  ManufacturerRFQ,
  PlatformSetting,
  ProjectRequest,
  Report,
  Review,
  SearchAnalytics,
  Subcategory,
  Worker,
} from '../models/index.js';
import { recordAuditLog } from '../services/auditService.js';
import { lookupIndiaPincode, resolveIndiaPlaceText } from '../services/indiaLocationService.js';
import { normalizePhone } from '../utils/phone.js';

const router = Router();

const slugify = (str) =>
  str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

// ---------------------------------------------------------------------------
// ADMIN AUTHENTICATION
// ---------------------------------------------------------------------------
const adminLoginSchema = z.object({
  email: z.string().email('Valid admin email required'),
  password: z.string().min(6, 'Password required'),
});

router.post('/login', adminAuthLimiter, validateBody(adminLoginSchema), async (req, res, next) => {
  try {
    const email = req.validated.email.toLowerCase().trim();
    const admin = await Admin.findOne({ email }).select('+passwordHash');
    if (!admin || !admin.isActive) {
      return res.status(401).json({ error: 'Invalid admin credentials.' });
    }
    const valid = await admin.verifyPassword(req.validated.password);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid admin credentials.' });
    }
    admin.lastLoginAt = new Date();
    await admin.save();

    const token = signRoleToken({ id: admin._id, email: admin.email, adminRole: admin.role }, 'admin');
    setRoleCookie(res, 'admin', token);

    await recordAuditLog({
      actorType: 'admin',
      actorId: admin._id,
      actorEmail: admin.email,
      action: 'ADMIN_LOGIN',
      changesSummary: 'Admin logged in',
      req,
    });

    return res.json({
      admin: { id: admin._id, name: admin.name, email: admin.email, role: admin.role },
      token,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', requireAdmin, async (req, res) => {
  clearRoleCookie(res, 'admin');
  await recordAuditLog({
    actorType: 'admin',
    actorId: req.admin._id,
    actorEmail: req.admin.email,
    action: 'ADMIN_LOGOUT',
    req,
  });
  res.json({ message: 'Admin logged out.' });
});

router.get('/me', requireAdmin, (req, res) => {
  res.json({
    admin: {
      id: req.admin._id,
      name: req.admin.name,
      email: req.admin.email,
      role: req.admin.role,
    },
  });
});

// All remaining routes require admin authentication
router.use(requireAdmin);

// ---------------------------------------------------------------------------
// ANALYTICS OVERVIEW
// ---------------------------------------------------------------------------
router.get('/analytics/overview', async (_req, res, next) => {
  try {
    const [
      totalCustomers,
      totalWorkers,
      approvedWorkers,
      pendingWorkers,
      rejectedWorkers,
      activeCategories,
      totalSearches,
      openReports,
      pendingReviews,
      clickAgg,
      topSearchCategories,
      cityBreakdown,
      recentSearches,
      recentAuditLogs,
    ] = await Promise.all([
      Customer.countDocuments(),
      Worker.countDocuments(),
      Worker.countDocuments({ approvalStatus: 'approved', listingStatus: 'active' }),
      Worker.countDocuments({ approvalStatus: 'pending' }),
      Worker.countDocuments({ approvalStatus: 'rejected' }),
      Category.countDocuments({ isActive: true }),
      SearchAnalytics.countDocuments(),
      Report.countDocuments({ status: { $in: ['open', 'investigating'] } }),
      Review.countDocuments({ moderationStatus: 'pending' }),
      ContactClickAnalytics.aggregate([
        { $group: { _id: '$actionType', count: { $sum: 1 } } },
      ]),
      SearchAnalytics.aggregate([
        { $match: { categorySlug: { $ne: '' } } },
        { $group: { _id: '$categorySlug', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
      Worker.aggregate([
        { $group: { _id: '$city', total: { $sum: 1 }, approved: { $sum: { $cond: [{ $eq: ['$approvalStatus', 'approved'] }, 1, 0] } } } },
        { $sort: { total: -1 } },
      ]),
      SearchAnalytics.find().sort({ createdAt: -1 }).limit(12).lean(),
      AuditLog.find().sort({ createdAt: -1 }).limit(15).lean(),
    ]);

    const clicks = {
      call_click: 0,
      whatsapp_click: 0,
      profile_view: 0,
    };
    for (const c of clickAgg) {
      clicks[c._id] = c.count;
    }

    res.json({
      kpis: {
        totalCustomers,
        totalWorkers,
        approvedWorkers,
        pendingWorkers,
        rejectedWorkers,
        activeCategories,
        totalSearches,
        openReports,
        pendingReviews,
        profileViews: clicks.profile_view,
        phoneClicks: clicks.call_click,
        whatsappClicks: clicks.whatsapp_click,
      },
      topSearchCategories,
      cityBreakdown,
      recentSearches,
      recentAuditLogs,
    });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// WORKER MANAGEMENT + METHOD B ADMIN-ASSISTED ONBOARDING
// ---------------------------------------------------------------------------
router.get('/workers', async (req, res, next) => {
  try {
    const { status, approvalStatus, city, q, source } = req.query;
    const filter = {};
    if (status) filter.listingStatus = String(status);
    if (approvalStatus) filter.approvalStatus = String(approvalStatus);
    if (city) filter.city = new RegExp(String(city).trim(), 'i');
    if (source) filter.registrationSource = String(source);
    if (q) {
      const rx = new RegExp(String(q).trim(), 'i');
      filter.$or = [{ name: rx }, { phone: rx }, { locality: rx }, { 'skills.categoryName': rx }];
    }

    const workers = await Worker.find(filter)
      .select('+privateNotes +addedByAdmin')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    res.json({ workers });
  } catch (err) {
    next(err);
  }
});

const adminCreateWorkerSchema = z.object({
  phone: z.string().min(10).max(20),
  whatsappNumber: z.string().max(20).optional().default(''),
  name: z.string().max(100).optional().default(''),
  skillSlugs: z.array(z.string()).min(1, 'At least one skill required'),
  city: z.string().min(2).max(80),
  locality: z.string().min(2).max(120),
  pincode: z.string().regex(/^[1-9][0-9]{5}$/).optional().or(z.literal('')),
  coordinates: z.array(z.number()).length(2).optional(),
  serviceRadiusKm: z.number().min(1).max(100).optional().default(5),
  phoneDisplayConsent: z.boolean().default(true),
  registrationSource: z
    .enum(['self', 'admin_assisted', 'field_representative', 'business_partnership'])
    .default('admin_assisted'),
  experienceYears: z.number().min(0).max(70).nullable().optional(),
  approvalStatus: z.enum(['pending', 'approved', 'rejected']).optional().default('approved'),
  verification: z
    .object({
      phoneVerified: z.boolean().default(false),
      identityChecked: z.boolean().default(false),
      skillDocChecked: z.boolean().default(false),
      adminApproved: z.boolean().default(true),
    })
    .optional(),
  availabilityStatus: z.enum(['unknown', 'available', 'busy', 'unavailable']).optional().default('available'),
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
  privateNotes: z.string().max(500).optional().default(''),
  isDemoData: z.boolean().optional().default(false),
});

router.post('/workers', validateBody(adminCreateWorkerSchema), async (req, res, next) => {
  try {
    const data = req.validated;
    const phone = normalizePhone(data.phone);
    if (!phone) return res.status(400).json({ error: 'Valid phone number required.' });

    const categories = await Category.find({ slug: { $in: data.skillSlugs } }).lean();
    if (categories.length === 0) {
      return res.status(400).json({ error: 'Valid skill category required.' });
    }
    const catMap = new Map(categories.map((c) => [c.slug, c]));
    const skills = data.skillSlugs
      .map((slug, idx) => {
        const c = catMap.get(slug);
        if (!c) return null;
        return {
          category: c._id,
          categorySlug: c.slug,
          categoryName: c.name,
          categoryNameHi: c.nameHi || '',
          isPrimary: idx === 0,
        };
      })
      .filter(Boolean);

    let coords = data.coordinates;
    const cityDoc = await City.findOne({ name: new RegExp(`^${data.city.trim()}$`, 'i') });
    const locDoc = await Locality.findOne({
      name: new RegExp(`^${data.locality.trim()}$`, 'i'),
    });
    if (!coords || (coords[0] === 0 && coords[1] === 0)) {
      coords = locDoc?.center?.coordinates || cityDoc?.center?.coordinates;
    }
    if (!coords && data.pincode) {
      const pinInfo = await lookupIndiaPincode(data.pincode);
      if (pinInfo?.coordinates) coords = pinInfo.coordinates;
    }
    if (!coords) {
      const place = await resolveIndiaPlaceText(`${data.locality}, ${data.city}`);
      if (place?.coordinates) coords = place.coordinates;
    }
    if (!coords) {
      coords = [75.8577, 22.7196];
    }

    const ver = data.verification || {
      phoneVerified: false,
      identityChecked: false,
      skillDocChecked: false,
      adminApproved: data.approvalStatus === 'approved',
    };

    const worker = await Worker.create({
      name: data.name || '',
      phone,
      whatsappNumber: data.whatsappNumber ? normalizePhone(data.whatsappNumber) || phone : phone,
      phoneDisplayConsent: Boolean(data.phoneDisplayConsent),
      consentRecordedAt: data.phoneDisplayConsent ? new Date() : null,
      skills,
      experienceYears: data.experienceYears ?? null,
      location: { type: 'Point', coordinates: coords },
      city: cityDoc?.name || data.city,
      cityId: cityDoc?._id || null,
      locality: locDoc?.name || data.locality,
      localityId: locDoc?._id || null,
      pincode: data.pincode || locDoc?.pincode || '',
      serviceRadiusKm: data.serviceRadiusKm || 5,
      registrationSource: data.registrationSource,
      registrationTier: data.experienceYears !== null ? 'advanced' : 'basic',
      listingStatus: 'active',
      approvalStatus: data.approvalStatus,
      verification: {
        ...ver,
        verifiedAt: ver.adminApproved ? new Date() : null,
        verifiedBy: req.admin._id,
      },
      availabilityStatus: data.availabilityStatus,
      lastAvailabilityConfirmation: new Date(),
      pricing: data.pricing || { pricingType: 'not_provided', amount: null },
      privateNotes: data.privateNotes || '',
      addedByAdmin: req.admin._id,
      isDemoData: Boolean(data.isDemoData),
    });

    await recordAuditLog({
      actorType: 'admin',
      actorId: req.admin._id,
      actorEmail: req.admin.email,
      action: 'WORKER_ADMIN_CREATED',
      targetCollection: 'workers',
      targetId: worker._id,
      changesSummary: `Added worker ${phone} (${data.registrationSource}) in ${worker.city}`,
      req,
    });

    return res.status(201).json({ worker });
  } catch (err) {
    return next(err);
  }
});

router.patch('/workers/:id', async (req, res, next) => {
  try {
    const worker = await Worker.findById(req.params.id).select('+privateNotes');
    if (!worker) return res.status(404).json({ error: 'Worker not found.' });

    const {
      name,
      whatsappNumber,
      phoneDisplayConsent,
      skillSlugs,
      city,
      locality,
      pincode,
      coordinates,
      serviceRadiusKm,
      listingStatus,
      availabilityStatus,
      experienceYears,
      pricing,
      privateNotes,
      isSponsored,
    } = req.body;

    if (name !== undefined) worker.name = name;
    if (whatsappNumber !== undefined) worker.whatsappNumber = normalizePhone(whatsappNumber) || '';
    if (phoneDisplayConsent !== undefined) {
      worker.phoneDisplayConsent = Boolean(phoneDisplayConsent);
      worker.consentRecordedAt = new Date();
    }
    if (Array.isArray(skillSlugs) && skillSlugs.length > 0) {
      const categories = await Category.find({ slug: { $in: skillSlugs } }).lean();
      const catMap = new Map(categories.map((c) => [c.slug, c]));
      const nextSkills = skillSlugs
        .map((slug, idx) => {
          const c = catMap.get(slug);
          if (!c) return null;
          return {
            category: c._id,
            categorySlug: c.slug,
            categoryName: c.name,
            categoryNameHi: c.nameHi || '',
            isPrimary: idx === 0,
          };
        })
        .filter(Boolean);
      if (nextSkills.length > 0) worker.skills = nextSkills;
    }
    if (city !== undefined) worker.city = city;
    if (locality !== undefined) worker.locality = locality;
    if (pincode !== undefined) worker.pincode = pincode;
    if (Array.isArray(coordinates) && coordinates.length === 2) {
      worker.location = { type: 'Point', coordinates: [Number(coordinates[0]), Number(coordinates[1])] };
    }
    if (serviceRadiusKm !== undefined) worker.serviceRadiusKm = Number(serviceRadiusKm);
    if (listingStatus !== undefined) worker.listingStatus = listingStatus;
    if (availabilityStatus !== undefined) {
      worker.availabilityStatus = availabilityStatus;
      worker.lastAvailabilityConfirmation = new Date();
    }
    if (experienceYears !== undefined) worker.experienceYears = experienceYears;
    if (pricing !== undefined) worker.pricing = pricing;
    if (privateNotes !== undefined) worker.privateNotes = privateNotes;
    if (isSponsored !== undefined) worker.isSponsored = Boolean(isSponsored);

    await worker.save();
    await recordAuditLog({
      actorType: 'admin',
      actorId: req.admin._id,
      actorEmail: req.admin.email,
      action: 'WORKER_UPDATED',
      targetCollection: 'workers',
      targetId: worker._id,
      changesSummary: `Updated worker ${worker.phone}`,
      req,
    });

    return res.json({ worker });
  } catch (err) {
    return next(err);
  }
});

const approvalSchema = z.object({
  approvalStatus: z.enum(['pending', 'approved', 'rejected']),
  rejectionReason: z.string().max(300).optional().default(''),
});

router.patch('/workers/:id/approval', validateBody(approvalSchema), async (req, res, next) => {
  try {
    const worker = await Worker.findById(req.params.id);
    if (!worker) return res.status(404).json({ error: 'Worker not found.' });

    worker.approvalStatus = req.validated.approvalStatus;
    worker.rejectionReason = req.validated.rejectionReason;
    worker.verification.adminApproved = req.validated.approvalStatus === 'approved';
    worker.verification.verifiedBy = req.admin._id;
    worker.verification.verifiedAt = new Date();

    await worker.save();
    await recordAuditLog({
      actorType: 'admin',
      actorId: req.admin._id,
      actorEmail: req.admin.email,
      action: `WORKER_${req.validated.approvalStatus.toUpperCase()}`,
      targetCollection: 'workers',
      targetId: worker._id,
      changesSummary: `Set approval=${req.validated.approvalStatus}`,
      req,
    });

    return res.json({ worker });
  } catch (err) {
    return next(err);
  }
});

const verificationSchema = z.object({
  phoneVerified: z.boolean().optional(),
  identityChecked: z.boolean().optional(),
  skillDocChecked: z.boolean().optional(),
  adminApproved: z.boolean().optional(),
  idType: z.string().max(80).optional(),
  referenceNote: z.string().max(300).optional(),
});

router.patch('/workers/:id/verification', validateBody(verificationSchema), async (req, res, next) => {
  try {
    const worker = await Worker.findById(req.params.id);
    if (!worker) return res.status(404).json({ error: 'Worker not found.' });

    const { phoneVerified, identityChecked, skillDocChecked, adminApproved, idType, referenceNote } =
      req.validated;

    if (phoneVerified !== undefined) worker.verification.phoneVerified = phoneVerified;
    if (identityChecked !== undefined) worker.verification.identityChecked = identityChecked;
    if (skillDocChecked !== undefined) worker.verification.skillDocChecked = skillDocChecked;
    if (adminApproved !== undefined) {
      worker.verification.adminApproved = adminApproved;
      if (adminApproved) worker.approvalStatus = 'approved';
    }
    worker.verification.verifiedAt = new Date();
    worker.verification.verifiedBy = req.admin._id;

    if (idType !== undefined) worker.verificationDocsMeta.idType = idType;
    if (referenceNote !== undefined) worker.verificationDocsMeta.referenceNote = referenceNote;
    worker.verificationDocsMeta.checkedByAdminId = req.admin._id;

    await worker.save();
    await recordAuditLog({
      actorType: 'admin',
      actorId: req.admin._id,
      actorEmail: req.admin.email,
      action: 'WORKER_VERIFICATION_UPDATED',
      targetCollection: 'workers',
      targetId: worker._id,
      changesSummary: JSON.stringify(req.validated),
      req,
    });

    return res.json({ worker });
  } catch (err) {
    return next(err);
  }
});

router.delete('/workers/:id', async (req, res, next) => {
  try {
    const worker = await Worker.findByIdAndDelete(req.params.id);
    if (!worker) return res.status(404).json({ error: 'Worker not found.' });

    await recordAuditLog({
      actorType: 'admin',
      actorId: req.admin._id,
      actorEmail: req.admin.email,
      action: 'WORKER_REMOVED',
      targetCollection: 'workers',
      targetId: req.params.id,
      changesSummary: `Removed listing ${worker.phone}`,
      req,
    });
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

// ---------------------------------------------------------------------------
// CUSTOMER MANAGEMENT
// ---------------------------------------------------------------------------
router.get('/customers', async (_req, res, next) => {
  try {
    const customers = await Customer.find().sort({ createdAt: -1 }).limit(200).lean();
    res.json({ customers });
  } catch (err) {
    next(err);
  }
});

router.patch('/customers/:id', async (req, res, next) => {
  try {
    const customer = await Customer.findByIdAndUpdate(
      req.params.id,
      { isActive: Boolean(req.body.isActive) },
      { new: true }
    );
    if (!customer) return res.status(404).json({ error: 'Customer not found.' });
    await recordAuditLog({
      actorType: 'admin',
      actorId: req.admin._id,
      actorEmail: req.admin.email,
      action: 'CUSTOMER_STATUS_UPDATED',
      targetCollection: 'customers',
      targetId: customer._id,
      changesSummary: `isActive=${customer.isActive}`,
      req,
    });
    return res.json({ customer });
  } catch (err) {
    return next(err);
  }
});

// ---------------------------------------------------------------------------
// CATEGORY & SUBCATEGORY MANAGEMENT
// ---------------------------------------------------------------------------
router.get('/categories', async (_req, res, next) => {
  try {
    const [categories, subcategories] = await Promise.all([
      Category.find().sort({ sortOrder: 1, name: 1 }).lean(),
      Subcategory.find().sort({ sortOrder: 1, name: 1 }).lean(),
    ]);
    res.json({ categories, subcategories });
  } catch (err) {
    next(err);
  }
});

const categorySchema = z.object({
  name: z.string().min(2).max(100),
  nameHi: z.string().max(120).optional().default(''),
  group: z.enum([
    'home_services',
    'construction',
    'repair_maintenance',
    'manufacturing_fabrication',
    'commercial_industrial',
    'other',
  ]),
  workflowType: z
    .enum(['direct_contact', 'construction_quote', 'manufacturing_rfq'])
    .default('direct_contact'),
  iconName: z.string().optional().default('Wrench'),
  description: z.string().max(500).optional().default(''),
  descriptionHi: z.string().max(500).optional().default(''),
  isPopular: z.boolean().optional().default(false),
  isMvpPriority: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().optional().default(100),
});

router.post('/categories', validateBody(categorySchema), async (req, res, next) => {
  try {
    const slug = slugify(req.validated.name);
    const category = await Category.create({ ...req.validated, slug });
    await recordAuditLog({
      actorType: 'admin',
      actorId: req.admin._id,
      actorEmail: req.admin.email,
      action: 'CATEGORY_CREATED',
      targetCollection: 'categories',
      targetId: category._id,
      changesSummary: category.name,
      req,
    });
    res.status(201).json({ category });
  } catch (err) {
    next(err);
  }
});

router.patch('/categories/:id', async (req, res, next) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!category) return res.status(404).json({ error: 'Category not found.' });
    await recordAuditLog({
      actorType: 'admin',
      actorId: req.admin._id,
      actorEmail: req.admin.email,
      action: 'CATEGORY_UPDATED',
      targetCollection: 'categories',
      targetId: category._id,
      changesSummary: JSON.stringify(req.body),
      req,
    });
    return res.json({ category });
  } catch (err) {
    return next(err);
  }
});

router.post('/categories/:id/subcategories', async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ error: 'Category not found.' });
    const name = String(req.body.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Subcategory name required.' });
    const sub = await Subcategory.create({
      category: category._id,
      name,
      nameHi: req.body.nameHi || '',
      slug: `${category.slug}-${slugify(name)}`,
    });
    return res.status(201).json({ subcategory: sub });
  } catch (err) {
    return next(err);
  }
});

// ---------------------------------------------------------------------------
// LOCATION MANAGEMENT
// ---------------------------------------------------------------------------
router.get('/locations', async (_req, res, next) => {
  try {
    const [cities, localities] = await Promise.all([
      City.find().sort({ name: 1 }).lean(),
      Locality.find().populate('city', 'name').sort({ name: 1 }).lean(),
    ]);
    res.json({ cities, localities });
  } catch (err) {
    next(err);
  }
});

router.post('/cities', async (req, res, next) => {
  try {
    const { name, nameHi, state, tier, lat, lng, isLaunchRegion } = req.body;
    const city = await City.create({
      name,
      nameHi: nameHi || '',
      state,
      slug: slugify(name),
      tier: tier || 'tier_2',
      center: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
      isLaunchRegion: isLaunchRegion !== false,
    });
    await recordAuditLog({
      actorType: 'admin',
      actorId: req.admin._id,
      actorEmail: req.admin.email,
      action: 'CITY_CREATED',
      targetCollection: 'cities',
      targetId: city._id,
      changesSummary: `${city.name}, ${city.state}`,
      req,
    });
    res.status(201).json({ city });
  } catch (err) {
    next(err);
  }
});

router.patch('/cities/:id', async (req, res, next) => {
  try {
    const city = await City.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!city) return res.status(404).json({ error: 'City not found.' });
    return res.json({ city });
  } catch (err) {
    return next(err);
  }
});

router.post('/localities', async (req, res, next) => {
  try {
    const { cityId, name, nameHi, pincode, lat, lng } = req.body;
    const city = await City.findById(cityId);
    if (!city) return res.status(404).json({ error: 'City not found.' });

    const locality = await Locality.create({
      city: city._id,
      name,
      nameHi: nameHi || '',
      slug: slugify(name),
      pincode,
      center: {
        type: 'Point',
        coordinates:
          lat && lng ? [Number(lng), Number(lat)] : city.center.coordinates,
      },
    });
    return res.status(201).json({ locality });
  } catch (err) {
    return next(err);
  }
});

// ---------------------------------------------------------------------------
// REVIEW & REPORT MODERATION
// ---------------------------------------------------------------------------
async function recomputeWorkerRating(workerId) {
  const agg = await Review.aggregate([
    { $match: { worker: workerId, moderationStatus: 'approved' } },
    { $group: { _id: '$worker', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  if (agg.length === 0) {
    await Worker.updateOne({ _id: workerId }, { $set: { ratingSummary: { average: null, count: 0 } } });
  } else {
    await Worker.updateOne(
      { _id: workerId },
      { $set: { ratingSummary: { average: agg[0].avg, count: agg[0].count } } }
    );
  }
}

router.get('/reviews', async (req, res, next) => {
  try {
    const filter = req.query.status ? { moderationStatus: String(req.query.status) } : {};
    const reviews = await Review.find(filter)
      .populate('worker', 'name phone city locality')
      .sort({ createdAt: -1 })
      .limit(150)
      .lean();
    res.json({ reviews });
  } catch (err) {
    next(err);
  }
});

router.patch('/reviews/:id', async (req, res, next) => {
  try {
    const { moderationStatus, moderationNote } = req.body;
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ error: 'Review not found.' });

    review.moderationStatus = moderationStatus;
    review.moderationNote = moderationNote || '';
    review.moderatedBy = req.admin._id;
    await review.save();
    await recomputeWorkerRating(review.worker);

    await recordAuditLog({
      actorType: 'admin',
      actorId: req.admin._id,
      actorEmail: req.admin.email,
      action: 'REVIEW_MODERATED',
      targetCollection: 'reviews',
      targetId: review._id,
      changesSummary: `status=${moderationStatus}`,
      req,
    });
    return res.json({ review });
  } catch (err) {
    return next(err);
  }
});

router.get('/reports', async (req, res, next) => {
  try {
    const filter = req.query.status ? { status: String(req.query.status) } : {};
    const reports = await Report.find(filter)
      .populate('worker', 'name phone city locality listingStatus approvalStatus')
      .sort({ createdAt: -1 })
      .limit(150)
      .lean();
    res.json({ reports });
  } catch (err) {
    next(err);
  }
});

router.patch('/reports/:id', async (req, res, next) => {
  try {
    const { status, adminResolutionNote } = req.body;
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ error: 'Report not found.' });

    report.status = status;
    report.adminResolutionNote = adminResolutionNote || '';
    report.resolvedBy = req.admin._id;
    if (status === 'resolved' || status === 'dismissed') {
      report.resolvedAt = new Date();
    }
    await report.save();

    await recordAuditLog({
      actorType: 'admin',
      actorId: req.admin._id,
      actorEmail: req.admin.email,
      action: 'REPORT_UPDATED',
      targetCollection: 'reports',
      targetId: report._id,
      changesSummary: `status=${status}`,
      req,
    });
    return res.json({ report });
  } catch (err) {
    return next(err);
  }
});

// ---------------------------------------------------------------------------
// SETTINGS, AUDIT LOGS, CONTACT MESSAGES & EXPANSION DATA
// ---------------------------------------------------------------------------
router.get('/settings', async (_req, res, next) => {
  try {
    const settings = await PlatformSetting.findOne({ key: 'global' }).lean();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

router.patch('/settings', async (req, res, next) => {
  try {
    const settings = await PlatformSetting.findOneAndUpdate(
      { key: 'global' },
      { $set: req.body },
      { new: true, upsert: true }
    );
    await recordAuditLog({
      actorType: 'admin',
      actorId: req.admin._id,
      actorEmail: req.admin.email,
      action: 'SETTINGS_UPDATED',
      targetCollection: 'platformsettings',
      changesSummary: JSON.stringify(req.body),
      req,
    });
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

router.get('/audit-logs', async (_req, res, next) => {
  try {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100).lean();
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

router.get('/contact-messages', async (_req, res, next) => {
  try {
    const messages = await ContactMessage.find().sort({ createdAt: -1 }).limit(100).lean();
    res.json({ messages });
  } catch (err) {
    next(err);
  }
});

router.get('/expansion', async (_req, res, next) => {
  try {
    const [projects, rfqs, businesses] = await Promise.all([
      ProjectRequest.find().sort({ createdAt: -1 }).limit(50).lean(),
      ManufacturerRFQ.find().sort({ createdAt: -1 }).limit(50).lean(),
      BusinessProfile.find().sort({ createdAt: -1 }).limit(50).lean(),
    ]);
    res.json({ projects, rfqs, businesses });
  } catch (err) {
    next(err);
  }
});

export default router;
