// middleware/validate.js
// Joi schema validation middleware

const Joi = require('joi')

function validate(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    })
    if (error) {
      const messages = error.details.map(d => d.message)
      return res.status(422).json({ error: 'Validation failed', details: messages })
    }
    req.body = value
    next()
  }
}

// ── Schemas ────────────────────────────────────────────────
const schemas = {
  login: Joi.object({
    username: Joi.string().min(2).max(50).required(),
    password: Joi.string().min(4).max(100).required(),
  }),

  masterItem: Joi.object({
    partNo: Joi.string().min(2).max(50).uppercase().required(),
    spareType: Joi.string().max(80).allow('').default(''),
    description: Joi.string().min(2).max(200).required(),
    purpose: Joi.string().max(200).allow('').default(''),
    make: Joi.string().max(100).allow('').default(''),
    location: Joi.string().max(50).allow('').default(''),
    unitCost: Joi.number().min(0).default(0),
    abc: Joi.string().valid('A', 'B', 'C').default('C'),
    vde: Joi.string().valid('Vital', 'Essential', 'Desirable').default('Desirable'),
    critIndex: Joi.string().max(100).allow('').default(''),
    scoreStockout: Joi.number().integer().min(0).max(10).default(0),
    scoreLead: Joi.number().integer().min(0).max(10).default(0),
    scoreAvail: Joi.number().integer().min(0).max(10).default(0),
    minLevel: Joi.number().integer().min(0).default(0),
    maxLevel: Joi.number().integer().min(0).default(0),
    initialQty: Joi.number().integer().min(0).default(0),
  }),

  transaction: Joi.object({
    partNo: Joi.string().min(2).max(50).uppercase().required(),
    type: Joi.string().valid('IN', 'OUT', 'ADJUST').required(),
    qty: Joi.number().integer().min(1).required(),
    remarks: Joi.string().max(200).allow('').default(''),
  }),

  changePassword: Joi.object({
    oldPassword: Joi.string().min(4).max(100).required(),
    newPassword: Joi.string().min(6).max(100).required(),
  }),

  forgotPassword: Joi.object({
    email: Joi.string().email().required(),
  }),

  verifyOtp: Joi.object({
    email: Joi.string().email().required(),
    otp: Joi.string().length(6).pattern(/^\d+$/).required(),
  }),

  resetPassword: Joi.object({
    resetToken: Joi.string().required(),
    newPassword: Joi.string().min(6).max(100).required(),
  }),

  createUser: Joi.object({
    username: Joi.string().min(2).max(50).required(),
    password: Joi.string().min(6).max(100).required(),
    name: Joi.string().max(100).allow('').default(''),
    email: Joi.string().email().allow('').default(''),
    role: Joi.string().valid('admin', 'operator', 'viewer').default('operator'),
  }),

  updateUser: Joi.object({
    name: Joi.string().max(100).allow(''),
    email: Joi.string().email().allow(''),
    role: Joi.string().valid('admin', 'operator', 'viewer'),
  }).min(1),
}

module.exports = { validate, schemas }
