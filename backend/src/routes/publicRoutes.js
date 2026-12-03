import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { env } from '../config/env.js';
import { validateBody } from '../middleware/errorHandler.js';
import { publicWriteLimiter } from '../middleware/rateLimiters.js';
import {
  Category,
  City,
  ContactMessage,
  Locality,
  PlatformSetting,
  Subcategory,
  Worker,
} from '../models/index.js';
import {
  lookupIndiaPincode,
  suggestIndiaLocations,
} from '../services/indiaLocationService.js';

const router = Router();

router.get('/health', (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? 'ok' : 'degraded',
    service: 'kaamchowk-api',
    database: dbReady ? 'connected' : 'disconnected',
    otpProvider: env.otpProvider,
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
});

router.get('/public/config', async (_req, res, next) => {
  try {
    const settings = await PlatformSetting.findOne({ key: 'global' }).lean();
    res.json({
      brandName: settings?.brandName || env.appName,
      primaryTagline: settings?.primaryTagline || 'Har Kaam, Ek Hi Jagah.',
      secondaryTagline: settings?.secondaryTagline || 'Find Local. Connect Directly.',
      defaultRadiiKm: settings?.defaultRadiiKm || [2, 3, 5, 10],
      showDemoBanner: settings?.showDemoBanner ?? true,
      supportPhone: settings?.supportPhone || '+91 98000 00000',
      supportEmail: settings?.supportEmail || 'support@kaamchowk.in',
      defaultCity: settings?.defaultCity || 'Indore',
      otpProviderMode: env.otpProvider,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/categories', async (req, res, next) => {
  try {
    const { includeInactive, popular, group } = req.query;
    const filter = {};
    if (includeInactive !== 'true') filter.isActive = true;
    if (popular === 'true') filter.isPopular = true;
    if (group) filter.group = String(group);

    const [categories, subcategories, workerCounts] = await Promise.all([
      Category.find(filter).sort({ sortOrder: 1, name: 1 }).lean(),
      Subcategory.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
      Worker.aggregate([
        { $match: { approvalStatus: 'approved', listingStatus: 'active' } },
        { $unwind: '$skills' },
        { $group: { _id: '$skills.categorySlug', count: { $sum: 1 } } },
      ]),
    ]);

    const subMap = new Map();
    for (const sub of subcategories) {
      const key = String(sub.category);
      if (!subMap.has(key)) subMap.set(key, []);
      subMap.get(key).push(sub);
    }

    const countMap = new Map(workerCounts.map((c) => [c._id, c.count]));

    const enriched = categories.map((cat) => ({
      ...cat,
      subcategories: subMap.get(String(cat._id)) || [],
      workerCount: countMap.get(cat.slug) || 0,
    }));

    res.json({ categories: enriched });
  } catch (err) {
    next(err);
  }
});

router.get('/categories/:slug', async (req, res, next) => {
  try {
    const slug = String(req.params.slug).toLowerCase().trim();
    const category = await Category.findOne({ slug, isActive: true }).lean();
    if (!category) {
      return res.status(404).json({ error: 'Service category not found.' });
    }
    const [subcategories, workerCount] = await Promise.all([
      Subcategory.find({ category: category._id, isActive: true }).sort({ sortOrder: 1 }).lean(),
      Worker.countDocuments({
        'skills.categorySlug': slug,
        approvalStatus: 'approved',
        listingStatus: 'active',
      }),
    ]);

    return res.json({ category: { ...category, subcategories, workerCount } });
  } catch (err) {
    return next(err);
  }
});

router.get('/locations/cities', async (_req, res, next) => {
  try {
    const [cities, localities] = await Promise.all([
      City.find({ isActive: true }).sort({ isLaunchRegion: -1, name: 1 }).lean(),
      Locality.find({ isActive: true }).sort({ name: 1 }).lean(),
    ]);

    const locMap = new Map();
    for (const loc of localities) {
      const key = String(loc.city);
      if (!locMap.has(key)) locMap.set(key, []);
      locMap.get(key).push(loc);
    }

    res.json({
      cities: cities.map((c) => ({
        ...c,
        localities: locMap.get(String(c._id)) || [],
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/locations/localities', async (req, res, next) => {
  try {
    const { city, pincode, q } = req.query;
    const filter = { isActive: true };
    if (pincode) filter.pincode = String(pincode).trim();
    if (q) {
      const regex = new RegExp(String(q).trim(), 'i');
      filter.$or = [{ name: regex }, { nameHi: regex }, { pincode: regex }];
    }
    let localities = await Locality.find(filter).populate('city', 'name nameHi state slug').lean();
    if (city) {
      const cityLower = String(city).trim().toLowerCase();
      localities = localities.filter((l) => l.city?.name?.toLowerCase() === cityLower);
    }
    res.json({ localities });
  } catch (err) {
    next(err);
  }
});

router.get('/locations/pincode/:pincode', async (req, res, next) => {
  try {
    const cleanPin = String(req.params.pincode || '').trim();
    if (!/^[1-9][0-9]{5}$/.test(cleanPin)) {
      return res.status(400).json({ error: 'Please provide a valid 6-digit Indian PIN code.' });
    }
    const resolved = await lookupIndiaPincode(cleanPin);
    if (!resolved) {
      return res.status(404).json({ error: `Could not locate PIN code ${cleanPin}.` });
    }
    return res.json({ location: resolved });
  } catch (err) {
    return next(err);
  }
});

router.get('/locations/suggest', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const suggestions = await suggestIndiaLocations(q);
    res.json({ suggestions });
  } catch (err) {
    next(err);
  }
});

const contactSchema = z.object({
  name: z.string().min(2, 'Please provide your name').max(100),
  phone: z.string().min(10, 'Please provide a valid mobile number').max(20),
  email: z.string().email().optional().or(z.literal('')),
  city: z.string().max(80).optional().default(''),
  topic: z
    .enum(['general', 'worker_onboarding', 'field_partnership', 'business_listing', 'support'])
    .optional()
    .default('general'),
  message: z.string().min(5, 'Message must be at least 5 characters').max(1500),
});

router.post('/contact', publicWriteLimiter, validateBody(contactSchema), async (req, res, next) => {
  try {
    const doc = await ContactMessage.create(req.validated);
    res.status(201).json({
      message: 'Thank you for contacting KaamChowk. Our team will reach out shortly.',
      id: doc._id,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
