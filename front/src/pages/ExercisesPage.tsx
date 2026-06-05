import { useEffect, useState } from 'react'
import { exercisesApi, weaponsApi, targetsApi } from '../api'
import type { Exercise, ExerciseType, Weapon, Target, WeaponType } from '../api/types'
import Modal from '../components/Modal'
import { useAuth } from '../context/AuthContext'

const TYPE_LABELS: Record<ExerciseType, string> = { VPS: 'ВПС', VNS: 'ВНС', VKS: 'ВКС' }
const WEAPON_LABELS: Record<WeaponType, string> = { pistol: 'Пістолет', rifle: 'Автомат', sniper: 'Снайперська' }

const TABS = ['Основне', 'Інструкція', 'Техніка безпеки'] as const
type Tab = typeof TABS[number]

const inp = 'w-full border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:border-zoloto'
const ta = `${inp} resize-none`

const EMPTY_FORM = {
  code: '', name: '', exercise_type: 'VPS' as ExerciseType,
  weapon_type: 'rifle' as WeaponType,
  total_shots: 3, max_score: 10,
  grade_excellent: 10, grade_good: 8, grade_satisfactory: 7,
  description: '',
  weapon_id: '' as string,
  target_id: '' as string,
  instructions: '',
  safety_rules: '',
  distance_m: '' as string | number,
  time_limit_seconds: '' as string | number,
  is_active: true,
}

export default function ExercisesPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const [exercises, setExercises] = useState<Exercise[]>([])
  const [weapons, setWeapons]     = useState<Weapon[]>([])
  const [targets, setTargets]     = useState<Target[]>([])
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState('')

  const [modal,     setModal]     = useState<'view' | 'create' | 'edit' | null>(null)
  const [editing,   setEditing]   = useState<Exercise | null>(null)
  const [activeTab, setActiveTab] = useState<Tab>('Основне')
  const [form,      setForm]      = useState({ ...EMPTY_FORM })
  const [saving,    setSaving]    = useState(false)
  const [formError, setFormError] = useState('')

  const load = async () => {
    setLoading(true); setError('')
    try {
      const [exRes, wpRes, tgRes] = await Promise.all([
        exercisesApi.list(),
        weaponsApi.list({ is_active: true }),
        targetsApi.list({ is_active: true }),
      ])
      setExercises(exRes.data)
      setWeapons(wpRes.data)
      setTargets(tgRes.data)
    } catch { setError('Не вдалося завантажити дані') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const openView = (ex: Exercise) => {
    setEditing(ex); setActiveTab('Основне'); setModal('view')
  }
  const openCreate = () => {
    setForm({ ...EMPTY_FORM }); setFormError(''); setModal('create')
  }
  const openEdit = (ex: Exercise, e?: React.MouseEvent) => {
    e?.stopPropagation()
    setEditing(ex)
    setForm({
      code: ex.code, name: ex.name, exercise_type: ex.exercise_type,
      weapon_type: ex.weapon_type, total_shots: ex.total_shots,
      max_score: ex.max_score, grade_excellent: ex.grade_excellent,
      grade_good: ex.grade_good, grade_satisfactory: ex.grade_satisfactory,
      description: ex.description ?? '',
      weapon_id: ex.weapon_id ?? '',
      target_id: ex.target_id ?? '',
      instructions: ex.instructions ?? '',
      safety_rules: ex.safety_rules ?? '',
      distance_m: ex.distance_m ?? '',
      time_limit_seconds: ex.time_limit_seconds ?? '',
      is_active: ex.is_active,
    })
    setFormError(''); setModal('edit')
  }

  const handleSave = async () => {
    setSaving(true); setFormError('')
    try {
      const payload = {
        ...form,
        weapon_id:          form.weapon_id || undefined,
        target_id:          form.target_id || undefined,
        description:        (form.description as string) || undefined,
        instructions:       (form.instructions as string) || undefined,
        safety_rules:       (form.safety_rules as string) || undefined,
        distance_m:         form.distance_m !== '' ? Number(form.distance_m) : undefined,
        time_limit_seconds: form.time_limit_seconds !== '' ? Number(form.time_limit_seconds) : undefined,
      }
      if (modal === 'create') await exercisesApi.create(payload as Exercise)
      else if (editing) await exercisesApi.update(editing.id, payload)
      setModal(null); load()
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setFormError(msg ?? 'Помилка збереження')
    } finally { setSaving(false) }
  }

  const num = (val: string) => parseInt(val, 10) || 0

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-semibold text-mundyr">Вправи зі стрільби</h1>
        {isAdmin && (
          <button onClick={openCreate}
            className="bg-zoloto hover:bg-zoloto/90 text-white text-sm font-medium px-4 py-2 rounded transition-colors">
            + Додати
          </button>
        )}
      </div>

      {error && <p className="text-red-600 text-sm mb-3">{error}</p>}

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-hrozove-nebo text-white">
              <th className="text-left px-4 py-2.5 font-medium w-20">Код</th>
              <th className="text-left px-4 py-2.5 font-medium">Назва</th>
              <th className="text-left px-4 py-2.5 font-medium w-16">Тип</th>
              <th className="text-left px-4 py-2.5 font-medium w-32">Зброя</th>
              <th className="text-left px-4 py-2.5 font-medium w-28">Мішень</th>
              <th className="text-center px-4 py-2.5 font-medium w-20">Дист.</th>
              <th className="text-center px-4 py-2.5 font-medium w-16">Пост.</th>
              <th className="text-center px-4 py-2.5 font-medium w-16">Макс.</th>
              <th className="text-center px-4 py-2.5 font-medium w-36">Відм./Добр./Задов.</th>
              <th className="px-4 py-2.5 w-20"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && (
              <tr><td colSpan={10} className="text-center py-8 text-stal">Завантаження…</td></tr>
            )}
            {!loading && exercises.map(ex => (
              <tr key={ex.id}
                className={`hover:bg-gray-50 cursor-pointer ${!ex.is_active ? 'opacity-50' : ''}`}
                onClick={() => openView(ex)}>
                <td className="px-4 py-2.5 font-mono font-medium">{ex.code}</td>
                <td className="px-4 py-2.5">{ex.name}</td>
                <td className="px-4 py-2.5">{TYPE_LABELS[ex.exercise_type]}</td>
                <td className="px-4 py-2.5">
                  {ex.weapon
                    ? <span className="text-hrozove-nebo font-medium">{ex.weapon.code}</span>
                    : <span className="text-stal text-xs">{WEAPON_LABELS[ex.weapon_type]}</span>
                  }
                </td>
                <td className="px-4 py-2.5">
                  {ex.target
                    ? <span className="font-medium">{ex.target.code}</span>
                    : <span className="text-stal">—</span>
                  }
                </td>
                <td className="px-4 py-2.5 text-center text-stal">
                  {ex.distance_m ? `${ex.distance_m} м` : '—'}
                </td>
                <td className="px-4 py-2.5 text-center">{ex.total_shots}</td>
                <td className="px-4 py-2.5 text-center">{ex.max_score}</td>
                <td className="px-4 py-2.5 text-center text-stal">
                  {ex.grade_excellent} / {ex.grade_good} / {ex.grade_satisfactory}
                </td>
                <td className="px-4 py-2.5 text-right">
                  {isAdmin && (
                    <button onClick={(e) => openEdit(ex, e)}
                      className="text-xs text-hrozove-nebo hover:underline">
                      Редагувати
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Detail modal */}
      {modal === 'view' && editing && (
        <Modal title={`${editing.code} — ${editing.name}`} onClose={() => setModal(null)} wide>
          <div className="flex gap-1 border-b border-gray-200 mb-4">
            {TABS.map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 text-sm font-medium rounded-t transition-colors ${
                  activeTab === tab
                    ? 'text-hrozove-nebo border-b-2 border-hrozove-nebo -mb-px'
                    : 'text-stal hover:text-mundyr'
                }`}>
                {tab}
              </button>
            ))}
          </div>

          {activeTab === 'Основне' && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-50 rounded p-3">
                  <p className="text-xs text-stal mb-1">Зброя</p>
                  {editing.weapon ? (
                    <div>
                      <p className="font-medium text-hrozove-nebo">{editing.weapon.name}</p>
                      <p className="text-xs text-stal">{editing.weapon.caliber} • {editing.weapon.fire_modes}</p>
                    </div>
                  ) : (
                    <p className="font-medium">{WEAPON_LABELS[editing.weapon_type]}</p>
                  )}
                </div>
                <div className="bg-gray-50 rounded p-3">
                  <p className="text-xs text-stal mb-1">Мішень</p>
                  {editing.target ? (
                    <div>
                      <p className="font-medium">{editing.target.name}</p>
                      {editing.target.width_cm && (
                        <p className="text-xs text-stal">{editing.target.width_cm}×{editing.target.height_cm} см</p>
                      )}
                    </div>
                  ) : (
                    <p className="text-stal">Не вказано</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {[
                  ['Дистанція', editing.distance_m ? `${editing.distance_m} м` : '—'],
                  ['Пострілів', String(editing.total_shots)],
                  ['Макс. очки', String(editing.max_score)],
                  ['Ліміт часу', editing.time_limit_seconds ? `${editing.time_limit_seconds} сек` : '—'],
                ].map(([label, val]) => (
                  <div key={label} className="text-center bg-gray-50 rounded p-2">
                    <p className="text-xs text-stal">{label}</p>
                    <p className="font-semibold text-mundyr">{val}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  ['Відмінно ≥', String(editing.grade_excellent), 'text-green-600'],
                  ['Добре ≥', String(editing.grade_good), 'text-zoloto'],
                  ['Задовільно ≥', String(editing.grade_satisfactory), 'text-stal'],
                ].map(([label, val, color]) => (
                  <div key={label} className="text-center bg-gray-50 rounded p-2">
                    <p className="text-xs text-stal">{label}</p>
                    <p className={`font-semibold ${color}`}>{val}</p>
                  </div>
                ))}
              </div>

              {editing.description && (
                <p className="text-stal text-sm">{editing.description}</p>
              )}

              {/* Target zones preview */}
              {editing.target?.scoring_zones && editing.target.scoring_zones.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase text-stal tracking-wide mb-1">Зони мішені</p>
                  <div className="flex flex-wrap gap-1">
                    {editing.target.scoring_zones.map((z, i) => (
                      <span key={i} className="text-xs px-2 py-0.5 rounded border border-gray-200 bg-gray-50">
                        <span className="font-medium">{z.zone}</span>
                        <span className="text-stal ml-1">= {z.points} очк.</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'Інструкція' && (
            <div className="bg-gray-50 rounded p-4 text-sm whitespace-pre-wrap text-mundyr leading-relaxed max-h-96 overflow-y-auto">
              {editing.instructions || <span className="text-stal italic">Інструкція не заповнена</span>}
            </div>
          )}

          {activeTab === 'Техніка безпеки' && (
            <div className="bg-red-50 border border-red-100 rounded p-4 text-sm whitespace-pre-wrap text-mundyr leading-relaxed max-h-96 overflow-y-auto">
              {editing.safety_rules || <span className="text-stal italic">Правила ТБ не заповнені</span>}
            </div>
          )}

          {isAdmin && (
            <div className="flex justify-end mt-4 pt-3 border-t border-gray-100">
              <button onClick={() => { setModal(null); setTimeout(() => openEdit(editing!), 50) }}
                className="text-sm text-hrozove-nebo hover:underline">
                Редагувати
              </button>
            </div>
          )}
        </Modal>
      )}

      {/* Create / Edit modal */}
      {(modal === 'create' || modal === 'edit') && isAdmin && (
        <Modal title={modal === 'create' ? 'Нова вправа' : 'Редагувати вправу'} onClose={() => setModal(null)} wide>
          <div className="space-y-3 max-h-[75vh] overflow-y-auto pr-1">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Код *">
                <input value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))}
                  className={inp} />
              </Field>
              <Field label="Тип *">
                <select value={form.exercise_type}
                  onChange={e => setForm(f => ({ ...f, exercise_type: e.target.value as ExerciseType }))}
                  className={inp}>
                  <option value="VPS">ВПС — Початкова</option>
                  <option value="VNS">ВНС — Навчальна</option>
                  <option value="VKS">ВКС — Контрольна</option>
                </select>
              </Field>
            </div>
            <Field label="Назва *">
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                className={inp} />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Категорія зброї *">
                <select value={form.weapon_type}
                  onChange={e => setForm(f => ({ ...f, weapon_type: e.target.value as WeaponType }))}
                  className={inp}>
                  <option value="pistol">Пістолет</option>
                  <option value="rifle">Автомат</option>
                  <option value="sniper">Снайперська</option>
                </select>
              </Field>
              <Field label="Конкретна зброя">
                <select value={form.weapon_id}
                  onChange={e => setForm(f => ({ ...f, weapon_id: e.target.value }))}
                  className={inp}>
                  <option value="">— не вказано —</option>
                  {weapons.filter(w => w.weapon_type === form.weapon_type).map(w => (
                    <option key={w.id} value={w.id}>{w.code} — {w.name}</option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Мішень">
                <select value={form.target_id}
                  onChange={e => setForm(f => ({ ...f, target_id: e.target.value }))}
                  className={inp}>
                  <option value="">— не вказано —</option>
                  {targets.map(t => (
                    <option key={t.id} value={t.id}>{t.code} — {t.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Дистанція (м)">
                <input type="number" min={1} value={form.distance_m}
                  onChange={e => setForm(f => ({ ...f, distance_m: e.target.value }))} className={inp} />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Кількість пострілів *">
                <input type="number" min={1} value={form.total_shots}
                  onChange={e => setForm(f => ({ ...f, total_shots: num(e.target.value) }))} className={inp} />
              </Field>
              <Field label="Ліміт часу (сек)">
                <input type="number" min={1} value={form.time_limit_seconds}
                  onChange={e => setForm(f => ({ ...f, time_limit_seconds: e.target.value }))} className={inp} />
              </Field>
            </div>

            <div className="grid grid-cols-4 gap-3">
              <Field label="Макс. очки *">
                <input type="number" min={1} value={form.max_score}
                  onChange={e => setForm(f => ({ ...f, max_score: num(e.target.value) }))} className={inp} />
              </Field>
              <Field label="Відмінно ≥">
                <input type="number" min={0} value={form.grade_excellent}
                  onChange={e => setForm(f => ({ ...f, grade_excellent: num(e.target.value) }))} className={inp} />
              </Field>
              <Field label="Добре ≥">
                <input type="number" min={0} value={form.grade_good}
                  onChange={e => setForm(f => ({ ...f, grade_good: num(e.target.value) }))} className={inp} />
              </Field>
              <Field label="Задовільно ≥">
                <input type="number" min={0} value={form.grade_satisfactory}
                  onChange={e => setForm(f => ({ ...f, grade_satisfactory: num(e.target.value) }))} className={inp} />
              </Field>
            </div>

            <Field label="Опис">
              <textarea value={form.description as string} rows={2}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                className={ta} />
            </Field>

            <p className="text-xs font-semibold uppercase text-stal tracking-wide pt-1">Інструкція до вправи</p>
            <Field label="Умова та порядок виконання">
              <textarea value={form.instructions as string} rows={5}
                onChange={e => setForm(f => ({ ...f, instructions: e.target.value }))}
                placeholder="Умова вправи, порядок виконання, вимоги…" className={ta} />
            </Field>

            <p className="text-xs font-semibold uppercase text-stal tracking-wide pt-1">Техніка безпеки</p>
            <Field label="Правила ТБ при виконанні вправи">
              <textarea value={form.safety_rules as string} rows={4}
                onChange={e => setForm(f => ({ ...f, safety_rules: e.target.value }))}
                placeholder="1. Стріляти тільки за командою…" className={ta} />
            </Field>

            {!form.is_active && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.is_active}
                  onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />
                Активна
              </label>
            )}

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
