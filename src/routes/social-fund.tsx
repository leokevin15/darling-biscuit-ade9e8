import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { load, save } from '@/lib/storage'
import { exportToPDF } from '@/lib/pdf'
import { useToast, ToastContainer } from '@/components/Toast'

export const Route = createFileRoute('/social-fund')({
  component: SocialFund,
})

interface Transaction {
  id: string
  date: string
  description: string
  credit: number
  debit: number
}

const defaultTransactions: Transaction[] = [
  { id: '1', date: '2026-01-01', description: 'Solde initial', credit: 0, debit: 0 },
]

function SocialFund() {
  const { role, loaded } = useAuth()
  const navigate = useNavigate()
  const { toasts, show, dismiss } = useToast()
  const [transactions, setTransactions] = useState<Transaction[]>(defaultTransactions)
  const [newRow, setNewRow] = useState({ date: '', description: '', credit: '', debit: '' })
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    if (loaded && !role) navigate({ to: '/' })
  }, [role, loaded])

  useEffect(() => {
    if (loaded) setTransactions(load('lp_fund', defaultTransactions))
  }, [loaded])

  const isAdmin = role === 'admin'
  const fmt = (n: number) => n.toFixed(2).replace('.', ',') + ' €'

  const totalCredit = transactions.reduce((s, t) => s + t.credit, 0)
  const totalDebit = transactions.reduce((s, t) => s + t.debit, 0)
  const balance = totalCredit - totalDebit

  const addRow = () => {
    if (!newRow.description.trim()) return
    const t: Transaction = {
      id: Date.now().toString(),
      date: newRow.date || new Date().toISOString().slice(0, 10),
      description: newRow.description,
      credit: parseFloat(newRow.credit) || 0,
      debit: parseFloat(newRow.debit) || 0,
    }
    setTransactions((prev) => [...prev, t])
    setNewRow({ date: '', description: '', credit: '', debit: '' })
  }

  const removeRow = (id: string) => setTransactions((t) => t.filter((x) => x.id !== id))

  const updateRow = (id: string, field: keyof Transaction, value: string) => {
    setTransactions((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, [field]: field === 'credit' || field === 'debit' ? parseFloat(value) || 0 : value }
          : t
      )
    )
  }

  const handleSave = () => {
    save('lp_fund', transactions)
    show('Caisse sauvegardée ✓')
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      await exportToPDF('fund-table', 'fonds-social-loung-pomieh.pdf')
      show('PDF exporté ✓')
    } catch {
      show('Erreur export PDF', 'error')
    } finally {
      setExporting(false)
    }
  }

  if (!loaded || !role) return null

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <ToastContainer toasts={toasts} dismiss={dismiss} />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Fonds social / Caisse</h1>
          <p className="text-sm text-gray-500">Registre des entrées et sorties</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {isAdmin && (
            <button onClick={handleSave} className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg">
              💾 Sauvegarder
            </button>
          )}
          <button onClick={handleExport} disabled={exporting} className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white text-sm font-medium px-4 py-2 rounded-lg">
            {exporting ? 'Export...' : '📥 Exporter PDF'}
          </button>
        </div>
      </div>

      {/* PayPal Pool Banner */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-5 mb-6 text-white">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-bold text-lg">💳 Collecte PayPal en ligne</h2>
            <p className="text-blue-100 text-sm mt-1">Contribuez au fonds social de l'association via PayPal</p>
          </div>
          <a
            href="https://www.paypal.com/pool/9nVdeZJvpm?sr=ancr"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-white text-blue-700 font-semibold px-5 py-2.5 rounded-lg hover:bg-blue-50 transition-colors shadow"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M7.076 21.337H2.47a.641.641 0 0 1-.633-.74L4.944.901C5.026.382 5.474 0 5.998 0h7.46c2.57 0 4.578.543 5.69 1.81 1.01 1.15 1.304 2.42 1.012 4.287-.023.143-.047.288-.077.437-.983 5.05-4.349 6.797-8.647 6.797h-2.19c-.524 0-.968.382-1.05.9l-1.12 7.106zm14.146-14.42a3.35 3.35 0 0 0-.607-.541c-.013.076-.026.175-.041.254-.93 4.778-4.005 7.201-9.138 7.201h-2.19a.563.563 0 0 0-.556.479l-1.187 7.527h-.506l-.24 1.516a.56.56 0 0 0 .554.647h3.882c.46 0 .85-.334.922-.788.06-.26.76-4.852.816-5.09a.932.932 0 0 1 .923-.788h.58c3.76 0 6.705-1.528 7.565-5.946.36-1.847.174-3.388-.777-4.471z"/>
            </svg>
            Accéder au pool PayPal
          </a>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center">
          <p className="text-sm text-emerald-600 font-medium">Total Entrées</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{fmt(totalCredit)}</p>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
          <p className="text-sm text-red-600 font-medium">Total Sorties</p>
          <p className="text-2xl font-bold text-red-700 mt-1">{fmt(totalDebit)}</p>
        </div>
        <div className={`${balance >= 0 ? 'bg-blue-50 border-blue-200' : 'bg-orange-50 border-orange-200'} border rounded-xl p-4 text-center`}>
          <p className={`text-sm font-medium ${balance >= 0 ? 'text-blue-600' : 'text-orange-600'}`}>Solde</p>
          <p className={`text-2xl font-bold mt-1 ${balance >= 0 ? 'text-blue-700' : 'text-orange-700'}`}>{fmt(balance)}</p>
        </div>
      </div>

      <div id="fund-table" className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-indigo-50 border-b border-indigo-100">
              <th className="text-left px-4 py-3 font-semibold text-gray-700">Date</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-700">Description</th>
              <th className="text-right px-4 py-3 font-semibold text-emerald-700">Entrée (€)</th>
              <th className="text-right px-4 py-3 font-semibold text-red-700">Sortie (€)</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-700">Solde cumulé (€)</th>
              {isAdmin && <th className="px-4 py-3"></th>}
            </tr>
          </thead>
          <tbody>
            {transactions.map((t, i) => {
              const cumulative = transactions.slice(0, i + 1).reduce((s, x) => s + x.credit - x.debit, 0)
              return (
                <tr key={t.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td className="px-4 py-2">
                    {isAdmin ? (
                      <input type="date" value={t.date} onChange={(e) => updateRow(t.id, 'date', e.target.value)}
                        className="border border-gray-200 rounded px-2 py-1 text-sm w-36 focus:outline-none focus:ring-1 focus:ring-indigo-400" />
                    ) : t.date}
                  </td>
                  <td className="px-4 py-2">
                    {isAdmin ? (
                      <input value={t.description} onChange={(e) => updateRow(t.id, 'description', e.target.value)}
                        className="border border-gray-200 rounded px-2 py-1 text-sm w-full focus:outline-none focus:ring-1 focus:ring-indigo-400" />
                    ) : t.description}
                  </td>
                  <td className="px-4 py-2 text-right text-emerald-700">
                    {isAdmin ? (
                      <input type="number" min="0" step="0.01" value={t.credit || ''} onChange={(e) => updateRow(t.id, 'credit', e.target.value)}
                        className="border border-gray-200 rounded px-2 py-1 text-sm w-24 text-right focus:outline-none focus:ring-1 focus:ring-indigo-400" />
                    ) : fmt(t.credit)}
                  </td>
                  <td className="px-4 py-2 text-right text-red-700">
                    {isAdmin ? (
                      <input type="number" min="0" step="0.01" value={t.debit || ''} onChange={(e) => updateRow(t.id, 'debit', e.target.value)}
                        className="border border-gray-200 rounded px-2 py-1 text-sm w-24 text-right focus:outline-none focus:ring-1 focus:ring-indigo-400" />
                    ) : fmt(t.debit)}
                  </td>
                  <td className={`px-4 py-2 text-right font-medium ${cumulative >= 0 ? 'text-blue-700' : 'text-red-700'}`}>
                    {fmt(cumulative)}
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-2 text-center">
                      <button onClick={() => removeRow(t.id)} className="text-red-400 hover:text-red-600 text-lg leading-none">×</button>
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr className="bg-indigo-900 text-white font-semibold">
              <td colSpan={2} className="px-4 py-2">Total</td>
              <td className="px-4 py-2 text-right text-emerald-300">{fmt(totalCredit)}</td>
              <td className="px-4 py-2 text-right text-red-300">{fmt(totalDebit)}</td>
              <td className={`px-4 py-2 text-right ${balance >= 0 ? 'text-blue-300' : 'text-orange-300'}`}>{fmt(balance)}</td>
              {isAdmin && <td />}
            </tr>
          </tfoot>
        </table>
      </div>

      {isAdmin && (
        <div className="mt-4 bg-white rounded-xl shadow-sm p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Ajouter une ligne</h3>
          <div className="flex flex-wrap gap-2 items-end">
            <div>
              <label className="text-xs text-gray-500">Date</label>
              <input type="date" value={newRow.date} onChange={(e) => setNewRow({ ...newRow, date: e.target.value })}
                className="block border border-gray-300 rounded-lg px-3 py-1.5 text-sm mt-1 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </div>
            <div className="flex-1 min-w-40">
              <label className="text-xs text-gray-500">Description</label>
              <input value={newRow.description} onChange={(e) => setNewRow({ ...newRow, description: e.target.value })}
                placeholder="Ex: Cotisation janvier"
                className="block w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm mt-1 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </div>
            <div>
              <label className="text-xs text-gray-500">Entrée (€)</label>
              <input type="number" min="0" step="0.01" value={newRow.credit} onChange={(e) => setNewRow({ ...newRow, credit: e.target.value })}
                placeholder="0,00"
                className="block border border-gray-300 rounded-lg px-3 py-1.5 text-sm mt-1 w-28 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </div>
            <div>
              <label className="text-xs text-gray-500">Sortie (€)</label>
              <input type="number" min="0" step="0.01" value={newRow.debit} onChange={(e) => setNewRow({ ...newRow, debit: e.target.value })}
                placeholder="0,00"
                className="block border border-gray-300 rounded-lg px-3 py-1.5 text-sm mt-1 w-28 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </div>
            <button onClick={addRow}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-1.5 rounded-lg mt-1">
              + Ajouter
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
