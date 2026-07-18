import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { io } from 'socket.io-client'
import { useAuth } from '../context/AuthContext'
import MeetMap from '../components/MeetMap'
import PlaceCard from '../components/PlaceCard'

export default function Chat() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [messages, setMessages] = useState([])
  const [convo, setConvo] = useState(null)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [showMap, setShowMap] = useState(false)
  const bottomRef = useRef()
  const socketRef = useRef()
  const inputRef = useRef()

  useEffect(() => {
    Promise.all([
      axios.get(`/api/conversations/${id}`),
      axios.get(`/api/conversations/${id}/messages`)
    ]).then(([c, m]) => {
      setConvo(c.data)
      setMessages(m.data)
    })

    const socket = io('/', { path: '/socket.io' })
    socketRef.current = socket
    socket.emit('join', user.id)

    socket.on('new_message', msg => {
      if (String(msg.conversationId) === String(id)) {
        setMessages(prev => {
          // Avoid duplicates (e.g. if sender also receives their own socket echo)
          if (prev.find(m => m.id === msg.id)) return prev
          return [...prev, {
            id: msg.id || `tmp-${Date.now()}`,
            sender_id: msg.senderId,
            content: msg.content,
            type: msg.type || 'text',
            metadata: msg.metadata || null,
            created_at: msg.created_at || new Date().toISOString(),
          }]
        })
      }
    })

    socket.on('meetup_update', ({ conversationId, messageId, status, pinnedMeetup }) => {
      if (String(conversationId) !== String(id)) return
      setMessages(prev => prev.map(m => {
        if (m.id !== messageId) return m
        return { ...m, metadata: { ...m.metadata, status } }
      }))
      if (pinnedMeetup) {
        setConvo(prev => prev ? { ...prev, pinned_meetup: pinnedMeetup } : prev)
      }
    })

    return () => socket.disconnect()
  }, [id, user.id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendMessage(e) {
    e.preventDefault()
    const content = text.trim()
    if (!content || sending) return
    setText('')
    setSending(true)
    try {
      const res = await axios.post(`/api/conversations/${id}/messages`, { content })
      setMessages(prev => [...prev, res.data])
      if (convo?.other_id) {
        socketRef.current?.emit('send_message', {
          conversationId: id,
          recipientId: convo.other_id,
          content,
          senderId: user.id,
        })
      }
    } finally {
      setSending(false)
      inputRef.current?.focus()
    }
  }

  async function sendMeetupSuggestion(place) {
    setShowMap(false)
    try {
      const res = await axios.post(`/api/conversations/${id}/messages`, {
        type: 'meetup',
        metadata: { place, status: 'pending' },
      })
      setMessages(prev => [...prev, res.data])
      if (convo?.other_id) {
        socketRef.current?.emit('send_meetup', {
          conversationId: id,
          recipientId: convo.other_id,
          message: res.data,
          senderId: user.id,
        })
      }
    } catch (err) {
      console.error('Failed to send meetup suggestion', err)
    }
  }

  function handleMeetupUpdate(messageId, metadata, pinnedMeetup) {
    setMessages(prev => prev.map(m => m.id === messageId ? { ...m, metadata } : m))
    if (pinnedMeetup) setConvo(prev => prev ? { ...prev, pinned_meetup: pinnedMeetup } : prev)
  }

  function formatTime(iso) {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const mapLat = user?.lat
  const mapLng = user?.lng

  return (
    <>
      {showMap && (
        <MeetMap
          lat={mapLat}
          lng={mapLng}
          onSelect={sendMeetupSuggestion}
          onClose={() => setShowMap(false)}
        />
      )}

      <div className="flex flex-col h-[calc(100vh-5rem)]">
        {/* Header */}
        <div className="bg-white border-b border-gray-100 px-4 py-3 flex items-center gap-3 flex-shrink-0">
          <button onClick={() => navigate('/conversations')} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-dark" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          {convo?.other_photo ? (
            <img src={convo.other_photo} alt={convo.other_name} className="w-8 h-8 rounded-full object-cover" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-secondary to-primary flex items-center justify-center text-white text-sm font-bold">
              {convo?.other_name?.[0]?.toUpperCase()}
            </div>
          )}
          <button
            onClick={() => convo?.other_id && navigate(`/user/${convo.other_id}`)}
            className="font-semibold text-dark hover:text-primary transition-colors flex-1 text-left"
          >
            {convo?.other_name || '…'}
          </button>
          <button
            onClick={() => setShowMap(true)}
            className="flex items-center gap-1.5 text-xs font-semibold text-primary bg-primary/10 px-3 py-1.5 rounded-full hover:bg-primary/20 transition-colors flex-shrink-0"
          >
            📍 Meet
          </button>
        </div>

        {/* Pinned meetup banner */}
        {convo?.pinned_meetup && (
          <div className="bg-emerald-50 border-b border-emerald-100 px-4 py-2.5 flex items-center gap-2.5 flex-shrink-0">
            <span className="text-base">📍</span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-emerald-700 leading-tight">
                Meetup: {convo.pinned_meetup.name}
              </p>
              {convo.pinned_meetup.address && (
                <p className="text-xs text-emerald-600 truncate">{convo.pinned_meetup.address}</p>
              )}
            </div>
            <span className="text-emerald-500 text-xs font-bold ml-auto flex-shrink-0">✓ Confirmed</span>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-1 bg-cream">
          {messages.length === 0 && (
            <p className="text-center text-gray-400 text-sm mt-8">
              Say hello to {convo?.other_name || 'your partner'} 👋
            </p>
          )}
          {messages.map((msg, i) => {
            const isMe = msg.sender_id === user.id
            const showTime = i === messages.length - 1 || messages[i + 1]?.sender_id !== msg.sender_id

            if (msg.type === 'meetup') {
              return (
                <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} py-1`}>
                  <PlaceCard
                    message={msg}
                    isMe={isMe}
                    convoId={id}
                    onUpdate={handleMeetupUpdate}
                    onDeclineAndRemap={() => setShowMap(true)}
                  />
                  {showTime && (
                    <span className="text-xs text-gray-400 mt-1 px-1">{formatTime(msg.created_at)}</span>
                  )}
                </div>
              )
            }

            return (
              <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                  isMe ? 'bg-primary text-white rounded-br-sm' : 'bg-white text-dark shadow-sm rounded-bl-sm'
                }`}>
                  {msg.content}
                </div>
                {showTime && (
                  <span className="text-xs text-gray-400 mt-1 px-1">{formatTime(msg.created_at)}</span>
                )}
              </div>
            )
          })}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <form onSubmit={sendMessage} className="bg-white border-t border-gray-100 px-4 py-3 flex items-center gap-2 flex-shrink-0">
          <input
            ref={inputRef}
            className="flex-1 bg-gray-100 rounded-2xl px-4 py-2.5 text-sm focus:outline-none focus:bg-gray-50 transition-colors text-dark"
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Message…"
            autoComplete="off"
          />
          <button
            type="submit"
            disabled={!text.trim() || sending}
            className="w-10 h-10 bg-primary rounded-full flex items-center justify-center text-white disabled:opacity-40 transition-opacity flex-shrink-0"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </form>
      </div>
    </>
  )
}
