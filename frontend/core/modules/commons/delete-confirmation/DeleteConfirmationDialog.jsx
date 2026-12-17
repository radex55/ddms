import { useEffect, useRef, useState } from 'react'
import { MdDeleteOutline } from 'react-icons/md'
import './style.css'

export default function DeleteConfirmationDialog({
  open,
  name,
  description,
  pending = false,
  error = '',
  onCancel,
  onConfirm,
}) {
  const [mounted, setMounted] = useState(open)
  const [visible, setVisible] = useState(false)
  const dialogRef = useRef(null)
  const previousFocusRef = useRef(null)

  useEffect(() => {
    let frame
    let timeout

    if (open) {
      previousFocusRef.current = document.activeElement
      setMounted(true)
      frame = window.requestAnimationFrame(() => {
        setVisible(true)
        dialogRef.current?.focus()
      })
    } else {
      setVisible(false)
      timeout = window.setTimeout(() => {
        setMounted(false)
        previousFocusRef.current?.focus?.()
      }, 180)
    }

    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      if (timeout) window.clearTimeout(timeout)
    }
  }, [open])

  useEffect(() => {
    if (!open || pending) return undefined
    function handleKeyDown(event) {
      if (event.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, pending, onCancel])

  if (!mounted) return null

  return <div
    className={`delete-confirmation-backdrop ${visible ? 'is-visible' : ''}`}
    onClick={(event) => {
      if (event.target === event.currentTarget && !pending) onCancel()
    }}
  >
    <section
      ref={dialogRef}
      className="delete-confirmation-dialog"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-confirmation-title"
      aria-describedby="delete-confirmation-message"
      tabIndex={-1}
    >
      <div className="delete-confirmation-icon"><MdDeleteOutline aria-hidden="true" /></div>
      <h2 id="delete-confirmation-title">Konfirmasi Hapus</h2>
      <p id="delete-confirmation-message">Anda yakin ingin menghapus <strong>{name}</strong>? Tindakan ini tidak dapat dibatalkan.</p>
      {description && <p className="delete-confirmation-description">{description}</p>}
      {error && <div className="delete-confirmation-error" role="alert">{error}</div>}
      <div className="delete-confirmation-actions">
        <button type="button" className="delete-confirmation-cancel" onClick={onCancel} disabled={pending}>Batal</button>
        <button type="button" className="delete-confirmation-submit" onClick={onConfirm} disabled={pending}>
          {pending && <span className="delete-confirmation-spinner" aria-hidden="true" />}
          {pending ? 'Menghapus...' : 'Ya, Hapus'}
        </button>
      </div>
    </section>
  </div>
}
