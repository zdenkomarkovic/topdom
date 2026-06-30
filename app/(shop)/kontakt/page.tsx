import type { Metadata } from 'next'
import KontaktForma from '@/components/kontakt/KontaktForma'

export const metadata: Metadata = { title: 'Kontakt' }

export default function KontaktPage() {
  return (
    <main className="max-w-xl mx-auto px-4 py-16">
      <h1 className="text-2xl font-semibold mb-8">Kontakt</h1>
      <KontaktForma />
    </main>
  )
}
