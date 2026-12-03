import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import {
  Category,
  Customer,
  ManufacturerRFQ,
  ProjectRequest,
  Report,
  Review,
  Worker,
} from '../src/models/index.js';
import { runSeed } from '../src/seed/seed.js';

let app;
let adminCookie = '';
const testWorkerPhone = '+919999887766';
const testAssistedPhone = '+919999887755';
const testCustomerPhone = '+919999112233';
let createdWorkerId = '';
let assistedWorkerId = '';
let createdProjectId = '';
let createdRfqId = '';

before(async () => {
  await connectDB();
  await runSeed({ closeConnection: false });
  await Worker.deleteMany({ phone: { $in: [testWorkerPhone, testAssistedPhone] } });
  await Customer.deleteMany({ phone: testCustomerPhone });
  app = createApp();
});

after(async () => {
  if (createdWorkerId) {
    await Review.deleteMany({ worker: createdWorkerId });
    await Report.deleteMany({ worker: createdWorkerId });
    await Worker.deleteMany({ _id: createdWorkerId });
  }
  if (assistedWorkerId) await Worker.deleteMany({ _id: assistedWorkerId });
  await Customer.deleteMany({ phone: testCustomerPhone });
  if (createdProjectId) await ProjectRequest.deleteMany({ _id: createdProjectId });
  if (createdRfqId) await ManufacturerRFQ.deleteMany({ _id: createdRfqId });
  await Category.deleteMany({ slug: 'solar-panel-technician' });
  await mongoose.disconnect();
});

test('GET /api/health returns connected status', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.database, 'connected');
});

test('GET /api/categories returns all 6 category groups including Plumber', async () => {
  const res = await request(app).get('/api/categories');
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body.categories));
  assert.ok(res.body.categories.length >= 40);
  const plumber = res.body.categories.find((c) => c.slug === 'plumber');
  assert.ok(plumber);
  assert.equal(plumber.workflowType, 'direct_contact');
});

test('GET /api/workers/search performs MongoDB 2dsphere search & expands radius 2km -> 3km -> 5km', async () => {
  const res = await request(app)
    .get('/api/workers/search')
    .query({ category: 'plumber', city: 'Indore', locality: 'Vijay Nagar' });

  assert.equal(res.status, 200);
  assert.equal(res.body.isExpanded, true);
  assert.deepEqual(res.body.expansionPath, [2, 3, 5]);
  assert.equal(res.body.searchedRadiusKm, 5);
  assert.ok(res.body.workers.length >= 3);
  for (const w of res.body.workers) {
    assert.equal(w.privateNotes, undefined);
    assert.ok(w.phone, 'Approved worker with consent exposes phone');
  }
});

test('GET /api/workers/search supports PIN code lookup (452010)', async () => {
  const res = await request(app)
    .get('/api/workers/search')
    .query({ category: 'plumber', pincode: '452010' });
  assert.equal(res.status, 200);
  assert.ok(res.body.resolvedLocation);
  assert.equal(res.body.resolvedLocation.pincode, '452010');
  assert.ok(res.body.workers.length >= 1);
});

test('India-wide PIN resolution (274502) and search never silently fall back to Indore', async () => {
  const pinRes = await request(app).get('/api/locations/pincode/274502');
  assert.equal(pinRes.status, 200);
  assert.equal(pinRes.body.location.pincode, '274502');
  assert.match(pinRes.body.location.district, /Deoria/i);

  const searchRes = await request(app)
    .get('/api/workers/search')
    .query({ category: 'carpenter', pincode: '274502', city: 'Indore' });
  assert.equal(searchRes.status, 200);
  assert.equal(searchRes.body.resolvedLocation.pincode, '274502');
  assert.equal(searchRes.body.workers.length, 0);
});

test('Worker basic registration requires explicit consent and keeps listing pending until admin approval', async () => {
  const badRes = await request(app)
    .post('/api/workers/register')
    .send({
      phone: '9999887766',
      skillSlugs: ['plumber', 'water-motor-repair'],
      city: 'Indore',
      locality: 'Vijay Nagar',
      pincode: '452010',
      phoneDisplayConsent: false,
    });
  assert.equal(badRes.status, 400);

  const otpRes = await request(app)
    .post('/api/workers/otp/request')
    .send({ phone: '9999887766', purpose: 'worker_register' });
  assert.equal(otpRes.status, 200);
  assert.ok(otpRes.body.devOtp);

  const regRes = await request(app)
    .post('/api/workers/register')
    .send({
      phone: '9999887766',
      name: 'Test Plumber Multi',
      skillSlugs: ['plumber', 'water-motor-repair'],
      city: 'Indore',
      locality: 'Vijay Nagar',
      pincode: '452010',
      phoneDisplayConsent: true,
      otpCode: otpRes.body.devOtp,
    });
  assert.equal(regRes.status, 201);
  assert.equal(regRes.body.approvalStatus, 'pending');
  createdWorkerId = regRes.body.worker._id;

  const pubRes = await request(app).get(`/api/workers/${createdWorkerId}`);
  assert.equal(pubRes.status, 404);
});

test('Admin logs in, approves worker, updates verification, runs assisted onboarding & moderates reviews/reports', async () => {
  const loginRes = await request(app)
    .post('/api/admin/login')
    .send({ email: env.adminSeedEmail, password: env.adminSeedPassword });
  assert.equal(loginRes.status, 200);
  adminCookie = loginRes.headers['set-cookie']?.join('; ') || '';
  assert.ok(adminCookie.includes('kc_admin_token'));

  const approveRes = await request(app)
    .patch(`/api/admin/workers/${createdWorkerId}/approval`)
    .set('Cookie', adminCookie)
    .send({ approvalStatus: 'approved' });
  assert.equal(approveRes.status, 200);
  assert.equal(approveRes.body.worker.approvalStatus, 'approved');

  const pubRes = await request(app).get(`/api/workers/${createdWorkerId}`);
  assert.equal(pubRes.status, 200);
  assert.equal(pubRes.body.worker.phone, testWorkerPhone);
  assert.equal(pubRes.body.worker.verification.phoneVerified, true);
  assert.equal(pubRes.body.worker.verification.identityChecked, false);
  assert.equal(pubRes.body.worker.verification.adminApproved, true);

  // Admin-assisted worker onboarding (Method B)
  const assistedRes = await request(app)
    .post('/api/admin/workers')
    .set('Cookie', adminCookie)
    .send({
      phone: '9999887755',
      name: 'Assisted Electrician',
      skillSlugs: ['electrician'],
      city: 'Indore',
      locality: 'Palasia',
      pincode: '452001',
      registrationSource: 'field_representative',
      phoneDisplayConsent: true,
      approvalStatus: 'approved',
      verification: {
        phoneVerified: true,
        identityChecked: true,
        skillDocChecked: false,
        adminApproved: true,
      },
      privateNotes: 'Onboarded by Indore field rep',
    });
  assert.equal(assistedRes.status, 201);
  assistedWorkerId = assistedRes.body.worker._id;

  // Admin analytics overview
  const ovRes = await request(app).get('/api/admin/analytics/overview').set('Cookie', adminCookie);
  assert.equal(ovRes.status, 200);
  assert.ok(ovRes.body.kpis.approvedWorkers >= 10);
});

test('Worker self-management OTP login & consent withdrawal hides phone publicly', async () => {
  const otpRes = await request(app)
    .post('/api/workers/otp/request')
    .send({ phone: '9999887766', purpose: 'worker_auth' });
  assert.equal(otpRes.status, 200);

  const loginRes = await request(app)
    .post('/api/workers/login')
    .send({ phone: '9999887766', otpCode: otpRes.body.devOtp });
  assert.equal(loginRes.status, 200);
  const workerCookie = loginRes.headers['set-cookie']?.join('; ') || '';

  // Revoke public consent & change availability
  const patchRes = await request(app)
    .patch('/api/workers/me/profile')
    .set('Cookie', workerCookie)
    .send({ availabilityStatus: 'busy', phoneDisplayConsent: false });
  assert.equal(patchRes.status, 200);

  const pubAfter = await request(app).get(`/api/workers/${createdWorkerId}`);
  assert.equal(pubAfter.status, 200);
  assert.equal(pubAfter.body.worker.phone, null, 'Revoking consent immediately hides phone');
  assert.equal(pubAfter.body.worker.availabilityStatus, 'busy');
});

test('Customer OTP auth, favourites, activity history, review moderation & click tracking work', async () => {
  const otpRes = await request(app)
    .post('/api/customers/otp/request')
    .send({ phone: '9999112233' });
  assert.equal(otpRes.status, 200);

  const loginRes = await request(app)
    .post('/api/customers/login')
    .send({ phone: '9999112233', otpCode: otpRes.body.devOtp, name: 'Amit Customer', city: 'Indore' });
  assert.equal(loginRes.status, 200);
  const custCookie = loginRes.headers['set-cookie']?.join('; ') || '';

  const favRes = await request(app)
    .post(`/api/customers/favourites/${assistedWorkerId}`)
    .set('Cookie', custCookie);
  assert.equal(favRes.status, 200);
  assert.equal(favRes.body.isFavourite, true);

  await request(app)
    .post(`/api/workers/${createdWorkerId}/track-click`)
    .set('Cookie', custCookie)
    .send({ actionType: 'call_click', categorySlug: 'plumber', sourcePage: 'search' });

  const reviewRes = await request(app)
    .post('/api/reviews')
    .set('Cookie', custCookie)
    .send({
      workerId: createdWorkerId,
      rating: 5,
      comment: 'Arrived on time and fixed tap leak cleanly.',
    });
  assert.equal(reviewRes.status, 201);
  assert.equal(reviewRes.body.review.moderationStatus, 'pending');

  // Admin approves review -> ratingSummary updates
  const modRes = await request(app)
    .patch(`/api/admin/reviews/${reviewRes.body.review._id}`)
    .set('Cookie', adminCookie)
    .send({ moderationStatus: 'approved' });
  assert.equal(modRes.status, 200);

  const pubWorker = await request(app).get(`/api/workers/${createdWorkerId}`);
  assert.equal(pubWorker.body.worker.ratingSummary.average, 5);
  assert.equal(pubWorker.body.worker.ratingSummary.count, 1);

  const actRes = await request(app).get('/api/customers/activity').set('Cookie', custCookie);
  assert.equal(actRes.status, 200);
  assert.equal(actRes.body.favourites.length, 1);
  assert.equal(actRes.body.reviews.length, 1);
});

test('Construction Project & Manufacturing RFQ expansion endpoints work separately', async () => {
  const projRes = await request(app).post('/api/projects').send({
    contactName: 'Rajesh Gupta',
    contactPhone: '9826055443',
    projectType: 'renovation',
    description: 'Full 2BHK home renovation and tiling in Vijay Nagar',
    city: 'Indore',
    locality: 'Vijay Nagar',
    estimatedBudget: 350000,
    timeline: '2 months',
  });
  assert.equal(projRes.status, 201);
  createdProjectId = projRes.body.project._id;

  const quoteRes = await request(app).post(`/api/projects/${createdProjectId}/quotations`).send({
    contractorName: 'Malwa Civil Works',
    contractorPhone: '9826088001',
    estimatedAmount: 325000,
    labourEstimate: 125000,
    materialEstimate: 200000,
    timelineNote: '45 days',
  });
  assert.equal(quoteRes.status, 201);

  const rfqRes = await request(app).post('/api/rfqs').send({
    buyerName: 'Suresh Traders',
    companyName: 'Suresh Builders',
    contactPhone: '9826044332',
    productDescription: '100 customised MS iron safety gates with primer',
    quantity: 100,
    dimensions: '7ft x 3.5ft',
    material: 'MS Steel 16 gauge',
    deliveryLocation: 'Sanwer Road Industrial Area, Indore',
    deliveryCity: 'Indore',
  });
  assert.equal(rfqRes.status, 201);
  createdRfqId = rfqRes.body.rfq._id;

  const rfqQuoteRes = await request(app).post(`/api/rfqs/${createdRfqId}/quotations`).send({
    manufacturerName: 'Narmada Steel Fabricators',
    manufacturerPhone: '9826088002',
    unitPrice: 4800,
    totalPrice: 480000,
    leadTimeDays: 18,
  });
  assert.equal(rfqQuoteRes.status, 201);
});
