import mongoose from 'mongoose';

const searchAnalyticsSchema = new mongoose.Schema(
  {
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    categorySlug: { type: String, trim: true, default: '', index: true },
    queryText: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '', index: true },
    locality: { type: String, trim: true, default: '' },
    pincode: { type: String, trim: true, default: '' },
    coordinates: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [0, 0] },
    },
    initialRadiusKm: { type: Number, default: 2 },
    resolvedRadiusKm: { type: Number, default: 2 },
    resultCount: { type: Number, default: 0 },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },
    deviceType: { type: String, enum: ['mobile', 'desktop', 'unknown'], default: 'unknown' },
  },
  { timestamps: true }
);

searchAnalyticsSchema.index({ createdAt: -1 });

export const SearchAnalytics = mongoose.model('SearchAnalytics', searchAnalyticsSchema);
