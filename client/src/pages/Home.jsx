import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import MatchCard from '../components/MatchCard'

export default function Home() {
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [connectingId, setConnectingId] = useState(null)
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    axios.get('/api/matches')
      .then(r => { setMatches(r.data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  async function handleConnect(match) {
    if (connectingId === match.id) return
    setConnectingId(match.id)
    try {
      const { connection_status, connection_id, id } = match

      if (connection_status === null) {
        // Send request
        const res = await axios.post('/api/connections', { recipient_id: id })
        setMatches(prev => prev.map(m =>
          m.id === id ? { ...m, connection_status: 'pending_sent', connection_id: res.data.id } : m
        ))
      } else if (connection_status === 'pending_sent') {
        // Cancel request
        await axios.delete(`/api/connections/${connection_id}`)
        setMatches(prev => prev.map(m =>
          m.id === id ? { ...m, connection_status: null, connection_id: null } : m
        ))
      } else if (connection_status === 'pending_received') {
        await axios.put(`/api/connections/${connection_id}/accept`)
        setMatches(prev => prev.filter(m => m.id !== id))
      }
    } catch (e) {
      console.error(e)
    } finally {
      setConnectingId(null)
    }
  }

  async function handleDecline(match) {
    const { connection_id, id } = match
    setConnectingId(id)
    try {
      await axios.put(`/api/connections/${connection_id}/decline`)
      setMatches(prev => prev.filter(m => m.id !== id))
    } catch (e) {
      console.error(e)
    } finally {
      setConnectingId(null)
    }
  }

  return (
    <div className="p-4">
      <div className="flex justify-center pt-2 pb-4">
        <img src="/Parlem Logo II.svg" alt="Parlem" className="h-12 w-auto" />
      </div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold text-dark">Discover</h1>
          <p className="text-gray-400 text-sm">
            {loading ? 'Finding partners…' : `${matches.length} exchange partner${matches.length !== 1 ? 's' : ''} found`}
          </p>
        </div>
        <button
          onClick={() => navigate('/settings')}
          className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center text-gray-500 hover:text-primary transition-colors"
          aria-label="Settings"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col gap-4">
          {[1, 2, 3].map(i => <div key={i} className="card h-72 animate-pulse bg-gray-100" />)}
        </div>
      ) : matches.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">🌍</div>
          <h3 className="text-lg font-bold text-dark">No matches yet</h3>
          <p className="text-gray-400 text-sm mt-2 max-w-xs mx-auto">
            {user?.native_language
              ? 'No complementary partners found yet. Check back soon!'
              : 'Complete your profile to start finding language exchange partners.'}
          </p>
          {!user?.native_language && (
            <button onClick={() => navigate('/onboarding')} className="btn-primary mt-6 px-8">
              Complete profile
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {matches.map(match => (
            <MatchCard
              key={match.id}
              match={match}
              onClick={() => navigate(`/user/${match.id}`)}
              onConnect={handleConnect}
              onDecline={handleDecline}
              connectLoading={connectingId === match.id}
            />
          ))}
        </div>
      )}
    </div>
  )
}
