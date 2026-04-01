import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { load, save } from '@/lib/storage'
import { exportToPDF } from '@/lib/pdf'
import { useToast, ToastContainer } from '@/components/Toast'

export const Route = createFileRoute('/receipt')({
  component: Receipt,
})

interface ReceiptRecord {
  id: string
  number: string
  date: string
  member: string
  description: string
  amount: number
  type: 'cotisation' | 'fonds' | 'prêt' | 'amende' | 'autre'
}

const defaultReceipts: ReceiptRecord[] = []

function Receipt() {
  const { role, loaded } = useAuth()
  const navigate = useNavigate()
  const { toasts, show, dismiss } = useToast()
  const [receipts, setReceipts] = useState<ReceiptRecord[]>(defaultReceipts)
  const [selected, setSelected] = useState<ReceiptRecord | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ member: '', description: '', amount: '', type: 'cotisation' as ReceiptRecord['type'] })
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    if (loaded && !role) navigate({ to: '/' })
  }, [role, loaded])

  useEffect(() => {
    if (loaded) setReceipts(load('lp_receipts', defaultReceipts))
  }, [loaded])

  const isAdmin = role === 'admin'
  const fmt = (n: number) => n.toFixed(2).replace('.', ',') + ' €'

  const addReceipt = () => {
    if (!form.member.trim() || !form.amount) return
    const count = receipts.length + 1
    const rec: ReceiptRecord = {
      id: Date.now().toString(),
      number: `LP-${new Date().getFullYear()}-${String(count).padStart(4, '0')}`,
      date: new Date().toISOString().slice(0, 10),
      member: form.member,
      description: form.description,
      amount: parseFloat(form.amount),
      type: form.type,
    }
    const updated = [...receipts, rec]
    setReceipts(updated)
    save('lp_receipts', updated)
    setForm({ member: '', description: '', amount: '', type: 'cotisation' })
    setShowForm(false)
    show('Reçu créé ✓')
  }

  const removeReceipt = (id: string) => {
    const updated = receipts.filter((r) => r.id !== id)
    setReceipts(updated)
    save('lp_receipts', updated)
    if (selected?.id === id) setSelected(null)
  }

  const handleExportSelected = async () => {
    if (!selected) return
    setExporting(true)
    try {
      await exportToPDF('receipt-preview', `recu-${selected.number}.pdf`)
      show('Reçu exporté en PDF ✓')
    } catch {
      show('Erreur export PDF', 'error')
    } finally {
      setExporting(false)
    }
  }

  const typeLabel: Record<ReceiptRecord['type'], string> = {
    cotisation: 'Cotisation',
    fonds: 'Fonds',
    'prêt': 'Prêt',
    amende: 'Amende',
    autre: 'Autre',
  }

  if (!loaded || !role) return null

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <ToastContainer toasts={toasts} dismiss={dismiss} />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reçus</h1>
          <p className="text-sm text-gray-500">Gestion et export des reçus de paiement</p>
        </div>
        {isAdmin && (
          <button onClick={() => setShowForm(!showForm)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg">
            {showForm ? '✕ Annuler' : '+ Nouveau reçu'}
          </button>
        )}
      </div>

      {showForm && isAdmin && (
        <div className="bg-white rounded-xl shadow-sm p-5 mb-6">
          <h3 className="font-semibold text-gray-800 mb-4">Créer un reçu</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-600 font-medium">Membre *</label>
              <input value={form.member} onChange={(e) => setForm({ ...form, member: e.target.value })}
                placeholder="Nom du membre"
                className="block w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mt-1 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </div>
            <div>
              <label className="text-xs text-gray-600 font-medium">Montant *</label>
              <input type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="0,00"
                className="block w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mt-1 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </div>
            <div>
              <label className="text-xs text-gray-600 font-medium">Type</label>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as ReceiptRecord['type'] })}
                className="block w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mt-1 focus:outline-none focus:ring-2 focus:ring-indigo-400">
                {(Object.keys(typeLabel) as ReceiptRecord['type'][]).map((t) => (
                  <option key={t} value={t}>{typeLabel[t]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-600 font-medium">Description</label>
              <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Ex: Cotisation janvier 2026"
                className="block w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mt-1 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button onClick={addReceipt} className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-5 py-2 rounded-lg">
              Créer le reçu
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* List */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
            <span className="font-semibold text-gray-700 text-sm">Liste des reçus ({receipts.length})</span>
          </div>
          {receipts.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-sm">
              Aucun reçu. {isAdmin ? 'Cliquez sur "+ Nouveau reçu" pour commencer.' : ''}
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {receipts.map((r) => (
                <div key={r.id}
                  onClick={() => setSelected(r)}
                  className={`px-4 py-3 cursor-pointer hover:bg-indigo-50 transition-colors flex items-center justify-between ${selected?.id === r.id ? 'bg-indigo-50 border-l-4 border-indigo-500' : ''}`}
                >
                  <div>
                    <p className="font-medium text-gray-800 text-sm">{r.number}</p>
                    <p className="text-xs text-gray-500">{r.member} · {r.date}</p>
                    <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded">{typeLabel[r.type]}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-800">{fmt(r.amount)}</span>
                    {isAdmin && (
                      <button onClick={(e) => { e.stopPropagation(); removeReceipt(r.id) }}
                        className="text-red-400 hover:text-red-600 text-lg leading-none">×</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Receipt Preview */}
        {selected && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <button onClick={handleExportSelected} disabled={exporting}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white text-sm font-medium py-2 rounded-lg">
                {exporting ? 'Export...' : '📥 Exporter ce reçu en PDF'}
              </button>
            </div>
            <div id="receipt-preview" className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
              <div className="text-center border-b border-gray-200 pb-4 mb-4">
                <h2 className="text-xl font-bold text-indigo-900">Association Lôung Pômieh</h2>
                <p className="text-gray-500 text-sm">REÇU DE PAIEMENT</p>
              </div>
              <div className="flex justify-between text-sm mb-4">
                <div>
                  <p className="text-gray-500">N° de reçu</p>
                  <p className="font-bold text-gray-900">{selected.number}</p>
                </div>
                <div className="text-right">
                  <p className="text-gray-500">Date</p>
                  <p className="font-bold text-gray-900">{selected.date}</p>
                </div>
              </div>
              <div className="border border-gray-200 rounded-lg p-4 mb-4">
                <table className="w-full text-sm">
                  <tbody>
                    <tr><td className="text-gray-500 py-1">Membre</td><td className="font-medium text-right">{selected.member}</td></tr>
                    <tr><td className="text-gray-500 py-1">Type</td><td className="text-right">{typeLabel[selected.type]}</td></tr>
                    {selected.description && <tr><td className="text-gray-500 py-1">Description</td><td className="text-right">{selected.description}</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="bg-indigo-50 rounded-lg p-4 text-center">
                <p className="text-gray-600 text-sm">Montant reçu</p>
                <p className="text-3xl font-bold text-indigo-700 mt-1">{fmt(selected.amount)}</p>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-4 text-center text-xs text-gray-500">
                <div className="border-t pt-4">
                  <p>Signature du membre</p>
                  <div className="h-10"></div>
                </div>
                <div className="border-t pt-4">
                  <p>Signature de l'administrateur</p>
                  <div className="h-10"></div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
