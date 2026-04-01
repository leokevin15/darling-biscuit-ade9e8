import { createFileRoute, useNavigate, Link } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'

export const Route = createFileRoute('/dashboard')({
  component: Dashboard,
})

const sections = [
  {
    to: '/report',
    title: 'Rapport mensuel',
    icon: '📊',
    desc: 'Cotisations et fonds des membres par mois',
    color: 'from-blue-500 to-blue-600',
  },
  {
    to: '/social-fund',
    title: 'Fonds social',
    icon: '💰',
    desc: 'Caisse et collecte PayPal en ligne',
    color: 'from-emerald-500 to-emerald-600',
  },
  {
    to: '/receipt',
    title: 'Reçus',
    icon: '🧾',
    desc: 'Génération et export PDF des reçus',
    color: 'from-amber-500 to-amber-600',
  },
  {
    to: '/loans',
    title: 'Prêts',
    icon: '🏦',
    desc: 'Tableau des prêts à 2,5% d\'intérêt',
    color: 'from-violet-500 to-violet-600',
  },
  {
    to: '/fines',
    title: 'Amendes',
    icon: '⚠️',
    desc: 'Registre des amendes et pénalités',
    color: 'from-red-500 to-red-600',
  },
]

function Dashboard() {
  const { role, loaded } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (loaded && !role) navigate({ to: '/' })
  }, [role, loaded])

  if (!loaded || !role) return null

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Tableau de bord</h1>
        <p className="text-gray-500 mt-1">
          Association Lôung Pômieh —{' '}
          {role === 'admin' ? (
            <span className="text-indigo-600 font-medium">Mode administrateur</span>
          ) : (
            <span className="text-gray-600 font-medium">Mode consultation</span>
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {sections.map((s) => (
          <Link
            key={s.to}
            to={s.to}
            className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow overflow-hidden group"
          >
            <div className={`bg-gradient-to-r ${s.color} p-5`}>
              <span className="text-3xl">{s.icon}</span>
            </div>
            <div className="p-5">
              <h2 className="font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors">
                {s.title}
              </h2>
              <p className="text-sm text-gray-500 mt-1">{s.desc}</p>
            </div>
          </Link>
        ))}
      </div>

      {role === 'admin' && (
        <div className="mt-8 bg-indigo-50 border border-indigo-200 rounded-xl p-5">
          <h3 className="font-semibold text-indigo-800 mb-2">🔑 Accès administrateur</h3>
          <p className="text-sm text-indigo-700">
            Vous pouvez modifier les tableaux, ajouter des lignes et colonnes, exporter en PDF et sauvegarder les données.
          </p>
        </div>
      )}
    </div>
  )
}
