import type { DefaultSession } from "next-auth"

declare module "next-auth" {
  interface User {
    id: string
    role: "SUPER_ADMIN" | "FIRMA_ADMIN"
    firmaId: number | null
  }
  interface Session {
    user: {
      id: string
      role: "SUPER_ADMIN" | "FIRMA_ADMIN"
      firmaId: number | null
    } & DefaultSession["user"]
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id: string
    role: "SUPER_ADMIN" | "FIRMA_ADMIN"
    firmaId: number | null
  }
}
