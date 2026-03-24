'use client'
// components/MobileNav.tsx

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const TABS = [
  { href: '/dashboard',    icon: '📊', label: 'Dashboard' },
  { href: '/master',       icon: '📦', label: 'Master' },
  { href: '/transactions', icon: '↕',  label: 'Stock' },
  { href: '/history',      icon: '📋', label: 'Audit' },
]

export default function MobileNav() {
  const pathname = usePathname()

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around px-2 py-2"
      style={{
        background: 'rgba(13,15,20,0.96)',
        backdropFilter: 'blur(12px)',
        borderTop: '1px solid var(--border)',
      }}>
      {TABS.map(t => {
        const active = pathname === t.href
        return (
          <Link
            key={t.href}
            href={t.href}
            className="flex flex-col items-center gap-1 px-4 py-1.5 rounded-xl transition-all"
            style={{
              background: active ? 'rgba(79,142,247,0.1)' : 'transparent',
              color: active ? 'var(--accent)' : 'var(--text3)',
            }}>
            <span className="text-lg leading-none">{t.icon}</span>
            <span className="text-[10px] font-semibold tracking-wide">{t.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
