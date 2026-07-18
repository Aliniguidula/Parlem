const express = require('express');
const multer = require('multer');
const path = require('path');
const { getDB } = require('../db');
const { auth } = require('../middleware/auth');

const router = express.Router();

const storage = multer.diskStorage({
  destination: path.join(__dirname, '../uploads'),
  filename: (req, file, cb) => cb(null, `${req.user.id}_${Date.now()}${path.extname(file.originalname)}`)
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

function getUserWithLanguages(db, id) {
  const user = db.prepare(
    'SELECT id, email, name, photo_url, photo_position, age, gender, bio, native_language, city, lat, lng, open_to, filter_gender, filter_age_min, filter_age_max, show_city FROM users WHERE id = ?'
  ).get(id);
  if (!user) return null;
  user.spoken_languages = db.prepare('SELECT language, proficiency FROM user_languages WHERE user_id = ? AND is_learning = 0').all(id);
  user.learning_languages = db.prepare('SELECT language FROM user_languages WHERE user_id = ? AND is_learning = 1').all(id).map(r => r.language);
  return user;
}

function getConnectionStatus(db, myId, otherId) {
  const conn = db.prepare(`
    SELECT * FROM connections
    WHERE (requester_id = ? AND recipient_id = ?) OR (requester_id = ? AND recipient_id = ?)
  `).get(myId, otherId, otherId, myId);
  if (!conn) return { connection_id: null, connection_status: null };
  const status = conn.status === 'accepted' ? 'accepted'
    : conn.requester_id === myId ? 'pending_sent' : 'pending_received';
  return { connection_id: conn.id, connection_status: status };
}

router.get('/me', auth, (req, res) => {
  const user = getUserWithLanguages(getDB(), req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

router.put('/me', auth, (req, res) => {
  const db = getDB();
  const { name, age, gender, bio, native_language, city, lat, lng, open_to, filter_gender, filter_age_min, filter_age_max, show_city, spoken_languages, learning_languages } = req.body;

  const current = db.prepare('SELECT name FROM users WHERE id = ?').get(req.user.id);
  db.prepare(`
    UPDATE users SET name=?, age=?, gender=?, bio=?, native_language=?, city=?, lat=?, lng=?,
    open_to=?, filter_gender=?, filter_age_min=?, filter_age_max=?, show_city=? WHERE id=?
  `).run(
    name ?? current.name,
    age ?? null, gender ?? null, bio ?? null, native_language ?? null,
    city ?? null, lat ?? null, lng ?? null,
    open_to ?? 'both', filter_gender ?? 'any', filter_age_min ?? 18, filter_age_max ?? 99,
    show_city !== undefined ? (show_city ? 1 : 0) : 1,
    req.user.id
  );

  db.prepare('DELETE FROM user_languages WHERE user_id = ?').run(req.user.id);
  const insertLang = db.prepare('INSERT INTO user_languages (user_id, language, proficiency, is_learning) VALUES (?, ?, ?, ?)');
  (spoken_languages || []).forEach(({ language, proficiency }) => insertLang.run(req.user.id, language, proficiency, 0));
  (learning_languages || []).forEach(lang => insertLang.run(req.user.id, lang, 'beginner', 1));

  res.json(getUserWithLanguages(db, req.user.id));
});

router.delete('/me', auth, (req, res) => {
  const db = getDB();
  const uid = req.user.id;
  // Delete in FK-safe order; messages cascade from conversations
  db.prepare('DELETE FROM blocks WHERE blocker_id = ? OR blocked_id = ?').run(uid, uid);
  db.prepare('DELETE FROM reports WHERE reporter_id = ? OR reported_id = ?').run(uid, uid);
  db.prepare('DELETE FROM connections WHERE requester_id = ? OR recipient_id = ?').run(uid, uid);
  db.prepare('DELETE FROM conversations WHERE user1_id = ? OR user2_id = ?').run(uid, uid);
  db.prepare('DELETE FROM users WHERE id = ?').run(uid); // cascades user_languages
  res.json({ success: true });
});

router.post('/me/photo', auth, upload.single('photo'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const url = `/uploads/${req.file.filename}`;
  const position = req.body.position || '50% 50%';
  getDB().prepare('UPDATE users SET photo_url = ?, photo_position = ? WHERE id = ?').run(url, position, req.user.id);
  res.json({ photo_url: url, photo_position: position });
});

router.get('/:id', auth, (req, res) => {
  const db = getDB();
  const blocked = db.prepare(
    'SELECT id FROM blocks WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?)'
  ).get(req.user.id, req.params.id, req.params.id, req.user.id);
  if (blocked) return res.status(404).json({ error: 'User not found' });

  const user = getUserWithLanguages(db, req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  // Respect city privacy
  if (!user.show_city) user.city = null;

  // Attach connection status
  Object.assign(user, getConnectionStatus(db, req.user.id, Number(req.params.id)));

  res.json(user);
});

module.exports = router;
