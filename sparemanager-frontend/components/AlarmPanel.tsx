'use client'
// components/AlarmPanel.tsx

import type { AlarmState } from '@/hooks/useAlarms'

export default function AlarmPanel({ alarms }: { alarms: AlarmState }) {
  if (!alarms.open) return null

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40" onClick={alarms.dismiss} />

      {/* Panel */}
      <div
        className="fixed top-16 right-4 z-50 w-80 rounded-2xl p-4"
        style={{
          background: 'var(--bg2)',
          border: '1px solid rgba(247,95,95,0.25)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
          animation: 'slideDown 0.2s ease',
        }}>

        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--danger)' }}>
            ⚠ Low Stock Alerts
          </span>
          <button
            onClick={alarms.dismiss}
            className="text-sm w-6 h-6 flex items-center justify-center rounded"
            style={{ color: 'var(--text3)' }}>
            ✕
          </button>
        </div>

        {alarms.count === 0 ? (
          <div className="text-center py-5 text-xs" style={{ color: 'var(--text3)' }}>
            ✓ All stock levels are healthy
          </div>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {alarms.alerts.map(item => (
              <div
                key={item.part_no}
                className="p-3 rounded-xl"
                style={{
                  background: 'rgba(247,95,95,0.06)',
                  border: '1px solid rgba(247,95,95,0.15)',
                }}>
                <div className="text-xs font-bold font-mono" style={{ color: 'var(--text1)' }}>
                  {item.part_no}
                </div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--text2)' }}>
                  {item.description}
                </div>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-xs font-mono font-semibold" style={{ color: 'var(--danger)' }}>
                    Qty: {item.qty}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--text3)' }}>
                    Min: {item.min_level}
                  </span>
                  {item.vde === 'Vital' && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded font-bold"
                      style={{ background: 'rgba(247,95,95,0.15)', color: 'var(--danger)' }}>
                      VITAL
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={() => { alarms.refresh(); }}
          className="w-full mt-3 py-2 rounded-lg text-xs font-semibold transition-all"
          style={{
            background: 'var(--bg3)',
            border: '1px solid var(--border2)',
            color: 'var(--text2)',
          }}>
          ↺ Refresh
        </button>
      </div>

      <style>{`@keyframes slideDown { from { opacity:0; transform:translateY(-8px); } to { opacity:1; transform:translateY(0); } }`}</style>
    </>
  )
}
