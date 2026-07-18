import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import { placeIcon } from '../components/MeetMap'

const PLACE_CONFIG = {
  cafe:    { emoji: '☕', label: 'Café', color: '#E8623A' },
  library: { emoji: '📚', label: 'Library', color: '#3B82F6' },
  park:    { emoji: '🌳', label: 'Park', color: '#10B981' },
  books:   { emoji: '📖', label: 'Bookstore', color: '#8B5CF6' },
}

const MIN_ZOOM = 13 // below this the bbox is too large to query usefully

function userIcon() {
  return L.divIcon({
    html: `<div style="background:#1A1A2E;width:14px;height:14px;border-radius:50%;border:3px solid white;box-shadow:0 0 0 3px rgba(26,26,46,0.3)"></div>`,
    className: '',
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  })
}

// Fires the callback whenever the map finishes a pan or zoom, and once on mount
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

  // Initial load — fire once when the component mounts inside MapContainer
  useEffect(() => {
    onBoundsChange(map.getBounds(), map.getZoom())
    return () => clearTimeout(timerRef.current)
  }, [])  // eslint-disable-line react-hooks/exhaustive-deps

  return null
}

export default function Explore() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [places, setPlaces] = useState([])
  const [loading, setLoading] = useState(false)
  const [tooZoomedOut, setTooZoomedOut] = useState(false)
  const [selected, setSelected] = useState(null)
  const [activeTypes, setActiveTypes] = useState(new Set(['cafe', 'library', 'park', 'books']))
  const [convos, setConvos] = useState([])
  const [showPicker, setShowPicker] = useState(false)
  const [pickerPlace, setPickerPlace] = useState(null)
  const [sending, setSending] = useState(false)
  const abortRef = useRef(null)

  const lat = user?.lat
  const lng = user?.lng

  const handleBoundsChange = useCallback((bounds, zoom) => {
    if (zoom < MIN_ZOOM) {
      setTooZoomedOut(true)
      setPlaces([])
      setLoading(false)
      return
    }

    setTooZoomedOut(false)
    setLoading(true)

    // Cancel any in-flight request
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

  function openPicker(place) {
    setPickerPlace(place)
    setSelected(null)
    axios.get('/api/conversations').then(r => {
      setConvos(r.data)
      setShowPicker(true)
    })
  }

  async function suggestToConvo(convoId) {
    if (!pickerPlace || sending) return
    setSending(true)
    try {
      await axios.post(`/api/conversations/${convoId}/messages`, {
        type: 'meetup',
        metadata: { place: pickerPlace, status: 'pending' },
      })
      setShowPicker(false)
      navigate(`/conversations/${convoId}`)
    } finally {
      setSending(false)
    }
  }

  const filtered = places.filter(p => activeTypes.has(p.type))

  if (!lat || !lng) {
    return (
      <div className="p-4 flex flex-col h-[calc(100vh-5rem)]">
        <div className="flex justify-center pt-1 pb-4">
          <img src="/Parlem Logo II.svg" alt="Parlem" className="h-12 w-auto" />
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center max-w-xs">
            <div className="text-6xl mb-4">🗺️</div>
            <h3 className="text-lg font-bold text-dark">Add your location first</h3>
            <p className="text-gray-400 text-sm mt-2 leading-relaxed">
              Go to your profile and add your city to discover nearby meeting spots.
            </p>
            <button onClick={() => navigate('/profile')} className="btn-primary mt-6 px-8">
              Update profile
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)]">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-4 py-3 flex-shrink-0 flex items-center justify-between">
        <div>
          <img src="/Parlem Logo II.svg" alt="Parlem" className="h-9 w-auto mb-0.5" />
          <p className="text-xs text-gray-400 mt-0.5">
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
        <MapContainer center={[lat, lng]} zoom={15} className="h-full w-full" zoomControl={false}>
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

        {/* Zoom-out prompt */}
        {tooZoomedOut && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[1001] bg-white/90 backdrop-blur-sm rounded-full px-4 py-2 shadow text-xs font-medium text-gray-600">
            Zoom in to load nearby places
          </div>
        )}

        {/* Selected place card */}
        {selected && (
          <div className="absolute bottom-0 left-0 right-0 z-[1001] bg-white rounded-t-2xl shadow-2xl">
            <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mt-3 mb-4" />
            <div className="px-5 pb-6 space-y-4">
              <div className="flex items-start gap-3">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-xl flex-shrink-0"
                  style={{ background: PLACE_CONFIG[selected.type]?.color || '#6B7280' }}
                >
                  {PLACE_CONFIG[selected.type]?.emoji || '📍'}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-dark leading-tight">{selected.name}</h3>
                  <p className="text-xs text-gray-400 mt-0.5">{PLACE_CONFIG[selected.type]?.label}</p>
                  {selected.address && (
                    <p className="text-sm text-gray-500 mt-1">{selected.address}</p>
                  )}
                </div>
                <button onClick={() => setSelected(null)} className="text-gray-400 p-1 text-lg leading-none">✕</button>
              </div>
              <button
                onClick={() => openPicker(selected)}
                className="w-full bg-primary text-white py-3 rounded-xl font-semibold text-sm"
              >
                Suggest this place to a connection →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Conversation picker sheet */}
      {showPicker && (
        <div className="fixed inset-0 z-[2000] flex items-end justify-center">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowPicker(false)} />
          <div className="relative bg-white rounded-t-3xl w-full max-w-lg max-h-[70vh] flex flex-col">
            <div className="px-5 pt-5 pb-3 border-b border-gray-100 flex-shrink-0">
              <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4" />
              <h3 className="font-bold text-dark">Send to a conversation</h3>
              <p className="text-sm text-gray-500 mt-0.5">
                Suggest <span className="font-semibold text-dark">{pickerPlace?.name}</span>
              </p>
            </div>
            <div className="overflow-y-auto flex-1">
              {convos.length === 0 ? (
                <div className="text-center py-10 text-gray-400 text-sm">
                  No active conversations yet.
                </div>
              ) : (
                <div className="p-3 space-y-1">
                  {convos.map(convo => (
                    <button
                      key={convo.id}
                      onClick={() => suggestToConvo(convo.id)}
                      disabled={sending}
                      className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors text-left disabled:opacity-50"
                    >
                      {convo.other_photo ? (
                        <img src={convo.other_photo} alt={convo.other_name} className="w-10 h-10 rounded-full object-cover flex-shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-secondary to-primary flex items-center justify-center text-white font-bold flex-shrink-0">
                          {convo.other_name?.[0]?.toUpperCase()}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-dark text-sm">{convo.other_name}</p>
                        {convo.last_message && (
                          <p className="text-xs text-gray-400 truncate mt-0.5">{convo.last_message}</p>
                        )}
                      </div>
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-gray-300 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
