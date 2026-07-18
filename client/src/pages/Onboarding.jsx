import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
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

const TOTAL_STEPS = 4

export default function Onboarding() {
  const [step, setStep] = useState(0)
  const [data, setData] = useState({
    age: '', gender: '', bio: '',
    native_language: '', spoken_languages: [], learning_languages: [],
    open_to: 'both', city: '', lat: null, lng: null,
    filter_gender: 'any', filter_age_min: 18, filter_age_max: 99,
    show_city: true,
  })
  const [locError, setLocError] = useState('')
  const [saving, setSaving] = useState(false)
  const langRef = useRef()
  const profRef = useRef()
  const learnRef = useRef()
  const { updateUser } = useAuth()
  const navigate = useNavigate()

  function set(key, val) {
    setData(d => ({ ...d, [key]: val }))
  }

  function next() { setStep(s => s + 1) }
  function back() { setStep(s => s - 1) }

  function requestLocation() {
    setLocError('')
    if (!navigator.geolocation) { setLocError('Geolocation not supported'); return }
    navigator.geolocation.getCurrentPosition(
      pos => { set('lat', pos.coords.latitude); set('lng', pos.coords.longitude); next() },
      () => setLocError('Location denied — enter your city below instead.')
    )
  }

  function addSpoken() {
    const lang = langRef.current.value
    const prof = profRef.current.value
    if (!lang || data.spoken_languages.find(s => s.language === lang)) return
    set('spoken_languages', [...data.spoken_languages, { language: lang, proficiency: prof }])
    langRef.current.value = ''
  }

  function removeSpoken(lang) {
    set('spoken_languages', data.spoken_languages.filter(s => s.language !== lang))
  }

  function addLearning() {
    const lang = learnRef.current?.value
    if (!lang || data.learning_languages.includes(lang)) return
    set('learning_languages', [...data.learning_languages, lang])
    learnRef.current.value = ''
  }

  function removeLearning(lang) {
    set('learning_languages', data.learning_languages.filter(l => l !== lang))
  }

  async function finish() {
    setSaving(true)
    try {
      const res = await axios.put('/api/users/me', data)
      updateUser(res.data)
      navigate('/')
    } catch {
      setSaving(false)
    }
  }

  const canNext = [
    data.age && data.gender,
    data.city || data.lat,
    data.native_language && data.learning_languages.length > 0,
    true,
  ][step]

  return (
    <div className="min-h-screen bg-cream flex flex-col max-w-lg mx-auto">
      {/* Progress */}
      <div className="h-1 bg-gray-200">
        <div
          className="h-full bg-primary transition-all duration-500 ease-out"
          style={{ width: `${((step + 1) / TOTAL_STEPS) * 100}%` }}
        />
      </div>

      <div className="flex-1 flex flex-col p-6 overflow-y-auto">
        <p className="text-xs text-gray-400 mb-1">Step {step + 1} of {TOTAL_STEPS}</p>

        {/* Step 0 — About you */}
        {step === 0 && (
          <div className="flex-1 flex flex-col gap-5">
            <h2 className="text-2xl font-bold text-dark">Tell us about yourself</h2>
            <div>
              <label className="label">Age</label>
              <input
                type="number" min="18" max="100"
                className="input-field mt-1"
                placeholder="Your age"
                value={data.age}
                onChange={e => set('age', e.target.value)}
              />
            </div>
            <div>
              <label className="label">Gender</label>
              <div className="flex flex-wrap gap-2 mt-1">
                {['man', 'woman', 'non-binary', 'prefer not to say'].map(g => (
                  <button
                    key={g}
                    onClick={() => set('gender', g)}
                    className={`px-4 py-2 rounded-xl text-sm capitalize border transition-all font-medium ${data.gender === g ? 'bg-primary text-white border-primary' : 'border-gray-200 text-gray-600 bg-white'}`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">Bio <span className="text-gray-400 font-normal">(optional)</span></label>
              <textarea
                className="input-field resize-none h-24 mt-1"
                placeholder="A little about you, your interests, why you want to practice languages…"
                value={data.bio}
                onChange={e => set('bio', e.target.value)}
              />
            </div>
          </div>
        )}

        {/* Step 1 — Location */}
        {step === 1 && (
          <div className="flex-1 flex flex-col gap-5">
            <div>
              <h2 className="text-2xl font-bold text-dark">Where are you based?</h2>
              <p className="text-gray-500 text-sm mt-1">We use this to show you nearby exchange partners.</p>
            </div>
            {data.lat && (
              <div className="bg-emerald-50 text-emerald-700 rounded-xl p-3 text-sm font-medium">
                ✓ Location detected
              </div>
            )}
            <button onClick={requestLocation} className="btn-primary w-full">
              📍 Use my GPS location
            </button>
            {locError && <p className="text-red-400 text-sm">{locError}</p>}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="text-gray-400 text-sm">or type manually</span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>
            <CityAutocomplete
              value={data.city}
              onChange={city => set('city', city)}
              onSelect={({ lat, lng, city }) => {
                setData(d => ({ ...d, lat, lng, city }))
              }}
            />

            {/* City privacy toggle */}
            <button
              type="button"
              onClick={() => set('show_city', !data.show_city)}
              className={`w-full p-4 rounded-2xl border text-left transition-all flex items-center justify-between ${data.show_city ? 'border-primary bg-primary/5' : 'border-gray-200 bg-white'}`}
            >
              <div>
                <p className="font-medium text-dark text-sm">Show my city to other users</p>
                <p className="text-gray-400 text-xs mt-0.5">
                  {data.show_city ? 'Your city name will be visible on your profile' : 'Your city will be hidden — only approximate distance may show'}
                </p>
              </div>
              <div className={`w-11 h-6 rounded-full flex items-center transition-colors flex-shrink-0 ml-3 ${data.show_city ? 'bg-primary' : 'bg-gray-200'}`}>
                <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform mx-0.5 ${data.show_city ? 'translate-x-5' : 'translate-x-0'}`} />
              </div>
            </button>
          </div>
        )}

        {/* Step 2 — Languages */}
        {step === 2 && (
          <div className="flex-1 flex flex-col gap-5">
            <h2 className="text-2xl font-bold text-dark">Your languages</h2>
            <div>
              <label className="label">Native language</label>
              <select className="input-field mt-1" value={data.native_language} onChange={e => set('native_language', e.target.value)}>
                <option value="">Select language…</option>
                {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>

            <div>
              <label className="label">Other languages you speak</label>
              <div className="flex gap-2 mt-1">
                <select ref={langRef} className="input-field flex-1" defaultValue="">
                  <option value="" disabled>Language</option>
                  {LANGUAGES.filter(l => l !== data.native_language && !data.spoken_languages.find(s => s.language === l)).map(l => <option key={l} value={l}>{l}</option>)}
                </select>
                <select ref={profRef} className="input-field w-32">
                  {PROFICIENCY.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
                <button onClick={addSpoken} className="bg-primary text-white px-4 rounded-xl text-sm font-medium flex-shrink-0">Add</button>
              </div>
              {data.spoken_languages.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {data.spoken_languages.map(({ language, proficiency }) => (
                    <span key={language} className="bg-secondary/20 text-dark text-sm px-3 py-1 rounded-full flex items-center gap-1">
                      {language} · {proficiency}
                      <button onClick={() => removeSpoken(language)} className="text-gray-400 hover:text-red-400 ml-1">×</button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="label">Languages you want to learn</label>
              <div className="flex gap-2 mt-1">
                <select ref={learnRef} className="input-field flex-1" defaultValue="">
                  <option value="" disabled>Select a language</option>
                  {LANGUAGES.filter(l => l !== data.native_language && !data.learning_languages.includes(l)).map(l => <option key={l} value={l}>{l}</option>)}
                </select>
                <button onClick={addLearning} className="bg-primary text-white px-4 rounded-xl text-sm font-medium flex-shrink-0">Add</button>
              </div>
              {data.learning_languages.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {data.learning_languages.map(lang => (
                    <span key={lang} className="bg-primary/10 text-primary text-sm px-3 py-1 rounded-full flex items-center gap-1 font-medium">
                      {lang}
                      <button onClick={() => removeLearning(lang)} className="text-primary/60 hover:text-red-400 ml-1">×</button>
                    </span>
                  ))}
                </div>
              )}
              {data.learning_languages.length === 0 && (
                <p className="text-xs text-gray-400 mt-1.5">Add at least one language you want to learn</p>
              )}
            </div>
          </div>
        )}

        {/* Step 3 — Goals */}
        {step === 3 && (
          <div className="flex-1 flex flex-col gap-5">
            <div>
              <h2 className="text-2xl font-bold text-dark">What are you open to?</h2>
              <p className="text-gray-500 text-sm mt-1">This helps us find your best matches.</p>
            </div>
            <div className="space-y-3">
              {[
                { value: 'both', emoji: '⇄', label: 'Teaching & Learning', desc: 'Help others while improving myself' },
                { value: 'learning', emoji: '📖', label: 'Just learning', desc: 'I mainly want to improve my skills' },
                { value: 'helping', emoji: '🎓', label: 'Just teaching', desc: 'I mainly want to help others' },
                { value: 'friends', emoji: '👋', label: 'Making friends', desc: 'Cultural exchange, meeting people' },
              ].map(opt => (
                <button
                  key={opt.value}
                  onClick={() => set('open_to', opt.value)}
                  className={`w-full p-4 rounded-2xl border text-left transition-all ${data.open_to === opt.value ? 'border-primary bg-primary/5 shadow-sm' : 'border-gray-200 bg-white'}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{opt.emoji}</span>
                    <div>
                      <div className={`font-semibold ${data.open_to === opt.value ? 'text-primary' : 'text-dark'}`}>{opt.label}</div>
                      <div className="text-sm text-gray-500">{opt.desc}</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="mt-6 flex gap-3">
          {step > 0 && (
            <button onClick={back} className="px-6 py-3 rounded-xl border border-gray-200 text-gray-600 font-medium">
              ← Back
            </button>
          )}
          {step < TOTAL_STEPS - 1 ? (
            <button onClick={next} disabled={!canNext} className="btn-primary flex-1">
              Next →
            </button>
          ) : (
            <button onClick={finish} disabled={saving} className="btn-primary flex-1">
              {saving ? 'Setting up…' : "Let's go! 🎉"}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
