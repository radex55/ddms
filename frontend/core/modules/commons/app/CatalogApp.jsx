import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { MdClose, MdInventory2, MdLogout, MdPeople } from 'react-icons/md'
import { api, setCsrfToken, setSessionExpiredHandler } from '@app/api/api.js'
import { getDeviceName, getOrCreateDeviceId, isDeviceId } from '@app/helpers/device.js'
import { roleLabel, roleOf } from '@app/helpers/ui.js'
import AppHeader from '@app/modules/commons/header/Header.jsx'
import '@app/theme/AdminApp.css'
import '@app/theme/mobile.css'

const LoginPage = lazy(() => Promise.all([
  import('@app/modules/login/pages/default/style.css'),
  import('@app/modules/login/pages/default/index.jsx'),
]).then(([, page]) => page))
const PeralatanPage = lazy(() => Promise.all([
  import('@app/modules/peralatan/pages/default/style.css'),
  import('@app/modules/peralatan/pages/default/index.jsx'),
]).then(([, page]) => page))
const PenggunaPage = lazy(() => Promise.all([
  import('@app/modules/pengguna/pages/default/style.css'),
  import('@app/modules/pengguna/pages/default/index.jsx'),
]).then(([, page]) => page))

function Toast({ toast, close }) {
  return toast && <div className={`toast ${toast.type || 'success'}`} role="status">
    {toast.message}<button aria-label="Tutup" onClick={close}><MdClose aria-hidden="true" /></button>
  </div>
}

function CatalogApp() {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)
  const [path, setPath] = useState(window.location.pathname)
  const [notice, setNotice] = useState('')
  const [toast, setToast] = useState(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const role = roleOf(user)
  const nav = [
    { id: 'equipment', label: 'Katalog peralatan', icon: <MdInventory2 aria-hidden="true" /> },
    ...(role === 'admin' ? [{ id: 'users', label: 'Pengguna', icon: <MdPeople aria-hidden="true" /> }] : []),
  ]

  const navigate = useCallback((target, replace = false) => {
    if (window.location.pathname !== target) {
      if (replace) window.history.replaceState(null, '', target)
      else window.history.pushState(null, '', target)
    }
    setPath(target)
    setMobileMenuOpen(false)
  }, [])

  const expireSession = useCallback(() => {
    setUser(null)
    setNotice('Sesi telah berakhir. Silakan masuk kembali.')
    navigate('/login', true)
  }, [navigate])

  useEffect(() => {
    setSessionExpiredHandler(expireSession)
    return () => setSessionExpiredHandler(null)
  }, [expireSession])

  useEffect(() => {
    let active = true
    api('/api/session')
      .then((session) => {
        setCsrfToken(session.csrf)
        return session.authenticated ? api('/api/auth/me') : null
      })
      .then((response) => {
        if (!active || !response?.user) return
        const roles = response.user.roles || []
        if (roles.length === 1 && ['admin', 'viewer'].includes(roles[0])) setUser(response.user)
        else setNotice('Akun ini tidak diizinkan menggunakan Frontend katalog.')
      })
      .catch((error) => {
        if (active && error.sessionExpired) setNotice('Sesi telah berakhir. Silakan masuk kembali.')
      })
      .finally(() => active && setReady(true))
    return () => { active = false }
  }, [])

  useEffect(() => {
    const onPopState = () => setPath(window.location.pathname)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    if (!user) return
    const allowedPaths = role === 'admin' ? ['/peralatan', '/pengguna'] : ['/peralatan']
    if (!allowedPaths.includes(path)) navigate('/peralatan', true)
  }, [user, role, path, navigate])

  async function login(credentials) {
    const deviceId = getOrCreateDeviceId()
    if (!isDeviceId(deviceId)) throw new Error('Identitas perangkat tidak valid.')
    const response = await api('/api/auth/login', {
      method: 'POST',
      headers: { 'X-Device-ID': deviceId },
      body: { ...credentials, device_id: deviceId, device_name: getDeviceName() },
    })
    if (!['admin', 'viewer'].includes(roleOf(response.user))) {
      throw new Error('Hanya Admin dan Viewer yang dapat masuk ke Frontend katalog.')
    }
    setCsrfToken(response.csrf)
    setUser(response.user)
    setNotice('')
    navigate('/peralatan', true)
    setToast({ message: response.message || 'Login berhasil.', type: 'success' })
  }

  async function logout() {
    try {
      const response = await api('/api/auth/logout', { method: 'POST', body: {} })
      setCsrfToken(response.csrf)
      setUser(null)
      setNotice('')
      navigate('/login', true)
    } catch (error) {
      setToast({ message: error.message || 'Logout gagal.', type: 'error' })
    }
  }

  if (!ready) return <div className="startup"><div className="spinner" />Memeriksa sesi…</div>
  if (!user) return <Suspense fallback={<div className="startup"><div className="spinner" />Memuat…</div>}>
    <LoginPage onLogin={login} notice={notice} ErrorSummary={({ error }) => error && <div className="alert alert-error" role="alert">{error.message}</div>} />
    <Toast toast={toast} close={() => setToast(null)} />
  </Suspense>

  return <div className="app-shell">
    {mobileMenuOpen && <button type="button" className="sidebar-overlay" aria-label="Tutup navigasi" onClick={() => setMobileMenuOpen(false)} />}
    <aside id="primary-sidebar" className={`sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`}>
      <div className="brand"><div className="brand-mark">K</div><div><b>Katalog Peralatan</b><small>KANTOR</small></div></div>
      <div className="workspace-label">KATALOG</div>
      <nav>{nav.map((item) => <button key={item.id} className={`nav-link ${((item.id === 'users' && path === '/pengguna') || (item.id === 'equipment' && path !== '/pengguna')) ? 'active' : ''}`} type="button" onClick={() => navigate(item.id === 'users' ? '/pengguna' : '/peralatan')}><span className="nav-icon">{item.icon}</span>{item.label}</button>)}</nav>
      <div className="sidebar-bottom">
        <div className="help-card"><i /><div><b>Sistem aktif</b><small>API melalui server BFF</small></div></div>
        <div className="user-mini"><div className="avatar">{(user.nama || 'U')[0]}</div><div className="user-mini-name"><b>{user.nama || user.username}</b><small>{roleLabel[role] || role}</small></div><button title="Keluar" onClick={logout} className="icon-button logout-button"><MdLogout aria-hidden="true" /></button></div>
      </div>
    </aside>
    <main className="main-panel">
      <AppHeader nav={nav} page={path === '/pengguna' ? 'users' : 'equipment'} user={user} mobileMenuOpen={mobileMenuOpen} onMenuToggle={() => setMobileMenuOpen((open) => !open)} />
      <div className="content"><Suspense fallback={<div className="empty-state"><div className="spinner" />Memuat halaman…</div>}>{path === '/pengguna' ? <PenggunaPage user={user} /> : <PeralatanPage user={user} />}</Suspense></div>
    </main>
    <Toast toast={toast} close={() => setToast(null)} />
  </div>
}

export default CatalogApp
