import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import {
  Admin,
  BusinessProfile,
  Category,
  City,
  Locality,
  PlatformSetting,
  Subcategory,
  Worker,
} from '../models/index.js';
import { SEED_CATEGORIES, SEED_CITIES, SEED_DEMO_WORKERS } from './seedData.js';

const slugify = (str) =>
  str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

export async function runSeed({ closeConnection = true } = {}) {
  await connectDB();

  // 1. Platform Settings
  await PlatformSetting.findOneAndUpdate(
    { key: 'global' },
    {
      $setOnInsert: {
        key: 'global',
        brandName: 'KAAMCHOWK',
        primaryTagline: 'Har Kaam, Ek Hi Jagah.',
        secondaryTagline: 'Find Local. Connect Directly.',
        defaultRadiiKm: [2, 3, 5, 10],
        minResultsBeforeExpand: 3,
        autoApproveSelfRegistrations: false,
        showDemoBanner: true,
        defaultCity: 'Indore',
      },
    },
    { upsert: true, new: true }
  );

  // 2. Seed Initial Admin (idempotent)
  const adminEmail = env.adminSeedEmail.toLowerCase();
  const existingAdmin = await Admin.findOne({ email: adminEmail });
  if (!existingAdmin) {
    const passwordHash = await Admin.hashPassword(env.adminSeedPassword);
    await Admin.create({
      name: env.adminSeedName,
      email: adminEmail,
      passwordHash,
      role: 'super_admin',
      isActive: true,
    });
    console.log(`[Seed] Created Admin: ${adminEmail}`);
  }

  // 3. Seed Categories & Subcategories
  const categoryMap = new Map();
  for (const catDef of SEED_CATEGORIES) {
    const { subcategories = [], ...catFields } = catDef;
    const cat = await Category.findOneAndUpdate(
      { slug: catFields.slug },
      { $set: { ...catFields, isActive: true } },
      { upsert: true, new: true }
    );
    categoryMap.set(cat.slug, cat);

    for (let i = 0; i < subcategories.length; i += 1) {
      const subName = subcategories[i];
      const subSlug = `${cat.slug}-${slugify(subName)}`;
      await Subcategory.findOneAndUpdate(
        { slug: subSlug },
        {
          $set: {
            category: cat._id,
            name: subName,
            slug: subSlug,
            sortOrder: i + 1,
            isActive: true,
          },
        },
        { upsert: true }
      );
    }
  }
  console.log(`[Seed] Synced ${categoryMap.size} categories`);

  // 4. Seed Cities & Localities
  const cityDocMap = new Map();
  const localityDocMap = new Map();
  for (const cityDef of SEED_CITIES) {
    const { localities = [], ...cityFields } = cityDef;
    const cityDoc = await City.findOneAndUpdate(
      { slug: cityFields.slug },
      { $set: { ...cityFields, isActive: true } },
      { upsert: true, new: true }
    );
    cityDocMap.set(cityDoc.name.toLowerCase(), cityDoc);

    for (const loc of localities) {
      const locDoc = await Locality.findOneAndUpdate(
        { city: cityDoc._id, slug: loc.slug },
        {
          $set: {
            city: cityDoc._id,
            name: loc.name,
            nameHi: loc.nameHi,
            slug: loc.slug,
            pincode: loc.pincode,
            center: { type: 'Point', coordinates: loc.coords },
            isActive: true,
          },
        },
        { upsert: true, new: true }
      );
      localityDocMap.set(`${cityDoc.name.toLowerCase()}:${loc.name.toLowerCase()}`, locDoc);
    }
  }
  console.log(`[Seed] Synced ${cityDocMap.size} cities & ${localityDocMap.size} localities`);

  // 5. Seed clearly labelled Demo Workers (idempotent by phone)
  let seededWorkers = 0;
  for (const w of SEED_DEMO_WORKERS) {
    const skills = w.skillSlugs
      .map((slug, idx) => {
        const cat = categoryMap.get(slug);
        if (!cat) return null;
        return {
          category: cat._id,
          categorySlug: cat.slug,
          categoryName: cat.name,
          categoryNameHi: cat.nameHi || '',
          isPrimary: idx === 0,
        };
      })
      .filter(Boolean);

    const cityDoc = cityDocMap.get(w.city.toLowerCase());
    const locDoc = localityDocMap.get(`${w.city.toLowerCase()}:${w.locality.toLowerCase()}`);

    await Worker.findOneAndUpdate(
      { phone: w.phone },
      {
        $setOnInsert: {
          name: w.name,
          phone: w.phone,
          whatsappNumber: w.whatsappNumber,
          phoneDisplayConsent: w.phoneDisplayConsent,
          consentRecordedAt: new Date(),
          skills,
          experienceYears: w.experienceYears,
          location: { type: 'Point', coordinates: w.coordinates },
          city: w.city,
          cityId: cityDoc?._id || null,
          locality: w.locality,
          localityId: locDoc?._id || null,
          pincode: w.pincode,
          serviceRadiusKm: w.serviceRadiusKm,
          registrationSource: w.registrationSource,
          registrationTier: w.registrationTier,
          listingStatus: 'active',
          approvalStatus: w.approvalStatus,
          verification: {
            ...w.verification,
            verifiedAt: w.verification.adminApproved ? new Date() : null,
          },
          availabilityStatus: w.availabilityStatus,
          lastAvailabilityConfirmation: new Date(),
          pricing: w.pricing,
          workingHours: w.workingHours || '',
          languages: w.languages || [],
          bio: w.bio || '',
          isDemoData: true,
        },
      },
      { upsert: true, new: true }
    );
    seededWorkers += 1;
  }
  console.log(`[Seed] Synced ${seededWorkers} clearly-labelled demo worker profiles`);

  // 6. Seed Demo Construction & Manufacturing Business Profiles
  const constructionCat = categoryMap.get('construction-contractor');
  const metalCat = categoryMap.get('metal-fabricator');
  await BusinessProfile.findOneAndUpdate(
    { phone: '+919826088001' },
    {
      $setOnInsert: {
        businessName: 'Malwa Civil & Construction Works (Demo)',
        businessType: 'contractor',
        ownerName: 'Harish Tiwari',
        phone: '+919826088001',
        whatsappNumber: '+919826088001',
        phoneDisplayConsent: true,
        city: 'Indore',
        locality: 'Vijay Nagar',
        location: { type: 'Point', coordinates: [75.8937, 22.7533] },
        categories: constructionCat ? [constructionCat._id] : [],
        capabilities: ['Turnkey House Construction', 'Renovation', 'RCC Slab Work'],
        description: 'Demo contractor profile supporting construction quotation workflows.',
        approvalStatus: 'approved',
        verification: { phoneVerified: true, businessVerified: false, adminApproved: true },
        isDemoData: true,
      },
    },
    { upsert: true }
  );

  await BusinessProfile.findOneAndUpdate(
    { phone: '+919826088002' },
    {
      $setOnInsert: {
        businessName: 'Narmada Steel & Gate Fabricators (Demo)',
        businessType: 'manufacturer',
        ownerName: 'Dinesh Panchal',
        phone: '+919826088002',
        whatsappNumber: '+919826088002',
        phoneDisplayConsent: true,
        city: 'Indore',
        locality: 'Rau',
        location: { type: 'Point', coordinates: [75.8058, 22.6345] },
        categories: metalCat ? [metalCat._id] : [],
        capabilities: ['Custom MS/SS Gates', 'Bulk Railings', 'Industrial Sheds', 'Sheet Bending'],
        description: 'Demo fabrication & custom manufacturing workshop supporting bulk RFQ orders.',
        approvalStatus: 'approved',
        verification: { phoneVerified: true, businessVerified: true, adminApproved: true },
        isDemoData: true,
      },
    },
    { upsert: true }
  );

  if (closeConnection) {
    process.exit(0);
  }
}

// Run directly when executed from CLI (`node src/seed/seed.js`)
const isDirectRun = process.argv[1] && process.argv[1].endsWith('seed.js');
if (isDirectRun) {
  runSeed({ closeConnection: true }).catch((err) => {
    console.error('[Seed] Failed:', err);
    process.exit(1);
  });
}
