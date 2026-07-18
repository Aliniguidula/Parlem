import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

function Avatar({ name, photo }) {
  return photo ? (
    <img src={photo} alt={name} className="w-12 h-12 rounded-full object-cover flex-shrink-0" />
  ) : (
    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-secondary to-primary flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
      {name?.[0]?.toUpperCase()}
    </div>
  )
}

export default function Conversations() {
  const [convos, setConvos] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    axios.get('/api/conversations').then(r => { setConvos(r.data); setLoading(false) })
  }, [])

  if (loading) {
    return (
      <div className="p-4 space-y-3">
        <div className="flex justify-center pt-2 pb-2">
          <img src="/Parlem Logo II.svg" alt="Parlem" className="h-12 w-auto" />
        </div>
        <h1 className="text-2xl font-bold text-dark mb-5">Messages</h1>
        {[1, 2, 3].map(i => <div key={i} className="h-16 card animate-pulse bg-gray-100" />)}
      </div>
    )
  }

  return (
    <div className="p-4">
      <div className="flex justify-center pt-2 pb-2">
        <img src="/Parlem Logo II.svg" alt="Parlem" className="h-12 w-auto" />
      </div>
      <h1 className="text-2xl font-bold text-dark mb-5">Messages</h1>

      {convos.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">💬</div>
          <h3 className="text-lg font-bold text-dark">No messages yet</h3>
          <p className="text-gray-400 text-sm mt-2">
            Find a language partner and tap "Send a message" on their profile.
          </p>
          <button onClick={() => navigate('/')} className="btn-primary mt-6 px-8">
            Find partners
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {convos.map(convo => (
            <div
              key={convo.id}
              onClick={() => navigate(`/conversations/${convo.id}`)}
              className="card p-4 flex items-center gap-3 cursor-pointer active:bg-gray-50 transition-colors"
            >
              <div className="flex-shrink-0">
                <Avatar name={convo.other_name} photo={convo.other_photo} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-dark">{convo.other_name}</span>
                  {convo.unread > 0 && (
                    <span className="bg-primary text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0">
                      {convo.unread}
                    </span>
                  )}
                </div>
                <p className="text-gray-400 text-sm truncate mt-0.5">
                  {convo.last_message || 'Say hello! 👋'}
                </p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-gray-300 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
