const OPEN_TO_LABEL = {
  both:     { text: 'Teaching & Learning', color: 'bg-emerald-100 text-emerald-700' },
  learning: { text: 'Wants to learn',      color: 'bg-blue-100 text-blue-700' },
  helping:  { text: 'Wants to teach',      color: 'bg-violet-100 text-violet-700' },
  friends:  { text: 'Making friends',      color: 'bg-gray-100 text-gray-600' },
}

function ConnectButton({ status, loading, onAccept, onDecline }) {
  if (status === 'pending_received') {
    return (
      <div className="flex gap-2">
        <button
          onClick={onAccept}
          disabled={loading}
          className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-emerald-50 text-emerald-700 disabled:opacity-50 transition-all"
        >
          {loading ? '…' : '✓ Accept'}
        </button>
        <button
          onClick={onDecline}
          disabled={loading}
          className="px-5 py-2.5 rounded-xl text-sm font-medium border border-gray-200 text-gray-500 disabled:opacity-50 transition-all"
        >
          Decline
        </button>
      </div>
    )
  }

  const cfg = {
    null:         { label: '🤝 Request a connection', style: 'bg-primary text-white' },
    pending_sent: { label: '✓ Requested  ·  tap to cancel', style: 'bg-gray-100 text-gray-500' },
  }[String(status)] ?? null

  if (!cfg) return null

  return (
    <button
      onClick={onAccept}
      disabled={loading}
      className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-all disabled:opacity-50 ${cfg.style}`}
    >
      {loading ? '…' : cfg.label}
    </button>
  )
}

export default function MatchCard({ match, onClick, onConnect, onDecline, connectLoading }) {
  const badge = OPEN_TO_LABEL[match.open_to] || OPEN_TO_LABEL.both

  const speaksAll = [
    match.native_language,
    ...(match.spoken_languages || []).map(s => s.language),
  ].filter(Boolean)

  const learningAll = match.learning_languages || []

  return (
    <div className="card overflow-hidden">
      {/* Tappable profile area — navigation only, no buttons inside */}
      <div
        onClick={onClick}
        className="cursor-pointer active:scale-[0.99] transition-transform"
      >
        <div className="relative">
          {match.photo_url ? (
            <img src={match.photo_url} alt={match.name} className="w-full h-52 object-cover" style={{ objectPosition: match.photo_position || '50% 50%' }} />
          ) : (
            <div className="w-full h-52 bg-gradient-to-br from-secondary to-primary flex items-center justify-center text-6xl font-bold text-white">
              {match.name?.[0]?.toUpperCase()}
            </div>
          )}
          {match.distance_km !== null && (
            <span className="absolute top-3 right-3 text-xs px-2.5 py-1 rounded-full bg-black/50 text-white backdrop-blur-sm font-medium">
              📍 {match.distance_km} km away
            </span>
          )}
        </div>

        <div className={`p-4 ${onConnect ? 'pb-3' : ''}`}>
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h3 className="font-bold text-dark text-lg leading-tight">
                {match.name}{match.age ? `, ${match.age}` : ''}
              </h3>
              {match.city && <p className="text-gray-400 text-sm">{match.city}</p>}
            </div>
            <span className={`text-xs px-2.5 py-1 rounded-full whitespace-nowrap flex-shrink-0 font-medium ${badge.color}`}>
              {badge.text}
            </span>
          </div>

          <div className="space-y-1 text-sm">
            {speaksAll.length > 0 && (
              <p className="text-gray-600">
                <span className="text-gray-400 font-medium">Speaks: </span>
                {speaksAll.join(', ')}
              </p>
            )}
            {learningAll.length > 0 && (
              <p className="text-gray-600">
                <span className="text-gray-400 font-medium">Learning: </span>
                {learningAll.join(', ')}
              </p>
            )}
          </div>

          {match.bio && (
            <p className="text-gray-400 text-sm mt-2.5 line-clamp-2 leading-relaxed">{match.bio}</p>
          )}
        </div>
      </div>

      {/* Button row — sibling of the tappable area, NOT a child.
          Clicks here can never reach the navigation handler above. */}
      {onConnect && (
        <div className="px-4 pb-4 pt-0 border-t border-gray-100 mt-0">
          <div className="pt-3">
            <ConnectButton
              status={match.connection_status}
              loading={connectLoading}
              onAccept={() => onConnect(match)}
              onDecline={() => onDecline?.(match)}
            />
          </div>
        </div>
      )}
    </div>
  )
}
