import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { authConfig } from "./auth.config"

// Augmentacije su u types/next-auth.d.ts

// ─── NextAuth instanca ────────────────────────────────────────────────────────

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        lozinka: { label: "Lozinka", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.lozinka) return null

        const korisnik = await prisma.korisnik.findUnique({
          where: { email: credentials.email as string },
          select: {
            id: true,
            email: true,
            ime: true,
            lozinkaHash: true,
            role: true,
            firmaId: true,
          },
        })

        if (!korisnik) return null

        const lozinkaOk = await bcrypt.compare(
          credentials.lozinka as string,
          korisnik.lozinkaHash,
        )

        if (!lozinkaOk) return null

        return {
          id: String(korisnik.id),
          email: korisnik.email,
          name: korisnik.ime,
          role: korisnik.role,
          firmaId: korisnik.firmaId,
        }
      },
    }),
  ],
})
