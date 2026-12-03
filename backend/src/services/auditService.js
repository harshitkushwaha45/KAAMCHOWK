import { AuditLog } from '../models/AuditLog.js';

export async function recordAuditLog({
  actorType,
  actorId = '',
  actorEmail = '',
  action,
  targetCollection = '',
  targetId = '',
  changesSummary = '',
  req = null,
}) {
  try {
    await AuditLog.create({
      actorType,
      actorId: String(actorId || ''),
      actorEmail,
      action,
      targetCollection,
      targetId: String(targetId || ''),
      changesSummary,
      ipAddress: req ? req.ip || req.headers['x-forwarded-for'] || '' : '',
    });
  } catch (err) {
    console.error('[AuditLog] Failed to record:', err.message);
  }
}
