import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { soldiersApi, notesApi } from '../api'
import type { Soldier, SoldierStats, SoldierNote, Grade, ExerciseType } from '../api/types'
import GradeTag from '../components/GradeTag'
import StatChart from '../components/StatChart'
import { useAuth } from '../context/AuthContext'

const WEAPON_LABELS = { pistol: 'Пістолет', rifle: 'Автомат', sniper: 'Снайперська' } as const
const TYPE_LABELS   = { VPS: 'ВПС', VNS: 'ВНС', VKS: 'ВКС' } as const

type SortKey = 'date' | 'exercise_code' | 'score' | 'grade'
type TipType = 'success' | 'warning' | 'danger' | 'info'

interface Tip {
  type: TipType
  text: string
}

function buildAdvice(stats: SoldierStats): Tip[] {
  if (stats.results.length === 0) return []
  const tips: Tip[] = []

  // Hit rate
  const totalShots = stats.results.reduce((s, r) => s + r.shots_fired, 0)
  const totalHits  = stats.results.reduce((s, r) => s + r.hits_count, 0)
  const hitRate    = totalShots > 0 ? (totalHits / totalShots) * 100 : 0

  if (hitRate < 50) {
    tips.push({ type: 'danger',  text: `Відсоток влучень — ${hitRate.toFixed(0)}%. Критично низький показник. Рекомендується інтенсивне відпрацювання прицілювання та плавного спуску курка.` })
  } else if (hitRate < 70) {
    tips.push({ type: 'warning', text: `Відсоток влучень — ${hitRate.toFixed(0)}%. Рекомендується відпрацювання правильного прицілювання та контролю дихання під час пострілу.` })
  } else {
    tips.push({ type: 'success', text: `Відсоток влучень — ${hitRate.toFixed(0)}%. Хороший показник точності стрільби.` })
  }

  // Score trend (порівнюємо першу та другу половини)
  const trend = stats.score_trend
  if (trend.length >= 4) {
    const half     = Math.floor(trend.length / 2)
    const avgFirst  = trend.slice(0, half).reduce((s, r) => s + r.score, 0) / half
    const avgSecond = trend.slice(-half).reduce((s, r) => s + r.score, 0) / half
    const diff      = avgSecond - avgFirst
    if (diff > 5) {
      tips.push({ type: 'success', text: `Стійка позитивна динаміка: середній бал зріс на +${diff.toFixed(1)} за останній період. Продовжуйте в тому ж темпі.` })
    } else if (diff < -5) {
      tips.push({ type: 'warning', text: `Зниження результатів на ${Math.abs(diff).toFixed(1)} балів. Рекомендується проаналізувати причини разом з інструктором.` })
    }
  }

  // Незадовільні оцінки
  const unsatCount   = stats.grade_distribution.unsatisfactory?.count   ?? 0
  const unsatPercent = stats.grade_distribution.unsatisfactory?.percent ?? 0
  if (unsatCount > 0) {
    tips.push({
      type: unsatPercent > 30 ? 'danger' : 'warning',
      text: `${unsatCount} незадовільних оцінок (${unsatPercent.toFixed(0)}% від усіх стрільб). Необхідна додаткова підготовка.`,
    })
  }

  // Слабкий тип вправи
  const types = Object.entries(stats.by_exercise_type ?? {}) as [ExerciseType, { sessions: number; avg_score: number }][]
  if (types.length >= 2) {
    const sorted   = [...types].sort((a, b) => a[1].avg_score - b[1].avg_score)
    const weakest  = sorted[0]
    const strongest = sorted[sorted.length - 1]
    if (strongest[1].avg_score - weakest[1].avg_score > 5) {
      tips.push({
        type: 'info',
        text: `Найнижчий середній бал у вправах типу ${TYPE_LABELS[weakest[0]]} (${weakest[1].avg_score.toFixed(1)} бал). Рекомендується збільшити частоту тренувань цього типу.`,
      })
    }
  }

  // Стабільність (стандартне відхилення)
  if (stats.results.length >= 5) {
    const scores  = stats.results.map(r => r.score)
    const avg     = scores.reduce((s, v) => s + v, 0) / scores.length
    const variance = scores.reduce((s, v) => s + (v - avg) ** 2, 0) / scores.length
    const stdDev  = Math.sqrt(variance)
    if (stdDev > 15) {
      tips.push({ type: 'warning', text: `Нестабільні результати (відхилення: ±${stdDev.toFixed(1)}). Рекомендується відпрацювання стабільної та повторюваної техніки стрільби.` })
    } else if (stdDev <= 5) {
      tips.push({ type: 'success', text: `Стабільні результати стрільби (відхилення: ±${stdDev.toFixed(1)}). Висока повторюваність техніки.` })
    }
  }

  // Висока частка відмінних оцінок
  const excellentPercent = stats.grade_distribution.excellent?.percent ?? 0
  if (excellentPercent >= 70) {
    tips.push({ type: 'success', text: `${excellentPercent.toFixed(0)}% оцінок "відмінно" — відмінний рівень підготовки. Рекомендується перехід до ускладнених вправ.` })
  }

  return tips
}

const TIP_STYLES: Record<TipType, { bg: string; border: string; text: string; icon: string }> = {
  success: { bg: 'bg-green-50',  border: 'border-green-200',  text: 'text-green-800',  icon: '✓' },
  warning: { bg: 'bg-amber-50',  border: 'border-amber-200',  text: 'text-amber-800',  icon: '!' },
  danger:  { bg: 'bg-red-50',    border: 'border-red-200',    text: 'text-red-800',    icon: '✕' },
  info:    { bg: 'bg-blue-50',   border: 'border-blue-200',   text: 'text-blue-800',   icon: 'i' },
}

export default function SoldierProfilePage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()

  const [soldier, setSoldier] = useState<Soldier | null>(null)
  const [stats,   setStats]   = useState<SoldierStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('date')
  const [sortAsc, setSortAsc] = useState(false)

  const [notes,       setNotes]       = useState<SoldierNote[]>([])
  const [noteText,    setNoteText]    = useState('')
  const [noteSaving,  setNoteSaving]  = useState(false)
  const [noteError,   setNoteError]   = useState('')
  const [deletingId,  setDeletingId]  = useState<string | null>(null)


  useEffect(() => {
    if (!id) return
    setLoading(true)
    Promise.all([soldiersApi.get(id), soldiersApi.stats(id)])
      .then(([s, st]) => { setSoldier(s.data); setStats(st.data) })
      .catch(() => setError('Не вдалося завантажити профіль'))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    if (!id) return
    notesApi.list(id).then(r => setNotes(r.data)).catch(() => {})
  }, [id])

  const canManageNotes = user?.role === 'admin' || user?.role === 'instructor'

  const submitNote = async () => {
    if (!id || !noteText.trim()) return
    setNoteSaving(true); setNoteError('')
    try {
      const { data } = await notesApi.create(id, noteText.trim())
      setNotes(prev => [data, ...prev])
      setNoteText('')
    } catch { setNoteError('Не вдалося зберегти пораду') }
    finally { setNoteSaving(false) }
  }

  const deleteNote = async (noteId: string) => {
    if (!id) return
    setDeletingId(noteId)
    try {
      await notesApi.delete(id, noteId)
      setNotes(prev => prev.filter(n => n.id !== noteId))
    } catch { /* ignore */ }
    finally { setDeletingId(null) }
  }

  if (loading) return <div className="p-6 text-stal">Завантаження…</div>
  if (error || !soldier || !stats) return (
    <div className="p-6 text-red-600">{error || 'Профіль не знайдено'}</div>
  )

  const sorted = [...stats.results].sort((a, b) => {
    let cmp = 0
    if      (sortKey === 'date')          cmp = a.date.localeCompare(b.date)
    else if (sortKey === 'score')         cmp = a.score - b.score
    else if (sortKey === 'grade')         cmp = a.grade.localeCompare(b.grade)
    else if (sortKey === 'exercise_code') cmp = a.exercise_code.localeCompare(b.exercise_code)
    return sortAsc ? cmp : -cmp
  })

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(a => !a)
    else { setSortKey(key); setSortAsc(false) }
  }

  const SortTh = ({ k, label }: { k: SortKey; label: string }) => (
    <th
      onClick={() => toggleSort(k)}
      className="text-left px-3 py-2.5 font-medium cursor-pointer select-none hover:bg-hrozove-nebo/80"
    >
      {label} {sortKey === k ? (sortAsc ? '↑' : '↓') : ''}
    </th>
  )

  const totalShots = stats.results.reduce((s, r) => s + r.shots_fired, 0)
  const totalHits  = stats.results.reduce((s, r) => s + r.hits_count, 0)
  const hitRate    = totalShots > 0 ? (totalHits / totalShots * 100).toFixed(0) : '—'

  const advice = buildAdvice(stats)

  return (
    <div className="p-4 md:p-6">
      <Link to="/soldiers" className="text-xs text-stal hover:text-mundyr mb-2 block">
        ← Реєстр
      </Link>

      {/* Personal info */}
      <div className="bg-white rounded-lg shadow-sm p-5 mb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-mundyr">
              {soldier.last_name} {soldier.first_name} {soldier.patronymic ?? ''}
            </h1>
            <div className="text-sm text-stal mt-1 space-x-3">
              <span>{soldier.unit}</span>
              <span>·</span>
              <span>{WEAPON_LABELS[soldier.weapon_type]}</span>
              {soldier.military_id && (
                <><span>·</span><span>Таб. {soldier.military_id}</span></>
              )}
            </div>
          </div>
          {!soldier.is_active && (
            <span className="text-xs text-white bg-stal px-2 py-0.5 rounded">
              Деактивований
            </span>
          )}
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
        {[
          { label: 'Сесій',       value: stats.total_sessions },
          { label: 'Сер. очки',   value: stats.average_score?.toFixed(1) ?? '—' },
          { label: 'Найкращий',   value: stats.best_score ?? '—' },
          { label: 'Влучень',     value: `${hitRate}%` },
          {
            label: 'Відмінно',
            value: `${stats.grade_distribution.excellent?.count ?? 0} (${stats.grade_distribution.excellent?.percent?.toFixed(0) ?? 0}%)`,
          },
        ].map(({ label, value }) => (
          <div key={label} className="bg-white rounded-lg shadow-sm px-4 py-3">
            <div className="text-xs text-stal">{label}</div>
            <div className="text-2xl font-semibold text-mundyr mt-1">{value}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="mb-4">
        <StatChart
          scoreTrend={stats.score_trend}
          gradeDistribution={stats.grade_distribution}
          byExerciseType={stats.by_exercise_type}
          results={stats.results}
          averageScore={stats.average_score}
        />
      </div>

      {/* Individual advice */}
      {advice.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm p-5 mb-4">
          <h2 className="font-semibold text-mundyr mb-3">Індивідуальні рекомендації</h2>
          <div className="space-y-2">
            {advice.map((tip, i) => {
              const s = TIP_STYLES[tip.type]
              return (
                <div key={i} className={`flex gap-3 rounded-lg border px-4 py-3 ${s.bg} ${s.border}`}>
                  <span className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold mt-0.5 ${s.bg} border ${s.border} ${s.text}`}>
                    {s.icon}
                  </span>
                  <p className={`text-sm ${s.text}`}>{tip.text}</p>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Instructor notes */}
      <div className="bg-white rounded-lg shadow-sm p-5 mb-4">
        <h2 className="font-semibold text-mundyr mb-3">Поради інструктора</h2>

        {canManageNotes && (
          <div className="mb-4">
            <textarea
              value={noteText}
              onChange={e => setNoteText(e.target.value)}
              placeholder="Напишіть пораду для бійця…"
              rows={3}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm resize-none
                         focus:outline-none focus:border-zoloto"
            />
            {noteError && <p className="text-xs text-red-600 mt-1">{noteError}</p>}
            <button
              onClick={submitNote}
              disabled={noteSaving || !noteText.trim()}
              className="mt-2 px-4 py-1.5 text-sm bg-zoloto text-white rounded
                         hover:bg-zoloto/90 disabled:opacity-50"
            >
              {noteSaving ? 'Збереження…' : 'Додати пораду'}
            </button>
          </div>
        )}

        {notes.length === 0 ? (
          <p className="text-sm text-stal">Поради ще не додано.</p>
        ) : (
          <div className="space-y-3">
            {notes.map(note => {
              const canDelete = user?.id === note.author_id || user?.role === 'admin'
              const date = new Date(note.created_at).toLocaleDateString('uk-UA', {
                day: '2-digit', month: '2-digit', year: 'numeric',
              })
              return (
                <div key={note.id} className="border border-blue-100 rounded-lg bg-blue-50 px-4 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm text-mundyr whitespace-pre-wrap flex-1">{note.text}</p>
                    {canDelete && (
                      <button
                        onClick={() => deleteNote(note.id)}
                        disabled={deletingId === note.id}
                        className="flex-shrink-0 text-xs text-stal hover:text-red-600 disabled:opacity-40 mt-0.5"
                        title="Видалити"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-stal mt-2">
                    {note.author?.full_name ?? 'Інструктор'} · {date}
                  </p>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* By exercise type */}
      {stats.by_exercise_type && (
        <div className="grid grid-cols-3 gap-3 mb-4">
          {(Object.entries(stats.by_exercise_type) as [ExerciseType, { sessions: number; avg_score: number }][])
            .filter(([, v]) => v.sessions > 0)
            .map(([type, v]) => (
              <div key={type} className="bg-white rounded-lg shadow-sm px-4 py-3">
                <div className="text-xs text-stal">{TYPE_LABELS[type]}</div>
                <div className="text-lg font-semibold text-mundyr">{v.avg_score?.toFixed(1)}</div>
                <div className="text-xs text-stal">сер. · {v.sessions} сес.</div>
              </div>
            ))
          }
        </div>
      )}

      {/* Full history */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100">
          <h2 className="font-semibold text-mundyr">Повна історія</h2>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-hrozove-nebo text-white">
              <SortTh k="date"          label="Дата" />
              <SortTh k="exercise_code" label="Вправа" />
              <th className="text-left px-3 py-2.5 font-medium">Пост. / Влуч.</th>
              <SortTh k="score"         label="Очки" />
              <th className="text-left px-3 py-2.5 font-medium">Час</th>
              <SortTh k="grade"         label="Оцінка" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {sorted.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-8 text-stal">Немає записів</td>
              </tr>
            )}
            {sorted.map((r, i) => (
              <tr key={i} className="hover:bg-gray-50">
                <td className="px-3 py-2.5">{r.date}</td>
                <td className="px-3 py-2.5 font-mono text-xs">{r.exercise_code}</td>
                <td className="px-3 py-2.5 text-stal">{r.shots_fired} / {r.hits_count}</td>
                <td className="px-3 py-2.5 font-semibold">{r.score}</td>
                <td className="px-3 py-2.5 text-stal">{r.time_seconds ?? '—'}</td>
                <td className="px-3 py-2.5"><GradeTag grade={r.grade as Grade} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
