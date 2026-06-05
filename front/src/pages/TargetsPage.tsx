import { useEffect, useRef, useState } from 'react'
import { targetsApi } from '../api'
import type { Target, ScoringZone } from '../api/types'
import Modal from '../components/Modal'
import { useAuth } from '../context/AuthContext'

const inp = 'w-full border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:border-zoloto'
const ta = `${inp} resize-none`

const EMPTY: Omit<Target, 'id' | 'is_active'> = {
  code: '', name: '', width_cm: undefined, height_cm: undefined,
  scoring_zones: [], description: '', scoring_instructions: '', image_url: '',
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

export default function TargetsPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const [targets, setTargets] = useState<Target[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [modal, setModal] = useState<'view' | 'create' | 'edit' | null>(null)
  const [selected, setSelected] = useState<Target | null>(null)
  const [form, setForm] = useState({ ...EMPTY })
  const [zonesText, setZonesText] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const load = async () => {
    setLoading(true); setError('')
    try { const { data } = await targetsApi.list(); setTargets(data) }
    catch { setError('Не вдалося завантажити мішені') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const zonesToText = (zones?: ScoringZone[]) =>
    zones?.map(z => `${z.zone}|${z.points}|${z.description ?? ''}`).join('\n') ?? ''

  const textToZones = (text: string): ScoringZone[] =>
    text.split('\n')
      .map(line => line.trim())
      .filter(Boolean)
      .map(line => {
        const [zone, pts, desc] = line.split('|')
        return { zone: zone?.trim() ?? '', points: Number(pts) || 0, description: desc?.trim() || undefined }
      })

  const openView = (t: Target) => { setSelected(t); setModal('view') }
  const openCreate = () => {
    setForm({ ...EMPTY }); setZonesText(''); setFormError(''); setModal('create')
  }
  const openEdit = (t: Target, e: React.MouseEvent) => {
    e.stopPropagation()
    setSelected(t)
    setForm({
      code: t.code, name: t.name, width_cm: t.width_cm, height_cm: t.height_cm,
      scoring_zones: t.scoring_zones ?? [], description: t.description ?? '',
      scoring_instructions: t.scoring_instructions ?? '', image_url: t.image_url ?? '',
    })
    setZonesText(zonesToText(t.scoring_zones))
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
        scoring_zones: textToZones(zonesText),
        description: form.description || undefined,
        scoring_instructions: form.scoring_instructions || undefined,
        image_url: form.image_url || undefined,
      }
      if (modal === 'create') await targetsApi.create(payload as Target)
      else if (selected) await targetsApi.update(selected.id, payload)
      setModal(null); load()
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setFormError(msg ?? 'Помилка збереження')
    } finally { setSaving(false) }
  }

  const num = (v: string) => v === '' ? undefined : Number(v)

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-semibold text-mundyr">Мішені</h1>
        {isAdmin && (
          <button onClick={openCreate}
            className="bg-zoloto hover:bg-zoloto/90 text-white text-sm font-medium px-4 py-2 rounded transition-colors">
            + Додати
          </button>
        )}
      </div>

      {error && <p className="text-red-600 text-sm mb-3">{error}</p>}

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        {loading ? (
          <p className="text-stal text-sm text-center py-8">Завантаження…</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-hrozove-nebo text-white">
                <th className="text-left px-4 py-2.5 font-medium w-24">Код</th>
                <th className="text-left px-4 py-2.5 font-medium">Назва</th>
                <th className="text-center px-4 py-2.5 font-medium w-32">Розміри (см)</th>
                <th className="text-center px-4 py-2.5 font-medium w-20">Зон</th>
                <th className="text-center px-4 py-2.5 font-medium w-20">Макс. очк.</th>
                <th className="px-4 py-2.5 w-24"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {targets.map(t => {
                const maxPts = t.scoring_zones?.reduce((mx, z) => Math.max(mx, z.points), 0) ?? null
                return (
                  <tr key={t.id}
                    className={`hover:bg-gray-50 cursor-pointer ${!t.is_active ? 'opacity-50' : ''}`}
                    onClick={() => openView(t)}>
                    <td className="px-4 py-2.5 font-mono font-medium text-hrozove-nebo">{t.code}</td>
                    <td className="px-4 py-2.5 font-medium">
                      <div className="flex items-center gap-2">
                        {t.image_url && (
                          <img src={t.image_url} alt={t.name}
                            className="w-8 h-10 object-contain rounded border border-gray-200 bg-gray-50" />
                        )}
                        {t.name}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-center text-stal">
                      {t.width_cm && t.height_cm ? `${t.width_cm}×${t.height_cm}` : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-center">{t.scoring_zones?.length ?? 0}</td>
                    <td className="px-4 py-2.5 text-center font-medium">{maxPts ?? '—'}</td>
                    <td className="px-4 py-2.5 text-right">
                      {isAdmin && (
                        <button onClick={(e) => openEdit(t, e)}
                          className="text-xs text-hrozove-nebo hover:underline">
                          Редагувати
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Detail modal */}
      {modal === 'view' && selected && (
        <Modal title={selected.name} onClose={() => setModal(null)} wide>
          <div className="flex gap-4 mb-4">
            {selected.image_url ? (
              <img src={selected.image_url} alt={selected.name}
                className="w-36 h-44 object-contain rounded border border-gray-200 bg-gray-50 shrink-0" />
            ) : (
              <div className="w-36 h-44 rounded border border-gray-200 bg-gray-50 flex items-center justify-center text-stal text-xs shrink-0">
                Фото відсутнє
              </div>
            )}
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className="font-mono font-bold text-hrozove-nebo">{selected.code}</span>
                {selected.width_cm && selected.height_cm && (
                  <span className="text-xs bg-gray-100 text-stal px-2 py-0.5 rounded">
                    {selected.width_cm}×{selected.height_cm} см
                  </span>
                )}
                {!selected.is_active && (
                  <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded">Неактивна</span>
                )}
              </div>
              <p className="text-sm text-stal mb-3">{selected.description}</p>

              {selected.scoring_zones && selected.scoring_zones.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase text-stal tracking-wide mb-1">Зони нарахування</p>
                  <table className="w-full text-xs border border-gray-200 rounded">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="text-left px-2 py-1 font-medium">Зона</th>
                        <th className="text-center px-2 py-1 font-medium w-16">Очки</th>
                        <th className="text-left px-2 py-1 font-medium">Опис</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {selected.scoring_zones.map((z, i) => (
                        <tr key={i}>
                          <td className="px-2 py-1 font-medium">{z.zone}</td>
                          <td className={`px-2 py-1 text-center font-bold ${z.points >= 8 ? 'text-green-600' : z.points >= 4 ? 'text-zoloto' : z.points === 0 ? 'text-red-500' : 'text-mundyr'}`}>
                            {z.points}
                          </td>
                          <td className="px-2 py-1 text-stal">{z.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {selected.scoring_instructions && (
            <div>
              <p className="text-xs font-semibold uppercase text-stal tracking-wide mb-1">Порядок нарахування</p>
              <div className="bg-gray-50 rounded p-3 text-sm whitespace-pre-wrap text-mundyr leading-relaxed max-h-48 overflow-y-auto">
                {selected.scoring_instructions}
              </div>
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
        <Modal title={modal === 'create' ? 'Нова мішень' : `Редагувати: ${selected?.name}`}
          onClose={() => setModal(null)} wide>
          <div className="space-y-3 max-h-[75vh] overflow-y-auto pr-1">

            {/* Image upload */}
            <div className="flex items-center gap-3">
              {form.image_url ? (
                <img src={form.image_url} alt="preview"
                  className="w-20 h-24 object-contain rounded border border-gray-200 bg-gray-50" />
              ) : (
                <div className="w-20 h-24 rounded border border-gray-200 bg-gray-50 flex items-center justify-center text-xs text-stal">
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
                  className={inp} disabled={modal === 'edit'} placeholder="напр. М-4" />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Ширина (см)">
                  <input type="number" value={form.width_cm ?? ''}
                    onChange={e => setForm(f => ({ ...f, width_cm: num(e.target.value) }))} className={inp} />
                </Field>
                <Field label="Висота (см)">
                  <input type="number" value={form.height_cm ?? ''}
                    onChange={e => setForm(f => ({ ...f, height_cm: num(e.target.value) }))} className={inp} />
                </Field>
              </div>
            </div>

            <Field label="Назва *">
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                className={inp} />
            </Field>

            <Field label="Опис">
              <textarea value={form.description ?? ''} rows={2}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className={ta} />
            </Field>

            <Field label="Зони нарахування очок (формат: Назва зони|Очки|Опис — по одному рядку)">
              <textarea value={zonesText} rows={6}
                onChange={e => setZonesText(e.target.value)}
                placeholder={'Центральна зона|5|Внутрішній овал\nЗона ураження|3|Силует\nПромах|0|'}
                className={ta} />
              <p className="text-xs text-stal mt-1">Формат рядку: <code className="bg-gray-100 px-1">Назва зони|Очки|Опис</code></p>
            </Field>

            <Field label="Порядок нарахування та підрахунку балів">
              <textarea value={form.scoring_instructions ?? ''} rows={4}
                onChange={e => setForm(f => ({ ...f, scoring_instructions: e.target.value }))}
                placeholder="Як нараховуються очки, спірні влучення…" className={ta} />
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
