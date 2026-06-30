'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toggleOdobrenje } from '@/app/admin/odobravanje/actions'

interface Props {
  nekretninaId: number
  odobrenoCentralni: boolean
}

export default function OdobravanjeButton({ nekretninaId, odobrenoCentralni }: Props) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  function handleClick() {
    setError(null)
    startTransition(async () => {
      const result = await toggleOdobrenje(nekretninaId)
      if (result?.error) {
        setError(result.error)
      } else {
        router.refresh()
      }
    })
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={handleClick}
        disabled={isPending}
        className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors disabled:opacity-50 ${
          odobrenoCentralni
            ? 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300'
            : 'bg-green-600 text-white hover:bg-green-700'
        }`}
      >
        {isPending ? '...' : odobrenoCentralni ? 'Povuci odobrenje' : 'Odobri'}
      </button>
      {error && <p className="text-xs text-red-600 max-w-[120px] text-right">{error}</p>}
    </div>
  )
}
