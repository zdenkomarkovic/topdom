import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import LookupTable from '@/components/admin/LookupTable'
import { createOblast, updateOblast, deleteOblast } from './actions'

export const metadata = { title: 'Oblasti | Admin' }

export default async function OblastiPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const isSuperAdmin = session.user.role === 'SUPER_ADMIN'
  const firmaId = session.user.firmaId

  if (!isSuperAdmin && !firmaId) redirect('/admin/nekretnine')

  let items
  let readOnly = false

  if (isSuperAdmin) {
    // SUPER_ADMIN vidi sve firme — read-only pregled
    readOnly = true
    const oblasti = await prisma.oblast.findMany({
      orderBy: [{ firma: { naziv: 'asc' } }, { naziv: 'asc' }],
      select: {
        id: true,
        naziv: true,
        firma: { select: { naziv: true } },
        _count: { select: { nekretnine: true } },
      },
    })
    items = oblasti.map((o) => ({
      id: o.id,
      naziv: o.naziv,
      firmaNaziv: o.firma?.naziv ?? '—',
      count: o._count.nekretnine,
    }))
  } else {
    // FIRMA_ADMIN vidi i upravlja samo svojom firmom
    const oblasti = await prisma.oblast.findMany({
      where: { firmaId: firmaId! },
      orderBy: { naziv: 'asc' },
      select: {
        id: true,
        naziv: true,
        _count: { select: { nekretnine: true } },
      },
    })
    items = oblasti.map((o) => ({
      id: o.id,
      naziv: o.naziv,
      count: o._count.nekretnine,
    }))
  }

  return (
    <div className="flex flex-col min-h-screen">
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <h1 className="text-lg font-semibold text-gray-900">Oblasti</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {isSuperAdmin
            ? 'Pregled oblasti svih firmi.'
            : 'Oblasti vaše firme. Brisanje ne utiče na nekretnine (FK = null).'}
        </p>
      </div>

      <div className="flex-1 p-6 max-w-2xl">
        <LookupTable
          items={items}
          entityName="Oblast"
          readOnly={readOnly}
          createAction={readOnly ? undefined : createOblast}
          updateAction={readOnly ? undefined : updateOblast}
          deleteAction={readOnly ? undefined : deleteOblast}
        />
      </div>
    </div>
  )
}
