import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

function Avatar({ name, photo }) {
  return photo ? (
    <img src={photo} alt={name} className="w-14 h-14 rounded-full object-cover flex-shrink-0" />
  ) : (
    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-secondary to-primary flex items-center justify-center text-white font-bold text-xl flex-shrink-0">
      {name?.[0]?.toUpperCase()}
    </div>
  )
}

function RequestsPanel({ requests, onAccept, onDecline, acting }) {
  const [open, setOpen] = useState(false)

  if (requests.length === 0) return null

  return (
    <div className="card overflow-hidden mb-4">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between p-4 text-left"
      >
        <div className="flex items-center gap-2">
          <span className="font-semibold text-dark">Connection Requests</span>
          <span className="bg-primary text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
            {requests.length > 9 ? '9+' : requests.length}
          </span>
        </div>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className={`w-5 h-5 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="border-t border-gray-100 divide-y divide-gray-100">
          {requests.map(req => {
            const speaks = [req.native_language, ...(req.spoken_languages || []).map(s => s.language)].filter(Boolean)
            const learning = req.learning_languages || []
            const isActing = acting === req.id

            return (
              <div key={req.id} className="p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <Avatar name={req.name} photo={req.photo_url} />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-dark text-base">{req.name}{req.age ? `, ${req.age}` : ''}</h3>
                    {req.city && <p className="text-gray-400 text-xs mt-0.5">{req.city}</p>}
                    <div className="mt-1 space-y-0.5 text-sm">
                      {speaks.length > 0 && (
                        <p className="text-gray-600"><span className="text-gray-400">Speaks: </span>{speaks.join(', ')}</p>
                      )}
                      {learning.length > 0 && (
                        <p className="text-gray-600"><span className="text-gray-400">Learning: </span>{learning.join(', ')}</p>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => onAccept(req)}
                    disabled={isActing}
                    className="flex-1 bg-primary text-white py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50"
                  >
                    {isActing ? '…' : 'Accept'}
                  </button>
                  <button
                    onClick={() => onDecline(req)}
                    disabled={isActing}
                    className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50"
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

export default function Connections() {
  const [connections, setConnections] = useState([])
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [messagingId, setMessagingId] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    Promise.all([
      axios.get('/api/connections'),
      axios.get('/api/connections/requests'),
    ]).then(([conns, reqs]) => {
      setConnections(conns.data)
      setRequests(reqs.data)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  async function acceptRequest(req) {
    setActing(req.id)
    try {
      await axios.put(`/api/connections/${req.id}/accept`)
      const accepted = requests.find(r => r.id === req.id)
      if (accepted) {
        setRequests(prev => prev.filter(r => r.id !== req.id))
        setConnections(prev => [{
          connection_id: req.id,
          user_id: accepted.user_id,
          name: accepted.name,
          photo_url: accepted.photo_url,
          native_language: accepted.native_language,
          age: accepted.age,
          city: accepted.city,
          spoken_languages: accepted.spoken_languages,
          learning_languages: accepted.learning_languages,
        }, ...prev])
      }
    } finally {
      setActing(null)
    }
  }

  async function declineRequest(req) {
    setActing(req.id)
    try {
      await axios.put(`/api/connections/${req.id}/decline`)
      setRequests(prev => prev.filter(r => r.id !== req.id))
    } finally {
      setActing(null)
    }
  }

  async function openChat(userId) {
    setMessagingId(userId)
    try {
      const res = await axios.post('/api/conversations', { other_user_id: userId })
      navigate(`/conversations/${res.data.id}`)
    } finally {
      setMessagingId(null)
    }
  }

  async function deleteConnection(conn) {
    setDeletingId(conn.connection_id)
    try {
      await axios.delete(`/api/connections/${conn.connection_id}`)
      setConnections(prev => prev.filter(c => c.connection_id !== conn.connection_id))
    } finally {
      setDeletingId(null)
    }
  }

  if (loading) {
    return (
      <div className="p-4 space-y-3">
        <div className="flex justify-center pt-2 pb-2">
          <img src="/Parlem Logo II.svg" alt="Parlem" className="h-12 w-auto" />
        </div>
        <h1 className="text-2xl font-bold text-dark mb-5">Connections</h1>
        {[1, 2, 3].map(i => <div key={i} className="h-20 card animate-pulse bg-gray-100" />)}
      </div>
    )
  }

  return (
    <div className="p-4">
      <div className="flex justify-center pt-2 pb-2">
        <img src="/Parlem Logo II.svg" alt="Parlem" className="h-12 w-auto" />
      </div>
      <h1 className="text-2xl font-bold text-dark mb-1">Connections</h1>
      <p className="text-gray-400 text-sm mb-5">
        {connections.length === 0 ? 'No connections yet' : `${connections.length} connection${connections.length !== 1 ? 's' : ''}`}
      </p>

      <RequestsPanel
        requests={requests}
        onAccept={acceptRequest}
        onDecline={declineRequest}
        acting={acting}
      />

      {connections.length === 0 && requests.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">🤝</div>
          <h3 className="text-lg font-bold text-dark">No connections yet</h3>
          <p className="text-gray-400 text-sm mt-2 max-w-xs mx-auto">
            Start by sending connection requests to people you'd like to practice with.
          </p>
          <button onClick={() => navigate('/')} className="btn-primary mt-6 px-8">
            Find partners
          </button>
        </div>
      ) : connections.length === 0 ? (
        <div className="text-center py-12 text-gray-400 text-sm">
          Accept a request to start a connection.
        </div>
      ) : (
        <div className="space-y-3">
          {connections.map(conn => {
            const speaks = [conn.native_language, ...(conn.spoken_languages || []).map(s => s.language)].filter(Boolean)
            const learning = conn.learning_languages || []
            const isDeleting = deletingId === conn.connection_id
            const isMessaging = messagingId === conn.user_id

            return (
              <div key={conn.connection_id} className="card p-4">
                <div
                  className="flex items-start gap-3 cursor-pointer"
                  onClick={() => navigate(`/user/${conn.user_id}`)}
                >
                  <Avatar name={conn.name} photo={conn.photo_url} />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-dark text-base">{conn.name}{conn.age ? `, ${conn.age}` : ''}</h3>
                    {conn.city && <p className="text-gray-400 text-xs mt-0.5">{conn.city}</p>}
                    <div className="mt-1 space-y-0.5 text-sm">
                      {speaks.length > 0 && (
                        <p className="text-gray-600"><span className="text-gray-400">Speaks: </span>{speaks.join(', ')}</p>
                      )}
                      {learning.length > 0 && (
                        <p className="text-gray-600"><span className="text-gray-400">Learning: </span>{learning.join(', ')}</p>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
                  <button
                    onClick={() => openChat(conn.user_id)}
                    disabled={isMessaging}
                    className="flex-1 bg-primary text-white py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50"
                  >
                    {isMessaging ? '…' : '💬 Message'}
                  </button>
                  <button
                    onClick={() => deleteConnection(conn)}
                    disabled={isDeleting}
                    className="px-4 py-2.5 rounded-xl text-sm font-medium border border-red-100 text-red-400 disabled:opacity-50"
                  >
                    {isDeleting ? '…' : 'Remove'}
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
