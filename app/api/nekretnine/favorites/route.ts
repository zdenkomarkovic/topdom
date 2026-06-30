import { NextRequest, NextResponse } from 'next/server'
import { getNekretnineByIds } from '@/lib/db/queries'

export async function GET(req: NextRequest) {
  const ids = req.nextUrl.searchParams.get('ids')?.split(',').filter(Boolean) ?? []
  const nekretnine = await getNekretnineByIds(ids)
  return NextResponse.json(nekretnine)
}
