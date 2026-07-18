import { NavLink, useLocation } from 'react-router-dom'
import { useState, useEffect, useRef } from 'react'
import axios from 'axios'

function DiscoverIcon({ active }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill={active ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 0 : 1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function ConnectionsIcon({ active }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill={active ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 0 : 1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
}

function ExploreIcon({ active }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill={active ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 0 : 1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
    </svg>
  )
}

function MessagesIcon({ active }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill={active ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 0 : 1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    </svg>
  )
}

function ProfileIcon({ active }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill={active ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 0 : 1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  )
}

export default function BottomNav() {
  const [requestCount, setRequestCount] = useState(0)
  const [hasUnreadMessages, setHasUnreadMessages] = useState(false)
  const [animTarget, setAnimTarget] = useState(null) // { to, key }
  const location = useLocation()
  const prevPath = useRef(null)

  function fetchRequests() {
    axios.get('/api/connections/requests').then(r => setRequestCount(r.data.length)).catch(() => {})
  }

  function fetchMessages() {
    axios.get('/api/conversations').then(r => {
      setHasUnreadMessages(r.data.some(c => c.unread > 0))
    }).catch(() => {})
  }

  // Background poll every 30 s
  useEffect(() => {
    fetchRequests()
    fetchMessages()
    const interval = setInterval(() => { fetchRequests(); fetchMessages() }, 30000)
    return () => clearInterval(interval)
  }, [])

  // Re-fetch counts on navigation so badges clear immediately after user action:
  // - Leaving /connections → re-fetch request count (user may have accepted/declined)
  // - Leaving /conversations/* → re-fetch unread messages (server marks as read on fetch)
  useEffect(() => {
    const prev = prevPath.current
    prevPath.current = location.pathname

    if (prev === '/connections') {
      fetchRequests()
    }
    if (prev?.startsWith('/conversations')) {
      const timer = setTimeout(fetchMessages, 600)
      return () => clearTimeout(timer)
    }
  }, [location.pathname])

  function handleTabClick(to) {
    setAnimTarget({ to, key: Date.now() })
  }

  const tabs = [
    { to: '/', label: 'Discover', Icon: DiscoverIcon },
    { to: '/connections', label: 'Connect', Icon: ConnectionsIcon, badge: requestCount },
    { to: '/explore', label: 'Explore', Icon: ExploreIcon },
    { to: '/conversations', label: 'Messages', Icon: MessagesIcon, dot: hasUnreadMessages },
    { to: '/profile', label: 'Profile', Icon: ProfileIcon },
  ]

  return (
    <div className="fixed bottom-0 left-0 right-0 max-w-lg mx-auto bg-white border-t border-gray-100 flex justify-around items-center py-2 z-50">
      {tabs.map(({ to, label, Icon, badge, dot }) => {
        const isAnimating = animTarget?.to === to
        const animKey = isAnimating ? animTarget.key : 0

        return (
          <NavLink
            key={to}
            to={to}
            end
            onClick={() => handleTabClick(to)}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-colors relative ${isActive ? 'text-primary' : 'text-gray-400'}`
            }
          >
            {({ isActive }) => (
              <>
                <div key={animKey} className={`relative ${isAnimating ? 'tab-pop' : ''}`}>
                  <Icon active={isActive} />
                  {badge > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 bg-primary text-white text-xs font-bold rounded-full w-4 h-4 flex items-center justify-center leading-none">
                      {badge > 9 ? '9+' : badge}
                    </span>
                  )}
                  {dot && !badge && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white" />
                  )}
                </div>
                <span className="text-xs font-medium">{label}</span>
              </>
            )}
          </NavLink>
        )
      })}
    </div>
  )
}
