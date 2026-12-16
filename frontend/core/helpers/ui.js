export const roleLabel = { admin: 'Admin', developer: 'Developer', viewer: 'Viewer' }
export const roleOf = (user) => (user?.roles?.[0] || '').toLowerCase()
export const fieldLabel = (key) => ({ kode: 'Kode', nama: 'Nama', kategori_id: 'Kategori', is_active: 'Status' }[key] || key.replaceAll('_', ' '))
