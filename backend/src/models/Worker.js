import mongoose from 'mongoose';

const skillEntrySchema = new mongoose.Schema(
  {
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    categorySlug: { type: String, required: true, lowercase: true, trim: true },
    categoryName: { type: String, required: true, trim: true },
    categoryNameHi: { type: String, trim: true, default: '' },
    subcategoryNames: [{ type: String, trim: true }],
    isPrimary: { type: Boolean, default: false },
  },
  { _id: false }
);

const pricingSchema = new mongoose.Schema(
  {
    pricingType: {
      type: String,
      enum: ['not_provided', 'visit_charge', 'starting_price', 'hourly', 'fixed', 'quotation'],
      default: 'not_provided',
    },
    amount: { type: Number, min: 0, default: null },
    currency: { type: String, default: 'INR' },
    labourNote: { type: String, trim: true, maxlength: 200, default: '' },
    materialSeparateNote: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { _id: false }
);

const workerSchema = new mongoose.Schema(
  {
    // Basic info — name is optional for low-friction registration
    name: { type: String, trim: true, maxlength: 100, default: '' },
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: [/^\+?[1-9]\d{9,14}$/, 'Provide a valid phone number with country code or 10-digit Indian mobile'],
    },
    whatsappNumber: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (v) => !v || /^\+?[1-9]\d{9,14}$/.test(v),
        message: 'Invalid WhatsApp number format',
      },
    },
    phoneDisplayConsent: {
      type: Boolean,
      required: true,
      default: false,
    },
    consentRecordedAt: { type: Date, default: null },

    // Multiple skills on a single mobile account
    skills: {
      type: [skillEntrySchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one service skill is required',
      },
    },

    experienceYears: { type: Number, min: 0, max: 70, default: null },

    // Geospatial approximate working area (never exact home address)
    location: {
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
          message: 'GeoJSON coordinates [longitude, latitude] required',
        },
      },
    },
    city: { type: String, required: true, trim: true, maxlength: 80, index: true },
    cityId: { type: mongoose.Schema.Types.ObjectId, ref: 'City', default: null },
    locality: { type: String, required: true, trim: true, maxlength: 120, index: true },
    localityId: { type: mongoose.Schema.Types.ObjectId, ref: 'Locality', default: null },
    pincode: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (v) => !v || /^[1-9][0-9]{5}$/.test(v),
        message: 'PIN code must be 6 digits',
      },
      index: true,
    },
    serviceRadiusKm: { type: Number, min: 1, max: 100, default: 5 },

    registrationSource: {
      type: String,
      enum: ['self', 'admin_assisted', 'field_representative', 'business_partnership'],
      default: 'self',
      index: true,
    },
    registrationTier: {
      type: String,
      enum: ['basic', 'advanced'],
      default: 'basic',
    },

    listingStatus: {
      type: String,
      enum: ['active', 'inactive', 'suspended'],
      default: 'active',
      index: true,
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    rejectionReason: { type: String, trim: true, maxlength: 300, default: '' },

    // Earned verification flags — NEVER auto-assumed true
    verification: {
      phoneVerified: { type: Boolean, default: false },
      identityChecked: { type: Boolean, default: false },
      skillDocChecked: { type: Boolean, default: false },
      adminApproved: { type: Boolean, default: false },
      verifiedAt: { type: Date, default: null },
      verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    },

    availabilityStatus: {
      type: String,
      enum: ['unknown', 'available', 'busy', 'unavailable'],
      default: 'unknown',
      index: true,
    },
    lastAvailabilityConfirmation: { type: Date, default: null },

    pricing: { type: pricingSchema, default: () => ({}) },

    // Optional advanced profile fields
    profileImage: { type: String, trim: true, default: '' },
    workPhotos: [{ type: String, trim: true }],
    bio: { type: String, trim: true, maxlength: 800, default: '' },
    workingHours: { type: String, trim: true, maxlength: 120, default: '' },
    languages: [{ type: String, trim: true }],

    // Transparency & compliance flags
    isDemoData: { type: Boolean, default: false, index: true },
    isSponsored: { type: Boolean, default: false }, // Sponsored never implies verified

    // Moderated feedback summary (computed only from approved reviews)
    ratingSummary: {
      average: { type: Number, default: null },
      count: { type: Number, default: 0 },
    },

    stats: {
      profileViews: { type: Number, default: 0 },
      phoneClicks: { type: Number, default: 0 },
      whatsappClicks: { type: Number, default: 0 },
    },

    // PRIVATE FIELDS — NEVER EXPOSE IN PUBLIC RESPONSES
    privateNotes: { type: String, trim: true, select: false, default: '' },
    verificationDocsMeta: {
      idType: { type: String, trim: true, default: '' },
      referenceNote: { type: String, trim: true, default: '' },
      checkedByAdminId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    },
    addedByAdmin: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', select: false, default: null },
  },
  { timestamps: true }
);

workerSchema.index({ location: '2dsphere' });
workerSchema.index({ 'skills.categorySlug': 1, approvalStatus: 1, listingStatus: 1 });
workerSchema.index({ city: 1, locality: 1, approvalStatus: 1 });

/**
 * Returns strictly public listing safe representation.
 * Never leaks privateNotes, verificationDocsMeta, or unconsented phone numbers.
 */
workerSchema.methods.toPublicJSON = function toPublicJSON(distanceKm = null) {
  const canExposePhone =
    this.phoneDisplayConsent === true &&
    this.approvalStatus === 'approved' &&
    this.listingStatus === 'active';

  // Slightly snap public coordinates to ~150m grid so exact home location is never pinpointed
  const [rawLng, rawLat] = this.location?.coordinates || [0, 0];
  const approxLng = Math.round(rawLng * 1000) / 1000;
  const approxLat = Math.round(rawLat * 1000) / 1000;

  return {
    id: this._id,
    name: this.name || null,
    phone: canExposePhone ? this.phone : null,
    whatsappNumber: canExposePhone ? this.whatsappNumber || this.phone : null,
    phoneDisplayConsent: Boolean(this.phoneDisplayConsent),
    skills: this.skills || [],
    experienceYears: this.experienceYears !== undefined ? this.experienceYears : null,
    approximateLocation: {
      type: 'Point',
      coordinates: [approxLng, approxLat],
    },
    city: this.city,
    locality: this.locality,
    pincode: this.pincode || null,
    serviceRadiusKm: this.serviceRadiusKm,
    distanceKm: distanceKm !== null ? Number(distanceKm.toFixed(2)) : null,
    registrationTier: this.registrationTier,
    verification: {
      phoneVerified: Boolean(this.verification?.phoneVerified),
      identityChecked: Boolean(this.verification?.identityChecked),
      skillDocChecked: Boolean(this.verification?.skillDocChecked),
      adminApproved: Boolean(this.verification?.adminApproved),
    },
    availabilityStatus: this.availabilityStatus || 'unknown',
    lastAvailabilityConfirmation: this.lastAvailabilityConfirmation || null,
    pricing:
      this.pricing && this.pricing.pricingType !== 'not_provided'
        ? {
            pricingType: this.pricing.pricingType,
            amount: this.pricing.amount,
            currency: this.pricing.currency || 'INR',
            labourNote: this.pricing.labourNote || '',
            materialSeparateNote: this.pricing.materialSeparateNote || '',
          }
        : null,
    profileImage: this.profileImage || '',
    workPhotos: this.workPhotos || [],
    bio: this.bio || '',
    workingHours: this.workingHours || '',
    languages: this.languages || [],
    isDemoData: Boolean(this.isDemoData),
    isSponsored: Boolean(this.isSponsored),
    ratingSummary:
      this.ratingSummary && this.ratingSummary.count > 0
        ? {
            average: Number(this.ratingSummary.average.toFixed(1)),
            count: this.ratingSummary.count,
          }
        : null,
    createdAt: this.createdAt,
  };
};

export const Worker = mongoose.model('Worker', workerSchema);
