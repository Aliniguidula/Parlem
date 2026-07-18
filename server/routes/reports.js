const express = require('express');
const { getDB } = require('../db');
const { auth } = require('../middleware/auth');

const router = express.Router();

router.post('/block', auth, (req, res) => {
  const { user_id } = req.body;
  getDB().prepare('INSERT OR IGNORE INTO blocks (blocker_id, blocked_id) VALUES (?, ?)').run(req.user.id, user_id);
  res.json({ success: true });
});

router.post('/report', auth, (req, res) => {
  const { user_id, reason } = req.body;
  const db = getDB();
  db.prepare('INSERT INTO reports (reporter_id, reported_id, reason) VALUES (?, ?, ?)').run(req.user.id, user_id, reason);
  db.prepare('INSERT OR IGNORE INTO blocks (blocker_id, blocked_id) VALUES (?, ?)').run(req.user.id, user_id);
  res.json({ success: true });
});

module.exports = router;
