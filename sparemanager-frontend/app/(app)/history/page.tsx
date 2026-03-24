'use client'
// app/(app)/history/page.tsx

import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { transactionApi, type Transaction, getToken } from '@/lib/api'
import { PageHeader, Card, EmptyState } from '@/components/ui'

export default function HistoryPage() {
  const [rows, setRows]       = useState<Transaction[]>([])
  const [total, setTotal]     = useState(0)
  const [page, setPage]       = useState(1)
  const [pages, setPages]     = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch]   = useState('')
  const [typeFilter, setType] = useState('')
  const [from, setFrom]       = useState('')
  const [to, setTo]           = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, string> = { page: String(page), limit: '50' }
      if (search)     params.partNo = search
      if (typeFilter) params.type   = typeFilter
      if (from)       params.from   = from
      if (to)         params.to     = to
      const res = await transactionApi.list(params)
      setRows(res.data.transactions)
      setTotal(res.data.pagination.total)
      setPages(res.data.pagination.pages)
    } catch { toast.error('Failed to load history') }
    finally { setLoading(false) }
  }, [page, search, typeFilter, from, to])

  useEffect(() => { load() }, [load])

  async function handleExport() {
    const token = getToken()
    const base  = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'
    const params = new URLSearchParams()
    if (search)     params.set('partNo', search)
    if (from)       params.set('from', from)
    if (to)         params.set('to', to)
    const url = `${base}/api/export/transactions?${params}`
    try {
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      const blob = await res.blob()
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `AuditLog_${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      toast.success('Exported successfully')
    } catch { toast.error('Export failed') }
  }

  return (
    <div>
      <PageHeader
        title="Audit Log"
        subtitle={`${total} total transactions`}
        action={
          <button onClick={handleExport}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all"
            style={{
              background: 'rgba(45,212,160,0.1)',
              border: '1px solid rgba(45,212,160,0.2)',
              color: 'var(--success)',
            }}>
            ↓ Export CSV
          </button>
        }
      />

      <Card>
        {/* Filters */}
        <div className="p-4 flex flex-wrap gap-3" style={{ borderBottom: '1px solid var(--border)' }}>
          <input
            type="text" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
            placeholder="Filter by part no…"
            className="rounded-xl px-3 py-2 text-xs outline-none w-48"
            style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text1)' }}
          />
          <select
            value={typeFilter} onChange={e => { setType(e.target.value); setPage(1) }}
            className="rounded-xl px-3 py-2 text-xs outline-none"
            style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: typeFilter ? 'var(--text1)' : 'var(--text3)', cursor: 'pointer' }}>
            <option value="">All Types</option>
            <option value="IN">IN only</option>
            <option value="OUT">OUT only</option>
            <option value="INIT">INIT only</option>
          </select>
          <input type="date" value={from} onChange={e => { setFrom(e.target.value); setPage(1) }}
            className="rounded-xl px-3 py-2 text-xs outline-none"
            style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text2)', colorScheme: 'dark' }}
          />
          <span className="self-center text-xs" style={{ color: 'var(--text3)' }}>to</span>
          <input type="date" value={to} onChange={e => { setTo(e.target.value); setPage(1) }}
            className="rounded-xl px-3 py-2 text-xs outline-none"
            style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text2)', colorScheme: 'dark' }}
          />
          {(search || typeFilter || from || to) && (
            <button onClick={() => { setSearch(''); setType(''); setFrom(''); setTo(''); setPage(1) }}
              className="px-3 py-2 rounded-xl text-xs font-semibold"
              style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text3)' }}>
              ✕ Clear
            </button>
          )}
        </div>

        {/* Table */}
        {loading ? (
          <div className="py-16 text-center text-sm" style={{ color: 'var(--text3)' }}>Loading…</div>
        ) : rows.length === 0 ? (
          <EmptyState icon="📋" message="No transactions found" />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full" style={{ borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: 'var(--bg3)' }}>
                    {['ID', 'Date & Time', 'Part No', 'Description', 'Type', 'Qty', 'Balance', 'Remarks', 'User'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-widest whitespace-nowrap"
                        style={{ color: 'var(--text3)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(t => (
                    <tr key={t.id} style={{ borderBottom: '1px solid var(--border)' }}
                      className="transition-colors hover:bg-white/[0.02]">
                      <td className="px-4 py-3 text-xs font-mono" style={{ color: 'var(--text3)' }}>#{t.id}</td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap" style={{ color: 'var(--text2)' }}>{t.created_at}</td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs font-semibold" style={{ color: 'var(--accent)' }}>{t.part_no}</span>
                      </td>
                      <td className="px-4 py-3 text-xs max-w-[160px] truncate" style={{ color: 'var(--text2)' }}
                        title={t.description}>{t.description || '—'}</td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-[11px] font-bold"
                          style={{ color: t.type === 'IN' || t.type === 'INIT' ? 'var(--success)' : 'var(--danger)' }}>
                          {t.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-sm" style={{ color: 'var(--text1)' }}>{t.qty}</td>
                      <td className="px-4 py-3 font-mono text-sm" style={{ color: 'var(--text2)' }}>{t.balance}</td>
                      <td className="px-4 py-3 text-xs max-w-[160px] truncate" style={{ color: 'var(--text2)' }}
                        title={t.remarks}>{t.remarks || '—'}</td>
                      <td className="px-4 py-3 text-xs" style={{ color: 'var(--text3)' }}>{t.created_by}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pages > 1 && (
              <div className="flex items-center justify-between px-4 py-3" style={{ borderTop: '1px solid var(--border)' }}>
                <span className="text-xs" style={{ color: 'var(--text3)' }}>
                  Page {page} of {pages} — {total} records
                </span>
                <div className="flex gap-2">
                  <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-40"
                    style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text2)' }}>
                    ← Prev
                  </button>
                  <button disabled={page >= pages} onClick={() => setPage(p => p + 1)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-40"
                    style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text2)' }}>
                    Next →
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  )
}
