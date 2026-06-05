import api from './client'
import type {
  User, Soldier, Weapon, Target, Exercise, ShootingSession, ShootingResult,
  PaginatedResponse, SoldierStats, SoldierNote,
} from './types'

export const authApi = {
  login: (username: string, password: string) =>
    api.post<{ access_token: string; token_type: string }>('/auth/login', { username, password }),
  me: () => api.get<User>('/auth/me'),
}

export const soldiersApi = {
  list: (params?: {
    search?: string; unit?: string; weapon_type?: string
    page?: number; limit?: number; include_inactive?: boolean
  }) => api.get<PaginatedResponse<Soldier>>('/soldiers', { params }),
  get:        (id: string) => api.get<Soldier>(`/soldiers/${id}`),
  create:     (data: Omit<Soldier, 'id' | 'is_active' | 'created_at'>) =>
    api.post<Soldier>('/soldiers', data),
  update:     (id: string, data: Partial<Soldier>) =>
    api.put<Soldier>(`/soldiers/${id}`, data),
  deactivate: (id: string) => api.patch(`/soldiers/${id}/deactivate`),
  stats:      (id: string) => api.get<SoldierStats>(`/soldiers/${id}/stats`),
}

export const weaponsApi = {
  list: (params?: { weapon_type?: string; is_active?: boolean }) =>
    api.get<Weapon[]>('/weapons', { params }),
  get:    (id: string) => api.get<Weapon>(`/weapons/${id}`),
  create: (data: Omit<Weapon, 'id' | 'is_active'>) => api.post<Weapon>('/weapons', data),
  update: (id: string, data: Partial<Weapon>) => api.put<Weapon>(`/weapons/${id}`, data),
}

export const targetsApi = {
  list: (params?: { is_active?: boolean }) =>
    api.get<Target[]>('/targets', { params }),
  get:    (id: string) => api.get<Target>(`/targets/${id}`),
  create: (data: Omit<Target, 'id' | 'is_active'>) => api.post<Target>('/targets', data),
  update: (id: string, data: Partial<Target>) => api.put<Target>(`/targets/${id}`, data),
}

export const exercisesApi = {
  list: (params?: { type?: string; weapon_type?: string; is_active?: boolean }) =>
    api.get<Exercise[]>('/exercises', { params }),
  get:    (id: string) => api.get<Exercise>(`/exercises/${id}`),
  create: (data: Omit<Exercise, 'id' | 'is_active' | 'weapon' | 'target'>) =>
    api.post<Exercise>('/exercises', data),
  update: (id: string, data: Partial<Exercise>) => api.put<Exercise>(`/exercises/${id}`, data),
}

export const sessionsApi = {
  list: (params?: {
    date_from?: string; date_to?: string; exercise_id?: string
    page?: number; limit?: number
  }) => api.get<PaginatedResponse<ShootingSession>>('/sessions', { params }),
  get:    (id: string) => api.get<ShootingSession>(`/sessions/${id}`),
  create: (data: { exercise_id: string; session_date: string; location?: string; notes?: string }) =>
    api.post<ShootingSession>('/sessions', data),
  close:  (id: string) => api.patch(`/sessions/${id}/close`),
  delete: (id: string) => api.delete(`/sessions/${id}`),
  addResult: (sessionId: string, data: {
    soldier_id: string; shots_fired: number; hits_count: number
    score: number; time_seconds?: number; series_data?: unknown; notes?: string
  }) => api.post<ShootingResult>(`/sessions/${sessionId}/results`, data),
  updateResult: (sessionId: string, resultId: string, data: Partial<ShootingResult>) =>
    api.put<ShootingResult>(`/sessions/${sessionId}/results/${resultId}`, data),
  deleteResult: (sessionId: string, resultId: string) =>
    api.delete(`/sessions/${sessionId}/results/${resultId}`),
}

export const usersApi = {
  list: (params?: { page?: number; limit?: number }) =>
    api.get<PaginatedResponse<User>>('/users', { params }),
  create: (data: { username: string; full_name: string; password: string; role: string }) =>
    api.post<User>('/users', data),
  update: (id: string, data: { full_name?: string; role?: string; is_active?: boolean }) =>
    api.put<User>(`/users/${id}`, data),
  changePassword: (id: string, password: string) =>
    api.patch(`/users/${id}/password`, { password }),
}

export const notesApi = {
  list:   (soldierId: string) =>
    api.get<SoldierNote[]>(`/soldiers/${soldierId}/notes`),
  create: (soldierId: string, text: string) =>
    api.post<SoldierNote>(`/soldiers/${soldierId}/notes`, { text }),
  delete: (soldierId: string, noteId: string) =>
    api.delete(`/soldiers/${soldierId}/notes/${noteId}`),
}

export const reportsApi = {
  sessionExcel: (id: string) =>
    api.get(`/reports/session/${id}/excel`, { responseType: 'blob' }),
  soldierExcel: (id: string) =>
    api.get(`/reports/soldier/${id}/excel`, { responseType: 'blob' }),
  unitExcel: (unit: string, dateFrom: string, dateTo: string) =>
    api.get('/reports/unit/excel', {
      params: { unit, date_from: dateFrom, date_to: dateTo },
      responseType: 'blob',
    }),
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
