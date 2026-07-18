import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'

export default function ResetPassword() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const { login } = useAuth()

  const resetToken = state?.resetToken
  const email = state?.email

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (!resetToken) {
    navigate('/forgot-password', { replace: true })
    return null
  }

  const mismatch = confirm && password !== confirm
  const weak = password && password.length < 6

  async function handleSubmit(e) {
    e.preventDefault()
    if (password !== confirm) return
    if (password.length < 6) return
    setError('')
    setLoading(true)
    try {
      const { data } = await axios.post('/api/auth/reset-password', { resetToken, newPassword: password })
      login(data.token)
      navigate(data.isNew ? '/onboarding' : '/', { replace: true })
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm">

        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-dark">Set new password</h1>
          {email && (
            <p className="text-gray-400 text-sm mt-2">
              for <span className="font-semibold text-dark">{email}</span>
            </p>
          )}
        </div>

        <div className="card p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1.5">New password</label>
              <input
                type="password"
                className={`input-field ${weak ? 'border-red-300' : ''}`}
                placeholder="At least 6 characters"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                autoComplete="new-password"
                autoFocus
              />
              {weak && <p className="text-red-400 text-xs mt-1">Must be at least 6 characters</p>}
            </div>

            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1.5">Confirm password</label>
              <input
                type="password"
                className={`input-field ${mismatch ? 'border-red-300' : ''}`}
                placeholder="Repeat your password"
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                required
                autoComplete="new-password"
              />
              {mismatch && <p className="text-red-400 text-xs mt-1">Passwords don't match</p>}
            </div>

            {error && <p className="text-red-500 text-sm text-center">{error}</p>}

            <button
              type="submit"
              disabled={loading || !password || !confirm || mismatch || !!weak}
              className="btn-primary w-full disabled:opacity-50"
            >
              {loading ? 'Saving…' : 'Set password & sign in'}
            </button>
          </form>
        </div>

      </div>
    </div>
  )
}
