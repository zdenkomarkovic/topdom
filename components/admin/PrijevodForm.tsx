'use client'

import { useState, useTransition, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import type { Jezik } from '@/lib/generated/prisma'
import { updatePrevod, regenerisiPrevod } from '@/app/admin/nekretnine/[id]/prevodi/actions'

interface Props {
  nekretninaId: number
  jezik: Jezik
  initialNaziv: string
  initialOpis: string
  jeOriginal: boolean
}

export default function PrijevodForm({
  nekretninaId,
  jezik,
  initialNaziv,
  initialOpis,
  jeOriginal,
}: Props) {
  const router = useRouter()
  const [naziv, setNaziv] = useState(initialNaziv)
  const [opis, setOpis] = useState(initialOpis)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [regenError, setRegenError] = useState<string | null>(null)
  const [saveOk, setSaveOk] = useState(false)

  const [savePending, startSave] = useTransition()
  const [regenPending, startRegen] = useTransition()

  useEffect(() => {
    setNaziv(initialNaziv)
    setOpis(initialOpis)
  }, [initialNaziv, initialOpis])

  function handleSave() {
    setSaveError(null)
    setSaveOk(false)
    startSave(async () => {
      const result = await updatePrevod(nekretninaId, jezik, naziv, opis)
      if (result?.error) {
        setSaveError(result.error)
      } else {
        setSaveOk(true)
        router.refresh()
      }
    })
  }

  function handleRegen() {
    setRegenError(null)
    setSaveOk(false)
    startRegen(async () => {
      const result = await regenerisiPrevod(nekretninaId, jezik)
      if ('error' in result) {
        setRegenError(result.error)
      } else {
        setNaziv(result.naziv)
        setOpis(result.opis)
        router.refresh()
      }
    })
  }

  const isPending = savePending || regenPending

  return (
    <div className="space-y-5">
      {/* Naziv */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Naziv</label>
        <input
          type="text"
          value={naziv}
          onChange={(e) => { setNaziv(e.target.value); setSaveOk(false) }}
          disabled={isPending}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500"
          placeholder="Naziv nekretnine"
        />
      </div>

      {/* Opis */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Opis</label>
        <textarea
          value={opis}
          onChange={(e) => { setOpis(e.target.value); setSaveOk(false) }}
          disabled={isPending}
          rows={10}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500 resize-y"
          placeholder="Opis nekretnine"
        />
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-3">
          <button
            onClick={handleSave}
            disabled={isPending}
            className="px-4 py-2 bg-black text-white text-sm rounded-lg hover:bg-gray-800 disabled:opacity-50 transition-colors"
          >
            {savePending ? 'Čuvam...' : 'Sačuvaj izmenu'}
          </button>

          {!jeOriginal && (
            <button
              onClick={handleRegen}
              disabled={isPending}
              className="px-4 py-2 border border-gray-300 text-gray-700 text-sm rounded-lg hover:border-black transition-colors disabled:opacity-50"
            >
              {regenPending ? 'AI generiše...' : 'Ponovo generiši AI prevod'}
            </button>
          )}
        </div>

        <div>
          {saveOk && (
            <span className="text-sm text-green-600 font-medium">Sačuvano.</span>
          )}
          {saveError && (
            <span className="text-sm text-red-600">{saveError}</span>
          )}
          {regenError && (
            <span className="text-sm text-red-600">{regenError}</span>
          )}
        </div>
      </div>

      {jeOriginal && (
        <p className="text-xs text-gray-400">
          Ovo je originalni tekst. Izvor istine je forma za uređivanje nekretnine.
        </p>
      )}
    </div>
  )
}
