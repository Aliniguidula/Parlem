const express = require('express');
const passport = require('passport');
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { getDB } = require('../db');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

passport.use(new GoogleStrategy(
  {
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: 'http://localhost:3001/api/auth/google/callback',
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      const db = getDB();
      const email = profile.emails?.[0]?.value?.toLowerCase();
      if (!email) return done(new Error('No email returned from Google'));

      let user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

      if (!user) {
        const name = profile.displayName || 'User';
        const password_hash = await bcrypt.hash(Math.random().toString(36) + Date.now(), 10);
        const result = db.prepare(
          'INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)'
        ).run(email, password_hash, name);
        user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
      }

      done(null, user);
    } catch (err) {
      done(err);
    }
  }
));

passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser((id, done) => {
  try {
    const user = getDB().prepare('SELECT * FROM users WHERE id = ?').get(id);
    done(null, user || false);
  } catch (err) {
    done(err);
  }
});

// GET /api/auth/google — redirect to Google consent screen
router.get('/', passport.authenticate('google', { scope: ['profile', 'email'] }));

// GET /api/auth/google/callback — Google redirects here after auth
router.get('/callback',
  passport.authenticate('google', {
    failureRedirect: `${FRONTEND_URL}/login?error=google_failed`,
  }),
  (req, res) => {
    const user = req.user;
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '30d' });
    const isNew = !user.native_language;
    req.session.destroy(() => {});
    res.redirect(`${FRONTEND_URL}/auth/google/callback?token=${encodeURIComponent(token)}&isNew=${isNew}`);
  }
);

module.exports = router;
