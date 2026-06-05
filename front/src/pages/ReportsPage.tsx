import { useEffect, useState } from 'react'
import { reportsApi, soldiersApi, sessionsApi, downloadBlob } from '../api'
import type { Soldier, ShootingSession } from '../api/types'

export default function ReportsPage() {
  // ── soldier ──────────────────────────────────────────────────────────
  const [soldierQuery, setSoldierQuery] = useState('')
  const [soldierList,  setSoldierList]  = useState<Soldier[]>([])
  const [soldierPick,  setSoldierPick]  = useState<Soldier | null>(null)
  const [soldierErr,   setSoldierErr]   = useState('')

  // ── session ──────────────────────────────────────────────────────────
  const [sessions,      setSessions]      = useState<ShootingSession[]>([])
  const [sessionFilter, setSessionFilter] = useState('')
  const [sessionPick,   setSessionPick]   = useState<ShootingSession | null>(null)

  // ── unit ─────────────────────────────────────────────────────────────
  const [unit,     setUnit]     = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo,   setDateTo]   = useState('')

  // ── shared ───────────────────────────────────────────────────────────
  const [loading, setLoading] = useState<string | null>(null)
  const [error,   setError]   = useState('')

  useEffect(() => {
    sessionsApi.list({ limit: 100 }).then(r => setSessions(r.data.items)).catch(() => {})
  }, [])

  const filteredSessions = sessions
    .filter(s =>
      !sessionFilter.trim() ||
      s.session_date.includes(sessionFilter) ||
      s.exercise?.code?.toLowerCase().includes(sessionFilter.toLowerCase())
    )
    .slice(0, 15)

  const searchSoldiers = async () => {
    if (!soldierQuery.trim()) return
    setSoldierErr(''); setSoldierList([]); setSoldierPick(null)
    try {
      const { data } = await soldiersApi.list({ search: soldierQuery, limit: 20 })
      if (data.items.length === 0) setSoldierErr('Солдата не знайдено')
      else setSoldierList(data.items)
    } catch { setSoldierErr('Помилка пошуку') }
  }

  const handle = async (key: string, fn: () => Promise<{ data: Blob }>, filename: string) => {
    setLoading(key); setError('')
    try {
      const { data } = await fn()
      downloadBlob(data, filename)
    } catch { setError('Не вдалося сформувати звіт') }
    finally { setLoading(null) }
  }

  return (
    <div className="p-6 max-w-2xl">
      <h1 className="text-xl font-semibold text-mundyr mb-6">Звіти та експорт</h1>

      {error && (
        <div className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded px-4 py-2">
          {error}
        </div>
      )}

      {/* ── Session report ─────────────────────────────────────────── */}
      <section className="bg-white rounded-lg shadow-sm p-5 mb-4">
        <h2 className="font-semibold text-mundyr mb-3">Відомість за сесією</h2>
        <p className="text-xs text-stal mb-3">
          Формат МО «Відомість результатів КЗ з ВП» — за конкретною сесією стрільб.
        </p>

        {!sessionPick ? (
          <>
            <input
              value={sessionFilter}
              onChange={e => setSessionFilter(e.target.value)}
              placeholder="Фільтр за датою або кодом вправи…"
              className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm
                         focus:outline-none focus:border-zoloto mb-2"
            />
            <div className="border border-gray-200 rounded divide-y divide-gray-100 max-h-52 overflow-auto">
              {filteredSessions.length === 0 ? (
                <p className="text-sm text-stal px-3 py-3">Немає сесій</p>
              ) : filteredSessions.map(s => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSessionPick(s)}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50"
                >
                  <span className="font-medium">{s.session_date}</span>
                  <span className="text-stal ml-2">{s.exercise?.code}</span>
                  {s.exercise?.name && (
                    <span className="text-stal ml-1 text-xs">— {s.exercise.name}</span>
                  )}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-sm font-medium text-mundyr">
              {sessionPick.session_date} · {sessionPick.exercise?.code}
            </span>
            <button
              type="button"
              onClick={() => { setSessionPick(null); setSessionFilter('') }}
              className="text-xs text-stal hover:text-mundyr underline"
            >
              змінити
            </button>
            <button
              onClick={() => handle(
                'session',
                () => reportsApi.sessionExcel(sessionPick.id),
                `session_${sessionPick.session_date}_${sessionPick.exercise?.code ?? ''}.xlsx`,
              )}
              disabled={loading === 'session'}
              className="bg-hrozove-nebo text-white text-sm px-4 py-1.5 rounded
                         hover:opacity-90 disabled:opacity-50"
            >
              {loading === 'session' ? 'Формування…' : '↓ Завантажити .xlsx'}
            </button>
          </div>
        )}
      </section>

      {/* ── Soldier report ─────────────────────────────────────────── */}
      <section className="bg-white rounded-lg shadow-sm p-5 mb-4">
        <h2 className="font-semibold text-mundyr mb-3">Особиста картка солдата</h2>
        <p className="text-xs text-stal mb-3">
          Повна історія стрільб конкретного солдата.
        </p>

        {!soldierPick ? (
          <>
            <div className="flex gap-2 mb-2">
              <input
                value={soldierQuery}
                onChange={e => { setSoldierQuery(e.target.value); setSoldierList([]); setSoldierErr('') }}
                onKeyDown={e => e.key === 'Enter' && searchSoldiers()}
                placeholder="Прізвище солдата…"
                className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm
                           focus:outline-none focus:border-zoloto"
              />
              <button
                onClick={searchSoldiers}
                className="px-3 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-50"
              >
                Знайти
              </button>
            </div>
            {soldierErr && <p className="text-xs text-red-600 mb-2">{soldierErr}</p>}
            {soldierList.length > 0 && (
              <div className="border border-gray-200 rounded divide-y divide-gray-100 max-h-48 overflow-auto">
                {soldierList.map(s => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSoldierPick(s)}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50"
                  >
                    <span className="font-medium">
                      {s.last_name} {s.first_name} {s.patronymic ?? ''}
                    </span>
                    <span className="text-stal ml-2 text-xs">{s.unit}</span>
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-sm font-medium text-mundyr">
              {soldierPick.last_name} {soldierPick.first_name}{soldierPick.patronymic ? ` ${soldierPick.patronymic}` : ''} · {soldierPick.unit}
            </span>
            <button
              type="button"
              onClick={() => { setSoldierPick(null); setSoldierList([]) }}
              className="text-xs text-stal hover:text-mundyr underline"
            >
              змінити
            </button>
            <button
              onClick={() => handle(
                'soldier',
                () => reportsApi.soldierExcel(soldierPick.id),
                `${soldierPick.last_name}_${soldierPick.first_name}.xlsx`,
              )}
              disabled={loading === 'soldier'}
              className="bg-hrozove-nebo text-white text-sm px-4 py-1.5 rounded
                         hover:opacity-90 disabled:opacity-50"
            >
              {loading === 'soldier' ? 'Формування…' : '↓ Завантажити .xlsx'}
            </button>
          </div>
        )}
      </section>

      {/* ── Unit report ────────────────────────────────────────────── */}
      <section className="bg-white rounded-lg shadow-sm p-5">
        <h2 className="font-semibold text-mundyr mb-3">Зведена відомість підрозділу</h2>
        <p className="text-xs text-stal mb-3">
          Результати підрозділу за вказаний період.
        </p>
        <div className="space-y-2">
          <input
            value={unit}
            onChange={e => setUnit(e.target.value)}
            placeholder="Назва підрозділу *"
            className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm
                       focus:outline-none focus:border-zoloto"
          />
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="block text-xs text-stal mb-1">Від *</label>
              <input
                type="date"
                value={dateFrom}
                onChange={e => setDateFrom(e.target.value)}
                className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm
                           focus:outline-none focus:border-zoloto"
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs text-stal mb-1">До *</label>
              <input
                type="date"
                value={dateTo}
                onChange={e => setDateTo(e.target.value)}
                className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm
                           focus:outline-none focus:border-zoloto"
              />
            </div>
          </div>
          <button
            onClick={() => handle(
              'unit',
              () => reportsApi.unitExcel(unit, dateFrom, dateTo),
              `unit_${unit}_${dateFrom}_${dateTo}.xlsx`,
            )}
            disabled={!unit || !dateFrom || !dateTo || loading === 'unit'}
            className="bg-hrozove-nebo text-white text-sm px-4 py-1.5 rounded
                       hover:opacity-90 disabled:opacity-50"
          >
            {loading === 'unit' ? 'Формування…' : '↓ Завантажити .xlsx'}
          </button>
        </div>
      </section>
    </div>
  )
}
