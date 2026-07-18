import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'

export default function Settings() {
  const { user, updateUser } = useAuth()
  const navigate = useNavigate()
  const [filters, setFilters] = useState({ filter_gender: 'any', filter_age_min: 18, filter_age_max: 99, show_city: true })
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (user) {
      setFilters({
        filter_gender: user.filter_gender || 'any',
        filter_age_min: user.filter_age_min ?? 18,
        filter_age_max: user.filter_age_max ?? 99,
        show_city: user.show_city !== 0,
      })
    }
  }, [user])

  function set(key, val) {
    setFilters(f => ({ ...f, [key]: val }))
  }

  async function save() {
    const payload = {
      ...user,
      spoken_languages: user.spoken_languages || [],
      learning_languages: user.learning_languages || [],
      ...filters,
    }
    const res = await axios.put('/api/users/me', payload)
    updateUser(res.data)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="p-4 space-y-4">
      <div className="flex justify-center pt-2 pb-1">
        <img src="/Parlem Logo II.svg" alt="Parlem" className="h-12 w-auto" />
      </div>
      <div className="flex items-center gap-3 mb-5">
        <button onClick={() => navigate(-1)} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-dark" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-2xl font-bold text-dark">Settings</h1>
      </div>

      <div className="card p-4 space-y-5">
        <h3 className="font-bold text-dark">Match filters</h3>

        <div>
          <label className="text-sm font-medium text-gray-600 block mb-2">Show me</label>
          <div className="flex flex-wrap gap-2">
            {[
              { value: 'any', label: 'Everyone' },
              { value: 'man', label: 'Men' },
              { value: 'woman', label: 'Women' },
              { value: 'non-binary', label: 'Non-binary' },
            ].map(opt => (
              <button
                key={opt.value}
                onClick={() => set('filter_gender', opt.value)}
                className={`px-4 py-2 rounded-xl text-sm border transition-all font-medium ${filters.filter_gender === opt.value ? 'bg-primary text-white border-primary' : 'border-gray-200 text-gray-600 bg-white'}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-2">
            This is a safety feature — use it if you prefer to meet people of a specific gender.
          </p>
        </div>

        <div>
          <label className="text-sm font-medium text-gray-600 block mb-2">
            Age range: <span className="text-primary font-bold">{filters.filter_age_min} – {filters.filter_age_max}</span>
          </label>
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-400 w-6">Min</span>
              <input
                type="range" min="18" max="80"
                value={filters.filter_age_min}
                onChange={e => set('filter_age_min', Math.min(Number(e.target.value), filters.filter_age_max - 1))}
                className="flex-1"
              />
              <span className="text-sm text-dark w-8 text-right">{filters.filter_age_min}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-400 w-6">Max</span>
              <input
                type="range" min="19" max="100"
                value={filters.filter_age_max}
                onChange={e => set('filter_age_max', Math.max(Number(e.target.value), filters.filter_age_min + 1))}
                className="flex-1"
              />
              <span className="text-sm text-dark w-8 text-right">{filters.filter_age_max}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card p-4 space-y-3">
        <h3 className="font-bold text-dark">Privacy</h3>
        <button
          type="button"
          onClick={() => set('show_city', !filters.show_city)}
          className="w-full flex items-center justify-between gap-3"
        >
          <div className="text-left">
            <p className="text-sm font-medium text-dark">Show my city to others</p>
            <p className="text-xs text-gray-400 mt-0.5">
              {filters.show_city ? 'Your city is visible on your profile' : 'Your city is hidden from other users'}
            </p>
          </div>
          <div className={`w-11 h-6 rounded-full flex items-center transition-colors flex-shrink-0 ${filters.show_city ? 'bg-primary' : 'bg-gray-200'}`}>
            <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform mx-0.5 ${filters.show_city ? 'translate-x-5' : 'translate-x-0'}`} />
          </div>
        </button>
      </div>

      <div className="card p-4 space-y-3">
        <h3 className="font-bold text-dark">Safety</h3>
        <p className="text-sm text-gray-500 leading-relaxed">
          You can block or report any user directly from their profile. Blocked users won't appear in your matches and can't message you.
        </p>
        <p className="text-sm text-gray-500 leading-relaxed">
          Parlem is for in-person language exchange. Always meet in public places and trust your instincts.
        </p>
      </div>

      <button
        onClick={save}
        className={`btn-primary w-full transition-all ${saved ? 'bg-emerald-500' : ''}`}
      >
        {saved ? '✓ Saved!' : 'Save settings'}
      </button>
    </div>
  )
}
