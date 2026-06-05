import type { Grade } from '../api/types'

const config: Record<Grade, { label: string; className: string }> = {
  excellent:      { label: 'Відмінно',    className: 'bg-green-800 text-white' },
  good:           { label: 'Добре',       className: 'bg-blue-900 text-white' },
  satisfactory:   { label: 'Задовільно',  className: 'bg-amber-800 text-white' },
  unsatisfactory: { label: 'Незадовільно', className: 'bg-[#671318] text-white' },
}

export default function GradeTag({ grade }: { grade: Grade }) {
  const { label, className } = config[grade]
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${className}`}>
      {label}
    </span>
  )
}
