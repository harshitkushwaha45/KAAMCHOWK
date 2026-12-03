import mongoose from 'mongoose';

const citySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    nameHi: { type: String, trim: true, maxlength: 100, default: '' },
    state: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    tier: {
      type: String,
      enum: ['tier_1', 'tier_2', 'tier_3'],
      default: 'tier_2',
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
        validate: {
          validator: (coords) =>
            Array.isArray(coords) &&
            coords.length === 2 &&
            coords[0] >= -180 &&
            coords[0] <= 180 &&
            coords[1] >= -90 &&
            coords[1] <= 90,
          message: 'Coordinates must be [longitude, latitude]',
        },
      },
    },
    isLaunchRegion: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

citySchema.index({ center: '2dsphere' });
citySchema.index({ name: 1, state: 1 });

export const City = mongoose.model('City', citySchema);
