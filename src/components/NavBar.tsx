import { Link, useRouterState } from '@tanstack/react-router'
import { logout } from '@/lib/auth'
import type { Role } from '@/lib/auth'
import { useNavigate } from '@tanstack/react-router'

const links = [
  { to: '/dashboard', label: 'Tableau de bord' },
  { to: '/report', label: 'Rapport mensuel' },
  { to: '/social-fund', label: 'Fonds social' },
  { to: '/receipt', label: 'Reçus' },
  { to: '/loans', label: 'Prêts' },
  { to: '/fines', label: 'Amendes' },
]

export function NavBar({ role }: { role: Role }) {
  const navigate = useNavigate()
  const state = useRouterState()
  const pathname = state.location.pathname

  const handleLogout = () => {
    logout()
    navigate({ to: '/' })
  }

  if (!role) return null

  return (
    <nav className="sticky top-0 z-40 bg-indigo-900 shadow-lg">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-14">
          <div className="flex items-center gap-1 overflow-x-auto">
            <span className="text-white font-bold text-sm mr-3 whitespace-nowrap hidden sm:block">Lôung Pômieh</span>
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap transition-colors ${
                  pathname === l.to
                    ? 'bg-white text-indigo-900'
                    : 'text-indigo-200 hover:text-white hover:bg-indigo-700'
                }`}
              >
                {l.label}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-2 ml-2 shrink-0">
            <span className="text-xs text-indigo-300 hidden sm:block">
              {role === 'admin' ? '👑 Admin' : '👤 Membre'}
            </span>
            <button
              onClick={handleLogout}
              className="text-xs text-indigo-200 hover:text-white border border-indigo-600 hover:border-indigo-400 px-2 py-1 rounded transition-colors"
            >
              Déconnexion
            </button>
          </div>
        </div>
      </div>
    </nav>
  )
}
