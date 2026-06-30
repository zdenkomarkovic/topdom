import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import LookupTable from '@/components/admin/LookupTable'
import { createTip, updateTip, deleteTip } from './actions'

export const metadata = { title: 'Tipovi nekretnina | Admin' }

export default async function TipoviPage() {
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
    const tipovi = await prisma.tipNekretnine.findMany({
      orderBy: [{ firma: { naziv: 'asc' } }, { naziv: 'asc' }],
      select: {
        id: true,
        naziv: true,
        firma: { select: { naziv: true } },
        _count: { select: { nekretnine: true } },
      },
    })
    items = tipovi.map((t) => ({
      id: t.id,
      naziv: t.naziv,
      firmaNaziv: t.firma?.naziv ?? '—',
      count: t._count.nekretnine,
    }))
  } else {
    // FIRMA_ADMIN vidi i upravlja samo svojom firmom
    const tipovi = await prisma.tipNekretnine.findMany({
      where: { firmaId: firmaId! },
      orderBy: { naziv: 'asc' },
      select: {
        id: true,
        naziv: true,
        _count: { select: { nekretnine: true } },
      },
    })
    items = tipovi.map((t) => ({
      id: t.id,
      naziv: t.naziv,
      count: t._count.nekretnine,
    }))
  }

  return (
    <div className="flex flex-col min-h-screen">
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <h1 className="text-lg font-semibold text-gray-900">Tipovi nekretnina</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {isSuperAdmin
            ? 'Pregled tipova svih firmi.'
            : 'Tipovi nekretnina vaše firme. Brisanje ne utiče na nekretnine (FK = null).'}
        </p>
      </div>

      <div className="flex-1 p-6 max-w-2xl">
        <LookupTable
          items={items}
          entityName="Tip"
          readOnly={readOnly}
          createAction={readOnly ? undefined : createTip}
          updateAction={readOnly ? undefined : updateTip}
          deleteAction={readOnly ? undefined : deleteTip}
        />
      </div>
    </div>
  )
}
