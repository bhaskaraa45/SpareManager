'use client'
// app/(app)/master/page.tsx

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import toast from 'react-hot-toast'
import { masterApi } from '@/lib/api'
import { PageHeader, FormField, Btn, inputCls, inputStyle } from '@/components/ui'

const VDE_INDEX: Record<string, string> = {
  Vital: 'Critical — Level 1',
  Essential: 'Medium — Level 2',
  Desirable: 'Low — Level 3',
}

export default function MasterPage() {
  const router = useRouter()
  const sp     = useSearchParams()
  const editPart = sp.get('edit')

  const [busy, setBusy] = useState(false)

  const [form, setForm] = useState({
    partNo: '', spareType: '', description: '', purpose: '',
    make: '', location: '', unitCost: '',
    abc: 'C', vde: 'Desirable',
    scoreStockout: '', scoreLead: '', scoreAvail: '',
    minLevel: '', maxLevel: '', initialQty: '',
  })

  const totalScore = (parseInt(form.scoreStockout) || 0) + (parseInt(form.scoreLead) || 0) + (parseInt(form.scoreAvail) || 0)
  const critIndex  = VDE_INDEX[form.vde] || '—'

  // Load existing part if editing
  useEffect(() => {
    if (!editPart) return
    masterApi.get(editPart).then(res => {
      const d = res.data
      setForm({
        partNo:        d.part_no,
        spareType:     d.spare_type || '',
        description:   d.description,
        purpose:       d.purpose || '',
        make:          d.make || '',
        location:      d.location || '',
        unitCost:      String(d.unit_cost || ''),
        abc:           d.abc,
        vde:           d.vde,
        scoreStockout: String(d.score_stockout || ''),
        scoreLead:     String(d.score_lead || ''),
        scoreAvail:    String(d.score_avail || ''),
        minLevel:      String(d.min_level || ''),
        maxLevel:      String(d.max_level || ''),
        initialQty:    String(d.qty || ''),
      })
    }).catch(() => toast.error('Part not found'))
  }, [editPart])

  function set(field: string, value: string) {
    setForm(f => ({ ...f, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.partNo.trim()) { toast.error('Part Number is required'); return }
    if (!form.description.trim()) { toast.error('Description is required'); return }

    setBusy(true)
    const payload = {
      partNo:        form.partNo.toUpperCase(),
      spareType:     form.spareType,
      description:   form.description,
      purpose:       form.purpose,
      make:          form.make,
      location:      form.location,
      unitCost:      parseFloat(form.unitCost) || 0,
      abc:           form.abc,
      vde:           form.vde,
      critIndex:     critIndex,
      scoreStockout: parseInt(form.scoreStockout) || 0,
      scoreLead:     parseInt(form.scoreLead) || 0,
      scoreAvail:    parseInt(form.scoreAvail) || 0,
      minLevel:      parseInt(form.minLevel) || 0,
      maxLevel:      parseInt(form.maxLevel) || 0,
      initialQty:    parseInt(form.initialQty) || 0,
    }

    try {
      if (editPart) {
        await masterApi.update(editPart, payload)
        toast.success(`Updated: ${editPart}`)
      } else {
        await masterApi.create(payload)
        toast.success(`Registered: ${payload.partNo}`)
      }
      router.push('/dashboard')
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Save failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="max-w-4xl">
      <PageHeader
        title={editPart ? `Edit Part — ${editPart}` : 'Material Master'}
        subtitle={editPart ? 'Update part metadata' : 'Register a new spare part into the system'}
        action={
          <Btn variant="ghost" onClick={() => router.push('/dashboard')}>← Back</Btn>
        }
      />

      <form onSubmit={handleSubmit}>
        <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg2)', border: '1px solid var(--border)' }}>
          {/* Section: Identification */}
          <div className="px-6 py-4" style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg3)' }}>
            <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text3)' }}>
              Part Identification
            </span>
          </div>
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            <FormField label="Part Number" required>
              <input className={inputCls} style={inputStyle} placeholder="e.g. SKF-6205"
                value={form.partNo} onChange={e => set('partNo', e.target.value.toUpperCase())}
                disabled={!!editPart} />
            </FormField>
            <FormField label="Spare Type">
              <input className={inputCls} style={inputStyle} placeholder="e.g. Bearing, Seal, Belt"
                value={form.spareType} onChange={e => set('spareType', e.target.value)} />
            </FormField>
            <FormField label="Description" required>
              <input className={inputCls} style={inputStyle} placeholder="Full description"
                value={form.description} onChange={e => set('description', e.target.value)} />
            </FormField>
            <FormField label="Purpose / Equipment">
              <input className={inputCls} style={inputStyle} placeholder="Which machine / function"
                value={form.purpose} onChange={e => set('purpose', e.target.value)} />
            </FormField>
            <FormField label="Make / Brand">
              <input className={inputCls} style={inputStyle} placeholder="Manufacturer"
                value={form.make} onChange={e => set('make', e.target.value)} />
            </FormField>
            <FormField label="Location / Bin">
              <input className={inputCls} style={inputStyle} placeholder="e.g. A-12, Rack-3"
                value={form.location} onChange={e => set('location', e.target.value)} />
            </FormField>
          </div>

          {/* Section: Classification */}
          <div className="px-6 py-4" style={{ borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', background: 'var(--bg3)' }}>
            <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text3)' }}>
              Classification &amp; Criticality
            </span>
          </div>
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            <FormField label="Unit Cost (₹)">
              <input type="number" min="0" step="0.01" className={inputCls} style={inputStyle} placeholder="0.00"
                value={form.unitCost} onChange={e => set('unitCost', e.target.value)} />
            </FormField>
            <FormField label="ABC Analysis">
              <select className={inputCls} style={{ ...inputStyle, cursor: 'pointer' }}
                value={form.abc} onChange={e => set('abc', e.target.value)}>
                <option value="A">A — High Value</option>
                <option value="B">B — Medium Value</option>
                <option value="C">C — Low Value</option>
              </select>
            </FormField>
            <FormField label="VDE Classification">
              <select className={inputCls} style={{ ...inputStyle, cursor: 'pointer' }}
                value={form.vde} onChange={e => set('vde', e.target.value)}>
                <option value="Vital">Vital — Production Critical</option>
                <option value="Essential">Essential — Important</option>
                <option value="Desirable">Desirable — Nice to Have</option>
              </select>
            </FormField>

            <FormField label="Criticality Scores" hint="Stockout impact / Lead time / Availability (0–10 each)">
              <div className="flex gap-2">
                {[
                  { k: 'scoreStockout', p: 'Stockout' },
                  { k: 'scoreLead',     p: 'Lead' },
                  { k: 'scoreAvail',    p: 'Avail' },
                ].map(({ k, p }) => (
                  <input key={k} type="number" min="0" max="10"
                    className={`${inputCls} text-center`} style={inputStyle}
                    placeholder={p}
                    value={(form as any)[k]} onChange={e => set(k, e.target.value)} />
                ))}
              </div>
            </FormField>

            <FormField label="Total Score">
              <div className="rounded-xl px-4 py-2.5 font-mono font-bold text-base"
                style={{ background: 'rgba(79,142,247,0.07)', border: '1px solid rgba(79,142,247,0.2)', color: 'var(--accent)' }}>
                {totalScore}
              </div>
            </FormField>
            <FormField label="Criticality Index">
              <div className="rounded-xl px-4 py-2.5 text-sm font-semibold font-mono"
                style={{ background: 'rgba(79,142,247,0.07)', border: '1px solid rgba(79,142,247,0.2)', color: 'var(--accent)' }}>
                {critIndex}
              </div>
            </FormField>
          </div>

          {/* Section: Stock Levels */}
          <div className="px-6 py-4" style={{ borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', background: 'var(--bg3)' }}>
            <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text3)' }}>
              Stock Levels
            </span>
          </div>
          <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-5">
            <FormField label="Min Level (Reorder Point)">
              <input type="number" min="0" className={inputCls}
                style={{ ...inputStyle, borderColor: 'rgba(247,95,95,0.35)' }}
                placeholder="0" value={form.minLevel} onChange={e => set('minLevel', e.target.value)} />
            </FormField>
            <FormField label="Max Level (Safety Stock)">
              <input type="number" min="0" className={inputCls} style={inputStyle}
                placeholder="0" value={form.maxLevel} onChange={e => set('maxLevel', e.target.value)} />
            </FormField>
            <FormField label={editPart ? 'Current Qty (read-only)' : 'Initial Quantity'}>
              <input type="number" min="0" className={inputCls} style={inputStyle}
                placeholder="0" value={form.initialQty} onChange={e => set('initialQty', e.target.value)}
                readOnly={!!editPart} />
            </FormField>
          </div>

          {/* Actions */}
          <div className="px-6 py-5 flex gap-3 flex-wrap"
            style={{ borderTop: '1px solid var(--border)' }}>
            <Btn type="submit" disabled={busy}>
              {busy ? 'Saving…' : editPart ? 'Update Part' : 'Save Part to Master'}
            </Btn>
            <Btn variant="ghost" onClick={() => router.push('/dashboard')}>Cancel</Btn>
          </div>
        </div>
      </form>
    </div>
  )
}
