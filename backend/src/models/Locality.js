import mongoose from 'mongoose';

const localitySchema = new mongoose.Schema(
  {
    city: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'City',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    nameHi: { type: String, trim: true, maxlength: 120, default: '' },
    slug: { type: String, required: true, lowercase: true, trim: true },
    pincode: {
      type: String,
      required: true,
      trim: true,
      match: [/^[1-9][0-9]{5}$/, 'Invalid 6-digit Indian PIN code'],
      index: true,
    },
    center: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
    },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

localitySchema.index({ center: '2dsphere' });
localitySchema.index({ city: 1, slug: 1 }, { unique: true });

export const Locality = mongoose.model('Locality', localitySchema);
