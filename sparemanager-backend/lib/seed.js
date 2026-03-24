// lib/seed.js
// Run with: node lib/seed.js

require('dotenv').config()
const bcrypt = require('bcryptjs')
const { getDb } = require('./database')

async function seed() {
  const db = getDb()
  console.log('🌱 Seeding database...')

  // ── Users ──────────────────────────────────────────────
  db.prepare('DELETE FROM users').run()
  const adminHash = await bcrypt.hash('spare123', 12)
  const opHash = await bcrypt.hash('op456', 12)
  const viewerHash = await bcrypt.hash('view789', 12)

  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (username, password, role, name, email)
    VALUES (?, ?, ?, ?, ?)
  `)
  insertUser.run('admin', adminHash, 'admin', 'Administrator', 'admin@sparemanager.local')
  insertUser.run('operator', opHash, 'operator', 'Store Operator', 'operator@sparemanager.local')
  insertUser.run('viewer', viewerHash, 'viewer', 'Report Viewer', 'viewer@sparemanager.local')
  console.log('✅ Users seeded — admin/spare123  operator/op456  viewer/view789')

  // ── Master items ───────────────────────────────────────
  const items = [
    {
      part_no: 'SKF-6205', spare_type: 'Bearing',
      description: 'Deep Groove Ball Bearing 25×52×15mm',
      purpose: 'Motor shaft support', make: 'SKF',
      location: 'A-01', unit_cost: 485,
      abc: 'A', vde: 'Vital', crit_index: 'Critical — Level 1',
      score_stockout: 9, score_lead: 7, score_avail: 8,
      min_level: 5, max_level: 20, qty: 8, created_by: 'seed'
    },
    {
      part_no: 'SIM-OIL-46', spare_type: 'Lubricant',
      description: 'Hydraulic Oil ISO VG 46 (20 L Can)',
      purpose: 'Hydraulic systems', make: 'Servo',
      location: 'B-03', unit_cost: 1200,
      abc: 'B', vde: 'Essential', crit_index: 'Medium — Level 2',
      score_stockout: 6, score_lead: 5, score_avail: 6,
      min_level: 3, max_level: 10, qty: 2, created_by: 'seed'
    },
    {
      part_no: 'FESTO-MFH5', spare_type: 'Pneumatic Valve',
      description: 'Solenoid Valve 5/2 Way 24V DC G1/4"',
      purpose: 'Pneumatic circuit control', make: 'Festo',
      location: 'C-07', unit_cost: 3200,
      abc: 'A', vde: 'Vital', crit_index: 'Critical — Level 1',
      score_stockout: 10, score_lead: 8, score_avail: 9,
      min_level: 2, max_level: 6, qty: 4, created_by: 'seed'
    },
    {
      part_no: 'V-BELT-B52', spare_type: 'Belt',
      description: 'Classical V-Belt B Section 52 Inch',
      purpose: 'Compressor drive', make: 'Gates',
      location: 'B-12', unit_cost: 340,
      abc: 'C', vde: 'Desirable', crit_index: 'Low — Level 3',
      score_stockout: 4, score_lead: 3, score_avail: 4,
      min_level: 4, max_level: 12, qty: 3, created_by: 'seed'
    },
    {
      part_no: 'FILTER-P55-3', spare_type: 'Filter Element',
      description: 'Hydraulic Filter Element 10 Micron 3/4" BSP',
      purpose: 'Hydraulic power pack', make: 'Parker',
      location: 'C-04', unit_cost: 890,
      abc: 'B', vde: 'Essential', crit_index: 'Medium — Level 2',
      score_stockout: 7, score_lead: 6, score_avail: 5,
      min_level: 2, max_level: 8, qty: 1, created_by: 'seed'
    },
    {
      part_no: 'ABB-ACS355', spare_type: 'VFD',
      description: 'Variable Frequency Drive 7.5kW 415V 3Ph',
      purpose: 'Conveyor motor speed control', make: 'ABB',
      location: 'E-01', unit_cost: 28500,
      abc: 'A', vde: 'Vital', crit_index: 'Critical — Level 1',
      score_stockout: 10, score_lead: 9, score_avail: 10,
      min_level: 1, max_level: 3, qty: 2, created_by: 'seed'
    },
    {
      part_no: 'SEAL-NOK-35', spare_type: 'Oil Seal',
      description: 'Oil Seal 35×52×10 NBR',
      purpose: 'Gearbox output shaft', make: 'NOK',
      location: 'A-08', unit_cost: 125,
      abc: 'C', vde: 'Essential', crit_index: 'Medium — Level 2',
      score_stockout: 6, score_lead: 4, score_avail: 5,
      min_level: 6, max_level: 24, qty: 10, created_by: 'seed'
    },
    {
      part_no: 'CONT-3TF48', spare_type: 'Contactor',
      description: 'Power Contactor 75A 415V AC 24V Coil',
      purpose: 'MCC panel motor starter', make: 'Siemens',
      location: 'D-02', unit_cost: 2100,
      abc: 'B', vde: 'Vital', crit_index: 'Critical — Level 1',
      score_stockout: 8, score_lead: 7, score_avail: 7,
      min_level: 2, max_level: 6, qty: 3, created_by: 'seed'
    },
  ]

  const insertItem = db.prepare(`
    INSERT OR IGNORE INTO master
      (part_no, spare_type, description, purpose, make, location,
       unit_cost, abc, vde, crit_index, score_stockout, score_lead,
       score_avail, min_level, max_level, qty, created_by)
    VALUES
      (@part_no, @spare_type, @description, @purpose, @make, @location,
       @unit_cost, @abc, @vde, @crit_index, @score_stockout, @score_lead,
       @score_avail, @min_level, @max_level, @qty, @created_by)
  `)

  const insertTx = db.prepare(`
    INSERT INTO transactions (part_no, type, qty, balance, remarks, created_by)
    VALUES (?, 'INIT', ?, ?, 'Initial seed', 'system')
  `)

  const seedAll = db.transaction(() => {
    for (const item of items) {
      const info = insertItem.run(item)
      if (info.changes > 0) {
        insertTx.run(item.part_no, item.qty, item.qty)
      }
    }
  })
  seedAll()
  console.log(`✅ ${items.length} master items seeded`)
  console.log('🎉 Seed complete!')
  process.exit(0)
}

seed().catch(err => { console.error(err); process.exit(1) })
