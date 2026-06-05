import { useEffect, useState } from 'react'
import { usersApi } from '../api'
import type { User, UserRole } from '../api/types'
import Modal from '../components/Modal'
import { useAuth } from '../context/AuthContext'

const ROLE_LABELS: Record<UserRole, string> = {
  admin:      'Адміністратор',
  instructor: 'Інструктор',
}

const EMPTY_CREATE = { username: '', full_name: '', password: '', role: 'instructor' as UserRole }

const input = 'w-full border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:border-zoloto'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-mundyr mb-1">{label}</label>
      {children}
    </div>
  )
}

export default function UsersPage() {
  const { user: me } = useAuth()

  const [users,   setUsers]   = useState<User[]>([])
  const [total,   setTotal]   = useState(0)
  const [page,    setPage]    = useState(1)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')

  // create / edit modal
  const [modal,     setModal]     = useState<'create' | 'edit' | null>(null)
  const [editing,   setEditing]   = useState<User | null>(null)
  const [createForm, setCreateForm] = useState({ ...EMPTY_CREATE })
  const [editForm,  setEditForm]  = useState({ full_name: '', role: 'instructor' as UserRole, is_active: true })
  const [saving,    setSaving]    = useState(false)
  const [formError, setFormError] = useState('')

  // change password modal
  const [pwModal,   setPwModal]   = useState<User | null>(null)
  const [newPw,     setNewPw]     = useState('')
  const [pwSaving,  setPwSaving]  = useState(false)
  const [pwError,   setPwError]   = useState('')

  const LIMIT = 20

  const load = async (p = page) => {
    setLoading(true); setError('')
    try {
      const { data } = await usersApi.list({ page: p, limit: LIMIT })
      setUsers(data.items); setTotal(data.total)
    } catch { setError('Не вдалося завантажити список') }
    finally { setLoading(false) }
  }

  useEffect(() => { load(page) }, [page]) // eslint-disable-line

  const openCreate = () => {
    setCreateForm({ ...EMPTY_CREATE }); setFormError(''); setModal('create')
  }

  const openEdit = (u: User) => {
    setEditing(u)
    setEditForm({ full_name: u.full_name, role: u.role, is_active: u.is_active })
    setFormError(''); setModal('edit')
  }

  const handleSave = async () => {
    setSaving(true); setFormError('')
    try {
      if (modal === 'create') {
        await usersApi.create(createForm)
      } else if (editing) {
        await usersApi.update(editing.id, editForm)
      }
      setModal(null); load(1); setPage(1)
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setFormError(msg ?? 'Помилка збереження')
    } finally { setSaving(false) }
  }

  const openChangePw = (u: User) => { setPwModal(u); setNewPw(''); setPwError('') }

  const handleChangePw = async () => {
    if (!pwModal) return
    setPwSaving(true); setPwError('')
    try {
      await usersApi.changePassword(pwModal.id, newPw)
      setPwModal(null)
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setPwError(msg ?? 'Помилка зміни пароля')
    } finally { setPwSaving(false) }
  }

  const pages = Math.ceil(total / LIMIT)

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-semibold text-mundyr">Користувачі</h1>
        <button
          onClick={openCreate}
          className="bg-zoloto hover:bg-zoloto/90 text-white text-sm font-medium
                     px-4 py-2 rounded transition-colors"
        >
          + Додати
        </button>
      </div>

      {error && <p className="text-red-600 text-sm mb-3">{error}</p>}

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-hrozove-nebo text-white">
              <th className="text-left px-4 py-2.5 font-medium">Логін</th>
              <th className="text-left px-4 py-2.5 font-medium">ПІБ</th>
              <th className="text-left px-4 py-2.5 font-medium">Роль</th>
              <th className="text-left px-4 py-2.5 font-medium">Статус</th>
              <th className="text-left px-4 py-2.5 font-medium">Дата створення</th>
              <th className="px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && (
              <tr><td colSpan={6} className="text-center py-8 text-stal">Завантаження…</td></tr>
            )}
            {!loading && users.length === 0 && (
              <tr><td colSpan={6} className="text-center py-8 text-stal">Нічого не знайдено</td></tr>
            )}
            {users.map(u => (
              <tr key={u.id} className={`hover:bg-gray-50 ${!u.is_active ? 'opacity-50' : ''}`}>
                <td className="px-4 py-2.5 font-mono text-xs">
                  {u.username}
                  {u.id === me?.id && (
                    <span className="ml-2 text-xs text-zoloto font-sans">(я)</span>
                  )}
                </td>
                <td className="px-4 py-2.5 font-medium">{u.full_name}</td>
                <td className="px-4 py-2.5">
                  <span className={`text-xs px-2 py-0.5 rounded font-medium ${
                    u.role === 'admin'
                      ? 'bg-mundyr/10 text-mundyr'
                      : 'bg-gray-100 text-stal'
                  }`}>
                    {ROLE_LABELS[u.role]}
                  </span>
                </td>
                <td className="px-4 py-2.5">
                  {u.is_active
                    ? <span className="text-green-700 text-xs">Активний</span>
                    : <span className="text-stal text-xs">Деактивований</span>
                  }
                </td>
                <td className="px-4 py-2.5 text-stal text-xs">
                  {new Date(u.created_at).toLocaleDateString('uk-UA')}
                </td>
                <td className="px-4 py-2.5 text-right space-x-3">
                  <button
                    onClick={() => openEdit(u)}
                    className="text-xs text-hrozove-nebo hover:underline"
                  >
                    Редагувати
                  </button>
                  <button
                    onClick={() => openChangePw(u)}
                    className="text-xs text-stal hover:text-mundyr hover:underline"
                  >
                    Пароль
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center gap-2 mt-4 text-sm">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
            className="px-3 py-1 border rounded disabled:opacity-40 hover:bg-gray-100">←</button>
          <span className="text-stal">{page} / {pages}</span>
          <button onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages}
            className="px-3 py-1 border rounded disabled:opacity-40 hover:bg-gray-100">→</button>
          <span className="text-stal ml-2">Всього: {total}</span>
        </div>
      )}

      {/* ── Create modal ─────────────────────────────────────────── */}
      {modal === 'create' && (
        <Modal title="Новий користувач" onClose={() => setModal(null)}>
          <div className="space-y-3">
            <Field label="Логін *">
              <input
                value={createForm.username}
                onChange={e => setCreateForm(f => ({ ...f, username: e.target.value }))}
                className={input}
                autoComplete="off"
                placeholder="мін. 3 символи"
              />
            </Field>
            <Field label="ПІБ *">
              <input
                value={createForm.full_name}
                onChange={e => setCreateForm(f => ({ ...f, full_name: e.target.value }))}
                className={input}
              />
            </Field>
            <Field label="Пароль *">
              <input
                type="password"
                value={createForm.password}
                onChange={e => setCreateForm(f => ({ ...f, password: e.target.value }))}
                className={input}
                autoComplete="new-password"
                placeholder="мін. 6 символів"
              />
            </Field>
            <Field label="Роль *">
              <select
                value={createForm.role}
                onChange={e => setCreateForm(f => ({ ...f, role: e.target.value as UserRole }))}
                className={input}
              >
                <option value="instructor">Інструктор</option>
                <option value="admin">Адміністратор</option>
              </select>
            </Field>
            {formError && <p className="text-red-600 text-sm">{formError}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setModal(null)}
                className="px-4 py-2 text-sm border rounded hover:bg-gray-50">Скасувати</button>
              <button onClick={handleSave} disabled={saving}
                className="px-4 py-2 text-sm bg-zoloto text-white rounded hover:bg-zoloto/90 disabled:opacity-50">
                {saving ? 'Збереження…' : 'Створити'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Edit modal ───────────────────────────────────────────── */}
      {modal === 'edit' && editing && (
        <Modal title={`Редагувати: ${editing.username}`} onClose={() => setModal(null)}>
          <div className="space-y-3">
            <Field label="ПІБ *">
              <input
                value={editForm.full_name}
                onChange={e => setEditForm(f => ({ ...f, full_name: e.target.value }))}
                className={input}
              />
            </Field>
            <Field label="Роль *">
              <select
                value={editForm.role}
                onChange={e => setEditForm(f => ({ ...f, role: e.target.value as UserRole }))}
                className={input}
                disabled={editing.id === me?.id}
              >
                <option value="instructor">Інструктор</option>
                <option value="admin">Адміністратор</option>
              </select>
              {editing.id === me?.id && (
                <p className="text-xs text-stal mt-1">Не можна змінити роль власного акаунта.</p>
              )}
            </Field>
            <Field label="Статус">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editForm.is_active}
                  onChange={e => setEditForm(f => ({ ...f, is_active: e.target.checked }))}
                  disabled={editing.id === me?.id}
                  className="w-4 h-4"
                />
                <span className="text-sm">Активний</span>
              </label>
              {editing.id === me?.id && (
                <p className="text-xs text-stal mt-1">Не можна деактивувати власний акаунт.</p>
              )}
            </Field>
            {formError && <p className="text-red-600 text-sm">{formError}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setModal(null)}
                className="px-4 py-2 text-sm border rounded hover:bg-gray-50">Скасувати</button>
              <button onClick={handleSave} disabled={saving}
                className="px-4 py-2 text-sm bg-zoloto text-white rounded hover:bg-zoloto/90 disabled:opacity-50">
                {saving ? 'Збереження…' : 'Зберегти'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Change password modal ────────────────────────────────── */}
      {pwModal && (
        <Modal title={`Зміна пароля: ${pwModal.username}`} onClose={() => setPwModal(null)}>
          <div className="space-y-3">
            <Field label="Новий пароль *">
              <input
                type="password"
                value={newPw}
                onChange={e => setNewPw(e.target.value)}
                className={input}
                autoComplete="new-password"
                placeholder="мін. 6 символів"
              />
            </Field>
            {pwError && <p className="text-red-600 text-sm">{pwError}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setPwModal(null)}
                className="px-4 py-2 text-sm border rounded hover:bg-gray-50">Скасувати</button>
              <button
                onClick={handleChangePw}
                disabled={pwSaving || newPw.length < 6}
                className="px-4 py-2 text-sm bg-zoloto text-white rounded hover:bg-zoloto/90 disabled:opacity-50"
              >
                {pwSaving ? 'Збереження…' : 'Змінити пароль'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
