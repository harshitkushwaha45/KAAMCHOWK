import mongoose from 'mongoose';

const subcategorySchema = new mongoose.Schema(
  {
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    nameHi: { type: String, trim: true, maxlength: 120, default: '' },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true, maxlength: 400, default: '' },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 100 },
  },
  { timestamps: true }
);

subcategorySchema.index({ category: 1, isActive: 1, sortOrder: 1 });

export const Subcategory = mongoose.model('Subcategory', subcategorySchema);
