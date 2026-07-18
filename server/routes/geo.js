const express = require('express');
const router = express.Router();

const PHOTON = 'https://photon.komoot.io/api';
const OVERPASS = 'https://overpass-api.de/api/interpreter';

router.get('/cities', async (req, res) => {
  const { q } = req.query;
  if (!q || q.trim().length < 2) return res.json([]);

  try {
    const url = `${PHOTON}/?q=${encodeURIComponent(q.trim())}&limit=8&layer=city`;
    const response = await fetch(url, { headers: { 'User-Agent': 'Parlem-App/1.0' } });
    const { features } = await response.json();

    const seen = new Set();
    const cities = [];
    for (const f of features || []) {
      const p = f.properties;
      const city = p.name;
      if (!city) continue;
      const parts = [city, p.state, p.country].filter(Boolean);
      const label = parts.join(', ');
      if (seen.has(label)) continue;
      seen.add(label);
      const [lng, lat] = f.geometry.coordinates;
      cities.push({ label, city, lat, lng });
      if (cities.length >= 6) break;
    }

    res.json(cities);
  } catch {
    res.json([]);
  }
});

router.get('/places', async (req, res) => {
  const { lat, lng, radius = 1500, south, west, north, east } = req.query;

  let filter;
  if (south && west && north && east) {
    // Bounding-box mode — used by the live Explore map
    filter = `(${south},${west},${north},${east})`;
  } else if (lat && lng) {
    // Radius mode — used by the chat MeetMap modal
    filter = `(around:${radius},${lat},${lng})`;
  } else {
    return res.status(400).json({ error: 'lat/lng or bbox required' });
  }

  const query = `
[out:json][timeout:20];
(
  node["amenity"="cafe"]["name"]${filter};
  node["amenity"="library"]["name"]${filter};
  node["leisure"="park"]["name"]${filter};
  node["shop"="books"]["name"]${filter};
);
out body;
  `.trim();

  try {
    const response = await fetch(OVERPASS, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'Parlem-App/1.0' },
      body: `data=${encodeURIComponent(query)}`,
    });
    const { elements } = await response.json();

    const places = (elements || [])
      .filter(el => el.tags?.name)
      .map(el => {
        const t = el.tags;
        const type = t.amenity === 'cafe' ? 'cafe'
          : t.amenity === 'library' ? 'library'
          : t.leisure === 'park' ? 'park'
          : 'books';

        const addrParts = [
          t['addr:housenumber'] && t['addr:street'] ? `${t['addr:housenumber']} ${t['addr:street']}` : t['addr:street'],
          t['addr:city'],
        ].filter(Boolean);

        return {
          id: `${el.type}/${el.id}`,
          name: t.name,
          type,
          lat: el.lat,
          lng: el.lon,
          address: addrParts.join(', ') || null,
        };
      })
      .slice(0, 60);

    res.json(places);
  } catch (err) {
    console.error('Overpass error:', err.message);
    res.json([]);
  }
});

module.exports = router;
