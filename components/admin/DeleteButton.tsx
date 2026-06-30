'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { deleteNekretnina } from '@/app/admin/nekretnine/actions'

export default function DeleteButton({ id }: { id: number }) {
  const [pending, setPending] = useState(false)
  const router = useRouter()

  async function handleDelete() {
    if (!confirm('Sigurno obrišite ovu nekretninu? Ova akcija se ne može poništiti.')) return
    setPending(true)
    const result = await deleteNekretnina(id)
    if (result?.error) {
      alert(result.error)
      setPending(false)
      return
    }
    router.refresh()
  }

  return (
    <button
      onClick={handleDelete}
      disabled={pending}
      className="text-xs px-3 py-1.5 border border-red-200 text-red-600 rounded-lg hover:bg-red-50 disabled:opacity-50 transition-colors"
    >
      {pending ? '...' : 'Obriši'}
    </button>
  )
}
