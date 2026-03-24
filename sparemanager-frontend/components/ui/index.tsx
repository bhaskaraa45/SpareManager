// components/ui/index.tsx
// Shared primitive UI components

import React from 'react'

// ── StatCard ───────────────────────────────────────────────
type Color = 'blue' | 'red' | 'green' | 'amber'

const colorMap: Record<Color, { accent: string; bg: string }> = {
  blue:  { accent: '#4f8ef7', bg: 'rgba(79,142,247,0.08)' },
  red:   { accent: '#f75f5f', bg: 'rgba(247,95,95,0.08)' },
  green: { accent: '#2dd4a0', bg: 'rgba(45,212,160,0.08)' },
  amber: { accent: '#f7b74f', bg: 'rgba(247,183,79,0.08)' },
}

export function StatCard({
  label, value, sub, color = 'blue',
}: { label: string; value: string | number; sub?: string; color?: Color }) {
  const c = colorMap[color]
  return (
    <div
      className="rounded-2xl p-5 relative overflow-hidden"
      style={{ background: 'var(--bg2)', border: '1px solid var(--border)' }}>
      <div
        className="absolute top-0 left-0 right-0 h-0.5"
        style={{ background: c.accent }} />
      <p className="text-[11px] font-bold uppercase tracking-widest mb-2" style={{ color: 'var(--text3)' }}>
        {label}
      </p>
      <p className="text-3xl font-bold tracking-tight leading-none" style={{ color: c.accent }}>
        {value}
      </p>
      {sub && <p className="text-[11px] mt-2" style={{ color: 'var(--text3)' }}>{sub}</p>}
    </div>
  )
}

// ── Badge ──────────────────────────────────────────────────
type BadgeVariant = 'blue' | 'red' | 'green' | 'amber' | 'purple' | 'gray'

const badgeStyles: Record<BadgeVariant, { bg: string; color: string; border: string }> = {
  blue:   { bg: 'rgba(79,142,247,0.12)',  color: '#4f8ef7', border: 'rgba(79,142,247,0.25)' },
  red:    { bg: 'rgba(247,95,95,0.12)',   color: '#f75f5f', border: 'rgba(247,95,95,0.25)' },
  green:  { bg: 'rgba(45,212,160,0.12)',  color: '#2dd4a0', border: 'rgba(45,212,160,0.25)' },
  amber:  { bg: 'rgba(247,183,79,0.12)',  color: '#f7b74f', border: 'rgba(247,183,79,0.25)' },
  purple: { bg: 'rgba(124,91,245,0.12)',  color: '#a78bfa', border: 'rgba(124,91,245,0.25)' },
  gray:   { bg: 'rgba(255,255,255,0.06)', color: '#8890a8', border: 'rgba(255,255,255,0.1)' },
}

export function Badge({ label, variant = 'blue', pulse }: { label: string; variant?: BadgeVariant; pulse?: boolean }) {
  const s = badgeStyles[variant]
  return (
    <span
      className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide"
      style={{
        background: s.bg, color: s.color,
        border: `1px solid ${s.border}`,
        animation: pulse ? 'pulse 2s infinite' : undefined,
      }}>
      {label}
    </span>
  )
}

// ── EmptyState ─────────────────────────────────────────────
export function EmptyState({ icon, message, action }: { icon?: string; message: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      {icon && <div className="text-4xl mb-3 opacity-30">{icon}</div>}
      <p className="text-sm" style={{ color: 'var(--text3)' }}>{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

// ── PageHeader ─────────────────────────────────────────────
export function PageHeader({
  title, subtitle, action,
}: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between mb-7 flex-wrap gap-3">
      <div>
        <h1 className="text-xl font-bold tracking-tight" style={{ color: 'var(--text1)' }}>{title}</h1>
        {subtitle && <p className="text-sm mt-1" style={{ color: 'var(--text2)' }}>{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  )
}

// ── Card ───────────────────────────────────────────────────
export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-2xl overflow-hidden ${className}`}
      style={{ background: 'var(--bg2)', border: '1px solid var(--border)' }}>
      {children}
    </div>
  )
}

// ── Btn ────────────────────────────────────────────────────
export function Btn({
  children, onClick, variant = 'primary', size = 'md', type = 'button', disabled,
}: {
  children: React.ReactNode
  onClick?: () => void
  variant?: 'primary' | 'ghost' | 'danger' | 'success'
  size?: 'sm' | 'md'
  type?: 'button' | 'submit'
  disabled?: boolean
}) {
  const styles = {
    primary: { background: 'linear-gradient(135deg, #4f8ef7, #7c5bf5)', color: 'white', border: 'none' },
    ghost:   { background: 'var(--bg3)', color: 'var(--text2)', border: '1px solid var(--border2)' },
    danger:  { background: 'rgba(247,95,95,0.12)', color: 'var(--danger)', border: '1px solid rgba(247,95,95,0.25)' },
    success: { background: 'rgba(45,212,160,0.12)', color: 'var(--success)', border: '1px solid rgba(45,212,160,0.25)' },
  }
  const pad = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-5 py-2.5 text-sm'
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${pad} rounded-xl font-semibold transition-opacity disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed`}
      style={styles[variant]}>
      {children}
    </button>
  )
}

// ── FormField ──────────────────────────────────────────────
export function FormField({
  label, required, children, hint,
}: { label: string; required?: boolean; children: React.ReactNode; hint?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[11px] font-bold uppercase tracking-widest" style={{ color: 'var(--text3)' }}>
        {label}{required && <span style={{ color: 'var(--danger)' }}> *</span>}
      </label>
      {children}
      {hint && <p className="text-[11px]" style={{ color: 'var(--text3)' }}>{hint}</p>}
    </div>
  )
}

export const inputCls = [
  'w-full rounded-xl px-3 py-2.5 text-sm outline-none transition-all',
  'focus:ring-2 focus:ring-blue-500/20',
].join(' ')

export const inputStyle = {
  background: 'var(--bg3)',
  border: '1px solid var(--border2)',
  color: 'var(--text1)',
}
