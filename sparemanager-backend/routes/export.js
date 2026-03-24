// routes/export.js
// GET /api/export/transactions  — download full audit log as CSV
// GET /api/export/master        — download master list as CSV

const router = require('express').Router()
const { getDb } = require('../lib/database')
const { requireAuth } = require('../middleware/auth')

router.use(requireAuth)

function toCSV(rows, columns) {
  const header = columns.map(c => `"${c.label}"`).join(',')
  const lines = rows.map(row =>
    columns.map(c => {
      const val = row[c.key] ?? ''
      return `"${String(val).replace(/"/g, '""')}"`
    }).join(',')
  )
  return [header, ...lines].join('\r\n')
}

// GET /api/export/transactions
router.get('/transactions', (req, res) => {
  const db = getDb()
  const { from, to, partNo } = req.query

  let sql = `
    SELECT t.id, t.created_at, t.part_no, m.description, m.location,
           t.type, t.qty, t.balance, t.remarks, t.created_by
    FROM transactions t
    LEFT JOIN master m ON t.part_no = m.part_no
    WHERE 1=1
  `
  const params = []
  if (partNo) { sql += ' AND t.part_no LIKE ?'; params.push(`%${partNo}%`) }
  if (from)   { sql += ' AND t.created_at >= ?'; params.push(from) }
  if (to)     { sql += ' AND t.created_at <= ?'; params.push(to + ' 23:59:59') }
  sql += ' ORDER BY t.id DESC'

  const rows = db.prepare(sql).all(...params)

  const columns = [
    { key: 'id',          label: 'Txn ID' },
    { key: 'created_at',  label: 'Date & Time' },
    { key: 'part_no',     label: 'Part No' },
    { key: 'description', label: 'Description' },
    { key: 'location',    label: 'Location' },
    { key: 'type',        label: 'Type' },
    { key: 'qty',         label: 'Quantity' },
    { key: 'balance',     label: 'Balance' },
    { key: 'remarks',     label: 'Remarks' },
    { key: 'created_by',  label: 'User' },
  ]

  const csv = toCSV(rows, columns)
  const filename = `SpareManager_Audit_${new Date().toISOString().slice(0,10)}.csv`

  res.setHeader('Content-Type', 'text/csv')
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
  res.send(csv)
})

// GET /api/export/master
router.get('/master', (req, res) => {
  const db = getDb()
  const rows = db.prepare(`
    SELECT part_no, spare_type, description, purpose, make, location,
           unit_cost, abc, vde, crit_index, total_score,
           min_level, max_level, qty,
           (qty * unit_cost) AS stock_value,
           CASE WHEN qty <= min_level THEN 'REORDER' ELSE 'OK' END AS status,
           created_at, updated_at, created_by
    FROM master ORDER BY part_no ASC
  `).all()

  const columns = [
    { key: 'part_no',      label: 'Part No' },
    { key: 'spare_type',   label: 'Type' },
    { key: 'description',  label: 'Description' },
    { key: 'purpose',      label: 'Purpose' },
    { key: 'make',         label: 'Make' },
    { key: 'location',     label: 'Location/Bin' },
    { key: 'unit_cost',    label: 'Unit Cost (INR)' },
    { key: 'abc',          label: 'ABC' },
    { key: 'vde',          label: 'VDE' },
    { key: 'crit_index',   label: 'Criticality Index' },
    { key: 'total_score',  label: 'Total Score' },
    { key: 'min_level',    label: 'Min Level' },
    { key: 'max_level',    label: 'Max Level' },
    { key: 'qty',          label: 'Current Qty' },
    { key: 'stock_value',  label: 'Stock Value (INR)' },
    { key: 'status',       label: 'Status' },
    { key: 'created_at',   label: 'Created At' },
    { key: 'created_by',   label: 'Created By' },
  ]

  const csv = toCSV(rows, columns)
  const filename = `SpareManager_Master_${new Date().toISOString().slice(0,10)}.csv`

  res.setHeader('Content-Type', 'text/csv')
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
  res.send(csv)
})

module.exports = router
