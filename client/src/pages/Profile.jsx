import { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import CityAutocomplete from '../components/CityAutocomplete'

const LANGUAGES = [
  'Afrikaans', 'Albanian', 'Amharic', 'Arabic', 'Armenian', 'Azerbaijani',
  'Basque', 'Belarusian', 'Bengali', 'Bosnian', 'Bulgarian', 'Burmese',
  'Cantonese', 'Catalan', 'Croatian', 'Czech',
  'Danish', 'Dutch',
  'English', 'Estonian',
  'Farsi', 'Finnish', 'French',
  'Galician', 'Georgian', 'German', 'Greek', 'Gujarati',
  'Hausa', 'Hebrew', 'Hindi', 'Hungarian',
  'Icelandic', 'Indonesian', 'Irish', 'Italian',
  'Japanese', 'Javanese',
  'Kannada', 'Kazakh', 'Khmer', 'Korean', 'Kurdish',
  'Lao', 'Latvian', 'Lithuanian',
  'Macedonian', 'Malay', 'Malayalam', 'Maltese', 'Mandarin', 'Marathi', 'Mongolian',
  'Nepali', 'Norwegian',
  'Pashto', 'Polish', 'Portuguese', 'Punjabi',
  'Romanian', 'Russian',
  'Serbian', 'Sinhalese', 'Slovak', 'Slovenian', 'Somali', 'Spanish', 'Swahili', 'Swedish',
  'Tagalog', 'Tamil', 'Telugu', 'Thai', 'Turkish',
  'Ukrainian', 'Urdu', 'Uzbek',
  'Vietnamese',
  'Welsh',
  'Yoruba',
  'Zulu',
]
const PROFICIENCY = ['beginner', 'intermediate', 'fluent']
const OPEN_TO_OPTS = [
  { value: 'both', label: '⇄ Teaching & Learning' },
  { value: 'learning', label: '📖 Just learning' },
  { value: 'helping', label: '🎓 Just teaching' },
  { value: 'friends', label: '👋 Making friends' },
]

function PhotoCropModal({ file, onConfirm, onCancel }) {
  const [pos, setPos] = useState({ x: 50, y: 50 })
  const [objectUrl, setObjectUrl] = useState(null)

  useEffect(() => {
    const url = URL.createObjectURL(file)
    setObjectUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  if (!objectUrl) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-white rounded-t-3xl w-full max-w-lg p-6 space-y-5">
        <div>
          <h3 className="text-lg font-bold text-dark">Position your photo</h3>
          <p className="text-sm text-gray-500 mt-0.5">Adjust the sliders to frame what others will see.</p>
        </div>

        <div className="flex justify-center">
          <div className="w-48 h-48 rounded-full overflow-hidden border-4 border-primary shadow-lg">
            <img
              src={objectUrl}
              alt="preview"
              className="w-full h-full object-cover"
              style={{ objectPosition: `${pos.x}% ${pos.y}%` }}
            />
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-gray-500">Horizontal focus</label>
            <input
              type="range" min="0" max="100" value={pos.x}
              onChange={e => setPos(p => ({ ...p, x: Number(e.target.value) }))}
              className="w-full mt-1 accent-primary"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500">Vertical focus</label>
            <input
              type="range" min="0" max="100" value={pos.y}
              onChange={e => setPos(p => ({ ...p, y: Number(e.target.value) }))}
              className="w-full mt-1 accent-primary"
            />
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <button onClick={onCancel} className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold">
            Cancel
          </button>
          <button onClick={() => onConfirm(pos)} className="flex-1 py-3 rounded-xl bg-primary text-white text-sm font-semibold">
            Use this photo
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Profile() {
  const { user, updateUser, logout } = useAuth()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(null)
  const [pendingFile, setPendingFile] = useState(null)
  const [photoLoading, setPhotoLoading] = useState(false)
  const [saveLoading, setSaveLoading] = useState(false)
  const [showDelete, setShowDelete] = useState(false)
  const [deleteText, setDeleteText] = useState('')
  const [deleteLoading, setDeleteLoading] = useState(false)
  const langRef = useRef()
  const profRef = useRef()
  const learnRef = useRef()

  useEffect(() => {
    if (user) setForm({ ...user, spoken_languages: user.spoken_languages || [], learning_languages: user.learning_languages || [] })
  }, [user])

  function setField(key, val) {
    setForm(f => ({ ...f, [key]: val }))
  }

  function addSpoken() {
    const lang = langRef.current?.value
    const prof = profRef.current?.value || 'beginner'
    if (!lang || form.spoken_languages.find(s => s.language === lang)) return
    setField('spoken_languages', [...form.spoken_languages, { language: lang, proficiency: prof }])
    langRef.current.value = ''
  }

  function removeSpoken(lang) {
    setField('spoken_languages', form.spoken_languages.filter(s => s.language !== lang))
  }

  function addLearning() {
    const lang = learnRef.current?.value
    if (!lang || (form.learning_languages || []).includes(lang)) return
    setField('learning_languages', [...(form.learning_languages || []), lang])
    learnRef.current.value = ''
  }

  function removeLearning(lang) {
    setField('learning_languages', (form.learning_languages || []).filter(l => l !== lang))
  }

  async function save() {
    setSaveLoading(true)
    try {
      const res = await axios.put('/api/users/me', form)
      updateUser(res.data)
      setEditing(false)
    } finally {
      setSaveLoading(false)
    }
  }

  async function handleDelete() {
    if (deleteText !== 'Delete') return
    setDeleteLoading(true)
    try {
      await axios.delete('/api/users/me')
      logout()
      navigate('/login')
    } finally {
      setDeleteLoading(false)
    }
  }

  function handlePhotoSelect(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setPendingFile(file)
    e.target.value = ''
  }

  async function confirmCrop(pos) {
    if (!pendingFile) return
    setPhotoLoading(true)
    setPendingFile(null)
    const fd = new FormData()
    fd.append('photo', pendingFile)
    fd.append('position', `${pos.x}% ${pos.y}%`)
    try {
      const res = await axios.post('/api/users/me/photo', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      updateUser({ ...user, photo_url: res.data.photo_url, photo_position: res.data.photo_position })
    } finally {
      setPhotoLoading(false)
    }
  }

  if (!user || !form) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>
  }

  const position = user.photo_position || '50% 50%'

  return (
    <div className="p-4 space-y-4">
      {pendingFile && (
        <PhotoCropModal
          file={pendingFile}
          onConfirm={confirmCrop}
          onCancel={() => setPendingFile(null)}
        />
      )}

      <div className="flex justify-center pt-2 pb-1">
        <img src="/Parlem Logo II.svg" alt="Parlem" className="h-12 w-auto" />
      </div>

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-dark">Profile</h1>
        <div className="flex gap-2">
          {editing ? (
            <>
              <button onClick={() => { setEditing(false); setForm({ ...user, spoken_languages: user.spoken_languages || [], learning_languages: user.learning_languages || [] }) }} className="px-4 py-2 rounded-xl border border-gray-200 text-sm text-gray-600">
                Cancel
              </button>
              <button onClick={save} disabled={saveLoading} className="px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold disabled:opacity-50">
                {saveLoading ? 'Saving…' : 'Save'}
              </button>
            </>
          ) : (
            <button onClick={() => setEditing(true)} className="px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold">
              Edit
            </button>
          )}
        </div>
      </div>

      {/* Avatar */}
      <div className="flex flex-col items-center py-2">
        <div className="relative">
          {user.photo_url ? (
            <img src={user.photo_url} alt={user.name} className="w-24 h-24 rounded-full object-cover" style={{ objectPosition: position }} />
          ) : (
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-secondary to-primary flex items-center justify-center text-3xl font-bold text-white">
              {user.name?.[0]?.toUpperCase()}
            </div>
          )}
          <label className="absolute bottom-0 right-0 w-8 h-8 bg-white rounded-full shadow flex items-center justify-center cursor-pointer border border-gray-100">
            {photoLoading ? <span className="text-xs animate-spin">⏳</span> : <span className="text-sm">📷</span>}
            <input type="file" accept="image/*" className="hidden" onChange={handlePhotoSelect} />
          </label>
        </div>
        {editing ? (
          <input className="input-field text-center text-lg font-bold mt-3 max-w-48" value={form.name} onChange={e => setField('name', e.target.value)} />
        ) : (
          <h2 className="text-xl font-bold text-dark mt-3">{user.name}</h2>
        )}
        <p className="text-gray-400 text-sm">{user.email}</p>
      </div>

      {/* Basic info */}
      <div className="card p-4 space-y-4">
        <h3 className="font-bold text-dark">About</h3>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-gray-400 block mb-1">Age</label>
            {editing ? (
              <input type="number" min="18" max="100" className="input-field" value={form.age || ''} onChange={e => setField('age', e.target.value)} />
            ) : (
              <p className="font-medium text-dark">{user.age || '—'}</p>
            )}
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Gender</label>
            {editing ? (
              <select className="input-field" value={form.gender || ''} onChange={e => setField('gender', e.target.value)}>
                <option value="">Select</option>
                {['man', 'woman', 'non-binary', 'prefer not to say'].map(g => <option key={g} value={g} className="capitalize">{g}</option>)}
              </select>
            ) : (
              <p className="font-medium text-dark capitalize">{user.gender || '—'}</p>
            )}
          </div>
        </div>
        <div>
          <label className="text-xs text-gray-400 block mb-1">City</label>
          {editing ? (
            <CityAutocomplete
              value={form.city || ''}
              onChange={city => setField('city', city)}
              onSelect={({ lat, lng, city }) => setForm(f => ({ ...f, city, lat, lng }))}
              placeholder="Your city"
            />
          ) : (
            <p className="font-medium text-dark">{user.city || '—'}</p>
          )}
        </div>
        <div>
          <label className="text-xs text-gray-400 block mb-1">I'm open to</label>
          {editing ? (
            <select className="input-field" value={form.open_to || 'both'} onChange={e => setField('open_to', e.target.value)}>
              {OPEN_TO_OPTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ) : (
            <p className="font-medium text-dark">{OPEN_TO_OPTS.find(o => o.value === user.open_to)?.label || '—'}</p>
          )}
        </div>
        <div>
          <label className="text-xs text-gray-400 block mb-1">Bio</label>
          {editing ? (
            <textarea className="input-field resize-none h-24" value={form.bio || ''} onChange={e => setField('bio', e.target.value)} placeholder="Something about you…" />
          ) : (
            <p className="text-gray-600 text-sm leading-relaxed">{user.bio || '—'}</p>
          )}
        </div>
      </div>

      {/* Languages */}
      <div className="card p-4 space-y-4">
        <h3 className="font-bold text-dark">Languages</h3>
        <div>
          <label className="text-xs text-gray-400 block mb-1">Native language</label>
          {editing ? (
            <select className="input-field" value={form.native_language || ''} onChange={e => setField('native_language', e.target.value)}>
              <option value="">Select…</option>
              {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          ) : (
            <span className="inline-block bg-secondary/25 text-dark text-sm px-3 py-1 rounded-full font-medium">
              🌟 {user.native_language || '—'}
            </span>
          )}
        </div>

        <div>
          <label className="text-xs text-gray-400 block mb-1">Also speaks</label>
          {editing ? (
            <>
              <div className="flex gap-2 mb-2">
                <select ref={langRef} className="input-field flex-1" defaultValue="">
                  <option value="" disabled>Add language</option>
                  {LANGUAGES.filter(l => l !== form.native_language && !form.spoken_languages.find(s => s.language === l)).map(l => <option key={l} value={l}>{l}</option>)}
                </select>
                <select ref={profRef} className="input-field w-32">
                  {PROFICIENCY.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
                <button onClick={addSpoken} className="bg-primary text-white px-3 rounded-xl text-sm">Add</button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {form.spoken_languages.map(({ language, proficiency }) => (
                  <span key={language} className="bg-gray-100 text-gray-700 text-xs px-2.5 py-1 rounded-full flex items-center gap-1">
                    {language} · {proficiency}
                    <button onClick={() => removeSpoken(language)} className="text-gray-400 hover:text-red-400">×</button>
                  </span>
                ))}
              </div>
            </>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {(user.spoken_languages || []).length === 0 ? <span className="text-gray-400 text-sm">—</span> :
                user.spoken_languages.map(({ language, proficiency }) => (
                  <span key={language} className="bg-gray-100 text-gray-700 text-xs px-2.5 py-1 rounded-full">
                    {language} · {proficiency}
                  </span>
                ))}
            </div>
          )}
        </div>

        <div>
          <label className="text-xs text-gray-400 block mb-1">Learning</label>
          {editing ? (
            <>
              <div className="flex gap-2 mb-2">
                <select ref={learnRef} className="input-field flex-1" defaultValue="">
                  <option value="" disabled>Add language to learn</option>
                  {LANGUAGES.filter(l => l !== form.native_language && !(form.learning_languages || []).includes(l)).map(l => <option key={l} value={l}>{l}</option>)}
                </select>
                <button onClick={addLearning} className="bg-primary text-white px-3 rounded-xl text-sm">Add</button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(form.learning_languages || []).map(lang => (
                  <span key={lang} className="bg-primary/10 text-primary text-xs px-2.5 py-1 rounded-full flex items-center gap-1 font-medium">
                    {lang}
                    <button onClick={() => removeLearning(lang)} className="text-primary/60 hover:text-red-400">×</button>
                  </span>
                ))}
              </div>
            </>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {(user.learning_languages || []).length === 0 ? <span className="text-gray-400 text-sm">—</span> :
                user.learning_languages.map(lang => (
                  <span key={lang} className="bg-primary/10 text-primary text-xs px-2.5 py-1 rounded-full font-medium">
                    📚 {lang}
                  </span>
                ))}
            </div>
          )}
        </div>
      </div>

      <button
        onClick={() => { if (confirm('Sign out?')) { logout(); navigate('/login') } }}
        className="w-full py-3 rounded-xl border border-red-100 text-red-400 text-sm font-medium hover:bg-red-50 transition-colors"
      >
        Sign out
      </button>

      <button
        onClick={() => { setShowDelete(true); setDeleteText('') }}
        className="w-full py-3 rounded-xl border border-red-200 text-red-500 text-sm font-medium hover:bg-red-50 transition-colors"
      >
        Delete profile
      </button>

      {/* Delete confirmation sheet */}
      {showDelete && (
        <div className="fixed inset-0 z-50 flex items-end justify-center" onClick={e => e.target === e.currentTarget && setShowDelete(false)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowDelete(false)} />
          <div className="relative bg-white rounded-t-3xl w-full max-w-lg p-6 space-y-4">
            <h3 className="text-lg font-bold text-dark">Delete your profile?</h3>
            <p className="text-gray-500 text-sm leading-relaxed">
              This will permanently delete your profile, all your chats, and all your connections.
              <strong className="text-dark"> You won't be able to recover them.</strong>
            </p>
            <div>
              <label className="text-sm text-gray-600 block mb-1.5">
                Type <span className="font-bold text-dark">Delete</span> to confirm
              </label>
              <input
                className="input-field"
                value={deleteText}
                onChange={e => setDeleteText(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleDelete()}
                placeholder="Delete"
                autoFocus
              />
            </div>
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => setShowDelete(false)}
                className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleteText !== 'Delete' || deleteLoading}
                className="flex-1 py-3 rounded-xl bg-red-500 text-white text-sm font-semibold disabled:opacity-40 transition-opacity"
              >
                {deleteLoading ? 'Deleting…' : 'Delete forever'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
