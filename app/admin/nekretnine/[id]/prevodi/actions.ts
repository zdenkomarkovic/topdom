'use server'

import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { Jezik, IzvorPrevoda } from '@/lib/generated/prisma'
import { prevediJedan } from '@/lib/prevod'
import { revalidatePath } from 'next/cache'

async function getFirmaIdAndOwnership(nekretninaId: number) {
  const session = await auth()
  if (!session?.user?.firmaId) return null

  const nekretnina = await prisma.nekretnina.findFirst({
    where: { id: nekretninaId, firmaId: session.user.firmaId },
    select: { id: true, naziv: true, opis: true, jezikOriginala: true },
  })
  return nekretnina ?? null
}

export async function updatePrevod(
  nekretninaId: number,
  jezik: Jezik,
  naziv: string,
  opis: string,
): Promise<{ error: string } | undefined> {
  const nekretnina = await getFirmaIdAndOwnership(nekretninaId)
  if (!nekretnina) return { error: 'Pristup odbijen ili nekretnina nije pronađena.' }

  if (!naziv.trim()) return { error: 'Naziv je obavezan.' }

  try {
    await prisma.nekretninaPrevod.upsert({
      where: { nekretninaId_jezik: { nekretninaId, jezik } },
      create: { nekretninaId, jezik, naziv: naziv.trim(), opis: opis.trim(), izvor: IzvorPrevoda.RUCNO },
      update: { naziv: naziv.trim(), opis: opis.trim(), izvor: IzvorPrevoda.RUCNO },
    })
  } catch {
    return { error: 'Greška pri čuvanju. Pokušajte ponovo.' }
  }

  revalidatePath(`/admin/nekretnine/${nekretninaId}/prevodi`)
}

export async function regenerisiPrevod(
  nekretninaId: number,
  jezik: Jezik,
): Promise<{ naziv: string; opis: string } | { error: string }> {
  const nekretnina = await getFirmaIdAndOwnership(nekretninaId)
  if (!nekretnina) return { error: 'Pristup odbijen ili nekretnina nije pronađena.' }

  if (jezik === nekretnina.jezikOriginala) {
    return { error: 'Originalni tekst se ne može regenerisati AI-jem. Uredite ga direktno.' }
  }

  let prevod: { naziv: string; opis: string }
  try {
    prevod = await prevediJedan(
      nekretnina.naziv,
      nekretnina.opis ?? '',
      jezik.toLowerCase(),
      nekretnina.jezikOriginala.toLowerCase(),
    )
  } catch {
    return { error: 'AI prevod nije uspeo. Proverite GEMINI_API_KEY ili pokušajte ponovo.' }
  }

  try {
    await prisma.nekretninaPrevod.upsert({
      where: { nekretninaId_jezik: { nekretninaId, jezik } },
      create: { nekretninaId, jezik, naziv: prevod.naziv, opis: prevod.opis, izvor: IzvorPrevoda.AI },
      update: { naziv: prevod.naziv, opis: prevod.opis, izvor: IzvorPrevoda.AI },
    })
  } catch {
    return { error: 'Greška pri čuvanju prevoda. Pokušajte ponovo.' }
  }

  revalidatePath(`/admin/nekretnine/${nekretninaId}/prevodi`)
  return { naziv: prevod.naziv, opis: prevod.opis }
}
