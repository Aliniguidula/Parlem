const express = require('express');
const { getDB } = require('../db');
const { auth } = require('../middleware/auth');
const { getIO, connectedUsers } = require('../sockets');

const router = express.Router();

function parseMessages(rows) {
  return rows.map(m => ({
    ...m,
    metadata: m.metadata ? JSON.parse(m.metadata) : null,
  }));
}

router.get('/', auth, (req, res) => {
  const db = getDB();
  const uid = req.user.id;
  const convos = db.prepare(`
    SELECT c.*,
      u.name as other_name, u.photo_url as other_photo, u.id as other_id,
      (SELECT COUNT(*) FROM messages WHERE conversation_id = c.id AND is_read = 0 AND sender_id != ?) as unread
    FROM conversations c
    JOIN users u ON (CASE WHEN c.user1_id = ? THEN c.user2_id ELSE c.user1_id END) = u.id
    WHERE c.user1_id = ? OR c.user2_id = ?
    ORDER BY c.updated_at DESC
  `).all(uid, uid, uid, uid);
  res.json(convos.map(c => ({
    ...c,
    pinned_meetup: c.pinned_meetup ? JSON.parse(c.pinned_meetup) : null,
  })));
});

router.get('/:id', auth, (req, res) => {
  const db = getDB();
  const uid = req.user.id;
  const convo = db.prepare(`
    SELECT c.*,
      u.name as other_name, u.photo_url as other_photo, u.id as other_id
    FROM conversations c
    JOIN users u ON (CASE WHEN c.user1_id = ? THEN c.user2_id ELSE c.user1_id END) = u.id
    WHERE c.id = ? AND (c.user1_id = ? OR c.user2_id = ?)
  `).get(uid, req.params.id, uid, uid);
  if (!convo) return res.status(404).json({ error: 'Conversation not found' });
  res.json({
    ...convo,
    pinned_meetup: convo.pinned_meetup ? JSON.parse(convo.pinned_meetup) : null,
  });
});

router.post('/', auth, (req, res) => {
  const { other_user_id } = req.body;
  const db = getDB();

  const accepted = db.prepare(`
    SELECT id FROM connections
    WHERE ((requester_id = ? AND recipient_id = ?) OR (requester_id = ? AND recipient_id = ?))
    AND status = 'accepted'
  `).get(req.user.id, other_user_id, other_user_id, req.user.id);
  if (!accepted) return res.status(403).json({ error: 'You need an accepted connection to chat' });

  const [user1_id, user2_id] = [req.user.id, other_user_id].sort((a, b) => a - b);
  let convo = db.prepare('SELECT * FROM conversations WHERE user1_id = ? AND user2_id = ?').get(user1_id, user2_id);
  if (!convo) {
    const result = db.prepare('INSERT INTO conversations (user1_id, user2_id) VALUES (?, ?)').run(user1_id, user2_id);
    convo = db.prepare('SELECT * FROM conversations WHERE id = ?').get(result.lastInsertRowid);
  }
  res.json(convo);
});

router.get('/:id/messages', auth, (req, res) => {
  const db = getDB();
  const convo = db.prepare('SELECT * FROM conversations WHERE id = ? AND (user1_id = ? OR user2_id = ?)').get(req.params.id, req.user.id, req.user.id);
  if (!convo) return res.status(403).json({ error: 'Forbidden' });

  const rows = db.prepare('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC').all(req.params.id);
  db.prepare('UPDATE messages SET is_read = 1 WHERE conversation_id = ? AND sender_id != ?').run(req.params.id, req.user.id);
  res.json(parseMessages(rows));
});

router.post('/:id/messages', auth, (req, res) => {
  const { content, type, metadata } = req.body;
  const msgType = type || 'text';

  if (msgType === 'text' && !content?.trim()) return res.status(400).json({ error: 'Empty message' });
  if (msgType === 'meetup' && !metadata?.place) return res.status(400).json({ error: 'Meetup requires place metadata' });

  const db = getDB();
  const convo = db.prepare('SELECT * FROM conversations WHERE id = ? AND (user1_id = ? OR user2_id = ?)').get(req.params.id, req.user.id, req.user.id);
  if (!convo) return res.status(403).json({ error: 'Forbidden' });

  const msgContent = msgType === 'meetup'
    ? `Suggested meeting at ${metadata.place.name}`
    : content.trim();
  const metaStr = metadata ? JSON.stringify(metadata) : null;

  const result = db.prepare(
    'INSERT INTO messages (conversation_id, sender_id, content, type, metadata) VALUES (?, ?, ?, ?, ?)'
  ).run(req.params.id, req.user.id, msgContent, msgType, metaStr);

  db.prepare('UPDATE conversations SET last_message = ?, last_message_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(msgContent, req.params.id);

  const msg = db.prepare('SELECT * FROM messages WHERE id = ?').get(result.lastInsertRowid);
  const parsed = { ...msg, metadata: msg.metadata ? JSON.parse(msg.metadata) : null };
  res.json(parsed);
});

// Accept or decline a meetup suggestion
router.put('/:id/messages/:msgId/meetup', auth, (req, res) => {
  const { action } = req.body; // 'accept' or 'decline'
  if (!['accept', 'decline'].includes(action)) return res.status(400).json({ error: 'Invalid action' });

  const db = getDB();
  const convo = db.prepare('SELECT * FROM conversations WHERE id = ? AND (user1_id = ? OR user2_id = ?)').get(req.params.id, req.user.id, req.user.id);
  if (!convo) return res.status(403).json({ error: 'Forbidden' });

  const msg = db.prepare('SELECT * FROM messages WHERE id = ? AND conversation_id = ?').get(req.params.msgId, req.params.id);
  if (!msg || msg.type !== 'meetup') return res.status(404).json({ error: 'Meetup message not found' });
  if (msg.sender_id === req.user.id) return res.status(403).json({ error: 'Cannot respond to your own suggestion' });

  const metadata = JSON.parse(msg.metadata || '{}');
  metadata.status = action === 'accept' ? 'accepted' : 'declined';
  db.prepare('UPDATE messages SET metadata = ? WHERE id = ?').run(JSON.stringify(metadata), msg.id);

  let pinnedMeetup = null;
  if (action === 'accept') {
    pinnedMeetup = metadata.place;
    db.prepare('UPDATE conversations SET pinned_meetup = ? WHERE id = ?').run(JSON.stringify(pinnedMeetup), req.params.id);
  }

  // Notify the original suggester via socket
  const io = getIO();
  const senderSocket = connectedUsers[String(msg.sender_id)];
  if (io && senderSocket) {
    io.to(senderSocket).emit('meetup_update', {
      conversationId: req.params.id,
      messageId: msg.id,
      status: metadata.status,
      pinnedMeetup,
    });
  }

  res.json({ success: true, metadata, pinnedMeetup });
});

module.exports = router;
