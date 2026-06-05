export type Grade = 'excellent' | 'good' | 'satisfactory' | 'unsatisfactory'
export type WeaponType = 'pistol' | 'rifle' | 'sniper'
export type ExerciseType = 'VPS' | 'VNS' | 'VKS'
export type UserRole = 'admin' | 'instructor'
export type SessionStatus = 'open' | 'closed'

export interface User {
  id: string
  username: string
  full_name: string
  role: UserRole
  is_active: boolean
  created_at: string
}

export interface Soldier {
  id: string
  last_name: string
  first_name: string
  patronymic?: string
  military_id?: string
  unit: string
  weapon_type: WeaponType
  is_active: boolean
  created_at: string
}

export interface Weapon {
  id: string
  code: string
  name: string
  weapon_type: WeaponType
  caliber?: string
  effective_range_m?: number
  magazine_capacity?: number
  weight_kg?: number
  muzzle_velocity_ms?: number
  fire_modes?: string
  length_mm?: number
  barrel_length_mm?: number
  description?: string
  instructions?: string
  safety_rules?: string
  image_url?: string
  is_active: boolean
}

export interface ScoringZone {
  zone: string
  points: number
  description?: string
}

export interface Target {
  id: string
  code: string
  name: string
  width_cm?: number
  height_cm?: number
  scoring_zones?: ScoringZone[]
  description?: string
  scoring_instructions?: string
  image_url?: string
  is_active: boolean
}

export interface Exercise {
  id: string
  code: string
  name: string
  exercise_type: ExerciseType
  weapon_type: WeaponType
  total_shots: number
  max_score: number
  grade_excellent: number
  grade_good: number
  grade_satisfactory: number
  description?: string
  weapon_id?: string
  target_id?: string
  instructions?: string
  safety_rules?: string
  distance_m?: number
  time_limit_seconds?: number
  is_active: boolean
  weapon?: Weapon
  target?: Target
}

export interface ShootingSession {
  id: string
  instructor_id: string
  exercise_id: string
  exercise?: Exercise
  session_date: string
  location?: string
  status: SessionStatus
  notes?: string
  created_at: string
  results?: ShootingResult[]
}

export interface ShootingResult {
  id: string
  session_id: string
  soldier_id: string
  soldier?: Soldier
  shots_fired: number
  hits_count: number
  score: number
  time_seconds?: number
  series_data?: Array<{ series: number; score: number }>
  grade: Grade
  notes?: string
  created_at: string
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  pages: number
}

export interface NoteAuthor {
  id: string
  full_name: string
}

export interface SoldierNote {
  id: string
  soldier_id: string
  author_id: string | null
  author: NoteAuthor | null
  text: string
  created_at: string
}

export interface SoldierStats {
  total_sessions: number
  average_score: number
  best_score: number
  grade_distribution: Record<Grade, { count: number; percent: number }>
  score_trend: Array<{ date: string; score: number; exercise_code: string }>
  by_exercise_type: Record<ExerciseType, { sessions: number; avg_score: number }>
  results: Array<{
    date: string
    exercise_code: string
    score: number
    grade: Grade
    hits_count: number
    shots_fired: number
    time_seconds?: number
  }>
}
