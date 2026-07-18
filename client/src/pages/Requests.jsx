import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

function Avatar({ name, photo, size = 'w-14 h-14' }) {
  return photo ? (
    <img src={photo} alt={name} className={`${size} rounded-full object-cover flex-shrink-0`} />
  ) : (
    <div className={`${size} rounded-full bg-gradient-to-br from-secondary to-primary flex items-center justify-center text-white font-bold text-xl flex-shrink-0`}>
      {name?.[0]?.toUpperCase()}
    </div>
  )
}

export default function Requests() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    axios.get('/api/connections/requests').then(r => { setRequests(r.data); setLoading(false) })
  }, [])

  async function accept(req) {
    setActing(req.id)
    try {
      await axios.put(`/api/connections/${req.id}/accept`)
      setRequests(prev => prev.filter(r => r.id !== req.id))
    } finally {
      setActing(null)
    }
  }

  async function decline(req) {
    setActing(req.id)
    try {
      await axios.put(`/api/connections/${req.id}/decline`)
      setRequests(prev => prev.filter(r => r.id !== req.id))
    } finally {
      setActing(null)
    }
  }

  if (loading) {
    return (
      <div className="p-4 space-y-3">
        <h1 className="text-2xl font-bold text-dark mb-5">Requests</h1>
        {[1, 2].map(i => <div key={i} className="h-28 card animate-pulse bg-gray-100" />)}
      </div>
    )
  }

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold text-dark mb-1">Connection Requests</h1>
      <p className="text-gray-400 text-sm mb-5">
        {requests.length === 0 ? 'No pending requests' : `${requests.length} pending`}
      </p>

      {requests.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">🤝</div>
          <h3 className="text-lg font-bold text-dark">No requests yet</h3>
          <p className="text-gray-400 text-sm mt-2 max-w-xs mx-auto">
            When someone wants to connect with you for language exchange, they'll appear here.
          </p>
          <button onClick={() => navigate('/')} className="btn-primary mt-6 px-8">
            Find partners
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map(req => {
            const speaks = [req.native_language, ...(req.spoken_languages || []).map(s => s.language)].filter(Boolean)
            const learning = req.learning_languages || []
            const isActing = acting === req.id

            return (
              <div key={req.id} className="card p-4 space-y-3">
                {/* Profile row */}
                <div
                  className="flex items-start gap-3 cursor-pointer"
                  onClick={() => navigate(`/user/${req.user_id}`)}
                >
                  <Avatar name={req.name} photo={req.photo_url} />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-dark text-base">{req.name}{req.age ? `, ${req.age}` : ''}</h3>
                    {req.city && <p className="text-gray-400 text-xs mt-0.5">{req.city}</p>}
                    <div className="mt-1.5 space-y-0.5 text-sm">
                      {speaks.length > 0 && (
                        <p className="text-gray-600">
                          <span className="text-gray-400">Speaks: </span>{speaks.join(', ')}
                        </p>
                      )}
                      {learning.length > 0 && (
                        <p className="text-gray-600">
                          <span className="text-gray-400">Learning: </span>{learning.join(', ')}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={() => accept(req)}
                    disabled={isActing}
                    className="flex-1 bg-primary text-white py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 transition-opacity"
                  >
                    {isActing ? '…' : 'Accept'}
                  </button>
                  <button
                    onClick={() => decline(req)}
                    disabled={isActing}
                    className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 transition-opacity"
                  >
                    Decline
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
