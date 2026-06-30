'use server'

import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'

export async function toggleOdobrenje(
  nekretninaId: number,
): Promise<{ error: string } | undefined> {
  const session = await auth()
  if (session?.user?.role !== 'SUPER_ADMIN') return { error: 'Pristup odbijen.' }

  const nekretnina = await prisma.nekretnina.findUnique({
    where: { id: nekretninaId },
    select: { odobrenoCentralni: true },
  })
  if (!nekretnina) return { error: 'Nekretnina nije pronađena.' }

  const nowApproved = !nekretnina.odobrenoCentralni
  await prisma.nekretnina.update({
    where: { id: nekretninaId },
    data: {
      odobrenoCentralni: nowApproved,
      datumOdobrenja: nowApproved ? new Date() : null,
    },
  })

  revalidatePath('/admin/odobravanje')
}
