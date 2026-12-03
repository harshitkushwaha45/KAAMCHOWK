export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const issues = result.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      }));
      return res.status(400).json({
        error: issues[0]?.message || 'Validation failed',
        details: issues,
      });
    }
    req.validated = result.data;
    return next();
  };
}

export function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, _req, res, _next) {
  const status = err.statusCode || (err.name === 'ValidationError' ? 400 : 500);
  if (err.code === 11000) {
    return res.status(409).json({
      error: 'A record with this phone number or unique identifier already exists.',
    });
  }
  if (status >= 500) {
    console.error('[Server Error]', err);
  }
  return res.status(status).json({
    error: status >= 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message || 'Request failed',
  });
}
