import { useState } from 'react'
import axios from 'axios'

const TYPE_CONFIG = {
  cafe:    { emoji: '☕', label: 'Café', color: '#E8623A' },
  library: { emoji: '📚', label: 'Library', color: '#3B82F6' },
  park:    { emoji: '🌳', label: 'Park', color: '#10B981' },
  books:   { emoji: '📖', label: 'Bookstore', color: '#8B5CF6' },
}

export default function PlaceCard({ message, isMe, convoId, onUpdate, onDeclineAndRemap }) {
  const [loading, setLoading] = useState(false)
  const { place, status } = message.metadata || {}
  const cfg = TYPE_CONFIG[place?.type] || { emoji: '📍', label: 'Place', color: '#6B7280' }

  async function respond(action) {
    setLoading(true)
    try {
      const res = await axios.put(`/api/conversations/${convoId}/messages/${message.id}/meetup`, { action })
      onUpdate(message.id, res.data.metadata, res.data.pinnedMeetup)
      if (action === 'decline') onDeclineAndRemap()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-[82%] rounded-2xl overflow-hidden bg-white shadow-sm border border-gray-100">
      <div className="h-1.5" style={{ background: cfg.color }} />
      <div className="p-4 space-y-3">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Meeting place suggestion</span>
        </div>
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
            style={{ background: `${cfg.color}20` }}
          >
            {cfg.emoji}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-dark text-sm leading-tight">{place?.name || 'Unknown place'}</p>
            <p className="text-xs text-gray-400 mt-0.5">{cfg.label}</p>
            {place?.address && (
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">{place.address}</p>
            )}
          </div>
        </div>

        {status === 'pending' && !isMe && (
          <div className="space-y-2 pt-1">
            <p className="text-sm text-gray-600 font-medium">Does this place work for you?</p>
            <div className="flex gap-2">
              <button
                onClick={() => respond('accept')}
                disabled={loading}
                className="flex-1 bg-primary text-white py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50"
              >
                {loading ? '…' : "Yes, let's meet there! ✓"}
              </button>
              <button
                onClick={() => respond('decline')}
                disabled={loading}
                className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50"
              >
                Suggest another →
              </button>
            </div>
          </div>
        )}

        {status === 'pending' && isMe && (
          <p className="text-xs text-gray-400 italic">Waiting for their response…</p>
        )}

        {status === 'accepted' && (
          <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 rounded-xl px-3 py-2">
            <span className="text-sm">✓</span>
            <span className="text-sm font-semibold">Meetup confirmed!</span>
          </div>
        )}

        {status === 'declined' && (
          <p className="text-xs text-gray-400 italic">
            {isMe
              ? "They'd like to suggest somewhere else."
              : 'You declined — suggest another place.'}
          </p>
        )}
      </div>
    </div>
  )
}
