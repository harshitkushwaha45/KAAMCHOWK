import { Router } from 'express';
import { z } from 'zod';
import { attachOptionalCustomer } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { publicWriteLimiter } from '../middleware/rateLimiters.js';
import { Report, Review, Worker } from '../models/index.js';
import { maskPhone, normalizePhone } from '../utils/phone.js';

const router = Router();

const reviewSchema = z.object({
  workerId: z.string().min(10),
  reviewerName: z.string().min(2).max(80).optional().default('Local Customer'),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(5, 'Please write a short honest comment').max(800),
});

router.post(
  '/reviews',
  publicWriteLimiter,
  attachOptionalCustomer,
  validateBody(reviewSchema),
  async (req, res, next) => {
    try {
      const worker = await Worker.findOne({
        _id: req.validated.workerId,
        approvalStatus: 'approved',
      });
      if (!worker) return res.status(404).json({ error: 'Worker not found.' });

      const review = await Review.create({
        worker: worker._id,
        customer: req.customer?._id || null,
        reviewerName: req.customer?.name || req.validated.reviewerName,
        reviewerPhoneMasked: req.customer?.phone ? maskPhone(req.customer.phone) : '',
        rating: req.validated.rating,
        comment: req.validated.comment,
        feedbackType: 'community_feedback', // Never falsely labelled verified_transaction without proof
        moderationStatus: 'pending',
      });

      return res.status(201).json({
        message: 'Feedback submitted for moderation. It will appear publicly once reviewed.',
        review,
      });
    } catch (err) {
      return next(err);
    }
  }
);

const reportSchema = z.object({
  workerId: z.string().min(10),
  reason: z.enum([
    'incorrect_number',
    'worker_unavailable',
    'wrong_category',
    'misleading_info',
    'unprofessional_behaviour',
    'suspected_fraud',
    'correction_request',
  ]),
  details: z.string().min(5, 'Please provide brief details').max(1000),
  reporterPhone: z.string().max(20).optional().default(''),
  correctionPayload: z.record(z.any()).optional().nullable(),
});

router.post(
  '/reports',
  publicWriteLimiter,
  attachOptionalCustomer,
  validateBody(reportSchema),
  async (req, res, next) => {
    try {
      const worker = await Worker.findById(req.validated.workerId);
      if (!worker) return res.status(404).json({ error: 'Worker listing not found.' });

      const normPhone = req.validated.reporterPhone
        ? normalizePhone(req.validated.reporterPhone) || req.validated.reporterPhone
        : req.customer?.phone || '';

      const report = await Report.create({
        worker: worker._id,
        reporterCustomer: req.customer?._id || null,
        reporterPhone: normPhone,
        reason: req.validated.reason,
        details: req.validated.details,
        correctionPayload: req.validated.correctionPayload || null,
        status: 'open',
      });

      return res.status(201).json({
        message: 'Report received. Our moderation team will inspect this listing promptly.',
        reportId: report._id,
      });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
