import { useEffect, useRef, useState } from 'react'
import { sessionsApi } from '../api'
import type { Exercise, ShootingResult, Soldier } from '../api/types'

interface Props {
  sessionId: string
  exercise?: Exercise
  soldiers: Soldier[]
  existingResults: ShootingResult[]
  editingResult?: ShootingResult | null
  onSuccess: () => void
  onCancelEdit: () => void
}

const EMPTY = { shots_fired: '', hits_count: '', score: '', time_seconds: '', notes: '' }

export default function SessionForm({
  sessionId, exercise, soldiers, existingResults, editingResult, onSuccess, onCancelEdit,
}: Props) {
  const [fields,   setFields]   = useState({ ...EMPTY })
  const [search,   setSearch]   = useState('')
  const [filtered, setFiltered] = useState<Soldier[]>([])
  const [showDrop, setShowDrop] = useState(false)
  const [selected, setSelected] = useState<Soldier | null>(null)
  const [saving,   setSaving]   = useState(false)
  const [error,    setError]    = useState('')
  const dropRef = useRef<HTMLDivElement>(null)

  // Populate form when editing
  useEffect(() => {
    if (!editingResult) {
      setFields({ ...EMPTY }); setSearch(''); setSelected(null); return
    }
    const s = soldiers.find(x => x.id === editingResult.soldier_id) ?? null
    if (s) setSearch(`${s.last_name} ${s.first_name}${s.patronymic ? ' ' + s.patronymic : ''}`)
    setSelected(s)
    setFields({
      shots_fired:  String(editingResult.shots_fired),
      hits_count:   String(editingResult.hits_count),
      score:        String(editingResult.score),
      time_seconds: editingResult.time_seconds ? String(editingResult.time_seconds) : '',
      notes:        editingResult.notes ?? '',
    })
  }, [editingResult, soldiers])

  // Filter dropdown
  useEffect(() => {
    if (!search.trim()) { setFiltered([]); return }
    const q = search.toLowerCase()
    const alreadyIn = new Set(existingResults.map(r => r.soldier_id))
    setFiltered(
      soldiers
        .filter(s => s.is_active && (editingResult ? true : !alreadyIn.has(s.id)))
        .filter(s => `${s.last_name} ${s.first_name} ${s.patronymic ?? ''}`.toLowerCase().includes(q))
        .slice(0, 10)
    )
  }, [search, soldiers, existingResults, editingResult])

  const selectSoldier = (s: Soldier) => {
    setSelected(s)
    setSearch(`${s.last_name} ${s.first_name}${s.patronymic ? ' ' + s.patronymic : ''}`)
    setShowDrop(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setError('')
    try {
      const payload = {
        soldier_id:   editingResult ? editingResult.soldier_id : (selected?.id ?? ''),
        shots_fired:  parseInt(fields.shots_fired),
        hits_count:   parseInt(fields.hits_count),
        score:        parseInt(fields.score),
        time_seconds: fields.time_seconds ? parseInt(fields.time_seconds) : undefined,
        notes:        fields.notes || undefined,
      }
      if (editingResult) {
        await sessionsApi.updateResult(sessionId, editingResult.id, payload)
      } else {
        await sessionsApi.addResult(sessionId, payload)
      }
      setFields({ ...EMPTY }); setSearch(''); setSelected(null)
      onSuccess()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(msg ?? 'Помилка збереження')
    } finally { setSaving(false) }
  }

  const f = (key: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setFields(prev => ({ ...prev, [key]: e.target.value }))

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm p-4 md:p-5">
      <h2 className="font-semibold text-mundyr mb-4">
        {editingResult ? 'Редагувати результат' : 'Внести результат'}
      </h2>

      {/* Soldier search */}
      <div className="mb-4 relative" ref={dropRef}>
        <label className="block text-xs font-medium text-mundyr mb-1">Солдат *</label>
        <input
          type="text"
          value={search}
          onChange={e => { setSearch(e.target.value); setShowDrop(true); setSelected(null) }}
          onFocus={() => setShowDrop(true)}
          disabled={!!editingResult}
          placeholder="Введіть прізвище…"
          className="w-full border border-gray-300 rounded px-3 py-3 text-base
                     focus:outline-none focus:border-zoloto disabled:bg-gray-50"
        />
        {showDrop && filtered.length > 0 && (
          <div className="absolute z-10 w-full bg-white border border-gray-200 rounded-b shadow-lg max-h-48 overflow-auto">
            {filtered.map(s => (
              <button
                key={s.id}
                type="button"
                onMouseDown={() => selectSoldier(s)}
                className="w-full text-left px-3 py-2.5 text-sm hover:bg-gray-50
                           border-b border-gray-100 last:border-0"
              >
                <span className="font-medium">
                  {s.last_name} {s.first_name} {s.patronymic ?? ''}
                </span>
                <span className="text-stal ml-2 text-xs">{s.unit}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Number inputs — large for tablet */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
        {[
          { key: 'shots_fired',  label: 'Пострілів *', max: exercise?.total_shots, required: true },
          { key: 'hits_count',   label: 'Влучань *',   max: exercise?.total_shots, required: true },
          { key: 'score',        label: 'Очки *',       max: exercise?.max_score,   required: true },
          { key: 'time_seconds', label: 'Час (сек)',   max: undefined,             required: false },
        ].map(({ key, label, max, required }) => (
          <div key={key}>
            <label className="block text-xs font-medium text-mundyr mb-1">
              {label}
              {max !== undefined && <span className="text-stal"> / {max}</span>}
            </label>
            <input
              type="number"
              min={0}
              max={max}
              value={fields[key as keyof typeof fields]}
              onChange={f(key)}
              required={required}
              className="w-full border border-gray-300 rounded px-3 py-3 text-xl
                         font-mono text-center focus:outline-none focus:border-zoloto"
            />
          </div>
        ))}
      </div>

      <div className="mb-4">
        <label className="block text-xs font-medium text-mundyr mb-1">Примітки</label>
        <input
          type="text"
          value={fields.notes}
          onChange={f('notes')}
          className="w-full border border-gray-300 rounded px-3 py-2 text-sm
                     focus:outline-none focus:border-zoloto"
        />
      </div>

      {error && <p className="text-red-600 text-sm mb-3">{error}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving || (!selected && !editingResult)}
          className="flex-1 bg-zoloto text-white rounded py-3 font-medium text-base
                     hover:bg-zoloto/90 disabled:opacity-50 transition-colors"
        >
          {saving ? 'Збереження…' : editingResult ? 'Зберегти зміни' : 'Внести результат'}
        </button>
        {editingResult && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="px-4 py-3 border rounded hover:bg-gray-50 text-sm"
          >
            Скасувати
          </button>
        )}
      </div>
    </form>
  )
}
