import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { soldiersApi } from '../api'
import type { Soldier, WeaponType } from '../api/types'
import Modal from '../components/Modal'

const WEAPON_LABELS: Record<WeaponType, string> = {
  pistol: 'Пістолет',
  rifle:  'Автомат',
  sniper: 'Снайперська',
}

const EMPTY: Omit<Soldier, 'id' | 'is_active' | 'created_at'> = {
  last_name: '', first_name: '', patronymic: '',
  military_id: '', unit: '', weapon_type: 'rifle',
}

export default function SoldiersPage() {
  const [soldiers, setSoldiers] = useState<Soldier[]>([])
  const [total,    setTotal]    = useState(0)
  const [page,     setPage]     = useState(1)
  const [search,   setSearch]   = useState('')
  const [unit,     setUnit]     = useState('')
  const [weapon,   setWeapon]   = useState('')
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')

  const [modal, setModal] = useState<'create' | 'edit' | null>(null)
  const [editing, setEditing] = useState<Soldier | null>(null)
  const [form, setForm] = useState({ ...EMPTY })
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const LIMIT = 20

  const load = async (p = page) => {
    setLoading(true)
    setError('')
    try {
      const { data } = await soldiersApi.list({
        search: search || undefined,
        unit:   unit   || undefined,
        weapon_type: weapon || undefined,
        page: p, limit: LIMIT,
      })
      setSoldiers(data.items)
      setTotal(data.total)
    } catch {
      setError('Не вдалося завантажити список')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load(1); setPage(1) }, [search, unit, weapon]) // eslint-disable-line
  useEffect(() => { load(page) }, [page]) // eslint-disable-line

  const openCreate = () => {
    setForm({ ...EMPTY })
    setFormError('')
    setModal('create')
  }

  const openEdit = (s: Soldier) => {
    setEditing(s)
    setForm({
      last_name: s.last_name, first_name: s.first_name,
      patronymic: s.patronymic ?? '', military_id: s.military_id ?? '',
      unit: s.unit, weapon_type: s.weapon_type,
    })
    setFormError('')
    setModal('edit')
  }

  const handleSave = async () => {
    setSaving(true)
    setFormError('')
    try {
      if (modal === 'create') {
        await soldiersApi.create(form)
      } else if (editing) {
        await soldiersApi.update(editing.id, form)
      }
      setModal(null)
      load(1); setPage(1)
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setFormError(msg ?? 'Помилка збереження')
    } finally {
      setSaving(false)
    }
  }

  const handleDeactivate = async (s: Soldier) => {
    if (!confirm(`Деактивувати ${s.last_name} ${s.first_name}?`)) return
    await soldiersApi.deactivate(s.id)
    load(page)
  }

  const pages = Math.ceil(total / LIMIT)

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-semibold text-mundyr">Солдати</h1>
        <button
          onClick={openCreate}
          className="bg-zoloto hover:bg-zoloto/90 text-white text-sm font-medium
                     px-4 py-2 rounded transition-colors"
        >
          + Додати
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-4 flex-wrap">
        <input
          type="text"
          placeholder="Пошук за прізвищем…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="border border-gray-300 rounded px-3 py-1.5 text-sm w-56
                     focus:outline-none focus:border-zoloto"
        />
        <input
          type="text"
          placeholder="Підрозділ…"
          value={unit}
          onChange={e => setUnit(e.target.value)}
          className="border border-gray-300 rounded px-3 py-1.5 text-sm w-44
                     focus:outline-none focus:border-zoloto"
        />
        <select
          value={weapon}
          onChange={e => setWeapon(e.target.value)}
          className="border border-gray-300 rounded px-3 py-1.5 text-sm
                     focus:outline-none focus:border-zoloto"
        >
          <option value="">Усі види зброї</option>
          <option value="rifle">Автомат</option>
          <option value="pistol">Пістолет</option>
          <option value="sniper">Снайперська</option>
        </select>
      </div>

      {error && <p className="text-red-600 text-sm mb-3">{error}</p>}

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-hrozove-nebo text-white">
              <th className="text-left px-4 py-2.5 font-medium">ПІБ</th>
              <th className="text-left px-4 py-2.5 font-medium">Таб. №</th>
              <th className="text-left px-4 py-2.5 font-medium">Підрозділ</th>
              <th className="text-left px-4 py-2.5 font-medium">Зброя</th>
              <th className="text-left px-4 py-2.5 font-medium">Статус</th>
              <th className="px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && (
              <tr><td colSpan={6} className="text-center py-8 text-stal">Завантаження…</td></tr>
            )}
            {!loading && soldiers.length === 0 && (
              <tr><td colSpan={6} className="text-center py-8 text-stal">Нічого не знайдено</td></tr>
            )}
            {soldiers.map(s => (
              <tr key={s.id} className="hover:bg-gray-50">
                <td className="px-4 py-2.5">
                  <Link
                    to={`/soldiers/${s.id}`}
                    className="font-medium text-hrozove-nebo hover:underline"
                  >
                    {s.last_name} {s.first_name} {s.patronymic ?? ''}
                  </Link>
                </td>
                <td className="px-4 py-2.5 text-stal">{s.military_id ?? '—'}</td>
                <td className="px-4 py-2.5">{s.unit}</td>
                <td className="px-4 py-2.5">{WEAPON_LABELS[s.weapon_type]}</td>
                <td className="px-4 py-2.5">
                  {s.is_active
                    ? <span className="text-green-700 text-xs">Активний</span>
                    : <span className="text-stal text-xs">Деактивований</span>
                  }
                </td>
                <td className="px-4 py-2.5 text-right space-x-3">
                  <button
                    onClick={() => openEdit(s)}
                    className="text-xs text-hrozove-nebo hover:underline"
                  >
                    Редагувати
                  </button>
                  {s.is_active && (
                    <button
                      onClick={() => handleDeactivate(s)}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Деактивувати
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex items-center gap-2 mt-4 text-sm">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1 border rounded disabled:opacity-40 hover:bg-gray-100"
          >
            ←
          </button>
          <span className="text-stal">{page} / {pages}</span>
          <button
            onClick={() => setPage(p => Math.min(pages, p + 1))}
            disabled={page === pages}
            className="px-3 py-1 border rounded disabled:opacity-40 hover:bg-gray-100"
          >
            →
          </button>
          <span className="text-stal ml-2">Всього: {total}</span>
        </div>
      )}

      {/* Modal */}
      {modal && (
        <Modal
          title={modal === 'create' ? 'Новий солдат' : 'Редагувати солдата'}
          onClose={() => setModal(null)}
        >
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Прізвище *">
                <input value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))}
                  className={input} required />
              </Field>
              <Field label="Ім'я *">
                <input value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))}
                  className={input} required />
              </Field>
            </div>
            <Field label="По батькові">
              <input value={form.patronymic} onChange={e => setForm(f => ({ ...f, patronymic: e.target.value }))}
                className={input} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Табельний №">
                <input value={form.military_id} onChange={e => setForm(f => ({ ...f, military_id: e.target.value }))}
                  className={input} />
              </Field>
              <Field label="Підрозділ *">
                <input value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}
                  className={input} required />
              </Field>
            </div>
            <Field label="Вид зброї *">
              <select value={form.weapon_type}
                onChange={e => setForm(f => ({ ...f, weapon_type: e.target.value as WeaponType }))}
                className={input}
              >
                <option value="rifle">Автомат</option>
                <option value="pistol">Пістолет</option>
                <option value="sniper">Снайперська</option>
              </select>
            </Field>

            {formError && <p className="text-red-600 text-sm">{formError}</p>}

            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setModal(null)}
                className="px-4 py-2 text-sm border rounded hover:bg-gray-50">
                Скасувати
              </button>
              <button onClick={handleSave} disabled={saving}
                className="px-4 py-2 text-sm bg-zoloto text-white rounded hover:bg-zoloto/90 disabled:opacity-50">
                {saving ? 'Збереження…' : 'Зберегти'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-mundyr mb-1">{label}</label>
      {children}
    </div>
  )
}

const input = 'w-full border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:border-zoloto'
