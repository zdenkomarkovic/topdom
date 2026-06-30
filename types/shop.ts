export interface Oblast {
  _id: string
  name: string
  slug: string
  opis?: string
  image?: SanityImage
}

export interface TipNekretnine {
  _id: string
  name: string
  slug: string
  description?: string
  image?: SanityImage
}

export interface Nekretnina {
  _id: string
  name: string
  slug: string
  sifra?: string
  opis?: string
  cena?: number
  povrsina?: number
  brSoba?: number
  brKupatila?: number
  energetskaKlasa?: string
  vrstaGrejanja?: string
  spratnost?: string
  lift?: boolean
  videi?: Video[]
  lokacijaGeo?: { lat: number; lng: number }
  lokacija?: string
  adresa?: string
  namena?: 'prodaja' | 'izdavanje'
  status: 'dostupno' | 'prodato' | 'rezervisano'
  slike: SanityImage[]
  tip?: { name: string; slug: string }
  oblast?: { name: string; slug: string }
  istaknuta: boolean
}

export interface SanityImage {
  url: string
  alt?: string
}

export interface Video {
  _key: string
  tip: 'fajl' | 'youtube' | 'instagram' | 'facebook' | 'tiktok'
  fajlUrl?: string
  url?: string
  naslov?: string
}

export interface InquiryFormData {
  ime: string
  prezime: string
  email: string
  telefon: string
  poruka?: string
}
