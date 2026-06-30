'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export interface LookupItem {
  id: number
  naziv: string
  count: number
  firmaNaziv?: string
}

interface Props {
  items: LookupItem[]
  entityName: string
  readOnly?: boolean
  createAction?: (naziv: string) => Promise<{ error: string } | undefined>
  updateAction?: (id: number, naziv: string) => Promise<{ error: string } | undefined>
  deleteAction?: (id: number) => Promise<{ error: string } | undefined>
}

const inp = 'px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-black transition-colors'

export default function LookupTable({
  items,
  entityName,
  readOnly = false,
  createAction,
  updateAction,
  deleteAction,
}: Props) {
  const router = useRouter()

  const showFirmaColumn = items.some((i) => i.firmaNaziv !== undefined)

  // ── Add state ──
  const [showAdd, setShowAdd] = useState(false)
  const [addValue, setAddValue] = useState('')
  const [addError, setAddError] = useState<string | null>(null)
  const [addPending, setAddPending] = useState(false)

  // ── Edit state ──
  const [editId, setEditId] = useState<number | null>(null)
  const [editValue, setEditValue] = useState('')
  const [editError, setEditError] = useState<string | null>(null)
  const [editPending, setEditPending] = useState(false)

  // ── Delete state ──
  const [deletePendingId, setDeletePendingId] = useState<number | null>(null)

  // ── Handlers ──
  async function handleAdd() {
    if (!addValue.trim() || !createAction) return
    setAddPending(true)
    setAddError(null)
    const result = await createAction(addValue.trim())
    if (result?.error) {
      setAddError(result.error)
      setAddPending(false)
      return
    }
    setAddValue('')
    setShowAdd(false)
    setAddPending(false)
    router.refresh()
  }

  function startEdit(item: LookupItem) {
    setEditId(item.id)
    setEditValue(item.naziv)
    setEditError(null)
  }

  function cancelEdit() {
    setEditId(null)
    setEditError(null)
  }

  async function handleEdit() {
    if (!editValue.trim() || editId === null || !updateAction) return
    setEditPending(true)
    setEditError(null)
    const result = await updateAction(editId, editValue.trim())
    if (result?.error) {
      setEditError(result.error)
      setEditPending(false)
      return
    }
    setEditId(null)
    setEditPending(false)
    router.refresh()
  }

  async function handleDelete(item: LookupItem) {
    if (!deleteAction) return
    const warning =
      item.count > 0
        ? `Obrisati "${item.naziv}"?\n\nKoristi se u ${item.count} ${item.count === 1 ? 'nekretnini' : 'nekretnina'}. Nekretnine ostaju u bazi, ali im ${entityName.toLowerCase()} biva uklonjen (FK postaje null).\n\nNastaviti?`
        : `Obrisati "${item.naziv}"? Ova akcija se ne može poništiti.`

    if (!confirm(warning)) return

    setDeletePendingId(item.id)
    const result = await deleteAction(item.id)
    if (result?.error) {
      alert(result.error)
      setDeletePendingId(null)
      return
    }
    setDeletePendingId(null)
    router.refresh()
  }

  // ── Render ──
  return (
    <div className="space-y-4">
      {/* Add form / button — samo kad nije readOnly */}
      {!readOnly && (
        showAdd ? (
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <p className="text-sm font-medium text-gray-700 mb-3">Novi unos</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={addValue}
                onChange={(e) => setAddValue(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                placeholder={`Naziv ${entityName.toLowerCase()}a...`}
                autoFocus
                className={`${inp} flex-1`}
              />
              <button
                onClick={handleAdd}
                disabled={addPending || !addValue.trim()}
                className="px-4 py-1.5 bg-black text-white text-sm rounded-lg hover:bg-gray-800 disabled:opacity-50 transition-colors"
              >
                {addPending ? '...' : 'Dodaj'}
              </button>
              <button
                onClick={() => { setShowAdd(false); setAddValue(''); setAddError(null) }}
                className="px-3 py-1.5 border border-gray-300 text-sm rounded-lg hover:border-black transition-colors"
              >
                Odustani
              </button>
            </div>
            {addError && <p className="text-xs text-red-600 mt-2">{addError}</p>}
          </div>
        ) : (
          <div className="flex justify-end">
            <button
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-black text-white text-sm rounded-lg hover:bg-gray-800 transition-colors"
            >
              <span>+</span>
              Dodaj {entityName.toLowerCase()}
            </button>
          </div>
        )
      )}

      {/* ReadOnly banner */}
      {readOnly && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">
          <p className="text-sm text-blue-700">
            Pregled svih firmi — izmene nisu dostupne u ovom prikazu.
          </p>
        </div>
      )}

      {/* List */}
      {items.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center">
          <p className="text-gray-400 text-sm">Nema unosa. Dodajte prvi.</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Naziv
                </th>
                {showFirmaColumn && (
                  <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 w-40">
                    Firma
                  </th>
                )}
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 text-center w-32">
                  Nekretnine
                </th>
                {!readOnly && (
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 text-right w-44">
                    Akcije
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors"
                >
                  {/* Naziv / inline edit */}
                  <td className="px-4 py-2.5">
                    {!readOnly && editId === item.id ? (
                      <div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleEdit()
                              if (e.key === 'Escape') cancelEdit()
                            }}
                            autoFocus
                            className={`${inp} flex-1`}
                          />
                          <button
                            onClick={handleEdit}
                            disabled={editPending || !editValue.trim()}
                            className="px-3 py-1.5 bg-black text-white text-xs rounded-lg hover:bg-gray-800 disabled:opacity-50 transition-colors"
                          >
                            {editPending ? '...' : 'Sačuvaj'}
                          </button>
                          <button
                            onClick={cancelEdit}
                            className="px-2.5 py-1.5 border border-gray-300 text-xs rounded-lg hover:border-black transition-colors text-gray-500"
                          >
                            ✕
                          </button>
                        </div>
                        {editError && (
                          <p className="text-xs text-red-600 mt-1">{editError}</p>
                        )}
                      </div>
                    ) : (
                      <span className="font-medium text-gray-900">{item.naziv}</span>
                    )}
                  </td>

                  {/* Firma column — samo u SUPER_ADMIN prikazu */}
                  {showFirmaColumn && (
                    <td className="px-4 py-2.5">
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                        {item.firmaNaziv ?? '—'}
                      </span>
                    </td>
                  )}

                  {/* Count */}
                  <td className="px-4 py-2.5 text-center text-gray-500">
                    {item.count > 0 ? (
                      <span className="inline-block bg-gray-100 text-gray-600 text-xs font-medium px-2 py-0.5 rounded-full">
                        {item.count}
                      </span>
                    ) : (
                      <span className="text-gray-300">0</span>
                    )}
                  </td>

                  {/* Actions — skrivene u readOnly modu */}
                  {!readOnly && (
                    <td className="px-4 py-2.5">
                      {editId !== item.id && (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => startEdit(item)}
                            className="text-xs px-3 py-1.5 border border-gray-300 text-gray-700 rounded-lg hover:border-black transition-colors"
                          >
                            Izmeni
                          </button>
                          <button
                            onClick={() => handleDelete(item)}
                            disabled={deletePendingId === item.id}
                            className="text-xs px-3 py-1.5 border border-red-200 text-red-600 rounded-lg hover:bg-red-50 disabled:opacity-50 transition-colors"
                          >
                            {deletePendingId === item.id ? '...' : 'Obriši'}
                          </button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
