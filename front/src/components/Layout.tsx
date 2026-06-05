import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const navItems = [
  { to: '/soldiers',  label: 'Солдати' },
  { to: '/sessions',  label: 'Сесії' },
  { to: '/reports',   label: 'Звіти' },
]

const adminItems = [
  { to: '/exercises', label: 'Вправи' },
  { to: '/weapons',   label: 'Зброя' },
  { to: '/targets',   label: 'Мішені' },
  { to: '/users',     label: 'Користувачі' },
]

export default function Layout() {
  const { user, logout } = useAuth()

  const items = user?.role === 'admin' ? [...navItems, ...adminItems] : navItems

  return (
    <div className="flex min-h-screen">
      <aside className="w-56 bg-mundyr text-white flex flex-col shrink-0">
        <div className="px-4 py-5 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span className="text-xl">&#128305;</span>
            <div className="leading-tight">
              <div className="text-xs font-semibold uppercase tracking-wide text-white/70">ЗСУ</div>
              <div className="text-sm font-semibold">Результати стрільби</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-2 py-3 space-y-0.5">
          {items.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center px-3 py-2 rounded text-sm transition-colors ${
                  isActive
                    ? 'bg-zoloto text-white font-medium'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="px-4 py-3 border-t border-white/10 text-xs">
          <div className="text-white/60 truncate mb-1">{user?.full_name}</div>
          <button
            onClick={logout}
            className="text-white/40 hover:text-white transition-colors"
          >
            Вийти
          </button>
        </div>
      </aside>

      <main className="flex-1 bg-[#F5F4F2] overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
