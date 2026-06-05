import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const { login } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(username, password)
    } catch {
      setError('Невірний логін або пароль')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F4F2] flex items-center justify-center px-4">
      <div className="bg-white rounded-lg shadow-md p-8 w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="text-4xl mb-3">&#128305;</div>
          <h1 className="text-lg font-semibold text-mundyr">Результати стрільби</h1>
          <p className="text-xs text-stal mt-1">Збройні Сили України</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-mundyr mb-1">Логін</label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm
                         focus:outline-none focus:border-zoloto focus:ring-1 focus:ring-zoloto"
              autoFocus
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-mundyr mb-1">Пароль</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm
                         focus:outline-none focus:border-zoloto focus:ring-1 focus:ring-zoloto"
              required
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-zoloto hover:bg-zoloto/90 text-white rounded py-2.5
                       text-sm font-medium transition-colors disabled:opacity-50"
          >
            {loading ? 'Вхід…' : 'Увійти'}
          </button>
        </form>
      </div>
    </div>
  )
}
