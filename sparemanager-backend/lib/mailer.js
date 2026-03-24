// lib/mailer.js
// Nodemailer transporter + OTP email helper
// Falls back to console log if SMTP is not configured (dev mode)

const nodemailer = require('nodemailer')
require('dotenv').config()

const SMTP_CONFIGURED = !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)

let _transporter = null

function getTransporter() {
    if (_transporter) return _transporter
    if (!SMTP_CONFIGURED) return null

    _transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_PORT === '465',
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    })
    return _transporter
}

/**
 * Send a 6-digit OTP to `to`.
 * In dev mode (no SMTP configured) prints the OTP to the console instead.
 */
async function sendOtpEmail(to, otp) {
    const transporter = getTransporter()

    if (!transporter) {
        // Dev fallback — no SMTP configured
        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
        console.log(`  📧  DEV MODE — OTP email not sent`)
        console.log(`  To:  ${to}`)
        console.log(`  OTP: ${otp}`)
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n')
        return
    }

    const from = process.env.SMTP_FROM || process.env.SMTP_USER
    await transporter.sendMail({
        from: `"SpareManager Pro" <${from}>`,
        to,
        subject: 'Your Password Reset OTP',
        text: `Your SpareManager Pro OTP is: ${otp}\n\nThis code expires in 10 minutes.\nIf you did not request this, ignore this email.`,
        html: `
      <div style="font-family:sans-serif;max-width:400px;margin:0 auto;padding:24px;background:#0d0f14;color:#e2e8f0;border-radius:12px;">
        <h2 style="color:#4f8ef7;margin-top:0">Password Reset OTP</h2>
        <p style="color:#94a3b8">Use the code below to reset your SpareManager Pro password.</p>
        <div style="background:#1a1e2e;border:1px solid #2d3452;border-radius:8px;padding:20px;text-align:center;margin:20px 0;">
          <span style="font-size:36px;font-weight:bold;letter-spacing:12px;font-family:monospace;color:#4f8ef7">${otp}</span>
        </div>
        <p style="color:#64748b;font-size:12px;">Expires in <strong>10 minutes</strong>. If you did not request this, ignore this email.</p>
      </div>
    `,
    })
}

module.exports = { sendOtpEmail }
