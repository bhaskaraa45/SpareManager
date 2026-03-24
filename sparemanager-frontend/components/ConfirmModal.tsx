'use client'
// components/ConfirmModal.tsx

import { Btn } from './ui'

interface Props {
  title: string
  message: string
  confirmLabel?: string
  onConfirm: () => void
  onClose: () => void
}

export default function ConfirmModal({ title, message, confirmLabel = 'Delete', onConfirm, onClose }: Props) {
  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ background: 'rgba(0,0,0,0.65)' }}
        onClick={onClose}>
        <div
          className="w-full max-w-sm rounded-2xl p-6"
          style={{
            background: 'var(--bg2)',
            border: '1px solid var(--border2)',
            boxShadow: '0 24px 80px rgba(0,0,0,0.6)',
            animation: 'modalIn 0.2s ease',
          }}
          onClick={e => e.stopPropagation()}>
          <h2 className="font-bold text-base mb-2" style={{ color: 'var(--text1)' }}>{title}</h2>
          <p className="text-sm leading-relaxed mb-6" style={{ color: 'var(--text2)' }}
            dangerouslySetInnerHTML={{ __html: message }} />
          <div className="flex justify-end gap-2">
            <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
            <Btn variant="danger" onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</Btn>
          </div>
        </div>
      </div>
      <style>{`@keyframes modalIn { from{opacity:0;transform:scale(0.95)} to{opacity:1;transform:scale(1)} }`}</style>
    </>
  )
}
