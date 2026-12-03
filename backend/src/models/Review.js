import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    worker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Worker',
      required: true,
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
    },
    reviewerName: { type: String, trim: true, maxlength: 80, default: 'Anonymous Customer' },
    reviewerPhoneMasked: { type: String, trim: true, default: '' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 800, required: true },
    feedbackType: {
      type: String,
      enum: ['community_feedback', 'verified_transaction'],
      default: 'community_feedback',
    },
    moderationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'removed'],
      default: 'pending',
      index: true,
    },
    moderatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    moderationNote: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { timestamps: true }
);

reviewSchema.index({ worker: 1, moderationStatus: 1, createdAt: -1 });

export const Review = mongoose.model('Review', reviewSchema);
