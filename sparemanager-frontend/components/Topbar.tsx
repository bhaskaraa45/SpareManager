'use client'
// components/Topbar.tsx

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { useAlarms } from '@/hooks/useAlarms'
import AlarmPanel from './AlarmPanel'
import { getToken } from '@/lib/api'
import toast from 'react-hot-toast'

const NAV = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/master', label: 'Material Master' },
  { href: '/transactions', label: 'Transactions' },
  { href: '/history', label: 'Audit Log' },
]

export default function Topbar() {
  const { user, logout } = useAuth()
  const pathname = usePathname()
  const alarms = useAlarms()

  async function handleExport(type: 'transactions' | 'master') {
    const token = getToken()
    const base = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'
    const url = `${base}/api/export/${type}`
    try {
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      if (!res.ok) throw new Error()
      const blob = await res.blob()
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `SpareManager_${type}_${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      toast.success('Export downloaded')
    } catch {
      toast.error('Export failed')
    }
  }

  return (
    <>
      <header
        className="sticky top-0 z-50 flex items-center justify-between px-4 sm:px-6 h-14"
        style={{
          background: 'rgba(13,15,20,0.92)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid var(--border)',
        }}>

        {/* Left */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm tracking-tight" style={{ color: 'var(--text1)' }}>
              SpareManager
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full font-mono"
              style={{ background: 'var(--bg4)', color: 'var(--text3)' }}>
              v2.0
            </span>
          </div>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV.map(n => (
              <Link
                key={n.href}
                href={n.href}
                className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                style={{
                  color: pathname === n.href ? 'var(--text1)' : 'var(--text2)',
                  background: pathname === n.href ? 'var(--bg4)' : 'transparent',
                }}>
                {n.label}
              </Link>
            ))}
            {user?.role === 'admin' && (
              <Link
                href="/admin"
                className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                style={{
                  color: pathname === '/admin' ? 'var(--text1)' : 'var(--text2)',
                  background: pathname === '/admin' ? 'var(--bg4)' : 'transparent',
                }}>
                Admin
              </Link>
            )}
          </nav>
        </div>

        {/* Right */}
        <div className="flex items-center gap-2">
          {/* Alarm bell */}
          <button
            onClick={alarms.toggle}
            className="relative flex items-center justify-center w-8 h-8 rounded-lg text-sm transition-all"
            style={{ background: 'var(--bg3)', border: '1px solid var(--border)', color: 'var(--text2)' }}
            title="Low stock alerts">
            🔔
            {alarms.count > 0 && (
              <span
                className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white font-mono"
                style={{ background: 'var(--danger)', animation: 'pulse 1.5s infinite' }}>
                {alarms.count}
              </span>
            )}
          </button>

          {/* Export dropdown */}
          <div className="relative group hidden sm:block">
            <button
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
              style={{
                background: 'rgba(45,212,160,0.1)',
                border: '1px solid rgba(45,212,160,0.2)',
                color: 'var(--success)',
              }}>
              ↓ Export
            </button>
            <div
              className="absolute right-0 top-full mt-1 w-44 rounded-xl py-1 hidden group-hover:block z-50"
              style={{ background: 'var(--bg2)', border: '1px solid var(--border2)', boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>
              <button
                onClick={() => handleExport('transactions')}
                className="w-full text-left px-4 py-2 text-xs transition-colors hover:text-white"
                style={{ color: 'var(--text2)' }}>
                Audit Log CSV
              </button>
              <button
                onClick={() => handleExport('master')}
                className="w-full text-left px-4 py-2 text-xs transition-colors hover:text-white"
                style={{ color: 'var(--text2)' }}>
                Master List CSV
              </button>
            </div>
          </div>

          {/* User + logout */}
          <div className="flex items-center gap-2 pl-2"
            style={{ borderLeft: '1px solid var(--border)' }}>
            <Link href="/profile" className="flex items-center gap-2 group">
              <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold transition-all group-hover:ring-2 ring-accent/50"
                style={{ background: 'var(--bg4)', color: 'var(--accent)', border: '1px solid var(--border2)' }}>
                {user?.name?.[0] || user?.username?.[0]?.toUpperCase()}
              </div>
              <div className="hidden sm:block">
                <p className="text-[10px] font-bold leading-none mb-0.5" style={{ color: 'var(--text1)' }}>
                  {user?.name || user?.username}
                </p>
                <span className="text-[9px] px-1 py-0.5 rounded leading-none"
                  style={{
                    background: user?.role === 'admin' ? 'rgba(247,183,79,0.1)' : 'rgba(79,142,247,0.1)',
                    color: user?.role === 'admin' ? 'var(--warning)' : 'var(--accent)',
                  }}>
                  {user?.role}
                </span>
              </div>
            </Link>
            <button
              onClick={logout}
              className="ml-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all"
              style={{
                background: 'rgba(247,95,95,0.1)',
                border: '1px solid rgba(247,95,95,0.2)',
                color: 'var(--danger)',
              }}>
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Alarm panel */}
      <AlarmPanel alarms={alarms} />
    </>
  )
}
