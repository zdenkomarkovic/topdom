"use client"

import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"

export default function LoginPage() {
  const router = useRouter()
  const [greska, setGreska] = useState<string | null>(null)
  const [ucitava, setUcitava] = useState(false)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setGreska(null)
    setUcitava(true)

    const form = e.currentTarget
    const email = (form.elements.namedItem("email") as HTMLInputElement).value
    const lozinka = (form.elements.namedItem("lozinka") as HTMLInputElement).value

    try {
      const result = await signIn("credentials", {
        email,
        lozinka,
        redirect: false,
      })

      if (result?.error) {
        setGreska("Pogrešan email ili lozinka.")
      } else {
        router.push("/admin")
        router.refresh()
      }
    } catch {
      setGreska("Greška pri prijavi. Pokušajte ponovo.")
    } finally {
      setUcitava(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-md p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6 text-center">
          Prijava
        </h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Email adresa
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="admin@firma.test"
            />
          </div>

          <div>
            <label
              htmlFor="lozinka"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Lozinka
            </label>
            <input
              id="lozinka"
              name="lozinka"
              type="password"
              required
              autoComplete="current-password"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="••••••••"
            />
          </div>

          {greska && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
              {greska}
            </p>
          )}

          <button
            type="submit"
            disabled={ucitava}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-medium rounded-lg py-2 text-sm transition-colors"
          >
            {ucitava ? "Prijavljivanje..." : "Prijavi se"}
          </button>
        </form>
      </div>
    </div>
  )
}
