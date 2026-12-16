import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MdAdd, MdDelete, MdEdit, MdRefresh } from 'react-icons/md'
import { api } from '@app/api/api.js'
import './style.css'

const responseData = (response) => response?.data ?? response ?? {}
const responseItems = (response) => {
  const data = responseData(response)
  return Array.isArray(data?.items) ? data.items : []
}
const errorText = (error, field) => {
  const messages = error?.errors?.[field]
  return Array.isArray(messages) ? messages.join(' ') : typeof messages === 'string' ? messages : ''
}

export default function PeralatanPage({ user }) {
  const isAdmin = user?.roles?.includes('admin') === true
  const isGlobalAdmin = isAdmin && user?.perangkat_daerah_id == null
  const [items, setItems] = useState([])
  const [categories, setCategories] = useState([])
  const [departments, setDepartments] = useState([])
  const [supportLoading, setSupportLoading] = useState(true)
  const [supportError, setSupportError] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize] = useState(25)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [notice, setNotice] = useState(null)
  const [form, setForm] = useState(null)
  const [values, setValues] = useState({})
  const [formError, setFormError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const savingRef = useRef(false)
  const listRequestRef = useRef(0)

  const lastPage = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize])
  const categoryDataReady = !supportLoading && categories.length > 0
  const supportingDataReady = categoryDataReady && !supportError && (!isGlobalAdmin || departments.length > 0)
  const formOptionsReady = categoryDataReady && (!(form?.mode === 'create' && isGlobalAdmin) || departments.length > 0)
  const supportingDataMessage = !supportLoading && !supportError
    ? categories.length === 0
      ? 'Kategori belum tersedia. Seed kategori di backend sebelum menambah peralatan.'
      : isGlobalAdmin && departments.length === 0
        ? 'Belum ada perangkat daerah untuk dipilih. Tambahkan data perangkat daerah terlebih dahulu.'
        : ''
    : ''

  const loadItems = useCallback(async () => {
    const requestId = ++listRequestRef.current
    setLoading(true)
    setLoadError('')
    try {
      const response = await api(`/api/peralatan?page=${page}&per_page=${pageSize}`)
      if (requestId !== listRequestRef.current) return
      const data = responseData(response)
      setItems(Array.isArray(data.items) ? data.items : [])
      setTotal(Number(data.meta?.total ?? data.items?.length ?? 0))
    } catch (error) {
      if (requestId === listRequestRef.current) setLoadError(error.message || 'Daftar peralatan gagal dimuat.')
    } finally {
      if (requestId === listRequestRef.current) setLoading(false)
    }
  }, [page, pageSize])

  const loadSupportingData = useCallback(async (signal) => {
    setSupportLoading(true)
    setSupportError('')
    try {
      const [categoryResult, departmentResult] = await Promise.allSettled([
        api('/api/kategori', { signal }),
        ...(isGlobalAdmin ? [api('/api/perangkat-daerah?per_page=100', { signal })] : []),
      ])
      if (signal?.aborted) return

      const failures = []
      if (categoryResult.status === 'fulfilled') {
        setCategories(responseItems(categoryResult.value))
      } else {
        setCategories([])
        failures.push(categoryResult.reason?.message || 'Daftar kategori gagal dimuat.')
      }

      if (isGlobalAdmin) {
        if (departmentResult.status === 'fulfilled') {
          setDepartments(responseItems(departmentResult.value))
        } else {
          setDepartments([])
          failures.push(departmentResult.reason?.message || 'Daftar perangkat daerah gagal dimuat.')
        }
      } else {
        setDepartments([])
      }

      setSupportError(failures.join(' '))
    } finally {
      if (!signal?.aborted) setSupportLoading(false)
    }
  }, [isGlobalAdmin])

  useEffect(() => {
    const controller = new AbortController()
    // This effect synchronizes dropdown data with the active session scope.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadSupportingData(controller.signal)
    return () => controller.abort()
  }, [loadSupportingData])

  useEffect(() => {
    // Request list data when the current page changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadItems()
    return () => { listRequestRef.current += 1 }
  }, [loadItems])

  function openCreate() {
    setForm({ mode: 'create' })
    setValues({ kode: '', nama: '', kategori_id: '', is_active: '1', perangkat_daerah_id: '' })
    setFormError(null)
    setNotice(null)
  }

  function openEdit(item) {
    setForm({ mode: 'edit', item })
    setValues({
      kode: item.kode,
      nama: item.nama,
      kategori_id: String(item.kategori_id ?? item.kategori?.id ?? ''),
      is_active: item.is_active ? '1' : '0',
    })
    setFormError(null)
    setNotice(null)
  }

  async function save(event) {
    event.preventDefault()
    if (savingRef.current || !form) return
    savingRef.current = true
    setSaving(true)
    setFormError(null)
    const body = {
      kode: values.kode?.trim(),
      nama: values.nama?.trim(),
      kategori_id: values.kategori_id ? Number(values.kategori_id) : null,
      is_active: values.is_active === '1',
    }
    if (form.mode === 'create' && isGlobalAdmin) body.perangkat_daerah_id = values.perangkat_daerah_id ? Number(values.perangkat_daerah_id) : null

    try {
      const editing = form.mode === 'edit'
      const response = await api(editing ? `/api/peralatan/${form.item.id}` : '/api/peralatan', {
        method: editing ? 'PUT' : 'POST',
        body,
      })
      setForm(null)
      setNotice({ type: 'success', message: response.message || (editing ? 'Peralatan berhasil diperbarui.' : 'Peralatan berhasil ditambahkan.') })
      await loadItems()
    } catch (error) {
      setFormError(error)
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  async function remove(item) {
    if (!window.confirm(`Hapus peralatan “${item.nama}” (${item.kode})?`)) return
    setDeletingId(item.id)
    setNotice(null)
    try {
      const response = await api(`/api/peralatan/${item.id}`, { method: 'DELETE' })
      setNotice({ type: 'success', message: response.message || 'Peralatan berhasil dihapus.' })
      if (items.length === 1 && page > 1) setPage((current) => current - 1)
      else await loadItems()
    } catch (error) {
      setNotice({ type: 'error', message: error.message || 'Peralatan gagal dihapus.' })
    } finally {
      setDeletingId(null)
    }
  }

  return <section className="equipment-page">
    <header className="equipment-heading">
      <div>
        <p className="equipment-eyebrow">INVENTARIS</p>
        <h1>Katalog Peralatan</h1>
        <p className="equipment-subtitle">{isGlobalAdmin ? 'Lihat dan kelola inventaris seluruh perangkat daerah.' : 'Daftar peralatan kantor pada perangkat daerah Anda.'}</p>
      </div>
      {isAdmin && <button type="button" className="equipment-primary" onClick={openCreate} disabled={!supportingDataReady} title={!supportingDataReady ? 'Data kategori/perangkat daerah belum siap.' : undefined}><MdAdd aria-hidden="true" /> Tambah peralatan</button>}
    </header>

    {notice && <div className={`equipment-notice ${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>{notice.message}</div>}
    {supportError && <div className="equipment-notice error equipment-support-notice" role="alert"><span>{supportError}</span><button type="button" className="equipment-secondary" onClick={() => loadSupportingData()} disabled={supportLoading}>{supportLoading ? 'Memuat…' : 'Coba lagi'}</button></div>}
    {supportingDataMessage && <div className="equipment-notice error equipment-support-notice" role="status"><span>{supportingDataMessage}</span><button type="button" className="equipment-secondary" onClick={() => loadSupportingData()} disabled={supportLoading}>Muat ulang opsi</button></div>}

    {form && <section className="equipment-form-card" aria-labelledby="equipment-form-title">
      <div className="equipment-form-heading">
        <div><p className="equipment-eyebrow">FORM PERALATAN</p><h2 id="equipment-form-title">{form.mode === 'edit' ? 'Ubah peralatan' : 'Tambah peralatan'}</h2></div>
        <button type="button" className="equipment-text-button" onClick={() => setForm(null)} disabled={saving}>Batal</button>
      </div>
      {formError && <div className="equipment-notice error" role="alert"><b>{formError.message}</b>{Object.entries(formError.errors || {}).length > 0 && <ul>{Object.entries(formError.errors).map(([field, messages]) => <li key={field}>{Array.isArray(messages) ? messages.join(' ') : messages}</li>)}</ul>}</div>}
      <form className="equipment-form" onSubmit={save}>
        <label>Kode peralatan<input name="kode" required maxLength={50} value={values.kode ?? ''} onChange={(event) => setValues((current) => ({ ...current, kode: event.target.value }))} aria-invalid={Boolean(errorText(formError, 'kode'))} /></label>
        {errorText(formError, 'kode') && <span className="equipment-field-error">{errorText(formError, 'kode')}</span>}
        <label>Nama peralatan<input name="nama" required maxLength={150} value={values.nama ?? ''} onChange={(event) => setValues((current) => ({ ...current, nama: event.target.value }))} aria-invalid={Boolean(errorText(formError, 'nama'))} /></label>
        {errorText(formError, 'nama') && <span className="equipment-field-error">{errorText(formError, 'nama')}</span>}
        <label>Kategori<select name="kategori_id" required value={values.kategori_id ?? ''} onChange={(event) => setValues((current) => ({ ...current, kategori_id: event.target.value }))} aria-invalid={Boolean(errorText(formError, 'kategori_id'))}><option value="">Pilih kategori</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.nama}</option>)}</select></label>
        {errorText(formError, 'kategori_id') && <span className="equipment-field-error">{errorText(formError, 'kategori_id')}</span>}
        {form.mode === 'create' && isGlobalAdmin && <label>Perangkat daerah<select name="perangkat_daerah_id" required value={values.perangkat_daerah_id ?? ''} onChange={(event) => setValues((current) => ({ ...current, perangkat_daerah_id: event.target.value }))} aria-invalid={Boolean(errorText(formError, 'perangkat_daerah_id'))}><option value="">Pilih perangkat daerah</option>{departments.map((department) => <option key={department.id} value={department.id}>{department.nama}</option>)}</select></label>}
        {errorText(formError, 'perangkat_daerah_id') && <span className="equipment-field-error">{errorText(formError, 'perangkat_daerah_id')}</span>}
        <label>Status<select name="is_active" value={values.is_active ?? '1'} onChange={(event) => setValues((current) => ({ ...current, is_active: event.target.value }))}><option value="1">Aktif</option><option value="0">Nonaktif</option></select></label>
        <div className="equipment-form-actions"><button type="button" className="equipment-secondary" onClick={() => setForm(null)} disabled={saving}>Batal</button><button type="submit" className="equipment-primary" disabled={saving || !formOptionsReady}>{saving ? 'Menyimpan…' : 'Simpan'}</button></div>
      </form>
    </section>}

    <section className="equipment-table-card" aria-label="Daftar peralatan">
      <div className="equipment-table-toolbar"><div><h2>Daftar peralatan</h2><span>{total} item</span></div><button type="button" className="equipment-icon-button" aria-label="Muat ulang daftar" onClick={loadItems} disabled={loading}><MdRefresh aria-hidden="true" /></button></div>
      {loading ? <div className="equipment-state"><span className="equipment-spinner" />Memuat peralatan…</div>
        : loadError ? <div className="equipment-state equipment-error-state"><p>{loadError}</p><button type="button" className="equipment-secondary" onClick={loadItems}>Coba lagi</button></div>
          : items.length === 0 ? <div className="equipment-state"><div className="equipment-empty-mark">□</div><b>Belum ada peralatan</b><p>Peralatan yang tersedia akan muncul di sini.</p></div>
            : <div className="equipment-table-scroll"><table className="equipment-table"><thead><tr><th>Nomor</th><th>Kode</th><th>Nama peralatan</th><th>Kategori</th>{isGlobalAdmin && <th>Perangkat daerah</th>}<th>Status</th>{isAdmin && <th>Aksi</th>}</tr></thead><tbody>{items.map((item, index) => <tr key={item.id}><td data-label="Nomor">{(page - 1) * pageSize + index + 1}</td><td data-label="Kode"><strong>{item.kode}</strong></td><td data-label="Nama peralatan">{item.nama}</td><td data-label="Kategori">{item.kategori?.nama || '—'}</td>{isGlobalAdmin && <td data-label="Perangkat daerah">{item.perangkat_daerah?.nama || '—'}</td>}<td data-label="Status"><span className={`equipment-status ${item.is_active ? 'active' : 'inactive'}`}><i />{item.is_active ? 'Aktif' : 'Nonaktif'}</span></td>{isAdmin && <td data-label="Aksi"><div className="equipment-actions"><button type="button" className="equipment-icon-button" aria-label={`Ubah ${item.nama}`} onClick={() => openEdit(item)} disabled={!categoryDataReady}><MdEdit aria-hidden="true" /></button><button type="button" className="equipment-icon-button danger" aria-label={`Hapus ${item.nama}`} onClick={() => remove(item)} disabled={deletingId === item.id}>{deletingId === item.id ? '…' : <MdDelete aria-hidden="true" />}</button></div></td>}</tr>)}</tbody></table></div>}
      {!loading && !loadError && total > pageSize && <footer className="equipment-pagination"><span>Halaman {page} dari {lastPage}</span><div><button type="button" className="equipment-secondary" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>Sebelumnya</button><button type="button" className="equipment-secondary" onClick={() => setPage((current) => Math.min(lastPage, current + 1))} disabled={page >= lastPage}>Berikutnya</button></div></footer>}
    </section>
  </section>
}
