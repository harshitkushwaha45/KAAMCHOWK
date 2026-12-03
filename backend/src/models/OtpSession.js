import mongoose from 'mongoose';

const otpSessionSchema = new mongoose.Schema(
  {
    phone: { type: String, required: true, index: true },
    purpose: {
      type: String,
      enum: ['customer_auth', 'worker_auth', 'worker_register'],
      required: true,
    },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    verifiedAt: { type: Date, default: null },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true }
);

otpSessionSchema.index({ phone: 1, purpose: 1 });

export const OtpSession = mongoose.model('OtpSession', otpSessionSchema);
