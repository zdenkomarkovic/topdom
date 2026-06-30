import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import AdminLayout from '@/components/admin/AdminLayout'

export default async function AdminRootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const firma = session.user.firmaId
    ? await prisma.firma.findUnique({
        where: { id: session.user.firmaId },
        select: { naziv: true },
      })
    : null

  return (
    <AdminLayout
      userName={session.user.name ?? session.user.email ?? 'Korisnik'}
      firmaNaziv={firma?.naziv}
      role={session.user.role}
    >
      {children}
    </AdminLayout>
  )
}
