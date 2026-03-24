'use client'
// app/(app)/dashboard/page.tsx

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { masterApi, type MasterItem, type MasterStats } from '@/lib/api'
import { StatCard, Badge, EmptyState, PageHeader, Card } from '@/components/ui'
import ConfirmModal from '@/components/ConfirmModal'

const absBadge: Record<string, 'red' | 'amber' | 'blue'> = { A: 'red', B: 'amber', C: 'blue' }
const vdeBadge: Record<string, 'red' | 'amber' | 'green'> = { Vital: 'red', Essential: 'amber', Desirable: 'green' }

export default function DashboardPage() {
  const [items, setItems]   = useState<MasterItem[]>([])
  const [stats, setStats]   = useState<MasterStats | null>(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'low' | 'vital'>('all')
  const [loading, setLoading] = useState(true)
  const [confirm, setConfirm] = useState<{ partNo: string } | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await masterApi.list()
      setItems(res.data.items)
      setStats(res.data.stats)
    } catch { toast.error('Failed to load master list') }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = items.filter(i => {
    const matchSearch = !search ||
      i.part_no.toLowerCase().includes(search.toLowerCase()) ||
      i.description.toLowerCase().includes(search.toLowerCase()) ||
      (i.make || '').toLowerCase().includes(search.toLowerCase())
    const matchFilter =
      filter === 'all'   ? true :
      filter === 'low'   ? i.is_low_stock === 1 :
      filter === 'vital' ? i.vde === 'Vital' : true
    return matchSearch && matchFilter
  })

  async function handleDelete(partNo: string) {
    try {
      await masterApi.delete(partNo)
      toast.success(`${partNo} deleted`)
      load()
    } catch (e: any) {
      toast.error(e.response?.data?.error || 'Delete failed')
    }
  }

  const qtyBarPct = (item: MasterItem) =>
    item.max_level > 0 ? Math.min(100, Math.round((item.qty / item.max_level) * 100)) : item.qty > 0 ? 100 : 0

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle={`Last refreshed ${new Date().toLocaleTimeString()}`}
        action={
          <button onClick={load}
            className="px-3 py-2 rounded-xl text-xs font-semibold transition-all"
            style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text2)' }}>
            ↺ Refresh
          </button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-7">
        <StatCard label="Total SKUs"       value={stats?.total_skus ?? 0}       sub="Registered parts"      color="blue" />
        <StatCard label="Low Stock Alerts" value={stats?.low_stock_count ?? 0}  sub="Below minimum level"   color="red" />
        <StatCard label="Inventory Value"  value={`₹${(stats?.total_value ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`} sub="Total stock value" color="green" />
        <StatCard label="Critical Spares"  value={stats?.critical_count ?? 0}   sub="Vital classification"  color="amber" />
      </div>

      {/* Table card */}
      <Card>
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 p-4" style={{ borderBottom: '1px solid var(--border)' }}>
          <div className="flex-1">
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search part no, description, make…"
              className="w-full rounded-xl px-3 py-2 text-sm outline-none"
              style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text1)' }}
            />
          </div>
          <div className="flex gap-2">
            {(['all', 'low', 'vital'] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className="px-3 py-2 rounded-xl text-xs font-semibold capitalize transition-all"
                style={{
                  background: filter === f ? 'var(--bg4)' : 'var(--bg3)',
                  border: `1px solid ${filter === f ? 'var(--border2)' : 'var(--border)'}`,
                  color: filter === f ? 'var(--text1)' : 'var(--text3)',
                }}>
                {f === 'low' ? '⚠ Low Stock' : f === 'vital' ? '🔴 Vital' : 'All'}
              </button>
            ))}
          </div>
          <Link href="/master"
            className="px-3 py-2 rounded-xl text-xs font-semibold text-white text-center"
            style={{ background: 'linear-gradient(135deg, #4f8ef7, #7c5bf5)' }}>
            + Add Part
          </Link>
        </div>

        {/* Table */}
        {loading ? (
          <div className="py-16 text-center text-sm" style={{ color: 'var(--text3)' }}>Loading…</div>
        ) : filtered.length === 0 ? (
          <EmptyState icon="📦" message="No parts found. Add the first part to get started." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full" style={{ borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--bg3)' }}>
                  {['#','Part No','Description','Location','ABC','VDE','Qty / Bar','Min','Value','Status',''].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-widest whitespace-nowrap"
                      style={{ color: 'var(--text3)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, i) => (
                  <tr key={item.part_no}
                    className="transition-colors"
                    style={{
                      borderBottom: '1px solid var(--border)',
                      background: item.is_low_stock ? 'rgba(247,95,95,0.03)' : undefined,
                    }}>
                    <td className="px-4 py-3 text-xs" style={{ color: 'var(--text3)' }}>{i + 1}</td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                        {item.part_no}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs max-w-[180px] truncate" style={{ color: 'var(--text1)' }}
                      title={item.description}>
                      {item.description}
                    </td>
                    <td className="px-4 py-3 text-xs" style={{ color: 'var(--text2)' }}>{item.location || '—'}</td>
                    <td className="px-4 py-3"><Badge label={item.abc} variant={absBadge[item.abc]} /></td>
                    <td className="px-4 py-3"><Badge label={item.vde} variant={vdeBadge[item.vde]} /></td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-sm font-bold"
                        style={{ color: item.is_low_stock ? 'var(--danger)' : 'var(--text1)' }}>
                        {item.qty}
                      </span>
                      <div className="w-14 h-1 rounded-full mt-1" style={{ background: 'var(--bg4)' }}>
                        <div className="h-full rounded-full transition-all"
                          style={{
                            width: `${qtyBarPct(item)}%`,
                            background: item.qty === 0 ? 'var(--danger)' : item.is_low_stock ? 'var(--warning)' : 'var(--success)',
                          }} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono" style={{ color: 'var(--text3)' }}>{item.min_level}</td>
                    <td className="px-4 py-3 text-xs" style={{ color: 'var(--text2)' }}>
                      ₹{(item.stock_value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        label={item.is_low_stock ? 'REORDER' : 'OK'}
                        variant={item.is_low_stock ? 'red' : 'green'}
                        pulse={!!item.is_low_stock}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => setConfirm({ partNo: item.part_no })}
                        className="text-[10px] font-bold px-2 py-1 rounded-lg transition-all"
                        style={{
                          background: 'rgba(247,95,95,0.08)',
                          border: '1px solid rgba(247,95,95,0.15)',
                          color: 'var(--danger)',
                        }}>
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {confirm && (
        <ConfirmModal
          title="Delete Part"
          message={`Are you sure you want to delete <strong>${confirm.partNo}</strong>? This cannot be undone.`}
          onConfirm={() => handleDelete(confirm.partNo)}
          onClose={() => setConfirm(null)}
        />
      )}
    </div>
  )
}
