'use client'

import { signOut } from 'next-auth/react'

export default function SignOutButton({ compact = false }: { compact?: boolean }) {
  return (
    <button
      onClick={() => signOut({ callbackUrl: '/login' })}
      className={
        compact
          ? 'text-gray-400 hover:text-white text-sm transition-colors'
          : 'w-full text-left px-3 py-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors text-sm'
      }
    >
      Odjava
    </button>
  )
}
