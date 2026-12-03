/**
 * Recursively strips MongoDB operator keys starting with '$' or containing '.'
 * to mitigate NoSQL query injection on body/query payloads.
 */
export function sanitizeObject(value) {
  if (Array.isArray(value)) {
    return value.map(sanitizeObject);
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith('$') || k.includes('.')) continue;
      clean[k] = sanitizeObject(v);
    }
    return clean;
  }
  if (typeof value === 'string') {
    return value.replace(/[<>]/g, (c) => (c === '<' ? '&lt;' : '&gt;')).trim();
  }
  return value;
}

export function sanitizeMiddleware(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeObject(req.query);
  }
  next();
}
