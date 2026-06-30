import { auth } from '@/auth'
import { redirect, forbidden } from 'next/navigation'
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { Jezik, IzvorPrevoda } from '@/lib/generated/prisma'
import PrijevodForm from '@/components/admin/PrijevodForm'

interface Props {
  params: Promise<{ id: string }>
  searchParams: Promise<{ jezik?: string }>
}

const JEZICI_CONFIG: { kod: Jezik; naziv: string }[] = [
  { kod: Jezik.SR, naziv: 'Srpski' },
  { kod: Jezik.EL, naziv: 'Grčki' },
  { kod: Jezik.EN, naziv: 'Engleski' },
  { kod: Jezik.MK, naziv: 'Makedonski' },
  { kod: Jezik.BG, naziv: 'Bugarski' },
  { kod: Jezik.HR, naziv: 'Hrvatski' },
]

const JEZIK_NAZIVI: Record<Jezik, string> = {
  SR: 'Srpski',
  EL: 'Grčki',
  EN: 'Engleski',
  MK: 'Makedonski',
  BG: 'Bugarski',
  HR: 'Hrvatski',
}

export async function generateMetadata({ params }: Pick<Props, 'params'>) {
  const { id } = await params
  const n = await prisma.nekretnina.findUnique({ where: { id: parseInt(id) }, select: { naziv: true } })
  return { title: n ? `${n.naziv} – Prevodi | Admin` : 'Prevodi | Admin' }
}

export default async function PrevodiPage({ params, searchParams }: Props) {
  const session = await auth()
  if (!session?.user) redirect('/login')
  if (!session.user.firmaId) redirect('/admin/nekretnine')

  const { id } = await params
  const numId = parseInt(id)
  if (isNaN(numId)) forbidden()

  const { jezik: jezikParam } = await searchParams
  const validJezici = Object.values(Jezik) as string[]
  const selectedJezik: Jezik = (jezikParam && validJezici.includes(jezikParam.toUpperCase()))
    ? (jezikParam.toUpperCase() as Jezik)
    : Jezik.SR

  const nekretnina = await prisma.nekretnina.findFirst({
    where: { id: numId },
    select: {
      id: true,
      firmaId: true,
      naziv: true,
      opis: true,
      jezikOriginala: true,
      prevodi: { select: { jezik: true, naziv: true, opis: true, izvor: true, updatedAt: true } },
    },
  })

  if (!nekretnina) forbidden()
  if (nekretnina.firmaId !== session.user.firmaId) forbidden()

  const prevodMap = new Map(nekretnina.prevodi.map((p) => [p.jezik, p]))
  const selectedPrevod = prevodMap.get(selectedJezik)

  const initialNaziv = selectedPrevod?.naziv ?? (selectedJezik === Jezik.SR ? nekretnina.naziv : '')
  const initialOpis = selectedPrevod?.opis ?? (selectedJezik === Jezik.SR ? (nekretnina.opis ?? '') : '')

  return (
    <div className="flex flex-col min-h-screen">
      {/* Page header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center gap-2 text-sm mb-1">
          <Link href="/admin/nekretnine" className="text-gray-400 hover:text-black transition-colors">
            ← Nekretnine
          </Link>
          <span className="text-gray-300">/</span>
          <Link href={`/admin/nekretnine/${numId}`} className="text-gray-400 hover:text-black transition-colors truncate max-w-[220px]">
            {nekretnina.naziv}
          </Link>
          <span className="text-gray-300">/</span>
          <span className="text-gray-600">Prevodi</span>
        </div>
        <h1 className="text-lg font-semibold text-gray-900">Prevodi</h1>
      </div>

      {/* Language tabs */}
      <div className="bg-white border-b border-gray-200 px-6">
        <div className="flex gap-0.5 overflow-x-auto">
          {JEZICI_CONFIG.map(({ kod, naziv }) => {
            const prevod = prevodMap.get(kod)
            const isActive = selectedJezik === kod

            return (
              <Link
                key={kod}
                href={`/admin/nekretnine/${numId}/prevodi?jezik=${kod}`}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                  isActive
                    ? 'border-black text-black'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {naziv}
                {prevod ? (
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                      prevod.izvor === IzvorPrevoda.RUCNO
                        ? 'bg-blue-50 text-blue-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {prevod.izvor === IzvorPrevoda.RUCNO ? 'R' : 'AI'}
                  </span>
                ) : (
                  <span className="text-xs px-1.5 py-0.5 rounded-full font-medium bg-amber-50 text-amber-600">
                    ?
                  </span>
                )}
              </Link>
            )
          })}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-6">
        <div className="max-w-2xl">
          {/* Status bar */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-semibold text-gray-900">{JEZIK_NAZIVI[selectedJezik]}</h2>
              {selectedPrevod ? (
                <p className="text-xs text-gray-400 mt-0.5">
                  {selectedPrevod.izvor === IzvorPrevoda.RUCNO ? 'Ručno uređeno' : 'AI prevod'}
                  {' · '}
                  {new Date(selectedPrevod.updatedAt).toLocaleDateString('sr-RS')}
                </p>
              ) : (
                <p className="text-xs text-amber-600 mt-0.5">Prevod još ne postoji</p>
              )}
            </div>
          </div>

          <PrijevodForm
            key={selectedJezik}
            nekretninaId={numId}
            jezik={selectedJezik}
            initialNaziv={initialNaziv}
            initialOpis={initialOpis}
            jeOriginal={selectedJezik === nekretnina.jezikOriginala}
          />
        </div>
      </div>
    </div>
  )
}
