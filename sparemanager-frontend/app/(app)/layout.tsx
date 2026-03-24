'use client'
// app/(app)/layout.tsx
// Protected layout — redirects to /login if not authenticated

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import Topbar from '@/components/Topbar'
import MobileNav from '@/components/MobileNav'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && !user) router.replace('/login')
  }, [user, loading, router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg1)' }}>
        <div className="text-sm" style={{ color: 'var(--text3)' }}>Loading…</div>
      </div>
    )
  }
  if (!user) return null

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg1)' }}>
      <Topbar />
      <main className="flex-1 w-full max-w-screen-xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-6">
        {children}
      </main>
      <MobileNav />
    </div>
  )
}
