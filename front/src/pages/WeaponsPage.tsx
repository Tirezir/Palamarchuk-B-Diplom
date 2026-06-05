import { useEffect, useRef, useState } from 'react'
import { weaponsApi } from '../api'
import type { Weapon, WeaponType } from '../api/types'
import Modal from '../components/Modal'
import { useAuth } from '../context/AuthContext'

const WEAPON_LABELS: Record<WeaponType, string> = {
  pistol: 'Пістолет',
  rifle: 'Автомат',
  sniper: 'Снайперська',
}

const TABS = ['ТТХ', 'Інструкція', 'Техніка безпеки'] as const
type Tab = typeof TABS[number]

const inp = 'w-full border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:border-zoloto'
const ta = `${inp} resize-none`

const EMPTY: Omit<Weapon, 'id' | 'is_active'> = {
  code: '', name: '', weapon_type: 'pistol',
  caliber: '', effective_range_m: undefined, magazine_capacity: undefined,
  weight_kg: undefined, muzzle_velocity_ms: undefined, fire_modes: '',
  length_mm: undefined, barrel_length_mm: undefined,
  description: '', instructions: '', safety_rules: '', image_url: '',
}

async function compressImage(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        const MAX = 800
        let { width, height } = img
        if (width > MAX) { height = Math.round(height * MAX / width); width = MAX }
        if (height > MAX) { width = Math.round(width * MAX / height); height = MAX }
        const canvas = document.createElement('canvas')
        canvas.width = width; canvas.height = height
        canvas.getContext('2d')!.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', 0.75))
      }
      img.src = e.target?.result as string
    }
    reader.readAsDataURL(file)
  })
}

export default function WeaponsPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const [weapons, setWeapons] = useState<Weapon[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [modal, setModal] = useState<'view' | 'create' | 'edit' | null>(null)
  const [selected, setSelected] = useState<Weapon | null>(null)
  const [activeTab, setActiveTab] = useState<Tab>('ТТХ')
  const [form, setForm] = useState({ ...EMPTY })
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const load = async () => {
    setLoading(true); setError('')
    try { const { data } = await weaponsApi.list(); setWeapons(data) }
    catch { setError('Не вдалося завантажити зброю') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const openView = (w: Weapon) => {
    setSelected(w); setActiveTab('ТТХ'); setModal('view')
  }
  const openCreate = () => {
    setForm({ ...EMPTY }); setFormError(''); setModal('create')
  }
  const openEdit = (w: Weapon, e: React.MouseEvent) => {
    e.stopPropagation()
    setSelected(w)
    setForm({
      code: w.code, name: w.name, weapon_type: w.weapon_type,
      caliber: w.caliber ?? '', effective_range_m: w.effective_range_m,
      magazine_capacity: w.magazine_capacity, weight_kg: w.weight_kg,
      muzzle_velocity_ms: w.muzzle_velocity_ms, fire_modes: w.fire_modes ?? '',
      length_mm: w.length_mm, barrel_length_mm: w.barrel_length_mm,
      description: w.description ?? '', instructions: w.instructions ?? '',
      safety_rules: w.safety_rules ?? '', image_url: w.image_url ?? '',
    })
    setFormError(''); setModal('edit')
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const base64 = await compressImage(file)
    setForm(f => ({ ...f, image_url: base64 }))
  }

  const handleSave = async () => {
    setSaving(true); setFormError('')
    try {
      const payload = {
        ...form,
        caliber: form.caliber || undefined,
        fire_modes: form.fire_modes || undefined,
        description: form.description || undefined,
        instructions: form.instructions || undefined,
        safety_rules: form.safety_rules || undefined,
        image_url: form.image_url || undefined,
      }
      if (modal === 'create') await weaponsApi.create(payload as Weapon)
      else if (selected) await weaponsApi.update(selected.id, payload)
      setModal(null); load()
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setFormError(msg ?? 'Помилка збереження')
    } finally { setSaving(false) }
  }

  const num = (v: string) => v === '' ? undefined : Number(v)
  const f2 = (v: string) => v === '' ? undefined : parseFloat(v)

  const groupedWeapons = {
    pistol: weapons.filter(w => w.weapon_type === 'pistol'),
    rifle:  weapons.filter(w => w.weapon_type === 'rifle'),
    sniper: weapons.filter(w => w.weapon_type === 'sniper'),
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-semibold text-mundyr">Зброя ЗСУ</h1>
        {isAdmin && (
          <button onClick={openCreate}
            className="bg-zoloto hover:bg-zoloto/90 text-white text-sm font-medium px-4 py-2 rounded transition-colors">
            + Додати
          </button>
        )}
      </div>

      {error && <p className="text-red-600 text-sm mb-3">{error}</p>}

      {loading ? (
        <p className="text-stal text-sm">Завантаження…</p>
      ) : (
        <div className="space-y-6">
          {(['pistol', 'rifle', 'sniper'] as WeaponType[]).map(type => {
            const group = groupedWeapons[type]
            if (!group.length) return null
            return (
              <div key={type}>
                <h2 className="text-sm font-semibold uppercase tracking-wide text-stal mb-2">
                  {WEAPON_LABELS[type]}
                </h2>
                <div className="bg-white rounded-lg shadow-sm overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-hrozove-nebo text-white">
                        <th className="text-left px-4 py-2.5 font-medium w-24">Код</th>
                        <th className="text-left px-4 py-2.5 font-medium">Назва</th>
                        <th className="text-left px-4 py-2.5 font-medium w-28">Калібр</th>
                        <th className="text-center px-4 py-2.5 font-medium w-24">Дальність</th>
                        <th className="text-center px-4 py-2.5 font-medium w-20">Магазин</th>
                        <th className="text-center px-4 py-2.5 font-medium w-20">Маса (кг)</th>
                        <th className="px-4 py-2.5 w-24"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {group.map(w => (
                        <tr key={w.id}
                          className={`hover:bg-gray-50 cursor-pointer ${!w.is_active ? 'opacity-50' : ''}`}
                          onClick={() => openView(w)}>
                          <td className="px-4 py-2.5 font-mono font-medium text-hrozove-nebo">{w.code}</td>
                          <td className="px-4 py-2.5 font-medium">
                            <div className="flex items-center gap-2">
                              {w.image_url && (
                                <img src={w.image_url} alt={w.name}
                                  className="w-8 h-8 object-contain rounded border border-gray-200 bg-gray-50" />
                              )}
                              {w.name}
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-stal">{w.caliber ?? '—'}</td>
                          <td className="px-4 py-2.5 text-center">{w.effective_range_m ? `${w.effective_range_m} м` : '—'}</td>
                          <td className="px-4 py-2.5 text-center">{w.magazine_capacity ?? '—'}</td>
                          <td className="px-4 py-2.5 text-center">{w.weight_kg ?? '—'}</td>
                          <td className="px-4 py-2.5 text-right">
                            {isAdmin && (
                              <button onClick={(e) => openEdit(w, e)}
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
              </div>
            )
          })}
        </div>
      )}

      {/* Detail modal */}
      {modal === 'view' && selected && (
        <Modal title={selected.name} onClose={() => setModal(null)} wide>
          <div className="flex gap-4 mb-4">
            {selected.image_url ? (
              <img src={selected.image_url} alt={selected.name}
                className="w-40 h-28 object-contain rounded border border-gray-200 bg-gray-50 shrink-0" />
            ) : (
              <div className="w-40 h-28 rounded border border-gray-200 bg-gray-50 flex items-center justify-center text-stal text-xs shrink-0">
                Фото відсутнє
              </div>
            )}
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono font-bold text-hrozove-nebo">{selected.code}</span>
                <span className="text-xs bg-gray-100 text-stal px-2 py-0.5 rounded">
                  {WEAPON_LABELS[selected.weapon_type]}
                </span>
                {!selected.is_active && (
                  <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded">Неактивна</span>
                )}
              </div>
              <p className="text-sm text-stal">{selected.description}</p>
            </div>
          </div>

          {/* Tabs */}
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

          {activeTab === 'ТТХ' && (
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                ['Калібр', selected.caliber],
                ['Ефективна дальність', selected.effective_range_m ? `${selected.effective_range_m} м` : null],
                ['Ємність магазину', selected.magazine_capacity ? `${selected.magazine_capacity} патр.` : null],
                ['Маса', selected.weight_kg ? `${selected.weight_kg} кг` : null],
                ['Початкова швидкість', selected.muzzle_velocity_ms ? `${selected.muzzle_velocity_ms} м/с` : null],
                ['Режими вогню', selected.fire_modes],
                ['Довжина', selected.length_mm ? `${selected.length_mm} мм` : null],
                ['Довжина ствола', selected.barrel_length_mm ? `${selected.barrel_length_mm} мм` : null],
              ].map(([label, value]) => value ? (
                <div key={String(label)} className="flex justify-between py-1.5 border-b border-gray-100">
                  <span className="text-stal">{label}</span>
                  <span className="font-medium text-mundyr">{value}</span>
                </div>
              ) : null)}
            </div>
          )}

          {activeTab === 'Інструкція' && (
            <div className="bg-gray-50 rounded p-4 text-sm whitespace-pre-wrap text-mundyr leading-relaxed max-h-96 overflow-y-auto">
              {selected.instructions || <span className="text-stal italic">Інструкція не заповнена</span>}
            </div>
          )}

          {activeTab === 'Техніка безпеки' && (
            <div className="bg-red-50 border border-red-100 rounded p-4 text-sm whitespace-pre-wrap text-mundyr leading-relaxed max-h-96 overflow-y-auto">
              {selected.safety_rules || <span className="text-stal italic">Правила ТБ не заповнені</span>}
            </div>
          )}

          {isAdmin && (
            <div className="flex justify-end mt-4 pt-3 border-t border-gray-100">
              <button onClick={(e) => { setModal(null); openEdit(selected, e as unknown as React.MouseEvent) }}
                className="text-sm text-hrozove-nebo hover:underline">
                Редагувати
              </button>
            </div>
          )}
        </Modal>
      )}

      {/* Create / Edit modal */}
      {(modal === 'create' || modal === 'edit') && isAdmin && (
        <Modal title={modal === 'create' ? 'Нова зброя' : `Редагувати: ${selected?.name}`}
          onClose={() => setModal(null)} wide>
          <div className="space-y-3 max-h-[75vh] overflow-y-auto pr-1">

            {/* Image upload */}
            <div className="flex items-center gap-3">
              {form.image_url ? (
                <img src={form.image_url} alt="preview"
                  className="w-24 h-16 object-contain rounded border border-gray-200 bg-gray-50" />
              ) : (
                <div className="w-24 h-16 rounded border border-gray-200 bg-gray-50 flex items-center justify-center text-xs text-stal">
                  Фото
                </div>
              )}
              <div className="flex gap-2">
                <button type="button" onClick={() => fileRef.current?.click()}
                  className="text-sm px-3 py-1.5 border rounded hover:bg-gray-50 text-hrozove-nebo">
                  {form.image_url ? 'Змінити фото' : 'Завантажити фото'}
                </button>
                {form.image_url && (
                  <button type="button" onClick={() => setForm(f => ({ ...f, image_url: '' }))}
                    className="text-sm px-3 py-1.5 border rounded hover:bg-gray-50 text-red-500">
                    Видалити
                  </button>
                )}
              </div>
              <input ref={fileRef} type="file" accept="image/*" className="hidden"
                onChange={handleImageUpload} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Код *">
                <input value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))}
                  className={inp} disabled={modal === 'edit'} />
              </Field>
              <Field label="Вид зброї *">
                <select value={form.weapon_type}
                  onChange={e => setForm(f => ({ ...f, weapon_type: e.target.value as WeaponType }))}
                  className={inp}>
                  <option value="pistol">Пістолет</option>
                  <option value="rifle">Автомат</option>
                  <option value="sniper">Снайперська</option>
                </select>
              </Field>
            </div>
            <Field label="Повна назва *">
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                className={inp} />
            </Field>

            <p className="text-xs font-semibold uppercase text-stal tracking-wide pt-1">ТТХ</p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Калібр">
                <input value={form.caliber ?? ''} onChange={e => setForm(f => ({ ...f, caliber: e.target.value }))}
                  placeholder="напр. 9×19 мм" className={inp} />
              </Field>
              <Field label="Режими вогню">
                <input value={form.fire_modes ?? ''} onChange={e => setForm(f => ({ ...f, fire_modes: e.target.value }))}
                  placeholder="одиночний, автоматичний" className={inp} />
              </Field>
            </div>
            <div className="grid grid-cols-4 gap-3">
              <Field label="Дальність (м)">
                <input type="number" value={form.effective_range_m ?? ''}
                  onChange={e => setForm(f => ({ ...f, effective_range_m: num(e.target.value) }))} className={inp} />
              </Field>
              <Field label="Магазин (патр.)">
                <input type="number" value={form.magazine_capacity ?? ''}
                  onChange={e => setForm(f => ({ ...f, magazine_capacity: num(e.target.value) }))} className={inp} />
              </Field>
              <Field label="Маса (кг)">
                <input type="number" step="0.01" value={form.weight_kg ?? ''}
                  onChange={e => setForm(f => ({ ...f, weight_kg: f2(e.target.value) }))} className={inp} />
              </Field>
              <Field label="Швидкість (м/с)">
                <input type="number" value={form.muzzle_velocity_ms ?? ''}
                  onChange={e => setForm(f => ({ ...f, muzzle_velocity_ms: num(e.target.value) }))} className={inp} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Довжина зброї (мм)">
                <input type="number" value={form.length_mm ?? ''}
                  onChange={e => setForm(f => ({ ...f, length_mm: num(e.target.value) }))} className={inp} />
              </Field>
              <Field label="Довжина ствола (мм)">
                <input type="number" value={form.barrel_length_mm ?? ''}
                  onChange={e => setForm(f => ({ ...f, barrel_length_mm: num(e.target.value) }))} className={inp} />
              </Field>
            </div>

            <Field label="Опис">
              <textarea value={form.description ?? ''} rows={2}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className={ta} />
            </Field>

            <p className="text-xs font-semibold uppercase text-stal tracking-wide pt-1">Інструкція</p>
            <Field label="Порядок роботи зі зброєю">
              <textarea value={form.instructions ?? ''} rows={6}
                onChange={e => setForm(f => ({ ...f, instructions: e.target.value }))}
                placeholder="Заряджання, стрільба, розряджання…" className={ta} />
            </Field>

            <p className="text-xs font-semibold uppercase text-stal tracking-wide pt-1">Техніка безпеки</p>
            <Field label="Правила техніки безпеки">
              <textarea value={form.safety_rules ?? ''} rows={5}
                onChange={e => setForm(f => ({ ...f, safety_rules: e.target.value }))}
                placeholder="1. Завжди поводитись зі зброєю як із зарядженою…" className={ta} />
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
