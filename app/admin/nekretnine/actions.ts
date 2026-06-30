'use server'

import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { Prisma, Jezik, IzvorPrevoda } from '@/lib/generated/prisma'
import { redirect } from 'next/navigation'
import { unlink } from 'fs/promises'
import path from 'path'
import { prevediNekretninu } from '@/lib/prevod'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface SlikaData {
  dbId?: number
  url: string
  alt: string
}

export interface NekretninaFormData {
  naziv: string
  sifra: string
  slug: string
  tipId: number | null
  oblastId: number | null
  namena: 'PRODAJA' | 'IZDAVANJE'
  status: 'DOSTUPNO' | 'REZERVISANO' | 'PRODATO'
  cena: number | null
  povrsina: number | null
  brSoba: number | null
  brKupatila: number | null
  energetskaKlasa: string | null
  vrstaGrejanja: string | null
  spratnost: string | null
  lift: boolean
  lokacija: string | null
  adresa: string | null
  opis: string | null
  jezikOriginala: Jezik
  istaknuta: boolean
  slike: SlikaData[]
}

// ── Helpers ───────────────────────────────────────────────────────────────────

async function getFirmaId(): Promise<number | null> {
  const session = await auth()
  if (!session?.user || !session.user.firmaId) return null
  return session.user.firmaId
}

function validate(data: NekretninaFormData): string | null {
  if (!data.naziv.trim()) return 'Naziv je obavezan.'
  if (!data.sifra.trim()) return 'Šifra je obavezna.'
  if (!data.slug.trim()) return 'Slug je obavezan.'
  if (!/^[a-z0-9-]+$/.test(data.slug.trim())) {
    return 'Slug sme da sadrži samo mala slova, brojeve i crtice.'
  }
  return null
}

async function deleteFileIfLocal(url: string) {
  if (!url.startsWith('/uploads/')) return
  try {
    await unlink(path.join(process.cwd(), 'public', url))
  } catch {
    // Ignore missing files
  }
}

// Upserts original language + AI translations for all other languages.
// Awaited before redirect — gives reliable translation on every save.
// All translation errors are silently swallowed; the nekretnina is always saved.
async function sauvajPrevode(
  nekretninaId: number,
  naziv: string,
  opis: string | null,
  jezikOriginala: Jezik,
) {
  try {
    const opisText = opis ?? ''
    const origCode = jezikOriginala.toLowerCase()

    // Save the original language as-is (manual source)
    await prisma.nekretninaPrevod.upsert({
      where: { nekretninaId_jezik: { nekretninaId, jezik: jezikOriginala } },
      create: { nekretninaId, jezik: jezikOriginala, naziv, opis: opisText, izvor: IzvorPrevoda.RUCNO },
      update: { naziv, opis: opisText, izvor: IzvorPrevoda.RUCNO },
    })

    // Translate to all other languages
    const sviJezici = [Jezik.SR, Jezik.EL, Jezik.EN, Jezik.MK, Jezik.BG, Jezik.HR]
    const ciljni = sviJezici.filter((j) => j !== jezikOriginala)
    const ciljniStr = ciljni.map((j) => j.toLowerCase())

    const prevodi = await prevediNekretninu(naziv, opisText, origCode, ciljniStr)

    await Promise.all(
      ciljni.map((jezik) => {
        const data = prevodi[jezik.toLowerCase()]
        if (!data) return Promise.resolve()
        return prisma.nekretninaPrevod.upsert({
          where: { nekretninaId_jezik: { nekretninaId, jezik } },
          create: { nekretninaId, jezik, naziv: data.naziv, opis: data.opis, izvor: IzvorPrevoda.AI },
          update: { naziv: data.naziv, opis: data.opis, izvor: IzvorPrevoda.AI },
        })
      }),
    )
  } catch {
    // Silent — user can regenerate from /admin/nekretnine/[id]/prevodi
  }
}

// ── Actions ───────────────────────────────────────────────────────────────────

export async function createNekretnina(
  data: NekretninaFormData,
): Promise<{ error: string } | undefined> {
  const firmaId = await getFirmaId()
  if (!firmaId) return { error: 'Nemate dozvolu za ovu radnju.' }

  const validationError = validate(data)
  if (validationError) return { error: validationError }

  let nekretninaId: number
  try {
    const nekretnina = await prisma.nekretnina.create({
      data: {
        firmaId,
        naziv: data.naziv.trim(),
        sifra: data.sifra.trim(),
        slug: data.slug.trim(),
        tipId: data.tipId,
        oblastId: data.oblastId,
        namena: data.namena,
        status: data.status,
        cena: data.cena,
        povrsina: data.povrsina,
        brSoba: data.brSoba,
        brKupatila: data.brKupatila,
        energetskaKlasa: data.energetskaKlasa || null,
        vrstaGrejanja: data.vrstaGrejanja || null,
        spratnost: data.spratnost || null,
        lift: data.lift,
        lokacija: data.lokacija || null,
        adresa: data.adresa || null,
        opis: data.opis || null,
        jezikOriginala: data.jezikOriginala,
        istaknuta: data.istaknuta,
        slike: data.slike.length > 0
          ? {
            create: data.slike.map((s, i) => ({
              url: s.url,
              alt: s.alt || null,
              redosled: i,
            })),
          }
          : undefined,
      },
      select: { id: true },
    })
    nekretninaId = nekretnina.id
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return { error: 'Nekretnina sa ovim slug-om već postoji. Promenite naziv ili slug.' }
    }
    return { error: 'Greška pri čuvanju. Pokušajte ponovo.' }
  }

  // Await translations before redirect — ensures they are always generated
  await sauvajPrevode(nekretninaId, data.naziv.trim(), data.opis, data.jezikOriginala)
  redirect('/admin/nekretnine')
}

export async function updateNekretnina(
  id: number,
  data: NekretninaFormData,
): Promise<{ error: string } | undefined> {
  const firmaId = await getFirmaId()
  if (!firmaId) return { error: 'Nemate dozvolu za ovu radnju.' }

  const validationError = validate(data)
  if (validationError) return { error: validationError }

  const existing = await prisma.nekretnina.findFirst({ where: { id, firmaId } })
  if (!existing) return { error: 'Nekretnina nije pronađena ili nemate pristup.' }

  // Determine which existing slike are being removed
  const currentSlike = await prisma.slika.findMany({
    where: { nekretninaId: id },
    select: { id: true, url: true },
  })
  const keptDbIds = new Set(
    data.slike.filter((s) => s.dbId !== undefined).map((s) => s.dbId!),
  )
  const removedSlike = currentSlike.filter((s) => !keptDbIds.has(s.id))

  try {
    await prisma.$transaction(async (tx) => {
      await tx.nekretnina.update({
        where: { id },
        data: {
          naziv: data.naziv.trim(),
          sifra: data.sifra.trim(),
          slug: data.slug.trim(),
          tipId: data.tipId,
          oblastId: data.oblastId,
          namena: data.namena,
          status: data.status,
          cena: data.cena,
          povrsina: data.povrsina,
          brSoba: data.brSoba,
          brKupatila: data.brKupatila,
          energetskaKlasa: data.energetskaKlasa || null,
          vrstaGrejanja: data.vrstaGrejanja || null,
          spratnost: data.spratnost || null,
          lift: data.lift,
          lokacija: data.lokacija || null,
          adresa: data.adresa || null,
          opis: data.opis || null,
          jezikOriginala: data.jezikOriginala,
          istaknuta: data.istaknuta,
        },
      })

      await tx.slika.deleteMany({ where: { nekretninaId: id } })
      if (data.slike.length > 0) {
        await tx.slika.createMany({
          data: data.slike.map((s, i) => ({
            nekretninaId: id,
            url: s.url,
            alt: s.alt || null,
            redosled: i,
          })),
        })
      }
    })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return { error: 'Nekretnina sa ovim slug-om već postoji. Promenite naziv ili slug.' }
    }
    return { error: 'Greška pri čuvanju. Pokušajte ponovo.' }
  }

  for (const s of removedSlike) {
    await deleteFileIfLocal(s.url)
  }

  // Await translations before redirect — ensures they are always regenerated after edit
  await sauvajPrevode(id, data.naziv.trim(), data.opis, data.jezikOriginala)
  redirect('/admin/nekretnine')
}

export async function deleteNekretnina(
  id: number,
): Promise<{ error: string } | undefined> {
  const firmaId = await getFirmaId()
  if (!firmaId) return { error: 'Nemate dozvolu za ovu radnju.' }

  const existing = await prisma.nekretnina.findFirst({
    where: { id, firmaId },
    include: { slike: { select: { url: true } } },
  })
  if (!existing) return { error: 'Nekretnina nije pronađena ili nemate pristup.' }

  try {
    await prisma.nekretnina.delete({ where: { id } })
  } catch {
    return { error: 'Greška pri brisanju. Pokušajte ponovo.' }
  }

  for (const s of existing.slike) {
    await deleteFileIfLocal(s.url)
  }
}
