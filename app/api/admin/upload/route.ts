import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import crypto from 'crypto'

const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}
const MAX_BYTES = 5 * 1024 * 1024

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.firmaId) {
    return NextResponse.json({ error: 'Pristup odbijen.' }, { status: 403 })
  }
  const firmaId = session.user.firmaId

  // Sanitize nekretninaId param — allow only digits or "temp"
  const raw = req.nextUrl.searchParams.get('nekretninaId') ?? 'temp'
  const subFolder = /^\d+$/.test(raw) ? raw : 'temp'

  let formData: FormData
  try {
    formData = await req.formData()
  } catch {
    return NextResponse.json({ error: 'Neispravan zahtev.' }, { status: 400 })
  }

  const file = formData.get('file')
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Fajl nije pronađen.' }, { status: 400 })
  }

  const ext = ALLOWED_TYPES[file.type]
  if (!ext) {
    return NextResponse.json(
      { error: 'Dozvoljeni formati: JPG, PNG, WebP.' },
      { status: 400 },
    )
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: 'Fajl je prevelik. Maksimum 5 MB.' },
      { status: 400 },
    )
  }

  const fileName = `${crypto.randomUUID()}.${ext}`
  const relDir = `uploads/nekretnine/${firmaId}/${subFolder}`
  const absDir = path.join(process.cwd(), 'public', relDir)

  await mkdir(absDir, { recursive: true })
  await writeFile(path.join(absDir, fileName), Buffer.from(await file.arrayBuffer()))

  return NextResponse.json({ url: `/${relDir}/${fileName}` })
}
