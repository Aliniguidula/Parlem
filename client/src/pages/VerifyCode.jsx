import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import axios from 'axios'

function OTPInput({ onChange }) {
  const [digits, setDigits] = useState(['', '', '', '', '', ''])
  const inputsRef = useRef([])

  function update(arr) {
    setDigits(arr)
    onChange(arr.join(''))
  }

  function handleChange(i, e) {
    const val = e.target.value.replace(/\D/g, '').slice(-1)
    const arr = [...digits]
    arr[i] = val
    update(arr)
    if (val && i < 5) inputsRef.current[i + 1]?.focus()
  }

  function handleKeyDown(i, e) {
    if (e.key === 'Backspace') {
      if (!digits[i] && i > 0) {
        const arr = [...digits]
        arr[i - 1] = ''
        update(arr)
        inputsRef.current[i - 1]?.focus()
      }
    }
  }

  function handlePaste(e) {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    const arr = ['', '', '', '', '', '']
    pasted.split('').forEach((c, j) => { arr[j] = c })
    update(arr)
    inputsRef.current[Math.min(pasted.length, 5)]?.focus()
  }

  return (
    <div className="flex gap-2 justify-center">
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={el => inputsRef.current[i] = el}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={digit}
          onChange={e => handleChange(i, e)}
          onKeyDown={e => handleKeyDown(i, e)}
          onPaste={handlePaste}
          className={`w-11 h-14 text-center text-2xl font-bold rounded-xl border-2 focus:outline-none transition-all ${
            digit
              ? 'border-primary text-primary bg-primary/5'
              : 'border-gray-200 text-dark bg-white focus:border-primary'
          }`}
        />
      ))}
    </div>
  )
}

function formatTime(s) {
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${m}:${sec.toString().padStart(2, '0')}`
}

export default function VerifyCode() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const email = state?.email

  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [secondsLeft, setSecondsLeft] = useState(15 * 60)
  const [resending, setResending] = useState(false)
  const [resent, setResent] = useState(false)

  // Redirect if accessed directly without email
  useEffect(() => {
    if (!email) navigate('/forgot-password', { replace: true })
  }, [email])

  // Countdown timer
  useEffect(() => {
    if (secondsLeft <= 0) return
    const interval = setInterval(() => setSecondsLeft(s => s - 1), 1000)
    return () => clearInterval(interval)
  }, [secondsLeft])

  async function handleSubmit(e) {
    e.preventDefault()
    if (code.length < 6) return
    setError('')
    setLoading(true)
    try {
      const { data } = await axios.post('/api/auth/verify-code', { email, code })
      navigate('/reset-password', { state: { resetToken: data.resetToken, email } })
    } catch (err) {
      setError(err.response?.data?.error || 'Verification failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function resendCode() {
    setResending(true)
    setError('')
    try {
      await axios.post('/api/auth/forgot', { email })
      setSecondsLeft(15 * 60)
      setResent(true)
      setTimeout(() => setResent(false), 3000)
    } catch (err) {
      setError(err.response?.data?.error || 'Could not resend. Try again shortly.')
    } finally {
      setResending(false)
    }
  }

  if (!email) return null

  const expired = secondsLeft <= 0

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm">

        <button
          onClick={() => navigate('/forgot-password')}
          className="flex items-center gap-2 text-gray-500 text-sm mb-8 hover:text-dark transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>

        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-dark">Check your email</h1>
          <p className="text-gray-400 text-sm mt-2 leading-relaxed">
            We sent a 6-digit code to<br />
            <span className="font-semibold text-dark">{email}</span>
          </p>
        </div>

        <div className="card p-6 space-y-5">
          <form onSubmit={handleSubmit} className="space-y-5">
            <OTPInput onChange={setCode} />

            {/* Timer */}
            <div className="text-center">
              {expired ? (
                <p className="text-red-400 text-sm font-medium">Code expired</p>
              ) : (
                <p className="text-gray-400 text-sm">
                  Expires in{' '}
                  <span className={`font-semibold ${secondsLeft < 60 ? 'text-red-400' : 'text-dark'}`}>
                    {formatTime(secondsLeft)}
                  </span>
                </p>
              )}
            </div>

            {error && <p className="text-red-500 text-sm text-center">{error}</p>}
            {resent && <p className="text-emerald-500 text-sm text-center">New code sent!</p>}

            <button
              type="submit"
              disabled={code.length < 6 || loading || expired}
              className="btn-primary w-full disabled:opacity-50"
            >
              {loading ? 'Verifying…' : 'Verify code'}
            </button>
          </form>

          <div className="text-center pt-1 border-t border-gray-100">
            <p className="text-gray-400 text-sm">
              Didn't receive it?{' '}
              <button
                onClick={resendCode}
                disabled={resending}
                className="text-primary font-semibold hover:underline disabled:opacity-50"
              >
                {resending ? 'Sending…' : 'Resend code'}
              </button>
            </p>
          </div>
        </div>

      </div>
    </div>
  )
}
