import { auth } from '@/auth'
import { redirect, forbidden } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@/lib/generated/prisma'
import OdobravanjeButton from '@/components/admin/OdobravanjeButton'

export const metadata = { title: 'Odobravanje ponuda | Admin' }

type Filter = 'sve' | 'cekanje' | 'odobreno'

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

interface Props {
  searchParams: Promise<{ filter?: string }>
}

export default async function OdobravanjePage({ searchParams }: Props) {
  const session = await auth()
  if (!session?.user) redirect('/login')
  if (session.user.role !== 'SUPER_ADMIN') forbidden()

  const { filter: rawFilter } = await searchParams
  const filter: Filter =
    rawFilter === 'cekanje' ? 'cekanje' : rawFilter === 'odobreno' ? 'odobreno' : 'sve'

  // Exclude SUPER_ADMIN's own firm from the approval list
  const baseWhere: Prisma.NekretninaWhereInput = session.user.firmaId
    ? { NOT: { firmaId: session.user.firmaId } }
    : {}

  const filterWhere: Prisma.NekretninaWhereInput =
    filter === 'cekanje'
      ? { ...baseWhere, odobrenoCentralni: false }
      : filter === 'odobreno'
        ? { ...baseWhere, odobrenoCentralni: true }
        : baseWhere

  const [nekretnine, totalCount, cekanjeCnt, odobrenoCnt] = await Promise.all([
    prisma.nekretnina.findMany({
      where: filterWhere,
      include: {
        slike: { take: 1, orderBy: { redosled: 'asc' } },
        firma: { select: { naziv: true } },
        tip: { select: { naziv: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.nekretnina.count({ where: baseWhere }),
    prisma.nekretnina.count({ where: { ...baseWhere, odobrenoCentralni: false } }),
    prisma.nekretnina.count({ where: { ...baseWhere, odobrenoCentralni: true } }),
  ])

  const tabs: { key: Filter; label: string; count: number }[] = [
    { key: 'sve', label: 'Sve', count: totalCount },
    { key: 'cekanje', label: 'Na čekanju', count: cekanjeCnt },
    { key: 'odobreno', label: 'Odobreno', count: odobrenoCnt },
  ]

  return (
    <div className="flex flex-col min-h-screen">
      {/* Page header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <h1 className="text-lg font-semibold text-gray-900">Odobravanje ponuda</h1>
        <p className="text-xs text-gray-400 mt-0.5">
          Pregled i odobravanje nekretnina svih agencija
        </p>
      </div>

      {/* Filter tabs */}
      <div className="bg-white border-b border-gray-200 px-6">
        <div className="flex gap-1">
          {tabs.map((tab) => (
            <Link
              key={tab.key}
              href={
                tab.key === 'sve'
                  ? '/admin/odobravanje'
                  : `/admin/odobravanje?filter=${tab.key}`
              }
              className={`flex items-center gap-1.5 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                filter === tab.key
                  ? 'border-black text-black'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                  filter === tab.key ? 'bg-black text-white' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {tab.count}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-6">
        {nekretnine.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
            <p className="text-gray-400 text-sm">Nema nekretnina u ovoj kategoriji.</p>
          </div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50">
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 w-16">
                      Slika
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Naziv / Šifra
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 hidden md:table-cell">
                      Agencija
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 hidden lg:table-cell">
                      Cena
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Status
                    </th>
                    <th className="text-center px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Odobreno
                    </th>
                    <th className="text-right px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Akcija
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {nekretnine.map((n) => {
                    const slika = n.slike[0]
                    return (
                      <tr
                        key={n.id}
                        className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors"
                      >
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
                            {n.tip && (
                              <span className="ml-2 text-gray-300">· {n.tip.naziv}</span>
                            )}
                          </p>
                        </td>

                        {/* Agencija */}
                        <td className="px-4 py-3 hidden md:table-cell">
                          <span className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded-full font-medium">
                            {n.firma.naziv}
                          </span>
                        </td>

                        {/* Cena */}
                        <td className="px-4 py-3 hidden lg:table-cell text-gray-700">
                          {n.cena != null ? (
                            `${Number(n.cena).toLocaleString('sr-RS')} EUR`
                          ) : (
                            <span className="text-gray-400 italic text-xs">Na upit</span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block text-xs px-2 py-0.5 rounded font-medium ${statusBadge[n.status] ?? ''}`}
                          >
                            {statusLabel[n.status] ?? n.status}
                          </span>
                        </td>

                        {/* Odobreno badge */}
                        <td className="px-4 py-3 text-center">
                          {n.odobrenoCentralni ? (
                            <span className="inline-block text-xs px-2 py-0.5 rounded font-medium bg-green-50 text-green-700 border border-green-200">
                              Odobreno
                            </span>
                          ) : (
                            <span className="inline-block text-xs px-2 py-0.5 rounded font-medium bg-amber-50 text-amber-700 border border-amber-200">
                              Na čekanju
                            </span>
                          )}
                        </td>

                        {/* Toggle */}
                        <td className="px-4 py-3">
                          <div className="flex justify-end">
                            <OdobravanjeButton
                              nekretninaId={n.id}
                              odobrenoCentralni={n.odobrenoCentralni}
                            />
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
