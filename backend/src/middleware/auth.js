import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Admin, Customer, Worker } from '../models/index.js';

export const COOKIE_NAMES = {
  customer: 'kc_customer_token',
  worker: 'kc_worker_token',
  admin: 'kc_admin_token',
};

export function signRoleToken(payload, role) {
  const expiresIn = role === 'admin' ? env.adminJwtExpiresIn : env.jwtExpiresIn;
  return jwt.sign({ ...payload, role }, env.jwtSecret, { expiresIn });
}

export function setRoleCookie(res, role, token) {
  const cookieName = COOKIE_NAMES[role];
  const maxAgeMs = role === 'admin' ? 12 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
  res.cookie(cookieName, token, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    maxAge: maxAgeMs,
    path: '/',
  });
}

export function clearRoleCookie(res, role) {
  res.clearCookie(COOKIE_NAMES[role], {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    path: '/',
  });
}

function extractToken(req, role) {
  const cookieToken = req.cookies?.[COOKIE_NAMES[role]];
  if (cookieToken) return cookieToken;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export async function attachOptionalCustomer(req, _res, next) {
  try {
    const token = extractToken(req, 'customer');
    if (token) {
      const decoded = jwt.verify(token, env.jwtSecret);
      if (decoded?.role === 'customer' && decoded?.id) {
        const customer = await Customer.findById(decoded.id);
        if (customer && customer.isActive) req.customer = customer;
      }
    }
  } catch {
    // Ignore invalid optional token
  }
  next();
}

export async function requireCustomer(req, res, next) {
  try {
    const token = extractToken(req, 'customer');
    if (!token) return res.status(401).json({ error: 'Customer authentication required.' });
    const decoded = jwt.verify(token, env.jwtSecret);
    if (decoded?.role !== 'customer') return res.status(403).json({ error: 'Invalid role token.' });
    const customer = await Customer.findById(decoded.id);
    if (!customer || !customer.isActive) {
      return res.status(401).json({ error: 'Customer account unavailable.' });
    }
    req.customer = customer;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired customer session.' });
  }
}

export async function requireWorker(req, res, next) {
  try {
    const token = extractToken(req, 'worker');
    if (!token) return res.status(401).json({ error: 'Worker authentication required.' });
    const decoded = jwt.verify(token, env.jwtSecret);
    if (decoded?.role !== 'worker') return res.status(403).json({ error: 'Invalid role token.' });
    const worker = await Worker.findById(decoded.id);
    if (!worker) return res.status(401).json({ error: 'Worker listing not found.' });
    req.worker = worker;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired worker session.' });
  }
}

export async function requireAdmin(req, res, next) {
  try {
    const token = extractToken(req, 'admin');
    if (!token) return res.status(401).json({ error: 'Admin authentication required.' });
    const decoded = jwt.verify(token, env.jwtSecret);
    if (decoded?.role !== 'admin') return res.status(403).json({ error: 'Admin access denied.' });
    const admin = await Admin.findById(decoded.id);
    if (!admin || !admin.isActive) {
      return res.status(401).json({ error: 'Admin account inactive or not found.' });
    }
    req.admin = admin;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired admin session.' });
  }
}
