import type { NextAuthConfig } from "next-auth"

/**
 * Edge-runtime-safe config — bez Prisma i Node.js-only modula.
 * Koristi se u middleware.ts (Vercel Edge / Cloudflare Workers).
 * Credentials provider i bcrypt su samo u auth.ts (Node.js runtime).
 */
export const authConfig = {
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt" as const,
  },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = user.role
        token.firmaId = user.firmaId
      }
      return token
    },
    session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string
        session.user.role = token.role as "SUPER_ADMIN" | "FIRMA_ADMIN"
        session.user.firmaId = token.firmaId as number | null
      }
      return session
    },
  },
  providers: [],
} satisfies NextAuthConfig
