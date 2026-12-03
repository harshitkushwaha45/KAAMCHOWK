import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    worker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Worker',
      required: true,
      index: true,
    },
    reporterCustomer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
    },
    reporterPhone: { type: String, trim: true, default: '' },
    reason: {
      type: String,
      required: true,
      enum: [
        'incorrect_number',
        'worker_unavailable',
        'wrong_category',
        'misleading_info',
        'unprofessional_behaviour',
        'suspected_fraud',
        'correction_request',
      ],
      index: true,
    },
    details: { type: String, trim: true, maxlength: 1000, required: true },
    correctionPayload: { type: mongoose.Schema.Types.Mixed, default: null },
    status: {
      type: String,
      enum: ['open', 'investigating', 'resolved', 'dismissed'],
      default: 'open',
      index: true,
    },
    adminResolutionNote: { type: String, trim: true, maxlength: 500, default: '' },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const Report = mongoose.model('Report', reportSchema);
