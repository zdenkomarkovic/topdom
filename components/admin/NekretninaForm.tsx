'use client'

import { useState, useRef, useCallback } from 'react'
import Link from 'next/link'
import { createNekretnina, updateNekretnina, type NekretninaFormData, type SlikaData } from '@/app/admin/nekretnine/actions'
import type { Jezik } from '@/lib/generated/prisma'

// ── Helpers ──────────────────────────────────────────────────────────────────

function slugify(str: string): string {
  return str
    .toLowerCase()
    .replace(/[čć]/g, 'c')
    .replace(/š/g, 's')
    .replace(/ž/g, 'z')
    .replace(/đ/g, 'dj')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// ── Types ─────────────────────────────────────────────────────────────────────

interface SlikaEntry {
  tempId: string
  dbId?: number
  url: string
  alt: string
  uploading: boolean
  uploadError?: string
}

export interface InitialData {
  id: number
  naziv: string
  sifra: string
  slug: string
  tipId: number | null
  oblastId: number | null
  namena: string
  status: string
  cena: number | null
  povrsina: number | null
  brSoba: number | null
  brKupatila: number | null
  energetskaKlasa: string | null
  vrstaGrejanja: string | null
  spratnost: string | null
  lift: boolean
  lokacija: string | null
  adresa: string | null
  opis: string | null
  jezikOriginala: Jezik
  istaknuta: boolean
  slike?: { id: number; url: string; alt: string | null; redosled: number }[]
}

interface Props {
  initialData?: InitialData
  tipovi: { id: number; naziv: string }[]
  oblasti: { id: number; naziv: string }[]
}

// ── Sub-components ────────────────────────────────────────────────────────────

const inp = 'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-black transition-colors'
const sel = 'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-black transition-colors bg-white'

function Label({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block text-sm font-medium text-gray-700 mb-1">
      {children}
      {required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-400">{title}</h2>
      {children}
    </div>
  )
}

// ── Main form ─────────────────────────────────────────────────────────────────

export default function NekretninaForm({ initialData, tipovi, oblasti }: Props) {
  const isEditing = !!initialData

  // ── Basic field state ──
  const [naziv, setNaziv] = useState(initialData?.naziv ?? '')
  const [sifra, setSifra] = useState(initialData?.sifra ?? '')
  const [slug, setSlug] = useState(initialData?.slug ?? '')
  const [slugTouched, setSlugTouched] = useState(isEditing)
  const [tipId, setTipId] = useState(initialData?.tipId?.toString() ?? '')
  const [oblastId, setOblastId] = useState(initialData?.oblastId?.toString() ?? '')
  const [namena, setNamena] = useState(initialData?.namena ?? 'PRODAJA')
  const [status, setStatus] = useState(initialData?.status ?? 'DOSTUPNO')
  const [cena, setCena] = useState(initialData?.cena?.toString() ?? '')
  const [povrsina, setPovrsina] = useState(initialData?.povrsina?.toString() ?? '')
  const [brSoba, setBrSoba] = useState(initialData?.brSoba?.toString() ?? '')
  const [brKupatila, setBrKupatila] = useState(initialData?.brKupatila?.toString() ?? '')
  const [energetskaKlasa, setEnergetska] = useState(initialData?.energetskaKlasa ?? '')
  const [vrstaGrejanja, setGrejanje] = useState(initialData?.vrstaGrejanja ?? '')
  const [spratnost, setSpratnost] = useState(initialData?.spratnost ?? '')
  const [lift, setLift] = useState(initialData?.lift ?? false)
  const [lokacija, setLokacija] = useState(initialData?.lokacija ?? '')
  const [adresa, setAdresa] = useState(initialData?.adresa ?? '')
  const [opis, setOpis] = useState(initialData?.opis ?? '')
  const [jezikOriginala, setJezikOriginala] = useState<Jezik>(initialData?.jezikOriginala ?? ('EL' as Jezik))
  const [istaknuta, setIstaknuta] = useState(initialData?.istaknuta ?? false)

  // ── Image state ──
  const [images, setImages] = useState<SlikaEntry[]>(
    () =>
      initialData?.slike?.map((s) => ({
        tempId: `db-${s.id}`,
        dbId: s.id,
        url: s.url,
        alt: s.alt ?? '',
        uploading: false,
      })) ?? [],
  )
  const [isDragOver, setIsDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // ── Form state ──
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const uploadBasePath = initialData?.id
    ? `/api/admin/upload?nekretninaId=${initialData.id}`
    : '/api/admin/upload'

  const isUploading = images.some((img) => img.uploading)

  // ── Slug handlers ──

  function handleNazivChange(val: string) {
    setNaziv(val)
    if (!slugTouched) setSlug(slugify(val))
  }

  function handleSlugChange(val: string) {
    setSlug(val)
    setSlugTouched(true)
  }

  function resetSlug() {
    setSlug(slugify(naziv))
    setSlugTouched(false)
  }

  // ── Image handlers ──

  const uploadFiles = useCallback(
    async (files: File[]) => {
      const newEntries: SlikaEntry[] = files.map((_, i) => ({
        tempId: `new-${Date.now()}-${i}`,
        url: '',
        alt: '',
        uploading: true,
      }))

      setImages((prev) => [...prev, ...newEntries])

      const pairs = files.map((file, i) => ({ file, entry: newEntries[i] as SlikaEntry }))

      await Promise.all(
        pairs.map(async ({ file, entry }) => {
          const fd = new FormData()
          fd.append('file', file)

          try {
            const res = await fetch(uploadBasePath, { method: 'POST', body: fd })
            const json = (await res.json()) as { url?: string; error?: string }

            setImages((prev) =>
              prev.map((img) =>
                img.tempId === entry.tempId
                  ? res.ok && json.url
                    ? { ...img, uploading: false, url: json.url }
                    : { ...img, uploading: false, uploadError: json.error ?? 'Greška pri uploadu.' }
                  : img,
              ),
            )
          } catch {
            setImages((prev) =>
              prev.map((img) =>
                img.tempId === entry.tempId
                  ? { ...img, uploading: false, uploadError: 'Mreža: greška pri uploadu.' }
                  : img,
              ),
            )
          }
        }),
      )
    },
    [uploadBasePath],
  )

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    if (files.length > 0) uploadFiles(files)
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault()
    setIsDragOver(true)
  }

  function handleDragLeave(e: React.DragEvent) {
    e.preventDefault()
    setIsDragOver(false)
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setIsDragOver(false)
    const files = Array.from(e.dataTransfer.files).filter((f) =>
      ['image/jpeg', 'image/png', 'image/webp'].includes(f.type),
    )
    if (files.length > 0) uploadFiles(files)
  }

  function removeImage(tempId: string) {
    setImages((prev) => prev.filter((img) => img.tempId !== tempId))
  }

  function updateAlt(tempId: string, alt: string) {
    setImages((prev) =>
      prev.map((img) => (img.tempId === tempId ? { ...img, alt } : img)),
    )
  }

  function moveImage(index: number, dir: -1 | 1) {
    const next = index + dir
    if (next < 0 || next >= images.length) return
    setImages((prev) => {
      const arr = [...prev]
      const a = arr[index]!
      const b = arr[next]!
      arr[index] = b
      arr[next] = a
      return arr
    })
  }

  // ── Submit ──

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (isUploading) {
      setError('Sačekajte dok se sve slike ne otpreme.')
      return
    }

    setPending(true)

    const slike: SlikaData[] = images
      .filter((img) => img.url && !img.uploadError)
      .map((img) => ({ dbId: img.dbId, url: img.url, alt: img.alt }))

    const data: NekretninaFormData = {
      naziv,
      sifra,
      slug,
      tipId: tipId ? parseInt(tipId) : null,
      oblastId: oblastId ? parseInt(oblastId) : null,
      namena: namena as 'PRODAJA' | 'IZDAVANJE',
      status: status as 'DOSTUPNO' | 'REZERVISANO' | 'PRODATO',
      cena: cena ? parseFloat(cena) : null,
      povrsina: povrsina ? parseFloat(povrsina) : null,
      brSoba: brSoba ? parseInt(brSoba) : null,
      brKupatila: brKupatila ? parseInt(brKupatila) : null,
      energetskaKlasa: energetskaKlasa || null,
      vrstaGrejanja: vrstaGrejanja || null,
      spratnost: spratnost || null,
      lift,
      lokacija: lokacija || null,
      adresa: adresa || null,
      opis: opis || null,
      jezikOriginala,
      istaknuta,
      slike,
    }

    const result = isEditing
      ? await updateNekretnina(initialData.id, data)
      : await createNekretnina(data)

    if (result?.error) {
      setError(result.error)
      setPending(false)
    }
  }

  // ── Render ──

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* ── Osnovno ── */}
      <Section title="Osnovno">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <Label required>Naziv</Label>
            <input
              type="text"
              value={naziv}
              onChange={(e) => handleNazivChange(e.target.value)}
              required
              placeholder="npr. Dvosoban stan Vračar"
              className={inp}
            />
          </div>

          <div>
            <Label required>Šifra</Label>
            <input
              type="text"
              value={sifra}
              onChange={(e) => setSifra(e.target.value)}
              required
              placeholder="npr. VRA-001"
              className={inp}
            />
          </div>

          <div>
            <Label required>Slug (URL)</Label>
            <div className="flex gap-2">
              <input
                type="text"
                value={slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                required
                pattern="[a-z0-9-]+"
                title="Samo mala slova, brojevi i crtice"
                placeholder="dvosoban-stan-vracar"
                className={inp}
              />
              {slugTouched && naziv && (
                <button
                  type="button"
                  onClick={resetSlug}
                  title="Regeneriši slug iz naziva"
                  className="shrink-0 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-500 hover:border-black hover:text-black transition-colors"
                >
                  ↻
                </button>
              )}
            </div>
            <p className="text-xs text-gray-400 mt-1">Automatski se generiše, može se ručno izmeniti.</p>
          </div>

          <div>
            <Label>Tip nekretnine</Label>
            <select value={tipId} onChange={(e) => setTipId(e.target.value)} className={sel}>
              <option value="">— Izaberite tip —</option>
              {tipovi.map((t) => (
                <option key={t.id} value={t.id}>{t.naziv}</option>
              ))}
            </select>
          </div>

          <div>
            <Label>Oblast</Label>
            <select value={oblastId} onChange={(e) => setOblastId(e.target.value)} className={sel}>
              <option value="">— Izaberite oblast —</option>
              {oblasti.map((o) => (
                <option key={o.id} value={o.id}>{o.naziv}</option>
              ))}
            </select>
          </div>

          <div>
            <Label required>Jezik unosa</Label>
            <select
              value={jezikOriginala}
              onChange={(e) => setJezikOriginala(e.target.value as Jezik)}
              className={sel}
            >
              <option value="EL">Grčki</option>
              <option value="SR">Srpski</option>
              <option value="EN">Engleski</option>
              <option value="MK">Makedonski</option>
              <option value="BG">Bugarski</option>
              <option value="HR">Hrvatski</option>
            </select>
            <p className="text-xs text-gray-400 mt-1">Na koji jezik su uneti naziv i opis. AI prevodi na sve ostale.</p>
          </div>
        </div>
      </Section>

      {/* ── Transakcija ── */}
      <Section title="Transakcija">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label required>Namena</Label>
            <select value={namena} onChange={(e) => setNamena(e.target.value)} className={sel}>
              <option value="PRODAJA">Prodaja</option>
              <option value="IZDAVANJE">Izdavanje</option>
            </select>
          </div>

          <div>
            <Label required>Status</Label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={sel}>
              <option value="DOSTUPNO">Dostupno</option>
              <option value="REZERVISANO">Rezervisano</option>
              <option value="PRODATO">Prodato</option>
            </select>
          </div>

          <div>
            <Label>Cena (EUR)</Label>
            <input
              type="number"
              min={0}
              value={cena}
              onChange={(e) => setCena(e.target.value)}
              placeholder="Ostavi prazno = cena na upit"
              className={inp}
            />
          </div>
        </div>
      </Section>

      {/* ── Fizičke karakteristike ── */}
      <Section title="Fizičke karakteristike">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <Label>Površina (m²)</Label>
            <input type="number" min={0} step="0.1" value={povrsina} onChange={(e) => setPovrsina(e.target.value)} placeholder="npr. 65" className={inp} />
          </div>
          <div>
            <Label>Br. soba</Label>
            <input type="number" min={0} value={brSoba} onChange={(e) => setBrSoba(e.target.value)} placeholder="npr. 2" className={inp} />
          </div>
          <div>
            <Label>Br. kupatila</Label>
            <input type="number" min={0} value={brKupatila} onChange={(e) => setBrKupatila(e.target.value)} placeholder="npr. 1" className={inp} />
          </div>
          <div>
            <Label>Energetska klasa</Label>
            <input type="text" value={energetskaKlasa} onChange={(e) => setEnergetska(e.target.value)} placeholder="npr. A+" className={inp} />
          </div>
          <div>
            <Label>Vrsta grejanja</Label>
            <input type="text" value={vrstaGrejanja} onChange={(e) => setGrejanje(e.target.value)} placeholder="npr. centralno" className={inp} />
          </div>
          <div>
            <Label>Spratnost</Label>
            <input type="text" value={spratnost} onChange={(e) => setSpratnost(e.target.value)} placeholder="npr. 3" className={inp} />
          </div>
          <div className="flex items-center gap-2 pt-6">
            <input
              id="lift"
              type="checkbox"
              checked={lift}
              onChange={(e) => setLift(e.target.checked)}
              className="w-4 h-4 accent-black"
            />
            <label htmlFor="lift" className="text-sm text-gray-700">Lift</label>
          </div>
        </div>
      </Section>

      {/* ── Lokacija ── */}
      <Section title="Lokacija">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label>Lokacija (kvart/grad)</Label>
            <input type="text" value={lokacija} onChange={(e) => setLokacija(e.target.value)} placeholder="npr. Vračar, Beograd" className={inp} />
          </div>
          <div>
            <Label>Adresa</Label>
            <input type="text" value={adresa} onChange={(e) => setAdresa(e.target.value)} placeholder="npr. Ulica bb" className={inp} />
          </div>
        </div>
      </Section>

      {/* ── Opis ── */}
      <Section title="Opis">
        <div>
          <Label>Opis nekretnine</Label>
          <textarea
            value={opis}
            onChange={(e) => setOpis(e.target.value)}
            rows={5}
            placeholder="Detaljan opis nekretnine..."
            className={`${inp} resize-y`}
          />
        </div>
        <div className="flex items-center gap-2">
          <input
            id="istaknuta"
            type="checkbox"
            checked={istaknuta}
            onChange={(e) => setIstaknuta(e.target.checked)}
            className="w-4 h-4 accent-black"
          />
          <label htmlFor="istaknuta" className="text-sm text-gray-700">
            Istaknuta nekretnina (prikazuje se na naslovnoj strani)
          </label>
        </div>
      </Section>

      {/* ── Slike ── */}
      <Section title="Slike">
        {/* Drop zone */}
        <div
          role="button"
          tabIndex={0}
          aria-label="Dodaj slike"
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors select-none ${
            isDragOver
              ? 'border-black bg-gray-50'
              : 'border-gray-300 hover:border-gray-400'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleFileChange}
          />
          <div className="flex flex-col items-center gap-1.5">
            <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
            <p className="text-sm text-gray-600 font-medium">Kliknite ili prevucite slike ovde</p>
            <p className="text-xs text-gray-400">JPG, PNG, WebP • maks. 5 MB po slici • višestruki odabir</p>
          </div>
        </div>

        {/* Thumbnails grid */}
        {images.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-3">
            {images.map((img, index) => (
              <div key={img.tempId} className="space-y-1.5">
                {/* Image card */}
                <div className="relative rounded-lg overflow-hidden bg-gray-100 aspect-video">
                  {img.uploading ? (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-6 h-6 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    </div>
                  ) : img.uploadError ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-2 bg-red-50">
                      <svg className="w-5 h-5 text-red-400 mb-1" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                      </svg>
                      <p className="text-xs text-red-500 text-center leading-tight">{img.uploadError}</p>
                    </div>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={img.url}
                      alt={img.alt || 'Slika nekretnine'}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  )}

                  {/* Remove button */}
                  <button
                    type="button"
                    onClick={() => removeImage(img.tempId)}
                    title="Ukloni sliku"
                    className="absolute top-1.5 right-1.5 w-6 h-6 bg-black/60 hover:bg-black text-white rounded-full text-xs flex items-center justify-center transition-colors z-10"
                  >
                    ✕
                  </button>

                  {/* Reorder buttons */}
                  {!img.uploading && !img.uploadError && (
                    <div className="absolute bottom-1.5 left-1.5 flex gap-1 z-10">
                      <button
                        type="button"
                        onClick={() => moveImage(index, -1)}
                        disabled={index === 0}
                        title="Pomeri gore"
                        className="w-6 h-6 bg-black/60 hover:bg-black text-white rounded text-xs flex items-center justify-center disabled:opacity-30 transition-colors"
                      >
                        ‹
                      </button>
                      <button
                        type="button"
                        onClick={() => moveImage(index, 1)}
                        disabled={index === images.length - 1}
                        title="Pomeri dole"
                        className="w-6 h-6 bg-black/60 hover:bg-black text-white rounded text-xs flex items-center justify-center disabled:opacity-30 transition-colors"
                      >
                        ›
                      </button>
                    </div>
                  )}

                  {/* Order badge */}
                  {!img.uploading && !img.uploadError && (
                    <div className="absolute top-1.5 left-1.5 w-5 h-5 bg-black/60 text-white rounded text-xs flex items-center justify-center font-medium">
                      {index + 1}
                    </div>
                  )}
                </div>

                {/* Alt text input */}
                {!img.uploading && !img.uploadError && (
                  <input
                    type="text"
                    value={img.alt}
                    onChange={(e) => updateAlt(img.tempId, e.target.value)}
                    placeholder="Opis slike (alt tekst)..."
                    className="w-full px-2 py-1 border border-gray-200 rounded-lg text-xs focus:outline-none focus:border-black transition-colors"
                  />
                )}
              </div>
            ))}
          </div>
        )}

        {images.length === 0 && (
          <p className="text-xs text-gray-400 text-center -mt-1">
            Nema slika. Koristite polje iznad da dodate.
          </p>
        )}
      </Section>

      {/* ── Footer ── */}
      <div className="flex items-center justify-between gap-4 pt-2">
        {error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-2 flex-1">
            {error}
          </p>
        )}
        <div className="flex items-center gap-3 ml-auto">
          <Link
            href="/admin/nekretnine"
            className="px-4 py-2 border border-gray-300 text-sm rounded-lg hover:border-black transition-colors"
          >
            Odustani
          </Link>
          <button
            type="submit"
            disabled={pending || isUploading}
            className="px-5 py-2 bg-black text-white text-sm rounded-lg hover:bg-gray-800 disabled:opacity-60 transition-colors"
          >
            {pending
              ? 'Čuvam i prevodim...'
              : isUploading
              ? 'Upload u toku...'
              : isEditing
              ? 'Sačuvaj izmene'
              : 'Kreiraj nekretninu'}
          </button>
        </div>
      </div>
    </form>
  )
}
