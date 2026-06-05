import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, BarChart, Bar, ReferenceLine, CartesianGrid,
} from 'recharts'
import type { Grade, ExerciseType } from '../api/types'

const GRADE_COLORS: Record<Grade, string> = {
  excellent:      '#166534',
  good:           '#1e3a5f',
  satisfactory:   '#92400e',
  unsatisfactory: '#671318',
}

const GRADE_LABELS: Record<Grade, string> = {
  excellent: 'Відмінно', good: 'Добре',
  satisfactory: 'Задовільно', unsatisfactory: 'Незадовільно',
}

const TYPE_LABELS: Record<string, string> = { VPS: 'ВПС', VNS: 'ВНС', VKS: 'ВКС' }

interface ResultItem {
  date: string
  shots_fired: number
  hits_count: number
  score: number
}

interface Props {
  scoreTrend: Array<{ date: string; score: number; exercise_code: string }>
  gradeDistribution: Record<Grade, { count: number; percent: number }>
  byExerciseType?: Record<string, { sessions: number; avg_score: number }>
  results?: ResultItem[]
  averageScore?: number
}

export default function StatChart({ scoreTrend, gradeDistribution, byExerciseType, results, averageScore }: Props) {
  const pieData = (Object.keys(GRADE_LABELS) as Grade[])
    .filter(g => gradeDistribution[g]?.count > 0)
    .map(g => ({
      name:  GRADE_LABELS[g],
      value: gradeDistribution[g].count,
      color: GRADE_COLORS[g],
    }))

  // Sequential index as X-axis so same-date or single-point data renders correctly
  const scoreTrendData = scoreTrend.map((p, i) => ({ ...p, _seq: i }))

  const hitRateData = results
    ? [...results]
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-10)
        .map((r, i) => ({
          _seq: i,
          date: r.date,
          hitRate: r.shots_fired > 0 ? Math.round((r.hits_count / r.shots_fired) * 100) : 0,
        }))
    : []

  const typeChartData = byExerciseType
    ? Object.entries(byExerciseType).map(([type, v]) => ({
        name: TYPE_LABELS[type as ExerciseType] ?? type,
        avg: Math.round(v.avg_score * 10) / 10,
        sessions: v.sessions,
      }))
    : []

  const scoreXProps = {
    dataKey: '_seq' as const,
    type: 'number' as const,
    domain: [0, Math.max(scoreTrendData.length - 1, 1)] as [number, number],
    ticks: scoreTrendData.map(d => d._seq),
    allowDecimals: false,
    tick: { fontSize: 10 },
    tickFormatter: (v: number) => scoreTrendData[v]?.date?.slice(5) ?? '',
  }

  const hitRateXProps = {
    dataKey: '_seq' as const,
    type: 'number' as const,
    domain: [0, Math.max(hitRateData.length - 1, 1)] as [number, number],
    ticks: hitRateData.map(d => d._seq),
    allowDecimals: false,
    tick: { fontSize: 10 },
    tickFormatter: (v: number) => hitRateData[v]?.date?.slice(5) ?? '',
  }

  return (
    <div className="grid md:grid-cols-2 gap-4">
      {/* Score trend */}
      <div className="bg-white rounded-lg shadow-sm p-4">
        <h2 className="font-semibold text-mundyr mb-3 text-sm">Динаміка балів (останні 10)</h2>
        {scoreTrendData.length === 0 ? (
          <p className="text-stal text-sm">Недостатньо даних</p>
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={scoreTrendData} margin={{ left: -10, right: 30 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis {...scoreXProps} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip
                formatter={(v: number) => [v, 'Очки']}
                labelFormatter={(v: number) => {
                  const item = scoreTrendData[v as number]
                  if (!item) return String(v)
                  return item.exercise_code ? `${item.date} · ${item.exercise_code}` : item.date
                }}
              />
              {averageScore !== undefined && (
                <ReferenceLine
                  y={averageScore}
                  stroke="#94a3b8"
                  strokeDasharray="4 4"
                  label={{ value: `~${averageScore.toFixed(1)}`, position: 'right', fontSize: 9, fill: '#94a3b8' }}
                />
              )}
              <Line
                type="monotone"
                dataKey="score"
                stroke="#F39200"
                strokeWidth={2}
                dot={{ fill: '#F39200', r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Grade distribution */}
      <div className="bg-white rounded-lg shadow-sm p-4">
        <h2 className="font-semibold text-mundyr mb-3 text-sm">Розподіл оцінок</h2>
        {pieData.length === 0 ? (
          <p className="text-stal text-sm">Немає даних</p>
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={pieData}
                dataKey="value"
                cx="50%" cy="50%"
                outerRadius={65}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                labelLine={false}
              >
                {pieData.map(entry => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Legend iconType="circle" iconSize={8} />
              <Tooltip formatter={(v: number) => [v, 'Разів']} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Hit rate trend */}
      {hitRateData.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm p-4">
          <h2 className="font-semibold text-mundyr mb-3 text-sm">Точність влучень (%, останні 10)</h2>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={hitRateData} margin={{ left: -10, right: 30 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis {...hitRateXProps} />
              <YAxis tick={{ fontSize: 10 }} domain={[0, 100]} unit="%" />
              <Tooltip
                formatter={(v: number) => [`${v}%`, 'Влучень']}
                labelFormatter={(v: number) => hitRateData[v as number]?.date ?? String(v)}
              />
              <ReferenceLine
                y={50}
                stroke="#ef4444"
                strokeDasharray="4 4"
                label={{ value: '50%', position: 'right', fontSize: 9, fill: '#ef4444' }}
              />
              <Line
                type="monotone"
                dataKey="hitRate"
                stroke="#1e3a5f"
                strokeWidth={2}
                dot={{ fill: '#1e3a5f', r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* By exercise type */}
      {typeChartData.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm p-4">
          <h2 className="font-semibold text-mundyr mb-3 text-sm">Середній бал за типом вправ</h2>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={typeChartData} margin={{ left: -10, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip
                formatter={(v: number, _name, props) => [
                  v,
                  `Сер. очки · ${(props.payload as { sessions: number }).sessions} сес.`,
                ]}
              />
              <Bar dataKey="avg" name="Сер. очки" fill="#1e3a5f" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
