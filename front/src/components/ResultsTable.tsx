import GradeTag from './GradeTag'
import type { ShootingResult } from '../api/types'

interface Props {
  results: ShootingResult[]
  isClosed: boolean
  editingId?: string
  onEdit: (r: ShootingResult) => void
  onDelete: (id: string) => void
}

export default function ResultsTable({ results, isClosed, editingId, onEdit, onDelete }: Props) {
  return (
    <div className="bg-white rounded-lg shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100">
        <h2 className="font-semibold text-mundyr">
          Результати{' '}
          <span className="text-stal font-normal text-sm">({results.length})</span>
        </h2>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-hrozove-nebo text-white">
            <th className="text-left px-3 py-2.5 font-medium">ПІБ</th>
            <th className="text-left px-3 py-2.5 font-medium">Підрозділ</th>
            <th className="text-center px-3 py-2.5 font-medium">Пост.</th>
            <th className="text-center px-3 py-2.5 font-medium">Влуч.</th>
            <th className="text-center px-3 py-2.5 font-medium">Очки</th>
            <th className="text-center px-3 py-2.5 font-medium">Час</th>
            <th className="text-center px-3 py-2.5 font-medium">Оцінка</th>
            {!isClosed && <th className="px-3 py-2.5" />}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {results.length === 0 && (
            <tr>
              <td colSpan={8} className="text-center py-8 text-stal">
                {isClosed ? 'Результатів немає' : 'Ще немає результатів — внесіть перший'}
              </td>
            </tr>
          )}
          {results.map(r => {
            const name = r.soldier
              ? `${r.soldier.last_name} ${r.soldier.first_name}${r.soldier.patronymic ? ' ' + r.soldier.patronymic : ''}`
              : r.soldier_id.slice(0, 8)
            return (
              <tr
                key={r.id}
                className={`hover:bg-gray-50 ${editingId === r.id ? 'bg-amber-50' : ''}`}
              >
                <td className="px-3 py-2.5 font-medium">{name}</td>
                <td className="px-3 py-2.5 text-stal text-xs">{r.soldier?.unit ?? '—'}</td>
                <td className="px-3 py-2.5 text-center">{r.shots_fired}</td>
                <td className="px-3 py-2.5 text-center">{r.hits_count}</td>
                <td className="px-3 py-2.5 text-center font-mono font-semibold">{r.score}</td>
                <td className="px-3 py-2.5 text-center text-stal">{r.time_seconds ?? '—'}</td>
                <td className="px-3 py-2.5 text-center">
                  <GradeTag grade={r.grade} />
                </td>
                {!isClosed && (
                  <td className="px-3 py-2.5 text-right space-x-2">
                    <button
                      onClick={() => onEdit(r)}
                      className="text-xs text-hrozove-nebo hover:underline"
                    >
                      Ред.
                    </button>
                    <button
                      onClick={() => onDelete(r.id)}
                      className="text-xs text-red-600 hover:underline"
                    >
                      ✕
                    </button>
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
