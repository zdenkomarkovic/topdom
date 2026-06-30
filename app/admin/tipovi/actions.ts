'use server'

import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@/lib/generated/prisma'

// TipNekretnine.@@unique([firmaId, naziv]) → P2002 na duplikat unutar iste firme

async function getSession() {
  const session = await auth()
  if (!session?.user) return null
  return session
}

export async function createTip(
  naziv: string,
): Promise<{ error: string } | undefined> {
  const session = await getSession()
  if (!session) return { error: 'Niste prijavljeni.' }
  if (!session.user.firmaId) return { error: 'Nemate dozvolu za ovu radnju.' }

  if (!naziv.trim()) return { error: 'Naziv je obavezan.' }

  try {
    await prisma.tipNekretnine.create({
      data: { firmaId: session.user.firmaId, naziv: naziv.trim() },
    })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return { error: `Tip "${naziv.trim()}" već postoji za vašu firmu.` }
    }
    return { error: 'Greška pri čuvanju. Pokušajte ponovo.' }
  }
}

export async function updateTip(
  id: number,
  naziv: string,
): Promise<{ error: string } | undefined> {
  const session = await getSession()
  if (!session) return { error: 'Niste prijavljeni.' }
  if (!naziv.trim()) return { error: 'Naziv je obavezan.' }

  const isSuperAdmin = session.user.role === 'SUPER_ADMIN'
  const firmaId = session.user.firmaId

  const existing = await prisma.tipNekretnine.findUnique({ where: { id } })
  if (!existing) return { error: 'Unos nije pronađen.' }
  if (!isSuperAdmin && existing.firmaId !== firmaId) {
    return { error: 'Nemate pristup ovom unosu.' }
  }

  try {
    await prisma.tipNekretnine.update({ where: { id }, data: { naziv: naziv.trim() } })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return { error: `Tip "${naziv.trim()}" već postoji za vašu firmu.` }
    }
    return { error: 'Greška pri čuvanju. Pokušajte ponovo.' }
  }
}

export async function deleteTip(
  id: number,
): Promise<{ error: string } | undefined> {
  const session = await getSession()
  if (!session) return { error: 'Niste prijavljeni.' }

  const isSuperAdmin = session.user.role === 'SUPER_ADMIN'
  const firmaId = session.user.firmaId

  const existing = await prisma.tipNekretnine.findUnique({ where: { id } })
  if (!existing) return { error: 'Unos nije pronađen.' }
  if (!isSuperAdmin && existing.firmaId !== firmaId) {
    return { error: 'Nemate pristup ovom unosu.' }
  }

  try {
    await prisma.tipNekretnine.delete({ where: { id } })
  } catch {
    return { error: 'Greška pri brisanju. Pokušajte ponovo.' }
  }
}
