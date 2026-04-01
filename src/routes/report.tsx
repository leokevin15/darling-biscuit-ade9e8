import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState, useEffect, useRef } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { load, save } from '@/lib/storage'
import { exportToPDF } from '@/lib/pdf'
import { useToast, ToastContainer } from '@/components/Toast'

export const Route = createFileRoute('/report')({
  component: Report,
})

interface ReportData {
  members: string[]
  months: string[]
  cotisations: Record<string, Record<string, number>>
  fonds: Record<string, Record<string, number>>
}

const defaultData: ReportData = {
  members: ['Membre 1', 'Membre 2', 'Membre 3'],
  months: ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin'],
  cotisations: {},
  fonds: {},
}

function Report() {
  const { role, loaded } = useAuth()
  const navigate = useNavigate()
  const { toasts, show, dismiss } = useToast()
  const [data, setData] = useState<ReportData>(defaultData)
  const [newMember, setNewMember] = useState('')
  const [newMonth, setNewMonth] = useState('')
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    if (loaded && !role) navigate({ to: '/' })
  }, [role, loaded])

  useEffect(() => {
    if (loaded) setData(load('lp_report', defaultData))
  }, [loaded])

  const isAdmin = role === 'admin'

  const updateCell = (
    type: 'cotisations' | 'fonds',
    member: string,
    month: string,
    value: string
  ) => {
    const num = parseFloat(value) || 0
    setData((d) => ({
      ...d,
      [type]: {
        ...d[type],
        [member]: { ...(d[type][member] || {}), [month]: num },
      },
    }))
  }

  const getVal = (type: 'cotisations' | 'fonds', member: string, month: string) =>
    data[type]?.[member]?.[month] ?? 0

  const rowTotal = (type: 'cotisations' | 'fonds', member: string) =>
    data.months.reduce((s, m) => s + getVal(type, member, m), 0)

  const colTotal = (type: 'cotisations' | 'fonds', month: string) =>
    data.members.reduce((s, mb) => s + getVal(type, mb, month), 0)

  const grandTotal = (type: 'cotisations' | 'fonds') =>
    data.members.reduce((s, mb) => s + rowTotal(type, mb), 0)

  const handleSave = () => {
    save('lp_report', data)
    show('Données sauvegardées avec succès ✓')
  }

  const addMember = () => {
    if (!newMember.trim()) return
    setData((d) => ({ ...d, members: [...d.members, newMember.trim()] }))
    setNewMember('')
  }

  const addMonth = () => {
    if (!newMonth.trim()) return
    setData((d) => ({ ...d, months: [...d.months, newMonth.trim()] }))
    setNewMonth('')
  }

  const removeMember = (m: string) => {
    setData((d) => ({ ...d, members: d.members.filter((x) => x !== m) }))
  }

  const removeMonth = (m: string) => {
    setData((d) => ({ ...d, months: d.months.filter((x) => x !== m) }))
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      await exportToPDF('report-table', 'rapport-mensuel-loung-pomieh.pdf')
      show('PDF exporté avec succès ✓')
    } catch {
      show('Erreur lors de l\'export PDF', 'error')
    } finally {
      setExporting(false)
    }
  }

  if (!loaded || !role) return null

  const fmt = (n: number) => n.toFixed(2).replace('.', ',') + ' €'

  return (
    <div className="max-w-full px-4 py-6">
      <ToastContainer toasts={toasts} dismiss={dismiss} />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Rapport mensuel</h1>
          <p className="text-sm text-gray-500">Cotisations et fonds — Association Lôung Pômieh</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {isAdmin && (
            <button
              onClick={handleSave}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              💾 Sauvegarder
            </button>
          )}
          <button
            onClick={handleExport}
            disabled={exporting}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            {exporting ? 'Export...' : '📥 Exporter PDF'}
          </button>
        </div>
      </div>

      {isAdmin && (
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6 flex flex-wrap gap-4">
          <div className="flex gap-2 items-center">
            <input
              value={newMember}
              onChange={(e) => setNewMember(e.target.value)}
              placeholder="Nom du membre"
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              onKeyDown={(e) => e.key === 'Enter' && addMember()}
            />
            <button
              onClick={addMember}
              className="bg-indigo-100 hover:bg-indigo-200 text-indigo-700 text-sm px-3 py-1.5 rounded-lg"
            >
              + Membre
            </button>
          </div>
          <div className="flex gap-2 items-center">
            <input
              value={newMonth}
              onChange={(e) => setNewMonth(e.target.value)}
              placeholder="Nom du mois"
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              onKeyDown={(e) => e.key === 'Enter' && addMonth()}
            />
            <button
              onClick={addMonth}
              className="bg-indigo-100 hover:bg-indigo-200 text-indigo-700 text-sm px-3 py-1.5 rounded-lg"
            >
              + Colonne
            </button>
          </div>
        </div>
      )}

      <div id="report-table" className="space-y-8">
        {(['cotisations', 'fonds'] as const).map((type) => (
          <div key={type} className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-100 bg-gray-50">
              <h2 className="font-semibold text-gray-800 capitalize">
                {type === 'cotisations' ? '📋 Cotisations' : '🏦 Fonds'}
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-indigo-50">
                    <th className="text-left px-4 py-2 font-semibold text-gray-700 sticky left-0 bg-indigo-50 min-w-36">
                      Membre
                    </th>
                    {data.months.map((m) => (
                      <th key={m} className="px-3 py-2 font-semibold text-gray-700 text-right min-w-24">
                        <div className="flex items-center justify-end gap-1">
                          {m}
                          {isAdmin && (
                            <button
                              onClick={() => removeMonth(m)}
                              className="text-red-400 hover:text-red-600 text-xs ml-1"
                              title="Supprimer"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      </th>
                    ))}
                    <th className="px-3 py-2 font-semibold text-indigo-700 text-right bg-indigo-100 min-w-24">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {data.members.map((member, i) => (
                    <tr key={member} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <td className="px-4 py-2 font-medium text-gray-800 sticky left-0 bg-inherit">
                        <div className="flex items-center gap-1">
                          {member}
                          {isAdmin && (
                            <button
                              onClick={() => removeMember(member)}
                              className="text-red-400 hover:text-red-600 text-xs ml-1"
                              title="Supprimer"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      </td>
                      {data.months.map((month) => (
                        <td key={month} className="px-3 py-1.5 text-right">
                          {isAdmin ? (
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={getVal(type, member, month) || ''}
                              onChange={(e) => updateCell(type, member, month, e.target.value)}
                              placeholder="0"
                              className="w-20 text-right border border-gray-200 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-400"
                            />
                          ) : (
                            <span className="text-gray-700">{fmt(getVal(type, member, month))}</span>
                          )}
                        </td>
                      ))}
                      <td className="px-3 py-2 text-right font-semibold text-indigo-700 bg-indigo-50">
                        {fmt(rowTotal(type, member))}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-indigo-900 text-white font-semibold">
                    <td className="px-4 py-2 sticky left-0 bg-indigo-900">Total</td>
                    {data.months.map((month) => (
                      <td key={month} className="px-3 py-2 text-right">
                        {fmt(colTotal(type, month))}
                      </td>
                    ))}
                    <td className="px-3 py-2 text-right bg-indigo-800">{fmt(grandTotal(type))}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ))}

        {/* Grand summary */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-semibold text-gray-800 mb-4">📈 Récapitulatif général</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-blue-50 rounded-lg p-4 text-center">
              <p className="text-sm text-blue-600 font-medium">Total Cotisations</p>
              <p className="text-2xl font-bold text-blue-700 mt-1">{fmt(grandTotal('cotisations'))}</p>
            </div>
            <div className="bg-emerald-50 rounded-lg p-4 text-center">
              <p className="text-sm text-emerald-600 font-medium">Total Fonds</p>
              <p className="text-2xl font-bold text-emerald-700 mt-1">{fmt(grandTotal('fonds'))}</p>
            </div>
            <div className="bg-indigo-50 rounded-lg p-4 text-center">
              <p className="text-sm text-indigo-600 font-medium">Grand Total</p>
              <p className="text-2xl font-bold text-indigo-700 mt-1">
                {fmt(grandTotal('cotisations') + grandTotal('fonds'))}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
