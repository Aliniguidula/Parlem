const express = require('express');
const { getDB } = require('../db');
const { auth } = require('../middleware/auth');

const router = express.Router();

function connStatus(conn, myId) {
  if (!conn) return null;
  if (conn.status === 'accepted') return 'accepted';
  return conn.requester_id === myId ? 'pending_sent' : 'pending_received';
}

function withLanguages(db, row, userIdField = 'user_id') {
  const uid = row[userIdField];
  const spoken = db.prepare('SELECT language, proficiency FROM user_languages WHERE user_id = ? AND is_learning = 0').all(uid);
  const learning = db.prepare('SELECT language FROM user_languages WHERE user_id = ? AND is_learning = 1').all(uid).map(r => r.language);
  return { ...row, city: row.show_city ? row.city : null, spoken_languages: spoken, learning_languages: learning };
}

// All accepted connections for the current user
router.get('/', auth, (req, res) => {
  const db = getDB();
  const uid = req.user.id;
  const rows = db.prepare(`
    SELECT c.id as connection_id,
      u.id as user_id, u.name, u.photo_url, u.native_language, u.city, u.show_city,
      u.age, u.gender, u.bio, u.open_to
    FROM connections c
    JOIN users u ON (CASE WHEN c.requester_id = ? THEN c.recipient_id ELSE c.requester_id END) = u.id
    WHERE (c.requester_id = ? OR c.recipient_id = ?) AND c.status = 'accepted'
    ORDER BY c.updated_at DESC
  `).all(uid, uid, uid);

  res.json(rows.map(r => withLanguages(db, r)));
});

// Pending incoming requests
router.get('/requests', auth, (req, res) => {
  const db = getDB();
  const rows = db.prepare(`
    SELECT c.id, c.created_at,
      u.id as user_id, u.name, u.photo_url, u.native_language, u.age, u.gender, u.bio,
      u.city, u.show_city, u.open_to
    FROM connections c
    JOIN users u ON c.requester_id = u.id
    WHERE c.recipient_id = ? AND c.status = 'pending'
    ORDER BY c.created_at DESC
  `).all(req.user.id);

  res.json(rows.map(r => withLanguages(db, r)));
});

// Send a connection request
router.post('/', auth, (req, res) => {
  const { recipient_id } = req.body;
  if (!recipient_id || Number(recipient_id) === req.user.id) {
    return res.status(400).json({ error: 'Invalid recipient' });
  }
  const db = getDB();
  const existing = db.prepare(`
    SELECT * FROM connections
    WHERE (requester_id = ? AND recipient_id = ?) OR (requester_id = ? AND recipient_id = ?)
  `).get(req.user.id, recipient_id, recipient_id, req.user.id);

  if (existing) return res.json({ ...existing, connection_status: connStatus(existing, req.user.id) });

  const result = db.prepare('INSERT INTO connections (requester_id, recipient_id) VALUES (?, ?)').run(req.user.id, recipient_id);
  const conn = db.prepare('SELECT * FROM connections WHERE id = ?').get(result.lastInsertRowid);
  res.json({ ...conn, connection_status: 'pending_sent' });
});

// Accept
router.put('/:id/accept', auth, (req, res) => {
  const db = getDB();
  const conn = db.prepare('SELECT * FROM connections WHERE id = ? AND recipient_id = ? AND status = ?').get(req.params.id, req.user.id, 'pending');
  if (!conn) return res.status(404).json({ error: 'Request not found' });
  db.prepare('UPDATE connections SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run('accepted', req.params.id);
  res.json({ success: true });
});

// Decline
router.put('/:id/decline', auth, (req, res) => {
  const db = getDB();
  const conn = db.prepare('SELECT * FROM connections WHERE id = ? AND recipient_id = ? AND status = ?').get(req.params.id, req.user.id, 'pending');
  if (!conn) return res.status(404).json({ error: 'Request not found' });
  db.prepare('UPDATE connections SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run('declined', req.params.id);
  res.json({ success: true });
});

// Cancel pending request (requester) OR delete accepted connection (either user)
router.delete('/:id', auth, (req, res) => {
  const db = getDB();
  const conn = db.prepare('SELECT * FROM connections WHERE id = ?').get(req.params.id);
  if (!conn) return res.status(404).json({ error: 'Not found' });

  const isParty = conn.requester_id === req.user.id || conn.recipient_id === req.user.id;
  if (!isParty) return res.status(403).json({ error: 'Forbidden' });

  // Only the requester can cancel a pending request
  if (conn.status === 'pending' && conn.requester_id !== req.user.id) {
    return res.status(403).json({ error: 'Only the requester can cancel a pending request' });
  }

  // When deleting an accepted connection, also remove the shared conversation
  if (conn.status === 'accepted') {
    const other = conn.requester_id === req.user.id ? conn.recipient_id : conn.requester_id;
    const [u1, u2] = [req.user.id, other].sort((a, b) => a - b);
    db.prepare('DELETE FROM conversations WHERE user1_id = ? AND user2_id = ?').run(u1, u2);
  }

  db.prepare('DELETE FROM connections WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
