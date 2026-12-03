import mongoose from 'mongoose';

const platformSettingSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'global' },
    brandName: { type: String, default: 'KAAMCHOWK' },
    primaryTagline: { type: String, default: 'Har Kaam, Ek Hi Jagah.' },
    secondaryTagline: { type: String, default: 'Find Local. Connect Directly.' },
    defaultRadiiKm: { type: [Number], default: [2, 3, 5, 10] },
    minResultsBeforeExpand: { type: Number, default: 3 },
    autoApproveSelfRegistrations: { type: Boolean, default: false },
    showDemoBanner: { type: Boolean, default: true },
    maintenanceMode: { type: Boolean, default: false },
    supportPhone: { type: String, default: '+91 98000 00000' },
    supportEmail: { type: String, default: 'support@kaamchowk.in' },
    defaultCity: { type: String, default: 'Indore' },
  },
  { timestamps: true }
);

export const PlatformSetting = mongoose.model('PlatformSetting', platformSettingSchema);
