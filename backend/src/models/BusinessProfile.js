import mongoose from 'mongoose';

const businessProfileSchema = new mongoose.Schema(
  {
    businessName: { type: String, required: true, trim: true, maxlength: 140 },
    businessType: {
      type: String,
      required: true,
      enum: ['contractor', 'manufacturer', 'fabricator', 'supplier', 'service_company'],
      index: true,
    },
    ownerName: { type: String, trim: true, maxlength: 100, default: '' },
    phone: {
      type: String,
      required: true,
      trim: true,
      match: [/^\+?[1-9]\d{9,14}$/, 'Valid phone number required'],
    },
    whatsappNumber: { type: String, trim: true, default: '' },
    phoneDisplayConsent: { type: Boolean, default: false },
    city: { type: String, required: true, trim: true, index: true },
    locality: { type: String, trim: true, default: '' },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [0, 0] },
    },
    categories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
    capabilities: [{ type: String, trim: true }],
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    gstNumberOptional: { type: String, trim: true, default: '' },
    minOrderValue: { type: Number, min: 0, default: null },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    verification: {
      phoneVerified: { type: Boolean, default: false },
      businessVerified: { type: Boolean, default: false },
      adminApproved: { type: Boolean, default: false },
    },
    isDemoData: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

businessProfileSchema.index({ location: '2dsphere' });

export const BusinessProfile = mongoose.model('BusinessProfile', businessProfileSchema);
