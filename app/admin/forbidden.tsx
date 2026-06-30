import Link from 'next/link'

export default function ForbiddenPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white border border-gray-200 rounded-xl p-8 max-w-sm w-full text-center">
        <p className="text-4xl font-bold text-gray-200 mb-2">403</p>
        <h1 className="text-lg font-semibold text-gray-900 mb-2">Pristup odbijen</h1>
        <p className="text-sm text-gray-500 mb-6">
          Nemate dozvolu da pristupite ovom resursu.
        </p>
        <Link
          href="/admin/nekretnine"
          className="inline-block px-4 py-2 bg-black text-white text-sm rounded-lg hover:bg-gray-800 transition-colors"
        >
          Nazad na listu
        </Link>
      </div>
    </div>
  )
}
