import mongoose from 'mongoose';

const projectQuotationSchema = new mongoose.Schema(
  {
    contractorName: { type: String, required: true, trim: true },
    contractorPhone: { type: String, required: true, trim: true },
    businessProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'BusinessProfile', default: null },
    estimatedAmount: { type: Number, required: true, min: 0 },
    labourEstimate: { type: Number, min: 0, default: null },
    materialEstimate: { type: Number, min: 0, default: null },
    timelineNote: { type: String, trim: true, default: '' },
    message: { type: String, trim: true, maxlength: 800, default: '' },
    submittedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const projectRequestSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },
    contactName: { type: String, required: true, trim: true, maxlength: 100 },
    contactPhone: {
      type: String,
      required: true,
      trim: true,
      match: [/^\+?[1-9]\d{9,14}$/, 'Valid phone number required'],
    },
    projectType: {
      type: String,
      required: true,
      enum: [
        'house_construction',
        'renovation',
        'painting',
        'flooring',
        'interior_design',
        'civil_work',
        'other_construction',
      ],
    },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    city: { type: String, required: true, trim: true },
    locality: { type: String, trim: true, default: '' },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [0, 0] },
    },
    estimatedBudget: { type: Number, min: 0, default: null },
    timeline: { type: String, trim: true, maxlength: 120, default: '' },
    photos: [{ type: String, trim: true }],
    referenceFiles: [{ type: String, trim: true }],
    status: {
      type: String,
      enum: ['open', 'quoting', 'assigned', 'closed'],
      default: 'open',
      index: true,
    },
    quotations: { type: [projectQuotationSchema], default: [] },
  },
  { timestamps: true }
);

projectRequestSchema.index({ location: '2dsphere' });

export const ProjectRequest = mongoose.model('ProjectRequest', projectRequestSchema);
