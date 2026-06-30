import { auth } from '@/auth'
import { redirect, forbidden } from 'next/navigation'
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import NekretninaForm from '@/components/admin/NekretninaForm'

interface Props {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params
  const n = await prisma.nekretnina.findUnique({ where: { id: parseInt(id) }, select: { naziv: true } })
  return { title: n ? `${n.naziv} | Admin` : 'Izmeni | Admin' }
}

export default async function EditNekretninaPage({ params }: Props) {
  const session = await auth()
  if (!session?.user) redirect('/login')
  if (!session.user.firmaId) redirect('/admin/nekretnine')

  const { id } = await params
  const numId = parseInt(id)
  if (isNaN(numId)) forbidden()

  const nekretnina = await prisma.nekretnina.findFirst({
    where: { id: numId },
    select: {
      id: true, firmaId: true, naziv: true, sifra: true, slug: true,
      tipId: true, oblastId: true, namena: true, status: true,
      cena: true, povrsina: true, brSoba: true, brKupatila: true,
      energetskaKlasa: true, vrstaGrejanja: true, spratnost: true, lift: true,
      lokacija: true, adresa: true, opis: true, jezikOriginala: true, istaknuta: true,
      slike: { orderBy: { redosled: 'asc' }, select: { id: true, url: true, alt: true, redosled: true } },
    },
  })

  if (!nekretnina) forbidden()
  if (nekretnina.firmaId !== session.user.firmaId) forbidden()

  const [tipovi, oblasti] = await Promise.all([
    prisma.tipNekretnine.findMany({
      where: { firmaId: nekretnina.firmaId },
      orderBy: { naziv: 'asc' },
      select: { id: true, naziv: true },
    }),
    prisma.oblast.findMany({
      where: { firmaId: nekretnina.firmaId },
      orderBy: { naziv: 'asc' },
      select: { id: true, naziv: true },
    }),
  ])

  const initialData = {
    id: nekretnina.id,
    naziv: nekretnina.naziv,
    sifra: nekretnina.sifra,
    slug: nekretnina.slug,
    tipId: nekretnina.tipId,
    oblastId: nekretnina.oblastId,
    namena: nekretnina.namena as string,
    status: nekretnina.status as string,
    cena: nekretnina.cena != null ? Number(nekretnina.cena) : null,
    povrsina: nekretnina.povrsina,
    brSoba: nekretnina.brSoba,
    brKupatila: nekretnina.brKupatila,
    energetskaKlasa: nekretnina.energetskaKlasa,
    vrstaGrejanja: nekretnina.vrstaGrejanja,
    spratnost: nekretnina.spratnost,
    lift: nekretnina.lift,
    lokacija: nekretnina.lokacija,
    adresa: nekretnina.adresa,
    opis: nekretnina.opis,
    jezikOriginala: nekretnina.jezikOriginala,
    istaknuta: nekretnina.istaknuta,
    slike: nekretnina.slike,
  }

  return (
    <div className="flex flex-col min-h-screen">
      {/* Page header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/admin/nekretnine" className="text-gray-400 hover:text-black transition-colors text-sm shrink-0">
            ← Nekretnine
          </Link>
          <span className="text-gray-200">/</span>
          <h1 className="text-lg font-semibold text-gray-900 truncate">{nekretnina.naziv}</h1>
        </div>
        <Link
          href={`/admin/nekretnine/${nekretnina.id}/prevodi`}
          className="shrink-0 ml-4 flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 text-gray-600 text-sm rounded-lg hover:border-black hover:text-black transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 21l5.25-11.25L21 21m-9-3h7.5M3 5.621a48.474 48.474 0 016-.371m0 0c1.12 0 2.233.038 3.334.114M9 5.25V3m3.334 2.364C11.176 10.658 7.69 15.08 3 17.502m9.334-12.138c.896.061 1.785.147 2.666.257m-4.589 8.495a18.023 18.023 0 01-3.827-5.802" />
          </svg>
          Prevodi
        </Link>
      </div>

      {/* Form */}
      <div className="flex-1 p-6 max-w-3xl">
        <NekretninaForm initialData={initialData} tipovi={tipovi} oblasti={oblasti} />
      </div>
    </div>
  )
}
