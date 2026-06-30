import Link from 'next/link'
import FavoritesLink from './FavoritesLink'
import MobileMenu from './MobileMenu'
import { getAllTipovi, getAllOblasti } from '@/lib/db/queries'

export default async function Header() {
  const [tipovi, oblasti] = await Promise.all([getAllTipovi(), getAllOblasti()])

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between relative">
        <Link href="/" className="font-semibold text-lg tracking-tight">
          {process.env.NEXT_PUBLIC_SITE_NAME ?? 'Nekretnine'}
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm">
          <Link href="/" className="hover:underline underline-offset-4">Početna</Link>
          {oblasti.length > 0 && (
            <Link href="/oblasti" className="hover:underline underline-offset-4">Oblasti</Link>
          )}
          {tipovi.length > 0 && (
            <Link href="/tipovi" className="hover:underline underline-offset-4">Tipovi</Link>
          )}
          <Link href="/nekretnine" className="hover:underline underline-offset-4">Sve nekretnine</Link>
          <Link href="/kontakt" className="hover:underline underline-offset-4">Kontakt</Link>
          <FavoritesLink />
        </nav>

        <MobileMenu showOblasti={oblasti.length > 0} showTipovi={tipovi.length > 0} />
      </div>
    </header>
  )
}
