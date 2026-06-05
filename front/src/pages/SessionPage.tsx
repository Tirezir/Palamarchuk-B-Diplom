import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { sessionsApi, soldiersApi } from '../api'
import type { ShootingSession, ShootingResult, Soldier } from '../api/types'
import SessionForm from '../components/SessionForm'
import ResultsTable from '../components/ResultsTable'
import { useAuth } from '../context/AuthContext'

export default function SessionPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [session,  setSession]  = useState<ShootingSession | null>(null)
  const [soldiers, setSoldiers] = useState<Soldier[]>([])
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState('')
  const [editingResult, setEditingResult] = useState<ShootingResult | null>(null)

  const load = async () => {
    if (!id) return
    setLoading(true)
    try {
      const { data } = await sessionsApi.get(id)
      setSession(data)
    } catch { setError('Не вдалося завантажити сесію') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [id]) // eslint-disable-line
  useEffect(() => {
    soldiersApi.list({ limit: 200 }).then(r => setSoldiers(r.data.items))
  }, [])

  const handleDelete = async (resultId: string) => {
    if (!id || !confirm('Видалити результат?')) return
    await sessionsApi.deleteResult(id, resultId)
    load()
  }

  const handleClose = async () => {
    if (!id || !confirm('Закрити сесію? Після закриття редагування неможливе.')) return
    await sessionsApi.close(id)
    load()
  }

  if (loading) return <div className="p-6 text-stal">Завантаження…</div>
  if (!session) return <div className="p-6 text-red-600">{error || 'Сесію не знайдено'}</div>

  const isClosed = session.status === 'closed'
  const isAdmin  = user?.role === 'admin'
  const results  = session.results ?? []

  return (
    <div className="p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <button
            onClick={() => navigate('/sessions')}
            className="text-xs text-stal hover:text-mundyr mb-1 block"
          >
            ← Всі сесії
          </button>
          <h1 className="text-lg font-semibold text-mundyr">
            {session.exercise?.code} — {session.exercise?.name}
          </h1>
          <div className="text-sm text-stal mt-0.5">
            {session.session_date}
            {session.location && <span> · {session.location}</span>}
            <span className="ml-2">
              {isClosed
                ? <span className="text-stal">Закрита</span>
                : <span className="text-green-700 font-medium">Відкрита</span>
              }
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          {!isClosed && (
            <button
              onClick={handleClose}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-50"
            >
              Закрити сесію
            </button>
          )}
          {isAdmin && !isClosed && results.length === 0 && (
            <button
              onClick={async () => {
                if (!confirm('Видалити сесію?')) return
                await sessionsApi.delete(id!)
                navigate('/sessions')
              }}
              className="px-3 py-1.5 text-sm text-red-600 border border-red-200 rounded hover:bg-red-50"
            >
              Видалити
            </button>
          )}
        </div>
      </div>

      {/* Entry form */}
      {!isClosed && (
        <div className="mb-5">
          <SessionForm
            sessionId={id!}
            exercise={session.exercise}
            soldiers={soldiers}
            existingResults={results}
            editingResult={editingResult}
            onSuccess={() => { setEditingResult(null); load() }}
            onCancelEdit={() => setEditingResult(null)}
          />
        </div>
      )}

      {/* Results table */}
      <ResultsTable
        results={results}
        isClosed={isClosed}
        editingId={editingResult?.id}
        onEdit={r => { setEditingResult(r); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
        onDelete={handleDelete}
      />
    </div>
  )
}
