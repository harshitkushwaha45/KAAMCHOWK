import mongoose from 'mongoose';

const rfqQuotationSchema = new mongoose.Schema(
  {
    manufacturerName: { type: String, required: true, trim: true },
    manufacturerPhone: { type: String, required: true, trim: true },
    businessProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'BusinessProfile', default: null },
    unitPrice: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },
    leadTimeDays: { type: Number, min: 1, default: null },
    notes: { type: String, trim: true, maxlength: 800, default: '' },
    submittedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const manufacturerRfqSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },
    buyerName: { type: String, required: true, trim: true, maxlength: 120 },
    companyName: { type: String, trim: true, maxlength: 140, default: '' },
    contactPhone: {
      type: String,
      required: true,
      trim: true,
      match: [/^\+?[1-9]\d{9,14}$/, 'Valid phone number required'],
    },
    productDescription: { type: String, required: true, trim: true, maxlength: 2000 },
    quantity: { type: Number, required: true, min: 1 },
    dimensions: { type: String, trim: true, maxlength: 250, default: '' },
    material: { type: String, trim: true, maxlength: 160, default: '' },
    referencePhotos: [{ type: String, trim: true }],
    engineeringDrawings: [{ type: String, trim: true }],
    deliveryLocation: { type: String, required: true, trim: true, maxlength: 200 },
    deliveryCity: { type: String, trim: true, default: '' },
    requiredDeliveryDate: { type: Date, default: null },
    budgetOptional: { type: Number, min: 0, default: null },
    status: {
      type: String,
      enum: ['open', 'quoted', 'closed'],
      default: 'open',
      index: true,
    },
    quotations: { type: [rfqQuotationSchema], default: [] },
  },
  { timestamps: true }
);

export const ManufacturerRFQ = mongoose.model('ManufacturerRFQ', manufacturerRfqSchema);
