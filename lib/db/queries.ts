import { prisma } from '@/lib/prisma'
import type { Nekretnina, Oblast, TipNekretnine } from '@/types/shop'

// TODO: zameniti sa firmaId iz domena kad se doda multi-tenant middleware
const FIRMA_ID = 1

export interface NekretnineFilters {
  q?: string
  tipSlug?: string
  oblastSlug?: string
  namena?: string
  sobe?: string
  kupatila?: string
  cenaOd?: number
  cenaDo?: number
  m2Od?: number
  m2Do?: number
}

function slugify(naziv: string): string {
  return naziv
    .toLowerCase()
    .replace(/[čć]/g, 'c')
    .replace(/š/g, 's')
    .replace(/ž/g, 'z')
    .replace(/đ/g, 'dj')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const include = {
  slike: { orderBy: { redosled: 'asc' as const } },
  tip: true,
  oblast: true,
  videi: true,
} as const

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapNekretnina(n: any): Nekretnina {
  return {
    _id: String(n.id),
    name: n.naziv,
    slug: n.slug,
    sifra: n.sifra ?? undefined,
    opis: n.opis ?? undefined,
    cena: n.cena != null ? Number(n.cena) : undefined,
    povrsina: n.povrsina ?? undefined,
    brSoba: n.brSoba ?? undefined,
    brKupatila: n.brKupatila ?? undefined,
    energetskaKlasa: n.energetskaKlasa ?? undefined,
    vrstaGrejanja: n.vrstaGrejanja ?? undefined,
    spratnost: n.spratnost ?? undefined,
    lift: n.lift,
    lokacija: n.lokacija ?? undefined,
    adresa: n.adresa ?? undefined,
    namena: n.namena.toLowerCase() as 'prodaja' | 'izdavanje',
    status: n.status.toLowerCase() as 'dostupno' | 'prodato' | 'rezervisano',
    istaknuta: n.istaknuta,
    slike: (n.slike ?? []).map((s: { url: string; alt: string | null }) => ({
      url: s.url,
      alt: s.alt ?? undefined,
    })),
    tip: n.tip ? { name: n.tip.naziv, slug: slugify(n.tip.naziv) } : undefined,
    oblast: n.oblast ? { name: n.oblast.naziv, slug: slugify(n.oblast.naziv) } : undefined,
    lokacijaGeo:
      n.lat != null && n.lng != null ? { lat: n.lat, lng: n.lng } : undefined,
    videi: (n.videi ?? []).map(
      (v: { id: number; tip: string; url: string | null; fajlPutanja: string | null; naslov: string | null }) => ({
        _key: String(v.id),
        tip: v.tip.toLowerCase() as 'fajl' | 'youtube' | 'instagram' | 'facebook' | 'tiktok',
        url: v.url ?? undefined,
        fajlUrl: v.fajlPutanja ?? undefined,
        naslov: v.naslov ?? undefined,
      }),
    ),
  }
}

function mapOblast(o: { id: number; naziv: string }): Oblast {
  return {
    _id: String(o.id),
    name: o.naziv,
    slug: slugify(o.naziv),
    opis: undefined,
    image: undefined,
  }
}

function mapTip(t: { id: number; naziv: string }): TipNekretnine {
  return {
    _id: String(t.id),
    name: t.naziv,
    slug: slugify(t.naziv),
    description: undefined,
    image: undefined,
  }
}

export async function getAllOblasti(): Promise<Oblast[]> {
  const oblasti = await prisma.oblast.findMany({ orderBy: { naziv: 'asc' } })
  return oblasti.map(mapOblast)
}

export async function getOblastBySlug(slug: string): Promise<Oblast | null> {
  const oblasti = await prisma.oblast.findMany()
  const oblast = oblasti.find((o) => slugify(o.naziv) === slug)
  return oblast ? mapOblast(oblast) : null
}

export async function getAllTipovi(): Promise<TipNekretnine[]> {
  const tipovi = await prisma.tipNekretnine.findMany({ orderBy: { naziv: 'asc' } })
  return tipovi.map(mapTip)
}

export async function getTipBySlug(slug: string): Promise<TipNekretnine | null> {
  const tipovi = await prisma.tipNekretnine.findMany()
  const tip = tipovi.find((t) => slugify(t.naziv) === slug)
  return tip ? mapTip(tip) : null
}

export async function getIstaknuteNekretnine(): Promise<Nekretnina[]> {
  const results = await prisma.nekretnina.findMany({
    // TODO: zameniti sa firmaId iz domena kad se doda multi-tenant middleware
    where: { firmaId: FIRMA_ID, istaknuta: true },
    include,
    orderBy: { createdAt: 'desc' },
  })
  return results.map(mapNekretnina)
}

export async function getFilteredNekretnine(
  filters: NekretnineFilters = {},
): Promise<Nekretnina[]> {
  let tipId: number | undefined
  let oblastId: number | undefined

  if (filters.tipSlug) {
    const tipovi = await prisma.tipNekretnine.findMany()
    const tip = tipovi.find((t) => slugify(t.naziv) === filters.tipSlug)
    if (!tip) return []
    tipId = tip.id
  }

  if (filters.oblastSlug) {
    const oblasti = await prisma.oblast.findMany()
    const oblast = oblasti.find((o) => slugify(o.naziv) === filters.oblastSlug)
    if (!oblast) return []
    oblastId = oblast.id
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {
    // TODO: zameniti sa firmaId iz domena kad se doda multi-tenant middleware
    firmaId: FIRMA_ID,
  }

  if (filters.q?.trim()) {
    const q = filters.q.trim()
    where.OR = [
      { naziv: { contains: q } },
      { lokacija: { contains: q } },
      { sifra: { contains: q } },
    ]
  }

  if (tipId !== undefined) where.tipId = tipId
  if (oblastId !== undefined) where.oblastId = oblastId

  if (filters.namena) where.namena = filters.namena.toUpperCase()

  if (filters.sobe) {
    const n = parseInt(filters.sobe)
    where.brSoba = filters.sobe.endsWith('p') ? { gte: n } : n
  }

  if (filters.kupatila) {
    const n = parseInt(filters.kupatila)
    where.brKupatila = filters.kupatila.endsWith('p') ? { gte: n } : n
  }

  const cena: Record<string, number> = {}
  if (filters.cenaOd) cena.gte = filters.cenaOd
  if (filters.cenaDo) cena.lte = filters.cenaDo
  if (Object.keys(cena).length) where.cena = cena

  const povrsina: Record<string, number> = {}
  if (filters.m2Od) povrsina.gte = filters.m2Od
  if (filters.m2Do) povrsina.lte = filters.m2Do
  if (Object.keys(povrsina).length) where.povrsina = povrsina

  const results = await prisma.nekretnina.findMany({
    where,
    include,
    orderBy: { createdAt: 'desc' },
  })

  return results.map(mapNekretnina)
}

export async function getNekretnineBySlug(slug: string): Promise<Nekretnina | null> {
  const n = await prisma.nekretnina.findFirst({
    // TODO: zameniti sa firmaId iz domena kad se doda multi-tenant middleware
    where: { slug, firmaId: FIRMA_ID },
    include,
  })
  return n ? mapNekretnina(n) : null
}

export async function getSlicneNekretnine(
  tipSlug: string,
  excludeSlug: string,
): Promise<Nekretnina[]> {
  const tipovi = await prisma.tipNekretnine.findMany()
  const tip = tipovi.find((t) => slugify(t.naziv) === tipSlug)
  if (!tip) return []

  const results = await prisma.nekretnina.findMany({
    // TODO: zameniti sa firmaId iz domena kad se doda multi-tenant middleware
    where: { firmaId: FIRMA_ID, tipId: tip.id, slug: { not: excludeSlug } },
    take: 4,
    include,
    orderBy: { createdAt: 'desc' },
  })
  return results.map(mapNekretnina)
}

export async function getNekretnineByIds(ids: string[]): Promise<Nekretnina[]> {
  if (!ids.length) return []
  const numIds = ids.map(Number).filter(Boolean)
  const results = await prisma.nekretnina.findMany({
    // TODO: zameniti sa firmaId iz domena kad se doda multi-tenant middleware
    where: { id: { in: numIds }, firmaId: FIRMA_ID },
    include,
  })
  return results.map(mapNekretnina)
}
