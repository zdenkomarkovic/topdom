'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import FavoritesLink from './FavoritesLink'

interface Props {
  showOblasti: boolean
  showTipovi: boolean
}

export default function MobileMenu({ showOblasti, showTipovi }: Props) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  useEffect(() => { setOpen(false) }, [pathname])

  return (
    <>
      <button
        className="md:hidden flex flex-col justify-center items-center w-8 h-8 gap-1.5"
        onClick={() => setOpen((o) => !o)}
        aria-label="Meni"
      >
        <span className={`block w-5 h-0.5 bg-black transition-all duration-200 ${open ? 'rotate-45 translate-y-2' : ''}`} />
        <span className={`block w-5 h-0.5 bg-black transition-all duration-200 ${open ? 'opacity-0' : ''}`} />
        <span className={`block w-5 h-0.5 bg-black transition-all duration-200 ${open ? '-rotate-45 -translate-y-2' : ''}`} />
      </button>

      {open && (
        <div className="md:hidden absolute top-16 left-0 right-0 bg-white border-b border-gray-200 shadow-sm z-50">
          <nav className="max-w-6xl mx-auto px-4 py-4 flex flex-col gap-4 text-sm">
            <Link href="/" className="hover:underline underline-offset-4">Početna</Link>
            {showOblasti && (
              <Link href="/oblasti" className="hover:underline underline-offset-4">Oblasti</Link>
            )}
            {showTipovi && (
              <Link href="/tipovi" className="hover:underline underline-offset-4">Tipovi</Link>
            )}
            <Link href="/nekretnine" className="hover:underline underline-offset-4">Sve nekretnine</Link>
            <Link href="/kontakt" className="hover:underline underline-offset-4">Kontakt</Link>
            <FavoritesLink />
          </nav>
        </div>
      )}
    </>
  )
}
