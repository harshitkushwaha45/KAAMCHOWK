import { Router } from 'express';
import { z } from 'zod';
import { attachOptionalCustomer } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { publicWriteLimiter } from '../middleware/rateLimiters.js';
import {
  BusinessProfile,
  City,
  ManufacturerRFQ,
  ProjectRequest,
} from '../models/index.js';
import { normalizePhone } from '../utils/phone.js';

const router = Router();

// Public Business Profiles (Contractors / Manufacturers / Fabricators)
router.get('/businesses', async (req, res, next) => {
  try {
    const { businessType, city } = req.query;
    const filter = { approvalStatus: 'approved', isActive: true };
    if (businessType) filter.businessType = String(businessType);
    if (city) filter.city = new RegExp(String(city).trim(), 'i');

    const businesses = await BusinessProfile.find(filter)
      .populate('categories', 'name nameHi slug')
      .sort({ createdAt: -1 })
      .lean();

    const safe = businesses.map((b) => ({
      ...b,
      phone: b.phoneDisplayConsent ? b.phone : null,
      whatsappNumber: b.phoneDisplayConsent ? b.whatsappNumber || b.phone : null,
    }));
    res.json({ businesses: safe });
  } catch (err) {
    next(err);
  }
});

// Construction Project Requests
router.get('/projects', async (req, res, next) => {
  try {
    const { city, status } = req.query;
    const filter = {};
    if (city) filter.city = new RegExp(String(city).trim(), 'i');
    if (status) filter.status = String(status);

    const projects = await ProjectRequest.find(filter).sort({ createdAt: -1 }).limit(50).lean();
    // Redact raw customer phone on public open board
    const sanitized = projects.map((p) => ({
      ...p,
      contactPhone: undefined,
    }));
    res.json({ projects: sanitized });
  } catch (err) {
    next(err);
  }
});

const projectSchema = z.object({
  contactName: z.string().min(2).max(100),
  contactPhone: z.string().min(10).max(20),
  projectType: z.enum([
    'house_construction',
    'renovation',
    'painting',
    'flooring',
    'interior_design',
    'civil_work',
    'other_construction',
  ]),
  description: z.string().min(10, 'Describe your construction requirement').max(2000),
  city: z.string().min(2).max(80),
  locality: z.string().max(120).optional().default(''),
  estimatedBudget: z.number().min(0).nullable().optional(),
  timeline: z.string().max(120).optional().default(''),
  photos: z.array(z.string()).optional().default([]),
  referenceFiles: z.array(z.string()).optional().default([]),
});

router.post(
  '/projects',
  publicWriteLimiter,
  attachOptionalCustomer,
  validateBody(projectSchema),
  async (req, res, next) => {
    try {
      const phone = normalizePhone(req.validated.contactPhone);
      if (!phone) return res.status(400).json({ error: 'Valid contact phone required.' });

      const cityDoc = await City.findOne({
        name: new RegExp(`^${req.validated.city.trim()}$`, 'i'),
      });

      const doc = await ProjectRequest.create({
        ...req.validated,
        contactPhone: phone,
        customer: req.customer?._id || null,
        location: {
          type: 'Point',
          coordinates: cityDoc?.center?.coordinates || [75.8577, 22.7196],
        },
      });
      return res.status(201).json({
        message: 'Construction project request posted for contractor quotations.',
        project: doc,
      });
    } catch (err) {
      return next(err);
    }
  }
);

const projectQuoteSchema = z.object({
  contractorName: z.string().min(2).max(120),
  contractorPhone: z.string().min(10).max(20),
  estimatedAmount: z.number().min(1),
  labourEstimate: z.number().min(0).nullable().optional(),
  materialEstimate: z.number().min(0).nullable().optional(),
  timelineNote: z.string().max(160).optional().default(''),
  message: z.string().max(800).optional().default(''),
});

router.post(
  '/projects/:id/quotations',
  publicWriteLimiter,
  validateBody(projectQuoteSchema),
  async (req, res, next) => {
    try {
      const phone = normalizePhone(req.validated.contractorPhone);
      if (!phone) return res.status(400).json({ error: 'Valid contractor mobile required.' });

      const project = await ProjectRequest.findById(req.params.id);
      if (!project) return res.status(404).json({ error: 'Project request not found.' });

      project.quotations.push({
        ...req.validated,
        contractorPhone: phone,
      });
      project.status = 'quoting';
      await project.save();

      return res.status(201).json({
        message: 'Quotation submitted to project owner.',
        projectId: project._id,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// Manufacturing & Fabrication RFQs
router.get('/rfqs', async (req, res, next) => {
  try {
    const { city, status } = req.query;
    const filter = {};
    if (city) filter.deliveryCity = new RegExp(String(city).trim(), 'i');
    if (status) filter.status = String(status);

    const rfqs = await ManufacturerRFQ.find(filter).sort({ createdAt: -1 }).limit(50).lean();
    const sanitized = rfqs.map((r) => ({ ...r, contactPhone: undefined }));
    res.json({ rfqs: sanitized });
  } catch (err) {
    next(err);
  }
});

const rfqSchema = z.object({
  buyerName: z.string().min(2).max(120),
  companyName: z.string().max(140).optional().default(''),
  contactPhone: z.string().min(10).max(20),
  productDescription: z.string().min(10, 'Describe product specification').max(2000),
  quantity: z.number().int().min(1),
  dimensions: z.string().max(250).optional().default(''),
  material: z.string().max(160).optional().default(''),
  referencePhotos: z.array(z.string()).optional().default([]),
  engineeringDrawings: z.array(z.string()).optional().default([]),
  deliveryLocation: z.string().min(2).max(200),
  deliveryCity: z.string().max(80).optional().default(''),
  requiredDeliveryDate: z.string().optional().nullable(),
  budgetOptional: z.number().min(0).nullable().optional(),
});

router.post(
  '/rfqs',
  publicWriteLimiter,
  attachOptionalCustomer,
  validateBody(rfqSchema),
  async (req, res, next) => {
    try {
      const phone = normalizePhone(req.validated.contactPhone);
      if (!phone) return res.status(400).json({ error: 'Valid buyer mobile required.' });

      const doc = await ManufacturerRFQ.create({
        ...req.validated,
        contactPhone: phone,
        customer: req.customer?._id || null,
        requiredDeliveryDate: req.validated.requiredDeliveryDate
          ? new Date(req.validated.requiredDeliveryDate)
          : null,
      });

      return res.status(201).json({
        message: 'Manufacturing RFQ created. Relevant fabricators/manufacturers can now quote.',
        rfq: doc,
      });
    } catch (err) {
      return next(err);
    }
  }
);

const rfqQuoteSchema = z.object({
  manufacturerName: z.string().min(2).max(140),
  manufacturerPhone: z.string().min(10).max(20),
  unitPrice: z.number().min(0),
  totalPrice: z.number().min(0),
  leadTimeDays: z.number().int().min(1).nullable().optional(),
  notes: z.string().max(800).optional().default(''),
});

router.post(
  '/rfqs/:id/quotations',
  publicWriteLimiter,
  validateBody(rfqQuoteSchema),
  async (req, res, next) => {
    try {
      const phone = normalizePhone(req.validated.manufacturerPhone);
      if (!phone) return res.status(400).json({ error: 'Valid manufacturer mobile required.' });

      const rfq = await ManufacturerRFQ.findById(req.params.id);
      if (!rfq) return res.status(404).json({ error: 'RFQ not found.' });

      rfq.quotations.push({
        ...req.validated,
        manufacturerPhone: phone,
      });
      rfq.status = 'quoted';
      await rfq.save();

      return res.status(201).json({ message: 'Quotation submitted for RFQ.', rfqId: rfq._id });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
