import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { load, save } from '@/lib/storage'
import { exportToPDF } from '@/lib/pdf'
import { useToast, ToastContainer } from '@/components/Toast'

export const Route = createFileRoute('/loans')({
  component: Loans,
})

interface Loan {
  id: string
  member: string
  date: string
  principal: number
  duration: number
  monthlyPayment: number
  paid: number
  status: 'actif' | 'soldé' | 'retard'
}

const RATE = 0.025 // 2.5% per month simple interest

const calcMonthly = (principal: number, months: number) => {
  if (months <= 0 || principal <= 0) return 0
  const interest = principal * RATE * months
  return (principal + interest) / months
}

const calcTotal = (principal: number, months: number) => {
  if (months <= 0 || principal <= 0) return 0
  return principal + principal * RATE * months
}

const defaultLoans: Loan[] = []

function Loans() {
  const { role, loaded } = useAuth()
  const navigate = useNavigate()
  const { toasts, show, dismiss } = useToast()
  const [loans, setLoans] = useState<Loan[]>(defaultLoans)
  const [form, setForm] = useState({ member: '', principal: '', duration: '12' })
  const [showForm, setShowForm] = useState(false)
  const [exporting, setExporting] = useState(false)

  // Simulator state
  const [simPrincipal, setSimPrincipal] = useState('1000')
  const [simDuration, setSimDuration] = useState('12')

  useEffect(() => {
    if (loaded && !role) navigate({ to: '/' })
  }, [role, loaded])

  useEffect(() => {
    if (loaded) setLoans(load('lp_loans', defaultLoans))
  }, [loaded])

  const isAdmin = role === 'admin'
  const fmt = (n: number) => n.toFixed(2).replace('.', ',') + ' €'

  const addLoan = () => {
    if (!form.member.trim() || !form.principal) return
    const principal = parseFloat(form.principal)
    const duration = parseInt(form.duration) || 12
    const loan: Loan = {
      id: Date.now().toString(),
      member: form.member,
      date: new Date().toISOString().slice(0, 10),
      principal,
      duration,
      monthlyPayment: calcMonthly(principal, duration),
      paid: 0,
      status: 'actif',
    }
    const updated = [...loans, loan]
    setLoans(updated)
    save('lp_loans', updated)
    setForm({ member: '', principal: '', duration: '12' })
    setShowForm(false)
    show('Prêt enregistré ✓')
  }

  const removeLoan = (id: string) => {
    const updated = loans.filter((l) => l.id !== id)
    setLoans(updated)
    save('lp_loans', updated)
  }

  const updateStatus = (id: string, status: Loan['status']) => {
    const updated = loans.map((l) => l.id === id ? { ...l, status } : l)
    setLoans(updated)
    save('lp_loans', updated)
  }

  const updatePaid = (id: string, value: string) => {
    const updated = loans.map((l) => l.id === id ? { ...l, paid: parseFloat(value) || 0 } : l)
    setLoans(updated)
    save('lp_loans', updated)
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      await exportToPDF('loans-table', 'prets-loung-pomieh.pdf')
      show('PDF exporté ✓')
    } catch {
      show('Erreur export PDF', 'error')
    } finally {
      setExporting(false)
    }
  }

  const statusColor: Record<Loan['status'], string> = {
    actif: 'bg-blue-100 text-blue-700',
    soldé: 'bg-emerald-100 text-emerald-700',
    retard: 'bg-red-100 text-red-700',
  }

  const totalPrincipal = loans.reduce((s, l) => s + l.principal, 0)
  const totalInterest = loans.reduce((s, l) => s + l.principal * RATE * l.duration, 0)
  const totalPaid = loans.reduce((s, l) => s + l.paid, 0)

  const simMonthly = calcMonthly(parseFloat(simPrincipal) || 0, parseInt(simDuration) || 12)
  const simTotal = calcTotal(parseFloat(simPrincipal) || 0, parseInt(simDuration) || 12)
  const simInterest = simTotal - (parseFloat(simPrincipal) || 0)

  if (!loaded || !role) return null

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <ToastContainer toasts={toasts} dismiss={dismiss} />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Registre des prêts</h1>
          <p className="text-sm text-gray-500">Taux d'intérêt : 2,5% par mois (mensualités constantes)</p>
        </div>
        <div className="flex gap-2">
          {isAdmin && (
            <button onClick={() => setShowForm(!showForm)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg">
              {showForm ? '✕ Annuler' : '+ Nouveau prêt'}
            </button>
          )}
          <button onClick={handleExport} disabled={exporting}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white text-sm font-medium px-4 py-2 rounded-lg">
            {exporting ? 'Export...' : '📥 PDF'}
          </button>
        </div>
      </div>

      {/* Simulator */}
      <div className="bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-200 rounded-xl p-5 mb-6">
        <h2 className="font-semibold text-indigo-800 mb-4">🧮 Simulateur de prêt (2,5% / mois)</h2>
        <div className="flex flex-wrap gap-4 items-end">
          <div>
            <label className="text-xs text-gray-600 font-medium">Montant (€)</label>
            <input type="number" min="0" value={simPrincipal} onChange={(e) => setSimPrincipal(e.target.value)}
              className="block border border-gray-300 rounded-lg px-3 py-2 text-sm mt-1 w-32 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          </div>
          <div>
            <label className="text-xs text-gray-600 font-medium">Durée (mois)</label>
            <input type="number" min="1" max="60" value={simDuration} onChange={(e) => setSimDuration(e.target.value)}
              className="block border border-gray-300 rounded-lg px-3 py-2 text-sm mt-1 w-24 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          </div>
          <div className="flex gap-4">
            <div className="text-center">
              <p className="text-xs text-gray-500">Mensualité</p>
              <p className="text-xl font-bold text-indigo-700">{fmt(simMonthly)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-gray-500">Intérêts totaux</p>
              <p className="text-xl font-bold text-amber-600">{fmt(simInterest)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-gray-500">Total remboursé</p>
              <p className="text-xl font-bold text-emerald-700">{fmt(simTotal)}</p>
            </div>
          </div>
        </div>
      </div>

      {showForm && isAdmin && (
        <div className="bg-white rounded-xl shadow-sm p-5 mb-6">
          <h3 className="font-semibold text-gray-800 mb-4">Nouveau prêt</h3>
          <div className="flex flex-wrap gap-4 items-end">
            <div>
              <label className="text-xs text-gray-600 font-medium">Membre *</label>
              <input value={form.member} onChange={(e) => setForm({ ...form, member: e.target.value })}
                placeholder="Nom du membre"
                className="block border border-gray-300 rounded-lg px-3 py-2 text-sm mt-1 w-48 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </div>
            <div>
              <label className="text-xs text-gray-600 font-medium">Principal (€) *</label>
              <input type="number" min="0" step="0.01" value={form.principal} onChange={(e) => setForm({ ...form, principal: e.target.value })}
                placeholder="0,00"
                className="block border border-gray-300 rounded-lg px-3 py-2 text-sm mt-1 w-32 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </div>
            <div>
              <label className="text-xs text-gray-600 font-medium">Durée (mois)</label>
              <input type="number" min="1" max="60" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })}
                className="block border border-gray-300 rounded-lg px-3 py-2 text-sm mt-1 w-24 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </div>
            {form.principal && (
              <div className="text-sm text-gray-600">
                Mensualité : <strong className="text-indigo-700">{fmt(calcMonthly(parseFloat(form.principal) || 0, parseInt(form.duration) || 12))}</strong>
                {' '}· Total : <strong>{fmt(calcTotal(parseFloat(form.principal) || 0, parseInt(form.duration) || 12))}</strong>
              </div>
            )}
            <button onClick={addLoan}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-5 py-2 rounded-lg">
              Enregistrer
            </button>
          </div>
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl shadow-sm p-4 text-center">
          <p className="text-xs text-gray-500">Capital prêté</p>
          <p className="text-xl font-bold text-indigo-700">{fmt(totalPrincipal)}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 text-center">
          <p className="text-xs text-gray-500">Intérêts attendus</p>
          <p className="text-xl font-bold text-amber-600">{fmt(totalInterest)}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 text-center">
          <p className="text-xs text-gray-500">Total remboursé</p>
          <p className="text-xl font-bold text-emerald-700">{fmt(totalPaid)}</p>
        </div>
      </div>

      <div id="loans-table" className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-indigo-50 border-b border-indigo-100">
              <th className="text-left px-4 py-3 font-semibold text-gray-700">Membre</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-700">Date</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-700">Capital (€)</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-700">Durée</th>
              <th className="text-right px-4 py-3 font-semibold text-amber-700">Intérêts (€)</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-700">Total dû (€)</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-700">Mensualité (€)</th>
              <th className="text-right px-4 py-3 font-semibold text-emerald-700">Remboursé (€)</th>
              <th className="px-4 py-3 font-semibold text-gray-700">Statut</th>
              {isAdmin && <th className="px-4 py-3"></th>}
            </tr>
          </thead>
          <tbody>
            {loans.length === 0 ? (
              <tr><td colSpan={isAdmin ? 10 : 9} className="px-4 py-8 text-center text-gray-400">Aucun prêt enregistré.</td></tr>
            ) : loans.map((l, i) => {
              const interest = l.principal * RATE * l.duration
              const total = l.principal + interest
              return (
                <tr key={l.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td className="px-4 py-2 font-medium text-gray-800">{l.member}</td>
                  <td className="px-4 py-2 text-gray-600">{l.date}</td>
                  <td className="px-4 py-2 text-right">{fmt(l.principal)}</td>
                  <td className="px-4 py-2 text-right">{l.duration} mois</td>
                  <td className="px-4 py-2 text-right text-amber-700">{fmt(interest)}</td>
                  <td className="px-4 py-2 text-right font-medium">{fmt(total)}</td>
                  <td className="px-4 py-2 text-right">{fmt(l.monthlyPayment)}</td>
                  <td className="px-4 py-2 text-right text-emerald-700">
                    {isAdmin ? (
                      <input type="number" min="0" step="0.01" value={l.paid || ''} onChange={(e) => updatePaid(l.id, e.target.value)}
                        className="border border-gray-200 rounded px-2 py-1 text-sm w-24 text-right focus:outline-none focus:ring-1 focus:ring-indigo-400" />
                    ) : fmt(l.paid)}
                  </td>
                  <td className="px-4 py-2">
                    {isAdmin ? (
                      <select value={l.status} onChange={(e) => updateStatus(l.id, e.target.value as Loan['status'])}
                        className={`text-xs px-2 py-1 rounded-full font-medium border-0 focus:outline-none ${statusColor[l.status]}`}>
                        <option value="actif">actif</option>
                        <option value="soldé">soldé</option>
                        <option value="retard">retard</option>
                      </select>
                    ) : (
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColor[l.status]}`}>{l.status}</span>
                    )}
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-2 text-center">
                      <button onClick={() => removeLoan(l.id)} className="text-red-400 hover:text-red-600 text-lg leading-none">×</button>
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
          {loans.length > 0 && (
            <tfoot>
              <tr className="bg-indigo-900 text-white font-semibold">
                <td colSpan={2} className="px-4 py-2">Total</td>
                <td className="px-4 py-2 text-right">{fmt(totalPrincipal)}</td>
                <td className="px-4 py-2"></td>
                <td className="px-4 py-2 text-right text-amber-300">{fmt(totalInterest)}</td>
                <td className="px-4 py-2 text-right">{fmt(totalPrincipal + totalInterest)}</td>
                <td className="px-4 py-2"></td>
                <td className="px-4 py-2 text-right text-emerald-300">{fmt(totalPaid)}</td>
                <td colSpan={isAdmin ? 2 : 1}></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  )
}
