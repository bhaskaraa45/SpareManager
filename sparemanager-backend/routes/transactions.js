// routes/transactions.js
// POST /api/transactions        — stock in / out
// GET  /api/transactions        — list with filters/pagination
// GET  /api/transactions/:id    — single transaction

const router = require('express').Router()
const { getDb } = require('../lib/database')
const { requireAuth, requireRole } = require('../middleware/auth')
const { validate, schemas } = require('../middleware/validate')

router.use(requireAuth)

// POST /api/transactions — process stock movement
router.post('/', requireRole('admin', 'operator'), validate(schemas.transaction), (req, res) => {
  const db = getDb()
  const { partNo, type, qty, remarks } = req.body

  const item = db.prepare('SELECT * FROM master WHERE part_no = ?').get(partNo)
  if (!item) return res.status(404).json({ error: `Part ${partNo} not found` })

  if (type === 'OUT' && item.qty < qty) {
    return res.status(422).json({
      error: `Insufficient stock. Available: ${item.qty}, Requested: ${qty}`,
      available: item.qty,
    })
  }

  const newQty = type === 'IN' ? item.qty + qty : item.qty - qty
  const isLowAfter = newQty <= item.min_level

  const updateMaster = db.prepare(`
    UPDATE master SET qty = ?, updated_at = datetime('now') WHERE part_no = ?
  `)
  const insertTx = db.prepare(`
    INSERT INTO transactions (part_no, type, qty, balance, remarks, created_by)
    VALUES (?, ?, ?, ?, ?, ?)
  `)

  let txId
  db.transaction(() => {
    updateMaster.run(newQty, partNo)
    const info = insertTx.run(partNo, type, qty, newQty, remarks || '', req.user.username)
    txId = info.lastInsertRowid
  })()

  res.status(201).json({
    transaction: { id: txId, partNo, type, qty, balance: newQty, remarks },
    item: { ...item, qty: newQty },
    alert: isLowAfter ? {
      lowStock: true,
      message: `⚠ ${partNo} is at or below minimum level (${newQty} ≤ ${item.min_level})`,
    } : null,
  })
})

// GET /api/transactions — list with filters + pagination
router.get('/', (req, res) => {
  const db = getDb()
  const {
    partNo, type, from, to,
    page = 1, limit = 50,
  } = req.query

  const offset = (parseInt(page) - 1) * parseInt(limit)

  let sql = `
    SELECT t.*, m.description, m.vde, m.location
    FROM transactions t
    LEFT JOIN master m ON t.part_no = m.part_no
    WHERE 1=1
  `
  const params = []

  if (partNo) { sql += ' AND t.part_no LIKE ?'; params.push(`%${partNo}%`) }
  if (type)   { sql += ' AND t.type = ?'; params.push(type) }
  if (from)   { sql += ' AND t.created_at >= ?'; params.push(from) }
  if (to)     { sql += ' AND t.created_at <= ?'; params.push(to + ' 23:59:59') }

  const countSql = sql.replace(
    'SELECT t.*, m.description, m.vde, m.location', 'SELECT COUNT(*) AS total'
  )
  const { total } = db.prepare(countSql).get(...params)

  sql += ' ORDER BY t.id DESC LIMIT ? OFFSET ?'
  params.push(parseInt(limit), offset)

  const rows = db.prepare(sql).all(...params)

  res.json({
    transactions: rows,
    pagination: {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(total / parseInt(limit)),
    },
  })
})

// GET /api/transactions/:id — single transaction
router.get('/:id', (req, res) => {
  const db = getDb()
  const tx = db.prepare(`
    SELECT t.*, m.description, m.location
    FROM transactions t
    LEFT JOIN master m ON t.part_no = m.part_no
    WHERE t.id = ?
  `).get(req.params.id)
  if (!tx) return res.status(404).json({ error: 'Transaction not found' })
  res.json(tx)
})

module.exports = router
