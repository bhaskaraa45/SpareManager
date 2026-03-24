// routes/master.js
// GET    /api/master          — list all parts (with low-stock flag)
// POST   /api/master          — create new part
// GET    /api/master/:partNo  — get single part
// PUT    /api/master/:partNo  — update part metadata (not qty)
// DELETE /api/master/:partNo  — delete part (admin only)
// GET    /api/master/alerts   — get only low-stock items

const router = require('express').Router()
const { getDb } = require('../lib/database')
const { requireAuth, requireRole } = require('../middleware/auth')
const { validate, schemas } = require('../middleware/validate')

// All master routes require auth
router.use(requireAuth)

// GET /api/master — list all
router.get('/', (req, res) => {
  const db = getDb()
  const { search, abc, vde, lowStock } = req.query

  let sql = `
    SELECT *, 
      CASE WHEN qty <= min_level THEN 1 ELSE 0 END AS is_low_stock,
      (qty * unit_cost) AS stock_value
    FROM master WHERE 1=1
  `
  const params = []

  if (search) {
    sql += ' AND (part_no LIKE ? OR description LIKE ? OR make LIKE ? OR spare_type LIKE ?)'
    const q = `%${search}%`
    params.push(q, q, q, q)
  }
  if (abc) { sql += ' AND abc = ?'; params.push(abc) }
  if (vde) { sql += ' AND vde = ?'; params.push(vde) }
  if (lowStock === 'true') { sql += ' AND qty <= min_level' }

  sql += ' ORDER BY part_no ASC'

  const items = db.prepare(sql).all(...params)

  // Summary stats
  const stats = db.prepare(`
    SELECT
      COUNT(*) AS total_skus,
      SUM(CASE WHEN qty <= min_level THEN 1 ELSE 0 END) AS low_stock_count,
      SUM(qty * unit_cost) AS total_value,
      SUM(CASE WHEN vde = 'Vital' THEN 1 ELSE 0 END) AS critical_count
    FROM master
  `).get()

  res.json({ items, stats })
})

// GET /api/master/alerts — low stock only (for alarm system)
// NOTE: must be declared BEFORE /:partNo to avoid being shadowed
router.get('/alerts', (req, res) => {
  const db = getDb()
  const alerts = db.prepare(`
    SELECT part_no, description, qty, min_level, vde, location
    FROM master WHERE qty <= min_level ORDER BY vde DESC, qty ASC
  `).all()
  res.json({ alerts, count: alerts.length })
})

// GET /api/master/:partNo
router.get('/:partNo', (req, res) => {
  const db = getDb()
  const item = db.prepare('SELECT * FROM master WHERE part_no = ?').get(req.params.partNo.toUpperCase())
  if (!item) return res.status(404).json({ error: 'Part not found' })
  res.json(item)
})

// POST /api/master — create (admin/operator only)
router.post('/', requireRole('admin', 'operator'), validate(schemas.masterItem), (req, res) => {
  const db = getDb()
  const b = req.body

  // Check duplicate
  const existing = db.prepare('SELECT part_no FROM master WHERE part_no = ?').get(b.partNo)
  if (existing) return res.status(409).json({ error: `Part ${b.partNo} already exists` })

  const insert = db.prepare(`
    INSERT INTO master
      (part_no, spare_type, description, purpose, make, location,
       unit_cost, abc, vde, crit_index,
       score_stockout, score_lead, score_avail,
       min_level, max_level, qty, created_by)
    VALUES
      (@partNo, @spareType, @description, @purpose, @make, @location,
       @unitCost, @abc, @vde, @critIndex,
       @scoreStockout, @scoreLead, @scoreAvail,
       @minLevel, @maxLevel, @initialQty, @createdBy)
  `)

  const insertTx = db.prepare(`
    INSERT INTO transactions (part_no, type, qty, balance, remarks, created_by)
    VALUES (?, 'INIT', ?, ?, 'Initial registration', ?)
  `)

  db.transaction(() => {
    insert.run({ ...b, createdBy: req.user.username })
    if (b.initialQty > 0) {
      insertTx.run(b.partNo, b.initialQty, b.initialQty, req.user.username)
    }
  })()

  const created = db.prepare('SELECT * FROM master WHERE part_no = ?').get(b.partNo)
  res.status(201).json(created)
})

// PUT /api/master/:partNo — update metadata (admin/operator)
router.put('/:partNo', requireRole('admin', 'operator'), (req, res) => {
  const db = getDb()
  const partNo = req.params.partNo.toUpperCase()
  const item = db.prepare('SELECT * FROM master WHERE part_no = ?').get(partNo)
  if (!item) return res.status(404).json({ error: 'Part not found' })

  const allowed = ['spare_type', 'description', 'purpose', 'make', 'location', 'unit_cost',
    'abc', 'vde', 'crit_index', 'score_stockout', 'score_lead', 'score_avail',
    'min_level', 'max_level']
  const updates = {}
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key]
  }
  if (!Object.keys(updates).length) return res.status(400).json({ error: 'No valid fields to update' })

  const setClauses = Object.keys(updates).map(k => `${k} = @${k}`).join(', ')
  db.prepare(`UPDATE master SET ${setClauses}, updated_at = datetime('now') WHERE part_no = @partNo`)
    .run({ ...updates, partNo })

  const updated = db.prepare('SELECT * FROM master WHERE part_no = ?').get(partNo)
  res.json(updated)
})

// DELETE /api/master/:partNo — admin only
router.delete('/:partNo', requireRole('admin'), (req, res) => {
  const db = getDb()
  const partNo = req.params.partNo.toUpperCase()
  const item = db.prepare('SELECT part_no FROM master WHERE part_no = ?').get(partNo)
  if (!item) return res.status(404).json({ error: 'Part not found' })

  // Check for non-INIT transactions
  const txCount = db.prepare(
    "SELECT COUNT(*) AS cnt FROM transactions WHERE part_no = ? AND type != 'INIT'"
  ).get(partNo).cnt

  if (txCount > 0) {
    return res.status(409).json({
      error: `Cannot delete: ${txCount} transactions reference this part. Archive it instead.`,
    })
  }

  db.transaction(() => {
    db.prepare("DELETE FROM transactions WHERE part_no = ?").run(partNo)
    db.prepare("DELETE FROM master WHERE part_no = ?").run(partNo)
  })()

  res.json({ message: `${partNo} deleted successfully` })
})

module.exports = router
