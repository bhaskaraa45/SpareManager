// routes/auth.js
// POST /api/auth/login
// POST /api/auth/logout
// GET  /api/auth/me
// PUT  /api/auth/change-password
// POST /api/auth/forgot-password
// POST /api/auth/verify-otp
// POST /api/auth/reset-password

const router = require('express').Router()
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { getDb } = require('../lib/database')
const { signToken, requireAuth } = require('../middleware/auth')
const { validate, schemas } = require('../middleware/validate')
const { sendOtpEmail } = require('../lib/mailer')

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_in_prod'

// ── POST /api/auth/login ────────────────────────────────────
router.post('/login', validate(schemas.login), async (req, res) => {
  const { username, password } = req.body
  const db = getDb()

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username)
  if (!user) {
    console.log("No user found");
    await bcrypt.compare(password, '$2a$12$invalidhashtopreventtiming000000000000000000000')
    return res.status(401).json({ error: 'Invalid username or password' })
  }

  console.log(user);
  console.log(password);
  console.log(user.password);
``
  const valid = await bcrypt.compare(password, user.password)
  if (!valid) return res.status(401).json({ error: 'Invalid username or password' })

  db.prepare(`UPDATE users SET last_login = datetime('now') WHERE id = ?`).run(user.id)

  const token = signToken({ id: user.id, username: user.username, role: user.role })

  res.json({
    token,
    user: { id: user.id, username: user.username, role: user.role, name: user.name, email: user.email },
  })
})

// ── GET /api/auth/me ────────────────────────────────────────
router.get('/me', requireAuth, (req, res) => {
  const db = getDb()
  const user = db.prepare('SELECT id, username, role, name, email FROM users WHERE id = ?').get(req.user.id)
  if (!user) return res.status(404).json({ error: 'User not found' })
  res.json({ user })
})

// ── POST /api/auth/logout ───────────────────────────────────
router.post('/logout', requireAuth, (req, res) => {
  res.json({ message: 'Logged out successfully' })
})

// ── PUT /api/auth/change-password ──────────────────────────
router.put('/change-password', requireAuth, validate(schemas.changePassword), async (req, res) => {
  const { oldPassword, newPassword } = req.body
  const db = getDb()

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)
  if (!user) return res.status(404).json({ error: 'User not found' })

  const valid = await bcrypt.compare(oldPassword, user.password)
  if (!valid) return res.status(401).json({ error: 'Current password is incorrect' })

  const hash = await bcrypt.hash(newPassword, 12)
  db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hash, user.id)

  res.json({ message: 'Password updated successfully' })
})

// ── POST /api/auth/forgot-password ─────────────────────────
router.post('/forgot-password', validate(schemas.forgotPassword), async (req, res) => {
  const { email } = req.body
  const db = getDb()

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email)

  // Always respond 200 to prevent email enumeration
  if (!user) {
    return res.json({ message: 'If that email is registered, you will receive an OTP.' })
  }

  // Generate 6-digit OTP
  const otp = String(Math.floor(100000 + Math.random() * 900000))
  const otpHash = await bcrypt.hash(otp, 10)
  const expires = new Date(Date.now() + 10 * 60 * 1000).toISOString() // 10 min

  db.prepare('UPDATE users SET otp_hash = ?, otp_expires_at = ? WHERE id = ?')
    .run(otpHash, expires, user.id)

  await sendOtpEmail(email, otp)

  res.json({ message: 'If that email is registered, you will receive an OTP.' })
})

// ── POST /api/auth/verify-otp ──────────────────────────────
router.post('/verify-otp', validate(schemas.verifyOtp), async (req, res) => {
  const { email, otp } = req.body
  const db = getDb()

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email)
  if (!user || !user.otp_hash || !user.otp_expires_at) {
    return res.status(400).json({ error: 'Invalid or expired OTP' })
  }

  if (new Date() > new Date(user.otp_expires_at)) {
    return res.status(400).json({ error: 'OTP has expired. Please request a new one.' })
  }

  const valid = await bcrypt.compare(otp, user.otp_hash)
  if (!valid) return res.status(400).json({ error: 'Invalid OTP' })

  // Clear OTP from DB
  db.prepare('UPDATE users SET otp_hash = NULL, otp_expires_at = NULL WHERE id = ?').run(user.id)

  // Issue short-lived reset token
  const resetToken = jwt.sign(
    { id: user.id, purpose: 'reset' },
    JWT_SECRET,
    { expiresIn: '15m', issuer: 'sparemanager' }
  )

  res.json({ resetToken })
})

// ── POST /api/auth/reset-password ──────────────────────────
router.post('/reset-password', validate(schemas.resetPassword), async (req, res) => {
  const { resetToken, newPassword } = req.body

  let payload
  try {
    payload = jwt.verify(resetToken, JWT_SECRET, { issuer: 'sparemanager' })
  } catch {
    return res.status(400).json({ error: 'Invalid or expired reset token' })
  }

  if (payload.purpose !== 'reset') {
    return res.status(400).json({ error: 'Invalid reset token' })
  }

  const db = getDb()
  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(payload.id)
  if (!user) return res.status(404).json({ error: 'User not found' })

  const hash = await bcrypt.hash(newPassword, 12)
  db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hash, user.id)

  res.json({ message: 'Password reset successfully. You can now log in.' })
})

module.exports = router
