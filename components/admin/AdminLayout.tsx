import Link from 'next/link'
import SignOutButton from './SignOutButton'

interface Props {
  children: React.ReactNode
  userName: string
  firmaNaziv?: string | null
  role?: string | null
}

export default function AdminLayout({ children, userName, firmaNaziv, role }: Props) {
  const isSuperAdmin = role === 'SUPER_ADMIN'

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* ── Sidebar (desktop) ─────────────────────────────────── */}
      <aside className="hidden md:flex w-56 bg-gray-900 flex-col shrink-0 fixed inset-y-0 left-0 z-30">
        {/* Brand */}
        <div className="px-5 py-4 border-b border-gray-800">
          <Link href="/" className="text-white font-semibold text-sm tracking-tight hover:text-gray-200 transition-colors">
            {process.env.NEXT_PUBLIC_SITE_NAME ?? 'Nekretnine'}
          </Link>
          <span className="ml-1.5 text-gray-600 text-xs">/ admin</span>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          <Link
            href="/admin/nekretnine"
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-gray-300 hover:text-white hover:bg-gray-800 transition-colors text-sm"
          >
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
            </svg>
            Nekretnine
          </Link>

          <div className="pt-3 pb-1 px-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-600">
              {isSuperAdmin ? 'Pregled' : 'Moja firma'}
            </p>
          </div>

          <Link
            href="/admin/tipovi"
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-gray-300 hover:text-white hover:bg-gray-800 transition-colors text-sm"
          >
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 6h.008v.008H6V6z" />
            </svg>
            Tipovi nekretnina
          </Link>

          <Link
            href="/admin/oblasti"
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-gray-300 hover:text-white hover:bg-gray-800 transition-colors text-sm"
          >
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
            </svg>
            Oblasti
          </Link>

          {isSuperAdmin && (
            <>
              <div className="pt-3 pb-1 px-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-600">
                  Portal
                </p>
              </div>
              <Link
                href="/admin/odobravanje"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-gray-300 hover:text-white hover:bg-gray-800 transition-colors text-sm"
              >
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Odobravanje ponuda
              </Link>
            </>
          )}
        </nav>

        {/* Footer: user + sign out */}
        <div className="px-4 py-4 border-t border-gray-800">
          <div className="min-w-0 mb-3">
            <p className="text-sm text-white font-medium truncate">{userName}</p>
            {firmaNaziv && (
              <p className="text-xs text-gray-500 truncate mt-0.5">{firmaNaziv}</p>
            )}
            {isSuperAdmin && (
              <p className="text-xs text-gray-500 mt-0.5">Super Admin</p>
            )}
          </div>
          <SignOutButton />
        </div>
      </aside>

      {/* ── Mobile top bar ────────────────────────────────────── */}
      <div className="md:hidden fixed top-0 inset-x-0 z-30 bg-gray-900 h-12 flex items-center justify-between px-4 border-b border-gray-800">
        <Link href="/" className="text-white text-sm font-semibold">
          {process.env.NEXT_PUBLIC_SITE_NAME ?? 'Nekretnine'}
          <span className="text-gray-600 ml-1 text-xs">/ admin</span>
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/admin/nekretnine" className="text-gray-300 hover:text-white text-sm transition-colors">
            Nekretnine
          </Link>
          <Link href="/admin/tipovi" className="text-gray-300 hover:text-white text-sm transition-colors">
            Tipovi
          </Link>
          <Link href="/admin/oblasti" className="text-gray-300 hover:text-white text-sm transition-colors">
            Oblasti
          </Link>
          {isSuperAdmin && (
            <Link href="/admin/odobravanje" className="text-gray-300 hover:text-white text-sm transition-colors">
              Odobravanje
            </Link>
          )}
          <SignOutButton compact />
        </div>
      </div>

      {/* ── Main content ──────────────────────────────────────── */}
      <main className="md:ml-56 flex-1 min-h-screen flex flex-col">
        <div className="md:hidden h-12 shrink-0" />
        {children}
      </main>
    </div>
  )
}
