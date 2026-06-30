import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import NekretninaForm from '@/components/admin/NekretninaForm'

export const metadata = { title: 'Nova nekretnina | Admin' }

export default async function NovaNekretnina() {
  const session = await auth()
  if (!session?.user) redirect('/login')
  if (!session.user.firmaId) redirect('/admin/nekretnine')

  const [tipovi, oblasti] = await Promise.all([
    prisma.tipNekretnine.findMany({
      where: { firmaId: session.user.firmaId },
      orderBy: { naziv: 'asc' },
      select: { id: true, naziv: true },
    }),
    prisma.oblast.findMany({
      where: { firmaId: session.user.firmaId },
      orderBy: { naziv: 'asc' },
      select: { id: true, naziv: true },
    }),
  ])

  return (
    <div className="flex flex-col min-h-screen">
      {/* Page header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center gap-3">
        <Link href="/admin/nekretnine" className="text-gray-400 hover:text-black transition-colors text-sm">
          ← Nekretnine
        </Link>
        <span className="text-gray-200">/</span>
        <h1 className="text-lg font-semibold text-gray-900">Nova nekretnina</h1>
      </div>

      {/* Form */}
      <div className="flex-1 p-6 max-w-3xl">
        <NekretninaForm tipovi={tipovi} oblasti={oblasti} />
      </div>
    </div>
  )
}
