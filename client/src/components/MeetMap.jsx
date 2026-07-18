import { useState, useEffect, useRef, useCallback } from 'react'
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet'
import L from 'leaflet'

const PLACE_CONFIG = {
  cafe:    { emoji: '☕', color: '#E8623A', label: 'Café' },
  library: { emoji: '📚', color: '#3B82F6', label: 'Library' },
  park:    { emoji: '🌳', color: '#10B981', label: 'Park' },
  books:   { emoji: '📖', color: '#8B5CF6', label: 'Bookstore' },
}

const MIN_ZOOM = 13

export function placeIcon(type) {
  const cfg = PLACE_CONFIG[type] || { emoji: '📍', color: '#6B7280' }
  return L.divIcon({
    html: `<div style="background:${cfg.color};width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.25);cursor:pointer">${cfg.emoji}</div>`,
    className: '',
    iconSize: [38, 38],
    iconAnchor: [19, 19],
    popupAnchor: [0, -22],
  })
}

function userIcon() {
  return L.divIcon({
    html: `<div style="background:#1A1A2E;width:14px;height:14px;border-radius:50%;border:3px solid white;box-shadow:0 0 0 3px rgba(26,26,46,0.3)"></div>`,
    className: '',
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  })
}

function MapEventHandler({ onBoundsChange }) {
  const timerRef = useRef(null)

  const fire = useCallback((map) => {
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      onBoundsChange(map.getBounds(), map.getZoom())
    }, 600)
  }, [onBoundsChange])

  const map = useMapEvents({
    moveend: () => fire(map),
    zoomend: () => fire(map),
  })

  useEffect(() => {
    onBoundsChange(map.getBounds(), map.getZoom())
    return () => clearTimeout(timerRef.current)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return null
}

export default function MeetMap({ lat, lng, onSelect, onClose }) {
  const [places, setPlaces] = useState([])
  const [loading, setLoading] = useState(true)
  const [tooZoomedOut, setTooZoomedOut] = useState(false)
  const [selected, setSelected] = useState(null)
  const [activeTypes, setActiveTypes] = useState(new Set(['cafe', 'library', 'park', 'books']))
  const abortRef = useRef(null)

  const handleBoundsChange = useCallback((bounds, zoom) => {
    if (zoom < MIN_ZOOM) {
      setTooZoomedOut(true)
      setPlaces([])
      setLoading(false)
      return
    }

    setTooZoomedOut(false)
    setLoading(true)

    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller

    const sw = bounds.getSouthWest()
    const ne = bounds.getNorthEast()
    const url = `/api/geo/places?south=${sw.lat}&west=${sw.lng}&north=${ne.lat}&east=${ne.lng}`

    fetch(url, { signal: controller.signal })
      .then(r => r.json())
      .then(data => { setPlaces(data); setLoading(false) })
      .catch(err => { if (err.name !== 'AbortError') setLoading(false) })
  }, [])

  function toggleType(type) {
    setActiveTypes(prev => {
      const next = new Set(prev)
      next.has(type) ? next.delete(type) : next.add(type)
      return next
    })
  }

  const filtered = places.filter(p => activeTypes.has(p.type))

  return (
    <div className="fixed inset-0 z-[1000] flex flex-col bg-cream">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-4 py-3 flex items-center gap-3 flex-shrink-0">
        <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-dark" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div className="flex-1">
          <h2 className="font-bold text-dark leading-tight">Find a meeting spot</h2>
          <p className="text-xs text-gray-400">
            {loading
              ? 'Loading places…'
              : tooZoomedOut
              ? 'Zoom in to see places'
              : `${filtered.length} place${filtered.length !== 1 ? 's' : ''} in view`}
          </p>
        </div>
        {loading && (
          <div className="w-5 h-5 rounded-full border-2 border-primary border-t-transparent animate-spin flex-shrink-0" />
        )}
      </div>

      {/* Type filters */}
      <div className="bg-white border-b border-gray-100 px-4 py-2 flex gap-2 flex-shrink-0 overflow-x-auto">
        {Object.entries(PLACE_CONFIG).map(([type, cfg]) => (
          <button
            key={type}
            onClick={() => toggleType(type)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all flex-shrink-0 ${
              activeTypes.has(type) ? 'text-white border-transparent' : 'bg-white border-gray-200 text-gray-500'
            }`}
            style={activeTypes.has(type) ? { background: cfg.color, borderColor: cfg.color } : {}}
          >
            {cfg.emoji} {cfg.label}
          </button>
        ))}
      </div>

      {/* Map */}
      <div className="flex-1 relative min-h-0">
        {!lat || !lng ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-400 text-sm text-center px-8">
              Add your location in Profile to find nearby spots.
            </p>
          </div>
        ) : (
          <MapContainer
            center={[lat, lng]}
            zoom={15}
            className="h-full w-full"
            zoomControl={false}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://openstreetmap.org">OpenStreetMap</a>'
            />
            <MapEventHandler onBoundsChange={handleBoundsChange} />
            <Marker position={[lat, lng]} icon={userIcon()} />
            {filtered.map(place => (
              <Marker
                key={place.id}
                position={[place.lat, place.lng]}
                icon={placeIcon(place.type)}
                eventHandlers={{ click: () => setSelected(place) }}
              />
            ))}
          </MapContainer>
        )}

        {tooZoomedOut && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[1001] bg-white/90 backdrop-blur-sm rounded-full px-4 py-2 shadow text-xs font-medium text-gray-600">
            Zoom in to load nearby places
          </div>
        )}

        {/* Selected place card */}
        {selected && (
          <div className="absolute bottom-0 left-0 right-0 z-[1001] bg-white rounded-t-2xl shadow-2xl">
            <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mt-3 mb-4" />
            <div className="px-5 pb-6 space-y-3">
              <div className="flex items-start gap-3">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-xl flex-shrink-0 border-2 border-white shadow"
                  style={{ background: PLACE_CONFIG[selected.type]?.color || '#6B7280' }}
                >
                  {PLACE_CONFIG[selected.type]?.emoji || '📍'}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-dark leading-tight">{selected.name}</h3>
                  <p className="text-gray-400 text-sm mt-0.5">{PLACE_CONFIG[selected.type]?.label}</p>
                  {selected.address && (
                    <p className="text-gray-500 text-sm mt-1">{selected.address}</p>
                  )}
                </div>
                <button onClick={() => setSelected(null)} className="text-gray-400 p-1">✕</button>
              </div>
              <button
                onClick={() => onSelect(selected)}
                className="w-full bg-primary text-white py-3 rounded-xl font-semibold text-sm"
              >
                Suggest this place →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
