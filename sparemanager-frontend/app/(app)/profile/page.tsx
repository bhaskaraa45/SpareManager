'use client'
// app/(app)/profile/page.tsx

import { useState } from 'react'
import { useAuth } from '@/lib/auth-context'
import { authApi } from '@/lib/api'
import toast from 'react-hot-toast'

export default function ProfilePage() {
    const { user } = useAuth()
    const [oldPassword, setOldPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [busy, setBusy] = useState(false)

    async function handleChangePassword(e: React.FormEvent) {
        e.preventDefault()
        if (newPassword !== confirmPassword) {
            toast.error('New passwords do not match')
            return
        }
        setBusy(true)
        try {
            await authApi.changePassword({ oldPassword, newPassword })
            toast.success('Password changed successfully')
            setOldPassword('')
            setNewPassword('')
            setConfirmPassword('')
        } catch (err: any) {
            toast.error(err.response?.data?.error || 'Failed to change password')
        } finally {
            setBusy(false)
        }
    }

    return (
        <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
            <div className="flex flex-col gap-1">
                <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text1)' }}>My Profile</h1>
                <p className="text-sm" style={{ color: 'var(--text3)' }}>Manage your account details and security.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* User Info */}
                <div className="md:col-span-1 space-y-6">
                    <div className="rounded-2xl p-6 space-y-4" style={{ background: 'var(--bg2)', border: '1px solid var(--border2)' }}>
                        <div className="flex items-center justify-center w-20 h-20 rounded-full mx-auto text-3xl font-bold"
                            style={{ background: 'var(--bg4)', color: 'var(--accent)', border: '2px solid var(--border2)' }}>
                            {user?.name?.[0] || user?.username?.[0]?.toUpperCase()}
                        </div>
                        <div className="text-center">
                            <h2 className="text-lg font-bold" style={{ color: 'var(--text1)' }}>{user?.name || 'User'}</h2>
                            <p className="text-xs font-mono uppercase tracking-widest" style={{ color: 'var(--text3)' }}>@{user?.username}</p>
                        </div>
                        <div className="pt-4 space-y-3 border-t" style={{ borderColor: 'var(--border)' }}>
                            <div>
                                <label className="block text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: 'var(--text3)' }}>Email Address</label>
                                <p className="text-sm" style={{ color: 'var(--text2)' }}>{user?.email || 'Not provided'}</p>
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: 'var(--text3)' }}>Account Role</label>
                                <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider"
                                    style={{
                                        background: user?.role === 'admin' ? 'rgba(247,183,79,0.1)' : 'rgba(79,142,247,0.1)',
                                        color: user?.role === 'admin' ? 'var(--warning)' : 'var(--accent)',
                                        border: `1px solid ${user?.role === 'admin' ? 'rgba(247,183,79,0.2)' : 'rgba(79,142,247,0.2)'}`
                                    }}>
                                    {user?.role}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Change Password */}
                <div className="md:col-span-2">
                    <div className="rounded-2xl p-6" style={{ background: 'var(--bg2)', border: '1px solid var(--border2)' }}>
                        <h3 className="text-lg font-bold mb-6" style={{ color: 'var(--text1)' }}>Change Password</h3>
                        <form onSubmit={handleChangePassword} className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-semibold mb-2" style={{ color: 'var(--text2)' }}>Current Password</label>
                                    <input
                                        type="password"
                                        required
                                        value={oldPassword}
                                        onChange={e => setOldPassword(e.target.value)}
                                        placeholder="••••••••"
                                        className="w-full rounded-lg px-4 py-2.5 text-sm outline-none transition-all"
                                        style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text1)' }}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold mb-2" style={{ color: 'var(--text2)' }}>New Password</label>
                                    <input
                                        type="password"
                                        required
                                        minLength={6}
                                        value={newPassword}
                                        onChange={e => setNewPassword(e.target.value)}
                                        placeholder="••••••••"
                                        className="w-full rounded-lg px-4 py-2.5 text-sm outline-none transition-all"
                                        style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text1)' }}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold mb-2" style={{ color: 'var(--text2)' }}>Confirm New Password</label>
                                    <input
                                        type="password"
                                        required
                                        minLength={6}
                                        value={confirmPassword}
                                        onChange={e => setConfirmPassword(e.target.value)}
                                        placeholder="••••••••"
                                        className="w-full rounded-lg px-4 py-2.5 text-sm outline-none transition-all"
                                        style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text1)' }}
                                    />
                                </div>
                            </div>
                            <div className="pt-4">
                                <button
                                    type="submit"
                                    disabled={busy}
                                    className="px-6 py-2.5 rounded-lg text-sm font-bold text-white transition-all disabled:opacity-50"
                                    style={{ background: 'var(--accent)' }}>
                                    {busy ? 'Updating...' : 'Update Password'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    )
}
