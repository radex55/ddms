import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MdAdd, MdDelete, MdEdit, MdRefresh, MdSearch } from 'react-icons/md'
import { api } from '@app/api/api.js'
import DeleteConfirmationDialog from '@app/modules/commons/delete-confirmation/DeleteConfirmationDialog.jsx'
import './style.css'

const fieldError = (error, field) => {
  const messages = error?.errors?.[field]
  return Array.isArray(messages) ? messages.join(' ') : typeof messages === 'string' ? messages : ''
}

export default function PenggunaPage({ user }) {
  const isAdmin = user?.roles?.length === 1 && user.roles[0] === 'admin'
  const [items, setItems] = useState([])
  const [page, setPage] = useState(1)
  const [queryInput, setQueryInput] = useState('')
  const [query, setQuery] = useState('')
  const [meta, setMeta] = useState({ total: 0, last_page: 1 })
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [notice, setNotice] = useState(null)
  const [form, setForm] = useState(null)
  const [values, setValues] = useState({})
  const [formError, setFormError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const deletingRef = useRef(false)
  const requestId = useRef(0)
  const lastPage = useMemo(() => Math.max(1, Number(meta.last_page) || 1), [meta.last_page])

  const loadUsers = useCallback(async () => {
    const currentRequest = ++requestId.current
    setLoading(true)
    setLoadError('')
    const params = new URLSearchParams({ page: String(page), per_page: '15' })
    if (query) params.set('q', query)
    try {
      const response = await api(`/api/users?${params}`)
      if (currentRequest !== requestId.current) return
      setItems(Array.isArray(response?.data?.items) ? response.data.items : [])
      setMeta(response?.data?.meta || { total: 0, last_page: 1 })
    } catch (error) {
      if (currentRequest === requestId.current) setLoadError(error.message || 'Daftar pengguna gagal dimuat.')
    } finally {
      if (currentRequest === requestId.current) setLoading(false)
    }
  }, [page, query])

  useEffect(() => {
    if (!isAdmin) return
    void loadUsers()
    return () => { requestId.current += 1 }
  }, [loadUsers, isAdmin])

  function openCreate() {
    setForm({ mode: 'create' })
    setValues({ nama: '', username: '', email: '', password: '', role: 'viewer', is_active: '1' })
    setFormError(null)
    setNotice(null)
  }

  function openEdit(item) {
    setForm({ mode: 'edit', item })
    setValues({ nama: item.nama, username: item.username, email: item.email, password: '', role: item.role || 'viewer', is_active: item.is_active ? '1' : '0' })
    setFormError(null)
    setNotice(null)
  }

  async function save(event) {
    event.preventDefault()
    if (saving || !form) return
    setSaving(true)
    setFormError(null)
    const body = {
      nama: values.nama.trim(),
      username: values.username.trim(),
      email: values.email.trim(),
      role: values.role,
      is_active: values.is_active === '1',
    }
    if (values.password) body.password = values.password
    try {
      const editing = form.mode === 'edit'
      const response = await api(editing ? `/api/users/${form.item.id}` : '/api/users', { method: editing ? 'PUT' : 'POST', body })
      setForm(null)
      setNotice({ type: 'success', message: response.message || (editing ? 'Pengguna berhasil diperbarui.' : 'Pengguna berhasil ditambahkan.') })
      await loadUsers()
    } catch (error) {
      setFormError(error)
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!deleteTarget || deletingRef.current) return
    deletingRef.current = true
    setDeletingId(deleteTarget.id)
    setDeleteError('')
    setNotice(null)
    try {
      const response = await api(`/api/users/${deleteTarget.id}`, { method: 'DELETE' })
      setDeleteTarget(null)
      setNotice({ type: 'success', message: response.message || 'Pengguna berhasil dihapus.' })
      if (items.length === 1 && page > 1) setPage((current) => current - 1)
      else await loadUsers()
    } catch (error) {
      const message = error.message || 'Pengguna gagal dihapus.'
      setDeleteError(message)
      setNotice({ type: 'error', message })
    } finally {
      deletingRef.current = false
      setDeletingId(null)
    }
  }

  function cancelDelete() {
    if (deletingRef.current) return
    setDeleteTarget(null)
    setDeleteError('')
  }

  if (!isAdmin) return <section className="user-page"><div className="user-notice error" role="alert">Anda tidak memiliki izin untuk mengelola pengguna.</div></section>

  return <section className="user-page">
    <header className="user-heading">
      <div><p className="user-eyebrow">AKSES DAN AKUN</p><h1>Pengguna</h1><p className="user-subtitle">Kelola akun Admin dan Viewer. Akun Developer tidak tersedia untuk dikelola.</p></div>
      <button type="button" className="user-primary" onClick={openCreate}><MdAdd aria-hidden="true" /> Tambah pengguna</button>
    </header>

    {notice && <div className={`user-notice ${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>{notice.message}</div>}

    {form && <section className="user-form-card" aria-labelledby="user-form-title">
      <div className="user-form-heading"><div><p className="user-eyebrow">FORM PENGGUNA</p><h2 id="user-form-title">{form.mode === 'edit' ? 'Ubah pengguna' : 'Tambah pengguna'}</h2></div><button type="button" className="user-text-button" onClick={() => setForm(null)} disabled={saving}>Batal</button></div>
      {formError && <div className="user-notice error" role="alert"><b>{formError.message}</b>{Object.entries(formError.errors || {}).length > 0 && <ul>{Object.entries(formError.errors).map(([field, messages]) => <li key={field}>{Array.isArray(messages) ? messages.join(' ') : messages}</li>)}</ul>}</div>}
      <form className="user-form" onSubmit={save}>
        <label>Nama<input required maxLength={255} value={values.nama ?? ''} onChange={(event) => setValues((current) => ({ ...current, nama: event.target.value }))} aria-invalid={Boolean(fieldError(formError, 'nama'))} /></label>{fieldError(formError, 'nama') && <span className="user-field-error">{fieldError(formError, 'nama')}</span>}
        <label>Username<input required maxLength={50} autoComplete="username" value={values.username ?? ''} onChange={(event) => setValues((current) => ({ ...current, username: event.target.value }))} aria-invalid={Boolean(fieldError(formError, 'username'))} /></label>{fieldError(formError, 'username') && <span className="user-field-error">{fieldError(formError, 'username')}</span>}
        <label>Email<input type="email" required maxLength={255} autoComplete="email" value={values.email ?? ''} onChange={(event) => setValues((current) => ({ ...current, email: event.target.value }))} aria-invalid={Boolean(fieldError(formError, 'email'))} /></label>{fieldError(formError, 'email') && <span className="user-field-error">{fieldError(formError, 'email')}</span>}
        <label>Password<input type="password" autoComplete="new-password" minLength={8} required={form.mode === 'create'} value={values.password ?? ''} onChange={(event) => setValues((current) => ({ ...current, password: event.target.value }))} aria-invalid={Boolean(fieldError(formError, 'password'))} placeholder={form.mode === 'edit' ? 'Kosongkan jika tidak diubah' : 'Minimal 8 karakter'} /></label>{fieldError(formError, 'password') && <span className="user-field-error">{fieldError(formError, 'password')}</span>}
        <label>Role<select value={values.role ?? 'viewer'} onChange={(event) => setValues((current) => ({ ...current, role: event.target.value }))}><option value="admin">Admin</option><option value="viewer">Viewer</option></select></label>
        <label>Status<select value={values.is_active ?? '1'} onChange={(event) => setValues((current) => ({ ...current, is_active: event.target.value }))}><option value="1">Aktif</option><option value="0">Nonaktif</option></select></label>
        <div className="user-form-actions"><button type="button" className="user-secondary" onClick={() => setForm(null)} disabled={saving}>Batal</button><button type="submit" className="user-primary" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan'}</button></div>
      </form>
    </section>}

    <section className="user-table-card" aria-label="Daftar pengguna">
      <div className="user-table-toolbar"><div><h2>Daftar pengguna</h2><span>{meta.total || 0} akun</span></div><form className="user-search" onSubmit={(event) => { event.preventDefault(); setPage(1); setQuery(queryInput.trim()) }}><label className="sr-only" htmlFor="user-search">Cari nama, username, atau email</label><input id="user-search" value={queryInput} onChange={(event) => setQueryInput(event.target.value)} placeholder="Cari pengguna…" /><button className="user-secondary" type="submit"><MdSearch aria-hidden="true" /> Cari</button><button type="button" className="user-icon-button" aria-label="Muat ulang daftar" onClick={loadUsers} disabled={loading}><MdRefresh aria-hidden="true" /></button></form></div>
      {loading ? <div className="user-state"><span className="user-spinner" />Memuat pengguna…</div>
        : loadError ? <div className="user-state user-error-state"><p>{loadError}</p><button type="button" className="user-secondary" onClick={loadUsers}>Coba lagi</button></div>
          : items.length === 0 ? <div className="user-state"><b>Pengguna tidak ditemukan</b><p>Ubah kata pencarian atau tambahkan pengguna baru.</p></div>
            : <div className="user-table-scroll"><table className="user-table"><thead><tr><th>Nama</th><th>Username</th><th>Email</th><th>Role</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td data-label="Nama"><strong>{item.nama}</strong></td><td data-label="Username">{item.username}</td><td data-label="Email">{item.email}</td><td data-label="Role"><span className={`user-role ${item.role}`}>{item.role === 'admin' ? 'Admin' : 'Viewer'}</span></td><td data-label="Status"><span className={`user-status ${item.is_active ? 'active' : 'inactive'}`}>{item.is_active ? 'Aktif' : 'Nonaktif'}</span></td><td data-label="Aksi"><div className="user-actions"><button type="button" className="user-icon-button" aria-label={`Ubah ${item.nama}`} onClick={() => openEdit(item)}><MdEdit aria-hidden="true" /></button>{Number(item.id) !== Number(user.id) && <button type="button" className="user-icon-button danger" aria-label={`Hapus ${item.nama}`} onClick={() => { setDeleteTarget(item); setDeleteError(''); setNotice(null) }} disabled={Boolean(deletingId)}>{deletingId === item.id ? '…' : <MdDelete aria-hidden="true" />}</button>}</div></td></tr>)}</tbody></table></div>}
      {!loading && !loadError && meta.total > 15 && <footer className="user-pagination"><span>Halaman {page} dari {lastPage}</span><div><button type="button" className="user-secondary" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>Sebelumnya</button><button type="button" className="user-secondary" onClick={() => setPage((current) => Math.min(lastPage, current + 1))} disabled={page >= lastPage}>Berikutnya</button></div></footer>}
    </section>
    <DeleteConfirmationDialog
      open={Boolean(deleteTarget)}
      name={deleteTarget ? `pengguna “${deleteTarget.nama}”` : ''}
      description={deleteTarget ? `Username: ${deleteTarget.username}` : ''}
      pending={Boolean(deletingId)}
      error={deleteError}
      onCancel={cancelDelete}
      onConfirm={remove}
    />
  </section>
}
