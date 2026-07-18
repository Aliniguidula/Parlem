import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'

const OPEN_TO = {
  both: 'Teaching & Learning',
  learning: 'Wants to learn',
  helping: 'Wants to teach',
  friends: 'Making friends',
}

export default function MatchDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    axios.get(`/api/users/${id}`)
      .then(r => { setProfile(r.data); setLoading(false) })
      .catch(() => navigate('/'))
  }, [id])

  async function requestConnection() {
    setActionLoading(true)
    try {
      const res = await axios.post('/api/connections', { recipient_id: Number(id) })
      setProfile(p => ({ ...p, connection_id: res.data.id, connection_status: 'pending_sent' }))
    } finally {
      setActionLoading(false)
    }
  }

  async function acceptConnection() {
    setActionLoading(true)
    try {
      await axios.put(`/api/connections/${profile.connection_id}/accept`)
      setProfile(p => ({ ...p, connection_status: 'accepted' }))
    } finally {
      setActionLoading(false)
    }
  }

  async function declineConnection() {
    setActionLoading(true)
    try {
      await axios.put(`/api/connections/${profile.connection_id}/decline`)
      navigate(-1)
    } finally {
      setActionLoading(false)
    }
  }

  async function startChat() {
    setActionLoading(true)
    try {
      const res = await axios.post('/api/conversations', { other_user_id: Number(id) })
      navigate(`/conversations/${res.data.id}`)
    } finally {
      setActionLoading(false)
    }
  }

  async function blockUser() {
    if (!confirm(`Block ${profile.name}? They won't appear in your matches.`)) return
    await axios.post('/api/reports/block', { user_id: id })
    navigate('/')
  }

  async function reportUser() {
    const reason = prompt(`Why are you reporting ${profile.name}?`)
    if (reason === null) return
    await axios.post('/api/reports/report', { user_id: id, reason })
    alert('Report submitted. This user has been blocked.')
    navigate('/')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }
  if (!profile) return null

  const { connection_status } = profile

  return (
    <div className="pb-6">
      {/* Hero photo */}
      <div className="relative">
        {profile.photo_url ? (
          <img src={profile.photo_url} alt={profile.name} className="w-full h-80 object-cover" style={{ objectPosition: profile.photo_position || '50% 50%' }} />
        ) : (
          <div className="w-full h-80 bg-gradient-to-br from-secondary to-primary flex items-center justify-center text-8xl font-bold text-white">
            {profile.name?.[0]?.toUpperCase()}
          </div>
        )}
        <button
          onClick={() => navigate(-1)}
          className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm rounded-full p-2.5 shadow-sm"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-dark" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      </div>

      <div className="p-4 space-y-4">
        {/* Name + safety actions */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold text-dark leading-tight">
              {profile.name}{profile.age ? `, ${profile.age}` : ''}
            </h1>
            {profile.city && <p className="text-gray-400 text-sm mt-0.5">{profile.city}</p>}
            {profile.open_to && (
              <span className="inline-block mt-1.5 text-xs bg-secondary/20 text-dark px-2.5 py-1 rounded-full font-medium">
                {OPEN_TO[profile.open_to]}
              </span>
            )}
          </div>
          <div className="flex gap-2 flex-shrink-0 mt-1">
            <button onClick={blockUser} className="text-xs text-gray-400 px-3 py-1.5 rounded-xl border border-gray-200">Block</button>
            <button onClick={reportUser} className="text-xs text-red-400 px-3 py-1.5 rounded-xl border border-red-100">Report</button>
          </div>
        </div>

        {profile.bio && <p className="text-gray-600 leading-relaxed">{profile.bio}</p>}

        {/* Languages */}
        <div className="card p-4 space-y-4">
          <h3 className="font-bold text-dark">Languages</h3>
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Speaks</p>
            <div className="flex flex-wrap gap-2">
              <span className="bg-secondary/25 text-dark text-sm px-3 py-1.5 rounded-full font-medium">
                {profile.native_language} · native
              </span>
              {(profile.spoken_languages || []).map(({ language, proficiency }) => (
                <span key={language} className="bg-gray-100 text-gray-700 text-sm px-3 py-1.5 rounded-full">
                  {language} · {proficiency}
                </span>
              ))}
            </div>
          </div>
          {profile.learning_languages?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Learning</p>
              <div className="flex flex-wrap gap-2">
                {profile.learning_languages.map(lang => (
                  <span key={lang} className="bg-primary/10 text-primary text-sm px-3 py-1.5 rounded-full font-medium">
                    {lang}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Connection action */}
        {connection_status === 'accepted' && (
          <button onClick={startChat} disabled={actionLoading} className="btn-primary w-full text-base">
            {actionLoading ? 'Opening…' : '💬 Send a message'}
          </button>
        )}

        {connection_status === 'pending_sent' && (
          <div className="w-full py-3.5 rounded-xl bg-gray-100 text-gray-500 text-center text-sm font-semibold">
            ✓ Connection request sent
          </div>
        )}

        {connection_status === 'pending_received' && (
          <div className="space-y-2">
            <p className="text-center text-sm text-gray-500 font-medium">
              {profile.name} wants to connect with you
            </p>
            <div className="flex gap-2">
              <button onClick={acceptConnection} disabled={actionLoading} className="btn-primary flex-1">
                {actionLoading ? '…' : 'Accept'}
              </button>
              <button onClick={declineConnection} disabled={actionLoading} className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold">
                Decline
              </button>
            </div>
          </div>
        )}

        {!connection_status && (
          <button onClick={requestConnection} disabled={actionLoading} className="btn-primary w-full text-base">
            {actionLoading ? 'Sending…' : '🤝 Request a connection'}
          </button>
        )}
      </div>
    </div>
  )
}
