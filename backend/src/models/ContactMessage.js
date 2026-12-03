import mongoose from 'mongoose';

const contactMessageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    email: { type: String, trim: true, maxlength: 120, default: '' },
    city: { type: String, trim: true, maxlength: 80, default: '' },
    topic: {
      type: String,
      enum: ['general', 'worker_onboarding', 'field_partnership', 'business_listing', 'support'],
      default: 'general',
    },
    message: { type: String, required: true, trim: true, maxlength: 1500 },
    status: { type: String, enum: ['new', 'reviewed', 'closed'], default: 'new' },
  },
  { timestamps: true }
);

export const ContactMessage = mongoose.model('ContactMessage', contactMessageSchema);
