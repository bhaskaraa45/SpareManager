'use client'
// app/(app)/admin/page.tsx

import { useState, useEffect } from 'react'
import { useAuth } from '@/lib/auth-context'
import { usersApi, type User } from '@/lib/api'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import ConfirmModal from '@/components/ConfirmModal'

export default function AdminPage() {
    const { user: currentUser } = useAuth()
    const router = useRouter()
    const [users, setUsers] = useState<User[]>([])
    const [loading, setLoading] = useState(true)
    const [busy, setBusy] = useState(false)

    // Modal State
    const [showAddModal, setShowAddModal] = useState(false)
    const [showDeleteId, setShowDeleteId] = useState<number | null>(null)

    // Form State
    const [formData, setFormData] = useState({
        username: '',
        password: '',
        name: '',
        email: '',
        role: 'operator' as 'admin' | 'operator' | 'viewer'
    })

    useEffect(() => {
        if (currentUser && currentUser.role !== 'admin') {
            router.replace('/dashboard')
            return
        }
        fetchUsers()
    }, [currentUser, router])

    async function fetchUsers() {
        try {
            const res = await usersApi.list()
            setUsers(res.data.users)
        } catch {
            toast.error('Failed to load users')
        } finally {
            setLoading(false)
        }
    }

    async function handleAddUser(e: React.FormEvent) {
        e.preventDefault()
        setBusy(true)
        try {
            await usersApi.create(formData)
            toast.success('User created successfully')
            setShowAddModal(false)
            setFormData({ username: '', password: '', name: '', email: '', role: 'operator' })
            fetchUsers()
        } catch (err: any) {
            toast.error(err.response?.data?.error || 'Failed to create user')
        } finally {
            setBusy(false)
        }
    }

    async function handleDeleteUser() {
        if (!showDeleteId) return
        setBusy(true)
        try {
            await usersApi.delete(showDeleteId)
            toast.success('User deleted')
            setShowDeleteId(null)
            fetchUsers()
        } catch (err: any) {
            toast.error(err.response?.data?.error || 'Failed to delete user')
        } finally {
            setBusy(false)
        }
    }

    if (loading) return <div className="p-8 text-center animate-pulse">Loading users...</div>

    return (
        <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex flex-col gap-1">
                    <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text1)' }}>User Management</h1>
                    <p className="text-sm" style={{ color: 'var(--text3)' }}>Manage system access and roles.</p>
                </div>
                <button
                    onClick={() => setShowAddModal(true)}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-white transition-all hover:scale-[1.02] active:scale-[0.98]"
                    style={{ background: 'var(--accent)' }}>
                    <span>+</span> Add New User
                </button>
            </div>

            <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg2)', border: '1px solid var(--border2)' }}>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr style={{ background: 'var(--bg3)', borderBottom: '1px solid var(--border2)' }}>
                                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--text3)' }}>User</th>
                                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--text3)' }}>Email</th>
                                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--text3)' }}>Role</th>
                                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--text3)' }}>Last Login</th>
                                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-right" style={{ color: 'var(--text3)' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y" style={{ borderColor: 'var(--border2)' }}>
                            {users.map(u => (
                                <tr key={u.id} className="hover:bg-white/5 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                                                style={{ background: 'var(--bg4)', color: 'var(--accent)' }}>
                                                {u.name?.[0] || u.username[0].toUpperCase()}
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold" style={{ color: 'var(--text1)' }}>{u.name || 'No Name'}</p>
                                                <p className="text-[10px] font-mono" style={{ color: 'var(--text3)' }}>@{u.username}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <p className="text-sm" style={{ color: 'var(--text2)' }}>{u.email || '—'}</p>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider"
                                            style={{
                                                background: u.role === 'admin' ? 'rgba(247,183,79,0.1)' : 'rgba(79,142,247,0.1)',
                                                color: u.role === 'admin' ? 'var(--warning)' : 'var(--accent)',
                                                border: `1px solid ${u.role === 'admin' ? 'rgba(247,183,79,0.2)' : 'rgba(79,142,247,0.2)'}`
                                            }}>
                                            {u.role}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <p className="text-xs" style={{ color: 'var(--text3)' }}>
                                            {u.last_login ? new Date(u.last_login).toLocaleString() : 'Never'}
                                        </p>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <button
                                            disabled={u.id === currentUser?.id}
                                            onClick={() => setShowDeleteId(u.id)}
                                            className="p-2 rounded-lg transition-colors hover:bg-danger/10 text-danger disabled:opacity-30"
                                            title={u.id === currentUser?.id ? "Cannot delete yourself" : "Delete User"}>
                                            🗑
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Add User Modal */}
            {showAddModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="w-full max-w-md rounded-2xl p-6 space-y-6 animate-in zoom-in-95 duration-200" style={{ background: 'var(--bg2)', border: '1px solid var(--border2)' }}>
                        <div className="flex items-center justify-between">
                            <h2 className="text-xl font-bold" style={{ color: 'var(--text1)' }}>Add New User</h2>
                            <button onClick={() => setShowAddModal(false)} className="text-2xl" style={{ color: 'var(--text3)' }}>×</button>
                        </div>

                        <form onSubmit={handleAddUser} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text2)' }}>Full Name</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.name}
                                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                                        placeholder="John Doe"
                                        className="w-full rounded-lg px-4 py-2 text-sm outline-none"
                                        style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text1)' }}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text2)' }}>Username</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.username}
                                        onChange={e => setFormData({ ...formData, username: e.target.value })}
                                        placeholder="johndoe"
                                        className="w-full rounded-lg px-4 py-2 text-sm outline-none"
                                        style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text1)' }}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text2)' }}>Role</label>
                                    <select
                                        value={formData.role}
                                        onChange={e => setFormData({ ...formData, role: e.target.value as any })}
                                        className="w-full rounded-lg px-4 py-2 text-sm outline-none"
                                        style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text1)' }}>
                                        <option value="operator">Operator</option>
                                        <option value="admin">Admin</option>
                                        <option value="viewer">Viewer</option>
                                    </select>
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text2)' }}>Email Address</label>
                                    <input
                                        type="email"
                                        required
                                        value={formData.email}
                                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                                        placeholder="john@example.com"
                                        className="w-full rounded-lg px-4 py-2 text-sm outline-none"
                                        style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text1)' }}
                                    />
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text2)' }}>Initial Password</label>
                                    <input
                                        type="password"
                                        required
                                        minLength={6}
                                        value={formData.password}
                                        onChange={e => setFormData({ ...formData, password: e.target.value })}
                                        placeholder="••••••••"
                                        className="w-full rounded-lg px-4 py-2 text-sm outline-none"
                                        style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text1)' }}
                                    />
                                </div>
                            </div>

                            <div className="pt-4 flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowAddModal(false)}
                                    className="flex-1 py-2.5 rounded-lg text-sm font-bold transition-all"
                                    style={{ background: 'var(--bg3)', color: 'var(--text2)' }}>
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={busy}
                                    className="flex-1 py-2.5 rounded-lg text-sm font-bold text-white transition-all disabled:opacity-50"
                                    style={{ background: 'var(--accent)' }}>
                                    {busy ? 'Creating...' : 'Create User'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirmation */}
            {showDeleteId !== null && (
                <ConfirmModal
                    title="Delete User"
                    message="Are you sure you want to delete this user? This action cannot be undone."
                    onConfirm={handleDeleteUser}
                    onClose={() => setShowDeleteId(null)}
                />
            )}
        </div>
    )
}
