'use client'
// app/login/page.tsx

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { useAuth } from '@/lib/auth-context'
import { authApi } from '@/lib/api'
import { AxiosError } from 'axios'

export default function LoginPage() {
  const { login, user, loading } = useAuth()
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Forgot Password Flow State
  const [showForgot, setShowForgot] = useState(false)
  const [forgotStep, setForgotStep] = useState<'email' | 'otp' | 'reset'>('email')
  const [forgotEmail, setForgotEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  useEffect(() => {
    if (!loading && user) router.replace('/dashboard')
  }, [user, loading, router])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!username || !password) { setError('Please fill in all fields'); return }
    setBusy(true)
    setError('')
    try {
      await login(username, password)
      toast.success(`Welcome back, ${username}!`)
      router.replace('/dashboard')
    } catch (err) {
      const msg = err instanceof AxiosError
        ? err.response?.data?.error || 'Login failed'
        : 'Network error — is the backend running?'
      setError(msg)
    } finally {
      setBusy(false)
    }
  }

  async function handleForgotEmail(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      await authApi.forgotPassword(forgotEmail)
      toast.success('OTP sent to your email')
      setForgotStep('otp')
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to send OTP')
    } finally {
      setBusy(false)
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await authApi.verifyOtp(forgotEmail, otp)
      setResetToken(res.data.resetToken)
      setForgotStep('reset')
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Invalid OTP')
    } finally {
      setBusy(false)
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault()
    if (newPassword !== confirmPassword) { toast.error('Passwords do not match'); return }
    setBusy(true)
    try {
      await authApi.resetPassword({ resetToken, newPassword })
      toast.success('Password reset successfully')
      setShowForgot(false)
      setForgotStep('email')
      setForgotEmail('')
      setOtp('')
      setNewPassword('')
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to reset password')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'radial-gradient(ellipse at 30% 20%, #1a1e3d 0%, #0d0f14 60%)' }}>
      <div className="w-full max-w-sm">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-4 text-2xl"
            style={{ background: 'linear-gradient(135deg, #4f8ef7, #7c5bf5)' }}>
            ⚙
          </div>
          <h1 className="text-xl font-bold tracking-tight" style={{ color: 'var(--text1)' }}>
            SpareManager Pro
          </h1>
          <p className="text-xs mt-1 uppercase tracking-widest" style={{ color: 'var(--text3)' }}>
            Maintenance Store System
          </p>
        </div>

        {/* Card */}
        <div className="relative overflow-hidden rounded-2xl"
          style={{ background: 'var(--bg2)', border: '1px solid var(--border2)' }}>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className={`p-8 transition-all duration-300 ${showForgot ? 'opacity-0 pointer-events-none scale-95' : 'opacity-100'}`}>
            <div className="mb-5">
              <label className="block text-xs font-semibold uppercase tracking-widest mb-2"
                style={{ color: 'var(--text3)' }}>Username</label>
              <input
                type="text"
                autoComplete="username"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full rounded-lg px-4 py-3 text-sm outline-none transition-all"
                style={{
                  background: 'var(--bg3)', border: '1px solid var(--border2)',
                  color: 'var(--text1)',
                }}
              />
            </div>

            <div className="mb-2">
              <label className="block text-xs font-semibold uppercase tracking-widest mb-2"
                style={{ color: 'var(--text3)' }}>Password</label>
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg px-4 py-3 text-sm outline-none transition-all"
                style={{
                  background: 'var(--bg3)', border: '1px solid var(--border2)',
                  color: 'var(--text1)',
                }}
              />
            </div>

            <div className="text-right mb-6">
              <button type="button" onClick={() => setShowForgot(true)} className="text-[10px] font-semibold uppercase tracking-wider hover:text-white transition-colors" style={{ color: 'var(--text3)' }}>
                Forgot Password?
              </button>
            </div>

            {error && (
              <p className="text-xs mb-4 px-3 py-2 rounded-lg"
                style={{ color: 'var(--danger)', background: 'rgba(247,95,95,0.08)', border: '1px solid rgba(247,95,95,0.15)' }}>
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-lg text-sm font-semibold text-white transition-opacity disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, #4f8ef7, #7c5bf5)' }}>
              {busy ? 'Signing in…' : 'Access Dashboard'}
            </button>

            <p className="text-center text-xs mt-4" style={{ color: 'var(--text3)' }}>
              Default: <span style={{ color: 'var(--text2)' }}>admin</span> /&nbsp;
              <span style={{ color: 'var(--text2)' }}>spare123</span>
            </p>
          </form>

          {/* Forgot Password Overlay */}
          {showForgot && (
            <div className="absolute inset-0 p-8 flex flex-col justify-center animate-in fade-in zoom-in duration-300" style={{ background: 'var(--bg2)' }}>
              <div className="mb-6">
                <h2 className="text-lg font-bold" style={{ color: 'var(--text1)' }}>Reset Password</h2>
                <p className="text-xs mt-1" style={{ color: 'var(--text3)' }}>
                  {forgotStep === 'email' && 'Enter your registered email to receive an OTP.'}
                  {forgotStep === 'otp' && `We've sent a 6-digit code to ${forgotEmail}.`}
                  {forgotStep === 'reset' && 'Create a new secure password for your account.'}
                </p>
              </div>

              {forgotStep === 'email' && (
                <form onSubmit={handleForgotEmail}>
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={e => setForgotEmail(e.target.value)}
                    placeholder="your@email.com"
                    className="w-full rounded-lg px-4 py-3 text-sm outline-none mb-4"
                    style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text1)' }}
                  />
                  <button type="submit" disabled={busy} className="w-full py-3 rounded-lg text-sm font-semibold text-white mb-3" style={{ background: 'var(--accent)' }}>
                    {busy ? 'Sending...' : 'Send OTP'}
                  </button>
                </form>
              )}

              {forgotStep === 'otp' && (
                <form onSubmit={handleVerifyOtp}>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={e => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 6-digit OTP"
                    className="w-full rounded-lg px-4 py-3 text-sm outline-none mb-4 text-center tracking-[0.5em] font-bold"
                    style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text1)' }}
                  />
                  <button type="submit" disabled={busy} className="w-full py-3 rounded-lg text-sm font-semibold text-white mb-3" style={{ background: 'var(--accent)' }}>
                    {busy ? 'Verifying...' : 'Verify OTP'}
                  </button>
                </form>
              )}

              {forgotStep === 'reset' && (
                <form onSubmit={handleResetPassword}>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="New Password"
                    className="w-full rounded-lg px-4 py-3 text-sm outline-none mb-3"
                    style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text1)' }}
                  />
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Confirm New Password"
                    className="w-full rounded-lg px-4 py-3 text-sm outline-none mb-4"
                    style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text1)' }}
                  />
                  <button type="submit" disabled={busy} className="w-full py-3 rounded-lg text-sm font-semibold text-white mb-3" style={{ background: 'var(--success)' }}>
                    {busy ? 'Updating...' : 'Reset Password'}
                  </button>
                </form>
              )}

              <button type="button" onClick={() => { setShowForgot(false); setForgotStep('email'); }} className="text-xs font-medium" style={{ color: 'var(--text3)' }}>
                Back to Login
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
