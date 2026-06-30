import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import DeleteButton from '@/components/admin/DeleteButton'

export const metadata = { title: 'Nekretnine | Admin' }

const statusBadge: Record<string, string> = {
  DOSTUPNO: 'bg-green-50 text-green-700 border border-green-200',
  REZERVISANO: 'bg-yellow-50 text-yellow-700 border border-yellow-200',
  PRODATO: 'bg-gray-100 text-gray-600 border border-gray-200',
}

const statusLabel: Record<string, string> = {
  DOSTUPNO: 'Dostupno',
  REZERVISANO: 'Rezervisano',
  PRODATO: 'Prodato',
}

export default async function AdminNekretnineListPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  if (!session.user.firmaId) {
    return (
      <div className="p-6">
        <p className="text-sm text-gray-500">
          Nemate dodeljenu firmu. Kontaktirajte administratora.
        </p>
      </div>
    )
  }

  const nekretnine = await prisma.nekretnina.findMany({
    where: { firmaId: session.user.firmaId },
    include: {
      slike: { orderBy: { redosled: 'asc' }, take: 1 },
      tip: { select: { naziv: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div className="flex flex-col min-h-screen">
      {/* Page header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">Nekretnine</h1>
          <p className="text-xs text-gray-400 mt-0.5">{nekretnine.length} ukupno</p>
        </div>
        <Link
          href="/admin/nekretnine/nova"
          className="inline-flex items-center gap-2 px-4 py-2 bg-black text-white text-sm rounded-lg hover:bg-gray-800 transition-colors"
        >
          <span>+</span>
          Nova nekretnina
        </Link>
      </div>

      {/* Content */}
      <div className="flex-1 p-6">
        {nekretnine.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
            <p className="text-gray-400 text-sm mb-4">Nema nekretnina. Dodajte prvu.</p>
            <Link
              href="/admin/nekretnine/nova"
              className="inline-block px-4 py-2 border border-black text-sm rounded-lg hover:bg-black hover:text-white transition-colors"
            >
              + Nova nekretnina
            </Link>
          </div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50">
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 w-16">Slika</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">Naziv / Šifra</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 hidden md:table-cell">Cena</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">Status</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 hidden lg:table-cell">Odobreno</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">Akcije</th>
                  </tr>
                </thead>
                <tbody>
                  {nekretnine.map((n) => {
                    const slika = n.slike[0]
                    return (
                      <tr key={n.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
                        {/* Thumbnail */}
                        <td className="px-4 py-3">
                          <div className="relative w-12 h-10 rounded overflow-hidden bg-gray-100 shrink-0">
                            {slika ? (
                              <Image
                                src={slika.url}
                                alt={slika.alt ?? n.naziv}
                                fill
                                className="object-cover"
                                sizes="48px"
                              />
                            ) : (
                              <div className="absolute inset-0 flex items-center justify-center text-gray-300 text-xs">
                                —
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Naziv/Šifra */}
                        <td className="px-4 py-3">
                          <p className="font-medium text-gray-900 leading-tight">{n.naziv}</p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            {n.sifra}
                            {n.tip && <span className="ml-2 text-gray-300">· {n.tip.naziv}</span>}
                          </p>
                        </td>

                        {/* Cena */}
                        <td className="px-4 py-3 hidden md:table-cell text-gray-700">
                          {n.cena != null
                            ? `${Number(n.cena).toLocaleString('sr-RS')} EUR`
                            : <span className="text-gray-400 italic text-xs">Na upit</span>}
                        </td>

                        {/* Status */}
                        <td className="px-4 py-3">
                          <span className={`inline-block text-xs px-2 py-0.5 rounded font-medium ${statusBadge[n.status] ?? ''}`}>
                            {statusLabel[n.status] ?? n.status}
                          </span>
                        </td>

                        {/* Odobreno */}
                        <td className="px-4 py-3 text-center hidden lg:table-cell">
                          {n.odobrenoCentralni ? (
                            <span className="text-green-500" title="Odobreno">✓</span>
                          ) : (
                            <span className="text-gray-300" title="Nije odobreno">✗</span>
                          )}
                        </td>

                        {/* Akcije */}
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              href={`/admin/nekretnine/${n.id}`}
                              className="text-xs px-3 py-1.5 border border-gray-300 text-gray-700 rounded-lg hover:border-black transition-colors"
                            >
                              Izmeni
                            </Link>
                            <Link
                              href={`/admin/nekretnine/${n.id}/prevodi`}
                              className="text-xs px-3 py-1.5 border border-gray-300 text-gray-700 rounded-lg hover:border-black transition-colors"
                            >
                              Prevodi
                            </Link>
                            <DeleteButton id={n.id} />
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
