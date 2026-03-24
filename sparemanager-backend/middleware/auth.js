// middleware/auth.js
// JWT authentication + role-based access control

const jwt = require('jsonwebtoken')

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_in_prod'

// ── Token helpers ──────────────────────────────────────────
function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
    issuer: 'sparemanager',
  })
}

function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET, { issuer: 'sparemanager' })
}

// ── Middleware: require valid JWT ──────────────────────────
function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null
    if (!token) return res.status(401).json({ error: 'No token provided' })
    req.user = verifyToken(token)
    next()
  } catch (err) {
    if (err.name === 'TokenExpiredError')
      return res.status(401).json({ error: 'Session expired, please login again' })
    return res.status(401).json({ error: 'Invalid token' })
  }
}

// ── Middleware: require specific roles ─────────────────────
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated' })
    if (!roles.includes(req.user.role))
      return res.status(403).json({ error: `Role '${req.user.role}' is not allowed for this action` })
    next()
  }
}

module.exports = { signToken, verifyToken, requireAuth, requireRole }
