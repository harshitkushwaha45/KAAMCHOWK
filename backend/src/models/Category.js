import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    nameHi: { type: String, trim: true, maxlength: 120, default: '' },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    group: {
      type: String,
      required: true,
      enum: [
        'home_services',
        'construction',
        'repair_maintenance',
        'manufacturing_fabrication',
        'commercial_industrial',
        'other',
      ],
      index: true,
    },
    workflowType: {
      type: String,
      required: true,
      enum: ['direct_contact', 'construction_quote', 'manufacturing_rfq'],
      default: 'direct_contact',
    },
    iconName: { type: String, trim: true, default: 'Wrench' },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    descriptionHi: { type: String, trim: true, maxlength: 500, default: '' },
    isMvpPriority: { type: Boolean, default: false },
    isPopular: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 100 },
  },
  { timestamps: true }
);

categorySchema.index({ group: 1, isActive: 1, sortOrder: 1 });
categorySchema.index({ name: 'text', nameHi: 'text', description: 'text' });

export const Category = mongoose.model('Category', categorySchema);
