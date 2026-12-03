import mongoose from 'mongoose';

const recentViewSchema = new mongoose.Schema(
  {
    worker: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker', required: true },
    viewedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const searchHistoryEntrySchema = new mongoose.Schema(
  {
    categorySlug: { type: String, trim: true, default: '' },
    categoryName: { type: String, trim: true, default: '' },
    locationLabel: { type: String, trim: true, default: '' },
    pincode: { type: String, trim: true, default: '' },
    radiusKm: { type: Number, default: 2 },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
    resultCount: { type: Number, default: 0 },
    searchedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const customerSchema = new mongoose.Schema(
  {
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: [/^\+?[1-9]\d{9,14}$/, 'Valid mobile number required'],
    },
    name: { type: String, trim: true, maxlength: 100, default: '' },
    email: { type: String, trim: true, lowercase: true, maxlength: 140, default: '' },
    city: { type: String, trim: true, maxlength: 80, default: '' },
    locality: { type: String, trim: true, maxlength: 120, default: '' },
    preferredLanguage: { type: String, enum: ['en', 'hi'], default: 'en' },
    favourites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Worker' }],
    recentlyViewed: { type: [recentViewSchema], default: [] },
    searchHistory: { type: [searchHistoryEntrySchema], default: [] },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const Customer = mongoose.model('Customer', customerSchema);
