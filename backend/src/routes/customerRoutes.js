import { Router } from 'express';
import { z } from 'zod';
import {
  clearRoleCookie,
  requireCustomer,
  setRoleCookie,
  signRoleToken,
} from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { otpLimiter } from '../middleware/rateLimiters.js';
import {
  Customer,
  ManufacturerRFQ,
  ProjectRequest,
  Report,
  Review,
  Worker,
} from '../models/index.js';
import { requestOtp, verifyOtp } from '../services/otpService.js';

const router = Router();

const otpReqSchema = z.object({
  phone: z.string().min(10).max(20),
});

router.post('/otp/request', otpLimiter, validateBody(otpReqSchema), async (req, res, next) => {
  try {
    const result = await requestOtp({
      rawPhone: req.validated.phone,
      purpose: 'customer_auth',
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

const loginSchema = z.object({
  phone: z.string().min(10).max(20),
  otpCode: z.string().length(6, 'Enter 6-digit OTP'),
  name: z.string().max(100).optional().default(''),
  city: z.string().max(80).optional().default(''),
  preferredLanguage: z.enum(['en', 'hi']).optional().default('en'),
});

router.post('/login', otpLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const { phone } = await verifyOtp({
      rawPhone: req.validated.phone,
      purpose: 'customer_auth',
      code: req.validated.otpCode,
    });

    let customer = await Customer.findOne({ phone });
    if (!customer) {
      customer = await Customer.create({
        phone,
        name: req.validated.name || '',
        city: req.validated.city || '',
        preferredLanguage: req.validated.preferredLanguage || 'en',
        lastLoginAt: new Date(),
      });
    } else {
      if (req.validated.name && !customer.name) customer.name = req.validated.name;
      if (req.validated.city && !customer.city) customer.city = req.validated.city;
      customer.lastLoginAt = new Date();
      await customer.save();
    }

    const token = signRoleToken({ id: customer._id, phone: customer.phone }, 'customer');
    setRoleCookie(res, 'customer', token);
    res.json({ customer, token });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req, res) => {
  clearRoleCookie(res, 'customer');
  res.json({ message: 'Customer logged out.' });
});

router.get('/me', requireCustomer, async (req, res) => {
  res.json({ customer: req.customer });
});

const updateProfileSchema = z.object({
  name: z.string().max(100).optional(),
  email: z.string().email().optional().or(z.literal('')),
  city: z.string().max(80).optional(),
  locality: z.string().max(120).optional(),
  preferredLanguage: z.enum(['en', 'hi']).optional(),
});

router.patch('/me', requireCustomer, validateBody(updateProfileSchema), async (req, res, next) => {
  try {
    Object.assign(req.customer, req.validated);
    await req.customer.save();
    res.json({ customer: req.customer });
  } catch (err) {
    next(err);
  }
});

router.post('/favourites/:workerId', requireCustomer, async (req, res, next) => {
  try {
    const worker = await Worker.findOne({
      _id: req.params.workerId,
      approvalStatus: 'approved',
      listingStatus: 'active',
    });
    if (!worker) return res.status(404).json({ error: 'Worker listing not found.' });

    const idx = req.customer.favourites.findIndex((id) => String(id) === String(worker._id));
    let isFavourite = false;
    if (idx >= 0) {
      req.customer.favourites.splice(idx, 1);
    } else {
      req.customer.favourites.unshift(worker._id);
      isFavourite = true;
    }
    await req.customer.save();
    return res.json({ isFavourite, favourites: req.customer.favourites });
  } catch (err) {
    return next(err);
  }
});

router.get('/activity', requireCustomer, async (req, res, next) => {
  try {
    const [customerPopulated, reviews, reports, projects, rfqs] = await Promise.all([
      Customer.findById(req.customer._id)
        .populate('favourites')
        .populate('recentlyViewed.worker'),
      Review.find({ customer: req.customer._id })
        .populate('worker', 'name skills city locality')
        .sort({ createdAt: -1 })
        .lean(),
      Report.find({ reporterCustomer: req.customer._id })
        .populate('worker', 'name skills city locality')
        .sort({ createdAt: -1 })
        .lean(),
      ProjectRequest.find({ customer: req.customer._id }).sort({ createdAt: -1 }).lean(),
      ManufacturerRFQ.find({ customer: req.customer._id }).sort({ createdAt: -1 }).lean(),
    ]);

    const favourites = (customerPopulated?.favourites || [])
      .filter((w) => w && w.approvalStatus === 'approved' && w.listingStatus === 'active')
      .map((w) => w.toPublicJSON(null));

    const recentlyViewed = (customerPopulated?.recentlyViewed || [])
      .filter((r) => r.worker && r.worker.approvalStatus === 'approved' && r.worker.listingStatus === 'active')
      .map((r) => ({
        viewedAt: r.viewedAt,
        worker: r.worker.toPublicJSON(null),
      }));

    res.json({
      favourites,
      recentlyViewed,
      searchHistory: customerPopulated?.searchHistory || [],
      reviews,
      reports,
      projects,
      rfqs,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
