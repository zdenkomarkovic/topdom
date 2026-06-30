import { PrismaClient, KorisnikRole, Namena, StatusNekretnine, type TipNekretnine, type Oblast, type Drzava } from '../lib/generated/prisma'
import type { Prisma } from '../lib/generated/prisma'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  // ─── Brisanje starih podataka (redosled: deca pre roditelja) ─────────────
  console.log('🗑️  Brišem stare podatke...')
  await prisma.video.deleteMany()
  await prisma.slika.deleteMany()
  await prisma.nekretninaPrevod.deleteMany()
  await prisma.nekretnina.deleteMany()
  await prisma.korisnik.deleteMany()
  await prisma.tipNekretnine.deleteMany()
  await prisma.oblast.deleteMany()
  await prisma.drzava.deleteMany()
  await prisma.firma.deleteMany()

  // ─── Firme ───────────────────────────────────────────────────────────────
  console.log('\n🏢 Kreiram firme...')
  const [firmaNP, firmaDS, firmaPortal] = await Promise.all([
    prisma.firma.create({
      data: {
        naziv: 'Nekretnine Plus',
        domen: 'nekretnine-plus.test',
        theme: 'default',
        isCentral: false,
        email: 'kontakt@nekretnine-plus.test',
        telefon: '+381 11 111 1111',
        adresa: 'Knez Mihailova 10, Beograd',
      },
    }),
    prisma.firma.create({
      data: {
        naziv: 'Dom Stan',
        domen: 'dom-stan.test',
        theme: 'default',
        isCentral: false,
        email: 'info@dom-stan.test',
        telefon: '+381 11 222 2222',
        adresa: 'Bulevar Kralja Aleksandra 55, Beograd',
      },
    }),
    prisma.firma.create({
      data: {
        naziv: 'Glavni Portal',
        domen: 'portal.test',
        theme: 'default',
        isCentral: true,
        email: 'admin@portal.test',
        telefon: '+381 11 333 3333',
        adresa: 'Terazije 1, Beograd',
      },
    }),
  ])
  console.log(`  ✓ ${firmaNP.naziv}    (id: ${firmaNP.id})`)
  console.log(`  ✓ ${firmaDS.naziv}        (id: ${firmaDS.id})`)
  console.log(`  ✓ ${firmaPortal.naziv}  (id: ${firmaPortal.id})`)

  // ─── Države ──────────────────────────────────────────────────────────────
  console.log('\n🌍 Kreiram države...')
  const [drzavaSR, drzavaGR] = await Promise.all([
    prisma.drzava.create({
      data: { naziv: 'Srbija', kod: 'RS', centarLat: 44.0165, centarLng: 21.0059, zoomNivo: 7 },
    }),
    prisma.drzava.create({
      data: { naziv: 'Grčka',  kod: 'GR', centarLat: 39.0742, centarLng: 21.8243, zoomNivo: 7 },
    }),
  ]) as [Drzava, Drzava]
  void drzavaGR // dostupna za buduće grčke nekretnine
  console.log(`  ✓ ${drzavaSR.naziv} (${drzavaSR.kod})`)
  console.log(`  ✓ ${drzavaGR.naziv}  (${drzavaGR.kod})`)

  // ─── Korisnici ───────────────────────────────────────────────────────────
  console.log('\n👤 Kreiram korisnike...')
  const lozinkaHash = await bcrypt.hash('test1234', 10)
  const [korNP, korDS, korPortal] = await Promise.all([
    prisma.korisnik.create({
      data: {
        email: 'admin@nekretnine-plus.test',
        lozinkaHash,
        ime: 'Marko Marković',
        role: KorisnikRole.FIRMA_ADMIN,
        firmaId: firmaNP.id,
      },
    }),
    prisma.korisnik.create({
      data: {
        email: 'admin@dom-stan.test',
        lozinkaHash,
        ime: 'Ana Anić',
        role: KorisnikRole.FIRMA_ADMIN,
        firmaId: firmaDS.id,
      },
    }),
    prisma.korisnik.create({
      data: {
        email: 'admin@portal.test',
        lozinkaHash,
        ime: 'Super Admin',
        role: KorisnikRole.SUPER_ADMIN,
        firmaId: firmaPortal.id,
      },
    }),
  ])
  console.log(`  ✓ ${korNP.email}  (${korNP.role}, firma: ${firmaNP.naziv})`)
  console.log(`  ✓ ${korDS.email}       (${korDS.role}, firma: ${firmaDS.naziv})`)
  console.log(`  ✓ ${korPortal.email}        (${korPortal.role}, firma: ${firmaPortal.naziv})`)

  // ─── Tipovi nekretnina (po firmi) ────────────────────────────────────────
  console.log('\n🏷️  Kreiram tipove nekretnina...')
  const tipNaziviNP = ['Stan', 'Kuća', 'Lokal', 'Plac']
  const tipoviNP = await Promise.all(
    tipNaziviNP.map((naziv) => prisma.tipNekretnine.create({ data: { firmaId: firmaNP.id, naziv } }))
  ) as [TipNekretnine, TipNekretnine, TipNekretnine, TipNekretnine]
  const tipoviDS = await Promise.all(
    tipNaziviNP.map((naziv) => prisma.tipNekretnine.create({ data: { firmaId: firmaDS.id, naziv } }))
  ) as [TipNekretnine, TipNekretnine, TipNekretnine, TipNekretnine]
  await Promise.all(
    tipNaziviNP.map((naziv) => prisma.tipNekretnine.create({ data: { firmaId: firmaPortal.id, naziv } }))
  )
  const [tipStan, tipKuca, tipLokal, tipPlac] = tipoviNP
  const [tipStanDS, , tipLokalDS, tipPlacDS] = tipoviDS
  void tipPlac // nekorišćen u NP nekretninama, ali postoji u katalogu
  console.log(`  ✓ Nekretnine Plus: ${tipoviNP.map(t => t.naziv).join(', ')}`)
  console.log(`  ✓ Dom Stan:        ${tipoviDS.map(t => t.naziv).join(', ')}`)
  console.log(`  ✓ Glavni Portal:   Stan, Kuća, Lokal, Plac`)

  // ─── Oblasti (po firmi) ──────────────────────────────────────────────────
  console.log('\n📍 Kreiram oblasti...')
  const oblastNaziviNP = ['Vračar', 'Novi Beograd', 'Zvezdara', 'Voždovac', 'Stari Grad']
  const oblastiNP = await Promise.all(
    oblastNaziviNP.map((naziv) => prisma.oblast.create({ data: { firmaId: firmaNP.id, drzavaId: drzavaSR.id, naziv } }))
  ) as [Oblast, Oblast, Oblast, Oblast, Oblast]
  const oblastiDS = await Promise.all(
    oblastNaziviNP.map((naziv) => prisma.oblast.create({ data: { firmaId: firmaDS.id, drzavaId: drzavaSR.id, naziv } }))
  ) as [Oblast, Oblast, Oblast, Oblast, Oblast]
  await Promise.all(
    oblastNaziviNP.map((naziv) => prisma.oblast.create({ data: { firmaId: firmaPortal.id, drzavaId: drzavaSR.id, naziv } }))
  )
  const [oblVracar, oblNB, oblZvezdara, oblVozdovac, oblStariGrad] = oblastiNP
  const [oblVracarDS, oblNBDS, , oblVozdovacDS, oblStariGradDS] = oblastiDS
  console.log(`  ✓ Nekretnine Plus: ${oblastiNP.map(o => o.naziv).join(', ')}`)
  console.log(`  ✓ Dom Stan:        ${oblastiDS.map(o => o.naziv).join(', ')}`)
  console.log(`  ✓ Glavni Portal:   Vračar, Novi Beograd, Zvezdara, Voždovac, Stari Grad`)

  // ─── Nekretnine ──────────────────────────────────────────────────────────
  console.log('\n🏘️  Kreiram nekretnine...')

  const nekretnineData: Prisma.NekretninaCreateInput[] = [
    // ── Nekretnine Plus ──────────────────────────────────────────────
    {
      firma: { connect: { id: firmaNP.id } },
      naziv: 'Trosoban stan na Vračaru',
      sifra: 'NP-001',
      slug: 'trosoban-stan-vracar',
      tip: { connect: { id: tipStan.id } },
      oblast: { connect: { id: oblVracar.id } },
      namena: Namena.PRODAJA,
      status: StatusNekretnine.DOSTUPNO,
      cena: '120000',
      povrsina: 75,
      brSoba: 3,
      brKupatila: 1,
      lift: true,
      spratnost: '3/5',
      energetskaKlasa: 'C',
      lokacija: 'Beograd',
      adresa: 'Dimitrija Tucovića 22',
      lat: 44.802,
      lng: 20.479,
      opis: 'Lep trosoban stan u mirnoj ulici na Vračaru. Renoviran 2022. Stan se nalazi na trećem spratu zgrade sa liftom. Dva balkona, parket, nova stolarija.',
      istaknuta: true,
      odobrenoCentralni: true,
      datumOdobrenja: new Date('2024-11-15'),
      slike: {
        create: [
          { url: 'https://placehold.co/800x600/4A90D9/ffffff?text=Trosoban+Vracar', alt: 'Dnevna soba', redosled: 0 },
          { url: 'https://placehold.co/800x600/7BAFD4/ffffff?text=Spavaca+soba', alt: 'Spavaća soba', redosled: 1 },
          { url: 'https://placehold.co/800x600/A8C8E0/ffffff?text=Kupatilo', alt: 'Kupatilo', redosled: 2 },
        ],
      },
    },
    {
      firma: { connect: { id: firmaNP.id } },
      naziv: 'Kuća sa baštom na Zvezdari',
      sifra: 'NP-002',
      slug: 'kuca-basta-zvezdara',
      tip: { connect: { id: tipKuca.id } },
      oblast: { connect: { id: oblZvezdara.id } },
      namena: Namena.PRODAJA,
      status: StatusNekretnine.DOSTUPNO,
      cena: '185000',
      povrsina: 130,
      brSoba: 4,
      brKupatila: 2,
      lift: false,
      energetskaKlasa: 'B',
      vrstaGrejanja: 'Gas',
      lokacija: 'Beograd',
      adresa: 'Vojvode Mišića 14',
      lat: 44.789,
      lng: 20.497,
      opis: 'Porodična kuća P+1 na Zvezdari sa lepom baštom 200m². Renovirana 2021. Garaža za jedan automobil, podrum, ostava.',
      istaknuta: true,
      odobrenoCentralni: true,
      datumOdobrenja: new Date('2024-11-20'),
      slike: {
        create: [
          { url: 'https://placehold.co/800x600/5BA85E/ffffff?text=Kuca+Zvezdara', alt: 'Fasada kuće', redosled: 0 },
          { url: 'https://placehold.co/800x600/7EC081/ffffff?text=Basta', alt: 'Bašta', redosled: 1 },
          { url: 'https://placehold.co/800x600/A0D4A3/ffffff?text=Dnevna+soba', alt: 'Dnevna soba', redosled: 2 },
        ],
      },
    },
    {
      firma: { connect: { id: firmaNP.id } },
      naziv: 'Poslovni lokal Novi Beograd',
      sifra: 'NP-003',
      slug: 'lokal-novi-beograd-65m2',
      tip: { connect: { id: tipLokal.id } },
      oblast: { connect: { id: oblNB.id } },
      namena: Namena.IZDAVANJE,
      status: StatusNekretnine.DOSTUPNO,
      cena: '900',
      povrsina: 65,
      brKupatila: 1,
      lokacija: 'Beograd',
      adresa: 'Jurija Gagarina 16',
      lat: 44.813,
      lng: 20.394,
      opis: 'Poslovni prostor u prizemlju na Novom Beogradu. Pogodan za kancelarije, maloprodaju ili uslužne delatnosti. Parking ispred objekta.',
      istaknuta: false,
      odobrenoCentralni: false,
      slike: {
        create: [
          { url: 'https://placehold.co/800x600/E8A45C/ffffff?text=Lokal+Novi+Beograd', alt: 'Izlog lokala', redosled: 0 },
          { url: 'https://placehold.co/800x600/F0BF80/ffffff?text=Unutrasnjost', alt: 'Unutrašnjost', redosled: 1 },
        ],
      },
    },
    {
      firma: { connect: { id: firmaNP.id } },
      naziv: 'Dvosoban stan na Voždovcu',
      sifra: 'NP-004',
      slug: 'dvosoban-stan-vozdovac',
      tip: { connect: { id: tipStan.id } },
      oblast: { connect: { id: oblVozdovac.id } },
      namena: Namena.PRODAJA,
      status: StatusNekretnine.DOSTUPNO,
      cena: '87000',
      povrsina: 55,
      brSoba: 2,
      brKupatila: 1,
      spratnost: '1/4',
      lokacija: 'Beograd',
      adresa: 'Kumodraška 44',
      lat: 44.771,
      lng: 20.491,
      opis: 'Funkcionalan dvosoban stan na Voždovcu. Svetao, mirna ulica, parking ispred zgrade. Odlična cena za lokaciju.',
      istaknuta: false,
      odobrenoCentralni: true,
      datumOdobrenja: new Date('2024-12-01'),
      slike: {
        create: [
          { url: 'https://placehold.co/800x600/9B72CF/ffffff?text=Dvosoban+Vozdovac', alt: 'Dnevna soba', redosled: 0 },
          { url: 'https://placehold.co/800x600/B89EDD/ffffff?text=Kuhinja', alt: 'Kuhinja', redosled: 1 },
        ],
      },
    },
    {
      firma: { connect: { id: firmaNP.id } },
      naziv: 'Jednosoban stan Stari Grad – Skadarlija',
      sifra: 'NP-005',
      slug: 'jednosoban-stari-grad-skadarlija',
      tip: { connect: { id: tipStan.id } },
      oblast: { connect: { id: oblStariGrad.id } },
      namena: Namena.PRODAJA,
      status: StatusNekretnine.REZERVISANO,
      cena: '95000',
      povrsina: 38,
      brSoba: 1,
      brKupatila: 1,
      lift: true,
      spratnost: '5/6',
      lokacija: 'Beograd',
      adresa: 'Skadarska 7',
      lat: 44.819,
      lng: 20.462,
      opis: 'Jednosoban stan na ekskluzivnoj lokaciji u Starom Gradu, pogled na Skadarliju. Idealan za investiciju ili mladi par. Status: rezervisan.',
      istaknuta: false,
      odobrenoCentralni: true,
      datumOdobrenja: new Date('2024-11-28'),
      slike: {
        create: [
          { url: 'https://placehold.co/800x600/CF7272/ffffff?text=Jednosoban+Stari+Grad', alt: 'Stan', redosled: 0 },
          { url: 'https://placehold.co/800x600/E09898/ffffff?text=Pogled+Skadarlija', alt: 'Pogled', redosled: 1 },
        ],
      },
    },
    // ── Dom Stan ─────────────────────────────────────────────────────
    {
      firma: { connect: { id: firmaDS.id } },
      naziv: 'Trosoban stan Novi Beograd – Blok 45',
      sifra: 'DS-001',
      slug: 'trosoban-stan-novi-beograd-blok45',
      tip: { connect: { id: tipStanDS.id } },
      oblast: { connect: { id: oblNBDS.id } },
      namena: Namena.PRODAJA,
      status: StatusNekretnine.DOSTUPNO,
      cena: '105000',
      povrsina: 80,
      brSoba: 3,
      brKupatila: 1,
      lift: true,
      spratnost: '7/12',
      energetskaKlasa: 'C',
      lokacija: 'Beograd',
      adresa: 'Jurija Gagarina 151',
      lat: 44.808,
      lng: 20.398,
      opis: 'Prostran trosoban stan u Bloku 45 na visokom spratu sa panoramskim pogledom. Lodža, ostava, podrum u ceni.',
      istaknuta: true,
      odobrenoCentralni: true,
      datumOdobrenja: new Date('2024-12-05'),
      slike: {
        create: [
          { url: 'https://placehold.co/800x600/4A90D9/ffffff?text=Trosoban+NB+Blok45', alt: 'Dnevna soba', redosled: 0 },
          { url: 'https://placehold.co/800x600/6EB0E8/ffffff?text=Panorama', alt: 'Panorama', redosled: 1 },
          { url: 'https://placehold.co/800x600/92C4F0/ffffff?text=Trpezarija', alt: 'Trpezarija', redosled: 2 },
        ],
      },
    },
    {
      firma: { connect: { id: firmaDS.id } },
      naziv: 'Plac za gradnju na Voždovcu',
      sifra: 'DS-002',
      slug: 'plac-vozdovac-400m2',
      tip: { connect: { id: tipPlacDS.id } },
      oblast: { connect: { id: oblVozdovacDS.id } },
      namena: Namena.PRODAJA,
      status: StatusNekretnine.DOSTUPNO,
      cena: '65000',
      povrsina: 400,
      lokacija: 'Beograd',
      adresa: 'Paunova 33',
      lat: 44.759,
      lng: 20.483,
      opis: 'Građevinski plac 400m² u mirnom delu Voždovca. Sva infrastruktura privedena. Pogodan za porodičnu kuću P+1+PK.',
      istaknuta: false,
      odobrenoCentralni: false,
      slike: {
        create: [
          { url: 'https://placehold.co/800x600/8BC34A/ffffff?text=Plac+Vozdovac', alt: 'Plac', redosled: 0 },
          { url: 'https://placehold.co/800x600/AED581/ffffff?text=Lokacija', alt: 'Okruženje', redosled: 1 },
        ],
      },
    },
    {
      firma: { connect: { id: firmaDS.id } },
      naziv: 'Stan za izdavanje – Vračar centar',
      sifra: 'DS-003',
      slug: 'stan-izdavanje-vracar-45m2',
      tip: { connect: { id: tipStanDS.id } },
      oblast: { connect: { id: oblVracarDS.id } },
      namena: Namena.IZDAVANJE,
      status: StatusNekretnine.DOSTUPNO,
      cena: '550',
      povrsina: 45,
      brSoba: 2,
      brKupatila: 1,
      spratnost: '2/4',
      lokacija: 'Beograd',
      adresa: 'Takovska 19',
      lat: 44.808,
      lng: 20.471,
      opis: 'Lep dvosoban stan za izdavanje u srcu Vračara. Namešten, balkon, kućni ljubimci OK. Dostupan od 01.02.',
      istaknuta: false,
      odobrenoCentralni: true,
      datumOdobrenja: new Date('2024-12-10'),
      slike: {
        create: [
          { url: 'https://placehold.co/800x600/F06292/ffffff?text=Stan+izdavanje+Vracar', alt: 'Dnevna soba', redosled: 0 },
          { url: 'https://placehold.co/800x600/F48FB1/ffffff?text=Spavaca+soba', alt: 'Spavaća soba', redosled: 1 },
        ],
      },
    },
    {
      firma: { connect: { id: firmaDS.id } },
      naziv: 'Lokal u pešačkoj zoni – Stari Grad',
      sifra: 'DS-004',
      slug: 'lokal-stari-grad-90m2',
      tip: { connect: { id: tipLokalDS.id } },
      oblast: { connect: { id: oblStariGradDS.id } },
      namena: Namena.IZDAVANJE,
      status: StatusNekretnine.DOSTUPNO,
      cena: '1200',
      povrsina: 90,
      brKupatila: 1,
      lokacija: 'Beograd',
      adresa: 'Knez Mihailova 28',
      lat: 44.819,
      lng: 20.455,
      opis: 'Ekskluzivni lokal u pešačkoj zoni. Vitrinska izloga 8m, visina stropa 4m. Idealan za premium maloprodaju ili restoran.',
      istaknuta: true,
      odobrenoCentralni: false,
      slike: {
        create: [
          { url: 'https://placehold.co/800x600/FF7043/ffffff?text=Lokal+Stari+Grad', alt: 'Izlog', redosled: 0 },
          { url: 'https://placehold.co/800x600/FF8A65/ffffff?text=Unutrasnjost', alt: 'Unutrašnjost', redosled: 1 },
          { url: 'https://placehold.co/800x600/FFAB91/ffffff?text=Tlocrt', alt: 'Tlocrt', redosled: 2 },
        ],
      },
    },
  ]

  let ukupnoSlika = 0
  for (const data of nekretnineData) {
    const n = await prisma.nekretnina.create({ data })
    const brojSlika = (data.slike as { create: unknown[] }).create.length
    ukupnoSlika += brojSlika
    const status = n.odobrenoCentralni ? '✅ odobreno' : '⏳ čeka'
    console.log(`  ✓ [${n.sifra}] ${n.naziv}  (${n.namena}, ${status})`)
  }

  // Sve seeded nekretnine su u Srbiji
  await prisma.nekretnina.updateMany({ data: { drzavaId: drzavaSR.id } })

  const odobrenoCount = nekretnineData.filter(n => n.odobrenoCentralni).length

  // ─── Sažetak ─────────────────────────────────────────────────────────────
  console.log('\n══════════════════════════════════════════════════')
  console.log('✅ Seed završen uspješno!')
  console.log(`   Firme:        3  (1 centralni portal, 2 agencije)`)
  console.log(`   Države:       2  (Srbija RS, Grčka GR)`)
  console.log(`   Korisnici:    3  (lozinka za sve: test1234)`)
  console.log(`   Tipovi:       4 × 3 firme = 12  (Stan, Kuća, Lokal, Plac)`)
  console.log(`   Oblasti:      5 × 3 firme = 15  (sve Srbija)`)
  console.log(`   Nekretnine:   ${nekretnineData.length}  (sve Srbija)`)
  console.log(`   Slike:        ${ukupnoSlika}`)
  console.log(`   Odobreno:     ${odobrenoCount}/${nekretnineData.length} (${Math.round(odobrenoCount / nekretnineData.length * 100)}%)`)
  console.log('══════════════════════════════════════════════════')
}

main()
  .catch((e) => {
    console.error('❌ Seed greška:', e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
