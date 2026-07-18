const express = require('express');
const { getDB } = require('../db');
const { auth } = require('../middleware/auth');

const router = express.Router();

function haversineKm(lat1, lng1, lat2, lng2) {
  if (!lat1 || !lng1 || !lat2 || !lng2) return null;
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

router.get('/', auth, (req, res) => {
  const db = getDB();
  const me = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!me) return res.status(404).json({ error: 'User not found' });

  const mySpoken = db.prepare('SELECT language FROM user_languages WHERE user_id = ? AND is_learning = 0').all(req.user.id).map(r => r.language);
  if (me.native_language && !mySpoken.includes(me.native_language)) mySpoken.push(me.native_language);
  const myLearning = db.prepare('SELECT language FROM user_languages WHERE user_id = ? AND is_learning = 1').all(req.user.id).map(r => r.language);

  const blockedIds = db.prepare('SELECT blocked_id as id FROM blocks WHERE blocker_id = ?').all(req.user.id).map(r => r.id);
  const blockerIds = db.prepare('SELECT blocker_id as id FROM blocks WHERE blocked_id = ?').all(req.user.id).map(r => r.id);
  const excludeIds = [req.user.id, ...blockedIds, ...blockerIds];

  const placeholders = excludeIds.map(() => '?').join(',');
  const candidates = db.prepare(
    `SELECT * FROM users WHERE id NOT IN (${placeholders}) AND native_language IS NOT NULL AND age IS NOT NULL`
  ).all(...excludeIds);

  const matches = candidates
    .filter(user => {
      // Apply my filters
      if (me.filter_gender && me.filter_gender !== 'any' && user.gender !== me.filter_gender) return false;
      if (me.filter_age_min && user.age < me.filter_age_min) return false;
      if (me.filter_age_max && user.age > me.filter_age_max) return false;

      // Complementary language check
      const theirSpoken = db.prepare('SELECT language FROM user_languages WHERE user_id = ? AND is_learning = 0').all(user.id).map(r => r.language);
      if (user.native_language && !theirSpoken.includes(user.native_language)) theirSpoken.push(user.native_language);
      const theirLearning = db.prepare('SELECT language FROM user_languages WHERE user_id = ? AND is_learning = 1').all(user.id).map(r => r.language);

      const iCanTeachThem = mySpoken.some(l => theirLearning.includes(l));
      const theyCanTeachMe = theirSpoken.some(l => myLearning.includes(l));
      return iCanTeachThem && theyCanTeachMe;
    })
    .map(user => {
      const spoken_languages = db.prepare('SELECT language, proficiency FROM user_languages WHERE user_id = ? AND is_learning = 0').all(user.id);
      const learning_languages = db.prepare('SELECT language FROM user_languages WHERE user_id = ? AND is_learning = 1').all(user.id).map(r => r.language);
      const dist = haversineKm(me.lat, me.lng, user.lat, user.lng);

      const conn = db.prepare(`
        SELECT * FROM connections
        WHERE (requester_id = ? AND recipient_id = ?) OR (requester_id = ? AND recipient_id = ?)
      `).get(me.id, user.id, user.id, me.id);
      const connection_status = conn
        ? (conn.status === 'accepted' ? 'accepted' : conn.requester_id === me.id ? 'pending_sent' : 'pending_received')
        : null;

      return {
        id: user.id, name: user.name, photo_url: user.photo_url,
        photo_position: user.photo_position || '50% 50%',
        age: user.age, gender: user.gender, bio: user.bio, native_language: user.native_language,
        city: user.show_city ? user.city : null,
        open_to: user.open_to, spoken_languages, learning_languages,
        distance_km: dist !== null ? Math.round(dist) : null,
        connection_id: conn?.id || null,
        connection_status,
      };
    })
    .filter(match => match.connection_status === null || match.connection_status === 'pending_received')
    .sort((a, b) => {
      if (a.distance_km === null) return 1;
      if (b.distance_km === null) return -1;
      return a.distance_km - b.distance_km;
    });

  res.json(matches);
});

module.exports = router;
