'use client'
// app/(app)/transactions/page.tsx

import { useState, useRef, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { masterApi, transactionApi, type MasterItem, type Transaction } from '@/lib/api'
import { PageHeader, Card, Badge, EmptyState } from '@/components/ui'

export default function TransactionsPage() {
  const [partNo, setPartNo]   = useState('')
  const [qty, setQty]         = useState('')
  const [remarks, setRemarks] = useState('')
  const [preview, setPreview] = useState<MasterItem | null>(null)
  const [loading, setLoading] = useState(false)
  const [recent, setRecent]   = useState<Transaction[]>([])
  const [search, setSearch]   = useState('')
  const partRef = useRef<HTMLInputElement>(null)

  const loadRecent = useCallback(async () => {
    try {
      const res = await transactionApi.list({ limit: '30' })
      setRecent(res.data.transactions)
    } catch { /* ignore */ }
  }, [])

  useEffect(() => { loadRecent() }, [loadRecent])

  useEffect(() => {
    if (partRef.current) partRef.current.focus()
  }, [])

  async function handlePartChange(value: string) {
    setPartNo(value)
    if (!value.trim()) { setPreview(null); return }
    try {
      const res = await masterApi.get(value.trim().toUpperCase())
      setPreview(res.data)
    } catch {
      setPreview(null)
    }
  }

  async function process(type: 'IN' | 'OUT') {
    if (!partNo.trim()) { toast.error('Enter a part number'); return }
    if (!qty || parseInt(qty) <= 0) { toast.error('Enter a valid quantity'); return }
    setLoading(true)
    try {
      const res = await transactionApi.create({
        partNo: partNo.trim().toUpperCase(),
        type, qty: parseInt(qty), remarks,
      })
      const { transaction, item, alert } = res.data
      toast.success(
        type === 'IN'
          ? `▲ +${transaction.qty} added to ${transaction.part_no} (Bal: ${transaction.balance})`
          : `▼ ${transaction.qty} issued from ${transaction.part_no} (Bal: ${transaction.balance})`
      )
      if (alert?.lowStock) {
        setTimeout(() => toast.error(alert.message, { duration: 6000 }), 600)
      }
      setPartNo(''); setQty(''); setRemarks(''); setPreview(null)
      if (partRef.current) partRef.current.focus()
      loadRecent()
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Transaction failed')
    } finally {
      setLoading(false)
    }
  }

  const filteredRecent = recent.filter(t =>
    !search ||
    t.part_no.toLowerCase().includes(search.toLowerCase()) ||
    (t.description || '').toLowerCase().includes(search.toLowerCase()) ||
    (t.remarks || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Stock Inward / Outward"
        subtitle="Scan barcode or enter part number to update stock"
      />

      {/* Scanner panel */}
      <div className="rounded-2xl p-6 mb-6" style={{ background: 'var(--bg2)', border: '1px solid var(--border2)' }}>
        <p className="text-[11px] font-bold uppercase tracking-widest mb-3" style={{ color: 'var(--text3)' }}>
          Barcode Scanner / Part Entry
        </p>

        {/* Main input row */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <input
            ref={partRef}
            type="text"
            value={partNo}
            onChange={e => handlePartChange(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && document.getElementById('qty-input')?.focus()}
            placeholder="Scan or type Part Number…"
            className="flex-1 rounded-xl px-4 py-3.5 font-mono text-base font-semibold outline-none transition-all"
            style={{
              background: 'var(--bg3)',
              border: '2px solid var(--border2)',
              color: 'var(--text1)',
            }}
          />
          <button
            onClick={() => process('IN')}
            disabled={loading}
            className="px-6 py-3 rounded-xl text-sm font-bold transition-all disabled:opacity-50 whitespace-nowrap"
            style={{
              background: 'rgba(45,212,160,0.15)',
              border: '1px solid rgba(45,212,160,0.3)',
              color: 'var(--success)',
            }}>
            ▲ STOCK IN
          </button>
          <button
            onClick={() => process('OUT')}
            disabled={loading}
            className="px-6 py-3 rounded-xl text-sm font-bold transition-all disabled:opacity-50 whitespace-nowrap"
            style={{
              background: 'rgba(247,95,95,0.15)',
              border: '1px solid rgba(247,95,95,0.3)',
              color: 'var(--danger)',
            }}>
            ▼ STOCK OUT
          </button>
        </div>

        {/* Live preview */}
        {preview && (
          <div className="rounded-xl px-4 py-3 mb-4"
            style={{ background: 'rgba(79,142,247,0.06)', border: '1px solid rgba(79,142,247,0.15)' }}>
            <div className="flex items-start justify-between flex-wrap gap-2">
              <div>
                <span className="font-mono text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                  {preview.part_no}
                </span>
                <span className="text-sm ml-2" style={{ color: 'var(--text1)' }}>{preview.description}</span>
              </div>
              {preview.is_low_stock ? <Badge label="LOW STOCK" variant="red" pulse /> : <Badge label="OK" variant="green" />}
            </div>
            <div className="flex flex-wrap gap-4 mt-2 text-xs" style={{ color: 'var(--text2)' }}>
              <span>📍 {preview.location || '—'}</span>
              <span>🏭 {preview.make || '—'}</span>
              <span style={{ color: 'var(--text1)' }}>
                Current Stock: <strong className="font-mono text-lg" style={{ color: preview.is_low_stock ? 'var(--danger)' : 'var(--accent)' }}>
                  {preview.qty}
                </strong>
              </span>
              <span>Min: {preview.min_level}</span>
            </div>
          </div>
        )}

        {/* Qty + remarks */}
        <div className="flex gap-3 flex-wrap">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest mb-1.5" style={{ color: 'var(--text3)' }}>
              Quantity *
            </label>
            <input
              id="qty-input"
              type="number" min="1"
              value={qty}
              onChange={e => setQty(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && document.getElementById('remarks-input')?.focus()}
              placeholder="Qty"
              className="w-28 rounded-xl px-3 py-2.5 font-mono font-bold text-lg text-center outline-none"
              style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text1)' }}
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-[10px] font-bold uppercase tracking-widest mb-1.5" style={{ color: 'var(--text3)' }}>
              Remarks / Issued To
            </label>
            <input
              id="remarks-input"
              type="text"
              value={remarks}
              onChange={e => setRemarks(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && process('OUT')}
              placeholder="Person name, work order, reason…"
              className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
              style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text1)' }}
            />
          </div>
        </div>
      </div>

      {/* Recent transactions */}
      <Card>
        <div className="flex items-center justify-between px-4 py-3.5 flex-wrap gap-3"
          style={{ borderBottom: '1px solid var(--border)' }}>
          <span className="text-sm font-semibold" style={{ color: 'var(--text1)' }}>Recent Transactions</span>
          <input
            type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Filter…"
            className="rounded-xl px-3 py-2 text-xs outline-none w-48"
            style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text1)' }}
          />
        </div>

        {filteredRecent.length === 0 ? (
          <EmptyState icon="↕" message="No transactions yet" />
        ) : (
          <div>
            {filteredRecent.map(t => (
              <div key={t.id}
                className="flex items-center gap-3 px-4 py-3 flex-wrap"
                style={{ borderBottom: '1px solid var(--border)' }}>
                <span className="font-mono font-bold text-[11px] w-16 shrink-0"
                  style={{ color: t.type === 'IN' || t.type === 'INIT' ? 'var(--success)' : 'var(--danger)' }}>
                  {t.type === 'INIT' ? '⊕ INIT' : t.type === 'IN' ? '▲ IN' : '▼ OUT'}
                </span>
                <span className="font-mono text-xs font-semibold" style={{ color: 'var(--accent)' }}>{t.part_no}</span>
                <span className="text-xs" style={{ color: 'var(--text2)' }}>× {t.qty}</span>
                <span className="text-xs flex-1" style={{ color: 'var(--text3)' }}>{t.remarks}</span>
                <span className="font-mono text-xs" style={{ color: 'var(--text2)' }}>Bal: {t.balance}</span>
                <span className="text-[11px]" style={{ color: 'var(--text3)' }}>{t.created_at}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
