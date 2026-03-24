'use client'
// hooks/useAlarms.ts
// Polls /api/master/alerts every 60s and plays a beep when new alerts arrive

import { useState, useEffect, useRef, useCallback } from 'react'
import { masterApi, type MasterItem } from '@/lib/api'
import { getToken } from '@/lib/api'

export interface AlarmState {
  alerts: MasterItem[]
  count: number
  open: boolean
  toggle: () => void
  dismiss: () => void
  refresh: () => Promise<void>
}

let audioCtx: AudioContext | null = null

function beep() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)()
    const osc  = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    osc.connect(gain)
    gain.connect(audioCtx.destination)
    osc.type = 'square'
    osc.frequency.setValueAtTime(880, audioCtx.currentTime)
    osc.frequency.setValueAtTime(660, audioCtx.currentTime + 0.12)
    osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.24)
    gain.gain.setValueAtTime(0.12, audioCtx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.45)
    osc.start(audioCtx.currentTime)
    osc.stop(audioCtx.currentTime + 0.45)
  } catch { /* audio not available */ }
}

export function useAlarms(): AlarmState {
  const [alerts, setAlerts] = useState<MasterItem[]>([])
  const [open, setOpen]     = useState(false)
  const prevCount           = useRef(0)

  const refresh = useCallback(async () => {
    if (!getToken()) return
    try {
      const res = await masterApi.alerts()
      const newAlerts = res.data.alerts
      // Beep only if count went up
      if (newAlerts.length > prevCount.current && prevCount.current >= 0) beep()
      prevCount.current = newAlerts.length
      setAlerts(newAlerts)
    } catch { /* ignore polling errors */ }
  }, [])

  useEffect(() => {
    refresh()
    const id = setInterval(refresh, 60_000)
    return () => clearInterval(id)
  }, [refresh])

  return {
    alerts,
    count: alerts.length,
    open,
    toggle: () => setOpen(o => !o),
    dismiss: () => setOpen(false),
    refresh,
  }
}
