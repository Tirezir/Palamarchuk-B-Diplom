import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { sessionsApi, exercisesApi } from '../api'
import type { ShootingSession, Exercise } from '../api/types'
import Modal from '../components/Modal'

export default function SessionsPage() {
  const [sessions,  setSessions]  = useState<ShootingSession[]>([])
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [total,     setTotal]     = useState(0)
  const [page,      setPage]      = useState(1)
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState('')

  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({
    exercise_id: '', session_date: new Date().toISOString().slice(0, 10),
    location: '', notes: '',
  })
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const LIMIT = 20

  const load = async (p = page) => {
    setLoading(true); setError('')
    try {
      const { data } = await sessionsApi.list({ page: p, limit: LIMIT })
      setSessions(data.items)
      setTotal(data.total)
    } catch { setError('Не вдалося завантажити сесії') }
    finally { setLoading(false) }
  }

  useEffect(() => { load(page) }, [page]) // eslint-disable-line

  useEffect(() => {
    exercisesApi.list({ is_active: true }).then(r => {
      setExercises(r.data)
      if (r.data.length > 0) setForm(f => ({ ...f, exercise_id: r.data[0].id }))
    })
  }, [])

  const openCreate = () => {
    setFormError('')
    setForm({
      exercise_id: exercises[0]?.id ?? '',
      session_date: new Date().toISOString().slice(0, 10),
      location: '', notes: '',
    })
    setModal(true)
  }

  const handleSave = async () => {
    setSaving(true); setFormError('')
    try {
      await sessionsApi.create({
        exercise_id: form.exercise_id,
        session_date: form.session_date,
        location: form.location || undefined,
        notes: form.notes || undefined,
      })
      setModal(false)
      load(1); setPage(1)
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setFormError(msg ?? 'Помилка створення')
    } finally { setSaving(false) }
  }

  const pages = Math.ceil(total / LIMIT)

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-semibold text-mundyr">Стрілецькі сесії</h1>
        <button onClick={openCreate}
          className="bg-zoloto hover:bg-zoloto/90 text-white text-sm font-medium px-4 py-2 rounded transition-colors">
          + Нова сесія
        </button>
      </div>

      {error && <p className="text-red-600 text-sm mb-3">{error}</p>}

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-hrozove-nebo text-white">
              <th className="text-left px-4 py-2.5 font-medium">Дата</th>
              <th className="text-left px-4 py-2.5 font-medium">Вправа</th>
              <th className="text-left px-4 py-2.5 font-medium">Місце</th>
              <th className="text-left px-4 py-2.5 font-medium">Статус</th>
              <th className="text-left px-4 py-2.5 font-medium">Результатів</th>
              <th className="px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && (
              <tr><td colSpan={6} className="text-center py-8 text-stal">Завантаження…</td></tr>
            )}
            {!loading && sessions.length === 0 && (
              <tr><td colSpan={6} className="text-center py-8 text-stal">Сесій поки немає</td></tr>
            )}
            {sessions.map(s => (
              <tr key={s.id} className="hover:bg-gray-50">
                <td className="px-4 py-2.5 font-medium">{s.session_date}</td>
                <td className="px-4 py-2.5">
                  <span className="font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded mr-1">
                    {s.exercise?.code}
                  </span>
                  {s.exercise?.name}
                </td>
                <td className="px-4 py-2.5 text-stal">{s.location ?? '—'}</td>
                <td className="px-4 py-2.5">
                  {s.status === 'open'
                    ? <span className="text-green-700 text-xs font-medium">Відкрита</span>
                    : <span className="text-stal text-xs">Закрита</span>
                  }
                </td>
                <td className="px-4 py-2.5 text-stal">{s.results?.length ?? 0}</td>
                <td className="px-4 py-2.5 text-right">
                  <Link to={`/sessions/${s.id}`}
                    className="text-xs text-hrozove-nebo hover:underline font-medium">
                    Відкрити →
                  </Link>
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
        </div>
      )}

      {modal && (
        <Modal title="Нова сесія" onClose={() => setModal(false)}>
          <div className="space-y-3">
            <Field label="Вправа *">
              <select value={form.exercise_id}
                onChange={e => setForm(f => ({ ...f, exercise_id: e.target.value }))} className={inp}>
                {exercises.map(ex => (
                  <option key={ex.id} value={ex.id}>{ex.code} — {ex.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Дата *">
              <input type="date" value={form.session_date}
                onChange={e => setForm(f => ({ ...f, session_date: e.target.value }))} className={inp} />
            </Field>
            <Field label="Місце проведення">
              <input value={form.location}
                onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                placeholder="Полігон, тир тощо" className={inp} />
            </Field>
            <Field label="Примітки">
              <textarea value={form.notes} rows={2}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                className={`${inp} resize-none`} />
            </Field>

            {formError && <p className="text-red-600 text-sm">{formError}</p>}

            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setModal(false)}
                className="px-4 py-2 text-sm border rounded hover:bg-gray-50">Скасувати</button>
              <button onClick={handleSave} disabled={saving}
                className="px-4 py-2 text-sm bg-zoloto text-white rounded hover:bg-zoloto/90 disabled:opacity-50">
                {saving ? 'Створення…' : 'Створити'}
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

const inp = 'w-full border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:border-zoloto'
