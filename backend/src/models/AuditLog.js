import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    actorType: {
      type: String,
      enum: ['admin', 'worker', 'customer', 'system'],
      required: true,
    },
    actorId: { type: String, default: '' },
    actorEmail: { type: String, default: '' },
    action: { type: String, required: true, trim: true, index: true },
    targetCollection: { type: String, trim: true, default: '' },
    targetId: { type: String, trim: true, default: '' },
    changesSummary: { type: String, trim: true, maxlength: 1000, default: '' },
    ipAddress: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
