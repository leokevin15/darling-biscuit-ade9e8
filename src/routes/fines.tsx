import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { load, save } from '@/lib/storage'
import { exportToPDF } from '@/lib/pdf'
import { useToast, ToastContainer } from '@/components/Toast'

export const Route = createFileRoute('/fines')({
  component: Fines,
})

interface Fine {
  id: string
  date: string
  member: string
  reason: string
  amount: number
  paid: boolean
}

const defaultFines: Fine[] = []

function Fines() {
  const { role, loaded } = useAuth()
  const navigate = useNavigate()
  const { toasts, show, dismiss } = useToast()
  const [fines, setFines] = useState<Fine[]>(defaultFines)
  const [form, setForm] = useState({ member: '', reason: '', amount: '' })
  const [showForm, setShowForm] = useState(false)
  const [filter, setFilter] = useState<'all' | 'unpaid' | 'paid'>('all')
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    if (loaded && !role) navigate({ to: '/' })
  }, [role, loaded])

  useEffect(() => {
    if (loaded) setFines(load('lp_fines', defaultFines))
  }, [loaded])

  const isAdmin = role === 'admin'
  const fmt = (n: number) => n.toFixed(2).replace('.', ',') + ' €'

  const addFine = () => {
    if (!form.member.trim() || !form.reason.trim() || !form.amount) return
    const fine: Fine = {
      id: Date.now().toString(),
      date: new Date().toISOString().slice(0, 10),
      member: form.member,
      reason: form.reason,
      amount: parseFloat(form.amount),
      paid: false,
    }
    const updated = [...fines, fine]
    setFines(updated)
    save('lp_fines', updated)
    setForm({ member: '', reason: '', amount: '' })
    setShowForm(false)
    show('Amende enregistrée ✓')
  }

  const togglePaid = (id: string) => {
    const updated = fines.map((f) => f.id === id ? { ...f, paid: !f.paid } : f)
    setFines(updated)
    save('lp_fines', updated)
    const fine = fines.find((f) => f.id === id)
    if (fine) show(fine.paid ? 'Amende marquée comme non payée' : 'Amende marquée comme payée ✓', 'info')
  }

  const removeFine = (id: string) => {
    const updated = fines.filter((f) => f.id !== id)
    setFines(updated)
    save('lp_fines', updated)
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      await exportToPDF('fines-table', 'amendes-loung-pomieh.pdf')
      show('PDF exporté ✓')
    } catch {
      show('Erreur export PDF', 'error')
    } finally {
      setExporting(false)
    }
  }

  const filtered = fines.filter((f) => {
    if (filter === 'paid') return f.paid
    if (filter === 'unpaid') return !f.paid
    return true
  })

  const totalAmount = fines.reduce((s, f) => s + f.amount, 0)
  const totalPaid = fines.filter((f) => f.paid).reduce((s, f) => s + f.amount, 0)
  const totalUnpaid = totalAmount - totalPaid

  if (!loaded || !role) return null

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <ToastContainer toasts={toasts} dismiss={dismiss} />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Registre des amendes</h1>
          <p className="text-sm text-gray-500">Pénalités et sanctions de l'association</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {isAdmin && (
            <button onClick={() => setShowForm(!showForm)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg">
              {showForm ? '✕ Annuler' : '+ Nouvelle amende'}
            </button>
          )}
          <button onClick={handleExport} disabled={exporting}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white text-sm font-medium px-4 py-2 rounded-lg">
            {exporting ? 'Export...' : '📥 PDF'}
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl shadow-sm p-4 text-center border-l-4 border-gray-400">
          <p className="text-xs text-gray-500">Total amendes</p>
          <p className="text-xl font-bold text-gray-700">{fmt(totalAmount)}</p>
          <p className="text-xs text-gray-400 mt-1">{fines.length} entrée(s)</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 text-center border-l-4 border-emerald-500">
          <p className="text-xs text-emerald-600">Payées</p>
          <p className="text-xl font-bold text-emerald-700">{fmt(totalPaid)}</p>
          <p className="text-xs text-gray-400 mt-1">{fines.filter((f) => f.paid).length} payée(s)</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 text-center border-l-4 border-red-500">
          <p className="text-xs text-red-600">Non payées</p>
          <p className="text-xl font-bold text-red-700">{fmt(totalUnpaid)}</p>
          <p className="text-xs text-gray-400 mt-1">{fines.filter((f) => !f.paid).length} en attente</p>
        </div>
      </div>

      {showForm && isAdmin && (
        <div className="bg-white rounded-xl shadow-sm p-5 mb-6">
          <h3 className="font-semibold text-gray-800 mb-4">Enregistrer une amende</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs text-gray-600 font-medium">Membre *</label>
              <input value={form.member} onChange={(e) => setForm({ ...form, member: e.target.value })}
                placeholder="Nom du membre"
                className="block w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mt-1 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </div>
            <div>
              <label className="text-xs text-gray-600 font-medium">Motif *</label>
              <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="Ex: Retard réunion"
                className="block w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mt-1 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </div>
            <div>
              <label className="text-xs text-gray-600 font-medium">Montant (€) *</label>
              <input type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="0,00"
                className="block w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mt-1 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </div>
          </div>
          <div className="mt-4">
            <button onClick={addFine}
              className="bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-5 py-2 rounded-lg">
              Enregistrer l'amende
            </button>
          </div>
        </div>
      )}

      {/* Filter */}
      <div className="flex gap-2 mb-4">
        {(['all', 'unpaid', 'paid'] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`text-xs px-3 py-1.5 rounded-full font-medium transition-colors ${
              filter === f ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
            }`}>
            {f === 'all' ? 'Toutes' : f === 'unpaid' ? 'Non payées' : 'Payées'}
          </button>
        ))}
      </div>

      <div id="fines-table" className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-red-50 border-b border-red-100">
              <th className="text-left px-4 py-3 font-semibold text-gray-700">Date</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-700">Membre</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-700">Motif</th>
              <th className="text-right px-4 py-3 font-semibold text-red-700">Montant (€)</th>
              <th className="text-center px-4 py-3 font-semibold text-gray-700">Statut</th>
              {isAdmin && <th className="px-4 py-3"></th>}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={isAdmin ? 6 : 5} className="px-4 py-8 text-center text-gray-400">
                Aucune amende {filter === 'paid' ? 'payée' : filter === 'unpaid' ? 'en attente' : 'enregistrée'}.
              </td></tr>
            ) : filtered.map((f, i) => (
              <tr key={f.id} className={`${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'} ${f.paid ? 'opacity-70' : ''}`}>
                <td className="px-4 py-2 text-gray-600">{f.date}</td>
                <td className="px-4 py-2 font-medium text-gray-800">{f.member}</td>
                <td className="px-4 py-2 text-gray-600">{f.reason}</td>
                <td className="px-4 py-2 text-right font-semibold text-red-700">{fmt(f.amount)}</td>
                <td className="px-4 py-2 text-center">
                  <button onClick={() => isAdmin ? togglePaid(f.id) : undefined}
                    className={`text-xs px-3 py-1 rounded-full font-medium transition-colors ${
                      f.paid
                        ? 'bg-emerald-100 text-emerald-700 ' + (isAdmin ? 'hover:bg-emerald-200 cursor-pointer' : 'cursor-default')
                        : 'bg-red-100 text-red-700 ' + (isAdmin ? 'hover:bg-red-200 cursor-pointer' : 'cursor-default')
                    }`}>
                    {f.paid ? '✓ Payée' : '⏳ En attente'}
                  </button>
                </td>
                {isAdmin && (
                  <td className="px-4 py-2 text-center">
                    <button onClick={() => removeFine(f.id)} className="text-red-400 hover:text-red-600 text-lg leading-none">×</button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
          {fines.length > 0 && (
            <tfoot>
              <tr className="bg-gray-900 text-white font-semibold">
                <td colSpan={3} className="px-4 py-2">Total</td>
                <td className="px-4 py-2 text-right text-red-300">{fmt(filtered.reduce((s, f) => s + f.amount, 0))}</td>
                <td colSpan={isAdmin ? 2 : 1}></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  )
}
