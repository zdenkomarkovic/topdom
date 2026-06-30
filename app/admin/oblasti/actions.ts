'use server'

import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'

// Oblast nema unique constraint na naziv — duplikati unutar firme su mogući

async function getSession() {
  const session = await auth()
  if (!session?.user) return null
  return session
}

export async function createOblast(
  naziv: string,
): Promise<{ error: string } | undefined> {
  const session = await getSession()
  if (!session) return { error: 'Niste prijavljeni.' }
  if (!session.user.firmaId) return { error: 'Nemate dozvolu za ovu radnju.' }

  if (!naziv.trim()) return { error: 'Naziv je obavezan.' }

  // TODO: Allow selecting drzavaId from UI when multi-country form is added
  const drzava = await prisma.drzava.findUnique({ where: { kod: 'RS' } })
  if (!drzava) return { error: 'Podrazumevana država nije pronađena u bazi.' }

  try {
    await prisma.oblast.create({
      data: { firmaId: session.user.firmaId, drzavaId: drzava.id, naziv: naziv.trim() },
    })
  } catch {
    return { error: 'Greška pri čuvanju. Pokušajte ponovo.' }
  }
}

export async function updateOblast(
  id: number,
  naziv: string,
): Promise<{ error: string } | undefined> {
  const session = await getSession()
  if (!session) return { error: 'Niste prijavljeni.' }
  if (!naziv.trim()) return { error: 'Naziv je obavezan.' }

  const isSuperAdmin = session.user.role === 'SUPER_ADMIN'
  const firmaId = session.user.firmaId

  const existing = await prisma.oblast.findUnique({ where: { id } })
  if (!existing) return { error: 'Unos nije pronađen.' }
  if (!isSuperAdmin && existing.firmaId !== firmaId) {
    return { error: 'Nemate pristup ovom unosu.' }
  }

  try {
    await prisma.oblast.update({ where: { id }, data: { naziv: naziv.trim() } })
  } catch {
    return { error: 'Greška pri čuvanju. Pokušajte ponovo.' }
  }
}

export async function deleteOblast(
  id: number,
): Promise<{ error: string } | undefined> {
  const session = await getSession()
  if (!session) return { error: 'Niste prijavljeni.' }

  const isSuperAdmin = session.user.role === 'SUPER_ADMIN'
  const firmaId = session.user.firmaId

  const existing = await prisma.oblast.findUnique({ where: { id } })
  if (!existing) return { error: 'Unos nije pronađen.' }
  if (!isSuperAdmin && existing.firmaId !== firmaId) {
    return { error: 'Nemate pristup ovom unosu.' }
  }

  try {
    await prisma.oblast.delete({ where: { id } })
  } catch {
    return { error: 'Greška pri brisanju. Pokušajte ponovo.' }
  }
}
