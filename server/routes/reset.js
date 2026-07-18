const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const { getDB } = require('../db');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// ── Rate limiting (3 requests per IP per 15 min) ─────────────────────────────
const ipLog = new Map();

function rateLimit(req, res, next) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const max = 3;

  const rec = ipLog.get(ip);
  if (rec && now < rec.resetAt) {
    if (rec.count >= max) {
      const waitMin = Math.ceil((rec.resetAt - now) / 60000);
      return res.status(429).json({
        error: `Too many requests. Try again in ${waitMin} minute${waitMin !== 1 ? 's' : ''}.`,
      });
    }
    rec.count++;
  } else {
    ipLog.set(ip, { count: 1, resetAt: now + windowMs });
  }
  next();
}

// ── Nodemailer transporter ────────────────────────────────────────────────────
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

function emailHtml(code) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#FFF8F2;margin:0;padding:40px 16px;">
  <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:24px;padding:40px;box-shadow:0 4px 24px rgba(0,0,0,0.07);">
    <div style="text-align:center;margin-bottom:32px;">
      <div style="width:64px;height:64px;background:#E8623A;border-radius:16px;display:inline-flex;align-items:center;justify-content:center;margin-bottom:16px;">
        <span style="color:#fff;font-size:30px;font-weight:700;font-family:Georgia,serif;">P</span>
      </div>
      <h1 style="color:#1A1A2E;font-size:22px;margin:0 0 4px;">Parlem</h1>
      <p style="color:#9CA3AF;font-size:13px;margin:0;">Local language exchange</p>
    </div>

    <h2 style="color:#1A1A2E;font-size:18px;font-weight:600;margin:0 0 10px;">Your verification code</h2>
    <p style="color:#6B7280;font-size:14px;line-height:1.6;margin:0 0 24px;">
      Enter this code in the Parlem app to reset your password. It expires in <strong>15 minutes</strong>.
    </p>

    <div style="background:#FFF8F2;border-radius:16px;padding:28px;text-align:center;margin-bottom:24px;">
      <span style="color:#E8623A;font-size:44px;font-weight:700;letter-spacing:14px;font-family:'Courier New',monospace;">${code}</span>
    </div>

    <p style="color:#9CA3AF;font-size:13px;line-height:1.6;margin:0;border-top:1px solid #F3F4F6;padding-top:20px;">
      If you didn't request a password reset, you can safely ignore this email — your password won't change.
    </p>
  </div>
</body>
</html>`;
}

// ── POST /api/auth/forgot ─────────────────────────────────────────────────────
router.post('/forgot', rateLimit, async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required' });

  const db = getDB();
  const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase().trim());

  // Always return success to avoid revealing whether an account exists
  if (!user) return res.json({ success: true });

  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  // Clear any previous code for this email
  db.prepare('DELETE FROM password_resets WHERE email = ?').run(email.toLowerCase().trim());
  db.prepare('INSERT INTO password_resets (email, code, expires_at) VALUES (?, ?, ?)').run(
    email.toLowerCase().trim(), code, expiresAt
  );

  try {
    await transporter.sendMail({
      from: `"Parlem" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Your Parlem verification code',
      html: emailHtml(code),
    });
  } catch (err) {
    console.error('Email send error:', err.message);
    return res.status(500).json({ error: 'Failed to send email. Check your email address.' });
  }

  res.json({ success: true });
});

// ── POST /api/auth/verify-code ────────────────────────────────────────────────
router.post('/verify-code', (req, res) => {
  const { email, code } = req.body;
  if (!email || !code) return res.status(400).json({ error: 'Email and code are required' });

  const db = getDB();
  const record = db.prepare('SELECT * FROM password_resets WHERE email = ?').get(email.toLowerCase().trim());

  if (!record) return res.status(400).json({ error: 'No reset code found. Please request a new one.' });

  if (new Date(record.expires_at) < new Date()) {
    db.prepare('DELETE FROM password_resets WHERE email = ?').run(email.toLowerCase().trim());
    return res.status(400).json({ error: 'Code has expired. Please request a new one.' });
  }

  if (record.attempts >= 3) {
    db.prepare('DELETE FROM password_resets WHERE email = ?').run(email.toLowerCase().trim());
    return res.status(400).json({ error: 'Too many incorrect attempts. Please request a new code.' });
  }

  if (record.code !== code.trim()) {
    db.prepare('UPDATE password_resets SET attempts = attempts + 1 WHERE email = ?').run(email.toLowerCase().trim());
    const remaining = 2 - record.attempts;
    return res.status(400).json({
      error: `Incorrect code. ${remaining > 0 ? `${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.` : 'Code invalidated.'}`,
    });
  }

  // Code is valid — issue a short-lived reset token
  const resetToken = jwt.sign(
    { email: email.toLowerCase().trim(), purpose: 'password_reset' },
    JWT_SECRET,
    { expiresIn: '10m' }
  );

  res.json({ resetToken });
});

// ── POST /api/auth/reset-password ─────────────────────────────────────────────
router.post('/reset-password', async (req, res) => {
  const { resetToken, newPassword } = req.body;
  if (!resetToken || !newPassword) return res.status(400).json({ error: 'Token and new password are required' });
  if (newPassword.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });

  let payload;
  try {
    payload = jwt.verify(resetToken, JWT_SECRET);
  } catch {
    return res.status(400).json({ error: 'Reset link has expired. Please start over.' });
  }

  if (payload.purpose !== 'password_reset') {
    return res.status(400).json({ error: 'Invalid reset token' });
  }

  const db = getDB();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(payload.email);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const password_hash = await bcrypt.hash(newPassword, 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(password_hash, user.id);
  db.prepare('DELETE FROM password_resets WHERE email = ?').run(payload.email);

  // Auto sign-in
  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '30d' });
  res.json({ token, userId: user.id, isNew: !user.native_language });
});

module.exports = router;
