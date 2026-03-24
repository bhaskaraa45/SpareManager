// server.js
// SpareManager Pro — Express Backend

require('dotenv').config()
require('express-async-errors')

const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const rateLimit = require('express-rate-limit')

const errorHandler = require('./middleware/errorHandler')

const authRoutes = require('./routes/auth')
const masterRoutes = require('./routes/master')
const transactionRoutes = require('./routes/transactions')
const exportRoutes = require('./routes/export')
const usersRoutes = require('./routes/users')

const app = express()
const PORT = process.env.PORT || 4000

// ── Security headers ───────────────────────────────────────
app.use(helmet())

// ── CORS — allow only the Next.js frontend ─────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}))

// ── Body parser ────────────────────────────────────────────
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true }))

// ── Request logging (dev only) ─────────────────────────────
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'))
}

// ── Rate limiting ──────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500,
  message: { error: 'Too many requests, please slow down' },
  standardHeaders: true,
  legacyHeaders: false,
})

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,                 // max 10 login attempts per 15 min per IP
  message: { error: 'Too many login attempts, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
})

app.use('/api/', globalLimiter)
app.use('/api/auth/login', authLimiter)

// ── Health check ───────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'SpareManager Pro API',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV || 'development',
  })
})

// ── API Routes ─────────────────────────────────────────────
app.use('/api/auth', authRoutes)
app.use('/api/users', usersRoutes)
app.use('/api/master', masterRoutes)
app.use('/api/transactions', transactionRoutes)
app.use('/api/export', exportRoutes)

// ── 404 handler ────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` })
})

// ── Global error handler ───────────────────────────────────
app.use(errorHandler)

// ── Start ──────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🔧 SpareManager Pro API`)
  console.log(`   ➜ http://localhost:${PORT}`)
  console.log(`   ➜ Health: http://localhost:${PORT}/health`)
  console.log(`   ➜ Env: ${process.env.NODE_ENV || 'development'}\n`)
})

module.exports = app
