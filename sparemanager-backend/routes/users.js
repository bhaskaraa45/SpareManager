// routes/users.js
// Admin-only user management
// GET    /api/users        — list all users
// POST   /api/users        — create user
// PUT    /api/users/:id    — update name / email / role
// DELETE /api/users/:id    — delete user

const router = require('express').Router()
const bcrypt = require('bcryptjs')
const { getDb } = require('../lib/database')
const { requireAuth, requireRole } = require('../middleware/auth')
const { validate, schemas } = require('../middleware/validate')

// All user management routes: must be authenticated + admin
router.use(requireAuth, requireRole('admin'))

// GET /api/users
router.get('/', (req, res) => {
    const db = getDb()
    const users = db.prepare(`
    SELECT id, username, name, email, role, created_at, last_login
    FROM users ORDER BY id ASC
  `).all()
    res.json({ users })
})

// POST /api/users — create new user
router.post('/', validate(schemas.createUser), async (req, res) => {
    const { username, password, name, email, role } = req.body
    const db = getDb()

    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username)
    if (existing) return res.status(409).json({ error: `Username "${username}" already taken` })

    if (email) {
        const emailTaken = db.prepare('SELECT id FROM users WHERE email = ?').get(email)
        if (emailTaken) return res.status(409).json({ error: `Email "${email}" already in use` })
    }

    const hash = await bcrypt.hash(password, 12)
    const info = db.prepare(`
    INSERT INTO users (username, password, name, email, role)
    VALUES (?, ?, ?, ?, ?)
  `).run(username, hash, name || null, email || null, role)

    const created = db.prepare(
        'SELECT id, username, name, email, role, created_at FROM users WHERE id = ?'
    ).get(info.lastInsertRowid)

    res.status(201).json({ user: created })
})

// PUT /api/users/:id — update name / email / role
router.put('/:id', validate(schemas.updateUser), (req, res) => {
    const db = getDb()
    const id = parseInt(req.params.id)

    const user = db.prepare('SELECT id FROM users WHERE id = ?').get(id)
    if (!user) return res.status(404).json({ error: 'User not found' })

    const { name, email, role } = req.body
    const updates = {}
    if (name !== undefined) updates.name = name || null
    if (email !== undefined) updates.email = email || null
    if (role !== undefined) updates.role = role

    if (!Object.keys(updates).length) {
        return res.status(400).json({ error: 'No valid fields to update' })
    }

    // Check email uniqueness if changing
    if (email) {
        const conflict = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(email, id)
        if (conflict) return res.status(409).json({ error: `Email "${email}" already in use` })
    }

    const setClauses = Object.keys(updates).map(k => `${k} = @${k}`).join(', ')
    db.prepare(`UPDATE users SET ${setClauses} WHERE id = @id`)
        .run({ ...updates, id })

    const updated = db.prepare(
        'SELECT id, username, name, email, role, created_at, last_login FROM users WHERE id = ?'
    ).get(id)

    res.json({ user: updated })
})

// DELETE /api/users/:id
router.delete('/:id', (req, res) => {
    const db = getDb()
    const id = parseInt(req.params.id)

    if (id === req.user.id) {
        return res.status(400).json({ error: 'You cannot delete your own account' })
    }

    const user = db.prepare('SELECT id FROM users WHERE id = ?').get(id)
    if (!user) return res.status(404).json({ error: 'User not found' })

    db.prepare('DELETE FROM users WHERE id = ?').run(id)
    res.json({ message: 'User deleted successfully' })
})

module.exports = router
