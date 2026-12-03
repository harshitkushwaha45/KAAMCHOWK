import mongoose from 'mongoose';

const contactClickAnalyticsSchema = new mongoose.Schema(
  {
    worker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Worker',
      required: true,
      index: true,
    },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },
    actionType: {
      type: String,
      required: true,
      enum: ['call_click', 'whatsapp_click', 'profile_view'],
      index: true,
    },
    categorySlug: { type: String, trim: true, default: '' },
    searchRadiusKm: { type: Number, default: null },
    sourcePage: { type: String, trim: true, default: 'search' },
  },
  { timestamps: true }
);

contactClickAnalyticsSchema.index({ createdAt: -1, actionType: 1 });

export const ContactClickAnalytics = mongoose.model(
  'ContactClickAnalytics',
  contactClickAnalyticsSchema
);
