// middleware/errorHandler.js
// Global error handler — catches anything thrown in async routes

function errorHandler(err, req, res, next) {
  console.error(`[${new Date().toISOString()}] ERROR ${req.method} ${req.path}:`, err.message)

  // Joi / validation errors from express-async-errors
  if (err.isJoi) {
    return res.status(422).json({ error: 'Validation failed', details: err.details.map(d => d.message) })
  }

  // SQLite constraint errors
  if (err.code === 'SQLITE_CONSTRAINT_PRIMARYKEY') {
    return res.status(409).json({ error: 'Part number already exists' })
  }
  if (err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
    return res.status(409).json({ error: 'Referenced part does not exist' })
  }
  if (err.code === 'SQLITE_CONSTRAINT') {
    return res.status(409).json({ error: 'Database constraint violation: ' + err.message })
  }

  // JWT errors (if not caught in middleware)
  if (err.name === 'JsonWebTokenError') return res.status(401).json({ error: 'Invalid token' })
  if (err.name === 'TokenExpiredError') return res.status(401).json({ error: 'Session expired' })

  const status = err.status || err.statusCode || 500
  res.status(status).json({
    error: status === 500 ? 'Internal server error' : err.message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  })
}

module.exports = errorHandler
