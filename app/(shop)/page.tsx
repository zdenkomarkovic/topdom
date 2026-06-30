import Link from 'next/link'
import TipList from '@/components/shop/CategoryList'
import OblastList from '@/components/shop/OblastList'
import PaginatedPropertyGrid from '@/components/shop/PaginatedPropertyGrid'
import { getIstaknuteNekretnine, getAllTipovi, getAllOblasti } from '@/lib/db/queries'

export default async function HomePage() {
  const [istaknuteNekretnine, tipovi, oblasti] = await Promise.all([
    getIstaknuteNekretnine(),
    getAllTipovi(),
    getAllOblasti(),
  ])

  return (
    <main className="max-w-6xl mx-auto px-4 py-10 space-y-16">
      {oblasti.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold mb-6">Pretraži po oblastima</h2>
          <OblastList oblasti={oblasti} />
        </section>
      )}

      {tipovi.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold mb-6">Tipovi nekretnina</h2>
          <TipList categories={tipovi} />
        </section>
      )}

      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Istaknute nekretnine</h2>
          <Link href="/nekretnine" className="text-sm hover:underline underline-offset-4">
            Sve nekretnine &rarr;
          </Link>
        </div>
        <PaginatedPropertyGrid products={istaknuteNekretnine} emptyMessage="Nema istaknutih nekretnina." />
      </section>
    </main>
  )
}
